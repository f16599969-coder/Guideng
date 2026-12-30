import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,mesh,box,bezel,cylinder,ball,rod,wire,glow,basic,v,dynamic,lathe,band,canvasMap,decal} from './workshop.js'
import {pierAzimuth,pierFace} from './sailing.js'
import {TAU,clamp,prng,ease,lerp} from './mechanism.js'
import {weld} from './batch.js'
import {letter} from './letter.js'
import {rigLines,eyeTime,laidLine} from './hawser.js'
export const lashSeconds=2.81

const top=.106,origin=-1.593,well=-1.914
const gateY=.127,gateZ=-1.623,gangwayLength=.101
const hitAt=.696,awardAt=1.579

// Cut the iron hoops from a five-sided bevel. At this scale the back of
// most rings is embedded in a turned shoulder, so a smaller section is
// sufficient even in the coin close-up.
function hoop(parent,mat,r,w,y=0,x=0,z=0,n=20){
 const h=mesh(parent,new T.TorusGeometry(r,w,5,n),mat,x,y,z)
 h.rotation.x=-Math.PI/2
 return h
}
function lay(g,points,r=.0042,seg=12,sides=6){
 const curve=new T.CatmullRomCurve3(points.map(a=>v(...a)))
 const shape=new T.TubeGeometry(curve,seg,r,sides,false)
 const uv=shape.attributes.uv,length=curve.getLength()/(r*6.51)
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*length)
 return mesh(g,shape,laidLine())
}
function coil(g,M,x,z){
 const turns=[]
 for(let i=0;i<=48;i++){
  const u=i/48,theta=TAU*3.17*u,r=.016+.027*u
  const q=r+.0018*Math.sin(3*theta+1.55)
  turns.push([x+q*Math.cos(theta),.1109+.00093*Math.sin(theta*1.35),z+.801*q*Math.sin(theta)])
 }
 turns.push([x-.036,.111,z-.029],[x-.066,.111,z-.044],[x-.101,.111,z-.031])
 lay(g,turns,.0041,54,5)
 wire(g,M.red,[[x+.006,.112,z],[x+.017,.116,z+.002],[x+.041,.117,z+.006],[x+.043,.11,z+.007]],.0031,6,4)
}

// Share a single shader and cloth atlas between the visible coil and
// the thrown ropes. It is compiled and bound before the first player
// action, including in the reflected camera and on a cold mobile setup.
function primeCloth(root,winding=false){
 const mat=laidLine()
 root.traverse(o=>{
   if(o.material!==mat)return
   const n=o.geometry.attributes.position.count
   const tint=new Float32Array(n*3).fill(1)
   if(winding){
     const p=o.geometry.attributes.position
     for(let i=0;i<n;i++){
       if(p.getX(i)>.055&&p.getZ(i)>.003&&p.getY(i)<-.016){
         tint[i*3+1]=.257;tint[i*3+2]=.136
       }
     }
   }
   o.geometry.setAttribute('color',new T.BufferAttribute(tint,3))
 })
}

function prismMap(){
 // A porcelain oil cup under a ribbed glass lens. The shutter changes
 // emission only; when extinguished the lens still catches the room.
 return canvasMap(192,96,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  for(const [p,v] of [[0,'#8a5022'],[.11,'#f6bf76'],[.23,'#f3d695'],[.48,'#ffffed'],[.75,'#ffdb99'],[.9,'#e7a253'],[1,'#63361c']])grad.addColorStop(p,v)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  for(let i=0;i<6;i++){
   const x=w*i/6
   c.fillStyle='rgba(122,56,15,.35)';c.fillRect(x,0,1.5,h)
   c.fillStyle='rgba(255,255,255,.63)';c.fillRect(x+4,0,2.1,h)
   c.fillStyle='rgba(255,255,255,.42)';c.fillRect(x+7,0,1,h)
  }
  for(let i=0;i<9;i++){
   const y=5+10.7*i
   c.fillStyle='rgba(95,49,15,.39)';c.fillRect(0,y,w,1.57)
   c.fillStyle='rgba(255,251,218,.59)';c.fillRect(0,y-1.7,w,1.3)
  }
 })
}

