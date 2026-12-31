'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {Room,cast,ids,catalog,idleMs,progress}=require('../plugins/codex-pet/public/room.js')

test('personality gestures exist, chatter matches its animation and wake has its own line',()=>{
  const room=new Room()
  for(const id of ids){
    const profile=cast[id]
    assert(profile.trait&&profile.bio)
    for(const action of profile.favorites)assert(Object.hasOwn(idleMs,action))
    assert.deepEqual(Object.keys(profile.focus),Object.keys(progress))
    assert.equal(profile.waiting[0],profile.ask)
    for(const list of Object.values(profile.focus)){
      assert(list.length>=2)
      assert.equal(new Set(list).size,list.length)
    }
    for(const action of [...profile.favorites,...Object.values(profile.focus).flat(),...profile.waiting,profile.done,profile.wake[0],...profile.lines.map(l=>l[0])]){
      assert(Object.hasOwn(catalog,action),id+': '+action)
      assert(!catalog[action].owner||catalog[action].owner===id,id+': '+action)
    }
    room.command({type:'sleep',id})
    room.command({type:'wake',id})
    const wake=room.snapshot().pets[id]
    assert.deepEqual([wake.action,wake.bubble],profile.wake)
    for(let i=0;i<20;i++){
      const before=room.snapshot().pets[id].bubble
      room.command({type:'chatter',id})
      const {action,bubble}=room.snapshot().pets[id]
      assert.notEqual(before,bubble)
      assert(profile.lines.some(([gesture,line])=>action===gesture&&line===bubble))
    }
  }
})
test('independent rest, favorite openers, quiet work and distinct request and completion gestures',()=>{
  let now=0
  const room=new Room({autoSleep:false},()=>{},()=>now)
  const event=(i,phase)=>room.event({sid:String(i).repeat(16),tid:'a'.repeat(16),phase})
  now=3000;room.tick()
  for(const [i,id] of ids.entries()){
    const {action,restMs}=room.snapshot().pets[id]
    const {favorites}=cast[id]
    assert(favorites.includes(action))
    assert.equal(restMs,0)
    event(i,'think')
    assert.equal(room.snapshot().pets[id].action,cast[id].focus.think[0])
  }
  now+=16000;room.tick()
  for(const [i,id] of ids.entries()){
    const {action,bubble}=room.snapshot().pets[id]
    assert(cast[id].focus.think.includes(action))
    assert.notEqual(action,cast[id].focus.think[0])
    assert.equal(bubble,'')
    event(i,'ask')
  }
  assert.deepEqual(ids.map(id=>room.snapshot().pets[id].action),['ask','arms-crossed','pace'])
  for(const i of ids.keys())event(i,'done')
  assert.deepEqual(ids.map(id=>room.snapshot().pets[id].action),['done','nod-along','done'])
  for(const pet of Object.values(room.snapshot().pets))assert.equal(pet.bubble,'本轮已完成')
  now+=10100;room.tick()
  for(const pet of Object.values(room.snapshot().pets))assert.equal(pet.bubble,'')
})
