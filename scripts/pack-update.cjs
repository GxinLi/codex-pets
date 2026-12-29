'use strict'
// Build a self-contained update with the same plugin and WebM clips as the
// full package. The launcher, Electron runtime and user data stay in place.
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
process.chdir(path.resolve(__dirname,'..'))
const {name,version}=require('../package.json')
const out=path.resolve('dist',name+'-'+version+'-update-windows-x64.exe')
fs.mkdirSync('dist',{recursive:true})
fs.mkdirSync('.work',{recursive:true})
const cwd=fs.mkdtempSync(path.resolve('.work/update-'))
const go=(args,env={})=>execFileSync('go',args,{cwd,env:{...process.env,...env},stdio:'inherit'})
try{
  fs.cpSync('windows/update',cwd,{recursive:true})
  const plugin=path.resolve('plugins/codex-pet')
  const src=path.join(cwd,'client')
  fs.cpSync(plugin,src,{recursive:true,filter:file=>file!==path.join(plugin,'public/pets')&&!file.endsWith('.part.webm')})
  require('./release.cjs').prepareClient(src)
  fs.writeFileSync(path.join(cwd,'files_gen.go'),[
    'package main','import ("embed"; "io/fs"; "strings")',
    '//go:embed all:client','var assets embed.FS','func init(){',
    'payload=map[string]string{}',
    'err:=fs.WalkDir(assets,"client",func(p string,d fs.DirEntry,err error)error{',
    'if err!=nil||d.IsDir(){return err}',
    'b,err:=assets.ReadFile(p);if err!=nil{return err}',
    'payload[strings.TrimPrefix(p,"client/")]=string(b);return nil',
    '});if err!=nil{panic(err)}}',''
  ].join('\n'))
  go(['test','-count=1','.'])
  if(process.env.TEST_UPDATE==='1')go(['build','-o',path.resolve('.work/test-update'),'.'])
  go(['build','-trimpath','-ldflags=-s -w -X main.version='+version,'-o',out,'.'],{GOOS:'windows',GOARCH:'amd64',CGO_ENABLED:'0'})
  const hash=createHash('sha256').update(fs.readFileSync(out)).digest('hex')
  fs.writeFileSync(out+'.sha256',hash+'  '+path.basename(out)+'\n')
  console.log(path.relative('.',out),fs.statSync(out).size,'bytes',hash)
}finally{
  fs.rmSync(cwd,{recursive:true})
}
