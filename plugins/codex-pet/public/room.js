'use strict'

// Shared by the local service and the standalone, offline preview.
const PetRoom = (() => {
  const cast = {
    gpt: {
      name: '白龙', model: 'GPT', special: '拉小提琴', color: '#72618c',
      lines: [
        '你写代码，我来数括号。', '要听一段安静的独奏吗？', '这颗星星借你当光标。',
        '我把灵感藏在翅膀下面了。', '今天的第一口水喝了吗？', '提交之前，一起看眼差异吧。',
        '猜猜我有几枚龙鳞？', '我在等一盏绿色的小灯。', '你慢慢想，我在这里。'
      ]
    },
    claude: {
      name: '橘子', model: 'Claude', special: '指挥', color: '#a35123',
      lines: [
        '翻到哪一页了？我来夹朵花。', '橘子茶还热着，来一口？', '这段故事该有个好结尾。',
        '我把好点子折成了书签。', '伸个懒腰，再写下一行。', '刚才那句话，很适合当注释。',
        '小雏菊今天也开得很认真。', '再来一次，一、二、三，起！', '先写个小例子试试看。'
      ]
    },
    deepseek: {
      name: '大肥鱼', model: 'DeepSeek', special: '吹泡泡', color: '#405883',
      lines: [
        '谁说摸鱼？我在巡海！', '咕噜咕噜，捞到一个灵感。', '我的尾巴可没碰回车键。',
        '海底很安静，适合排查问题。', '今天的泡泡，分你一半。', '要不要浮上来换口气？',
        '键盘旁边能养小虾吗？', '我去深水区找找漏掉的分号。', '你看屏幕，我盯着鱼缸。'
      ]
    }
  }
  const ids = Object.keys(cast)
  const catalog=typeof module==='undefined'?PetActions:require('./rig/actions.js')
  const actions=Object.fromEntries(Object.entries(catalog).map(([key,a])=>[key,a.label]))
  // Keep accepting the original relay protocol, but only two events can speak.
  const phases = new Set(['think','work','edit','run','compact','ask','done','interrupt','end'])
  const signals = {ask:['ask','需要你输入或确认'], done:['done','本轮已完成']}
  function describe({phase,title,kind}){
    const request=kind==='input'?'需要你回答':kind==='approval'?'需要你审批':''
    return (title?title+' · ':'')+(phase==='ask'&&request||signals[phase][1])
  }
  const choices = [0,30,90,300]
  const sizes = [104,144,192]
  const pick = a => a[Math.floor(Math.random()*a.length)]
  const sizeFor = (s,id) => s.petSizes?.[id] ?? s.size
  // Individual shuffle bags. Finish a gesture before resting and drawing the next one.
  const idleMs=Object.fromEntries(Object.entries(catalog).filter(([,a])=>a.group!=='manual')
    .map(([key,a])=>[key,key==='walk'?4000:a.seconds*1000]))
  const pause = () => 3850+Math.random()*1700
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
          action = signals[phase][0]
          bubble = describe(slot)
        } else if (extra && extra.until > now) {
          action=extra.action;phase=extra.phase;bubble=extra.bubble
          if(extra.item)bubble=describe(extra.item)
        }
        pets[id] = { action, bubble, phase, asleep, count: active.length, restMs:this.actors[id].restMs||0 }
      }
      return { settings:this.settings, pets, recent:this.recent, running:this.slots.size }
    }
    present(id,action,bubble='',duration=6500,phase='') {
      const actor=this.actors[id], until=this.now()+duration
      actor.extra = { action,bubble,phase,until }
      actor.restMs=pause()
      actor.nextPlay=until+actor.restMs
    }
    playIdle(id) {
      const a=this.actors[id]
      if(!a.bag.length) a.bag=Object.keys(idleMs).filter(k=>this.settings.roam||k!=='walk')
      const others=ids.filter(who=>who!==id).map(who=>this.actors[who].extra?.action)
      const unique=a.bag.filter(k=>k!==a.previous&&!others.includes(k)&&(a.previous||k!=='sleep'))
      const choices=unique.length?unique:a.bag.filter(k=>k!==a.previous)
      const pool=choices.length?choices:a.bag
      const varied=pool.filter(k=>catalog[k].group!==catalog[a.previous]?.group)
      const key=pick(varied.length?varied:pool)
      a.bag.splice(a.bag.indexOf(key),1)
      a.previous=key
      this.present(id,key,'',idleMs[key],'random')
    }
    speak(id) {
      const line = pick(cast[id].lines.filter(line => line !== this.actors[id].last))
      this.actors[id].last = line
      this.present(id, pick(['wave','idle','special']), line, 7000, 'talk')
    }
    event({phase,sid,tid},lookup=this.lookup,kind='') {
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
      const {id} = slot
      if (phase === 'done' || phase === 'interrupt') {
        this.slots.delete(key)
        if (tid) this.closed.set(key,now)
        if (phase==='done' && id) this.present(id,'done','',10000,phase)
      } else if (phase==='ask') {
        slot.clearAt=0
        if(slot.phase==='ask'&&slot.kind===kind)return true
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
        const item = { title:slot.title, phase, time:now, id, ...(kind?{kind}:{}) }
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
        for (const actor of Object.values(this.actors)) {
          actor.asleep=false;actor.extra=null;actor.bag=[];actor.nextPlay=this.now()+pause()
        }
        this.nextTalk = this.now()+this.settings.interval*1000
      } else if (type === 'clear') this.recent = []
      else {
        const targets = id === 'all' ? [...s.enabled] : [id]
        if (!targets.every(t => ids.includes(t)) || (type === 'hide' && id === 'all')) return false
        for (const target of targets) {
          const actor = this.actors[target]
          if (type === 'hide' && s.enabled.includes(target) && s.enabled.length > 1) {
            s.enabled = s.enabled.filter(t => t !== target)
            actor.extra = null
          } else if (type === 'show') s.enabled = ids.filter(t => t===target || s.enabled.includes(t))
          else if (type === 'sleep' || type === 'wake') {
            actor.asleep = type === 'sleep'
            actor.extra = null
            if (!actor.asleep) this.present(target,'wave','睡醒啦！',3500)
          } else if (type === 'chatter') {
            if (!actor.asleep) this.speak(target)
          } else if (type === 'say' && typeof value === 'string' && value.trim() && value.length <= 80) {
            if (!actor.asleep) this.present(target,'wave',value.trim(),8000,'talk')
          } else if (type === 'play' && typeof value === 'string' && Object.hasOwn(actions,value)) {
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
  return { Room, cast, ids, actions, catalog, signals, describe, choices, sizes, sizeFor, idleMs, config }
})()
if (typeof module !== 'undefined') module.exports = PetRoom
