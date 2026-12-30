'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const sharp=require('sharp')
const {Data,NtExecutable,NtExecutableResource,Resource}=require('resedit')
const {applyIcon}=require('../scripts/windows-icon.cjs')
const {sizes}=require('../scripts/icons.cjs')
const pub=path.join(__dirname,'../plugins/codex-pet/public')
const items=name=>Data.IconFile.from(fs.readFileSync(path.join(pub,name+'.ico'))).icons.map(i=>i.data)

test('application and notification icons have distinct, transparent images at every Windows scale',async()=>{
  const app=items('icon'),tray=items('tray')
  for(const icons of [app,tray]){
    assert.deepEqual(icons.map(item=>item.width),sizes)
    for(const item of icons){
      const image=sharp(Buffer.from(item.bin))
      const meta=await image.metadata()
      assert.equal(meta.width,item.width)
      assert.equal(meta.height,item.width)
      const alpha=(await image.stats()).channels[3]
      assert(alpha.min===0&&alpha.max===255)
    }
  }
  for(const [i,item] of app.entries())assert(!Buffer.from(item.bin).equals(Buffer.from(tray[i].bin)))
  for(const [name,size] of [['icon',256],['tray',32]]){
    assert(fs.readFileSync(path.join(pub,name+'.png')).equals(Buffer.from(items(name).find(i=>i.width===size).bin)))
  }
})

test('Windows packaging inserts an icon and replaces an existing one without losing other resources',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'codex-pets-icons-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const file=path.join(dir,'example.exe')
  const exe=NtExecutable.createEmpty(false,false)
  const res=NtExecutableResource.from(exe)
  res.entries.push({type:10,id:100,lang:1033,codepage:0,bin:Uint8Array.of(1,2,3).buffer})
  res.outputResource(exe)
  fs.writeFileSync(file,Buffer.from(exe.generate()))
  for(let pass=0;pass<2;pass++){
    applyIcon(file)
    const written=NtExecutable.from(fs.readFileSync(file))
    const {entries}=NtExecutableResource.from(written)
    assert.deepEqual([...new Uint8Array(entries.find(e=>e.type===10).bin)],[1,2,3])
    const groups=Resource.IconGroupEntry.fromEntries(entries)
    assert.equal(groups.length,1)
    const icons=groups[0].getIconItemsFromEntries(entries)
    assert.equal(icons.length,sizes.length)
    for(const item of items('icon')){
      assert(icons.some(i=>Buffer.from(item.bin).equals(Buffer.from(i.bin))))
    }
  }
})
