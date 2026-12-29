// No inference from a reported sensation. Prompt for one adjustment, then ask again.
export function route(key,issue,retried){
 if(key==='pain')return 'pain'
 if(retried)return key==='good'&&!issue?'ready':'rest'
 if(key==='good')return issue?'observe':'ready'
 return ['fix0','fix1','fix2'].includes(key)?key:'rest'
}
const settings={
 'lateral-raise':['手机与胸口同高，正对身体。双臂展开时，手和腰胯都要入镜。','看两臂的抬起和放下，不能判断肩关节是否舒适。'],
 'reverse-fly':['手机与髋同高，正对身体。俯身展开时两侧肩、肘、手腕和髋都要入镜。','拍完再看手机，俯身时不用抬头。'],
 'shoulder-blade-squeezes':['手机与胸口同高，正对身体，露出双肩、双肘、手和髋。','只看屈肘打开和还原，看不到肩胛骨有没有收紧。'],
 'wall-slides':['背靠墙，正对手机。镜头与胸口同高，双手滑到最高处也要入镜。','只能看双臂升降，看不出手臂是否贴墙。'],
 'bodyweight-good-mornings':['手机放在髋部高度，从侧面拍。前倾时近侧肩、髋、膝和脚尖都要入镜。','只看前倾和回正，不能判断腰背是否舒适。'],
 'wall-push-up':['手机放在髋部高度，从侧面拍。近侧肩、肘、手、髋和脚都要入镜。','只看近侧屈伸，不能判断手掌有没有撑稳。']
}
export function plan(item,lesson){
 const {id,name}=item
 const {find,setup,life,pairs,practice,good,fix,weight,finish}=lesson
 const camera=item.view?{side:item.view==='front'?'正面':'侧面',
  createEngine:item.createEngine,setup:settings[id][0],note:settings[id][1]}:null
 const intro=(clip,label,[title,text],next)=>({clip,label,title,text,next})
 const comparisons=pairs.map(([title,text,good,bad],i)=>({
  clip:'pair'+i,label:'看区别 · '+(i+1)+'/2',title,text,good,bad,next:i?'换我试试':'再看一处'
 }))
 const steps=[
  intro('easy','空手找感觉',find,'摆好姿势'),
  intro('bare','摆好姿势',setup,'看看生活里的例子'),
  {...intro('bare','生活里的动作',life,'看正误对比'),story:true,tip:'借画面想象就好，练习时不用找这个物件。'},
  ...comparisons,
  {clip:'bare',label:'跟着练',title:'空手试两次',text:practice[2],next:'开始空手练'}
 ]
 const drills={},feelings=[['good',good]]
 fix.forEach(([feel,title,text,cue,mode,amount],i)=>{
  const key='fix'+i,small=amount<.9
  const pair=mode==='pair0'?comparisons[0]:mode==='pair1'?comparisons[1]:null
  const practiceClip=small?'easy':'bare'
  drills[key]={...pair,title,text,cue,story:mode==='life',clip:pair?.clip||practiceClip,practiceClip,
   repeatText:text,slow:mode==='slow',next:small?'小幅再试两次':'空手再试两次'}
  feelings.push([key,feel])
 })
 feelings.push(['pain','有疼痛或夹痛'])
 const observed=issue=>({clip:'easy',title:'缩小幅度再试两次',text:issue,
  cue:practice[3],repeatText:issue,slow:true,next:'空手慢练两次'})
 return {id,name,camera,steps,feelings,drills,weight,finish,observed,suggest:route,
  symbols:{good:'stable',fix0:'focus',fix1:'adjust',fix2:'unsure'},
  trialTitle:practice[3],trialText:practice[2]}
}
