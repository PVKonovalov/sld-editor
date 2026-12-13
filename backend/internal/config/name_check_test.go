package config

import "testing"

func TestNameCheck(t *testing.T) {
	if got := (NameCheck{}).Skipped(); len(got) != 1 || got[0] != "7" {
		t.Errorf("left out: %v", got)
	}
	if got := (NameCheck{SkipShapes: []string{}}).Skipped(); len(got) != 0 {
		t.Errorf("empty list: %v", got)
	}
	for _, c := range []struct {
		skip []string
		ok   bool
	}{{nil, true}, {[]string{"7", "41"}, true}, {[]string{"7", "7"}, false}, {[]string{""}, false}} {
		if err := (NameCheck{SkipShapes: c.skip}).Validate(); (err == nil) != c.ok {
			t.Errorf("%v: %v", c.skip, err)
		}
	}
}
