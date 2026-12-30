import * as T from 'three'
import {group,mesh,box,cylinder,ball,bezel,band,loop,lathe,ring,rod,wire,glow,material,basic,canvasMap,polar,knob,fuse,dynamic,v} from './workshop.js'
import {TAU,prng,clamp,lerp,ease,angle} from './mechanism.js'
import {weld} from './batch.js'
import {letter} from './letter.js'

// Double-ended shore ferry. The hull is lofted through waterlines and
// frames; it has real sheer, tumblehome, a rounded bilge and a tapered keel.
const stations=[[-.414,.0006,.041],[-.399,.029,.036],[-.362,.064,.028],[-.306,.093,.014],[-.219,.111,.006],[-.144,.119,.001],[0,.121,0],[.144,.119,.001],[.219,.111,.006],[.306,.093,.014],[.362,.064,.028],[.399,.029,.036],[.414,.0006,.041]]
const outline=[...stations,...stations.slice().reverse().map(([z,x,y])=>[z,-x,y])]
function lines(p,mat,sections,cap=false){
 const n=outline.length,points=[],uv=[],idx=[]
 for(let j=0;j<sections.length;j++){
  const [h,w,l,y]=sections[j]
  for(let i=0;i<n;i++){
   const [z,x,up]=outline[i];points.push(x*w,h+up*y,z*l);uv.push(z+.48,h*2+.35)
   const next=(i+1)%n
   if(j){
    const a=(j-1)*n+i,b=(j-1)*n+next
    idx.push(a,a+n,b,a+n,b+n,b)
   }
  }
 }
 if(cap){
  const a=(sections.length-1)*n
  for(let i=0;i<stations.length-1;i++)idx.push(a+i,a+n-i-1,a+i+1,a+i+1,a+n-i-1,a+n-i-2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 return mesh(p,geo,mat)
}
function hull(g,M){
 lines(g,M.red,[[-.099,.146,.74,0],[-.076,.688,.867,.12],[-.024,.883,.942,.12],[.011,.967,.96,.16]])
 lines(g,M.black,[[.009,.969,.96,.16],[.029,1,.976,.47],[.079,1,1,1],[.089,.998,1,1]])
 lines(g,M.old,[[.054,1.003,.998,.824],[.062,1.013,1,.871]])
 lines(g,M.iron,[[.065,1.025,1.005,.88],[.08,1.026,1.004,1],[.084,1.01,1,1]])
 lines(g,M.wood,[[.085,1,1,1],[.094,1,1,1]],true)
 lines(g,M.cream,[[.092,1.012,1,1],[.103,1.013,1.008,1]])
 for(const s of [-1,1]){
  const rail=[]
  for(const [z,x,up] of stations){
   rail.push([s*x,.133+up,z])
   if(Math.abs(z)>=.27||Math.abs(z)<.16)rod(g,M.old,[s*x,.099+up,z],[s*x,.133+up,z],.0027,5)
  }
  for(const pts of [rail.slice(0,5),rail.slice(8)])wire(g,M.brass,pts,.0031,10,4)
  const eye=group(g,.116*s,.071,0);eye.rotation.y=s*Math.PI/2
  mesh(eye,new T.PlaneGeometry(.159,.033),letter('白  鷺  號','#16272a','#f8d9a0',336,72,.66),0,-.023,.005)
  for(const sign of [-1,1]){
   const h=group(g,s*.061,.112,sign*.274)
   cylinder(h,M.iron,.012,.033,0,0,0,9)
   cylinder(h,M.black,.014,.008,0,.019,0,9)
   const f=group(g,s*.116,.086,sign*.161)
   f.rotation.y=s*Math.PI/2
   mesh(f,new T.TorusGeometry(.02,.006,5,14),M.black)
   rod(f,M.bone,[0,.009,0],[0,.044,-.024],.0026,5)
  }
 }
}
// The model has cut mica windows backed with miniature silk shades.
// Paint the irregular light pattern once. Transmission and reflection
// vary independently as the boat reaches the pier.
function mica(index){
 const glass=canvasMap(192,160,(c,w,h)=>{
   const r=prng(38003+index*414)
   const x=49+index*48,y=37
   const base=c.createRadialGradient(x,y,4,x,y,147)
   base.addColorStop(0,'#fffadd');base.addColorStop(.1,'#ffe7b4')
   base.addColorStop(.55,'#9d7459');base.addColorStop(1,'#42423b')
   c.fillStyle=base;c.fillRect(0,0,w,h)
   // Reflected sky broken into small panes, half-gathered muslin.
   const side=index===1?.574:index?.269:.137
   const s=Math.round(w*side)
   for(let i=0;i<w;i++){
     const a=i<s||i>w-s*(index?.482:1.93)
     if(a){
      const darkness=.04+.43*(.51+.46*Math.cos(i*.652))**1.4
      c.fillStyle='rgba(70,31,16,'+darkness+')';c.fillRect(i,21,1,h)
      if(i%9===0){c.fillStyle='#ffe6b139';c.fillRect(i,22,1,h)}
     }
   }
   const reflection=c.createLinearGradient(0,0,0,h)
   reflection.addColorStop(0,'#55778cd0');reflection.addColorStop(.29,'#6085a53d')
   reflection.addColorStop(.561,'#9cdef300');reflection.addColorStop(.982,'#1d15158e')
   c.fillStyle=reflection;c.fillRect(0,0,w,h)
   c.fillStyle='#311f1663';c.fillRect(0,9,w,5)
   for(let j=0;j<390;j++){
     c.fillStyle=r()<.3?'#6d523e3c':'#f7eee639'
     c.fillRect(r()*w,r()*h,1+r(),1+r())
   }
   c.strokeStyle='#171818be';c.lineWidth=10;c.strokeRect(1,1,w-2,h-2)
 })
 return material(0xffd8a3,.201,.281,{map:glass,emissiveMap:glass,emissive:0xffbd71,emissiveIntensity:1.27})
}
function cabin(g,M,windows,doors){
 box(g,M.cream,.193,.105,.483,0,.147,0,.009)
 box(g,M.old,.201,.012,.491,0,.108,0,.004)
 box(g,M.blue,.197,.017,.491,0,.191,0,.004)
 box(g,M.black,.227,.019,.542,0,.207,0,.008)
 box(g,M.bone,.228,.009,.543,0,.216,0,.004)
 box(g,M.wood,.208,.006,.524,0,.223,0,.003)
 const r=prng(618)
 for(let i=0;i<3;i++){
   windows.push(mica(i))
 }
 for(const s of [-1,1]){
   for(let j=0;j<8;j++){
    if((j===3||j===4)&&s===-1)continue
    const z=(j-3.5)*.0547
    box(g,M.dark,.007,.061,.049,.096*s,.157,z,0)
    box(g,windows[Math.floor(r()*3)],.009,.05,.04,.096*s,.156,z,0)
    box(g,M.old,.004,.054,.003,.101*s,.156,z,0)
   }
   if(s===-1){
    // Broadside entrance between the centre pillars. The dark reveal
    // separates the two sliding leaves from the warm cabin behind them.
    box(g,M.dark,.007,.109,.101,-.096,.153,0,.003)
    box(g,M.light,.005,.096,.084,-.098,.147,0,.001)
    box(g,M.wood,.008,.045,.08,-.099,.126,0,0)
    box(g,M.old,.009,.014,.085,-.099,.105,0,0)
    for(let k of [-1,1]){
     const d=group(g.parent,-.104,.151,0)
     box(d,M.enamel,.008,.104,.043,0,0,0,.002)
     box(d,M.brass,.009,.066,.037,0,.012,0,.002)
     box(d,windows[0],.011,.058,.031,0,.013,0,.002)
     rod(d,M.old,[-.006,-.012,-k*.016],[-.006,-.035,-k*.016],.002,5)
     doors.push({d,k})
    }
   }
   for(let i=-4;i<=4;i++){
    const z=.056*i
    if(i!==0)cylinder(g,M.iron,.0028,.114,s*.109,.15,z,5)
    if(i!==0)cylinder(g,M.cream,.002,.04,s*.103,.246,z,5)
   }
   rod(g,M.old,[s*.103,.264,-.224],[s*.103,.264,.224],.0022,5)
   for(const sign of [-1,1]){
    const life=group(g,.106*s,.242,.172*sign);life.rotation.y=s*Math.PI/2
    mesh(life,new T.TorusGeometry(.021,.005,6,16),M.red)
    for(let j=0;j<4;j++){
     const a=TAU*j/4
     box(life,M.cream,.011,.008,.011,Math.cos(a)*.021,Math.sin(a)*.021,0,0).rotation.z=a
    }
    box(g,M.dark,.063,.071,.008,s*.051,.155,sign*.242,0)
    box(g,windows[sign<0?1:0],.049,.049,.009,s*.051,.159,sign*.243,0)
    box(g,M.dark,.0026,.049,.002,s*.051,.159,sign*.249,0)
    box(g,M.old,.051,.003,.002,s*.051,.173,sign*.249,0)
    box(g,M.pale,.054,.0023,.003,s*.051,.133,sign*.249,0)
    box(g,M.black,.008,.083,.01,s*.019,.149,sign*.243,0)
    box(g,M.wood,.026,.079,.012,0,.147,sign*.243,0)
    box(g,M.enamel,.019,.033,.004,0,.163,sign*.249,0)
    ball(g,M.old,.002,.009,.139,sign*.251,7)
   }
   // Spare timber benches, two ventilators and a pair of cowl vents.
   box(g,M.old,.037,.021,.094,s*.067,.238,.086,.003)
   cylinder(g,M.cream,.012,.039,s*.067,.237,-.016,10)
   ball(g,M.iron,.013,s*.067,.255,-.016,8)
 }
 for(const side of [-1,1]){
  // Small bridge with front corner glazing and a brass cap above each end.
  const b=group(g,0,.222,.169*side)
  if(side>0)b.rotation.y=Math.PI
  box(b,M.cream,.139,.07,.097,0,.036,0,.008)
  box(b,M.enamel,.176,.013,.126,0,.077,0,.004)
  box(b,M.old,.172,.004,.124,0,.085,0,0)
  box(b,M.wood,.115,.008,.074,0,.091,.002,.002)
  box(b,M.wood,.137,.041,.004,0,.045,-.048,0)
  box(b,M.enamel,.137,.008,.005,0,.019,-.0476,0)
  box(b,M.pale,.135,.0026,.004,0,.025,-.051,0)
  box(b,M.black,.164,.005,.012,0,.069,-.052,0)
  for(let k=0;k<4;k++){
   const x=.032*(k-1.5)
   box(b,windows[[0,2,0,1][k]],.029,.034,.004,x,.045,-.051,0).rotation.x=-.052
   box(b,M.old,.029,.0016,.0017,x,.055,-.053,0)
   rod(b,M.iron,[x-.01,.057,-.0553],[x+.004,.031,-.0554],.00072,5)
  }
  for(const sign of [-1,1]){
    box(b,windows[2],.006,.036,.065,.071*sign,.045,0,0)
    box(b,M.old,.023,.038,.015,sign*.082,.039,-.01,0)
    cylinder(b,M.dark,.007,.005,.087*sign,.055,-.017,8)
    cylinder(b,sign>0?M.mint:M.red,.0062,.009,.087*sign,.062,-.017,10)
    cylinder(b,M.black,.007,.003,.087*sign,.068,-.017,8)
    for(let k=0;k<2;k++)box(b,M.dark,.003,.038,.002,.075*sign,.044,k?.015:-.012,0)
  }
  ball(b,M.light,.009,0,.104,-.036,8)
 }
 const funnel=group(g,0,.223,.009);funnel.rotation.x=.092
 cylinder(funnel,M.dark,.044,.024,0,.012,0,18,.057)
 cylinder(funnel,M.red,.035,.164,0,.102,0,22,.039)
 cylinder(funnel,M.cream,.036,.016,0,.142,0,22,.036)
 cylinder(funnel,M.black,.037,.041,0,.183,0,22)
 loop(funnel,M.iron,.036,.004,.202,0,0,24)
 cylinder(funnel,M.void,.03,.006,0,.203,0,18)
 for(const side of [-1,1]){
  rod(g,M.old,[0,.136,side*.321],[0,.409,side*.306],.005,7)
  rod(g,M.dark,[-.038,.339,side*.311],[.039,.339,side*.311],.003,6)
  cylinder(g,M.black,.0115,.004,0,.399,side*.306,15)
  cylinder(g,M.light,.0084,.018,0,.409,side*.306,16)
  cylinder(g,M.iron,.011,.004,0,.42,side*.306,12)
  cylinder(g,M.brass,.004,.006,0,.424,side*.306,10,.009)
  for(const s of [-1,1])rod(g,M.old,[.009*s,.399,side*.306],[.009*s,.421,side*.306],.00121,5)
  for(const k of [.18,.278,.316,.364])cylinder(g,M.dark,.006,.005,0,k,(.321-(k-.136)*.055)*side,9)
  for(const s of [-1,1])rod(g,M.iron,[.008*s,.306,.313*side],[.032*s,.339,.311*side],.00152,5)
  for(let s of [-1,1])rod(g,M.steel,[s*.083,.133,side*.313],[0,.376,side*.308],.0016,4)
  wire(g,M.dark,[[0,.377,side*.31],[.007,.35,side*.197],[0,.367,.013+side*.037]],.0015,9,4)
  ball(g,M.old,.005,0,.367,.013+side*.037,7)
 }
}
// A narrow pennant with a fixed hoist and inertia at the free end.
function pennant(g,M){
 const vertices=14,count=(vertices+1)*2,p=new Float32Array(count*3),uv=new Float32Array(count*2),tri=[]
 for(let i=0;i<=vertices;i++){
  const a=i*2
  uv.set([i/vertices,0,i/vertices,1],a*2)
  if(i)tri.push(a-2,a-1,a,a,a-1,a+1)
 }
 const geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',pos);geometry.setAttribute('uv',new T.BufferAttribute(uv,2));geometry.setIndex(tri)
 const mat=material(0xc32d18,.78,.08,{side:T.DoubleSide})
 const o=dynamic(mesh(g,geometry,mat,0,.397,.306))
 o.frustumCulled=false
 let stamp=0
 function tick(t,velocity,yaw,incoming){
   const age=incoming?t-incoming.born:4
   const progress=ease((age-.12)/2.14)
   const shelter=.753-yaw+Math.sin(t*.69)*.215
   if(incoming)stamp=incoming.phase-incoming.born
   const breeze=incoming?incoming.relative+angle(shelter-incoming.relative)*progress:shelter
   const x=Math.sin(breeze),z=Math.cos(breeze)
   const time=t+stamp
   // Trace the two edges at constant arc length. The outer cloth shares
   // phase and apparent wind with the full-scale rig for the optical cut.
   for(let j=0;j<2;j++){
     let lateral=0,length=0,y=-.036*j
     for(let i=0;i<=vertices;i++){
       const u=i/vertices,phase=time*8.314-7.8*u+j*.3
       const bend=Math.sin(phase+Math.sin(phase*.38)*.73)*.468+Math.sin(12.8*time-19*u+j*.63)*.361
       pos.setXYZ(i*2+j,length*x+lateral*z,y+.022*u*j,length*z-lateral*x)
       const ds=.112/vertices
       length+=ds*Math.cos(bend);lateral+=ds*Math.sin(bend)
       y+=ds*(.127*Math.cos(phase*.83)-.108+Math.sin(phase*1.68+time*3.14)*.173)
     }
   }
   geometry.computeVertexNormals();pos.needsUpdate=true
 }
 return {tick}
}
export function ferry(parent,M){
 const g=group(parent),h=group(g),windows=[],doors=[]
 hull(h,M)
 cabin(h,M,windows,doors)
 weld(h)
 const cloth=pennant(g,M)
 const sprite=glow(g,0,.377,-.306,.142,0xffd690,.41)
 const aft=glow(g,0,.377,.306,.142,0xffcd73,.41)
 const semaphore=glow(g,0,.406,-.306,.811,0xffdf8b,.789)
 semaphore.visible=false
 function tick(t,dt,speed,flash,moor,dir,incoming){
   const k=.06*Math.sin(t*3)+.014*Math.sin(t*4.81)
   const p=dir>0?sprite:aft,b=dir>0?aft:sprite
   p.position.y=b.position.y=.407
   semaphore.visible=flash
   p.material.opacity=flash?.96:.47+k
   b.material.opacity=flash?.63:.25+k
   for(let i=0;i<windows.length;i++){
    const light=ease(moor*2.17-i*.51)
    windows[i].emissiveIntensity=(1.21+.47*Math.cos(i*1.791)+.044*Math.sin(t*12.134+i))*(1-light*.92)
    windows[i].color.set(0xe8c695).multiplyScalar(1-light*.86)
   }
   for(const {d,k} of doors)d.position.z=k*(.021+.041*ease((moor-.824)/.176))
   cloth.tick(t,speed,g.rotation.y,incoming)
 }
 return {g,windows,sprite,tick}
}
