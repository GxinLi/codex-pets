'use strict'
// Stage the same portable ZIP for the self-contained Windows installer.
// No network requests, elevation or system-wide installation are needed.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const root=path.resolve(__dirname,'..')
process.chdir(root)
const {name,version}=require('../package.json')
const base=name+'-'+version
const dist=path.resolve('dist'),stem=base+'-windows-x64'
const archive=path.join(dist,stem+'.zip')
const setup=path.join(dist,stem+'.exe')
const patch=path.join(dist,base+'-update-windows-x64.exe')
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
for(const file of [archive,patch]){
  assert.equal(digest(file),fs.readFileSync(file+'.sha256','utf8').split(' ')[0],'stale package '+file)
}
const scratch=fs.mkdtempSync(path.resolve('.work/installer-'))
const go=(args,env={})=>execFileSync('go',args,{cwd:scratch,stdio:'inherit',env:{...process.env,...env}})
try{
  fs.cpSync('windows/install',scratch,{recursive:true})
  go(['test','-count=1','.'],{PET_TEST_ZIP:archive})
  fs.copyFileSync(archive,path.join(scratch,'bundle.zip'))
  fs.writeFileSync(path.join(scratch,'payload_windows.go'),[
    'package main','import _ "embed"','//go:embed bundle.zip','var data string','func init(){bundle=data}',''
  ].join('\n'))
  go(['build','-trimpath','-ldflags=-s -w -H=windowsgui','-o',setup,'.'],{GOOS:'windows',GOARCH:'amd64',CGO_ENABLED:'0'})
  for(const file of [setup,patch]){
    const head=Buffer.alloc(1024),fd=fs.openSync(file,'r')
    try{fs.readSync(fd,head,0,head.length,0)}finally{fs.closeSync(fd)}
    assert.equal(head.toString('ascii',0,2),'MZ')
    const pe=head.readUInt32LE(60)
    assert.equal(head.readUInt32LE(pe),0x4550)
    assert.equal(head.readUInt16LE(pe+4),0x8664,'expected x86-64 PE')
  }
  assert(fs.statSync(setup).size>fs.statSync(archive).size)
  const preview=path.join(dist,base+'-preview.html')
  fs.writeFileSync(preview,require('./preview.cjs').assemble())
  const sums=[setup,archive,patch,preview].map(file=>digest(file)+'  '+path.basename(file)).join('\n')+'\n'
  fs.writeFileSync(path.join(dist,'SHA256SUMS.txt'),sums)
  process.stdout.write(sums)
}finally{
  fs.rmSync(scratch,{recursive:true,force:true})
}
