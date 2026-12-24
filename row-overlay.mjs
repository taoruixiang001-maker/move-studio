// Draw in camera coordinates, below the measured joints. No text or animation.
export function drawRowGuide(ctx,w,h,event) {
 const guide=event==null?{kind:'enter',dir:1}:event.guide
 if(!guide || !(w>0&&h>0))return
 const {kind,dir,progress}=guide
 const u=Math.min(w,h)
 ctx.save()
 ctx.lineCap=ctx.lineJoin='round'
 const path=(width,color,...points)=>{
  ctx.beginPath()
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
 }
 if(kind!=='hold'){
  // Side-profile silhouette in thousandths of the shorter camera dimension.
  // Two edges stay legible against both a lit window and a dark wall.
  ctx.save()
  ctx.translate(w/2,h/2);ctx.scale(dir*u/1000,u/1000)
  const outline=(points,fill)=>{
   ctx.beginPath()
   points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
   ctx.closePath()
   ctx.fillStyle=fill;ctx.fill()
   ctx.strokeStyle='#0b292dad';ctx.lineWidth=10;ctx.stroke()
   ctx.strokeStyle='#f2fff7';ctx.lineWidth=4;ctx.stroke()
  }
  ctx.globalAlpha=kind==='enter'?.72:.42
  // Far leg, then the near leg and trunk, neck and lowered head.
  outline([[-136,-12],[-65,64],[-5,161],[0,181],[-7,213],[-39,325],
   [-34,348],[16,370],[20,385],[-74,385],[-77,362],[-69,340],[-65,237],
   [-55,185],[-135,98],[-171,35]],'#b6e5da55')
  outline([[-185,2],[-180,-20],[-164,-38],[-114,-67],[-47,-118],
   [39,-183],[81,-204],[113,-209],[153,-214],[172,-231],[180,-255],
   [204,-273],[235,-276],[263,-262],[278,-237],[277,-211],[265,-192],
   [262,-174],[248,-175],[231,-158],[217,-159],[196,-176],[156,-154],
   [123,-99],[96,-74],[63,-59],[14,-42],[-47,-4],[-74,25],[-45,88],
   [-21,160],[-21,183],[-48,237],[-100,365],[-91,389],[-46,406],
   [-42,421],[-145,421],[-146,399],[-133,364],[-121,291],[-111,238],
   [-86,182],[-142,101],[-178,42]],'#ccf6da70')
  // Relaxed arm and hand.
  outline([[81,-166],[98,-183],[120,-186],[142,-177],[150,-154],
   [145,-78],[137,-22],[141,8],[138,54],[129,130],[140,156],
   [138,181],[127,195],[108,190],[102,166],[103,131],[90,54],
   [88,9],[82,-24],[75,-99]],'#defde5a8')
  ctx.restore()
 }
 const green='#c7fa81'
 if(kind==='hold'){
  const x=w*.24,y=h*.12
  path(.016*u,'#152121a6',[x,y],[w-x,y])
  if(progress>0)path(.009*u,green,[x,y],[x+(w-2*x)*progress,y])
 }
 if(['left','right','up','down'].includes(kind)){
  ctx.translate(w/2,h*.5)
  ctx.rotate({left:0,right:Math.PI,up:-Math.PI/2,down:Math.PI/2}[kind])
  for(const [width,color] of [[.026,'#16232b99'],[.013,'#ffdda6']]){
   path(width*u,color,[-.09*u,0],[.09*u,0])
   path(width*u,color,[.036*u,-.055*u],[.09*u,0],[.036*u,.055*u])
  }
 }
 ctx.restore()
}
