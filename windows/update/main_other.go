//go:build !windows

package main

import "os"

func main() {
	os.Exit(run(os.Args[1:], nil, func() string { return "" }))
}
