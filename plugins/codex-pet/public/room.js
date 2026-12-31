'use strict'

// Shared by the local service and the standalone, offline preview.
const PetRoom = (() => {
  // A line has its own gesture. Task wording stays unambiguous even when
  // the characters acknowledge the same event in different ways.
  const cast = {
    gpt: {
      highlights:['kite','lantern','rainbow','catch-comet','star-map','cloud-spin'],
      name:'白龙', model:'GPT', special:'拉小提琴', color:'#72618c',
      trait:'热情点子王', bio:'先给你鼓掌，再列个清单。说好只讲一个点子，转身又拿出三套方案。',
      rest:[260,480], favorites:['kite','lantern','rainbow','catch-comet','star-map','cloud-spin','options','checklist','gold-star','bravo','high-five','cheer-up','aha','roadmap','sketch','fold-plane','special','wing-warm'],
      focus:{
        think:['ponder','aha','star-map','think','options','guess','trace-square'],
        work:['work','checklist','sketch','compose','step-by-step','roadmap','stamp'],
        edit:['work','sketch','checklist','tape','stamp','fold-plane'],
        run:['checklist','work','notice','count-in','point-out','ready-go'],
        compact:['fold-plane','roadmap','read','step-by-step','options','tape']
      },
      ask:'ask', waiting:['ask','peek','notice','ponder','point-out'],
      done:'done', wake:['wave','我来啦！要先听短版吗？'],
      connected:['done','连上 Codex 啦！\n任务完成我来报喜！'],
      lines:[
        ['kite','风来了！线先别松。'],['lantern','把今天最好的点子放上天吧。'],['rainbow','最后一种颜色，留给你来选！'],
        ['catch-comet','接住啦！刚才飞过去的是你的灵感吗？'], ['cloud-spin','坐稳，下一站是云上！'],
        ['options','就一个建议！……好吧，其实有三个。'], ['checklist','我给你拆成三步，第一步已经勾掉啦。'],
        ['gold-star','这个小细节，值得一颗大星星！'], ['high-five','卡了这么久，终于通了！击掌！'],
        ['bravo','等一下，先让我为你鼓个掌！'], ['roadmap','起点在这儿，岔路我也标好啦。'],
        ['step-by-step','先陪你走第一步。下一步也行！'], ['cheer-up','你负责大胆试，我负责加油！'],
        ['aha','等等，我又冒出一个点子！'], ['fold-plane','没选上的草稿，放飞吧。'],
        ['sketch','我懂了！让我画给你看。'], ['wing-warm','点子太多，翅膀都有点忙！']
      ]
    },
    claude: {
      highlights:['camellia','pendulum','paper-crane','moth','moon-phase','leaf-waltz'],
      name:'橘子', model:'Claude', special:'指挥', color:'#a35123',
      trait:'高冷智多星', bio:'高智商，惜字如金。棋局只看一眼，等别人落子时已经想完后三步。',
      rest:[420,700], favorites:['camellia','pendulum','paper-crane','moth','moon-phase','leaf-waltz','arms-crossed','chess','puzzle','proof','counterexample','spectacles','tea-timer','mug','read','verdict','cross-check','scales'],
      focus:{
        think:['deduce','proof','moon-phase','think','chess','counterexample','recall','puzzle'],
        work:['work','read','proofread','letter','spectacles','compass-board','sort-files'],
        edit:['proofread','work','letter','envelope','isolate','compass-board'],
        run:['cross-check','spectacles','work','verdict','tempo','scales'],
        compact:['sort-files','read','envelope','letter','proofread','recall']
      },
      ask:'arms-crossed', waiting:['arms-crossed','listen','nod-along','arch-brow','wait-up'],
      done:'nod-along', wake:['arch-brow','嗯。说重点。'],
      connected:['bow','已连接 Codex。\n任务交给我盯着。'],
      lines:[
        ['camellia','山茶开了。刚好一盏茶。'],['pendulum','快了半秒。现在好了。'],['paper-crane','这次的折痕，刚刚好。'],
        ['moth','嘘。让它停一会儿。'], ['leaf-waltz','风往右吹，叶子却往左落。有意思。'],
        ['chess','将军。三步前就定了。'], ['counterexample','一个反例就够了。'],
        ['arms-crossed','我在听。继续。'], ['proofread','第三行。少了个条件。'],
        ['spectacles','再读一遍题。尤其是「任意」。'], ['puzzle','缺的是圆。看第二行。'],
        ['tea-timer','早了两秒。'], ['cross-check','两条路径，结论一致。'],
        ['mug','茶温刚好。你还有一分钟。'], ['verdict','证毕。'],
        ['scales','证据的分量，和字数无关。'], ['nod-along','可以。']
      ]
    },
    deepseek: {
      highlights:['juggle','filing','pace','work','cube','rice'],
      name:'大肥鱼', model:'DeepSeek', special:'吹泡泡', color:'#405883',
      trait:'憨憨开源顶流', bio:'蠢萌又慢半拍，写起代码却是开源顶流。最爱热腾腾的大白饭。',
      rest:[330,600], favorites:['juggle','filing','pace','rice','more-rice','cheek-grain','rice-ball','hot-rice','full-belly','open-source','star-rain','merge','daze','tail-tap','cube'],
      focus:{
        think:['think','rethink','cube','count-dots','abacus','detective','eureka'],
        work:['work','tap-code','filing','bug-fix','magnify','abacus','open-source'],
        edit:['tap-code','work','merge','bug-fix','filing','open-source'],
        run:['work','tap-code','filing','pace','scan','bug-fix','eureka'],
        compact:['filing','think','scan','abacus','merge','count-dots']
      },
      ask:'pace', waiting:['pace','ask','peek','scan','polite','fin-check'],
      done:'done', wake:['wake','啊？开饭……哦，开工！'],
      connected:['done','连上 Codex 啦！\n我会记得报喜的！'],
      lines:[
        ['juggle','一、二、三……还好不是饭团！'], ['filing','这份归档。那份……是菜单。'],
        ['rice','大白饭！不拌菜也香！'], ['more-rice','再来一碗，就……这么大一碗。'],
        ['cheek-grain','脸上有米？嘿嘿，留着加餐的。'], ['rice-ball','说好捏个圆的，怎么长出角啦？'],
        ['open-source','代码开源啦！电饭锅也开啦！'], ['star-rain','大家送的星星，比碗里的米还多！'],
        ['merge','两条分支合好啦。筷子怎么还少一根？'], ['bug-fix','抓到了！还以为是黑芝麻。'],
        ['daze','我刚才想说啥来着……饭！'], ['full-belly','嗝。肚子满了，脑袋还能装。'],
        ['tap-code','我闭着眼也会敲。咦，回车呢？'], ['tail-tap','谁在敲桌子？哦，是我。']
      ]
    }
  }
  const ids = Object.keys(cast)
  const {catalog,keysFor,groupsFor,playSeconds,clockRate,walkSpeed:strideSpeed}=
    typeof module==='undefined'?PetActions:require('./rig/actions.js')
  const walkSpeed=strideSpeed*clockRate('all','walk')
  const durationMs=(id,key)=>playSeconds(id,key)*1000
  const actions=Object.fromEntries(Object.entries(catalog).map(([key,a])=>[key,a.label]))
  const solos=Object.fromEntries(ids.map(id=>[id,keysFor(id).filter(k=>catalog[k].owner)]))
  // Keep accepting the original relay protocol, but only two events can speak.
  const phases = new Set(['think','work','edit','run','compact','ask','done','interrupt','end'])
  const progress = {think:'思考',work:'工作',edit:'编辑',run:'运行',compact:'整理上下文'}
  const signals = {ask:'需要你输入或确认', done:'本轮已完成'}
  function describe({phase,title,kind}){
    const request=kind==='input'?'需要你回答':kind==='approval'?'需要你审批':''
    return (title?title+' · ':'')+(phase==='ask'&&request||signals[phase])
  }
  const choices = [0,30,90,300]
  const sizes = [104,144,192,232]
  const pick = a => a[Math.floor(Math.random()*a.length)]
  const sizeFor = (s,id) => s.petSizes?.[id] ?? s.size
  // Individual shuffle bags cover each pet's available gestures.
  const idleMs=Object.fromEntries(Object.entries(catalog).filter(([,a])=>a.group!=='manual')
    .map(([key,a])=>[key,durationMs(a.owner||'all',key)]))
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
      autoSleep: input?.autoSleep !== false,
      roam: input?.roam === true,
      size: sizes.includes(input?.size) ? input.size : 144
    }
  }
  class Room {
    constructor(settings, emit = () => {}, clock = Date.now, lookup = null, linked = true) {
      this.settings = config(settings)
      this.linked = linked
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
        asleep:false, last:'', extra:null, duty:null, bag:[], previous:'', recentGroups:[],
        nextPlay:clock()+350+i*880+Math.random()*500
      }
    }
    available() {
      return this.settings.enabled.filter(id => !this.actors[id].asleep)
    }
    // Connection state is transient. Never overwrite the user's sleep
    // preference when Desktop closes or the companion runs on its own.
    get sleepWhenIdle() {
      return this.settings.autoSleep && (this.linked || this.slots.size>0)
    }
    setLinked(value,announce=true) {
      if(this.linked===value)return
      this.linked=value
      // The connection cue is local to the room. It never creates a turn
      // or an entry in task history, and real work can always replace it.
      if(value&&announce){
        const id=this.available().find(id=>{
          const extra=this.actors[id].extra
          return (!extra||extra.phase==='random')&&![...this.slots.values()].some(s=>s.id===id)
        })
        if(id){
          const [action,line]=cast[id].connected
          this.present(id,action,line,Math.max(4400,durationMs(id,action)),'connected')
        }
      }
      if(!value)for(const a of Object.values(this.actors))if(a.extra?.phase==='connected')a.extra=null
      // Stagger the first free gestures after a long sleep. Do not wake
      // anyone resting by choice or replace a manually selected action.
      if(!value&&this.settings.autoSleep){
        const now=this.now()
        for(const [i,id] of this.available().entries()){
          const actor=this.actors[id]
          if(!actor.extra)actor.nextPlay=now+350+i*880+Math.random()*500
        }
      }
      this.syncDuties()
    }
    stopMonitoring() {
      this.slots.clear()
      for(const a of Object.values(this.actors)){
        if(a.extra?.phase==='done')a.extra=null
      }
      if(this.linked)this.setLinked(false)
      else this.syncDuties()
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
    endSource(source) {
      let changed=false
      for(const [key,slot] of this.slots)if(slot.source===source){
        this.slots.delete(key)
        changed=true
      }
      if(changed){this.syncDuties();this.emit()}
    }
    // A duty belongs to one live turn. Automatic sleep is derived from
    // the absence of a duty and never removes a pet from the assignment pool.
    syncDuties() {
      const now=this.now()
      let changed=false
      for(const id of ids){
        const a=this.actors[id],old=a.duty
        const slots=[...this.slots.values()].filter(s=>s.id===id)
        const waiting=slots.find(s=>s.phase==='ask')
        if(a.extra?.phase==='done'){
          // An approval can mask another turn's celebration. Start its
          // animation clock only when it is actually displayed.
          if(waiting)delete a.extra.finishAt
          else a.extra.finishAt??=now+durationMs(id,a.extra.action)
        }
        if(a.extra?.phase==='random'&&(slots.length||this.sleepWhenIdle)||
           a.extra?.phase==='connected'&&slots.length){
          a.extra=null
          changed=true
        }
        if(!slots.length||a.extra&&!waiting){
          if(old){a.duty=null;changed=true}
          continue
        }
        const eligible=waiting?[waiting]:slots
        const index=old?eligible.indexOf(old.slot):-1
        // Leave enough time to wake and open the laptop before changing
        // phases. Requests and terminal events bypass this debounce.
        if(index>=0&&now<old.until&&(old.phase==='ask')===(old.slot.phase==='ask')){
          const protectedTime=Math.min(5200,(old.until-old.started)*.62)
          if(old.phase===old.slot.phase||now-old.started<protectedTime||now-old.slot.since<700)continue
        }
        const slot=index>=0&&now<old.until?old.slot:eligible[(index+1)%eligible.length]
        const phase=slot.phase,profile=cast[id]
        const gestures=phase==='ask'?profile.waiting:profile.focus[phase]
        const continuing=old?.phase===phase
        const deck=continuing&&old.remaining.length?old.remaining:gestures
        const choices=deck.filter(key=>key!==old?.action)
        const action=continuing?pick(choices):choices[0]
        a.duty={slot,phase,action,remaining:deck.filter(key=>key!==action),started:now,until:now+durationMs(id,action)}
        changed=true
      }
      return changed
    }
    snapshot() {
      const pets = {}
      const now = this.now()
      for (const id of ids) {
        const { asleep:manualSleep, extra, duty } = this.actors[id]
        const active = [...this.slots.values()].filter(s => s.id === id)
        const slot = active.find(s => s.phase === 'ask')
        let action = 'idle', bubble = '', phase = ''
        if (manualSleep) action = 'sleep'
        else if (slot) {
          phase = slot.phase
          action = duty?.slot===slot&&duty.phase==='ask'?duty.action:cast[id].ask
          bubble = describe(slot)
        } else if (extra && extra.until > now) {
          action=extra.action;phase=extra.phase;bubble=extra.bubble
          if(extra.item)bubble=describe(extra.item)
        } else if(duty) {
          action=duty.action;phase=duty.phase
        }
        const asleep=manualSleep||(this.sleepWhenIdle&&!active.length&&(!phase||extra?.settled===true))
        if(asleep)action='sleep'
        pets[id] = { action, bubble, phase, asleep, manualSleep, count:active.length,
          restMs:duty||asleep?0:this.actors[id].restMs||0 }
      }
      const sources={local:0,remote:0}
      for(const slot of this.slots.values())if(slot.source)sources[slot.source]++
      return { settings:this.settings, linked:this.linked, pets, recent:this.recent, running:this.slots.size, sources }
    }
    present(id,action,bubble='',duration=6500,phase='') {
      const actor=this.actors[id], until=this.now()+duration
      actor.extra = { action,bubble,phase,until }
      actor.restMs=phase==='random'?0:pause(id)
      actor.nextPlay=until+actor.restMs
    }
    playIdle(id) {
      const a=this.actors[id], profile=cast[id]
      const fresh=!a.bag.length
      if(fresh)a.bag=keysFor(id).filter(k=>idleMs[k]&&(this.settings.roam||k!=='walk'))
      const others=ids.filter(who=>who!==id).map(who=>this.actors[who].extra?.action)
      const unique=a.bag.filter(k=>k!==a.previous&&!others.includes(k)&&(a.previous||k!=='sleep'))
      const choices=unique.length?unique:a.bag.filter(k=>k!==a.previous)
      const pool=choices.length?choices:a.bag
      const favorites=pool.filter(k=>profile.favorites.includes(k))
      const groups=[...new Set(pool.map(k=>catalog[k].group))]
      const varied=groups.filter(group=>!a.recentGroups.includes(group))
      const group=pick(varied.length?varied:groups)
      const key=pick(fresh&&favorites.length?favorites:pool.filter(k=>catalog[k].group===group))
      a.bag.splice(a.bag.indexOf(key),1)
      a.previous=key
      a.recentGroups=[...a.recentGroups.slice(-2),catalog[key].group]
      this.present(id,key,'',durationMs(id,key),'random')
    }
    speak(id) {
      const [gesture,line] = pick(cast[id].lines.filter(([,line]) => line !== this.actors[id].last))
      this.actors[id].last = line
      this.present(id, gesture, line, Math.max(7000,durationMs(id,gesture)), 'talk')
    }
    event({phase,sid,tid},lookup=this.lookup,kind='',source='') {
      if (typeof phase!=='string' || typeof tid!=='string' || typeof sid!=='string' ||
          !phases.has(phase) || !/^[a-f0-9]{16}$/.test(sid) ||
          !(tid === '' || /^[a-f0-9]{16}$/.test(tid))) return false
      const now = this.now()
      if (phase === 'end') {
        for (const [key, slot] of this.slots) if (slot.sid === sid) this.slots.delete(key)
        this.syncDuties()
        this.emit()
        return true
      }
      const key = sid + '/' + tid
      if (this.closed.has(key)) return true
      let slot = this.slots.get(key)
      const isNew = !slot
      if (!slot) {
        if (this.slots.size >= 128) this.slots.delete(this.slots.keys().next().value)
        slot = { id:this.allocate(true), sid, phase:'', since:now, title:'' }
        this.number++
        this.slots.set(key,slot)
      }
      slot.at = now
      if(source)slot.source=source
      const {id} = slot
      if(isNew&&id&&phase!=='done'&&phase!=='interrupt'){
        const a=this.actors[id]
        if(a.extra?.phase!=='play')a.extra=null
      }
      if (phase === 'done' || phase === 'interrupt') {
        this.slots.delete(key)
        if (tid) this.closed.set(key,now)
        if (phase==='done' && id) this.present(id,cast[id].done,'',Math.max(10000,durationMs(id,cast[id].done)),phase)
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
        if(now<slot.askedAt+3000){
          slot.clearAt=slot.askedAt+3000;slot.resume=phase
          return true
        }
        slot.phase=phase
        slot.since=now
        slot.clearAt=0
      } else {
        if(slot.phase!==phase){slot.phase=phase;slot.since=now}
        if(!isNew)return true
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
      this.syncDuties()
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
      } else if (type === 'autoSleep' && typeof value === 'boolean') {
        s.autoSleep=value
        this.nextTalk=this.now()+1000*s.interval
      } else if (type === 'roam' && typeof value === 'boolean') {
        s.roam = value
        for(const a of Object.values(this.actors)){
          a.bag=[]
          if(!value&&a.extra?.phase==='random'&&a.extra.action==='walk'){
            a.extra=null
            a.nextPlay=this.now()
          }
        }
      }
      else if (type === 'reset') {
        this.settings = config()
        for (const [id,actor] of Object.entries(this.actors)) {
          actor.asleep=false;actor.extra=null;actor.bag=[];actor.recentGroups=[];actor.nextPlay=this.now()+pause(id)
        }
        this.nextTalk = this.now()+this.settings.interval*1000
      } else if (type === 'clear') this.recent = []
      else {
        const targets = id === 'all' ? [...s.enabled] : [id]
        if (!targets.every(t => ids.includes(t)) || (type === 'hide' && id === 'all')) return false
        if(type==='play'&&!keysFor(id).includes(value))return false
        for (const target of targets) {
          const actor = this.actors[target]
          // A user request for attention takes priority over a manual gesture.
          if(['play','solo','say','chatter'].includes(type)&&
             [...this.slots.values()].some(slot=>slot.id===target&&slot.phase==='ask'))continue
          if (type === 'hide' && s.enabled.includes(target) && s.enabled.length > 1) {
            s.enabled = s.enabled.filter(t => t !== target)
            actor.extra = null
          } else if (type === 'show') s.enabled = ids.filter(t => t===target || s.enabled.includes(t))
          else if (type === 'sleep' || type === 'wake') {
            actor.asleep = type === 'sleep'
            actor.extra = null
          } else if (type === 'chatter') {
            if (!actor.asleep) this.speak(target)
          } else if (type === 'say' && typeof value === 'string' && value.trim() && value.length <= 80) {
            if (!actor.asleep) this.present(target,'wave',value.trim(),Math.max(8000,durationMs(target,'wave')),'talk')
          } else if (type === 'solo') {
            if (!actor.asleep) {
              const key=pick(solos[target].filter(k=>k!==actor.extra?.action))
              this.present(target,key,'',durationMs(target,key),'play')
            }
          } else if (type === 'play') {
            if (!actor.asleep) this.present(target,value,'',durationMs(target,value),'play')
          } else return false
        }
      }
      this.assign()
      if(type==='wake')for(const target of this.available()){
        if((id!=='all'&&id!==target)||[...this.slots.values()].some(slot=>slot.id===target))continue
        const [gesture,line]=cast[target].wake
        this.present(target,gesture,line,durationMs(target,gesture),'talk')
      }
      this.syncDuties()
      this.emit()
      return true
    }
    tick() {
      const now = this.now()
      let changed = false
      for (const [key,ts] of this.closed) if (now-ts > 600000) this.closed.delete(key)
      for (const [key,slot] of this.slots) {
        if(slot.clearAt && now>=slot.clearAt){slot.phase=slot.resume;slot.since=now;slot.clearAt=0;changed=true}
        // Closing a panel mid-demo must not keep a simulated turn alive.
        const ttl=slot.sid==='decade0000000000'?30000:3600000
        if (now-slot.at > ttl) { this.slots.delete(key); changed = true }
      }
      for (const id of ids) {
        const a=this.actors[id],extra=a.extra
        if(!extra)continue
        if(extra.until<=now){
          a.extra=null;changed=true
        }else if(extra.finishAt<=now&&!extra.settled){
          // Sleep beneath the rest of the green bubble, or get back to a
          // concurrent task once the completion gesture finishes.
          if([...this.slots.values()].some(slot=>slot.id===id))a.extra=null
          else extra.settled=true
          changed=true
        }
      }
      if(this.syncDuties())changed=true
      const free = this.sleepWhenIdle?[]:this.available().filter(id =>
        (!this.actors[id].extra || this.actors[id].extra.phase==='random') &&
        ![...this.slots.values()].some(s => s.id === id))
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
  return { Room, cast, ids, actions, catalog, keysFor, groupsFor, progress, signals, describe, choices, sizes, sizeFor, idleMs, durationMs, walkSpeed, config }
})()
if (typeof module !== 'undefined') module.exports = PetRoom
