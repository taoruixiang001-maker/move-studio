import {paths} from './row-points.mjs'
import {createDrawer} from './row-scene.mjs'

// Map a time in the native movie to the same phase of the original 3D rig.
function at(name,key,phase){
 const a=paths[name],f=32*Math.min(phase,1-phase)
 const i=Math.max(0,Math.min(15,Math.floor(f)))
 return a[i][key].map((x,k)=>x+(a[i+1][key][k]-x)*(f-i))
}
const green='#006a56',red='#b7422e'
function dot(x,y,r=14,color='currentColor'){
 return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="white" stroke-width="5"/>'
}
function motion(svg,clip){
 if(clip==='drawer')return createDrawer(svg)
 if(clip==='back'||clip==='find'){
  const standing=clip==='find'
  // Two short arrows outside the torso leave the orange target unobstructed.
  svg.innerHTML=[0,1].map(i=>'<g transform="'+(i?'translate(960 '+(standing?0:-53)+') scale(-1 1)':'translate(0 0)')+'"><path d="M0 0h99m-31-30 31 30-31 30" stroke="'+green+'" fill="none" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>').join('')
  return phase=>{const d=Math.sin(Math.PI*phase)**2
   svg.style.opacity=phase<.5?1:Math.max(0,1-(phase-.5)*9)
   for(const arrow of svg.querySelectorAll('path'))arrow.setAttribute('transform','translate('+(79+67*d)+' '+(standing?387:569)+')')
  }
 }
 const pair=clip.startsWith('pair-')
 const line=(points,color,dash='')=>'<polyline points="'+points.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
 if(clip==='pair-sway'){
  const ref=paths.sway[0],fixed=line(ref,green,'11 17')
  svg.innerHTML='<g transform="translate(-96)">'+fixed+'</g><g transform="translate(504)">'+fixed+'<polyline stroke="'+red+'" stroke-width="8" fill="none" stroke-linecap="round"/></g>'
  const moving=svg.lastElementChild.lastElementChild
  return phase=>moving.setAttribute('points',[at('sway',0,phase),at('sway',1,phase)].join(' '))
 }
 if(clip==='hinge'){
  svg.innerHTML='<path stroke="'+green+'" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="M710 508h106m-28-26 28 26-28 26"/><g>'+dot(0,0,12,green)+'</g>'
  const mark=svg.querySelector('g')
  const arrow=svg.querySelector('path')
  return phase=>{
   arrow.style.opacity=phase<.5?1:0
   mark.setAttribute('transform','translate('+at('hinge',0,phase)+')')
  }
 }
 const trail=(key,k,c)=>line(paths[key].map(pt=>pt[k]),c,'4 17')
 svg.innerHTML='<g transform="translate('+(pair?-96:0)+')">'+trail('bare',0,green)+'<g class="elbow">'+dot(0,0,14,green)+'</g></g>'+
  (pair?'<g transform="translate(504)">'+trail('curl',1,red)+'<g class="curl">'+dot(0,0,14,red)+'</g><g class="wrist">'+dot(0,0,10,red)+'</g></g>':'')
 const elbow=svg.querySelector('.elbow'),curl=svg.querySelector('.curl'),wrist=svg.querySelector('.wrist')
 return phase=>{
  elbow.setAttribute('transform','translate('+at('bare',0,phase)+')')
  if(pair){
   curl.setAttribute('transform','translate('+at('curl',0,phase)+')')
   wrist.setAttribute('transform','translate('+at('curl',1,phase)+')')
  }
 }
}
const icon=(path)=>'<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="'+path+'"/></svg>'
const pause=icon('M8 5v14M16 5v14'),play=icon('M7 4v16l12-8z')
function instruction(clip,t){
 const up=t<.5
 if(clip==='hinge')return up?'臀部向后':'慢慢站直'
 if(clip==='back'||clip==='find')return up?'轻轻靠近':'慢慢松开'
 if(clip==='drawer')return up?'肘向后走':'慢慢放回'
 return up?'呼气后拉':'吸气放回'
}

