package api

import (
	"net/http"

	"github.com/PVKonovalov/slddoc"
	"github.com/gin-gonic/gin"
)

// checkWindings is POST /windings/check: the body is the diagram as edited, the response a slddoc.WindingOrderReport:
// the transformers whose windings are not in descending voltage ("misordered") and those with a winding of unknown
// voltage, which are left alone ("unknown"). It changes nothing.
func (s *Server) checkWindings(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	c.JSON(http.StatusOK, slddoc.CheckWindingOrder(&d))
}

// reorderWindingsRequest is POST /windings/reorder's body: the diagram as edited and the element ids to reorder
// (empty: every misordered transformer).
type reorderWindingsRequest struct {
	Diagram slddoc.Diagram `json:"diagram"`
	IDs     []int          `json:"ids"`
}

// reorderWindings is POST /windings/reorder: puts the windings of the chosen transformers in descending voltage
// (slddoc.ReorderWindings; each winding keeps its drawing slot, so the picture and the wires don't change) and responds
// {diagram, changed}. It persists nothing; the editor applies the diagram as one undoable edit.
func (s *Server) reorderWindings(c *gin.Context) {
	var req reorderWindingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	changed := slddoc.ReorderWindings(&req.Diagram, req.IDs)
	c.JSON(http.StatusOK, gin.H{"diagram": req.Diagram, "changed": changed})
}
