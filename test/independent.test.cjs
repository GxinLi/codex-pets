'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {Room,cast,catalog,ids,idleMs,keysFor,sizeFor,config,durationMs}=require('../plugins/codex-pet/public/room.js')
const {playSeconds}=require('../plugins/codex-pet/public/rig/motion.js')
const {reduceHook}=require('../plugins/codex-pet/hooks/relay.cjs')

test('staggered idle decks cover all gestures without repeats in each pet',()=>{
  let now=0
  const room=new Room({autoSleep:false,roam:true,interval:0},()=>{},()=>now)
  const seen=Object.fromEntries(ids.map(id=>[id,[]]))
  const pool=keysFor(ids[0]).filter(k=>idleMs[k])
  assert(pool.filter(key=>key!=='walk').length>=25)
  for(const k of pool)assert.equal(idleMs[k],playSeconds('gpt',k)*1000)
  for(;now<pool.length*38000;now+=100){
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
    assert.equal(valid.length,pool.length-(id==='deepseek'?3:0))
    assert(a.every(key=>valid.includes(key)))
    assert(a.length>=valid.length*2)
    for(let i=0;i+valid.length<=a.length;i+=valid.length){
      assert.equal(new Set(a.slice(i,i+valid.length)).size,valid.length)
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
test('awake pets start the next clip immediately, with variety within the first few takes',()=>{
  let now=0
  const room=new Room({autoSleep:false},()=>{},()=>now)
  now=3000;room.tick()
  for(const id of ids){
    const seen=[]
    for(let i=0;i<6;i++){
      const actor=room.actors[id]
      assert.equal(room.snapshot().pets[id].phase,'random')
      assert.equal(actor.nextPlay,actor.extra.until)
      seen.push(actor.extra.action)
      now=actor.extra.until;room.tick()
    }
    assert.equal(new Set(seen).size,6)
    assert(new Set(seen.map(key=>catalog[key].group)).size>=4)
  }
})
test('the task and approval queues shuffle without losing their cues',()=>{
  let now=0
  const room=new Room({},()=>{},()=>now)
  const event=phase=>room.event({sid:'1'.repeat(16),tid:'2'.repeat(16),phase})
  for(const [phase,deck] of [['work',cast.gpt.focus.work],['ask',cast.gpt.waiting]]){
    event(phase)
    const seen=[]
    const bubble=room.snapshot().pets.gpt.bubble
    for(let i=0;i<deck.length+1;i++){
      const current=room.snapshot().pets.gpt
      assert.equal(current.phase,phase)
      assert.equal(current.bubble,bubble)
      seen.push(current.action)
      now+=durationMs('gpt',current.action)+.001;room.tick()
    }
    assert.deepEqual(new Set(seen.slice(0,-1)),new Set(deck))
    assert.notEqual(seen.at(-1),seen.at(-2))
  }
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