function teak(dock,M,r){
 // Cut all boards with their long grain running along the jetty head.
 // Adjacent cuts use different pieces of the same material.
 const board=M.wood.clone()
 board.color.setRGB(1.32,1.01,.825);board.roughness=.647
 const knots=[]
 for(let i=0;i<10;i++){
   const z=-pierFace-.033-i*.062,w=(i<3?.698:.326)+.009*r()
   const y=.0895+.0016*r(),x=.005*(r()-.5)
   const p=box(dock,board,w,.03,.058,x,y,z,.0024)
   p.rotation.y=(r()-.5)*.022
   const uv=p.geometry.attributes.uv,u=r(),q=r()
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j)*.177+u,uv.getX(j)*w*1.62+q)
   for(const s of [-1,1]){
     const edge=s*(w/2-.019)+x
     const f=z-p.rotation.y*edge+.005*(r()-.5)
     cylinder(dock,M.dark,.0059,.0012,edge,y+.01555,f,8)
     cylinder(dock,M.steel,.0038,.002,edge,y+.0163,f,6)
     if(r()>.37)knots.push({x:edge,y:y+.0178,z:f})
   }
 }
 for(const a of knots)box(dock,M.black,.006,.001,.0013,a.x,a.y,a.z,0).rotation.y=r()*3
 for(const s of [-1,1]){
   box(dock,M.dark,.037,.065,.637,.119*s,.047,-1.871,0)
   box(dock,M.dark,.676,.05,.052,0,.048,-1.65+.058*s,0)
   box(dock,M.old,.014,.016,.391,.161*s,.076,-1.935,0)
   box(dock,M.iron,.084,.019,.095,s*.29,.109,origin-.016,.002)
   for(const sign of [-1,1])for(const dir of [-1,1]){
      cylinder(dock,M.old,.0046,.004,.29*s+sign*.033,.119,origin-.016+dir*.037,6)
   }
   // Rubber buffers keep the sheer off the timbers.
   const buffer=group(dock,s*.186,.052,-1.553)
   buffer.rotation.x=.046
   mesh(buffer,new T.TorusGeometry(.026,.009,6,17),M.black)
   lay(buffer,[[0,.023,0],[0,.045,-.011],[.004,.054,-.017]],.0034,5,5)
   for(let i=0;i<3;i++){
      const x=(i?.155:.29)*s,z=origin-i*.266
      const pile=group(dock,x,0,z)
      cylinder(pile,M.lacquer,.026,.243,0,.009,0,14,.028)
      cylinder(pile,M.iron,.028,.034,0,.013,0,14)
      if(!i)continue
      bezel(pile,M.iron,.03,.066,.15,0,0,.005,16)
      bezel(pile,M.old,.034,.014,.181,0,0,.002,16)
      const hemp=[]
      for(let j=0;j<=29;j++){
        const a=j/29*TAU*2.12
        hemp.push([Math.cos(a)*.033,.128+.019*j/29,Math.sin(a)*.033])
      }
      lay(pile,hemp,.0046,30,5)
      if(i===2){
       cylinder(pile,M.iron,.014,.003,0,.189,0,12)
       cylinder(pile,M.pale,.007,.004,0,.191,0,6)
      }
   }
   const points=[]
   for(let i=0;i<=9;i++){
     const u=i/9
     points.push([s*(.159+.003*Math.sin(3.14*u)),.159-.0279*4*u*(1-u),-2.106+u*.222])
   }
   lay(dock,points,.005,13,7)
   for(const z of [-2.097,-1.886])rod(dock,M.old,[.156*s,.147,z],[.156*s,.171,z],.006,6)
   // The small metal foot of each strut has a pair of shoulders.
   for(const dz of [-.018,.018])rod(dock,M.iron,[s*.156,.013,-1.852+dz],[s*.255,.066,-1.656+dz],.008,6)
 }
 // The lettered enamel faces the steamer on one side and the player
 // on the other. The rear face must not be an unmarked black rectangle.
 coil(dock,M,.247,-1.697)
 const sign=group(dock,0,.153,-2.116)
 sign.rotation.x=.327
 box(sign,M.dark,.237,.087,.014,0,0,0,.006)
 box(sign,M.pale,.233,.083,.016,0,0,0,.004)
 const plaque=letter('十 七 棧 橋','#123634','#ffedb9',444,129,.732)
 for(const s of [-1,1]){
   const lettering=mesh(sign,new T.PlaneGeometry(.22,.07),plaque,0,0,s*.0085)
   lettering.rotation.y=s<0?Math.PI:0
   for(const a of [-1,1])ball(sign,M.old,.0046,.112*a,0,s*.008,6)
 }
}

