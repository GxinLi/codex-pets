'use strict'

// Shared by the local service and the standalone, offline preview.
const PetRoom = (() => {
  // A line has its own gesture. Task wording stays unambiguous even when
  // the characters acknowledge the same event in different ways.
  const cast = {
    gpt: {
      name:'白龙', model:'GPT', special:'拉小提琴', color:'#72618c',
      trait:'爱尝鲜', bio:'灵感来得快，画完草图就想换把小提琴试试。',
      rest:[4400,5300], favorites:['paint','plane','music','dance','balloon','special','rocket','robot','palette','crane','juggle','wand'],
      focus:['work','think','paint','palette','constellation'], ask:'ask', done:'done', wake:['wave','醒啦！今天试哪种新玩法？'],
      lines:[
        ['rocket','倒数三秒，把草稿送上天！'], ['robot','小助手也想要个小助手。'],
        ['crane','这只纸鹤要飞去哪一页？'], ['palette','今天的灵感是葡萄紫。'],
        ['paint','一个点子，先画三个版本！'], ['plane','草稿折成飞机，看看谁飞得远。'],
        ['special','要把刚才的灵感拉给你听吗？'], ['wave','我有个主意，借我半分钟！'],
        ['dance','换个节拍，说不定就想通了。'], ['balloon','这个点子好轻，快抓住它！'],
        ['music','我把新点子编成了四拍。'], ['work','你写代码，我来数括号。'],
        ['wish','这颗星星借你当光标。']
      ]
    },
    claude: {
      name:'橘子', model:'Claude', special:'指挥', color:'#a35123',
      trait:'细腻耐心', bio:'喜欢慢慢读，替你留着书签和一杯热茶。',
      rest:[5500,6500], favorites:['read','tea','kitten','garden','petals','breeze','embroider','quill','snail','bookmark','pour','cat-nap'],
      focus:['read','tea','work','quill','bookbind'], ask:'peek', done:'bow', wake:['stretch','书签还在，接着读吧。'],
      lines:[
        ['snail','等一等，小蜗牛也快到啦。'], ['quill','这里添一个逗号，读着就顺了。'],
        ['embroider','一针一瓣，快绣成一朵了。'], ['pour','先喝口热茶，我替你看着。'],
        ['read','翻到哪一页了？我来夹朵花。'], ['tea','橘子茶还热着，来一口？'],
        ['garden','这一行慢慢写，花也在慢慢开。'], ['kitten','小猫睡着了，我们轻一点。'],
        ['petals','这一瓣，刚好当故事的句号。'], ['bow','谢谢你耐心读到最后。'],
        ['special','这句话，让它多停半拍吧。'], ['stretch','伸个懒腰，再写下一行。'],
        ['breeze','留一点空白，让风也读一读。']
      ]
    },
    deepseek: {
      name:'大肥鱼', model:'DeepSeek', special:'吹泡泡', color:'#405883',
      trait:'爱推理', bio:'碰到谜题就潜水，连吐出的泡泡都要再数一遍。',
      rest:[4900,5900], favorites:['balance','peek','fireflies','puddle','special','butterfly','maze','pendulum','school','sonar','shells','abacus'],
      focus:['think','balance','peek','logic-grid','abacus','sort'], ask:'think', done:'special', wake:['peek','等等，梦里还有个反例！'],
      lines:[
        ['maze','从出口往回走，会不会更快？'], ['school','一共八条鱼。等等，我算进去了吗？'],
        ['pendulum','左边动一下，右边就知道了。'], ['shells','按颜色排完，再按大小排一遍。'],
        ['balance','左右各放一个假设，看看哪边沉。'], ['special','三个泡泡破了俩……再数一遍。'],
        ['think','先别揭底，我想倒着推一次。'], ['peek','咦？这个边界条件藏得够深。'],
        ['fireflies','一闪，两闪……它们有规律吗？'], ['puddle','水深多少？先拿尾巴量量。'],
        ['butterfly','左、右、左……我猜它下一步向右。'], ['ramen','两根面条，怎么有五个头？'],
        ['work','谁说摸鱼？我在找反例。']
      ]
    }
  }
  const ids = Object.keys(cast)
  const {catalog,keysFor}=typeof module==='undefined'?PetActions:require('./rig/actions.js')
  const actions=Object.fromEntries(Object.entries(catalog).map(([key,a])=>[key,a.label]))
  const shared={quiet:'日常',nature:'小风景',lively:'活泼',manual:'表情和工作'}
  const themes={
    gpt:{studio:'创意工坊',world:'星际漫游',stage:'魔法舞台'},
    claude:{studio:'手作时光',world:'四季花园',stage:'故事茶会'},
    deepseek:{studio:'解谜实验',world:'深海寻踪',stage:'潮汐游戏'}
  }
  const groupsFor=id=>({...themes[id],...shared})
  const solos=Object.fromEntries(ids.map(id=>[id,keysFor(id).filter(k=>catalog[k].owner)]))
  // Keep accepting the original relay protocol, but only two events can speak.
  const phases = new Set(['think','work','edit','run','compact','ask','done','interrupt','end'])
  const signals = {ask:'需要你输入或确认', done:'本轮已完成'}
  function describe({phase,title,kind}){
    const request=kind==='input'?'需要你回答':kind==='approval'?'需要你审批':''
    return (title?title+' · ':'')+(phase==='ask'&&request||signals[phase])
  }
  const choices = [0,30,90,300]
  const sizes = [104,144,192]
  const pick = a => a[Math.floor(Math.random()*a.length)]
  const sizeFor = (s,id) => s.petSizes?.[id] ?? s.size
  // Individual shuffle bags. Finish a gesture before resting and drawing the next one.
  const idleMs=Object.fromEntries(Object.entries(catalog).filter(([,a])=>a.group!=='manual')
    .map(([key,a])=>[key,key==='walk'?4000:a.seconds*1000]))
  const pause = id => {
    const [min,max]=cast[id].rest
    return min+Math.random()*(max-min)
  }
  function config(input = {}) {
    const enabled = ids.filter(id => input?.enabled?.includes?.(id))
    const customized = ids.filter(id=>sizes.includes(input?.petSizes?.[id]))
    return {
      enabled: enabled.length ? enabled : [...ids],
      ...(customized.length ? {petSizes:Object.fromEntries(customized.map(id=>[id,input.petSizes[id]]))} : {}),
      // R2 persisted the notification switch with every settings change.
      // Start quiet after upgrading. Explicitly enabled chatter stays enabled.
      interval: input?.notify===undefined && choices.includes(input?.interval) ? input.interval : 0,
      roam: input?.roam === true,
      size: sizes.includes(input?.size) ? input.size : 144
    }
  }
  class Room {
    constructor(settings, emit = () => {}, clock = Date.now, lookup = null) {
      this.settings = config(settings)
      this.emit = emit
      this.lookup = lookup
      this.now = clock
      this.slots = new Map()
      this.closed = new Map()
      this.actors = {}
      this.number = 0
      this.recent = []
      this.nextTalk = clock()+1000*this.settings.interval
      for (const [i,id] of ids.entries()) this.actors[id] = {
        asleep:false, last:'', extra:null, bag:[], previous:'',
        nextPlay:clock()+350+i*880+Math.random()*500
      }
    }
    available() {
      return this.settings.enabled.filter(id => !this.actors[id].asleep)
    }
    allocate(rotate=false) {
      const list = this.available()
      if (!list.length) return null
      if (rotate) list.push(...list.splice(0,this.number % list.length))
      const count = id => [...this.slots.values()].filter(s => s.id === id).length
      return list.sort((a,b) => count(a)-count(b))[0]
    }
    assign() {
      const pool = this.available()
      for (const s of this.slots.values()) if (!pool.includes(s.id)) s.id = this.allocate()
    }
    snapshot() {
      const pets = {}
      const now = this.now()
      for (const id of ids) {
        const { asleep, extra } = this.actors[id]
        const active = [...this.slots.values()].filter(s => s.id === id)
        const slot = active.find(s => s.phase === 'ask')
        let action = 'idle', bubble = '', phase = ''
        if (asleep) action = 'sleep'
        else if (slot) {
          phase = slot.phase
          action = cast[id].ask
          bubble = describe(slot)
        } else if (extra && extra.until > now) {
          action=extra.action;phase=extra.phase;bubble=extra.bubble
          if(extra.item)bubble=describe(extra.item)
        }
        pets[id] = { action, bubble, phase, asleep, count: active.length, restMs:this.actors[id].restMs||0 }
      }
      const sources={local:0,remote:0}
      for(const slot of this.slots.values())if(slot.source)sources[slot.source]++
      return { settings:this.settings, pets, recent:this.recent, running:this.slots.size, sources }
    }
    present(id,action,bubble='',duration=6500,phase='') {
      const actor=this.actors[id], until=this.now()+duration
      actor.extra = { action,bubble,phase,until }
      actor.restMs=pause(id)
      actor.nextPlay=until+actor.restMs
    }
    playIdle(id) {
      const a=this.actors[id], profile=cast[id]
      const busy=[...this.slots.values()].some(slot=>slot.id===id)
      // Switch at the next natural pause, never on individual tool calls.
      if(busy){
        const key=pick(profile.focus.filter(k=>k!==a.previous))
        a.previous=key
        this.present(id,key,'',catalog[key].seconds*1000,'random')
        return
      }
      const fresh=!a.bag.length
      if(fresh)a.bag=keysFor(id).filter(k=>idleMs[k]&&(this.settings.roam||k!=='walk'))
      const others=ids.filter(who=>who!==id).map(who=>this.actors[who].extra?.action)
      const unique=a.bag.filter(k=>k!==a.previous&&!others.includes(k)&&(a.previous||k!=='sleep'))
      const choices=unique.length?unique:a.bag.filter(k=>k!==a.previous)
      const pool=choices.length?choices:a.bag
      const varied=pool.filter(k=>catalog[k].group!==catalog[a.previous]?.group)
      const favorites=pool.filter(k=>profile.favorites.includes(k))
      const prefer=favorites.length&&(fresh||Math.random()<.55)
      const key=pick(prefer?favorites:varied.length?varied:pool)
      a.bag.splice(a.bag.indexOf(key),1)
      a.previous=key
      this.present(id,key,'',idleMs[key],'random')
    }
    speak(id) {
      const [gesture,line] = pick(cast[id].lines.filter(([,line]) => line !== this.actors[id].last))
      this.actors[id].last = line
      this.present(id, gesture, line, 7000, 'talk')
    }
    event({phase,sid,tid},lookup=this.lookup,kind='',source='') {
      if (typeof phase!=='string' || typeof tid!=='string' || typeof sid!=='string' ||
          !phases.has(phase) || !/^[a-f0-9]{16}$/.test(sid) ||
          !(tid === '' || /^[a-f0-9]{16}$/.test(tid))) return false
      const now = this.now()
      if (phase === 'end') {
        for (const [key, slot] of this.slots) if (slot.sid === sid) this.slots.delete(key)
        this.emit()
        return true
      }
      const key = sid + '/' + tid
      if (this.closed.has(key)) return true
      let slot = this.slots.get(key)
      const isNew = !slot
      if (!slot) {
        if (this.slots.size >= 128) this.slots.delete(this.slots.keys().next().value)
        slot = { id:this.allocate(true), sid, phase:'quiet', title:'' }
        this.number++
        this.slots.set(key,slot)
      }
      slot.at = now
      if(source)slot.source=source
      const {id} = slot
      if (phase === 'done' || phase === 'interrupt') {
        this.slots.delete(key)
        if (tid) this.closed.set(key,now)
        if (phase==='done' && id) this.present(id,cast[id].done,'',10000,phase)
      } else if (phase==='ask') {
        slot.clearAt=0
        if(slot.phase==='ask'){
          if(!kind||slot.kind===kind)return true
          if(!slot.kind&&slot.item){
            // A local hook can arrive just before a more specific IPC flag.
            slot.item.kind=slot.kind=kind
            if(source)slot.item.source=source
            this.emit()
            return true
          }
        }
        slot.kind=kind
        slot.phase='ask'
        slot.askedAt=now
        if(id && this.actors[id].extra?.phase!=='done')this.actors[id].extra=null
      } else if (slot.phase==='ask') {
        // Async input tools can return immediately. Leave enough time to read
        // the bubble even if a progress event follows in the same frame.
        if(now<slot.askedAt+3000){slot.clearAt=slot.askedAt+3000;return true}
        slot.phase='quiet'
        slot.clearAt=0
      } else if (!isNew) {
        // Tool activity updates the timeout only. Do not restart a gesture,
        // publish a dashboard update or redraw a bubble for each tool call.
        return true
      }
      if (phase==='done' || phase==='ask') {
        const item = { title:slot.title, phase, time:now, id, ...(kind?{kind}:{}), ...(slot.source?{source:slot.source}:{}) }
        if(phase==='done'&&id)this.actors[id].extra.item=item
        slot.item=item
        this.recent = [item,...this.recent].slice(0,8)
        // Only trusted local/SSH metadata can supply a title. Never use
        // free text from the event endpoint or an earlier conversation.
        const accept=title=>{
          if(typeof title!=='string'||!title||item.title===title)return false
          item.title=Array.from(title.replace(/[\p{Cc}\p{Cf}#]/gu,' ').trim()).slice(0,25).join('')
          if(slot.item===item)slot.title=item.title
          return true
        }
        if(lookup){
          try{
            const value=lookup(sid)
            if(value?.then)value.then(title=>{if(accept(title))this.emit()}).catch(()=>{})
            else accept(value)
          }catch{} // A missing index must never suppress a task cue.
        }
      }
      this.emit()
      return true
    }
    command({type,id,value}) {
      const s = this.settings
      if (type === 'interval' && choices.includes(value)) {
        s.interval = value
        this.nextTalk = this.now()+value*1000
      } else if (type === 'size' && sizes.includes(value)) {
        if(ids.includes(id)) (s.petSizes??={})[id]=value
        else if(id==null||id==='all'){s.size=value;delete s.petSizes}
        else return false
      } else if (type === 'roam' && typeof value === 'boolean') {
        s.roam = value
        for(const a of Object.values(this.actors)){
          a.bag=[]
          if(!value && a.extra?.phase==='random' && a.extra.action==='walk')a.extra=null
        }
      }
      else if (type === 'reset') {
        this.settings = config()
        for (const [id,actor] of Object.entries(this.actors)) {
          actor.asleep=false;actor.extra=null;actor.bag=[];actor.nextPlay=this.now()+pause(id)
        }
        this.nextTalk = this.now()+this.settings.interval*1000
      } else if (type === 'clear') this.recent = []
      else {
        const targets = id === 'all' ? [...s.enabled] : [id]
        if (!targets.every(t => ids.includes(t)) || (type === 'hide' && id === 'all')) return false
        if(type==='play'&&!keysFor(id).includes(value))return false
        for (const target of targets) {
          const actor = this.actors[target]
          if (type === 'hide' && s.enabled.includes(target) && s.enabled.length > 1) {
            s.enabled = s.enabled.filter(t => t !== target)
            actor.extra = null
          } else if (type === 'show') s.enabled = ids.filter(t => t===target || s.enabled.includes(t))
          else if (type === 'sleep' || type === 'wake') {
            actor.asleep = type === 'sleep'
            actor.extra = null
            if (!actor.asleep) {
              const [gesture,line]=cast[target].wake
              this.present(target,gesture,line,catalog[gesture].seconds*1000,'talk')
            }
          } else if (type === 'chatter') {
            if (!actor.asleep) this.speak(target)
          } else if (type === 'say' && typeof value === 'string' && value.trim() && value.length <= 80) {
            if (!actor.asleep) this.present(target,'wave',value.trim(),8000,'talk')
          } else if (type === 'solo') {
            if (!actor.asleep) {
              const key=pick(solos[target].filter(k=>k!==actor.extra?.action))
              this.present(target,key,'',idleMs[key],'play')
            }
          } else if (type === 'play') {
            if (!actor.asleep) this.present(target,value,'',idleMs[value]||catalog[value].seconds*1000,'play')
          } else return false
        }
      }
      this.assign()
      this.emit()
      return true
    }
    tick() {
      const now = this.now()
      let changed = false
      for (const [key,ts] of this.closed) if (now-ts > 600000) this.closed.delete(key)
      for (const [key,slot] of this.slots) {
        if(slot.clearAt && now>=slot.clearAt){slot.phase='quiet';slot.clearAt=0;changed=true}
        if (now-slot.at > 3600000) { this.slots.delete(key); changed = true }
      }
      for (const a of Object.values(this.actors)) {
        if (a.extra && a.extra.until <= now) { a.extra = null; changed = true }
      }
      const free = this.available().filter(id => (!this.actors[id].extra || this.actors[id].extra.phase==='random') &&
        ![...this.slots.values()].some(s => s.id === id && s.phase==='ask'))
      if (this.settings.interval && now >= this.nextTalk) {
        this.nextTalk = now+1000*this.settings.interval
        if (free.length && !this.slots.size) {
          const resting=free.filter(id=>!this.actors[id].extra)
          this.speak(pick(resting.length?resting:free)); changed = true
        }
      }
      for(const id of free) {
        const a=this.actors[id]
        if(!a.extra && now>=a.nextPlay){this.playIdle(id);changed=true}
      }
      if (changed) this.emit()
    }
  }
  return { Room, cast, ids, actions, catalog, keysFor, groupsFor, signals, describe, choices, sizes, sizeFor, idleMs, config }
})()
if (typeof module !== 'undefined') module.exports = PetRoom
