// The build script embeds the exact portable ZIP in this executable.
package main

import (
	"archive/zip"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

var bundle string
var version string // Set from package.json by scripts/pack-release.cjs.
var box = syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")

func prompt(message string, style uintptr) uintptr {
	msg, _ := syscall.UTF16PtrFromString(message)
	title, _ := syscall.UTF16PtrFromString("Codex Pets")
	answer, _, _ := box.Call(0, uintptr(unsafe.Pointer(msg)), uintptr(unsafe.Pointer(title)), style|0x10000)
	return answer
}
func install() error {
	var dest string
	switch len(os.Args) {
	case 1:
		root, err := os.UserCacheDir()
		if err != nil {
			return err
		}
		dest = filepath.Join(root, "codex-pets-"+version)
	case 2:
		dest = filepath.Clean(os.Args[1])
	default:
		return errors.New("pass at most one installation directory")
	}
	if !filepath.IsAbs(dest) {
		return errors.New("choose an absolute path / 请使用绝对路径")
	}
	if prompt("Install Codex Pets "+version+" in this new folder?\n安装到以下新目录？\n\n"+dest+"\n\nThe installer will leave existing folders untouched.\n安装程序不会覆盖已有目录。", 0x24) != 6 {
		return nil
	}
	r := strings.NewReader(bundle)
	z, err := zip.NewReader(r, r.Size())
	if err != nil {
		return err
	}
	if err = extract(z, dest); err != nil {
		return err
	}
	prompt("Installed / 已安装\n"+dest+"\n\nQuit any running pets first. Open App\\PetRoom.exe to start manually. See START-HERE.txt for automatic startup.\n请先退出正在运行的桌宠。双击 App\\PetRoom.exe 即可手动启动。自动跟随设置见 START-HERE.txt。", 0x40)
	return exec.Command(filepath.Join(os.Getenv("SystemRoot"), "explorer.exe"), dest).Start()
}
func main() {
	if err := install(); err != nil {
		prompt(err.Error(), 0x10)
		os.Exit(1)
	}
}
