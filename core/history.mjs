// Historical contracts are independent of the current lesson and its thresholds.
const lateral='lateral-raise',row='bent-over-row',fly='reverse-fly',front='front-raise',hammer='hammer-curl'
const names={[lateral]:'侧平举',[row]:'俯身哑铃划船',[fly]:'俯身反向飞鸟',[front]:'哑铃前平举',[hammer]:'锤式弯举'}
const manualOnly=new Set([fly,front,hammer])
const MIN_PEAK_DEG=65
export const legacyKey='move.lateral.1.',sessionKey='move.session.2.'
const codes=[null,'sway','uneven','high','shrug','curl','fast','short']
const validTime=t=>Number.isSafeInteger(t)&&t>=0&&t<=8640000000000000
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_.:-]{1,160}$/.test(id)
function check(ok){if(!ok)throw Error('Invalid MOVE record')}
function shape(obj,keys){
 check(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)))
}
function action(id,legacy,exercise=lateral){
 check(typeof exercise==='string'&&Object.hasOwn(names,exercise))
 return {id,exercise,version:legacy?null:1,rules:legacy?null:exercise===lateral?2:1,
  side:legacy||exercise!==lateral?null:'both',sets:[]}
}
export function createSession(id,now,exercise=lateral){
 return {schema:2,id,started:now,updated:now,state:'练习中',legacy:false,actions:[action(id+':a1',false,exercise)]}
}
export function addSet(s,{stage,weighted}){
 const a=s.actions.at(-1)
 const set={id:a.id+':s'+(a.sets.length+1),stage,gear:weighted?'dumbbell':'none',attempts:[]}
 a.sets.push(set)
 return set
}
export function addAttempt(s,set,{counted,peak,down,hint,code,side},time,mode='auto'){
 if(manualOnly.has(s.actions.at(-1).exercise))check(mode==='manual'&&counted===true)
 const id=set.id+':r'+(set.attempts.length+1)
 const r={id,time,counted,peak:null,angleUnit:null,down:null,hint:null,code:null}
 if(!s.legacy)r.mode=mode
 if(mode==='auto'){
  check(down===null||typeof down==='number'||typeof down==='string'&&/^\d+(\.\d+)?$/.test(down))
  Object.assign(r,{peak,angleUnit:'deg',down:down===null?null:Number(down),hint,code})
  if(s.actions.at(-1).exercise===row)r.side=side
 }
 set.attempts.push(r)
 if(time!==null)s.updated=time
}