// Only one movie is mounted at a time, including the side-by-side comparison.
// A timed demonstration is not evidence the learner has done a repetition.
export function player(host,info,goal=0,onEnd){
 const {clip,good,bad}=info,pair=!!good
 const file=info.file||'./row-guide/'+(clip==='drawer'?'bare':clip)
 const width=info.width||(pair?1200:960)
 host.innerHTML=`<div class="screen ${pair?'pair':''} ${info.scene?'story':''}">
  <div class="frame" style="aspect-ratio:${width}/960">
   <video muted playsinline preload="auto" poster="${file}.webp" aria-label="${info.title}"></video>
   <svg class="marks" viewBox="0 0 ${width} 960" aria-hidden="true"></svg>
   <div class="hit"></div>
   <div class="counter ${clip==='drawer'?'corner':''}" hidden></div><div class="notice" role="status" hidden></div>
  </div>
  ${info.scene?'<div class="object"><svg viewBox="0 0 360 320" aria-hidden="true"></svg><span>'+info.object+'</span></div>':''}
  ${pair?'<div class="compare"><span>'+icon('M5 12l4 4L19 6')+good+'</span><span>'+icon('M6 6l12 12M18 6 6 18')+bad+'</span></div>':''}
 </div>
 <div class="band">
  <button class="round" aria-label="播放">${play}</button>
  <span class="cue"></span>
  <input type="range" aria-label="示范进度" min="0" max="4" value="0" step="0.01" ${goal?'disabled':''}>
  <button class="speed" aria-label="慢放" aria-pressed="false">1.0×</button>
 </div>`
 const find=q=>host.querySelector(q)
 const v=find('video'),toggle=find('.round'),speed=find('.speed'),bar=find('input')
 const notice=find('.notice'),badge=find('.counter'),cue=find('.cue')
 const draw=info.draw?info.draw(find('.marks'),{video:v,head:host.closest('section').querySelector('.eyebrow'),seek,refresh:showProgress}):motion(find('.marks'),clip)
 const story=info.scene?.(find('.object svg'))
 if(info.file&&goal)host.closest('section').querySelector('.eyebrow').append(badge)
 let closed=false,raf,waiting,clock,slow=!!info.slow,count=0,preparing=!!goal,paused=false
 let remain=3,previousTime=0,flipped=false
 function showProgress(){
  const time=Math.min(4,v.currentTime||0),phase=time/4
  if(info.alternate&&previousTime>3.75&&time<.25&&!v.paused){
   flipped=!flipped
   find('.frame').classList.toggle('reversed',flipped)
  }
  previousTime=time
  const focused=draw(phase)
  story?.(phase)
  bar.value=time
  bar.style.setProperty('--played',(phase*100)+'%')
  const label=preparing?'准备开始':focused?'对比这里':info.cues?info.cues[phase<.5?0:1]:instruction(clip,phase)
  if(cue.textContent!==label)cue.textContent=label
 }
 function frame(){
  showProgress()
  if(!v.paused&&!closed)raf=requestAnimationFrame(frame)
 }
 function showToggle(playing){
  toggle.innerHTML=playing?pause:play
  toggle.setAttribute('aria-label',playing?'暂停':'播放')
 }
 function setSpeed(){
  v.defaultPlaybackRate=v.playbackRate=slow?.5:1
  speed.setAttribute('aria-pressed',String(slow))
  speed.textContent=slow?'0.5×':'1.0×'
 }
 function message(text,retry=false){
  if(closed)return
  notice.hidden=false
  notice.textContent=text
  if(retry){
   const b=document.createElement('button')
   b.textContent='重试'
   b.onclick=()=>{if(!closed){notice.hidden=true;load()}}
   notice.append(b)
  }
 }
 function pauseMovie(){
  paused=true
  clearTimeout(clock)
  v.pause()
  showToggle(false)
 }
 function fail(){
  if(closed)return
  clearTimeout(waiting)
  pauseMovie()
  badge.hidden=true
  message('动画暂时未加载，请检查网络。',true)
 }
 function waitForData(){
  clearTimeout(waiting)
  waiting=setTimeout(()=>{if(!closed&&v.readyState<3)message('正在载入动画…',true)},4500)
 }
 function start(){
  if(closed)return
  if(document.hidden)return pauseMovie()
  paused=false
  if(preparing)return countdown()
  if(goal){
   badge.hidden=false
   badge.classList.remove('ready')
   badge.textContent=(count+1)+' / '+goal
  }
  waitForData()
  v.play().catch(e=>{
   if(closed||e.name==='AbortError'||paused)return
   if(v.error)return fail()
   showToggle(false)
   message('轻点画面播放')
  })
 }
 function countdown(){
  badge.hidden=false
  badge.classList.add('ready')
  badge.textContent=remain
  showToggle(true)
  clearTimeout(clock)
  clock=setTimeout(()=>{
   if(closed||paused||document.hidden)return
   if(--remain<=0){
    preparing=false
    start()
   }else countdown()
  },1000)
 }
 function control(){
  if(v.error){load();return}
  if(preparing?!paused:!v.paused)pauseMovie()
  else start()
 }
 speed.onclick=()=>{slow=!slow;setSpeed()}
 toggle.onclick=control
 find('.hit').onclick=control
 function seek(value){
  if(goal||!v.readyState)return
  pauseMovie()
  v.currentTime=Math.min(3.999,value)
  showProgress()
 }
 bar.oninput=()=>seek(Number(bar.value))
 v.onloadeddata=showProgress
 v.oncanplay=()=>{clearTimeout(waiting);notice.hidden=true}
 v.onplaying=()=>{
  if(closed||document.hidden||paused)return pauseMovie()
  clearTimeout(waiting);notice.hidden=true
  showToggle(true)
  cancelAnimationFrame(raf);frame()
 }
 v.onseeking=()=>{if(!v.paused)waitForData()}
 v.onseeked=showProgress
 v.onwaiting=waitForData
 v.onpause=()=>{cancelAnimationFrame(raf);if(!preparing)showToggle(false)}
 v.onerror=fail
 v.onended=()=>{
  if(!goal||closed||paused)return
  if(++count>=goal){onEnd();return}
  v.currentTime=0
  if(info.alternate)find('.frame').classList.toggle('reversed',count%2===1)
  showProgress();start()
 }
 function load(){
  clearTimeout(clock);cancelAnimationFrame(raf)
  v.muted=true;v.loop=!goal
  v.src=file+'.mp4'
  setSpeed()
  notice.hidden=true
  showProgress()
  waitForData()
  if(!goal&&matchMedia('(prefers-reduced-motion: reduce)').matches){pauseMovie();return}
  start()
 }
 load()
 return {pause:pauseMovie,close(){
  closed=true
  clearTimeout(waiting);clearTimeout(clock);cancelAnimationFrame(raf)
  v.onwaiting=v.onended=v.onerror=v.onplaying=v.onpause=v.oncanplay=v.onloadeddata=v.onseeking=v.onseeked=null
  v.pause();v.removeAttribute('src');v.load()
 }}
}
