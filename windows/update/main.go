package main

// Apply only the client files built into this patch. No installer service,
// elevation, network, Codex preference edits or process termination.
import (
	"bytes"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

// Populated in the temporary build directory by scripts/pack-update.cjs.
var payload map[string]string
var version = "0.0.1"

func launcher(base string) string { return filepath.Join(base, "CodexPets.exe") }
func app(base string) string      { return filepath.Join(base, "App", "resources", "app") }
func plugin(base string) string   { return filepath.Join(app(base), "plugins", "codex-pet") }

type manifest struct {
	Name, Version, Main string
}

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
	var info manifest
	if err != nil || json.Unmarshal(raw, &info) != nil || info.Main != "bootstrap.cjs" {
		return false
	}
	if info.Name == "codex-pets" {
		return info.Version == version || info.Version == "0.0.1"
	}
	// Retain the pre-publication installs with their existing startup shortcuts.
	return info.Name == "codex-pet-room" && regexp.MustCompile("^1[.][2-6][.]0$").MatchString(info.Version)
}

// A supplied path can be the installation folder or its launcher. Never
// fall back to a different installation when an explicit path is invalid.
func installDir(path string) string {
	if path == "" {
		return ""
	}
	base, err := filepath.Abs(path)
	if err != nil {
		return ""
	}
	if strings.EqualFold(filepath.Base(base), "CodexPets.exe") {
		base = filepath.Dir(base)
	}
	if valid(base) {
		return base
	}
	return ""
}

func detect(exe string, shortcut func() string) string {
	if filepath.IsAbs(exe) && valid(filepath.Dir(exe)) {
		return filepath.Dir(exe)
	}
	if path := shortcut(); strings.EqualFold(filepath.Base(path), "CodexPets.exe") && valid(filepath.Dir(path)) {
		return filepath.Dir(path)
	}
	home, _ := os.UserHomeDir()
	var fallback string
	for _, parent := range []string{os.Getenv("LOCALAPPDATA"), home} {
		for _, name := range []string{"codex-pets-" + version, "codex-pets", "CodexPets"} {
			base := filepath.Join(parent, name)
			if !valid(base) {
				continue
			}
			if _, err := os.Stat(filepath.Join(base, ".runtime", "follow")); err == nil {
				return base
			}
			if fallback == "" {
				fallback = base
			}
		}
	}
	return fallback
}

func resume(base string) error {
	cmd := exec.Command(launcher(base), "--watch")
	cmd.Dir = base
	if err := cmd.Start(); err != nil {
		return err
	}
	return cmd.Process.Release()
}

type change struct {
	rel, dst      string
	before, after []byte
}

func changes(base string, files map[string]string) ([]change, error) {
	var list []change
	for rel, content := range files {
		if !filepath.IsLocal(rel) {
			return nil, errors.New("invalid patch path")
		}
		dst := filepath.Join(plugin(base), rel)
		info, err := os.Lstat(dst)
		if os.IsNotExist(err) && rel != "public/room.js" {
			// Older clients have no video directory or title reader.
			list = append(list, change{rel, dst, nil, []byte(content)})
			continue
		}
		if err != nil {
			return nil, err
		}
		if !info.Mode().IsRegular() {
			return nil, fmt.Errorf("expected regular file %s", dst)
		}
		data, err := os.ReadFile(dst)
		if err != nil {
			return nil, err
		}
		if !bytes.Equal(data, []byte(content)) {
			list = append(list, change{rel, dst, data, []byte(content)})
		}
	}
	// Commit the public app version last, even if the original updater
	// already replaced all plugin files. Legacy shells have their own version.
	path := filepath.Join(app(base), "package.json")
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var pkg map[string]json.RawMessage
	if err := json.Unmarshal(raw, &pkg); err != nil {
		return nil, err
	}
	if string(pkg["name"]) == `"codex-pets"` && string(pkg["version"]) != `"`+version+`"` {
		pkg["version"], _ = json.Marshal(version)
		updated, err := json.MarshalIndent(pkg, "", "  ")
		if err != nil {
			return nil, err
		}
		list = append(list, change{"app-package.json", path, raw, updated})
	}
	return list, nil
}

