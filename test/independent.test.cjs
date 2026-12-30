'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {Room,ids,idleMs,keysFor,sizeFor,config}=require('../plugins/codex-pet/public/room.js')
const {lengths}=require('../plugins/codex-pet/public/rig/motion.js')
const {reduceHook}=require('../plugins/codex-pet/hooks/relay.cjs')

test('staggered idle decks cover all gestures without repeats in each pet',()=>{
  let now=0
  const room=new Room({autoSleep:false,roam:true,interval:0},()=>{},()=>now)
  const seen=Object.fromEntries(ids.map(id=>[id,[]]))
  const pool=keysFor(ids[0]).filter(k=>idleMs[k])
  assert(pool.filter(key=>key!=='walk').length>=25)
  for(const k of pool)assert.equal(idleMs[k],lengths[k]*1000*(k==='walk'?4:1))
  for(;now<pool.length*28000;now+=100){
    room.tick()
    for(const id of ids){
      const a=room.actors[id]
      const history=seen[id]
      if(a.extra&&a.extra!==history.at(-1))history.push(a.extra)
    }
  }
  for(const id of ids){
    const a=seen[id].map(e=>e.action)
    const valid=keysFor(id).filter(k=>idleMs[k])
    assert.equal(valid.length,pool.length)
    assert(a.every(key=>valid.includes(key)))
    assert(a.length>=pool.length*2)
    for(let i=0;i+pool.length<=a.length;i+=pool.length){
      assert.equal(new Set(a.slice(i,i+pool.length)).size,pool.length)
    }
    for(let i=1;i<a.length;i++)assert.notEqual(a[i],a[i-1])
  }
  assert.equal(new Set(ids.map(id=>seen[id][0].action)).size,3)
})
test('an approval preempts one pet while the others keep their own clocks',()=>{
  let now=0
  const room=new Room({autoSleep:false,interval:0},()=>{},()=>now)
  now=3000;room.tick()
  const actions=room.snapshot().pets
  for(const id of ids)assert.equal(actions[id].phase,'random')
  const command=(type,id,value)=>room.command({type,id,value})
  const event=hook_event_name=>room.event(reduceHook({hook_event_name,session_id:'s',turn_id:'a'}))
  event('PermissionRequest')
  command('play','gpt','tea')
  assert.equal(room.snapshot().pets.gpt.phase,'ask')
  assert.deepEqual(room.snapshot().pets.claude,actions.claude)
  assert.deepEqual(room.snapshot().pets.deepseek,actions.deepseek)
  now+=30000;room.tick()
  assert.equal(room.snapshot().pets.gpt.phase,'ask')
  event('Stop')
  assert.equal(room.snapshot().pets.gpt.phase,'done')
  command('hide','deepseek')
  command('sleep','claude')
  now+=20000;room.tick()
  assert.equal(room.actors.deepseek.extra,null)
  assert.equal(room.snapshot().pets.claude.action,'sleep')
})
test('per-pet sizes round trip and an all-pets resize resets overrides',()=>{
  const room=new Room()
  const set=(id,value)=>room.command({type:'size',id,value})
  assert(set('gpt',104));assert(set('claude',192))
  const saved=config(JSON.parse(JSON.stringify(room.settings)))
  assert.deepEqual(ids.map(id=>sizeFor(saved,id)),[104,192,144])
  assert.equal(set('unknown',104),false)
  assert(set('all',192))
  assert.deepEqual(ids.map(id=>sizeFor(room.settings,id)),[192,192,192])
  assert(!room.settings.petSizes)
})
