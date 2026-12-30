import {TAU,prng,clamp,lerp,ease,voyageT,gates,PILOT,QUAY,END} from './mechanism.js'
import {helmDemand,reach} from './channel.js'
import {stroke,label,rose,circle} from './engrave.js'
import {decal,canvasMap} from './workshop.js'

export const pilotStations=[[-5,-51],[22,-28],[2,1.27]]
const S=6.38,W=1640,H=1148,X=849,Z=645
const project=(x,z)=>[X+x*S,Z+z*S]
const dark='#423926',blue='#2f5356',pale='#d6bf86',red='#983b25',azure='#577a7b'
const type='"Harbour Song",SimSun,serif',script='"Harbour Script",KaiTi,serif'
function legend(c,words,x,y,n,color=dark,style=type,spacing=0){
 c.save();c.letterSpacing=spacing+'px'
 label(c,words,x,y,n,color,style)
 c.restore()
}
function outline(c,points,fill,border,width){
 c.beginPath()
 for(const [x,y] of points)c.lineTo(x,y)
 c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}
 if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
}
function offset(pts,d){
 return pts.map(([x,y],i)=>{
  const prev=pts[(i-1+pts.length)%pts.length],next=pts[(i+1)%pts.length]
  const dx=next[0]-prev[0],dy=next[1]-prev[1],l=Math.max(.45,Math.hypot(dx,dy))
  return [x+dy*d/l,y-dx*d/l]
 })
}
function coast(c,points,r,small=false){
 const sweep=(pts,n)=>{
  if(!n)return pts
  const arr=[]
  for(let i=0;i<pts.length;i++){
   const [x,y]=pts[i],[u,v]=pts[(i+1)%pts.length],d=.38+r()*.24,f=(r()-.5)*.417
   arr.push([x,y],[lerp(x,u,d)+(v-y)*f,lerp(y,v,d)-(u-x)*f])
  }
  return sweep(arr,n-1)
 }
 const clean=points.map(p=>project(...p))
 let q=sweep(clean,1)
 const coarse=q
 for(let i=0;i<3;i++){
  const n=[3.2,2.24,1.47][i]
  const pts=offset(q,n*S)
  stroke(c,pts,i===0?'#4e706851':'#44645c92',1.26,true)
 }
 q=sweep(q,small?1:2)
 outline(c,offset(q,S*1.15),'#6d938143','#587974c9',1.18)
 outline(c,offset(q,S*.57),'#6c9b8969','#4d7778d9',1.34)
 outline(c,q,small?'#998058':'#bfaa78',dark,2.43)
 c.save();c.clip()
 const xx=q.map(a=>a[0]),yy=q.map(a=>a[1])
 const minY=Math.min(...yy),maxY=Math.max(...yy)
 const minX=Math.min(...xx),maxX=Math.max(...xx)
 for(let i=minX;i<maxX+.37*(maxY-minY);i+=6+r()*4){
   stroke(c,[[i,minY],[i-.37*(maxY-minY),maxY]],'#513d273f',1.5)
 }
 if(!small)for(let i=0;i<coarse.length;i++){
   const [x,y]=coarse[i],[u,v]=coarse[(i+1)%coarse.length]
   const dx=u-x,dy=v-y,l=Math.hypot(dx,dy)
   for(let j=0;j<l;j+=4+r()*3){
    const h=4+r()*21,d=j/l,x1=x+dx*d,y1=y+dy*d
    stroke(c,[[x1,y1],[x1-dy/l*h,y1+dx/l*h]],'#4d3a2b91',1.18)
   }
 }
 c.restore()
}
function island(x,y,rx,ry,r){
 const n=9+Math.floor(r()*7),shape=r()*5
 const pts=[]
 for(let i=0;i<n;i++){
   const a=i*TAU/n,d=.77+r()*.44+.171*Math.sin(3*a+shape)
   pts.push([x+Math.cos(a)*d*rx,y+Math.sin(a)*ry*d])
 }
 return pts
}
function frame(c,r){
 const g=c.createLinearGradient(0,0,W,H)
 g.addColorStop(0,'#c9af76');g.addColorStop(.4,'#e2cf9d');g.addColorStop(.67,'#e8d6a6');g.addColorStop(1,'#caa876')
 c.fillStyle=g;c.fillRect(0,0,W,H)
 for(let i=0;i<339;i++){
   const x=r()*W,y=r()*H,size=9+Math.pow(r(),2)*89
   const tone=c.createRadialGradient(x,y,0,x,y,size)
   tone.addColorStop(0,r()<.53?'#6d461615':'#fff4d01b');tone.addColorStop(1,'#88622800')
   c.fillStyle=tone;c.fillRect(x-size,y-size,size*2,size*2)
 }
 for(const [n,w] of [[31,4],[39,1.25],[52,2.17],[58,.95]]){
  c.strokeStyle='#564c34';c.lineWidth=w;c.strokeRect(n,n,W-2*n,H-2*n)
 }
 for(let s of [0,1]){
   for(let i=0;i<80;i++){
     const x=40+(W-80)*i/80
     c.fillStyle=dark;c.fillRect(x,s?H-52:40,2,i%5===0?12:7)
     if(i%2===0)c.fillRect(x,s?H-43:40,(W-80)/80,3)
   }
   for(let i=0;i<54;i++){
     const y=40+(H-80)*i/54
     c.fillStyle=dark;c.fillRect(s?W-52:40,y,i%5===0?12:7,2)
     if(i%2===0)c.fillRect(s?W-43:40,y,3,(H-80)/54)
   }
 }
}
function imprint(c,base){
 c.drawImage(base,0,0)
 c.fillStyle='#edd8a6e8';c.fillRect(98,105,346,229)
 c.strokeStyle='#5b4833';c.lineWidth=2;c.strokeRect(106,113,330,213)
 legend(c,'雾 岬 港',270,175,54,'#48351e',type,6)
 legend(c,'港 内 外 水 道 图',270,239,26,dark,type,5)
 stroke(c,[[164,269],[378,269]],red,1.8)
 legend(c,'W U C H I A     ·     N°   1 7',271,295,17,red,'Georgia')
}
const signs=pilotStations.map(([x,z],i)=>{
 const [u,v]=project(x,z)
 return [u+(i===2?46:65),v-(i===2?76:13)]
})
function clearLettering(c){
 // Surveyed positions stay fixed. Stop thinner chart lines at the
 // bounding boxes of the words, leaving the paper grain underneath.
 c.beginPath()
 c.rect(0,0,W,H)
 c.rect(1299,148,152,39)
 for(const [x,y] of signs)c.rect(x-30,y-17.5,60,35)
 c.clip('evenodd')
}
function chartBase(c){
 const r=prng(367115)
 c.save()
 frame(c,r)
 c.beginPath();c.rect(58,58,W-116,H-116);c.clip()
 for(let k=-7;k<=7;k++){
   const x=X+k*S*20,y=Z+k*S*20
   stroke(c,[[x,55],[x,H-55]],'#5263505c',1.52)
   stroke(c,[[55,y],[W-55,y]],'#5263505c',1.52)
 }
 const legends=[[1358,164,172,43],[833,300,96,52],[1032,447,117,53],[914,577,94,41],[919,631,117,49],[1006,704,111,58],[1237,513,84,31],[1274,857,138,122],[1124,701,100,31],[617,484,98,38],[894,997,113,70],[986,933,46,60],[539,941,189,94],[863,969,100,39],[1249,369,92,88]]
 const labels=[]
 const route=[-1,0,1].flatMap(lane=>Array.from({length:84},(_,i)=>{const p=helmDemand(voyageT*i/83,1,lane,lane);return project(p.x,p.z)}))
 for(let i=0;i<1930;i++){
   const x=80+r()*(W-160),y=81+r()*(H-162)
   const u=(x-X)/S,v=(y-Z)/S
   if(u< -74&&v<-27||x>1302&&y>741)continue
   const depth=Math.min(Math.hypot(u+31.8,v+39.6)-11,Math.hypot(u+16,v-25)-8,Math.hypot(u-17,v-29)-8,Math.hypot(u-54,v+33)-8,Math.hypot(u+76,v+35)-29)
   if(depth<4)continue
   const h=1.7+Math.min(32,depth)*.658+r()*1.38
   if(legends.some(([a,b,w,h])=>Math.abs(a-x)<w&&Math.abs(b-y)<h)||route.some(([a,b])=>Math.hypot(a-x,b-y)<25))continue
   if(labels.some(([a,b])=>Math.abs(a-x)<43&&Math.abs(b-y)<22))continue
   if(i%4===0)labels.push([x,y])
   if(i%4===0)legend(c,(i%8?h.toFixed():h.toFixed(1)),x,y,13.25,'#425041a6','Georgia')
   else if(i%5===0)circle(c,x,y,1.1,'#4b4436ab')
 }
 coast(c,[[-148,-91],[-114,-94],[-99,-74],[-75,-64],[-74,-52],[-57,-47],[-53,-36],[-70,-32],[-64,-16],[-82,-6],[-73,9],[-88,19],[-97,47],[-135,69]],r)
 coast(c,[[94,-98],[146,-98],[141,86],[89,96],[72,68],[88,59],[76,37],[98,8],[104,-17],[89,-44],[104,-68]],r)
 coast(c,[[-92,103],[-67,52],[-41,32],[-25,46],[-33,61],[-9,84],[34,83],[31,65],[24,57],[43,36],[56,36],[71,61],[83,108]],r)
 const shoals=[[-31,-40,12.3,9.7],[-17,26,6.4,8.3],[19,28,5.4,8.9],[56,-33,9.9,4.3],[-57,35,5,2.4],[82,-82,6,2.7],[47,1,3,2.2]]
 for(const [x,z,dx,dz] of shoals){
   coast(c,island(x,z,dx,dz,r),r,dx<7)
   for(let i=0;i<9;i++){
     const a=TAU*r(),d=1.01+.57*r()
     coast(c,island(x+d*dx*Math.cos(a),z+d*dz*Math.sin(a),.39+r(),.53+r(),r),r,true)
   }
 }
 // Approach sector, breakwater, and the two soundings at the dock mouth.
 const [tx,ty]=project(-31.8,-39.6)
 c.save();clearLettering(c)
 c.save()
 c.setLineDash([12,7,2,8])
 for(const [u,v] of [[99,-79],[19,43]])stroke(c,[[tx,ty],project(u,v)],red,1.46)
 c.restore()
 c.beginPath();c.arc(tx,ty,301,-.283,1.017);c.strokeStyle='#ab4d3684';c.lineWidth=2;c.stroke()
 c.restore()
 circle(c,tx,ty,21,'#f3dc9b',red,3)
 rose(c,tx,ty,14,red,'#fae1af')
 for(let i=0;i<8;i++){
   const x=X+S*(12+1.72*i),y=Z+S*(54+i*.288)
   stroke(c,[[x,y],[x+3,y-51+r()*22]],dark,4.87)
 }
 stroke(c,[project(-8,61),project(-4,36),project(-7,30)],dark,6.7)
 stroke(c,[project(14,64),project(11,37)],dark,5.4)
 stroke(c,[project(4,46),project(24,46)],dark,6)

 // The redrawn headland and scale bar are aligned to the playable metre.
 const compassX=273,compassY=707
 for(let n=0;n<32;n++){
  const t=TAU*n/32
  stroke(c,[[compassX+Math.sin(t)*73,compassY+Math.cos(t)*73],[compassX+Math.sin(t)*222,compassY+Math.cos(t)*222]],n%4?'#48392136':'#523d272e',1.64)
 }
 circle(c,compassX,compassY,108,null,dark,2);circle(c,compassX,compassY,114,null,dark,1)
 rose(c,compassX,compassY,99,dark,pale)
 legend(c,'北',compassX,compassY-140,27,red)
 legend(c,'N',compassX,compassY-123,12,red,'Georgia')
 legend(c,'西  岬',242,434,24,dark,type,3)
 legend(c,'灯 塔',tx-64,ty+109,24,dark)
 legend(c,'白鹭港池',868,1052,23,dark,type,3)
 legend(c,'东 碛',1244,517,22,dark,type,4)
 legend(c,'雁行洲',1133,702,21,dark,type,4)
 const selected=['外礁','长堤','窄门']
 for(let i=0;i<3;i++){
  const [x,y]=project(...pilotStations[i])
  circle(c,x,y,7,'#efe1c1',dark,2.4)
  stroke(c,[[x,y-8],[x+14,y-33],[x+19,y-31],[x+6,y-5]],dark,3.4)
  circle(c,x+17,y-37,4,red,red,1)
  // The diver is plotted at its true position just east of the gate.
  // Keep the gate's name on the other side of the beacon stem.
  legend(c,selected[i],...signs[i],23,dark)
 }
 for(let i=0;i<=5;i++){
   const x=1198+i*S*10,y=1029
   if(i<5){
    c.fillStyle=i%2?'#e5d4a6':dark;c.fillRect(x,y,S*10,10);c.strokeStyle=dark;c.lineWidth=1.62;c.strokeRect(x,y,S*10,10)
   }
   legend(c,String(i*10),x,y-17,17,dark,'Georgia')
 }
 legend(c,'测 深 单 位　米',1355,1066,17,dark,type,3)
 for(let i=0;i<5100;i++){
  c.fillStyle=r()<.5?'#66511b24':'#fffcd43d'
  c.fillRect(58+(W-116)*r(),58+(H-116)*r(),1+r()*2,1+r())
 }
 for(let j=1;j<=3;j++){
   const x=W*j*.25
   const g=c.createLinearGradient(x-17,0,x+18,0)
   for(let [f,tone] of [[0,'#69513500'],[.46,'#563d1f20'],[.5,'#88613829'],[.53,'#fff1ca66'],[1,'#fffacf00']])g.addColorStop(f,tone)
   c.fillStyle=g;c.fillRect(x-17,58,35,H-116)
 }
 c.restore()
}
function track(c,s){
 legend(c,'驶 自 东 岛',1375,168,23,dark)
 const complete=s.part>=QUAY
 const end=complete?voyageT:s.pilot
 const route=[]
 const at=t=>{const a=helmDemand(t,1,s.lane||0,s.current||0);return project(a.x,a.z)}
 const r=prng(7196+s.seed)
 for(let t=0;t<end;t+=.125)route.push(at(t))
 route.push(at(end))
 c.save()
 c.lineCap='round';c.lineJoin='round'
 c.globalAlpha=.91
 stroke(c,route,'#762b1b',4.7)
 for(let k=0;k<3;k++){
  const rough=route.map(([x,y])=>[x+(r()-.5)*6,y+(r()-.5)*6])
  stroke(c,rough,'#922c1377',1.4)
 }
 for(let t=0;t<end;t+=5)circle(c,...at(t),5,'#dfb379',red,2.6)
 for(let i=0;i<(complete?3:Math.max(0,s.marks-1));i++){
   const p=project(...pilotStations[i])
   const time=s.log?.find(e=>e[0]==='light'&&e[1]===i)?.[2]??gates[i]-4
   const a=at(time)
   c.save();clearLettering(c)
   c.setLineDash([6,6]);stroke(c,[a,p],red,2.38)
   c.restore()
   circle(c,...a,8.6,'#edcf8b',red,3)
   circle(c,...p,17,null,red,3)
   legend(c,String(i+1),p[0]-3,p[1]-1,19,red,'Georgia')
 }
 for(const e of s.log||[])if(e[0]==='miss'){
   const [x,y]=project(...pilotStations[e[1]])
   stroke(c,[[x-36,y-31],[x-18,y-16]],red,4.67)
   stroke(c,[[x-18,y-33],[x-35,y-13]],red,4.67)
 }
 if(complete){
   circle(c,...at(end),12,pale,red,3.6)
   circle(c,...at(end),4.8,red)
   const duration=s.splits?.[5]-(Number.isFinite(s.underway)?s.underway:s.splits?.[4])
   if(s.lane<0&&s.flukes){
     // Mark the tail itself, not the centre of the ferry's course.
     const [wx,wz]=s.sighting?.length===2&&s.sighting.every(Number.isFinite)?s.sighting:[11.83,6.94]
     const [x,y]=project(wx,wz)
     c.save()
     c.translate(x,y)
     c.setLineDash([3.4,4.8]);stroke(c,[[6,6],[59,65],[164,65]],blue,2.6);c.setLineDash([])
     c.beginPath();c.ellipse(0,0,23.6,18.6,-.112,0,TAU);c.fillStyle='#e2cd9e';c.fill();c.strokeStyle=blue;c.lineWidth=2.5;c.stroke()
     c.beginPath();c.moveTo(0,-4.4)
     c.bezierCurveTo(6,-7,11,-4,17,-9)
     c.bezierCurveTo(16,5,3,1,2.41,9)
     c.lineTo(-2.41,9)
     c.bezierCurveTo(-3,1,-16,5,-17,-9)
     c.bezierCurveTo(-11,-4,-6,-7,0,-4.4)
     c.fillStyle=blue;c.fill()
     legend(c,'白斑鲸',106,44,23,blue,script,3)
     c.restore()
   }
   const summary=(s.lane<0?'鲸 背 湾':s.lane>0?'青 磷 滩':'中 水 道')+'　·　'+Math.round(reach(s.lane||0).length)+' 米'
   c.fillStyle='#efddadde';c.fillRect(1170,774,350,147)
   c.strokeStyle=blue;c.lineWidth=2.3;c.strokeRect(1176,780,338,135)
   legend(c,summary,1346,818,25,blue,type,2)
   const annotation=s.heldSeconds>=5.35?'候灯 '+Math.round(s.heldSeconds)+' 秒':s.lane<0&&s.flukes?'鲸影过湾':s.lane>0?'船尾泛蓝':'白鹭归港'
   legend(c,annotation+(duration>0?'　·　引航 '+duration.toFixed(1)+' 秒':''),1346,875,21,dark,script)
   c.translate(514,930);c.rotate(-.167)
   c.fillStyle='#f0d5a3d4';c.fillRect(-155,-66,310,132)
   c.strokeStyle=red;c.lineWidth=4.2;c.strokeRect(-155,-66,310,132);c.lineWidth=1.86;c.strokeRect(-148,-59,296,118)
   legend(c,'全 员 平 安',0,-18,40,red,type,6)
   legend(c,s.polar?'北光夜航　应灯 '+[1,2,4].filter(q=>q&s.echoes).length+' / 3':'十七栈桥　00 · 17',0,30,21,red,type,2)
 }
 c.restore()
}
// A zoomed section of the very same sheet as the physical chart.
export function overlayPlan(canvas,base,lane){
 const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight)
 const width=clamp(Math.round(ratio*910),873,1640)
 const left=clamp(Math.round(927-width/2),0,1640-width)
 if(canvas.width!==width)canvas.width=width
 const c=canvas.getContext('2d')
 c.save()
 c.drawImage(base,left,111,width,910,0,0,width,910)
 c.translate(-left,-111)
 c.lineCap='round';c.lineJoin='round'
 const map=new Map([[-1,[]],[0,[]],[1,[]]])
 for(const [route,points] of map){
   for(let i=0;i<=184;i++){
     const p=helmDemand(voyageT*i/184,1,route,0)
     points.push(project(p.x,p.z))
   }
   if(route!==lane){
    c.setLineDash([10,11])
    stroke(c,points,'#24454eba',3.3)
   }
 }
 c.setLineDash([])
 const course=map.get(lane)
 stroke(c,course,'#ffebb689',13.41)
 stroke(c,course,'#852c1a',6.3)
 for(let i=0;i<course.length;i+=24)circle(c,...course[i],6.3,'#f7cf80',red,3.1)
 const label=(t,text,dx,dy)=>{
   const [x,y]=course[t],w=229,h=67
   stroke(c,[[x,y],[x+dx,y+dy]],red,2.3)
   circle(c,x,y,9.6,'#fbdf98',red,4.1)
   c.fillStyle='#eed8a7';c.fillRect(x+dx-w/2,y+dy-h/2,w,h)
   c.strokeStyle=red;c.lineWidth=2.43;c.strokeRect(x+dx-w/2,y+dy-h/2,w,h)
   legend(c,text,x+dx,y+dy+1,32,red,type,3)
 }
 label(11,'从东岛来',-189,-39)
 label(78,lane<0?'鲸 背 湾':lane>0?'青 磷 滩':'中 水 道',lane<0?-128:183,83)
 label(184,'十七栈桥',228,-38)
 c.restore()
}
export function nautical(){
 const base=document.createElement('canvas')
 base.width=W;base.height=H
 chartBase(base.getContext('2d'))
 const tex=canvasMap(W,H,c=>imprint(c,base))
 const surface=decal(tex)
 const ctx=tex.image.getContext('2d')
 let stamp=''
 function redraw(s){
   const next=!s||s.part<PILOT?'':[s.seed,s.departed,s.part,s.lane,s.marks,s.log?.length||0,s.splits?.[5],s.flukes].join('.')
   if(stamp===next)return
   stamp=next
   imprint(ctx,base)
   if(next)track(ctx,s)
   tex.needsUpdate=true
 }
 return {surface,redraw,guide:base,get paper(){return tex.image}}
}
