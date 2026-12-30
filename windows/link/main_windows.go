//go:build windows

// Start the companion directly or manage the optional Codex session watcher.
package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

var (
	kernel         = syscall.NewLazyDLL("kernel32.dll")
	processSession = kernel.NewProc("ProcessIdToSessionId")
	processImage   = kernel.NewProc("QueryFullProcessImageNameW")
	processFamily  = kernel.NewProc("GetPackageFamilyName")
	messageBox     = syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
)

func wide(s string) *uint16 { p, _ := syscall.UTF16PtrFromString(s); return p }
func prompt(s string, kind uintptr) uintptr {
	r, _, _ := messageBox.Call(0, uintptr(unsafe.Pointer(wide(s))), uintptr(unsafe.Pointer(wide("Codex Pets · 桌角小队"))), kind|0x10000)
	return r
}
func sessionID(pid uint32) (uint32, bool) {
	var n uint32
	ok, _, _ := processSession.Call(uintptr(pid), uintptr(unsafe.Pointer(&n)))
	return n, ok != 0
}
func desktopProcess(pid uint32, name string) bool {
	h, err := syscall.OpenProcess(0x1000, false, pid) // PROCESS_QUERY_LIMITED_INFORMATION
	if err != nil {
		return false
	}
	defer syscall.CloseHandle(h)
	// Current Windows releases of OpenAI.Codex can run as ChatGPT.exe.
	// Query the package, so the unrelated standalone ChatGPT app stays ignored.
	if strings.EqualFold(name, "ChatGPT.exe") && processFamily.Find() == nil {
		var family [256]uint16
		length := uint32(len(family))
		rc, _, _ := processFamily.Call(uintptr(h), uintptr(unsafe.Pointer(&length)), uintptr(unsafe.Pointer(&family[0])))
		if rc == 0 {
			return codexFamily(syscall.UTF16ToString(family[:]))
		}
	}
	buf := make([]uint16, 32768)
	n := uint32(len(buf))
	ok, _, _ := processImage.Call(uintptr(h), 0, uintptr(unsafe.Pointer(&buf[0])), uintptr(unsafe.Pointer(&n)))
	if ok == 0 {
		return false
	}
	return desktop(syscall.UTF16ToString(buf[:n]))
}
func running(mySession uint32) (bool, error) {
	snap, err := syscall.CreateToolhelp32Snapshot(syscall.TH32CS_SNAPPROCESS, 0)
	if err != nil {
		return false, err
	}
	defer syscall.CloseHandle(snap)
	var p syscall.ProcessEntry32
	p.Size = uint32(unsafe.Sizeof(p))
	for err = syscall.Process32First(snap, &p); err == nil; err = syscall.Process32Next(snap, &p) {
		name := syscall.UTF16ToString(p.ExeFile[:])
		if !candidate(name) {
			continue
		}
		if s, ok := sessionID(p.ProcessID); ok && s == mySession && desktopProcess(p.ProcessID, name) {
			return true, nil
		}
	}
	if err == syscall.ERROR_NO_MORE_FILES {
		return false, nil
	}
	return false, err
}

// Use the current user's Startup folder. No administrator privileges or
// changes to the Codex installation, shortcut, executable or configuration.
func shortcut(exe string, remove bool) error {
	code := "$ErrorActionPreference='Stop'; $w=New-Object -ComObject WScript.Shell; " +
		"$link=Join-Path ([Environment]::GetFolderPath('Startup')) 'PetRoom-Codex.lnk'; " +
		"$sc=$w.CreateShortcut($link); " +
		"if((Test-Path -LiteralPath $link) -and $sc.TargetPath -ne $env:PET_SETUP_PATH){throw 'Other installation'}; "
	if remove {
		code += "if(Test-Path -LiteralPath $link){Remove-Item -LiteralPath $link}"
	} else {
		code += "$sc.TargetPath=$env:PET_SETUP_PATH;$sc.WorkingDirectory=Split-Path -LiteralPath $env:PET_SETUP_PATH;" +
			"$sc.Arguments='--watch';$sc.Description='Codex Pets';$sc.Save()"
	}
	ps := filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
	cmd := exec.Command(ps, "-NoProfile", "-NonInteractive", "-Command", code)
	cmd.Env = append(os.Environ(), "PET_SETUP_PATH="+exe)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	return cmd.Run()
}

