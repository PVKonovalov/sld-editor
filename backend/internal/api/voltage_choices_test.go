package api

import (
	"slices"
	"testing"

	"github.com/PVKonovalov/slddoc"

	"sld-editor/internal/config"
)

func TestVoltageHints_SharedColorTakesTheFirstPreset(t *testing.T) {
	s := newTestServer(t)
	s.cfg.VoltageColors = []config.VoltageColor{
		{Name: "10 kV", Color: "#962896"}, {Name: "35 kV", Color: "#965000"}, {Name: "17 kV", Color: "#962896"}, {Name: "11 kV", Color: "#962896"},
	}
	if got := s.voltageHints()["#962896"]; got != "10 kV" {
		t.Errorf("hint = %q, want the first preset", got)
	}
	d := &slddoc.Diagram{VoltageClasses: []slddoc.VoltageClass{{ID: 1, Name: "10 kV", Color: "#962896"}, {ID: 2, Name: "35 kV", Color: "#965000"}, {ID: 3, Name: "#123456", Color: "#123456"}}}
	got := s.voltageChoices(d)
	if len(got) != 1 || got[0].ID != 1 || got[0].Taken != "10 kV" || !slices.Equal(got[0].Candidates, []string{"10 kV", "17 kV", "11 kV"}) {
		t.Errorf("choices = %+v", got)
	}
	if rep := s.importReportFor(slddoc.Report{}, d); len(rep.VoltageChoices) != 1 {
		t.Errorf("report = %+v", rep.VoltageChoices)
	}
}
