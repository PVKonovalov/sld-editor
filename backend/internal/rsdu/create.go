package rsdu

import (
	"context"
	"database/sql"
	"fmt"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"sld-editor/internal/binding"
)

const (
	seqGroup = "VS_GROUP_S"
	// folderType is the VS_GROUP.ID_TYPE (SYS_OTYP) of a plain folder.
	folderType = 1
)

// inTx runs f in a transaction, committed when f succeeds.
func (p *Provider) inTx(ctx context.Context, f func(context.Context, Tx) error) error {
	begin, ok := p.read.(Beginner)
	if !ok {
		return fmt.Errorf("%w: the connection can't write", binding.ErrNotImplemented)
	}
	ctx, cancel := context.WithTimeout(ctx, exportTimeout)
	defer cancel()
	tx, err := begin.Begin(ctx)
	if err != nil {
		return err
	}
	if err := f(ctx, tx); err != nil {
		_ = tx.Rollback()
		return err
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("rsdu: commit: %w", err)
	}
	return nil
}

// checkName returns name trimmed, refusing an empty or too long one.
func checkName(what, name string) (string, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return "", fmt.Errorf("%w: the %s is empty", binding.ErrInvalid, what)
	}
	if utf8.RuneCountInString(name) > maxText {
		return "", fmt.Errorf("%w: the %s is longer than %d characters", binding.ErrInvalid, what, maxText)
	}
	return name, nil
}

func (p *Provider) readGroups(ctx context.Context, q Querier) ([]binding.SchemeGroup, error) {
	var groups []binding.SchemeGroup
	err := each(ctx, q, p.d.SQL(sqlSchemeGroups), func(r Rows) error {
		var id int64
		var parent sql.NullInt64
		var name sql.NullString
		if err := r.Scan(&id, &parent, &name); err != nil {
			return err
		}
		g := binding.SchemeGroup{ID: strconv.FormatInt(id, 10), Name: name.String}
		if parent.Valid && parent.Int64 != 0 && parent.Int64 != id {
			g.Parent = strconv.FormatInt(parent.Int64, 10)
		}
		groups = append(groups, g)
		return nil
	})
	return groups, err
}

// findGroup returns the folder id of groups.
func findGroup(groups []binding.SchemeGroup, id string) (binding.SchemeGroup, error) {
	i := slices.IndexFunc(groups, func(g binding.SchemeGroup) bool { return g.ID == id })
	if i < 0 {
		return binding.SchemeGroup{}, fmt.Errorf("%w: scheme folder %s", binding.ErrNotFound, id)
	}
	return groups[i], nil
}

// checkSibling refuses a name another folder of parent, other than self, has (letter case ignored).
func checkSibling(groups []binding.SchemeGroup, parent, self, name string) error {
	for _, g := range groups {
		if g.Parent == parent && g.ID != self && strings.EqualFold(strings.TrimSpace(g.Name), name) {
			return fmt.Errorf("%w: the folder %q already exists", binding.ErrConflict, name)
		}
	}
	return nil
}

// CreateSchemeGroup inserts a VS_GROUP row named name, also its alias, under parent ("" = none).
func (p *Provider) CreateSchemeGroup(ctx context.Context, parent, name string) (*binding.SchemeGroup, error) {
	name, err := checkName("folder name", name)
	if err != nil {
		return nil, err
	}
	var parentID any
	if parent != "" {
		if parentID, err = parseID("scheme folder", parent); err != nil {
			return nil, err
		}
	}
	res := &binding.SchemeGroup{Parent: parent, Name: name}
	err = p.inTx(ctx, func(ctx context.Context, tx Tx) error {
		groups, err := p.readGroups(ctx, tx)
		if err != nil {
			return err
		}
		if parent != "" {
			if _, err := findGroup(groups, parent); err != nil {
				return err
			}
		}
		if err := checkSibling(groups, parent, "", name); err != nil {
			return err
		}
		ids, err := p.nextVals(ctx, tx, seqGroup, 1)
		if err != nil {
			return err
		}
		res.ID = strconv.FormatInt(ids[0], 10)
		_, err = tx.Exec(ctx, p.d.SQL(sqlInsertGroup), ids[0], parentID, folderType, name, name)
		return err
	})
	if err != nil {
		return nil, err
	}
	return res, nil
}