function lightStand(base,M,side,halo,flame){
 const x=.155*side,z=-1.859
 const lamp=group(base,x,.166,z)
 lathe(lamp,M.iron,[[.021,.004],[.021,.031],[.012,.039],[.011,.086],[.008,.103],[.008,.174]],0,12)
 for(const y of [.028,.09,.17])bezel(lamp,M.old,y>.087?.012:.022,.009,y,0,0,.001,12)
 const trim=side*-.039
 wire(lamp,M.iron,[[0,.17,0],[0,.209,0],[trim*.251,.227,0],[trim*.796,.239,0],[trim,.258,0],[trim,.307,0]],.0086,12,8)
 wire(lamp,M.old,[[0,.134,0],[trim*.31,.19,0],[trim*.89,.219,0],[trim,.27,0]],.0032,10,5)
 const head=group(lamp,trim,.302,0)
 lathe(head,M.enamel,[[.011,-.019],[.032,0],[.037,.004],[.037,.011],[.027,.011]],0,12)
 bezel(head,M.old,.017,.017,-.022,0,0,.003,12)
 bezel(head,M.old,.04,.006,.01,0,0,.001,16)
 for(let i=0;i<6;i++){
   const a=TAU*i/6
   cylinder(head,M.iron,.0026,.063,.031*Math.cos(a),.045,.031*Math.sin(a),5)
 }
 bezel(head,M.old,.042,.006,.079,0,0,.001,16)
 lathe(head,M.enamel,[[.001,.079],[.046,.08],[.044,.086],[.031,.089],[.02,.106],[.014,.111],[.012,.125],[.0001,.125]],0,16)
 hoop(head,M.old,.016,.0028,.112,0,0,14)
 ball(head,M.old,.0073,0,.127,0,9)
 const lens=M.dim.clone()
 lens.roughness=.37;lens.metalness=.39;lens.emissive.set(0xffc875);lens.emissiveMap=flame;lens.emissiveIntensity=0
 const glass=dynamic(cylinder(head,lens,.0288,.064,0,.045,0,12))
 const wick=glow(head,0,.045,0,.27,0xffb858,0)
 // Cut the pool of light to the actual painted plank ends. Nothing in
 // the transparent decal hangs over open water or fills the board gaps.
 const wash=basic(0xffa15a,{map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0})
 const shapes=[]
 for(let i=2;i<=9;i++){
   const sz=-pierFace-.033-i*.062
   const o=new T.PlaneGeometry(.154,.054)
   const uv=o.attributes.uv
   for(let j=0;j<uv.count;j++){
      const xx=uv.getX(j)*.154-.077+x*.493,zz=sz+.054*(.5-uv.getY(j))
      uv.setXY(j,.5+(xx-x)/.416,.5-(zz-z)/.511)
   }
   o.rotateX(-Math.PI/2);o.translate(x*.493,top+.00146,sz)
   shapes.push(o)
 }
 const pool=mesh(base,mergeGeometries(shapes),wash)
 for(const shape of shapes)shape.dispose()
 weld(lamp)
 return {lamp,glass,light:wick,lens,wash,pool}
}

