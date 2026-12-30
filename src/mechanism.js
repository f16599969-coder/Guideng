// The physical movements live in display space, the saved detents in integer space.
// 0 is north, positive angles are clockwise when seen from above.
export const TAU = Math.PI*2
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const mod=(x,n)=>((x%n)+n)%n
export const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
export const lerp=(a,b,t)=>a+(b-a)*t
export const approach=(v,d,k,dt)=>lerp(v,d,-Math.expm1(-k*dt))
export const angle=d=>mod(d+Math.PI,TAU)-Math.PI
export function prng(seed=12){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
export const sigils=['新月','金乌','船锚','飞燕','白鲸','北星','远帆','双鱼']
export const PILOT=5,QUAY=6,END=7
export const chapters=['重启机芯','三重星盘','接续铜轨','回应雾号','校定航线','驶过风眼','系上归缆','平安靠岸']
export const voyageT=55.254
export const gates=[10.83,20.08,30.78]
export const notches=32
export const step=TAU/8
export const dayKey=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}
export function mission(seed=0){
 const rng=prng(7651+seed),rand=n=>Math.floor(rng()*n)
 const shuffle=ar=>{for(let i=ar.length-1;i>0;i--){const j=rand(i+1);[ar[i],ar[j]]=[ar[j],ar[i]]}return ar}
 const order=seed?shuffle([0,1,2,3,4,5,6,7]).slice(0,3):[4,0,3]
 const rings=[0,1,2].map((_,i)=>mod(-order[i]+(seed?1+rand(7):[2,-3,3][i]),8))
 // Copper channels, with tees and elbows. The generator carves a spanning
 // tree with one input on the west and two terminals in the east.
 const N=4,n=N*N,tiles=Array(n).fill(0),seen=new Set()
 function carve(i){
  seen.add(i)
  const x=i%N,y=i>>2
  for(const d of shuffle([0,1,2,3])){
   const j=i+[-N,1,N,-1][d]
   if(seen.has(j)||j<0||j>=n||(!x&&d===3)||(x===N-1&&d===1))continue
   tiles[i]|=1<<d;tiles[j]|=1<<((d+2)%4);carve(j)
  }
 }
 carve(4);tiles[4]|=8;tiles[3]|=2;tiles[15]|=2
 const turns=tiles.map((v)=>rand(4))
 if(connect(tiles,turns).ok)turns[4]=mod(turns[4]+1,4)
 const signal=seed?[1,0,...Array.from({length:3},()=>rand(2))]:[0,1,0,0,1]
 const course=seed?shuffle([0,1,2,3]).slice(0,3):[1,3,0]
 const flashes=seed?shuffle([1,2,3]):[2,1,3]
 // Each harbor call is distinct, as is every answer. Do not advance the
 // main PRNG before course generation: old saves must keep their layout.
 const index=seed?rand(4):2
 const forms=shuffle([[1,0,0,1],[0,1,0,1],[0,0,1,0],[1,1,0,1],[1,0,1,0],[0,1,1,0]])
 const codes=forms.slice(0,4).map((call,i)=>{
    const out=signal.slice()
    if(i!==index){
     const a=mod(i-index,4)
     out[a-1]^=1;out[a+1]^=1
    }
    return {call,out}
 })
 const tide=seed?rand(3):1
 const trend=tide===0?rand(2):tide-1
 const reading=seed?(tide?20+rand(23):11+rand(9)):27
 const charts=[0,1,2].map(i=>{
    if(i===tide)return course.slice()
    const off=mod(i-tide,3)
    return [course[off],course[0],6-course.reduce((a,b)=>a+b,0)]
 })
 return {order,rings,tiles,turns,signal,course,flashes,call:codes[index].call,codes,index,tide,trend,reading,charts}
}
export function fresh(seed=0){
 const recipe=mission(seed)
 return {v:2,seed,lane:seed?(recipe.trend&&recipe.reading>=20?1:-1):0,current:recipe.reading<20?-1:recipe.trend?1:0,part:0,wound:0,rings:recipe.rings,turns:recipe.turns,reply:[],leg:0,heading:0,notes:[-1,-1,-1],log:[],splits:[],seconds:0,hints:0,moves:0,found:0,pilot:0,marks:0,penalty:0,ropes:0,tension:0}
}
export function migrate(s){
 if(!s||s.v!==1){
  if(s?.v!==2)return s
  return {log:[],splits:[],notes:[-1,-1,-1],lane:0,current:0,...s}
 }
 return {...fresh(s.seed),...s,v:2,part:s.part===5?END:s.part,pilot:s.part===5?voyageT:0,marks:s.part===5?4:0,ropes:s.part===5?3:0,tension:s.part===5?1:0}
}
export function valid(s){
 const ints=(xs,n,max)=>Array.isArray(xs)&&xs.length===n&&xs.every(x=>Number.isInteger(x)&&x>=0&&x<=max)
 const echo=s?.pass
 if(s?.polar!=null&&(s.polar!==true||![81011,81012,81013].includes(s.seed)||s.part<PILOT||s.lane!==s.seed-81012||!ints([s.echoes],1,7)))return false
 if(echo!=null&&(!s?.polar||!ints([echo.i],1,2)||!ints([echo.count],1,2)||!Number.isFinite(echo.deadline)||echo.deadline>s.seconds+5.202))return false
 return s?.v===2&&(s.breach==null||Number.isFinite(s.breach)&&s.breach>=0&&s.breach<=s.seconds+.001)&&(s.flukes==null||s.flukes===true)&&[-1,0,1].includes(s.lane??0)&&[-1,0,1].includes(s.current??0)&&Array.isArray(s.log)&&s.log.length<=96&&s.log.every(e=>Array.isArray(e)&&e.length===4&&['acquire','light','miss','slip','safe','tracked','docked','reply'].includes(e[0])&&Number.isInteger(e[1])&&e[1]>=-1&&e[1]<=3&&(e[0]!=='miss'&&e[0]!=='light'||e[1]>=0&&e[1]<3)&&Number.isFinite(e[2])&&e[2]>=0&&e[2]<=voyageT+.001&&Number.isFinite(e[3]))&&Array.isArray(s.splits)&&s.splits.length<=7&&s.splits.every(n=>n===null||Number.isFinite(n))&&Array.isArray(s.notes)&&s.notes.length===3&&s.notes.every((n,i)=>Number.isInteger(n)&&n>=-1&&n<=[1,3,2][i])&&Number.isSafeInteger(s.seed)&&s.seed>=0&&ints([s.part],1,END)&&ints([s.ropes],1,3)&&ints([s.marks],1,4)&&[s.pilot,s.tension,s.penalty].every(n=>Number.isFinite(n)&&n>=0)&&s.tension<=1&&s.pilot<=voyageT&&ints([s.wound],1,notches)&&ints(s.rings,3,7)&&ints(s.turns,16,3)&&Array.isArray(s.reply)&&s.reply.length<=5&&ints(s.reply,s.reply.length,1)&&ints([s.leg],1,3)&&[s.seconds,s.moves,s.hints,s.found,s.heading].every(Number.isFinite)
}
export function rotated(mask,r){r=mod(r,4);return ((mask<<r)|(mask>>(4-r)))&15}
export function connect(tiles,turns){
 const maps=tiles.map((t,i)=>rotated(t,turns[i]))
 const live=new Set(),queue=maps[4]&8?[4]:[]
 while(queue.length){
  const i=queue.pop()
  if(live.has(i))continue
  live.add(i)
  const m=maps[i],x=i%4
  for(let k=0;k<4;k++){
   if(!(m&(1<<k))||(!x&&k===3)||(x===3&&k===1))continue
   const j=i+[-4,1,4,-1][k]
   if((maps[j]&(1<<((k+2)%4)))&&!live.has(j))queue.push(j)
  }
 }
 const lamps=[3,15].map(i=>!!(live.has(i)&&(maps[i]&2)))
 return {live,maps,lamps,ok:lamps.every(Boolean)&&live.size===16}
}
export function solved(s,m=mission(s.seed)){
 switch(s.part){
 case 0:return s.wound===notches
 case 1:return s.rings.every((r,i)=>mod(r+m.order[i],8)===0)
 case 2:return connect(m.tiles,s.turns).ok
 case 3:return s.reply.join('')===m.signal.join('')
 case 4:return s.leg===3
 case PILOT:return s.marks===4&&s.pilot>=voyageT
 case QUAY:return s.ropes===3&&s.tension>=1
 default:return false
 }
}
// A success is durable on the same input event. The camera still gets
// time to show the transition, but quitting can never lose the unlock.
export function snapshot(s,m=mission(s.seed)){
 const out={...s,rings:s.rings.slice(),turns:s.turns.slice(),reply:s.reply.slice(),notes:s.notes.slice(),log:s.log.map(e=>e.slice()),splits:s.splits.slice()}
 while(out.part<END&&solved(out,m))out.part++
 return out
}
export function detent(continuous,period=TAU/8){return Math.round(continuous/period)}
export function assist(s,m){
 if(s.part===0)return {kind:'key',n:0}
 if(s.part===1)return {kind:'ring',n:s.rings.findIndex((x,i)=>mod(x+m.order[i],8)!==0)}
 if(s.part===2){
  const net=connect(m.tiles,s.turns)
  const mismatch=i=>net.maps[i]!==m.tiles[i]
  let n=[4,...net.live,...m.tiles.keys()].find(mismatch)
  return {kind:'tile',n:n??0}
 }
 if(s.part===3)return {kind:'send',n:m.signal[s.reply.length]}
 if(s.part===4)return {kind:'buoy',n:m.course[s.leg]}
 if(s.part===PILOT)return {kind:'aim',n:Math.max(0,s.marks-1)}
 if(s.part===QUAY)return {kind:'cleat',n:s.ropes&1?1:0}
}
