'use strict'
const fs=require('node:fs')
const path=require('node:path')

// Optional support for starting the pets after a local turn has already
// begun. Never open a new database, scan rollouts or select message items.
function localTurns(home,titles){
  const state=path.join(home,'state_5.sqlite'),history=path.join(home,'thread_history_1.sqlite')
  if(!fs.existsSync(state)||!fs.existsSync(history))return null
  const {DatabaseSync}=require('node:sqlite')
  const db=new DatabaseSync(state,{readOnly:true})
  let turns
  function close(){db.close();turns?.close()}
  try{
    turns=new DatabaseSync(history,{readOnly:true})
    const recent=db.prepare(`SELECT id${titles?', name':''} FROM threads
      WHERE archived=0 AND agent_nickname IS NULL AND thread_source='user'
        AND originator IN ('Codex Desktop','Codex App','ChatGPT Desktop','codex_desktop')
      ORDER BY updated_at DESC LIMIT 128`)
    const last=turns.prepare(`SELECT turn_id AS turnId, status, started_at, completed_at FROM thread_turns
      WHERE thread_id=? ORDER BY rollout_ordinal DESC LIMIT 1`)
    function read(now=Date.now()){
      const rows=[]
      for(const thread of recent.all()){
        const turn=last.get(thread.id)
        if(!turn?.turnId)continue
        // Abandoned turns can remain inProgress after a crash.
        if(turn.status==='inProgress'&&turn.started_at<now/1000-3600)continue
        rows.push({...thread,...turn})
      }
      return rows
    }
    return {read,close}
  }catch(e){close();throw e}
}
module.exports={localTurns}