function bollard(base,fixed,M,side){
 const x=.29*side
 const cast=group(fixed,x,0,origin)
 lathe(cast,M.iron,[[.032,.118],[.032,.126],[.0235,.135],[.023,.167],[.029,.176],[.027,.18],[.001,.18]],0,20)
 hoop(cast,M.old,.03,.0027,.124,0,0,20)
 const rotor=group(base,x,.182,origin)
 bezel(rotor,M.old,.034,.013,0,0,0,.002,18)
 cylinder(rotor,M.enamel,.027,.0029,0,.0063,0,20)
 hoop(rotor,M.pale,.029,.0017,.006,0,0,18)
 for(const q of [-1,1]){
   for(const k of [-1,1])box(rotor,M.pale,.005,.002,.016,q*.015,.0085,k*.0052,0).rotation.y=q*k*.84
 }
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2+.648
   cylinder(rotor,M.pale,.0024,.0023,.023*Math.cos(a),.0085,.023*Math.sin(a),6)
 }
 cylinder(rotor,M.pale,.0073,.004,0,.01,0,7)
 box(rotor,M.iron,.012,.002,.002,0,.012,0,0).rotation.y=-.6
 weld(rotor)
 return rotor
}

function awardFace(){
 // The keepsake is a miniature vitreous enamel dial. Its illustration is
 // painted here once at launch and mounted on a double-sided brass disc.
 const face=canvasMap(320,320,c=>{
   const gold='#edc279',ivory='#fff3d1',ink='#082e37'
   c.fillStyle=ink;c.fillRect(0,0,320,320)
   function ring(x,y,r,fill,line=null,w=1){
     c.beginPath();c.arc(x,y,r,0,TAU)
     if(fill){c.fillStyle=fill;c.fill()}
     if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke()}
   }
   function shape(d,fill,stroke,w=1){
     const p=new Path2D(d)
     if(fill){c.fillStyle=fill;c.fill(p)}
     if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
   }
   c.lineCap='round';c.lineJoin='round'
   ring(160,160,152,'#10515a',gold,8)
   ring(160,160,138,ink,gold,3)
   ring(121,107,61,'#b53920',gold,5)
   // Four staggered flight feathers, a long folded neck and a single
   // trailing pair of legs. Keep the silhouette legible at 40 pixels.
   shape('M136 170 Q162 122 220 57 Q220 97 194 141 L175 161 Z','#cbc8ac',gold,4)
   shape('M115 157 L51 197 M110 166 L68 209',null,gold,6)
   shape('M92 162 Q116 145 143 150 Q127 130 110 115 Q76 91 61 55 Q103 57 150 95 Q168 106 176 139 Q181 153 203 122 Q219 102 238 119 L249 128 Q238 139 222 136 Q209 141 199 161 Q183 195 146 183 Q115 178 92 162Z',ivory,gold,4)
   shape('M76 80 Q109 104 125 120 M104 84 Q137 113 141 132 M129 94 Q151 112 155 127',null,'#b99354',3)
   ring(233,124,4,ink)
   shape('M244 123 L281 139 L243 134 Z',gold)
   shape('M256 134 L256 167 M237 170 L256 164 L275 170 M236 204 L276 204',null,gold,5)
   shape('M242 173 H270 L267 201 H245 Z','#ffab42',gold,4)
   ring(256,187,7,ivory)
   shape('M61 224 Q84 208 110 223 T159 224 T205 224 T246 224 M82 246 Q105 231 129 245 T180 246 T226 245',null,'#63abb1',6)
   ring(159,276,6,gold)
   for(let k=0;k<3;k++){
    const x=85+k*27,y=202-k*3
    ring(x,y,2,ivory)
   }
 })
 return decal(face,{metalness:.193,roughness:.37,emissive:0x020504})
}

