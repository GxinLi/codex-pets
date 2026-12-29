package main

import (
	"os"
	"path/filepath"
	"testing"
)

func put(t *testing.T, file, text string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(file), 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(file, []byte(text), 0600); err != nil {
		t.Fatal(err)
	}
}
func check(t *testing.T, file, want string) {
	t.Helper()
	b, err := os.ReadFile(file)
	if err != nil || string(b) != want {
		t.Fatal(file, err, "mismatch")
	}
}

func TestPatch(t *testing.T) {
	files := payload
	if len(files) == 0 {
		files = map[string]string{"public/room.js": "new room", "public/rig/motion.js": "new rig"}
	}
	for _, v := range []string{version, "0.0.1", "1.6.0"} {
		enabled := v != version
		base := filepath.Join(t.TempDir(), "我的 Codex Pets")
		flag := filepath.Join(base, ".runtime", "follow")
		prefs := filepath.Join(base, ".runtime", "settings.json")
		put(t, prefs, "custom")
		put(t, launcher(base), "watcher")
		put(t, filepath.Join(base, "App", "PetRoom.exe"), "runtime")
		manifest := "{\"name\":\"codex-pets\",\"version\":\"" + v + "\",\"main\":\"bootstrap.cjs\"}"
		if v == "1.6.0" {
			manifest = "{\"name\":\"codex-pet-room\",\"version\":\"1.6.0\",\"main\":\"bootstrap.cjs\"}"
		}
		put(t, filepath.Join(app(base), "package.json"), manifest)
		put(t, filepath.Join(app(base), "bootstrap.cjs"), "ok")
		if enabled {
			put(t, flag, "enabled")
		}
		starts := 0
		restart := func(got string) error {
			starts++
			if !enabled || got != base {
				t.Fatal("unexpected restart")
			}
			check(t, flag, "enabled")
			return nil
		}
		if err := apply(base, files, 0, restart); err == nil || starts != 0 {
			t.Fatal("missing files accepted")
		}
		for rel := range files {
			put(t, filepath.Join(plugin(base), rel), "old")
		}
		// Re-running the patch should not stop the pets a second time.
		for i := 0; i < 2; i++ {
			if err := apply(base, files, 0, restart); err != nil {
				t.Fatal(err)
			}
		}
		if enabled && starts != 1 {
			t.Fatal("expected one restart")
		}
		if !enabled {
			if _, err := os.Stat(flag); !os.IsNotExist(err) {
				t.Fatal("enabled without consent")
			}
		}
		check(t, prefs, "custom")
		check(t, launcher(base), "watcher")
		matches, _ := filepath.Glob(filepath.Join(base, ".runtime", "backup-before-"+version+"-*"))
		if len(matches) != 1 {
			t.Fatal("expected one backup")
		}
		for rel, text := range files {
			check(t, filepath.Join(plugin(base), rel), text)
			check(t, filepath.Join(matches[0], rel), "old")
		}
	}
}
func TestConnection(t *testing.T) {
	dir := t.TempDir()
	put(t, filepath.Join(plugin(dir), "public", "room.js"), "room")
	if connection(dir, "-oProxyCommand=x") == nil {
		t.Fatal("host option accepted")
	}
	if err := connection(dir, "user@devbox"); err != nil {
		t.Fatal(err)
	}
	config := filepath.Join(dir, "pet.config.json")
	b, err := os.ReadFile(config)
	if err != nil {
		t.Fatal(err)
	}
	if string(b) != "{\"mode\":\"observer\",\"remotePort\":47431,\"sessionTitles\":true,\"sshHost\":\"user@devbox\"}\n" {
		t.Fatal(string(b))
	}
	if err := connection(dir, "otherhost"); err != nil {
		t.Fatal(err)
	}
	check(t, config, string(b))
	put(t, config, `{"sshHost":"","sessionTitles":false,"mode":"auto"}`)
	if err := connection(dir, "devbox"); err != nil {
		t.Fatal(err)
	}
	check(t, config, `{"mode":"observer","sessionTitles":false,"sshHost":"devbox"}`+"\n")
}