// RenameSchemeGroup sets VS_GROUP.NAME of id; an ALIAS that repeats the former name follows it.
func (p *Provider) RenameSchemeGroup(ctx context.Context, id, name string) (*binding.SchemeGroup, error) {
	name, err := checkName("folder name", name)
	if err != nil {
		return nil, err
	}
	n, err := parseID("scheme folder", id)
	if err != nil {
		return nil, err
	}
	var res binding.SchemeGroup
	err = p.inTx(ctx, func(ctx context.Context, tx Tx) error {
		groups, err := p.readGroups(ctx, tx)
		if err != nil {
			return err
		}
		if res, err = findGroup(groups, id); err != nil {
			return err
		}
		if err := checkSibling(groups, res.Parent, id, name); err != nil {
			return err
		}
		res.Name = name
		// The alias first: its condition reads the former name.
		if _, err := tx.Exec(ctx, p.d.SQL(sqlRenameGroupAlias), name, n); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, p.d.SQL(sqlRenameGroup), name, n)
		return err
	})
	if err != nil {
		return nil, err
	}
	return &res, nil
}

// DeleteSchemeGroup deletes the VS_GROUP row id when no VS_GROUP or VS_FORM row is in it.
func (p *Provider) DeleteSchemeGroup(ctx context.Context, id string) error {
	n, err := parseID("scheme folder", id)
	if err != nil {
		return err
	}
	return p.inTx(ctx, func(ctx context.Context, tx Tx) error {
		groups, err := p.readGroups(ctx, tx)
		if err != nil {
			return err
		}
		g, err := findGroup(groups, id)
		if err != nil {
			return err
		}
		var schemes int64
		if err := each(ctx, tx, p.d.SQL(sqlCountGroupForms), func(r Rows) error { return r.Scan(&schemes) }, n); err != nil {
			return err
		}
		if schemes > 0 || slices.ContainsFunc(groups, func(c binding.SchemeGroup) bool { return c.Parent == id }) {
			return fmt.Errorf("%w: the folder %q is not empty", binding.ErrConflict, g.Name)
		}
		_, err = tx.Exec(ctx, p.d.SQL(sqlDeleteGroup), n)
		return err
	})
}

// CreateScheme inserts a VS_FORM row of the configured scheme type, refusing a file name whose picture another scheme
// already uses.
func (p *Provider) CreateScheme(ctx context.Context, s binding.NewScheme) (*binding.Scheme, error) {
	name, err := checkName("scheme name", s.Name)
	if err != nil {
		return nil, err
	}
	alias, err := checkName("scheme alias", firstNonEmpty(strings.TrimSpace(s.Alias), name))
	if err != nil {
		return nil, err
	}
	file, err := checkName("file name", s.FileName)
	if err != nil {
		return nil, err
	}
	group, err := parseID("scheme folder", s.Group)
	if err != nil {
		return nil, err
	}
	types, err := p.SchemeTypes(ctx)
	if err != nil {
		return nil, err
	}
	dtyp := strconv.Itoa(p.cfg.SchemeType)
	if !slices.ContainsFunc(types, func(t binding.SchemeType) bool { return t.ID == dtyp }) {
		return nil, fmt.Errorf("%w: bindings.rsdu.scheme_type is not a scheme type", binding.ErrNotConfigured)
	}
	groups, err := p.SchemeGroups(ctx)
	if err != nil {
		return nil, err
	}
	if _, err := findGroup(groups, s.Group); err != nil {
		return nil, err
	}
	svg, err := svgFile(file, p.cfg.SVG.FullPath)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", binding.ErrInvalid, err)
	}
	schemes, err := p.allSchemes(ctx)
	if err != nil {
		return nil, err
	}
	if clash := svgClash(svg, "", schemes, p.cfg.SVG.FullPath); len(clash) > 0 {
		return nil, fmt.Errorf("%w: the scheme %q (%s) already uses the picture %s", binding.ErrConflict, clash[0].Name, clash[0].Ref, svg)
	}
	res := &binding.Scheme{Group: s.Group, Name: name, Alias: alias, TypeID: dtyp, FileName: file}
	err = p.inTx(ctx, func(ctx context.Context, tx Tx) error {
		ids, err := p.nextVals(ctx, tx, seqForm, 1)
		if err != nil {
			return err
		}
		res.Ref = strconv.FormatInt(ids[0], 10)
		_, err = tx.Exec(ctx, p.d.SQL(sqlInsertForm), ids[0], group, int64(p.cfg.SchemeType), name, alias, file, time.Now().Unix())
		return err
	})
	if err != nil {
		return nil, err
	}
	return res, nil
}
