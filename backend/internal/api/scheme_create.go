package api

import (
	"fmt"
	"net/http"

	"github.com/PVKonovalov/slddoc"
	"github.com/gin-gonic/gin"

	"sld-editor/internal/binding"
)

// createRoutes registers the routes writing a binding.SchemeCreator's folders and schemes; each answers 403 when
// export is off, and runs alone with respect to exports.
func (s *Server) createRoutes(b *gin.RouterGroup, cr binding.SchemeCreator) {
	write := func(h gin.HandlerFunc) gin.HandlerFunc {
		return func(c *gin.Context) {
			if !binding.CanExport(s.bindings, s.cfg.Bindings) {
				c.JSON(http.StatusForbidden, gin.H{"error": "writing to the provider is off (bindings.rsdu.export)"})
				return
			}
			s.exportMu.Lock()
			defer s.exportMu.Unlock()
			h(c)
		}
	}
	var group struct {
		Parent string `json:"parent"`
		Name   string `json:"name"`
	}
	b.POST("/scheme-groups", write(func(c *gin.Context) {
		req := group
		if err := c.ShouldBindJSON(&req); err != nil {
			errJSON(c, http.StatusBadRequest, err)
			return
		}
		answerBinding(c, func() (any, error) { return cr.CreateSchemeGroup(c.Request.Context(), req.Parent, req.Name) })
	}))
	b.PUT("/scheme-groups", write(func(c *gin.Context) {
		req := group
		if err := c.ShouldBindJSON(&req); err != nil {
			errJSON(c, http.StatusBadRequest, err)
			return
		}
		answerBinding(c, func() (any, error) { return cr.RenameSchemeGroup(c.Request.Context(), c.Query("id"), req.Name) })
	}))
	b.DELETE("/scheme-groups", write(func(c *gin.Context) {
		if err := cr.DeleteSchemeGroup(c.Request.Context(), c.Query("id")); err != nil {
			bindingError(c, err)
			return
		}
		c.JSON(http.StatusOK, gin.H{})
	}))
	b.POST("/schemes", write(func(c *gin.Context) { s.createScheme(c, cr) }))
}

// createScheme registers the body's binding.NewScheme for the saved diagram ?name=, its file the diagram's path with
// .svg, and saves the diagram linked to it. 409 when the diagram is linked to another provider's scheme or to a scheme
// that still exists.
func (s *Server) createScheme(c *gin.Context, cr binding.SchemeCreator) {
	var req binding.NewScheme
	if err := c.ShouldBindJSON(&req); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	name := c.Query("name")
	d, err := s.store.Load(name)
	if err != nil {
		storageError(c, err)
		return
	}
	provider := s.bindings.Name()
	ctx := c.Request.Context()
	if d.Scheme != nil {
		if d.Scheme.Source != provider {
			errJSON(c, http.StatusConflict, fmt.Errorf("the diagram is linked to a scheme of %s", d.Scheme.Source))
			return
		}
		if l, ok := s.bindings.(binding.Linker); ok {
			exist, err := l.SchemesExist(ctx, []string{d.Scheme.Ref})
			if err != nil {
				bindingError(c, err)
				return
			}
			if exist[d.Scheme.Ref] {
				errJSON(c, http.StatusConflict, fmt.Errorf("the diagram is already linked to scheme %s; unlink it and save first", d.Scheme.Ref))
				return
			}
		}
	}
	req.FileName = name + ".svg"
	scheme, err := cr.CreateScheme(ctx, req)
	if err != nil {
		bindingError(c, err)
		return
	}
	d.Scheme = &slddoc.SchemeRef{Source: provider, Ref: scheme.Ref, Registered: true}
	rev := newRevision(c)
	if _, err := s.store.SaveRevision(name, d, rev); err != nil {
		errJSON(c, http.StatusInternalServerError, fmt.Errorf("created scheme %s, but saving the diagram failed (link it to that scheme): %w", scheme.Ref, err))
		return
	}
	s.presence.Saved(name, rev)
	scheme.Diagram = name
	c.JSON(http.StatusOK, scheme)
}
