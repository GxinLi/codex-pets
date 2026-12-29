package main

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"time"
	"unicode/utf16"
	"unsafe"
)

// The login shortcut is optional. Missing or unavailable PowerShell must
// never prevent an update or leave a separate console on the desktop.
func shortcutTarget() string {
	ps := filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
	script := "$p=Join-Path ([Environment]::GetFolderPath('Startup')) 'PetRoom-Codex.lnk'; " +
		"if(Test-Path -LiteralPath $p){$s=New-Object -ComObject WScript.Shell; " +
		"[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);$s.CreateShortcut($p).TargetPath}"
	ctx, cancel := context.WithTimeout(context.Background(), 4*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, ps, "-NoProfile", "-NonInteractive", "-Command", script)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000} // CREATE_NO_WINDOW
	out, err := cmd.Output()
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(out))
}

var (
	messageBox    = syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	commonDialogs = syscall.NewLazyDLL("comdlg32.dll")
	openFile      = commonDialogs.NewProc("GetOpenFileNameW")
	dialogError   = commonDialogs.NewProc("CommDlgExtendedError")
)

func wide(s string) *uint16 {
	ptr, _ := syscall.UTF16PtrFromString(s)
	return ptr
}

func prompt(text string, style uintptr) uintptr {
	title := wide("Codex Pets " + version + " · Update / 更新")
	answer, _, _ := messageBox.Call(0, uintptr(unsafe.Pointer(wide(text))), uintptr(unsafe.Pointer(title)), style|0x10000)
	return answer
}

type windowsDialogs struct{}

func (windowsDialogs) notify(text string, failed bool) {
	if failed {
		prompt(text, 0x10) // MB_ICONERROR
	} else {
		prompt(text, 0x40) // MB_ICONINFORMATION
	}
}

// OPENFILENAMEW for the native Windows file picker.
type openFileName struct {
	size                         uint32
	owner, instance              uintptr
	filter, customFilter         *uint16
	maxCustomFilter, filterIndex uint32
	file                         *uint16
	maxFile                      uint32
	fileTitle                    *uint16
	maxFileTitle                 uint32
	initialDir, title            *uint16
	flags                        uint32
	fileOffset, fileExtension    uint16
	defaultExt                   *uint16
	customData, hook             uintptr
	templateName                 *uint16
	reserved                     uintptr
	reservedFlags, flagsEx       uint32
}

func pickLauncher() (string, error) {
	filter := utf16.Encode([]rune("Codex Pets (CodexPets.exe)\x00CodexPets.exe\x00\x00"))
	buf := make([]uint16, 32768)
	dialog := openFileName{
		size:   uint32(unsafe.Sizeof(openFileName{})),
		filter: &filter[0], filterIndex: 1,
		file: &buf[0], maxFile: uint32(len(buf)),
		title: wide("Select the installed CodexPets.exe / 请选择原安装目录中的 CodexPets.exe"),
		// Explorer, require an existing file and path, hide read-only,
		// and leave the working directory and Recent list untouched.
		flags: 0x80000 | 0x1000 | 0x800 | 0x4 | 0x8 | 0x2000000,
	}
	ok, _, _ := openFile.Call(uintptr(unsafe.Pointer(&dialog)))
	if ok == 0 {
		code, _, _ := dialogError.Call()
		if code != 0 {
			return "", fmt.Errorf("could not open file picker / 无法打开文件选择器 (0x%x)", code)
		}
		return "", nil
	}
	return syscall.UTF16ToString(buf), nil
}

func (windowsDialogs) choose(base string) (string, error) {
	for {
		if base != "" {
			text := "Update this installation to " + version + "? / 将以下目录更新到 " + version + "？\n\n" + base +
				"\n\nClose the pets panel first. Choose No to select another copy.\n请先关闭桌宠控制面板。选择“否”可更换目录。" +
				"\n\nWait for the result dialog. / 确认后请等待更新结果。"
			switch prompt(text, 0x23) { // MB_YESNOCANCEL | MB_ICONQUESTION
			case 6: // IDYES
				return base, nil
			case 7: // IDNO
			default:
				return "", nil
			}
		}
		path, err := pickLauncher()
		if err != nil || path == "" {
			return "", err
		}
		base = installDir(path)
		if base == "" {
			prompt("Please select CodexPets.exe in a compatible installation.\n请选择兼容版本安装目录中的 CodexPets.exe。\n\n"+path, 0x30)
		}
	}
}

func main() {
	// CommDlgExtendedError reports the error on the calling thread.
	runtime.LockOSThread()
	os.Exit(run(os.Args[1:], windowsDialogs{}, shortcutTarget))
}
