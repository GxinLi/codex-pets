package main

import (
	"os"
	"path/filepath"
	"strings"
)

type session struct {
	active bool
	misses int
}

// Ignore a transient failed scan during an update. Explicit Quit in the tray
// must not cause another launch before the next Codex session.
func (s *session) update(found bool, scanErr error, start func() error, stop func()) error {
	if scanErr != nil {
		return nil
	}
	if found {
		s.misses = 0
		if s.active {
			return nil
		}
		if err := start(); err != nil {
			return err
		}
		s.active = true
	} else if s.active {
		s.misses++
		if s.misses >= 2 {
			s.active = false
			s.misses = 0
			stop()
		}
	}
	return nil
}

func candidate(name string) bool {
	return strings.EqualFold(name, "Codex.exe") || strings.EqualFold(name, "ChatGPT.exe")
}

func codexFamily(family string) bool {
	name, publisher, ok := strings.Cut(family, "_")
	return ok && strings.EqualFold(name, "OpenAI.Codex") && publisher != ""
}

func desktop(executable string) bool {
	name := filepath.Base(executable)
	if !candidate(name) {
		return false
	}
	base := filepath.Dir(executable)
	// A Store installation can protect app.asar from directory traversal.
	// Accept the Codex package layout as a fallback to its process identity.
	product := filepath.Base(filepath.Dir(base))
	if strings.EqualFold(filepath.Base(base), "app") && codexFamily(product) {
		return true
	}
	if strings.EqualFold(name, "ChatGPT.exe") && !strings.EqualFold(product, "Codex") &&
		!strings.EqualFold(filepath.Base(base), "Codex") {
		return false
	}
	// The command-line client is also called codex.exe. Only the GUI has
	// Electron resources adjacent to its executable.
	for _, marker := range []string{"resources/app.asar", "chrome_100_percent.pak"} {
		if f, err := os.Stat(filepath.Join(base, marker)); err == nil && !f.IsDir() {
			return true
		}
	}
	return false
}
