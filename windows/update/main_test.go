package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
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

// Exercise upgrading a public installation even when building the first version.
func testNextVersion(t *testing.T) {
	t.Helper()
	original := version
	t.Cleanup(func() { version = original })
	version = "0.0.2"
}

func TestPatch(t *testing.T) {
	testNextVersion(t)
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
		if _, err := apply(base, files, 0, restart); err == nil || starts != 0 {
			t.Fatal("missing files accepted")
		}
		for rel := range files {
			put(t, filepath.Join(plugin(base), rel), "old")
		}
		// Re-running the patch should not stop the pets a second time.
		for i := 0; i < 2; i++ {
			if backup, err := apply(base, files, 0, restart); err != nil || (backup != "") != (i == 0) {
				t.Fatal("unexpected update result", backup, err)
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
		pkg := filepath.Join(app(base), "package.json")
		if v == "0.0.1" {
			check(t, filepath.Join(matches[0], "app-package.json"), manifest)
			checkVersion(t, pkg)
		} else {
			check(t, pkg, manifest)
		}
		for rel, text := range files {
			check(t, filepath.Join(plugin(base), rel), text)
			check(t, filepath.Join(matches[0], rel), "old")
		}
	}
}

func checkVersion(t *testing.T, path string) {
	t.Helper()
	data, err := os.ReadFile(path)
	var pkg manifest
	if err != nil || json.Unmarshal(data, &pkg) != nil || pkg.Version != version || pkg.Main != "bootstrap.cjs" || pkg.Name != "codex-pets" {
		t.Fatal("wrong app manifest", string(data), err)
	}
}

func install(t *testing.T, base string) {
	t.Helper()
	put(t, launcher(base), "watcher")
	put(t, filepath.Join(base, "App", "PetRoom.exe"), "runtime")
	put(t, filepath.Join(app(base), "bootstrap.cjs"), "ok")
	put(t, filepath.Join(app(base), "package.json"), `{"name":"codex-pets","main":"bootstrap.cjs","version":"0.0.1","productName":"Codex Pets"}`)
	put(t, filepath.Join(plugin(base), "public", "room.js"), "current")
}

func TestDiscovery(t *testing.T) {
	root := t.TempDir()
	t.Setenv("HOME", root)
	t.Setenv("USERPROFILE", root)
	t.Setenv("LOCALAPPDATA", root)
	empty := func() string { return "" }
	if detect("", empty) != "" {
		t.Fatal("unexpected installation")
	}
	versioned := filepath.Join(root, "codex-pets-"+version)
	install(t, versioned)
	if detect("", empty) != versioned {
		t.Fatal("versioned installation was not found")
	}
	first := filepath.Join(root, "codex-pets")
	second := filepath.Join(root, "CodexPets")
	other := filepath.Join(root, "我的 Codex Pets")
	for _, base := range []string{first, second, other} {
		install(t, base)
	}
	put(t, filepath.Join(second, ".runtime", "follow"), "enabled")
	shortcut := func() string { return launcher(other) }
	if detect("", empty) != second || detect("", shortcut) != other || detect(filepath.Join(first, "update.exe"), shortcut) != first {
		t.Fatal("expected adjacent installation, then login shortcut, then active default")
	}
	if installDir(other) != other || installDir(launcher(other)) != other || installDir(filepath.Join(other, "App", "PetRoom.exe")) != "" {
		t.Fatal("expected installation folder or CodexPets.exe")
	}
	put(t, filepath.Join(app(other), "package.json"), `{"name":"codex-pets","main":"bootstrap.cjs","version":"9.0.0"}`)
	if installDir(other) != "" || detect("", shortcut) != second {
		t.Fatal("newer installation must not be downgraded")
	}
}

type testDialogs struct {
	selected string
	message  string
	failed   bool
}

func (ui *testDialogs) choose(string) (string, error) { return ui.selected, nil }
func (ui *testDialogs) notify(message string, failed bool) {
	ui.message, ui.failed = message, failed
}

func TestInteractiveUpdate(t *testing.T) {
	testNextVersion(t)
	base := filepath.Join(t.TempDir(), "Custom Folder")
	install(t, base)
	oldPayload := payload
	t.Cleanup(func() { payload = oldPayload })
	// The original updater replaced the plugin but missed the app version.
	payload = map[string]string{"public/room.js": "current"}
	shortcut := func() string { return launcher(base) }
	ui := new(testDialogs)
	if run([]string{"--ssh-host", "test"}, ui, shortcut) != 0 || ui.message != "" {
		t.Fatal("cancel should exit quietly")
	}
	for _, path := range []string{"pet.config.json", ".runtime"} {
		if _, err := os.Stat(filepath.Join(base, path)); !os.IsNotExist(err) {
			t.Fatal("cancellation wrote files", err)
		}
	}
	ui.selected = base
	if run([]string{filepath.Join(base, "missing")}, ui, shortcut) != 1 || !ui.failed {
		t.Fatal("invalid explicit location must show an error")
	}
	if run(nil, ui, shortcut) != 0 || ui.failed || !strings.Contains(ui.message, "更新完成") || !strings.Contains(ui.message, base) {
		t.Fatal(ui.message)
	}
	pkg := filepath.Join(app(base), "package.json")
	checkVersion(t, pkg)
	if raw, _ := os.ReadFile(pkg); !strings.Contains(string(raw), "Codex Pets") {
		t.Fatal("lost productName")
	}
	if run(nil, ui, shortcut) != 0 || !strings.Contains(ui.message, "已是当前版本") {
		t.Fatal(ui.message)
	}
	ui.message = ""
	if run([]string{"--silent", base}, ui, shortcut) != 0 || ui.message != "" {
		t.Fatal("silent update displayed a dialog")
	}
}

func TestRollbackOnManifestFailure(t *testing.T) {
	testNextVersion(t)
	base := t.TempDir()
	install(t, base)
	backup, stage := filepath.Join(base, "backup"), filepath.Join(base, "stage")
	list, err := changes(base, map[string]string{"public/room.js": "replacement", "added.js": "new"})
	if err != nil || len(list) != 3 || list[2].dst != filepath.Join(app(base), "package.json") {
		t.Fatal("expected the app version last", err)
	}
	// Simulate losing the staged manifest after installing the plugin.
	for _, item := range list[:2] {
		put(t, filepath.Join(stage, item.rel), string(item.after))
		if item.before != nil {
			put(t, filepath.Join(backup, item.rel), string(item.before))
		}
	}
	if err := commit(stage, backup, list); err == nil {
		t.Fatal("missing manifest accepted")
	}
	check(t, filepath.Join(plugin(base), "public", "room.js"), "current")
	if _, err := os.Stat(filepath.Join(plugin(base), "added.js")); !os.IsNotExist(err) {
		t.Fatal("new file survived rollback", err)
	}
	check(t, list[2].dst, string(list[2].before))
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
