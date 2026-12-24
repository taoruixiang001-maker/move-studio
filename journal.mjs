import {createSession,addSet,addAttempt,fromLegacy,validate,attempts,totals,backup,preview,csv} from './core/history.mjs'

// Studio and Home share an origin. Keep both storage generations separate.
const legacyKey='move.studio.lateral.1.',sessionKey='move.studio.session.2.'
const $=id=>document.getElementById(id)
let session,set,settings,saved,exercise
export function startJournal(exerciseId='lateral-raise'){
 exercise=exerciseId
 session=set=settings=saved=null
 $('saveNote').hidden=true
}
export function startSet({stage,weighted},mode='auto'){
 settings={stage,weighted,mode}
 set=null
}
function warning(){
 $('saveNote').textContent='本机存储不可用，记录可能未保存。请检查可用空间或浏览器设置。'
 $('saveNote').hidden=false
}
function persist(){
 const key=sessionKey+session.id
 if(localStorage.getItem(key)!==saved||localStorage.getItem(legacyKey+session.id)!==null)throw Error('Record changed')
 const text=JSON.stringify(validate(session))
 localStorage.setItem(key,text)
 saved=text
 const {trial,work}=totals([session])
 $('saveNote').textContent='已保存到本机 · 本次 '+(trial+work)+' 次'
 $('saveNote').hidden=false
}
export function record(r,mode=settings.mode){
 try{
  session??=createSession(crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),Date.now(),exercise)
  set??=addSet(session,settings)
  addAttempt(session,set,r,Math.max(Date.now(),session.updated),mode)
  persist()
 }catch{warning()}
}
export function endJournal(finished){
 if(!session)return
 session.state=finished?'已完成':'已结束'
 session.updated=Math.max(Date.now(),session.updated)
 try{persist()}catch{warning()}
}
function all(){
 const rows=new Map(),originals=new Set(),occupied=[]
 let damaged=false
 try{
  for(const key of Object.keys(localStorage)){
   const old=key.startsWith(legacyKey)
   if(!old&&!key.startsWith(sessionKey))continue
   // Even an unreadable key reserves its ID until the user resolves it.
   occupied.push({id:key.slice((old?legacyKey:sessionKey).length)})
   try{
    const raw=JSON.parse(localStorage.getItem(key))
    const s=old?fromLegacy(raw):validate(raw)
    if((old?legacyKey:sessionKey)+s.id!==key)throw Error('ID mismatch')
    if(old)originals.add(s.id)
    if(old||!rows.has(s.id))rows.set(s.id,s)
   }catch{damaged=true}
  }
 }catch{damaged=true}
 $('journalError').hidden=!damaged&&($('saveNote').hidden||!$('saveNote').textContent.startsWith('本机存储不可用'))
 return {rows:[...rows.values()].sort((a,b)=>b.started-a.started),originals,occupied}
}
function el(tag,text){
 const node=document.createElement(tag)
 node.textContent=text
 return node
}
function summary(rows,byAction=false){
 const {trial,work,missed}=totals(rows)
 const breakdown=new Map()
 for(const s of rows)for(const r of attempts(s)){
  const key=r.name+' '+r.source
  if(!breakdown.has(key))breakdown.set(key,{name:r.name,count:0})
  if(r.counted)breakdown.get(key).count++
 }
 const groups=new Map()
 for(const [label,{name,count}] of breakdown){
  const line=label+' '+count+' 次'
  groups.set(name,groups.has(name)?groups.get(name)+' · '+line:line)
 }
 const total='试做 '+trial+' 次 · 正式 '+work+' 次 · 未计入 '+missed+' 次'
 if(!byAction)return [total,...groups.values()].join(' · ')
 return [rows.length+' 次练习记录（按单个动作）',total,...groups.values()].join('\n')
}