function machinery(base,fixed,M){
 const socket=group(fixed,0,top,well)
 bezel(socket,M.iron,.103,.019,.009,0,0,.004,30)
 bezel(socket,M.old,.099,.008,.021,0,0,.001,28)
 bezel(socket,M.enamel,.09,.023,.033,0,0,.005,20)
 for(let i=0;i<8;i++)cylinder(socket,M.old,.005,.007,Math.cos(i/8*TAU)*.092,.026,Math.sin(i/8*TAU)*.092,6)
 // Brass leading edges set off the darker forged-iron foot.
 hoop(socket,M.pale,.087,.0018,.039,0,0,26)
 const wheel=group(base,0,.181,well)
 const drum=[]
 for(let i=0;i<=54;i++)drum.push([.067*Math.cos(i*TAU/18),-.03+i*.0005,.067*Math.sin(i*TAU/18)])
 lay(wheel,drum,.0048,54,5)
 band(wheel,M.old,.081,.014,.021,0,24)
 band(wheel,M.dark,.076,.007,.014,.009,24)
 band(wheel,M.pale,.073,.007,.012,.013,24)
 hoop(wheel,M.pale,.079,.0017,.007,0,0,24)
 for(let i=0;i<18;i++){
   const a=TAU*i/18
   box(wheel,i%3?M.old:M.pale,.013,.013,.014,.082*Math.cos(a),.001,-.082*Math.sin(a),0).rotation.y=a+.28
   if(i%3===0)cylinder(wheel,M.red,.0036,.003,.0665*Math.cos(a),.018,-.0665*Math.sin(a),7)
 }
 // A fixed verge rocks over the teeth during engagement, then drops into
 // the next gullet. The rate matches windlass()'s .057 take-up per click.
 const pin=group(fixed,.104,.18,well+.049)
 cylinder(pin,M.dark,.012,.081,0,-.036,0,14)
 cylinder(pin,M.old,.015,.013,0,.01,0,12)
 cylinder(pin,M.steel,.006,.004,0,.019,0,6)
 const pawl=group(base,.104,.181,well+.049)
 box(pawl,M.copper,.013,.011,.061,0,0,-.027,.003)
 box(pawl,M.iron,.015,.014,.013,-.006,0,-.055,0)
 box(pawl,M.pale,.005,.003,.036,0,.006,-.024,0)
 weld(pawl);weld(wheel);primeCloth(wheel,true)

 // Sliding trunnions let the medal rise through the inner opening
 // before it turns. There is no hidden scale or transparency switch.
 const carrier=group(base,0,.196,well)
 for(const s of [-1,1]){
   cylinder(carrier,M.brass,.004,.10,.056*s,-.049,0,9)
   rod(carrier,M.old,[s*.048,0,0],[s*.062,0,0],.005,8)
   ball(carrier,M.pale,.005,.057*s,0,0,8)
 }
 weld(carrier)
 const medal=group(carrier)
 bezel(medal,M.old,.0505,.012,0,0,0,.002,32)
 hoop(medal,M.pale,.047,.0028,.006,0,0,32)
 const picture=mesh(medal,new T.CircleGeometry(.046,38),awardFace(),0,.0066,0)
 picture.rotation.x=-Math.PI/2;picture.rotateZ(Math.PI)
 bezel(medal,M.enamel,.046,.004,-.0067,0,0,.001,26)
 hoop(medal,M.pale,.042,.0016,-.009,0,0,24)
 for(let i=0;i<4;i++){
   const a=i*Math.PI/4
   box(medal,M.old,i%2?.053:.079,.004,.006,0,-.0097,0,0).rotation.y=a
 }
 bezel(medal,M.brass,.016,.011,-.011,0,0,.003,14)
 cylinder(medal,M.iron,.009,.004,0,-.018,0,10)
 box(medal,M.old,.015,.003,.002,0,-.021,0,0).rotation.y=.72
 weld(medal)
 // The reverse face reads the independent lines through a balancing bar.
 // The reading disappears when the same disc turns over to show the bird.
 const needle=group(medal)
 box(needle,M.pale,.009,.002,.036,0,-.0147,-.021,0)
 box(needle,M.red,.0051,.0019,.035,0,-.0161,-.021,0)
 box(needle,M.pale,.007,.002,.007,0,-.0154,-.037,0).rotation.y=.7854
 cylinder(needle,M.red,.004,.003,0,-.0164,.012,9)
 weld(needle)
 return {wheel,pawl,carrier,medal,needle}
}

