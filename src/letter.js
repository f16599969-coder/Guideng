import {canvasMap,decal} from './workshop.js'
export function letter(text,bg,ink,W=384,H=128,s=.62){
 return decal(canvasMap(W,H,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h)
   c.font='bold '+(Math.min(h*s,w/text.length*1.18)|0)+'px "Noto Serif SC","STSong","SimSun",serif'
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink
   c.fillText(text,w*.5,h*.535,w*.96)
 }),{metalness:.21,roughness:.65})
}