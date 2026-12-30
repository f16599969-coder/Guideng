import assert from 'node:assert/strict'
import {fresh,mission,valid,migrate,snapshot,QUAY,END,mod} from '../src/mechanism.js'
import {routes,sail,rating,berth,telegraph} from '../src/north.js'
const slots=[0,20261230,...routes].map(berth)
assert.equal(new Set(slots).size,5)
let attempts=0
for(const seed of routes){
 const start=sail(seed),m=mission(seed)
 assert(valid(start))
 assert.deepEqual(start,snapshot(start,m))
 assert.equal(start.lane,seed-routes[1])
 assert(!valid({...start,pass:{i:3,count:0,deadline:4}}))
 assert(!valid({...start,pass:{i:2,count:0,deadline:6}}))
 for(let mask=0;mask<8;mask++)for(const hz of [13,30,60,144]){
  let s=migrate(structuredClone(start))
  const b={},audio={play(){}},put=()=>{assert(valid(snapshot(s)));attempts++},on=()=>telegraph(s,m,{$:id=>b[id]??={style:{}},audio,toast:()=>{},save:put})
  let a=on()
  for(let i=0;i<3;i++){
   a.light(i);s.marks=i+2
   for(let k=0;k<6*hz;k++){
     s.seconds+=1/hz
     if(k===hz){s=JSON.parse(JSON.stringify(s));a=on()}
     if(mask&1<<i&&k%Math.ceil(hz*.71)===0)a.send()
     a.update(false)
     if(k<=hz*5)assert.equal(b.ack.hidden,!s.pass)
     if(k>5.3*hz)assert.equal(s.pass,null)
   }
   assert.equal(s.echoes,mask&((1<<(i+1))-1))
  }
  const result={...s,part:END,signalled:'keeper',seconds:74.7}
  assert.equal(rating(result).stars,mask===7?3:2)
  assert.equal(rating({...result,signalled:'automatic',helped:true}).stars,1)
  assert.equal(rating({...result,hints:2,seconds:109,slips:4,misses:6,signalled:'automatic'}).stars,0)
 }
}
console.log('Winter service checkpoints',attempts,'schedules',routes.length*8*4)
