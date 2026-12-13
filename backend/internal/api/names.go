package api

import (
	"net/http"

	"github.com/PVKonovalov/slddoc"
	"github.com/gin-gonic/gin"
)

// checkNames is POST /names/check[?global=true]: the body is the diagram as edited, global=true compares the names of each class across the whole diagram, not inside one connection; the response a slddoc.NameReport plus the
// Cyrillic → Latin lookalike table the comparison uses ("lookalikes", for the dialog's hint). It changes nothing.
func (s *Server) checkNames(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	rep := slddoc.CheckNames(&d, slddoc.NameOptions{Skip: s.nameCheckSkip(), Global: c.Query("global") == "true"})
	table := map[string]string{}
	for cyr, lat := range slddoc.LookalikeTable() {
		table[string(cyr)] = string(lat)
	}
	c.JSON(http.StatusOK, gin.H{
		"conflicts": rep.Conflicts, "unnamed": rep.Unnamed, "mixed": rep.Mixed, "mismatched": rep.Mismatched, "lookalikes": table,
	})
}

// nameCheckSkip is the shape codes Check names ignores (name_check.skip_shapes).
func (s *Server) nameCheckSkip() []string { return s.cfg.NameCheck.Skipped() }