function gangway(base,fixed,M){
 const gate=group(base,0,gateY,gateZ)
 gate.rotation.order='YXZ'
 const plank=.01547
 for(let i=0;i<6;i++){
   const slat=box(gate,M.wood,.069,.006,plank-.001,0,.0035,.007+i*plank,0)
   const uv=slat.geometry.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j)*.067+i*.147,uv.getX(j)*.44+.052*i)
 }
 for(const s of [-1,1]){
   box(gate,M.old,.0057,.011,.094,s*.034,.005,.047,.0015)
   box(gate,M.black,.003,.003,.061,s*.033,.011,.043,0)
   rod(fixed,M.iron,[s*.036,gateY,gateZ],[s*.052,gateY,gateZ],.0077,8)
   box(fixed,M.old,.011,.02,.034,s*.043,.112,gateZ,.001)
   for(const j of [-1,1])cylinder(fixed,M.steel,.0033,.003,s*.043,.122,gateZ+.012*j,6)
   wire(gate,M.old,[[s*.034,.003,.012],[s*.034,.017,.036],[s*.034,.016,.083]],.0018,6,4)
 }
 rod(gate,M.pale,[-.038,0,.002],[.038,0,.002],.004,9)
 for(const z of [.019,.052,.085])box(gate,M.old,.068,.003,.003,0,.0075,z,0)
 weld(gate)
 // A little trolley under the toe takes the changing distance. The
 // timber deck and its brass cheeks never have to stretch with the sea.
 const toe=group(gate,0,0,gangwayLength)
 box(toe,M.old,.071,.003,.018,0,.006,-.007,0)
 rod(toe,M.steel,[-.033,.003,0],[.033,.003,0],.003,8)
 for(const x of [-.034,.034])box(toe,M.old,.004,.007,.021,x,.004,-.008,0)
 weld(toe)
 return {gate,toe}
}

function washMap(){
 return canvasMap(120,120,c=>{
  const falloff=c.createRadialGradient(60,60,1,60,60,60)
  falloff.addColorStop(0,'rgba(255,255,255,.76)')
  falloff.addColorStop(.39,'rgba(255,255,255,.38)')
  falloff.addColorStop(.89,'rgba(255,255,255,.084)')
  falloff.addColorStop(1,'rgba(255,255,255,0)')
  c.fillStyle=falloff;c.fillRect(0,0,120,120)
 })
}

