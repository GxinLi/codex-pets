package main

import (
	"archive/zip"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
)

// Build a new directory beside the destination. No files are merged into
// another installation, including its SSH preferences or user data.
func extract(z *zip.Reader, dest string) error {
	if !filepath.IsAbs(dest) {
		return errors.New("expected an absolute destination path")
	}
	if _, err := os.Lstat(dest); err == nil {
		return fmt.Errorf("folder already exists, use the update package or a new path / 目录已存在，请使用更新包或新路径\n%s", dest)
	} else if !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	parent := filepath.Dir(dest)
	if err := os.MkdirAll(parent, 0755); err != nil {
		return err
	}
	work, err := os.MkdirTemp(parent, ".codex-pets-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(work)
	for _, f := range z.File {
		name := strings.TrimSuffix(f.Name, "/")
		if !fs.ValidPath(name) || name == "." || strings.ContainsAny(name, "\\:") || !filepath.IsLocal(name) {
			return fmt.Errorf("invalid path in package %q", name)
		}
		file := filepath.Join(work, filepath.FromSlash(name))
		if f.FileInfo().IsDir() {
			if err := os.MkdirAll(file, 0755); err != nil {
				return err
			}
			continue
		}
		if !f.Mode().IsRegular() {
			return fmt.Errorf("unsupported file %q", name)
		}
		if err := os.MkdirAll(filepath.Dir(file), 0755); err != nil {
			return err
		}
		if err := copyFile(f, file); err != nil {
			return err
		}
	}
	for _, entry := range []string{"CodexPets.exe", "App/PetRoom.exe", "App/resources/app/bootstrap.cjs", "pet.config.json"} {
		s, err := os.Stat(filepath.Join(work, entry))
		if err != nil || !s.Mode().IsRegular() || s.Size() == 0 {
			return fmt.Errorf("incomplete package, missing %s", entry)
		}
	}
	return os.Rename(work, dest)
}

func copyFile(f *zip.File, path string) error {
	src, err := f.Open()
	if err != nil {
		return err
	}
	defer src.Close()
	dst, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0644)
	if err != nil {
		return err
	}
	_, err = io.Copy(dst, src)
	return errors.Join(err, dst.Close())
}
