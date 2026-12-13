package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"sld-editor/internal/api"
	"sld-editor/internal/binding"
	"sld-editor/internal/config"
	"sld-editor/internal/elements"
	"sld-editor/internal/pscximport"
	_ "sld-editor/internal/rsdu"
	"sld-editor/internal/storage"
	"sld-editor/pkg/configuration"
	"sld-editor/pkg/llog"

	"github.com/PVKonovalov/slddoc"
	"github.com/pkg/browser"
)

// version is this build's own version — the git tag it was built from
// (`git describe --tags --always --dirty`), injected by the root Makefile
// via -ldflags "-X main.version=..."; a plain `go run`/`go build` leaves
// it at "dev".
var version = "dev"

func main() {
	configFile := flag.String("config", "config/sld-editor.yaml", "path to the YAML configuration file")
	openBrowser := flag.Bool("open-browser", false, "open the browser automatically")
	showVersion := flag.Bool("version", false, "print the version and exit")
	flag.Parse()

	if *showVersion {
		fmt.Println("sld-editor", version)
		return
	}

	var cfg config.Config
	if err := configuration.Read(*configFile, &cfg); err != nil {
		llog.Logger.Fatalf("loading configuration (%s): %v", *configFile, err)
	}

	if level, err := llog.ParseLevel(cfg.Logging.Level); err != nil {
		llog.Logger.Warnf("invalid log level %q, defaulting to info: %v", cfg.Logging.Level, err)
		llog.Logger.SetLevel(llog.InfoLevel)
	} else {
		llog.Logger.SetLevel(level)
	}

	lib, err := elements.LoadAll(cfg.Elements.Libraries)
	if err != nil {
		llog.Logger.Fatalf("loading element libraries: %v", err)
	}
	llog.Logger.Infof("loaded %d element symbol(s) from %d configured element library file(s)", len(lib.Symbols), len(cfg.Elements.Libraries))

	var pscadPorts slddoc.PSCADPortTable
	if cfg.Pscx.Ports != "" {
		if pscadPorts, err = pscximport.LoadPorts(cfg.Pscx.Ports); err != nil {
			llog.Logger.Fatalf("loading the PSCAD port table: %v", err)
		}
	}
	if err := pscximport.ValidateMapping(cfg.Pscx.Import, pscadPorts, lib.Classes()); err != nil {
		llog.Logger.Fatalf("validating pscx configuration: %v", err)
	}

	if err := lib.ValidatePalette(cfg.Palette); err != nil {
		llog.Logger.Fatalf("validating palette configuration: %v", err)
	}
	if err := cfg.ValidateVoltageOrder(); err != nil {
		llog.Logger.Fatalf("validating editor configuration: %v", err)
	}
	if err := cfg.ValidateLineHalos(); err != nil {
		llog.Logger.Fatalf("validating line_halos configuration: %v", err)
	}
	if err := cfg.ValidateBarInstrument(); err != nil {
		llog.Logger.Fatalf("validating bar_instrument configuration: %v", err)
	}
	if err := cfg.ValidateBindings(); err != nil {
		llog.Logger.Fatalf("validating bindings configuration: %v", err)
	}
	bindings, err := binding.New(cfg.Bindings)
	if err != nil {
		llog.Logger.Fatalf("creating binding provider: %v", err)
	}
	if bindings != nil {
		llog.Logger.Infof("bindings: provider %s", bindings.Name())
	}
	hotKeys, err := elements.ValidateHotKeys(cfg.HotKeys, cfg.Palette)
	if err != nil {
		llog.Logger.Fatalf("validating hot_keys configuration: %v", err)
	}
	cfg.HotKeys = hotKeys
	if err := lib.ValidateLetterCodes(cfg.LetterCodes); err != nil {
		llog.Logger.Fatalf("validating letter_codes configuration: %v", err)
	}
	if err := cfg.ValidateDesignations(); err != nil {
		llog.Logger.Fatalf("validating designations configuration: %v", err)
	}
	if err := lib.ValidateEndClasses(cfg.Designations.EndClasses); err != nil {
		llog.Logger.Fatalf("validating designations configuration: %v", err)
	}

	if err := cfg.NameCheck.Validate(); err != nil {
		llog.Logger.Fatalf("validating name_check configuration: %v", err)
	}
	if err := lib.ValidateShapes("name_check.skip_shapes", cfg.NameCheck.SkipShapes); err != nil {
		llog.Logger.Fatalf("validating name_check configuration: %v", err)
	}

	cimClasses, unlisted, err := slddoc.NewCIMClassTable(lib.Classes(), cfg.CIM.Classes, cfg.CIM.Import)
	if err != nil {
		llog.Logger.Fatalf("validating cim configuration: %v", err)
	}
	if len(unlisted) > 0 {
		llog.Logger.Warnf("cim.classes has no row for shape(s) %s: they are not exported to CIM", strings.Join(unlisted, ", "))
	}
	lib.ApplyCIMClasses(cimClasses)

	stateColors := make([]slddoc.StateColor, len(cfg.StateColors))
	for i, sc := range cfg.StateColors {
		stateColors[i] = slddoc.StateColor{State: sc.State, Label: sc.Label, Color: sc.Color}
	}
	fpiColors := make([]slddoc.StateColor, len(cfg.FPIStateColors))
	for i, sc := range cfg.FPIStateColors {
		fpiColors[i] = slddoc.StateColor{State: sc.State, Label: sc.Label, Color: sc.Color}
	}

	symbols := lib.SymbolLibrary()
	symbols.SetLineHalos(api.LineHaloTable(cfg.LineHalos))
	symbols.SetBarDefaults(cfg.BarInstrument.RenderDefaults())

	store, err := storage.New(cfg.Diagrams.Dir, symbols, cfg.Indicators.DefaultFPIText, fpiColors, stateColors...)
	if err != nil {
		llog.Logger.Fatalf("opening diagrams directory (%s): %v", cfg.Diagrams.Dir, err)
	}
	store.SetGenerator("sld-editor " + version)
	for _, w := range store.IndexWarnings() {
		llog.Logger.Warnf("scheme links: %s", w)
	}

	custom, err := storage.New(cfg.CustomElements.Dir, symbols, cfg.Indicators.DefaultFPIText, fpiColors, stateColors...)
	if err != nil {
		llog.Logger.Fatalf("opening custom elements directory (%s): %v", cfg.CustomElements.Dir, err)
	}

	// SIGTERM is what systemd/Docker/`kill` send by default; SIGINT is
	// Ctrl-C in an interactive terminal. Either cancels ctx, which Run
	// treats as "shut down gracefully" rather than aborting in-flight
	// requests.
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	srv := api.NewServer(store, custom, lib, &cfg, bindings)
	srv.SetConfigFile(*configFile)
	srv.SetPSCADPorts(pscadPorts)
	llog.Logger.Infof("sld-editor %s listening on %s", version, cfg.Server.Bind)

	if *openBrowser {
		if _, port, ok := strings.Cut(cfg.Server.Bind, ":"); ok {
			go func() {
				time.Sleep(1 * time.Second) // Waiting for http server to load
				if err := browser.OpenURL(fmt.Sprintf("http://localhost:%s", port)); err != nil {
					llog.Logger.Errorf("opening browser: %v", err)
				}
			}()
		}
	}

	if err := srv.Run(ctx, cfg.Server.Bind); err != nil {
		llog.Logger.Fatalf("server error: %v", err)
	}
	llog.Logger.Infof("sld-editor shut down")
}