// Use local calendar dates, including across daylight-saving changes.
export function weekStats(rows,today=new Date()){
 const days=Array.from({length:7},(_,i)=>{
  const date=new Date(today)
  date.setDate(today.getDate()-6+i)
  return {date,active:false}
 })
 const dates=new Map(days.map(day=>[day.date.toDateString(),day]))
 let trial=0,work=0
 for(const s of rows)for(const a of s.actions)for(const set of a.sets)for(const r of set.attempts){
  if(!r.counted)continue
  const day=dates.get(new Date(r.time??s.started).toDateString())
  if(!day)continue
  day.active=true
  if(set.stage==='trial')trial++
  else work++
 }
 return {days,active:days.filter(day=>day.active).length,trial,work}
}
function showWeek(rows){
 const {days,active,trial,work}=weekStats(rows)
 $('weekActive').textContent=active
 $('weekTrial').textContent=trial
 $('weekWork').textContent=work
 $('weekDays').replaceChildren(...days.map(({date,active},i)=>{
  const day=el('span',i===6?'今天':(date.getMonth()+1)+'/'+date.getDate())
  const mark=el('b',active?'✓':'–')
  if(active)mark.className='active'
  mark.title=active?'有计入次数':'无计入次数'
  day.append(mark)
  return day
 }))
}
function render(){
 const {rows,originals}=all(),list=$('sessions')
 list.replaceChildren()
 showWeek(rows)
 $('allStats').hidden=!rows.length
 $('stats').textContent=rows.length?summary(rows,true):''
 $('backup').disabled=$('exportBackup').disabled=!rows.length
 if(!rows.length)list.append(el('p','完成第一次练习后，这里就会出现你的记录。'))
 for(const s of rows){
  const row=document.createElement('details'),date=new Date(s.started)
  const title=date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
  const reps=attempts(s)
  row.append(el('summary',title+' · '+[...new Set(reps.map(r=>r.name))].join('、')+' · '+reps.filter(r=>r.counted).length+' 次'))
  row.append(el('p',(s.state==='练习中'?'未完成':s.state)+' · '+summary([s])))
  const log=document.createElement('ol')
  for(const r of reps){
   const details=[r.name,r.source,r.kind,r.counted?'计入':'未计入']
   if(r.view)details.push(r.view)
   if(r.peak!==null)details.push(r.metric+' '+r.peak+'°')
   if(r.down!==null)details.push('回程 '+r.down.toFixed(1)+' 秒')
   log.append(el('li',details.join(' · ')+'。'+(r.hint??'')))
  }
  row.append(log);list.append(row)
  if(originals.has(s.id))continue
  const remove=el('button','删除这条记录')
  remove.className='danger'
  remove.onclick=()=>{
   if(!confirm('删除这次练习的本机记录？删除后无法恢复。'))return
   try{
    localStorage.removeItem(sessionKey+s.id)
    if(session?.id===s.id){startJournal(exercise);$('records').hidden=true;$('log').replaceChildren()}
    render()
   }catch{warning();render()}
  }
  row.append(remove)
 }
}
$('historyBtn').onclick=()=>{
 $('demo').pause();window.speechSynthesis?.cancel()
 render();$('journal').showModal();$('journal').scrollTop=0
}
$('closeJournal').onclick=()=>$('journal').close()
function download(name,type,encode){
 try{
  const {rows}=all()
  if(!rows.length)return
  const a=el('a','下载')
  a.download=name
  a.href=URL.createObjectURL(new Blob([encode(rows)],{type}))
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{resetImport('导出失败，请检查浏览器的下载权限和可用空间。')}
}
$('backup').onclick=()=>download('MOVE体验-训练记录.csv','text/csv;charset=utf-8',csv)
$('exportBackup').onclick=()=>download('MOVE体验-训练记录.json','application/json',backup)
let pending=[],request=0
function resetImport(message=''){
 request++;pending=[]
 $('importPreview').hidden=true
 $('backupFile').value=''
 $('importStatus').textContent=message
}
$('journal').onclose=$('cancelImport').onclick=()=>resetImport()
$('importBackup').onclick=()=>{resetImport();$('backupFile').click()}
$('backupFile').onchange=async()=>{
 const file=$('backupFile').files[0],id=++request
 if(!file)return
 if(file.size>32*1024*1024)return resetImport('文件太大，请选择 32 MB 以内的 MOVE 备份。')
 try{
  const text=await file.text()
  if(id!==request)return
  const {rows,skipped}=preview(text,all().occupied)
  pending=rows
  $('importStatus').textContent='新增 '+rows.length+' 次练习 · 跳过同 ID '+skipped+' 次。'+summary(rows)+'。保留本机已有记录。'
  $('importPreview').hidden=!rows.length
 }catch{if(id===request)resetImport('无法读取，请选择完整的 MOVE 第 2 版 JSON 备份。未导入记录。')}
}
$('confirmImport').onclick=()=>{
 let added=0,skipped=0
 try{
  for(const s of pending){
   if(localStorage.getItem(legacyKey+s.id)!==null||localStorage.getItem(sessionKey+s.id)!==null){skipped++;continue}
   localStorage.setItem(sessionKey+s.id,JSON.stringify(s))
   added++
  }
  resetImport('已导入 '+added+' 次练习。'+(skipped?'另跳过已有记录 '+skipped+' 次。':''))
 }catch{resetImport('导入中断，已导入 '+added+' 次练习。检查本机空间和浏览器设置后，可重新导入同一备份。')}
 render()
}
