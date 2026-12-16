package elements

import (
	"math"
	"testing"

	"github.com/PVKonovalov/slddoc"
)

// TestConverterTerminalNumbers checks that terminal 1 stays the left one (before turning) whatever the rotation and mirror: Repair gives ports "1" and "2" at the library's terminals as placed.
func TestConverterTerminalNumbers(t *testing.T) {
	lib, err := LoadFile("../../assets/elements/base.xml")
	if err != nil {
		t.Fatal(err)
	}
	{
		for _, orient := range []int{0, 90, 180, -90} {
			for _, mirror := range []bool{false, true} {
				d := &slddoc.Diagram{Width: 400, Height: 400, Elements: []slddoc.Element{{
					ID: 1, Class: slddoc.ClassAcDcConverter, Shape: "330005", X: 100, Y: 200, Orient: orient, Mirror: mirror,
				}}}
				slddoc.Repair(d, lib.Terminals())
				ports := d.Elements[0].Ports
				if len(ports) != 2 || ports[0].Name != "1" || ports[1].Name != "2" {
					t.Fatalf("orient %d mirror %v: ports = %+v", orient, mirror, ports)
				}
				local := [2][2]float64{{-20, 0}, {20, 0}}
				for i, p := range ports {
					x, y := local[i][0], local[i][1]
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
						t.Errorf("orient %d mirror %v: port %s at (%v,%v), want (%v,%v)", orient, mirror, p.Name, node.X, node.Y, wantX, wantY)
					}
				}
			}
		}
	}
}

// A converter with a Span has its terminals Span apart on the horizontal axis, whatever its size step, so they can sit
// on grid points.
func TestConverterSpan(t *testing.T) {
	lib, err := LoadFile("../../assets/elements/base.xml")
	if err != nil {
		t.Fatal(err)
	}
	for _, scale := range []int{0, 3} {
		d := &slddoc.Diagram{Width: 400, Height: 400, Elements: []slddoc.Element{{
			ID: 1, Class: slddoc.ClassAcDcConverter, Shape: "330005", X: 100, Y: 200, Scale: scale, Span: 120,
		}}}
		slddoc.Repair(d, lib.Terminals())
		xs := map[float64]bool{}
		for _, n := range d.Nodes {
			xs[n.X] = true
			if n.Y != 200 {
				t.Errorf("scale %d: node at y %v", scale, n.Y)
			}
		}
		if !xs[40] || !xs[160] {
			t.Errorf("scale %d: terminals at %v, want 40 and 160", scale, xs)
		}
	}
}
