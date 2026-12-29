import {render3D} from './view3d.mjs'

export const poster=id=>'./posters/v23/'+id+'.webp'

export function paint(canvas,id,u,variant='normal',yaw=0){
 const scale=Math.min(2,globalThis.devicePixelRatio||1)
 const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale)
 if(!w||!h)return false
 if(canvas.width!==w)canvas.width=w
 if(canvas.height!==h)canvas.height=h
 try{return render3D(canvas,id,u,variant,yaw)}
 catch(error){console.error('3D 示范不可用',error);return false}
}
