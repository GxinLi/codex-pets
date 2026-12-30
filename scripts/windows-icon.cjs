'use strict'
// Give Explorer the same multiresolution badge for the three Windows entry points.
// Only modify build outputs, never the pinned Electron ZIP or a user's installation.
const path=require('node:path')
const fs=require('node:fs')
const {Data,NtExecutable,NtExecutableResource,Resource}=require('resedit')
const {IconGroupEntry}=Resource
const filename=path.join(__dirname,'../plugins/codex-pet/public/icon.ico')
function applyIcon(file){
  const icons=Data.IconFile.from(fs.readFileSync(filename)).icons.map(entry=>entry.data)
  const exe=NtExecutable.from(fs.readFileSync(file))
  const resources=NtExecutableResource.from(exe)
  const groups=IconGroupEntry.fromEntries(resources.entries)
  const {id,lang}=groups[0]||{id:1,lang:1033}
  IconGroupEntry.replaceIconsForResource(resources.entries,id,lang,icons)
  resources.outputResource(exe)
  fs.writeFileSync(file,Buffer.from(exe.generate()))
}
module.exports={applyIcon}
