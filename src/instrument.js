import {bridges,collars,ruby,fillet} from './etch-plates.js'
import {spindle,lidSleeves,pad,rebate} from './etch-hinges.js'
import {align} from './etch-gears.js'
import {surfacePass,chasing,mahogany} from './etch-surface.js'
import * as T from 'three'
import {group,mesh,box,cylinder,ball,knob,bezel,lathe,band,loop,flat,ring,rod,wire,shade,glow,material,basic,canvasMap,polar,screw,bolts,reeded,cog,fuse,dynamic} from './workshop.js'
import {plate,compass,enamelRing,chart,rose,ivory,gold,ink,label,ticks,circle,stroke} from './engrave.js'
import {mod,clamp,prng,step,TAU,lerp,ease,approach,angle,connect,notches} from './mechanism.js'
const half=Math.PI/2
const dims=[[1.78,2.22],[1.261,1.759],[.716,1.24]]
import {winding,carriage} from './winding.js'
import {weld} from './batch.js'
function casework(g,M){
 const base=group(g)
 for(let i=0;i<4;i++){
  const [x,z]=polar(2.15,(i+.5)*TAU/4)
  cylinder(base,M.black,.38,.16,x,.144,z,40)
  bezel(base,M.old,.349,.11,.24,x,z,.013,40)
  loop(base,M.pale,.339,.012,.237,x,z,32)
 }
 cylinder(base,M.lacquer,2.782,.15,0,.342,0,96)
 for(const [mat,r,h,y] of [[M.dark,2.826,.09,.31],[M.brass,2.876,.076,.399],[M.dark,2.81,.063,.463],[M.old,2.725,.096,.525],[M.old,2.73,.105,1.287],[M.dark,2.783,.05,1.353],[M.brass,2.793,.079,1.412]]){
   band(base,mat,r,h,.38,y,112)
 }
 // Cabinet staves, alternating mitres, brass knees, slotted screws.
 // Quarter-sawn staves are narrow around the cabinet and tall along
 // the grain. Keep the UV seam under the vertical brass knee.
 const staves=band(base,mahogany(M),2.651,.804,.19,.915,96)
 staves.rotation.y=Math.PI/16
 const uv=staves.geometry.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*3.0,(uv.getY(j)-.5)*1.89+.5)
 for(let i=0;i<16;i++){
  const a=TAU*(i+.5)/16,[x,z]=polar(2.65,a)
  const p=group(g,x,.894,z);p.rotation.y=Math.PI-a
  box(p,M.dark,.167,.76,.078,0,0,0,.017)
  box(p,M.old,.113,.72,.047,0,0,.044,.012)
  for(const sign of [-1,1]){
   box(p,M.brass,.219,.097,.115,0,.293*sign,0,.018)
   knob(p,M.steel,.035,.033,0,.287*sign,.078,12)
  }
  fuse(p)
 }
 for(const sign of [-1,1]){
  const holder=group(g);holder.rotation.y=sign*.934
  box(holder,M.dark,1.057,.45,.091,0,.9,2.673,.039)
  box(holder,M.brass,1.039,.435,.072,0,.9,2.72,.047)
  const name=mesh(holder,new T.PlaneGeometry(.942,.342),plate(sign<0?'霧 岬 航 標 局':'NO.  0 1 7',520,180),0,.9,2.761)
  fuse(holder)
  const handle=group(g,2.618*sign,.918,0);handle.rotation.y=sign*half
  for(const side of [-1,1]){
    knob(handle,M.dark,.207,.127,side*.456,0,.017)
    knob(handle,M.old,.157,.091,side*.456,0,.121)
  }
  wire(handle,M.brass,[[-.457,0,.173],[-.571,-.259,.307],[-.42,-.41,.387],[0,-.448,.419],[.42,-.41,.387],[.571,-.259,.307],[.457,0,.173]],.063,36,8)
  fuse(handle)
 }
 reeded(base,M.pale,2.874,.403,.044,222,.021)
 band(base,M.dark,2.61,.09,.363,1.441)
 band(base,M.brass,2.599,.047,.307,1.481)
 bolts(base,M,2.5,1.508,20,.039)
 band(base,M.void,2.461,.705,.201,.835,96)
 cylinder(base,M.void,2.42,.009,0,.422,0,96)
 spindle(base,M)
 bridges(base,M)
 fuse(base)
}
function lid(g,M,hit){
 const hinge=group(g,0,1.588,-2.512)
 lidSleeves(hinge,M)
 const face=group(hinge,0,.016,2.512)
 // A small reveal separates the lid from the case and makes the hinge legible.
 rebate(bezel(face,M.lacquer,2.652,.168,0))
 rebate(band(face,M.old,2.69,.118,.19,0))
 for(let i=19;i<=221;i++){
   const a=TAU*i/240,[x,z]=polar(2.687,a)
   box(face,M.brass,.023,.085,.032,x,0,z,0).rotation.y=-a+.13
 }
 rebate(band(face,M.brass,2.629,.112,.395,.117))
 fillet(face,M.pale,2.59,.021,.179)
 fillet(face,M.dark,2.531,.012,.178)
 fillet(face,M.dark,2.316,.018,.18)
 fillet(face,M.pale,2.259,.029,.193)
 // Surveyor's scale. Zero is the enamel triangle at the hinge.
 const compassBand=canvasMap(2048,2048,(c,w,h)=>{
   const r=w/2;c.fillStyle='#57412c';c.fillRect(0,0,w,h);c.translate(r,r)
   ticks(c,360,1016,1008,997,ivory,5,1.45)
   ticks(c,144,943,949,956,gold,4,1.34)
   for(let i=0;i<36;i++){
    label(c,String(i*10).padStart(3,'0'),0,-977,25,ivory,'Georgia,serif')
    c.rotate(TAU/36)
   }
 })
 ring(face,chasing(material(0xffe2b0,.44,.53,{map:compassBand}),M,.917,0,1.218),2.319,2.527,.176,160)
 bolts(face,M,2.565,.173,16,.027)
 const dials=dims.map(([r,R],i)=>{
  const a=group(face,0,.202-.012*i,0)
  band(a,M.black,R,.071,R-r,0)
  ring(a,chasing(enamelRing(i,r/R),M,r/R,1,i),r,R,.038)
  fillet(a,M.pale,r+.011,.013,.035);fillet(a,M.brass,R-.012,.015,.038)
  collars(a,M,r,R)
  const pick=ring(a,M.hit,r-.011,R+.012,.066)
  hit(pick,'ring',i,[0,1.862,0]);fuse(a)
  return a
 })
 bezel(face,M.old,.696,.12,.176);fillet(face,M.brass,.64,.048,.24)
 ring(face,chasing(compass(),M,0,.673,2.41),.00001,.618,.246)
 const needle=group(face,0,.263,0)
 for(const sign of [-1,1]){
  const k=cylinder(needle,sign>0?M.red:M.pale,0,.51,0,0,-sign*.253,4,.058)
  k.rotation.x=-sign*half
 }
 cylinder(needle,M.old,.072,.054)
 ball(needle,M.pale,.043,0,.043,0)
 const cover=ball(face,M.glass,.62,0,.255,0,52);cover.scale.y=.135
 // Fixed gilt arrow overhangs the rim, like a vernier pointer.
 const a=cylinder(face,M.pale,0,.409,0,.253,-2.34,3,.169);a.rotation.x=half
 ruby(face,M)
 for(const k of [-1,1]){
   const t=cylinder(face,M.old,0,.17,.169*k,.237,-2.358,3,.054);t.rotation.x=half
 }
 // Inner lid with fluted brass, black enamel and a shipyard transfer.
 const inside=group(face,0,-.087,0);inside.rotation.x=Math.PI
 band(inside,M.brass,2.226,.046,.162,.018)
 band(inside,M.iron,2.2,.048,1.71,.022)
 fillet(inside,M.pale,2.206,.025,.046)
 fillet(inside,M.dark,2.122,.019,.022)
 const map=canvasMap(1280,1280,(c,w,h)=>{
   c.fillStyle='#123235';c.fillRect(0,0,w,h);c.translate(640,640)
   const r=prng(968)
   for(let i=0;i<416;i++)circle(c,(r()-.5)*w,(r()-.5)*h,r()**3*3.9+.5,'#d7c491')
   for(let j=0;j<6;j++)circle(c,0,0,196+j*72,null,'#ac8756',1)
   ticks(c,180,612,588,567,gold,5,2)
   rose(c,0,0,373)
   label(c,'霧   岬   港',0,-451,58)
   label(c,'H A R B O U R    ·    N °  1 7',0,452,31,gold,'Georgia')
 })
 ring(inside,chasing(material(0xffffff,.47,.21,{map}),M,0,.41,1.748),.0001,2.216,.052)
 bolts(inside,M,2.156,.051,16,.03)
 fuse(needle);fuse(inside);fuse(face)
 return {dials,needle,hinge}
}
export function buildClock(scene,M,hit){
 const g=group(scene)
 casework(g,M)
 const key=winding(g,M,hit),cap=lid(g,M,hit),train=carriage(g,M)
 const meshes=[]
 for(let i=0;i<train.branches.length;i+=3){
   const [a,b,c]=train.branches.slice(i,i+3)
   meshes.push([a,b,c,align(a,b,22,13),align(b,c,13,10)])
 }
 weld(g,[key.rotor,cap.hinge,key.teeth,...train.branches,...key.anim])
 const anim={lift:0,wind:0,rings:[0,0,0],wheels:0}
 function init(s){
  surfacePass(g,M,key.rotor)
  anim.wind=s.wound*TAU/16
  anim.rings=s.rings.map(x=>x*step)
  anim.lift=s.part>=2?1:0
 }
 function tick(s,t,dt,power,grab){
  anim.lift=s.part>=2?clamp(anim.lift+dt/.941):0
  const target=grab?.kind==='key'?grab.value:s.wound*TAU/16
  anim.wind=approach(anim.wind,target,grab?58:17,dt)
  key.tick(anim.wind,s,t,dt)
  train.tick(anim.wind,t,s,dt)
  for(const [a,b,c,first,second] of meshes){
    b.rotation.y=first-22/13*a.rotation.y
    c.rotation.y=second-13/10*b.rotation.y
  }
  cap.hinge.rotation.x=-1.86*ease(anim.lift)-pad(anim.lift)
  for(let i=0;i<3;i++){
    const aim=grab?.kind==='ring'&&grab.n===i?grab.value:s.rings[i]*step
    anim.rings[i]+=angle(aim-anim.rings[i])*(1-Math.exp(-(grab?57:19)*dt))
    cap.dials[i].rotation.y=-anim.rings[i]
  }
  cap.needle.rotation.y=-anim.wind*.177+Math.sin(t*1.27)*.015
  return anim.lift
 }
 return {g,init,tick,anim,cap,key}
}
