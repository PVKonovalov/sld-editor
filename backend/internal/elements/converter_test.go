package elements

import (
	"math"
	"testing"

	"github.com/PVKonovalov/slddoc"
)

// TestConverterTerminalNumbers checks that terminal 1 stays the top one (the left one with its terminals left and
// right) whatever the rotation and mirror: Repair gives ports "1" and "2" at the library's terminals as placed.
func TestConverterTerminalNumbers(t *testing.T) {
	lib, err := LoadFile("../../assets/elements/base.xml")
	if err != nil {
		t.Fatal(err)
	}
	for _, terminal := range []slddoc.TerminalDirection{"", slddoc.TerminalLeft} {
		for _, orient := range []int{0, 90, 180, -90} {
			for _, mirror := range []bool{false, true} {
				d := &slddoc.Diagram{Width: 400, Height: 400, Elements: []slddoc.Element{{
					ID: 1, Class: slddoc.ClassAcDcConverter, Shape: "330005", X: 100, Y: 200, Orient: orient, Mirror: mirror, Terminal: terminal,
				}}}
				slddoc.Repair(d, lib.Terminals())
				ports := d.Elements[0].Ports
				if len(ports) != 2 || ports[0].Name != "1" || ports[1].Name != "2" {
					t.Fatalf("terminal %q orient %d mirror %v: ports = %+v", terminal, orient, mirror, ports)
				}
				local := [2][2]float64{{0, -20}, {0, 20}}
				for i, p := range ports {
					x, y := local[i][0], local[i][1]
					if terminal == slddoc.TerminalLeft {
						x, y = y, x
					}
					if mirror {
						x = -x
					}
					rad := float64(orient) * math.Pi / 180
					wantX := 100 + x*math.Cos(rad) - y*math.Sin(rad)
					wantY := 200 + x*math.Sin(rad) + y*math.Cos(rad)
					var node slddoc.Node
					for _, n := range d.Nodes {
						if n.ID == p.Node {
							node = n
						}
					}
					if math.Abs(node.X-wantX) > 0.01 || math.Abs(node.Y-wantY) > 0.01 {
						t.Errorf("terminal %q orient %d mirror %v: port %s at (%v,%v), want (%v,%v)", terminal, orient, mirror, p.Name, node.X, node.Y, wantX, wantY)
					}
				}
			}
		}
	}
}
