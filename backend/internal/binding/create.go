package binding

import (
	"context"
	"errors"
)

// ErrConflict wraps a provider error for a change its data refuses (a name in use, a folder that is not empty).
var ErrConflict = errors.New("conflict")

// NewScheme is a scheme to create: its Name, Alias ("" = Name), folder Group and picture's file name.
type NewScheme struct {
	Name     string `json:"name"`
	Alias    string `json:"alias"`
	Group    string `json:"group"`
	FileName string `json:"-"`
}

// SchemeCreator is a Linker that can change its scheme folders and register schemes.
type SchemeCreator interface {
	// CreateSchemeGroup creates a folder name in parent ("" = a top-level one).
	CreateSchemeGroup(ctx context.Context, parent, name string) (*SchemeGroup, error)
	// RenameSchemeGroup renames the folder id and returns it.
	RenameSchemeGroup(ctx context.Context, id, name string) (*SchemeGroup, error)
	// DeleteSchemeGroup deletes the folder id, which must hold no folder and no scheme.
	DeleteSchemeGroup(ctx context.Context, id string) error
	// CreateScheme registers s, without components or bindings.
	CreateScheme(ctx context.Context, s NewScheme) (*Scheme, error)
}
