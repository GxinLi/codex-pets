package main

// Apply only the client files built into this patch. No installer service,
// elevation, network, Codex preference edits or process termination.
import (
	"bytes"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"time"
)

// Populated in the temporary build directory by scripts/pack-update.cjs.
var payload map[string]string
var version = "0.0.2"

func launcher(base string) string { return filepath.Join(base, "CodexPets.exe") }
func app(base string) string      { return filepath.Join(base, "App", "resources", "app") }
func plugin(base string) string   { return filepath.Join(app(base), "plugins", "codex-pet") }

func valid(base string) bool {
	if !filepath.IsAbs(base) {
		return false
	}
	for _, name := range []string{launcher(base), filepath.Join(base, "App", "PetRoom.exe"), filepath.Join(app(base), "bootstrap.cjs")} {
		info, err := os.Lstat(name)
		if err != nil || !info.Mode().IsRegular() {
			return false
		}
	}
	raw, err := os.ReadFile(filepath.Join(app(base), "package.json"))
	var info struct{ Name, Version, Main string }
	if err != nil || json.Unmarshal(raw, &info) != nil || info.Main != "bootstrap.cjs" {
		return false
	}
	if info.Name == "codex-pets" {
		return info.Version == version || info.Version == "0.0.1"
	}
	// Retain the pre-publication installs with their existing startup shortcuts.
	return info.Name == "codex-pet-room" && regexp.MustCompile("^1[.][2-6][.]0$").MatchString(info.Version)
}

func locate(args []string) (string, error) {
	if len(args) == 1 {
		base, err := filepath.Abs(args[0])
		if err == nil && valid(base) {
			return base, nil
		}
		return "", fmt.Errorf("invalid CodexPets folder %q", args[0])
	}
	if len(args) > 1 {
		return "", errors.New("usage: Update-Pets.exe [CodexPets folder]")
	}
	// The opt-in login shortcut also covers custom installation paths.
	if runtime.GOOS == "windows" {
		ps := filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
		cmd := "$p=Join-Path ([Environment]::GetFolderPath('Startup')) 'PetRoom-Codex.lnk'; " +
			"if(Test-Path -LiteralPath $p){$s=New-Object -ComObject WScript.Shell; " +
			"[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);$s.CreateShortcut($p).TargetPath}"
		out, err := exec.Command(ps, "-NoProfile", "-NonInteractive", "-Command", cmd).Output()
		exe := strings.TrimSpace(string(out))
		if err == nil && strings.EqualFold(filepath.Base(exe), "CodexPets.exe") && valid(filepath.Dir(exe)) {
			return filepath.Dir(exe), nil
		}
	}
	home, _ := os.UserHomeDir()
	var fallback string
	for _, parent := range []string{os.Getenv("LOCALAPPDATA"), home} {
		base := filepath.Join(parent, "codex-pets")
		if !valid(base) {
			base = filepath.Join(parent, "CodexPets")
		}
		if !valid(base) {
			continue
		}
		if _, err := os.Stat(filepath.Join(base, ".runtime", "follow")); err == nil {
			return base, nil
		}
		fallback = base
	}
	if fallback != "" {
		return fallback, nil
	}
	return "", errors.New("cannot find CodexPets. Run Update-Pets.exe with the folder containing CodexPets.exe")
}

func resume(base string) error {
	cmd := exec.Command(launcher(base), "--watch")
	cmd.Dir = base
	if err := cmd.Start(); err != nil {
		return err
	}
	return cmd.Process.Release()
}