func watch(base, enabled string) error {
	mySession, ok := sessionID(uint32(os.Getpid()))
	if !ok {
		return fmt.Errorf("无法确认登录会话")
	}
	h, _, err := kernel.NewProc("CreateMutexW").Call(0, 0, uintptr(unsafe.Pointer(wide("Local\\PetRoom-Codex-1.2"))))
	if h == 0 {
		return err
	}
	defer syscall.CloseHandle(syscall.Handle(h))
	if err == syscall.ERROR_ALREADY_EXISTS {
		return nil
	}
	var s session
	pid := fmt.Sprint(os.Getpid())
	flag := filepath.Join(base, ".runtime", "session-"+pid)
	stop := func() { os.Remove(flag) }
	defer stop()
	start := func() error {
		if err := os.WriteFile(flag, []byte("running"), 0600); err != nil {
			return err
		}
		cmd := exec.Command(filepath.Join(base, "App", "PetRoom.exe"))
		cmd.Dir = base
		cmd.Env = append(os.Environ(), "PET_ROOM_OWNER="+pid)
		if err := cmd.Start(); err != nil {
			return err
		}
		return cmd.Process.Release()
	}
	for {
		if _, err := os.Stat(enabled); err != nil {
			return nil
		}
		found, err := running(mySession)
		if err = s.update(found, err, start, stop); err != nil {
			return err
		}
		time.Sleep(1500 * time.Millisecond)
	}
}

func launch(base string) error {
	// No owner marker. Closing Desktop must not end a manual session.
	cmd := exec.Command(filepath.Join(base, "App", "PetRoom.exe"))
	cmd.Dir = base
	cmd.Env = append(os.Environ(), "PET_ROOM_OWNER=")
	if err := cmd.Start(); err != nil {
		return err
	}
	return cmd.Process.Release()
}

func run() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	base := filepath.Dir(exe)
	dir := filepath.Join(base, ".runtime")
	flag := filepath.Join(dir, "follow")
	if len(os.Args) == 2 && os.Args[1] == "--watch" {
		return watch(base, flag)
	}
	if len(os.Args) == 2 && os.Args[1] == "--start" {
		return launch(base)
	}
	switch prompt("现在启动桌角小队吗？\n\n是  ·  立即启动。无需打开 Codex，关闭 Codex 后桌宠也会留下。默认自动连接，仅读取任务状态和可选短标题。右键桌宠可关闭联动。\n\n否  ·  设置是否跟随 Codex 启动和退出。\n取消  ·  返回。", 3|0x20) {
	case 6:
		return launch(base)
	case 7:
		// Continue to the opt-in watcher settings.
	default:
		return nil
	}
	msg := "让三只桌宠跟随本机 Codex 启动和退出吗？\n\n是  ·  在当前用户的启动文件夹添加登录快捷方式，启用轻量检测程序。桌宠默认通过 Codex 桌面应用同时观察本机和远程任务，无需另连 SSH。\n\n桌面广播可能包含对话内容。桌宠仅提取任务状态、标识及可选短标题，也会只读检查本机轮次元数据。独立 SSH 连接仅在手动选择兼容模式并配置主机后启用。\n\n否  ·  取消跟随并移除快捷方式。\n取消  ·  保持当前设置。"
	choice := prompt(msg, 3|0x20)
	if choice != 6 && choice != 7 {
		return nil
	}
	if choice == 7 {
		if err := shortcut(exe, true); err != nil {
			return err
		}
		if err := os.Remove(flag); err != nil && !os.IsNotExist(err) {
			return err
		}
		prompt("已关闭跟随。桌宠和检测程序将在几秒内退出，位置和偏好会保留。", 0x40)
		return nil
	}
	if _, err := os.Stat(filepath.Join(base, "App", "PetRoom.exe")); err != nil {
		return fmt.Errorf("请先完整解压安装包，并保留 App 文件夹")
	}
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	if err := shortcut(exe, false); err != nil {
		return fmt.Errorf("无法创建启动快捷方式。请检查 Windows PowerShell 或先在已开启跟随的目录中取消跟随")
	}
	if err := os.WriteFile(flag, []byte("enabled"), 0600); err != nil {
		return err
	}
	if err := exec.Command(exe, "--watch").Start(); err != nil {
		return err
	}
	prompt("已开启跟随。照常打开 Codex 即可，无需再启动桌宠。右键单只宠物可查看连接状态和设置。\n\n要取消跟随，请再次双击 CodexPets.exe，连续选择两次“否”。", 0x40)
	return nil
}
func main() {
	runtime.GOMAXPROCS(1)
	if err := run(); err != nil {
		prompt(err.Error(), 0x10)
	}
}