// Stable derived IDs group consecutive modes. No inferred timestamps, sides or rule versions.
export function fromLegacy(old){
 check(validId(old.id)&&Array.isArray(old.reps))
 const s=createSession(old.id,old.started)
 s.legacy=true;s.actions=[action(old.id+':a1',true)]
 s.state=old.state;s.updated=old.updated??null
 let set,previous
 for(const r of old.reps){
  check(['试做','空手','哑铃'].includes(r.kind))
  if(previous!==r.kind)set=addSet(s,{stage:r.kind==='试做'?'trial':'work',weighted:r.kind==='哑铃'})
  previous=r.kind
  addAttempt(s,set,{counted:r.counted,peak:r.peak??null,down:r.down??null,hint:r.hint??null,code:null},null)
 }
 return validate(s)
}
export function validate(s){
 shape(s,['schema','id','started','updated','state','legacy','actions'])
 check(s.schema===2&&validId(s.id)&&validTime(s.started))
 check(s.legacy===true&&s.updated===null||validTime(s.updated)&&s.updated>=s.started)
 check(['练习中','已完成','已结束'].includes(s.state)&&typeof s.legacy==='boolean'&&Array.isArray(s.actions)&&s.actions.length)
 const ids=new Set([s.id])
 function unique(id){check(validId(id)&&!ids.has(id));ids.add(id)}
 let last=s.started
 for(const a of s.actions){
  shape(a,['id','exercise','version','rules','side','sets'])
  unique(a.id)
  check(Array.isArray(a.sets)&&a.sets.length)
  if(s.legacy)check(a.exercise===lateral&&a.version===null&&a.rules===null&&a.side===null)
  else if(a.exercise===lateral)check(a.version===1&&a.rules===2&&a.side==='both')
  else check((a.exercise===row||manualOnly.has(a.exercise))&&a.version===1&&a.rules===1&&a.side===null)
  for(const set of a.sets){
   shape(set,['id','stage','gear','attempts'])
   unique(set.id)
   check(['trial','work'].includes(set.stage)&&['none','dumbbell'].includes(set.gear))
   check((set.stage!=='trial'||set.gear==='none')&&Array.isArray(set.attempts)&&set.attempts.length)
   for(const r of set.attempts){
    const keys=['id','time','counted','peak','angleUnit','down','hint','code']
    // Original lateral v2 records predate manual entry. Never rewrite their shape.
    if(!s.legacy&&(a.exercise!==lateral||Object.hasOwn(r,'mode'))){
     check(r.mode==='manual'||r.mode==='auto')
     keys.push('mode')
     if(a.exercise===row&&r.mode==='auto')keys.push('side')
    }
    shape(r,keys)
    unique(r.id)
    check(s.legacy?r.time===null&&r.code===null:validTime(r.time)&&last<=r.time&&r.time<=s.updated&&codes.includes(r.code))
    if(!s.legacy)last=r.time
    if(r.mode==='manual'){
     check(r.counted===true&&r.peak===null&&r.down===null&&r.angleUnit===null&&r.hint===null&&r.code===null)
     continue
    }
    check(!manualOnly.has(a.exercise))
    if(a.exercise===row){
     check(['left','right'].includes(r.side)&&r.code===null&&r.counted===true)
     // Row v1 records completed cycles only, with peak elbow flexion in degrees.
     check(r.peak>=55&&r.down>=0.2&&r.down<=12)
    }
    check(typeof r.counted==='boolean'&&r.angleUnit==='deg')
    check(s.legacy&&r.peak===null||Number.isFinite(r.peak)&&r.peak>=0&&r.peak<=180)
    if(!s.legacy&&a.exercise===lateral){
     if(r.counted)check(r.peak>=MIN_PEAK_DEG&&r.code!=='short')
     // A sub-threshold peak may round up to the threshold in storage.
     if(r.code==='short')check(r.peak<=MIN_PEAK_DEG)
    }
    check(s.legacy&&r.down===null||Number.isFinite(r.down)&&r.down>=0)
    check(s.legacy&&r.hint===null||typeof r.hint==='string'&&r.hint.length>0&&r.hint.length<=256)
   }
  }
 }
 return s
}
export function attempts(s){
 return s.actions.flatMap(a=>a.sets.flatMap(set=>{
  const kind=set.stage==='trial'?'试做':set.gear==='dumbbell'?'哑铃':'空手'
  return set.attempts.map(r=>({...r,kind,exercise:a.exercise,name:names[a.exercise],
   source:s.legacy?'旧版':r.mode==='manual'?'手动':a.exercise===row?'自动（实验）':'自动',
   view:r.side==='left'?'左侧':r.side==='right'?'右侧':'',
   metric:r.peak===null?'':a.exercise===row?'屈肘幅度':'抬臂角度'}))
 }))
}
export function totals(rows){
 let trial=0,work=0,missed=0
 for(const s of rows)for(const r of attempts(s)){
  if(!r.counted)missed++
  else if(r.kind==='试做')trial++
  else work++
 }
 return {trial,work,missed}
}
export function backup(rows){
 return JSON.stringify({format:'MOVE',version:2,sessions:rows.map(validate)})
}
export function preview(text,existing){
 const file=JSON.parse(text)
 shape(file,['format','version','sessions'])
 check(file.format==='MOVE'&&file.version===2&&Array.isArray(file.sessions)&&file.sessions.length)
 const seen=new Set(existing.map(s=>s.id)),rows=[]
 for(const s of file.sessions){
  validate(s)
  if(!seen.has(s.id)){seen.add(s.id);rows.push(s)}
 }
 return {rows,skipped:file.sessions.length-rows.length}
}
export function csv(rows){
 const lines=['时间（UTC）,状态,动作,模式,计入次数,峰值角度,放下秒数,提示,来源,识别侧,角度含义']
 for(const s of rows)for(const r of attempts(s)){
  const fields=[new Date(s.started).toISOString(),s.state==='练习中'?'未完成':s.state,r.name,r.kind,+r.counted,r.peak??'',r.down?.toFixed(1)??'',r.hint??'',r.source,r.view,r.metric]
  lines.push(fields.map(x=>'"'+String(x).replace(/^[\s\u0000-\u001f]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(','))
 }
 return '\ufeff'+lines.join('\r\n')
}