func apply(base string, files map[string]string, delay time.Duration, restart func(string) error) (err error) {
	if !valid(base) || len(files) == 0 {
		return errors.New("invalid installation or empty patch")
	}
	dir := filepath.Join(base, ".runtime")
	if err = os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	// Share the update lock and follow flag with the 1.4 patcher.
	lock := filepath.Join(dir, "update-1.4.lock")
	if err = os.Mkdir(lock, 0700); err != nil {
		return fmt.Errorf("another update may be running: %w", err)
	}
	defer os.Remove(lock)
	changed := make(map[string][]byte)
	for rel, content := range files {
		if !filepath.IsLocal(rel) {
			return errors.New("invalid patch path")
		}
		dst := filepath.Join(plugin(base), rel)
		info, e := os.Lstat(dst)
		if os.IsNotExist(e) && rel != "public/room.js" {
			// Older clients have no video directory or title reader.
			changed[rel] = nil
			continue
		}
		if e != nil {
			return e
		}
		if !info.Mode().IsRegular() {
			return fmt.Errorf("expected regular file %s", dst)
		}
		data, e := os.ReadFile(dst)
		if e != nil {
			return e
		}
		if !bytes.Equal(data, []byte(content)) {
			changed[rel] = data
		}
	}
	if len(changed) == 0 {
		return nil
	}

	backup, err := os.MkdirTemp(dir, "backup-before-"+version+"-")
	if err != nil {
		return err
	}
	stage, err := os.MkdirTemp(dir, "stage-"+version+"-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(stage)
	for rel, original := range changed {
		for _, folder := range []string{backup, stage} {
			if err = os.MkdirAll(filepath.Dir(filepath.Join(folder, rel)), 0700); err != nil {
				return err
			}
		}
		if original != nil {
			if err = os.WriteFile(filepath.Join(backup, rel), original, 0600); err != nil {
				return err
			}
		}
		if err = os.MkdirAll(filepath.Dir(filepath.Join(plugin(base), rel)), 0700); err != nil {
			return err
		}
		if err = os.WriteFile(filepath.Join(stage, rel), []byte(files[rel]), 0600); err != nil {
			return err
		}
	}
	fmt.Println("Backup:", backup)
	flag := filepath.Join(dir, "follow")
	paused := filepath.Join(dir, "follow.paused-1.4")
	if _, e := os.Stat(paused); !os.IsNotExist(e) {
		return errors.New("restore .runtime/follow.paused-1.4 to follow before retrying")
	}
	if e := os.Rename(flag, paused); e == nil {
		defer func() {
			if e := os.Rename(paused, flag); e != nil {
				err = errors.Join(err, e)
				return
			}
			err = errors.Join(err, restart(base))
		}()
		// Watcher polls every 1.5 s, the renderer checks its owner every 0.5 s.
		time.Sleep(delay)
	} else if !os.IsNotExist(e) {
		return e
	}

	var done []string
	for rel := range changed {
		dst := filepath.Join(plugin(base), rel)
		if err = os.Rename(filepath.Join(stage, rel), dst); err != nil {
			break
		}
		done = append(done, rel)
		var data []byte
		data, err = os.ReadFile(dst)
		if err != nil {
			break
		}
		if string(data) != files[rel] {
			err = fmt.Errorf("could not verify %s", rel)
			break
		}
	}
	if err != nil {
		for _, rel := range done {
			dst := filepath.Join(plugin(base), rel)
			if changed[rel] == nil {
				err = errors.Join(err, os.Remove(dst))
			} else {
				err = errors.Join(err, os.Rename(filepath.Join(backup, rel), dst))
			}
		}
	}
	return err
}

// A supplied alias can fill a blank destination in the stock config.
// Preserve existing hosts, privacy preferences and extra settings.
func connection(base, host string) error {
	if host == "" {
		return nil
	}
	if !regexp.MustCompile("^([A-Za-z0-9_.][A-Za-z0-9_.-]*@)?[A-Za-z0-9_][A-Za-z0-9_.-]{0,252}$").MatchString(host) {
		return errors.New("invalid SSH alias")
	}
	if _, err := os.Stat(filepath.Join(plugin(base), "public", "room.js")); err != nil {
		return err
	}
	cfg := filepath.Join(base, "pet.config.json")
	f, err := os.OpenFile(cfg, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if os.IsExist(err) {
		info, e := os.Lstat(cfg)
		if e != nil || !info.Mode().IsRegular() {
			return errors.New("expected a regular pet.config.json")
		}
		raw, e := os.ReadFile(cfg)
		if e != nil {
			return e
		}
		var settings map[string]json.RawMessage
		if json.Unmarshal(bytes.TrimPrefix(raw, []byte{0xef, 0xbb, 0xbf}), &settings) != nil || settings == nil {
			return errors.New("invalid pet.config.json")
		}
		if dest, ok := settings["sshHost"]; ok && string(dest) != `""` {
			return nil
		}
		settings["sshHost"], _ = json.Marshal(host)
		if mode := string(settings["mode"]); mode == "" || mode == `"auto"` {
			settings["mode"] = json.RawMessage(`"observer"`)
		}
		tmp, e := os.CreateTemp(base, ".pet-config-*")
		if e != nil {
			return e
		}
		defer os.Remove(tmp.Name())
		if e = json.NewEncoder(tmp).Encode(settings); e != nil {
			tmp.Close()
			return e
		}
		if e = tmp.Close(); e != nil {
			return e
		}
		return os.Rename(tmp.Name(), cfg)
	}
	if err != nil {
		return err
	}
	defer f.Close()
	return json.NewEncoder(f).Encode(map[string]any{"mode": "observer", "sshHost": host, "remotePort": 47431, "sessionTitles": true})
}

func main() {
	host := flag.String("ssh-host", "", "enable separate SSH observation if no host is configured")
	flag.Parse()
	base, err := locate(flag.Args())
	if err == nil {
		err = connection(base, *host)
	}
	if err == nil {
		fmt.Println("Updating CodexPets in", base)
		err = apply(base, payload, 4*time.Second, resume)
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "Update failed:", err)
		os.Exit(1)
	}
	fmt.Println("OK - CodexPets", version)
}
