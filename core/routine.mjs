import {catalog} from './catalog.mjs'

export const routines=Object.freeze([
 Object.freeze({id:'shoulders',name:'肩背入门',actions:Object.freeze(['bent-over-row','reverse-fly','lateral-raise'])}),
 Object.freeze({id:'standing',name:'站姿轻练',actions:Object.freeze(['hammer-curl','front-raise'])})
])

// Keep both the trial count and total so a changed split cannot silently
// reinterpret old progress. Individual attempts stay in the journal.
function confirmed(id,count){
 const action=catalog.find(a=>a.id===id)
 if(!action||count!==action.trialGoal+action.workGoal)return null
 return {id,trial:action.trialGoal,count}
}
const validTime=t=>Number.isFinite(t)&&t>=0&&t<=Number.MAX_SAFE_INTEGER

export class Routine {
 #status='ready'
 #completed=[]
 #until=0
 #plan
 constructor(id){
  this.#plan=routines.find(p=>p.id===id)
  if(!this.#plan)throw new RangeError('未知组合课')
 }
 get plan(){return this.#plan}
 get status(){return this.#status}
 get index(){return this.#completed.length}
 get current(){return this.plan.actions[this.index]??null}
 get total(){return this.#completed.reduce((n,item)=>n+item.count,0)}

 begin(){
  if(this.status!=='ready')return false
  this.#status='active'
  return true
 }
 finish(id,count,now){
  if(this.status!=='active'||this.current!==id||!validTime(now))return false
  const item=confirmed(id,count)
  if(!item)return false
  this.#completed.push(item)
  this.#status=this.current?'rest':'done'
  this.#until=now+30000
  return true
 }
 remaining(now){
  if(this.status!=='rest'||!validTime(now))return 0
  return Math.max(0,Math.ceil((this.#until-now)/1000))
 }
 extend(now){
  if(this.status!=='rest'||!validTime(now))return false
  this.#until=Math.max(this.#until,now)+15000
  return true
 }
 skip(){
  if(this.status!=='rest')return false
  this.#status='ready'
  return true
 }
 end(){
  if(this.status==='ended'||this.status==='done')return false
  this.#status='ended'
  return true
 }

 snapshot(){
  if(!this.index||!this.current)return null
  return {version:1,id:this.plan.id,completed:this.#completed.map(item=>({...item}))}
 }
 static restore(data){
  if(data?.version!==1||!Array.isArray(data.completed))return null
  const plan=routines.find(p=>p.id===data.id)
  const {completed}=data
  if(!plan||!completed.length||completed.length>=plan.actions.length)return null
  const routine=new Routine(plan.id)
  for(const item of completed){
   if(item?.id!==routine.current)return null
   const checked=confirmed(item.id,item.count)
   if(!checked||item.trial!==checked.trial)return null
   routine.#completed.push(checked)
  }
  return routine
 }
}
