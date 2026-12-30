'use strict'
// A full installation embeds the same ZIP as the portable build. Neither
// the updater nor a second archive is required for an installer-only build.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const root=path.resolve(__dirname,'..')
const {name,version}=require('../package.json')
const base=name+'-'+version
const dist=path.join(root,'dist')
const setup=path.join(dist,base+'-full-windows-x64.exe')
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const checksum=file=>digest(file)+'  '+path.basename(file)

function checkWindowsGUI(file){
  const head=Buffer.alloc(1024),fd=fs.openSync(file,'r')
  try{fs.readSync(fd,head,0,head.length,0)}finally{fs.closeSync(fd)}
  assert.equal(head.toString('ascii',0,2),'MZ')
  const pe=head.readUInt32LE(60)
  assert.equal(head.readUInt32LE(pe),0x4550)
  assert.equal(head.readUInt16LE(pe+4),0x8664,'expected x86-64 PE')
  assert.equal(head.readUInt16LE(pe+24+68),2,'expected a Windows GUI application')
}

function buildInstaller(archive){
  const scratch=fs.mkdtempSync(path.join(root,'.work/installer-'))
  const go=(args,env={})=>execFileSync('go',args,{cwd:scratch,stdio:'inherit',env:{...process.env,...env}})
  try{
    fs.cpSync(path.join(root,'windows/install'),scratch,{recursive:true})
    go(['test','-count=1','.'],{PET_TEST_ZIP:archive})
    fs.copyFileSync(archive,path.join(scratch,'bundle.zip'))
    fs.writeFileSync(path.join(scratch,'payload_windows.go'),[
      'package main','import _ "embed"','//go:embed bundle.zip','var data string','func init(){bundle=data}',''
    ].join('\n'))
    const exe=path.join(scratch,'setup.exe')
    go(['build','-trimpath','-ldflags=-s -w -H=windowsgui -X main.version='+version,'-o',exe,'.'],{GOOS:'windows',GOARCH:'amd64',CGO_ENABLED:'0'})
    require('./windows-icon.cjs').applyIcon(exe)
    checkWindowsGUI(exe)
    assert(fs.statSync(exe).size>fs.statSync(archive).size)
    fs.renameSync(exe,setup)
    return setup
  }finally{
    fs.rmSync(scratch,{recursive:true,force:true})
  }
}

if(require.main===module){
  const archive=path.join(dist,base+'-windows-x64.zip')
  const patch=path.join(dist,base+'-update-windows-x64.exe')
  for(const file of [archive,patch]){
    assert.equal(digest(file),fs.readFileSync(file+'.sha256','utf8').split(' ')[0],'stale package '+file)
  }
  checkWindowsGUI(patch)
  buildInstaller(archive)
  const preview=path.join(dist,base+'-preview.html')
  fs.writeFileSync(preview,require('./preview.cjs').assemble())
  const sums=[setup,archive,patch,preview].map(checksum).join('\n')+'\n'
  fs.writeFileSync(path.join(dist,'SHA256SUMS.txt'),sums)
  process.stdout.write(sums)
}
module.exports={buildInstaller}
