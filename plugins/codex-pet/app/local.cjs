'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {shortTitle}=require('./titles.cjs')

// Optional support for starting the pets after a local turn has already
// begun. Only read indexed metadata, never item_json, previews or rollouts.
function localTurns(home,titles){
  const state=path.join(home,'state_5.sqlite'),history=path.join(home,'thread_history_1.sqlite')
  if(!fs.existsSync(state)||!fs.existsSync(history))return null
  const {DatabaseSync}=require('node:sqlite')
  const db=new DatabaseSync(state,{readOnly:true})
  let turns
  function close(){db.close();turns?.close()}
  try{
    turns=new DatabaseSync(history,{readOnly:true})
    // Some Desktop builds omit the optional display name or leave the
    // source unset for older conversations. Never substitute message text.
    const columns=new Set(db.prepare('PRAGMA table_info(threads)').all().map(c=>c.name))
    const main=['archived=0',"originator COLLATE NOCASE IN ('Codex Desktop','Codex App','ChatGPT Desktop','codex_desktop')"]
    if(columns.has('agent_nickname'))main.push('agent_nickname IS NULL')
    if(columns.has('thread_source'))main.push("(thread_source='user' OR thread_source IS NULL)")
    if(columns.has('attached_thread_parent_id'))main.push('attached_thread_parent_id IS NULL')
    const withNames=titles&&columns.has('name')
    const recent=db.prepare(`SELECT id${withNames?', name':''} FROM threads
      WHERE ${main.join(' AND ')}
      ORDER BY updated_at DESC LIMIT 128`)
    const hasEnd=turns.prepare('PRAGMA table_info(thread_turns)').all().some(c=>c.name==='completed_at')
    const last=turns.prepare(`SELECT turn_id AS turnId, status, started_at, ${hasEnd?'completed_at':'NULL AS completed_at'} FROM thread_turns
      WHERE thread_id=? ORDER BY rollout_ordinal DESC LIMIT 1`)
    // New Windows builds can run without a broadcast pipe. The latest
    // indexed item distinguishes a live command from an abandoned turn.
    const items=new Set(turns.prepare('PRAGMA table_info(thread_items)').all().map(c=>c.name))
    const latestItem=['thread_id','turn_id','item_type','created_at_ms','rollout_ordinal'].every(k=>items.has(k))?
      turns.prepare(`SELECT item_type, created_at_ms FROM thread_items
        WHERE thread_id=? AND turn_id=? ORDER BY rollout_ordinal DESC LIMIT 1`):null
    const stateVersion=db.prepare('PRAGMA data_version')
    const historyVersion=turns.prepare('PRAGMA data_version')
    let previous,cache=[]
    function read(now=Date.now()){
      // Avoid up to 128 synchronous lookups on the window thread while
      // Desktop is closed or idle. Changes on either connection invalidate.
      const version=stateVersion.get().data_version+'/'+historyVersion.get().data_version
      if(version!==previous){
        const rows=[]
        for(const thread of recent.all()){
          const turn=last.get(thread.id)
          if(!turn?.turnId)continue
          if(latestItem&&turn.status==='inProgress'){
            const item=latestItem.get(thread.id,turn.turnId)
            if(item)Object.assign(turn,item)
          }
          if(withNames)thread.name=shortTitle(thread.name)
          rows.push({...thread,...turn})
        }
        cache=rows
        previous=version
      }
      // Abandoned turns can remain inProgress after a crash.
      return cache.filter(turn=>{
        const started=turn.started_at<1e11?turn.started_at*1000:turn.started_at
        return turn.status!=='inProgress'||Math.max(started,turn.created_at_ms||0)>=now-3600000
      })
    }
    return {read,close}
  }catch(e){close();throw e}
}
module.exports={localTurns}