export function jetty(g,M,ship){
 const base=group(g);base.rotation.y=-pierAzimuth
 const fixed=group(base),r=prng(3694)
 teak(fixed,M,r)
 const halo=washMap(),flame=prismMap(),lamps=[],posts=[]
 for(const side of [-1,1]){
   lamps.push(lightStand(base,M,side,halo,flame))
   posts.push(bollard(base,fixed,M,side))
 }
 const {wheel,pawl,carrier,medal,needle}=machinery(base,fixed,M)
 const {gate,toe}=gangway(base,fixed,M)
 const lines=rigLines(base,M,ship)
 weld(fixed);primeCloth(fixed)
 const joints=[0,0]
 const landing=v(),inverse=new T.Matrix4()
 let stamp=-1,prior=-1,kick=0,drive=0,elapsed=0,impacts=0,readout=0
 function tick(dock,roll,t,lift=1,a=0,b=0,taut=0,slips=0){
   const dt=clamp(t-stamp,0,.103)
   const resumed=stamp<0||t<stamp||t-stamp>.479||a<joints[0]||b<joints[1]||
    (a===1&&!joints[0])||(b===1&&!joints[1])
   stamp=t;impacts=0
   lines.tick(t,roll,a,b,taut)
   // The eye hitting its shore post is what opens that lamp's shutter.
   for(let i=0;i<2;i++){
     const k=i?b:a,sign=i?1:-1
     const {lamp,lens,light,wash,pool}=lamps[i]
     if(!resumed&&joints[i]<eyeTime&&k>=eyeTime)impacts|=1<<i
     joints[i]=k
     const lit=ease((k-eyeTime+.033)/.19)
     lamp.position.y=.166-.239*(1-ease(lift*.98+.087*i))
     const pulse=lit*(.984+.015*Math.sin(t*8.71+i)+.075*Math.sin(Math.PI*lit))
     lens.emissiveIntensity=2.773*pulse
     light.material.opacity=.583*pulse
     pool.visible=lit>0
     wash.opacity=.18*pulse
     posts[i].rotation.y=sign*(1.019*taut+.23*(1-lit)+.131*Math.sin(7*lit)*(1-lit))
   }
   if(resumed||slips<prior){drive=taut;kick=0}
   else if(slips>prior)kick=1
   prior=slips;kick=Math.max(0,kick-dt*2.71)
   drive+= (taut-drive)*(1-Math.exp(-dt*31.42))
   const level=(lines.pull[0]+lines.pull[1])*.5
   readout=resumed?level:lerp(readout,level,-Math.expm1(-dt*14))
   needle.rotation.y=(readout-.5)*4.673
   const ratchet=drive/.057,phase=ratchet%1
   wheel.rotation.y=ratchet*TAU/18-.096*Math.sin((1-kick)*9.44)*kick*kick
   pawl.rotation.y=.324-.183*ease(phase/.79)*(1-ease((phase-.79)/.21))-.261*kick
   const before=elapsed
   if(taut<1||dock<.92||a<1||b<1)elapsed=0
   else if(resumed)elapsed=3
   else elapsed=Math.min(3,elapsed+dt)
   if(!resumed&&before<hitAt&&elapsed>=hitAt)impacts|=4
   if(!resumed&&before<awardAt&&elapsed>=awardAt)impacts|=8

   // Keep the gangway's roller resting against the entrance sill as
   // the moored vessel moves. The opposite end is pinned to the pier.
   const liftGate=ease(elapsed/hitAt)
   let pitch=0,yaw=0,reach=gangwayLength
   if(elapsed>0){
     inverse.copy(base.matrixWorld).invert().multiply(ship.matrixWorld)
     landing.set(-.115,.11,0).applyMatrix4(inverse)
     const dz=landing.z-gateZ
     const drop=gateY-landing.y
     yaw=Math.atan2(landing.x,dz)
     const projected=Math.hypot(dz,landing.x)
     pitch=Math.atan2(drop,projected)
     reach=clamp(Math.hypot(projected,drop),.095,.109)
   }
   const ring=Math.max(0,elapsed-hitAt)
   const bump=.058*Math.exp(-ring*14.41)*Math.abs(Math.sin(32.3*ring))
   gate.rotation.x=lerp(-1.347,pitch,liftGate)-bump
   gate.rotation.y=yaw*liftGate
   toe.position.z=lerp(gangwayLength,reach,liftGate)
   const rise=ease((elapsed-hitAt-.047)/.46)
   const turn=ease((elapsed-.959)/(awardAt-.959))
   const recoil=Math.max(0,elapsed-awardAt)
   carrier.position.y=.197+.081*rise-.004*bump
   medal.rotation.x=lerp(-Math.PI,-.91,turn)+.077*Math.exp(-recoil*7.73)*Math.sin(recoil*27.6)
 }
 return {base,gate,toe,lamps,tick,medal,wheel,pawl,needle,pull:lines.pull,get attached(){return joints[0]>=eyeTime&&joints[1]>=eyeTime},get impacts(){return impacts},get elapsed(){return elapsed},
   ...(typeof __STUDIO__!=='undefined'&&__STUDIO__?{lines}:{})}
}
