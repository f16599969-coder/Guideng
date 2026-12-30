import * as T from 'three'
import {canvasMap,decal} from './workshop.js'
import {TAU,prng,sigils} from './mechanism.js'
export const gold='#ebc688',ivory='#ffecc2',ink='#20282a'
const font='"Songti SC","Noto Serif CJK SC","Noto Serif SC",SimSun,serif'
export function label(c,str,x,y,px,color=ivory,system=font,weight='600'){
 c.save();c.fillStyle=color
 c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+px+'px '+system
 c.fillText(str,x,y);c.restore()
}
export function stroke(c,points,col,w=1,close=false){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath()
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 if(close)c.closePath()
 c.stroke()
}
export function circle(c,x,y,r,fill,col,w=1){
 c.beginPath();c.arc(x,y,r,0,TAU)
 if(fill){c.fillStyle=fill;c.fill()}
 if(col){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
}
function path(c,str,col,w=0){
 const s=new Path2D(str)
 if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke(s)}
 else {c.fillStyle=col;c.fill(s,'evenodd')}
}
// Insignia on the lid, brass buoy caps and the watchman's carbon copy.
export function emblem(c,id,x,y,s,col=ivory,bg='#142f32'){
 c.save();c.translate(x,y);c.scale(s/100,s/100);c.lineJoin='round';c.lineCap='round'
 if(id===0){
  path(c,'M16 -44 A45 45 0 1 0 42 24 Q-5 31 -9 -6 Q-12 -25 16 -44Z',col)
  path(c,'M25 -28 L28 -18 L39 -14 L28 -10 L25 2 L21 -10 L10 -14 L21 -18Z',col)
 }else if(id===1){
  for(let i=0;i<12;i++){c.rotate(TAU/12);path(c,'M-5 -29 L0 -49 L5 -29Z',col)}
  circle(c,0,0,23,null,col,5);circle(c,0,0,14,col)
 }else if(id===2){
  circle(c,0,-34,10,null,col,6)
  path(c,'M0 -22 V39 M-22 -15 H22 M-35 5 Q-34 31 0 39 Q34 31 35 5',col,7)
  path(c,'M-46 17 L-38 -4 L-20 14 L-34 11Z M46 17 L38 -4 L20 14 L34 11Z M-11 34 L0 49 L11 34Z',col)
 }else if(id===3){
  path(c,'M-48 -36 Q-16 -31 -5 -10 Q0 -19 7 -10 Q9 -9 15 -10 L9 -5 Q28 -27 49 -25 Q26 -15 17 5 Q12 8 4 10 L17 42 L-3 23 L-24 38 L-9 10 Q-17 6 -21 -7 Q-29 -23 -48 -36Z',col)
 }else if(id===4){
  path(c,'M-48 -3 Q-44 -28 -16 -22 Q1 -20 10 -11 Q25 -2 29 -17 Q14 -17 16 -33 Q26 -32 32 -27 Q41 -34 52 -32 Q48 -22 38 -17 Q40 9 15 19 Q4 24 -9 22 Q-45 19 -48 -3Z',col)
  path(c,'M-20 -25 Q-21 -38 -32 -39 Q-23 -47 -17 -34 Q-15 -43 -5 -42 Q-13 -38 -14 -25Z M-11 9 Q-12 28 7 35 Q10 26 7 19Z',col)
  circle(c,-31,-6,3.5,bg);path(c,'M-47 0 Q-38 7 -28 3',bg,2.4)
 }else if(id===5){
  for(let i=0;i<8;i++){c.rotate(TAU/8);const n=i%2?49:33;path(c,'M-10 -7 L0 -'+n+' L10 -7Z',col)}
  circle(c,0,0,14,col);circle(c,0,0,6,bg)
 }else if(id===6){
  path(c,'M-44 17 L44 17 L29 34 L-29 34Z M-5 -44 L-5 12 L-39 12Z M1 -33 Q24 -18 35 11 H1Z',col)
  path(c,'M-31 44 Q-16 38 0 44 T31 44',col,3)
 }else{
  for(let i=0;i<2;i++){
   path(c,'M-45 -17 Q-10 -46 19 -17 L39 -30 L39 -4 L19 -15 Q-12 13 -45 -17Z',col);circle(c,-29,-18,3,bg);c.rotate(Math.PI)
  }
 }
 c.restore()
}
function scratch(c,w,h,level=.095,n=3400){
 const r=prng(7723)
 c.save()
 for(let i=0;i<n;i++){
  c.globalAlpha=r()*level
  const x=r()*w,y=r()*h,a=r()*6.28,q=r()**5*65+1
  stroke(c,[[x,y],[x+Math.cos(a)*q,y+Math.sin(a)*q]],r()<.42?'#fff2d5':'#150a03',r()*2.2+.46)
 }
 c.restore()
}
export function ticks(c,count,r1,r2,r3,color,major=5,w=2){
 c.save()
 for(let k=0;k<count;k++){
  stroke(c,[[0,-r1],[0,-(k%major?r2:r3)]],color,k%major?w:w*2)
  c.rotate(TAU/count)
 }
 c.restore()
}
export function rose(c,x,y,r,col=gold,dark=ink){
 c.save();c.translate(x,y);c.scale(r/100,r/100)
 for(let k=0;k<16;k++){
  const h=k%2===0?k%4===0?99:72:54
  const w=k%2?6:10
  path(c,'M0 0 L0 -'+h+' L'+w+' -16Z',col)
  stroke(c,[[0,0],[-w,-16],[0,-h],[w,-16],[0,0]],col,.9)
  c.rotate(TAU/16)
 }
 circle(c,0,0,12,dark,col,2);circle(c,0,0,5,col)
 c.restore()
}
export function plate(str,w=768,h=155,bg='#152a2a',color=gold,scale=.53){
 return decal(canvasMap(w,h,c=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.strokeStyle=color;c.lineWidth=h*.018
  c.strokeRect(7,7,w-14,h-14);c.lineWidth=h*.006;c.strokeRect(13,13,w-26,h-26)
  c.font='600 '+(h*scale)+'px '+font
  const fit=Math.min(1,(w-44)/Math.max(1,c.measureText(str).width))
  label(c,str,w*.5,h*.52,h*scale*fit,color)
  scratch(c,w,h,.14,w*.55)
 }),{metalness:.35,roughness:.43})
}
export function enamelRing(index,ratio){
 const n=[1536,1280,1024][index]
 const map=canvasMap(n,n,c=>{
  const R=n*.5,r=ratio*R,h=R-r
  const bg=['#102c30','#763621','#153738'][index]
  c.fillStyle=bg;c.fillRect(0,0,n,n);c.translate(R,R)
  for(const rad of [R-3,R-9,r+7,r+11])circle(c,0,0,rad,null,'#d5a666',2)
  ticks(c,144,R-13,R-19,R-29,'#c69e63',3,1.5)
  ticks(c,112,r+16,r+21,r+27,'#b6905f',7,1.4)
  const mid=(r+R)*.5
  for(let i=0;i<8;i++){
   const w=h*.665
   const span=TAU*mid/16
   circle(c,0,-mid,w*.53,null,'#ccaa68',1.4)
   for(const s of [-1,1]){
    const q=span*.84
    if(q>w*.52+18){
      stroke(c,[[s*(w*.52+9),-mid],[s*q,-mid+10]],gold,1.4)
      circle(c,s*q,-mid+10,3,gold)
    }
   }
   emblem(c,i,0,-mid,w*.92,ivory,bg)
   c.rotate(Math.PI/8)
   const a=mid-6
   circle(c,0,-a,5.5,gold);circle(c,0,-a,10,null,gold,1.2)
   stroke(c,[[0,-r-27],[0,-a+14]],'#e2bd82',1.5)
   stroke(c,[[0,-R+32],[0,-a-14]],'#e2bd82',1.5)
   c.rotate(Math.PI/8)
  }
  c.translate(-R,-R);scratch(c,n,n,.17)
 })
 return decal(map,{metalness:.32,roughness:.41})
}
export function compass(){
 return decal(canvasMap(896,896,(c,w,h)=>{
  const r=w/2;c.fillStyle='#162e2e';c.fillRect(0,0,w,h)
  c.translate(r,r);ticks(c,180,r-15,r-33,r-52,gold,5)
  for(let i=0;i<4;i++){
    label(c,['北','东','南','西'][i],0,-338,58,ivory)
    c.rotate(Math.PI/2)
  }
  for(const j of [124,174,255,292,388,435])circle(c,0,0,j,null,gold,j===292?5:1.8)
  rose(c,0,0,317)
  c.translate(-r,-r);scratch(c,w,h,.17)
 }),{metalness:.42,roughness:.38})
}
export function chart(){
 return decal(canvasMap(1536,1060,(c,w,h)=>{
  const R=prng(793453)
  c.fillStyle='#d6bc86';c.fillRect(0,0,w,h)
  c.strokeStyle='#5a3828';c.lineWidth=4;c.strokeRect(34,34,w-68,h-68)
  c.strokeRect(41,41,w-82,h-82)
  for(let x=110;x<w-60;x+=97)stroke(c,[[x,44],[x,h-44]],'#aa8f5e',1.2)
  for(let y=110;y<h-60;y+=97)stroke(c,[[42,y],[w-42,y]],'#aa8f5e',1.2)
  for(let i=0;i<33;i++){
   const a=120+R()*(w-235),b=180+R()*(h-300)
   const scale=R()**3*67+10
   let array=[]
   for(let j=0;j<48;j++){
    const t=j*TAU/48,r=(.74+.21*Math.sin(t*6)+R()*.2)*scale
    array.push([Math.sin(t)*r*1.3,Math.cos(t)*r])
   }
   for(const f of [1.48,1.31,1.11,1]){
    stroke(c,array.map(([u,v])=>[a+u*f,b+v*f]),f===1?'#413c2b':'#9c8453',f===1?3:1,true)
   }
   c.fillStyle='#658078';c.fill()
  }
  rose(c,284,264,141,'#53452d','#dbba85')
  for(let i=0;i<380;i++)label(c,(R()*63).toFixed(1),50+R()*(w-100),180+R()*(h-290),13,'#746044')
  label(c,'霧   岬   水   道      海   圖',w/2,94,46,'#432d20')
  label(c,'SOUNDINGS IN FATHOMS      ·      1  :  25 000',w/2,145,18,'#513627')
  scratch(c,w,h,.13,11000)
 }))
}
