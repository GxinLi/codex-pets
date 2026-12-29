package main

import (
	"archive/zip"
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func fixture(t *testing.T, entries ...string) *zip.Reader {
	t.Helper()
	var body bytes.Buffer
	z := zip.NewWriter(&body)
	for _, entry := range entries {
		w, err := z.Create(entry)
		if err != nil {
			t.Fatal(err)
		}
		if _, err = w.Write([]byte("fixture")); err != nil {
			t.Fatal(err)
		}
	}
	if err := z.Close(); err != nil {
		t.Fatal(err)
	}
	r, err := zip.NewReader(bytes.NewReader(body.Bytes()), int64(body.Len()))
	if err != nil {
		t.Fatal(err)
	}
	return r
}
func TestInstall(t *testing.T) {
	dest := filepath.Join(t.TempDir(), "桌宠 test")
	z := fixture(t, "CodexPets.exe", "App/PetRoom.exe", "App/resources/app/bootstrap.cjs", "pet.config.json")
	if err := extract(z, dest); err != nil {
		t.Fatal(err)
	}
	config := filepath.Join(dest, "pet.config.json")
	if err := os.WriteFile(config, []byte("custom"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := extract(z, dest); err == nil {
		t.Fatal("merged into an existing installation")
	}
	if data, err := os.ReadFile(config); err != nil || string(data) != "custom" {
		t.Fatal(err, string(data))
	}
}
func TestIncompleteOrUnsafeInstall(t *testing.T) {
	for _, bad := range []string{"missing", "../escape", "C:/drive", "App\\..\\escape", "/root", "App/../outside"} {
		base := t.TempDir()
		if err := extract(fixture(t, "App/a", bad), filepath.Join(base, "new")); err == nil {
			t.Fatal("accepted", bad)
		}
		if files, err := os.ReadDir(base); err != nil || len(files) > 0 {
			t.Fatal(err, files)
		}
	}
}
func TestPackagedZip(t *testing.T) {
	in := os.Getenv("PET_TEST_ZIP")
	if in == "" {
		t.Skip("run by the release packager")
	}
	z, err := zip.OpenReader(in)
	if err != nil {
		t.Fatal(err)
	}
	defer z.Close()
	if err := extract(&z.Reader, filepath.Join(t.TempDir(), "Codex Pets")); err != nil {
		t.Fatal(err)
	}
}
