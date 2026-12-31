'use strict'
// Archive explicit project paths. Never package the checkout, private inputs,
// machine-specific config, test homes, build directories or Git metadata.
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const root=path.resolve(__dirname,'..')
process.chdir(root)
const pkg=require('../package.json')
const name=pkg.name+'-'+pkg.version
const out=path.resolve('dist',name+'-source.zip')
const entries=[
  '.agents/plugins/marketplace.json','.github/workflows/ci.yml','.gitignore','.gitattributes',
  'README.md','README.zh-CN.md','LICENSE','ASSETS.md','CHANGELOG.md','CONTRIBUTING.md',
  'package.json','package-lock.json','manage.cjs','pet.config.example.json','Start-Pets.cmd',
  'art/meadow.png', 'art/sheets',
  'plugins/codex-pet','scripts','test','docs','windows','preview/trio.gif','preview/panel.png','preview/bubbles.png','preview/review.html'
]
const allowed=/\.(?:js|cjs|py|ps1|cmd|css|svg|ico|md|html|json|txt|go|mod|yml|png|webp|webm|mp4|gif)$/
fs.mkdirSync('.work',{recursive:true})
fs.mkdirSync('dist',{recursive:true})
const temp=fs.mkdtempSync(path.resolve('.work/source-'))
function copy(rel){
  const file=fs.lstatSync(rel)
  if(file.isSymbolicLink())throw Error('Refusing symlink '+rel)
  if(file.isDirectory()){
    if(/^(?:\.runtime|\.private|\.work|\.git|node_modules|references|test-home-.*)$/.test(path.basename(rel)))return
    for(const child of fs.readdirSync(rel).sort())copy(path.join(rel,child))
    return
  }
  if(!file.isFile()||rel.endsWith('.part.webm')||path.basename(rel)==='pet.config.json')return
  if(!allowed.test(rel)&&!['.gitignore','.gitattributes','LICENSE'].includes(rel))return
  const dest=path.join(temp,name,rel)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.copyFileSync(rel,dest)
}
try{
  entries.forEach(copy)
  require('./release.cjs').checkClips(path.join(temp,name,'plugins/codex-pet'))
  const zip=path.join(temp,'fresh.zip')
  execFileSync('zip',['-q','-r','-3',zip,name],{cwd:temp})
  execFileSync('unzip',['-tqq',zip])
  fs.renameSync(zip,out)
  const digest=createHash('sha256').update(fs.readFileSync(out)).digest('hex')
  fs.writeFileSync(out+'.sha256',digest+'  '+path.basename(out)+'\n')
  console.log(path.relative(root,out),digest)
}finally{
  fs.rmSync(temp,{recursive:true})
}
