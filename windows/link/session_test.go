package main

import (
	"errors"
	"os"
	"path/filepath"
	"testing"
)

func TestWatch(t *testing.T) {
	var s session
	starts, stops := 0, 0
	start := func() error { starts++; return nil }
	stop := func() { stops++ }
	for _, found := range []bool{false, true, true, false, true, false, false, false, true} {
		if err := s.update(found, nil, start, stop); err != nil {
			t.Fatal(err)
		}
	}
	if starts != 2 || stops != 1 || !s.active {
		t.Fatal(starts, stops, s)
	}
	for i := 0; i < 3; i++ {
		s.update(false, errors.New("snapshot unavailable"), start, stop)
	}
	if stops != 1 || !s.active {
		t.Fatal("failed snapshot stopped the desktop")
	}
}
func TestIgnoreCli(t *testing.T) {
	dir := t.TempDir()
	exe := filepath.Join(dir, "Codex.exe")
	if desktop(exe) {
		t.Fatal("CLI activated GUI")
	}
	if err := os.WriteFile(filepath.Join(dir, "chrome_100_percent.pak"), []byte("test"), 0600); err != nil {
		t.Fatal(err)
	}
	if !desktop(exe) || !desktop(filepath.Join(dir, "codex.exe")) || desktop(filepath.Join(dir, "PetRoom.exe")) {
		t.Fatal("unrecognized desktop")
	}
}

func TestWindowsStoreNames(t *testing.T) {
	if !codexFamily("OpenAI.Codex_2p2nqsd0c76g0") || codexFamily("OpenAI.ChatGPT-Desktop_2p2nqsd0c76g0") || codexFamily("Other.Codex_any") {
		t.Fatal("Store package identity mismatch")
	}
	dir := t.TempDir()
	for _, name := range []string{"ChatGPT.exe", "Codex.exe", "CHATGPT.EXE"} {
		if !candidate(name) || !desktop(filepath.Join(dir, "OpenAI.Codex_26.1218.6710.0_x64__2p2nqsd0c76g0", "app", name)) {
			t.Fatal("Codex desktop not recognized", name)
		}
	}
	if desktop(filepath.Join(dir, "OpenAI.Codex_26.1218.6710.0_x64__2p2nqsd0c76g0", "app", "resources", "codex.exe")) {
		t.Fatal("bundled CLI recognized as desktop")
	}
	if err := os.WriteFile(filepath.Join(dir, "chrome_100_percent.pak"), []byte("test"), 0600); err != nil {
		t.Fatal(err)
	}
	if desktop(filepath.Join(dir, "ChatGPT.exe")) || candidate("PetRoom.exe") {
		t.Fatal("unrelated app matched")
	}
}
