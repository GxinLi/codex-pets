'use strict'
// Linux build host. Supply the official Electron Windows x64 ZIP from GitHub
// and Go 1.22 or later. No npm dependencies are needed on the target computer.
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
process.chdir(root)
const pkg=require('../package.json')
const version=pkg.dependencies.electron
const installer=process.argv[2]==='--installer'
const zipfile=path.resolve(process.argv[installer?3:2]||'.work/electron/electron-v'+version+'-win32-x64.zip')
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
assert.equal(version,'45.8.2','update the official release checksum before changing Electron')
assert.equal(hash(zipfile),'995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3','Unexpected Electron distribution')
fs.mkdirSync('.work',{recursive:true})
fs.mkdirSync('dist',{recursive:true})
const tmp=fs.mkdtempSync(path.resolve('.work/build-'))
const base=path.join(tmp,'App')
const app=path.join(base,'resources/app')
const plugin='plugins/codex-pet'
const out=path.resolve('dist/'+pkg.name+'-'+pkg.version+'-windows-x64.zip')
const exec=(cmd,args,opt={})=>execFileSync(cmd,args,{stdio:'inherit',...opt})
const write=(name,body)=>fs.writeFileSync(path.join(app,name),body+'\n')
console.log('Building Windows companion',pkg.version)
exec('go',['build','-trimpath','-ldflags=-s -w -H=windowsgui','-o',path.join(tmp,'CodexPets.exe'),'.'],{
  cwd:'windows/link',env:{...process.env,GOOS:'windows',GOARCH:'amd64',CGO_ENABLED:'0'}
})
exec('unzip',['-q',zipfile,'-x','resources/default_app.asar','-d',base])
fs.renameSync(path.join(base,'electron.exe'),path.join(base,'PetRoom.exe'))
const {applyIcon}=require('./windows-icon.cjs')
applyIcon(path.join(tmp,'CodexPets.exe'))
applyIcon(path.join(base,'PetRoom.exe'))
fs.cpSync(plugin,path.join(app,plugin),{recursive:true,filter:file=>path.resolve(file)!==path.resolve(plugin,'public/pets')&&!file.endsWith('.part.webm')})
write('package.json',JSON.stringify({name:pkg.name,productName:'Codex Pets',version:pkg.version,main:'bootstrap.cjs'},null,2))
write('bootstrap.cjs',[
  "'use strict'",
  "process.env.CODEX_PET_RUNTIME=require('node:path').resolve(process.resourcesPath,'../../.runtime')",
  "require('./plugins/codex-pet/app/desktop.cjs')"
].join('\n'))
assert(!fs.existsSync(path.join(app,plugin,'public/pets')))
assert(!fs.existsSync(path.join(app,'native')))
require('./release.cjs').prepareClient(path.join(app,plugin))
fs.copyFileSync('pet.config.example.json',path.join(tmp,'pet.config.json'))
for(const file of ['LICENSE','ASSETS.md'])fs.copyFileSync(file,path.join(tmp,file))
for(const lang of ['','.zh-CN']){
  const doc=fs.readFileSync('docs/windows'+lang+'.md','utf8').replace('](windows.','](README.')
  fs.writeFileSync(path.join(tmp,'README'+lang+'.md'),doc)
}
fs.writeFileSync(path.join(tmp,'START-HERE.txt'),'\ufeff'+fs.readFileSync('windows/start.txt','utf8').replace(/\r?\n/g,'\r\n'))
// Include both the Go runtime and Electron license texts in the distribution.
const goroot=execFileSync('go',['env','GOROOT'],{encoding:'utf8'}).trim()
const golicense=process.env.GO_LICENSE||path.join(goroot,'LICENSE')
fs.copyFileSync(golicense,path.join(tmp,'LICENSE-Go.txt'))
const fresh=path.join(tmp,'package.zip')
exec('zip',['-q','-r','-5',fresh,'CodexPets.exe','pet.config.json','START-HERE.txt','README.md','README.zh-CN.md','LICENSE','ASSETS.md','LICENSE-Go.txt','App'],{cwd:tmp})
exec('unzip',['-tqq',fresh])
try{
  if(installer){
    const file=require('./pack-release.cjs').buildInstaller(fresh)
    const sum=hash(file)+'  '+path.basename(file)
    fs.writeFileSync(file+'.sha256',sum+'\n')
    console.log(sum)
  }
  // The updater reads this small pointer first. Publish it only once the
  // complete, tested archive is available, including for installer builds.
  const sum=hash(fresh)+'  '+path.basename(out)+'\n'
  fs.renameSync(fresh,out)
  fs.writeFileSync(out+'.sha256',sum)
  const latest=path.resolve('dist',pkg.name+'-latest-windows-x64.sha256')
  fs.writeFileSync(path.join(tmp,'latest.sha256'),sum)
  fs.renameSync(path.join(tmp,'latest.sha256'),latest)
  console.log(path.relative(root,out),fs.statSync(out).size,'bytes')
}finally{
  fs.rmSync(tmp,{recursive:true,force:true})
}
