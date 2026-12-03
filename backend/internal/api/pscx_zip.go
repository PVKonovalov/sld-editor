package api

import (
	"archive/zip"
	"bytes"
	"errors"
	"fmt"
	"io"
	"path"
	"slices"
	"strings"
	"unicode/utf8"

	"golang.org/x/text/encoding/charmap"
)

var errPSCADTooLarge = fmt.Errorf("the PSCAD case is larger than %d MB", maxPSCADCase>>20)

// pscadCaseEntry is a .pscx file of an uploaded zip: its path there and its size as the zip states it.
type pscadCaseEntry struct {
	Path string `json:"path"`
	Size uint64 `json:"size"`
}

// pscadZip is the case files of an uploaded zip and the names of its other files.
type pscadZip struct {
	cases  []pscadCaseEntry
	others []string
	files  map[string]*zip.File
}

// zipName is the entry's name as UTF-8: a zip written without saying so holds it in the DOS code page.
func zipName(f *zip.File) string {
	if utf8.ValidString(f.Name) {
		return f.Name
	}
	name, err := charmap.CodePage866.NewDecoder().String(f.Name)
	if err != nil {
		return strings.ToValidUTF8(f.Name, "?")
	}
	return name
}

// openPSCADZip lists the zip in body, in memory; hidden files and macOS's own are passed over.
func openPSCADZip(body []byte) (*pscadZip, error) {
	r, err := zip.NewReader(bytes.NewReader(body), int64(len(body)))
	if err != nil {
		return nil, fmt.Errorf("zip: %w", err)
	}
	z := &pscadZip{files: map[string]*zip.File{}}
	for _, f := range r.File {
		name := zipName(f)
		if f.FileInfo().IsDir() || strings.HasPrefix(path.Base(name), ".") || strings.HasPrefix(name, "__MACOSX/") {
			continue
		}
		if strings.EqualFold(path.Ext(name), ".pscx") {
			z.cases = append(z.cases, pscadCaseEntry{Path: name, Size: f.UncompressedSize64})
			z.files[name] = f
		} else {
			z.others = append(z.others, name)
		}
	}
	if len(z.cases) == 0 {
		return nil, errors.New("the zip holds no .pscx case")
	}
	return z, nil
}

// pick returns the case named entry, which may be left out when the zip holds only one.
func (z *pscadZip) pick(entry string) (string, error) {
	switch {
	case entry == "" && len(z.cases) == 1:
		return z.cases[0].Path, nil
	case entry == "":
		return "", fmt.Errorf("the zip holds %d .pscx cases: name one with ?entry=", len(z.cases))
	case z.files[entry] == nil:
		return "", fmt.Errorf("the zip holds no case %q", entry)
	}
	return entry, nil
}

// read unpacks a case, refusing one whose bytes — whatever size the zip states — pass the limit.
func (z *pscadZip) read(entry string) ([]byte, error) {
	r, err := z.files[entry].Open()
	if err != nil {
		return nil, fmt.Errorf("%s: %w", entry, err)
	}
	defer r.Close()
	data, err := io.ReadAll(io.LimitReader(r, maxPSCADCase+1))
	if len(data) > maxPSCADCase {
		return nil, errPSCADTooLarge
	}
	if err != nil {
		return nil, fmt.Errorf("%s: %w", entry, err)
	}
	return data, nil
}

// leftOut names the zip's files other than the case taken from it.
func (z *pscadZip) leftOut(entry string) []string {
	out := slices.Clone(z.others)
	for _, c := range z.cases {
		if c.Path != entry {
			out = append(out, c.Path)
		}
	}
	slices.Sort(out)
	return out
}
