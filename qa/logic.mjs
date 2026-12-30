import {fresh,mission,valid,mod,solved,snapshot,connect,assist,rotated} from '../src/mechanism.js'
import {buoys,channel,position,sailing,pierAzimuth,berth,pierFace} from '../src/sailing.js'
import assert from 'node:assert/strict'
let count=0,minMargin=1,maxTurn=0,minSide=1
const routes=new Set()
for(let i=0;i<4096;i++){
 const seed=i===0?0:20261228+i
 const m=mission(seed),s=fresh(seed)
 assert.deepEqual(m,mission(seed))
 assert.equal(valid(s),true)
 assert.equal(solved(s,m),false)
 for(let part=0;part<5;part++){
  assert.equal(s.part,part)
  assert.equal(solved(s,m),false)
  const prev=JSON.stringify(s);assert.deepEqual(snapshot(s,m),s)
  if(!part)s.wound=32
  if(part===1)s.rings=m.order.map(k=>mod(-k,8))
  if(part===2){
    let n=0
    while(!solved(s,m)&&n++<50){
      const idx=assist(s,m).n;s.turns[idx]=mod(s.turns[idx]+1,4)
    }
    assert(solved(s,m))
    assert(connect(m.tiles,s.turns).lamps.every(Boolean))
  }
  if(part===3)s.reply=m.signal.slice()
  if(part===4)s.leg=3
  const next=snapshot(s,m)
  assert.notEqual(JSON.stringify(s),prev)
  assert.equal(s.part+1,next.part)
  assert.equal(solved(s,m),true)
  assert(valid(next))
  Object.assign(s,next)
  count++
 }
 if(routes.has(m.course.join('')))continue
 routes.add(m.course.join(''))
 const voyage=sailing(m)
 for(let leg=0;leg<4;leg++){
  let k=0
  while(voyage.passage<leg+1&&k++<700){
   const before=voyage.current.yaw
   const {x,z,velocity,yaw}=voyage.at(leg+1,1/120)
   const omega=Math.abs(yaw-before)*120
   maxTurn=Math.max(maxTurn,omega)
   assert(omega<5,'rapid spin '+omega)
   assert([x,z,yaw,velocity].every(Number.isFinite))
   const hull=.357
   const sn=Math.sin(pierAzimuth),cs=Math.cos(pierAzimuth)
   const side=x*cs+z*sn,along=x*sn-z*cs
   const rel=pierAzimuth+yaw
   const projections=.351*Math.abs(Math.cos(rel))+.112*Math.abs(Math.sin(rel))
   const dPier=Math.max(Math.abs(side)-.35-hull,pierFace-along-projections)
   const clearance=Math.min(...buoys.map(([a,b])=>Math.hypot(x-a,z-b)-.219-hull),Math.hypot(x,z)-.69-hull,dPier)
   minSide=Math.min(minSide,dPier)
   minMargin=Math.min(clearance,minMargin)
   assert(clearance>0,JSON.stringify({leg,k,x,z,dPier,side,along,yaw}))
  }
  assert(voyage.passage===leg+1)
  assert(voyage.current.velocity===0)
  if(leg===3)assert(Math.abs(Math.hypot(voyage.current.x,voyage.current.z)-berth)<1e-6)
 }
}
assert.equal(routes.size,24)
assert(!valid({v:1,part:1}))
assert(!valid({v:1,...fresh(),turns:[]}))
console.log({count,uniqueRoutes:routes.size,minClearance:minMargin,minimumPierClearance:minSide,peakYawDeg:maxTurn*180/Math.PI})
