import * as T from 'three'
import {group,mesh,box,cylinder,ball,bezel,band,loop,lathe,flat,rod,wire,glow,shade,material,basic,canvasMap,knob,fuse,dynamic} from './workshop.js'
import {keeperTea} from './keepsake-cup.js'
import {stormPanes} from './glass.js'
import {plate} from './engrave.js'
import {nautical} from './soundings.js'
import {prng,TAU} from './mechanism.js'
// Salvaged tongue-and-groove strips, cut from different parts of the same
// timber. All parts use the existing surface atlas and merge with the desk.
function joinery(desk,M){
 const n=prng(5416)
 function board(w,h,d,x,y,z,grain=false,mat=M.lacquer){
   const panel=box(desk,mat,w,h,d,x,y,z,.017)
   const uv=panel.geometry.attributes.uv,offset=n(),base=n(),pitch=n()*.032-.016
   const scale=(.79+.43*n())*(grain?1.71:.231),flip=n()>.5?1:-1
   for(let i=0;i<uv.count;i++){
     const s=uv.getX(i),q=uv.getY(i)
     uv.setXY(i,offset+scale*(grain?q:s)+pitch*(grain?s:q),base+(grain?s:q)*flip*(grain?4.2:1.876))
   }
   return panel
 }
 for(const side of [-1,1]){
   // The backing remains continuous under the seams. A nail head every
   // other plank catches moonlight at the window end of the rail.
   box(desk,M.black,.17,14,34,13.869*side,3,0,0)
   for(let j=0;j<18;j++){
     const z=-6.38+j*1.253
     const x=side*(13.644+n()*.013)
     board(.34,14,1.246,x,3,z)
     for(const y of [1.783,5.48])if(n()>.17)rod(desk,M.iron,[x-.177*side,y,z+.41],[x-.157*side,y,z+.41],.049,7)
   }
   board(.15,.37,22.15,13.39*side,1.13,4.12,true,M.wood)
   box(desk,M.dark,.24,.046,22.15,13.39*side,1.36,4.12,.012)
   board(.191,.741,22.15,13.39*side,5.94,4.12,true,M.wood)
   for(const z of [-3.47,-.78,1.91,4.6]){
     rod(desk,M.old,[13.37*side,5.894,z],[12.987*side,5.894,z],.047)
     rod(desk,M.old,[12.987*side,5.845,z],[12.987*side,6.128,z],.048)
     ball(desk,M.dark,.079,12.987*side,6.128,z,8)
   }
   // Two mooring-line coils still on their pegs.
   const peg=side>0?-3.47:-.78
   for(let j=0;j<5;j++){
     const h=1.59+j*.034,width=.513+.017*j+n()*.113,rope=[]
     for(let k=0;k<=24;k++){
       const a=k/24*TAU,p=.894-.228*Math.cos(a)
       rope.push([side*(13.29-.072*j+.157*(Math.cos(a)-1)+.036*Math.sin(3*a+j)),5.99-h+h*Math.cos(a),peg+Math.sin(a)*p*width+.05*Math.cos(3*a+j)])
     }
     wire(desk,M.wood,rope,.054,38,6)
   }
   for(let j=0;j<3;j++)rod(desk,M.dark,[12.73*side,5.77-.094*j,peg-.277],[12.73*side,5.77-.094*j,peg+.279],.052)
 }
 for(let i=-10;i<=10;i++)board(1.337,5,.39,1.35*i,-1.426,-6.27)
}
export function room(scene,M){
 const world=group(scene),r=prng(17219)
 const desk=group(world)
 const tea=keeperTea(world,M)
 box(desk,M.desk,18,.55,13,0,-.279,0,.07)
 box(desk,M.leather,9.4,.072,7.4,0,.018,.15,.05)
 for(const side of [-1,1]){
  for(let i=0;i<2;i++){
   box(desk,M.old,9.05-i*.08,.002,.012,0,.055,.15+side*(3.51-i*.044),0)
   box(desk,M.old,.012,.002,7.02-i*.088,side*(4.523-i*.04),.055,.15,0)
  }
 }
 shade(desk,0,.058,0,7.24,7.24,.77)
 const atlas=nautical()
 const map=flat(desk,atlas.surface,5.17,3.62,-4.24,.061,-.04)
 map.rotation.order='YXZ';map.rotation.y=.21
 const book=group(world,4.79,.059,.41);book.rotation.y=-.34
 box(book,M.cloth,2.78,.12,3.75,0,.07,0,.046)
 box(book,M.bone,2.69,.35,3.64,0,.28,0,.017)
 box(book,M.cloth,2.8,.12,3.77,0,.51,0,.044)
 for(const s of [-1,1]){
  box(book,M.old,.014,.003,3.35,s*1.2,.571,0,0)
  box(book,M.old,2.4,.003,.013,0,.571,s*1.675,0)
 }
 flat(book,plate('航 标 值 班 簿',630,214,'#251514','#d5b278',.48),1.91,.65,0,.574,-.63)
 const pen=group(world,4.78,.71,1.29);pen.rotation.z=Math.PI*.5;pen.rotation.x=-.34
 cylinder(pen,M.black,.108,2.46)
 cylinder(pen,M.old,.12,.08,0,.33,0)
 cylinder(pen,M.dark,.131,.036,0,-1.19,0)
 cylinder(pen,M.brass,.016,.34,0,1.38,0,16,.106)
 rod(pen,M.pale,[.11,-1.18,0],[.145,-.55,0],.022)
 fuse(book);fuse(pen)
 const logHit=box(book,M.hit,2.8,.56,3.77,0,.29,0,0)
 logHit.userData.dynamic=true;logHit.castShadow=logHit.receiveShadow=false
 // Brass chart dividers lying open on the harbour chart.
 for(const s of [-1,1]){
  const arm=group(world,-4.39,.154,-1.29);arm.rotation.y=.33*s-.4
  box(arm,M.old,.098,.128,2.31,0,0,1.15,.022)
  rod(arm,M.steel,[0,0,2.29],[0,-.073,2.87],.032)
 }
 cylinder(desk,M.brass,.19,.19,-4.39,.17,-1.29)
 cylinder(desk,M.dark,.105,.208,-4.39,.17,-1.29)
 // Lamp
 const lamp=group(world,-4.35,.045,-3.47)
 bezel(lamp,M.iron,1.04,.17,.084);loop(lamp,M.old,.94,.056,.191)
 lathe(lamp,M.brass,[[.88,.18],[.87,.23],[.61,.28],[.41,.42],[.29,.56],[.29,.64],[.17,.71],[.115,.78],[.105,2.38],[.22,2.47],[.19,2.6]])
 for(const h of [.72,.81,2.22,2.32])cylinder(lamp,M.dark,.179,.074,0,h,0)
 const hood=group(lamp,0,2.63,0);hood.rotation.y=.04
 lathe(hood,M.enamel,[[1.08,0],[1.08,.086],[.97,.113],[.87,.421],[.56,.68],[.2,.77],[.19,.82],[.002,.82]])
 loop(hood,M.pale,1.059,.033,0)
 cylinder(hood,M.light,1.038,.017,0,-.012,0,64)
 ball(hood,M.light,.34,0,0,0).scale.y=1.3
 ball(hood,M.brass,.112,0,.88,0)
 glow(hood,.36,-.17,.64,2.14,0xffb052,.32)
 const practical=new T.PointLight(0xffb056,20,12,2)
 practical.position.set(-3.83,2.43,-2.72);world.add(practical)
 fuse(lamp);fuse(hood)
 // Weathered window and panelling. The sky field will change with the shift.
 scene.background=new T.Color(0x20374a)
 scene.fog=new T.FogExp2(0x223440,.011)
 joinery(desk,M)
 box(desk,M.wood,30,.24,.96,0,1.09,-6.25,.03)
 box(desk,M.blue,32,14,.1,0,4,15,0)
 const sky=stormPanes(world,M)
 for(let i=-4;i<=4;i++){
  box(desk,M.wood,.23,12,.29,i*3.35,5,-6.21,.016)
  box(desk,M.black,.054,12,.06,i*3.35+.14,5,-6.27,0)
 }
 for(const h of [1.23,4.18,7.21])box(desk,M.wood,30,.18,.31,0,h,-6.27,0)
 // Loose tools, signal wire and an inkwell.
 wire(desk,M.black,[[2.1,.23,-1.04],[3.71,.157,-2.16],[4.91,.193,-2.87],[5.53,.16,-3.99],[4.53,.166,-4.86],[2.57,.134,-4.43],[1.34,.168,-6.75]],.049,56)
 for(let i=0;i<3;i++){
  const g=group(world,3.95+i*.512,.049,-3.36-i*.29)
  cylinder(g,M.enamel,.29,.81,0,.482,0,28)
  cylinder(g,M.dark,.31,.13,0,.94,0,28)
  cylinder(g,M.brass,.245,.046,0,1.017,0,28)
  loop(g,M.old,.29,.016,.178)
  fuse(g)
 }
 fuse(desk)
 const points=new T.BufferGeometry()
 const pos=new Float32Array(147*3)
 for(let i=0;i<pos.length;i+=3){pos[i]=r()*11-5.5;pos[i+1]=r()*5.7;pos[i+2]=r()*9-5}
 points.setAttribute('position',new T.BufferAttribute(pos,3))
 const dust=new T.Points(points,new T.PointsMaterial({color:0xffda99,size:.013,opacity:.36,transparent:true,depthWrite:false}))
 world.add(dust)
 return {world,logHit,atlas,tick(t,dawn){
  dust.position.set(.21*Math.cos(.19*t),.16*Math.sin(.39*t),.27*Math.cos(.15*t))
  practical.intensity=16.3+Math.sin(t*7)*.07
  tea(t)
  sky.tick(t,dawn)
 }}
}
