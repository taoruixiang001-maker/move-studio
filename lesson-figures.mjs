// Sample coordinates generated from the render camera, in source pixels.
function point(path,t){
 const f=Math.max(0,Math.min(t,1-t))*32,i=Math.min(15,Math.floor(f))
 return path[i].map((n,k)=>n+(path[i+1][k]-n)*(f-i))
}
const green='#006c56',red='#bc402a'
const mark=(color,r)=>'<circle r="'+r+'" stroke="white" stroke-width="10" fill="none"/><circle r="'+r+'" stroke="'+color+'" stroke-width="6" fill="none"/>'
function trace(track,svg){
 const len=track.reduce((d,[x,y],i)=>i?d+Math.hypot(x-track[i-1][0],y-track[i-1][1]):0,0)
 svg.innerHTML=(len<48?'':'<polyline points="'+track.join(' ')+'" fill="none" stroke="'+green+'" stroke-linecap="round" stroke-width="8" stroke-dasharray="3 17"/>')+
  '<g><circle fill="'+green+'" r="14" stroke="white" stroke-width="5"/></g>'
 const target=svg.lastElementChild
 return phase=>target.setAttribute('transform','translate('+point(track,phase)+')')
}

// Use a single decoded frame for both crops. Keep the two windows aligned
// throughout playback, so a stationary landmark stays stationary.
function compare(paths,width,svg,{head,video,seek,refresh}){
 const half=width/2
 const deltas=paths[0].map(([x,y],i)=>Math.hypot(paths[1][i][0]-half-x,paths[1][i][1]-y))
 const peak=deltas.indexOf(Math.max(...deltas))
 const [x,y]=paths[0][peak],[a,b]=paths[1][peak]
 const scale=deltas[peak]<50?2.5:2.05
 const w=half/scale,h=960/scale
 const left=Math.min(half-w,Math.max(0,(x+a-half-w)/2))
 const top=Math.min(960-h,Math.max(0,(y+b-h)/2))
 const btn=document.createElement('button')
 btn.className='magnify'
 btn.type='button'
 btn.textContent='放大局部'
 btn.setAttribute('aria-pressed','false')
 btn.disabled=true
 head.append(btn)
 const lens=document.createElement('canvas')
 lens.width=width;lens.height=960
 lens.hidden=true
 lens.setAttribute('aria-hidden','true')
 svg.before(lens)
 const ctx=lens.getContext('2d',{alpha:false})
 const ready=()=>btn.disabled=!ctx||video.readyState<2
 video.addEventListener('loadeddata',ready)
 video.addEventListener('emptied',ready)
 svg.innerHTML='<g>'+mark(green,25)+'</g><g>'+mark(red,25)+'</g>'
 const dots=Array.from(svg.children)
 let zoom=false
 function draw(phase){
  if(zoom&&(video.seeking||video.readyState<2))return
  for(let i=0;i<2;i++){
   const dx=i*half
   let [px,py]=point(paths[i],phase)
   if(zoom){
    ctx.drawImage(video,dx+left,top,w,h,dx,0,half,960)
    px=(px-dx-left)*scale+dx
    py=(py-top)*scale
   }
   dots[i].style.display=px<dx+23||px>dx+half-23||py<23||py>937?'none':''
   dots[i].setAttribute('transform','translate('+px+','+py+')')
  }
  lens.hidden=!zoom
  return zoom&&video.paused
 }
 btn.onclick=()=>{
  zoom=!zoom
  btn.textContent=zoom?'看全身':'放大局部'
  btn.setAttribute('aria-pressed',String(zoom))
  if(zoom)seek(peak/8)
  else refresh()
 }
 return draw
}

export function visuals(id,lesson,scene,clip,info){
 const pair=clip==='pair0'||clip==='pair1'
 const width=pair?lesson.width:960
 const track=lesson.tracks[clip==='loaded'?'bare':clip]
 const playScene=info?.story?(svg)=>{
  const render=scene(svg,id)
  if(clip!=='easy')return render
  return phase=>{
   const part=(id==='cat-cow'?.22:id==='arm-crossovers'?.25:0)+.55*Math.sin(Math.PI*phase)**2
   const p=Math.acos(1-2*part)/(2*Math.PI)
   render(phase<.5?p:1-p)
  }
 }:null
 return {file:'./moves/'+id+'/'+clip,width,good:pair?info.good:null,
  scene:playScene,object:lesson.life[2],cues:lesson.practice,
  alternate:id==='arm-crossovers'&&clip==='bare',
  draw:(svg,ui)=>pair?compare(track,width,svg,ui):trace(track[0],svg)}
}