func apply(base string, files map[string]string, delay time.Duration, restart func(string) error) (backup string, err error) {
	if !valid(base) || len(files) == 0 {
		return "", errors.New("invalid installation or empty patch")
	}
	dir := filepath.Join(base, ".runtime")
	if err = os.MkdirAll(dir, 0700); err != nil {
		return "", err
	}
	// Share the update lock and follow flag with the 1.4 patcher.
	lock := filepath.Join(dir, "update-1.4.lock")
	if err = os.Mkdir(lock, 0700); err != nil {
		return "", fmt.Errorf("another update may be running / 请确认没有其他更新正在运行\n%w", err)
	}
	defer os.Remove(lock)
	list, err := changes(base, files)
	if err != nil || len(list) == 0 {
		return "", err
	}

	backup, err = os.MkdirTemp(dir, "backup-before-"+version+"-")
	if err != nil {
		return "", err
	}
	stage, err := os.MkdirTemp(dir, "stage-"+version+"-")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(stage)
	for _, item := range list {
		for _, folder := range []string{backup, stage} {
			if err = os.MkdirAll(filepath.Dir(filepath.Join(folder, item.rel)), 0700); err != nil {
				return "", err
			}
		}
		if item.before != nil {
			if err = os.WriteFile(filepath.Join(backup, item.rel), item.before, 0600); err != nil {
				return "", err
			}
		}
		if err = os.MkdirAll(filepath.Dir(item.dst), 0700); err != nil {
			return "", err
		}
		if err = os.WriteFile(filepath.Join(stage, item.rel), item.after, 0600); err != nil {
			return "", err
		}
	}
	flag := filepath.Join(dir, "follow")
	paused := filepath.Join(dir, "follow.paused-1.4")
	if _, e := os.Stat(paused); !os.IsNotExist(e) {
		return backup, errors.New("restore .runtime/follow.paused-1.4 to follow before retrying / 请先把 .runtime 下的 follow.paused-1.4 改回 follow")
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
		return backup, e
	}
	return backup, commit(stage, backup, list)
}

func commit(stage, backup string, list []change) error {
	var err error
	done := 0
	for _, item := range list {
		if err = os.Rename(filepath.Join(stage, item.rel), item.dst); err != nil {
			break
		}
		done++
		var data []byte
		data, err = os.ReadFile(item.dst)
		if err != nil {
			break
		}
		if !bytes.Equal(data, item.after) {
			err = fmt.Errorf("could not verify %s", item.dst)
			break
		}
	}
	if err != nil {
		for _, item := range list[:done] {
			if item.before == nil {
				err = errors.Join(err, os.Remove(item.dst))
			} else {
				err = errors.Join(err, os.Rename(filepath.Join(backup, item.rel), item.dst))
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

// Windows supplies native dialogs. The headless build exercises the same
// update path on build hosts and --silent skips all user interaction.
type dialogs interface {
	choose(base string) (string, error)
	notify(text string, failed bool)
}

func run(args []string, ui dialogs, shortcut func() string) int {
	flags := flag.NewFlagSet("Update-Pets", flag.ContinueOnError)
	flags.SetOutput(io.Discard)
	host := flags.String("ssh-host", "", "enable separate SSH observation if no host is configured")
	silent := flags.Bool("silent", false, "skip dialogs")
	err := flags.Parse(args)
	if *silent {
		ui = nil
	}
	var base, backup string
	if err != nil || flags.NArg() > 1 {
		err = errors.New("Usage: Update-Pets.exe [--silent] [--ssh-host alias] [CodexPets folder]")
	} else if flags.NArg() == 1 {
		base = installDir(flags.Arg(0))
		if base == "" {
			err = fmt.Errorf("invalid Codex Pets installation / 无效的安装目录\n%s", flags.Arg(0))
		}
	} else {
		exe, _ := os.Executable()
		base = detect(exe, shortcut)
	}
	if err == nil && ui != nil {
		base, err = ui.choose(base)
		if base == "" && err == nil {
			return 0 // Cancelled before writing anything.
		}
	}
	if err == nil && base == "" {
		err = errors.New("cannot find Codex Pets. Specify the folder containing CodexPets.exe")
	}
	if err == nil {
		err = connection(base, *host)
	}
	if err == nil {
		fmt.Println("Updating CodexPets in", base)
		backup, err = apply(base, payload, 4*time.Second, resume)
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, "Update failed:", err)
		if ui != nil {
			ui.notify("Update failed / 更新失败\n"+base+"\n\n"+err.Error()+
				"\n\nClose the pets panel and check that the installation folder is writable.\n请关闭桌宠控制面板，确认选择了可写的安装目录。", true)
		}
		return 1
	}
	message := "Already up to date / 已是当前版本"
	if backup != "" {
		fmt.Println("Backup:", backup)
		message = "Update complete / 更新完成"
	}
	fmt.Println("OK - CodexPets", version)
	if ui != nil {
		message += "\nCodex Pets " + version + "\n" + base
		if backup != "" {
			message += "\n\nBackup / 备份\n" + backup
		}
		ui.notify(message, false)
	}
	return 0
}
