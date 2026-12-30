import {strict as assert} from 'node:assert'
import {fresh,mission,valid,migrate,snapshot,voyageT} from '../src/mechanism.js'
import {crossing,windlass} from '../src/pilotage.js'
const profile=[]
for(let seed=0;seed<4096;seed++){
 const m=mission(seed),s=fresh(seed)
 assert.equal(new Set(m.codes.map(v=>v.call.join(''))).size,4)
 assert.equal(new Set(m.codes.map(v=>v.out.join(''))).size,4)
 assert.equal(new Set(m.charts.map(v=>v.join(''))).size,3)
 assert.deepEqual(m.codes.find(v=>v.call.join('')===m.call.join('')).out,m.signal)
 assert.deepEqual(m.charts[m.reading<20?0:m.trend+1],m.course)
 for(const route of m.charts)assert.equal(new Set(route).size,3)
 delete s.notes
 assert(valid(migrate(s)))
 assert(valid(snapshot(migrate(s),m)))
}
for(const fps of [13,24,30,50,60,90,120,144,240]){
 for(const seed of [0,20261230]){
   const state=fresh(seed),events=[]
   state.part=5
   const plot=crossing(state,(...args)=>events.push(args))
   const dt=1/fps,go=(n,k)=>{for(let i=0;i<n*fps;i++)plot.update(dt,k)}
   go(5,-3);assert.equal(state.pilot,0)
   go(15,-1);assert.equal(plot.target,0)
   go(15,2);assert.equal(state.misses,1)
   plot.newCommand()
   go(7,2);assert.equal(state.misses,2)
   go(14,0);assert.equal(plot.target,-1)
   assert(state.reacquire)
   const p=state.pilot
   go(21,1);assert.equal(state.pilot,p)
   go(.2,-1);go(5,2);assert.equal(state.pilot,p)
   for(let i=1;i<3;i++){
     go(18,-1);assert.equal(plot.target,i)
     go(15,i);assert.equal(plot.target,-1)
     assert(state.reacquire)
   }
   assert(state.pilot<35)
   go(34,-1);assert.equal(state.pilot,voyageT)
   assert.equal(events.filter(([k])=>k==='tracked').length,3)
   const s=fresh(seed)
   const w=windlass(s,()=>{})
   w.tie(0);w.tie(1);w.held=true
   let step=0
   const haul=t=>{for(let i=0;i<t*fps;i++)w.update(dt,.5+.5*Math.sin((step++)*dt*1.728))}
   haul(30)
   assert.equal(s.slips,1);assert(s.tension<.783)
   const at=s.tension
   haul(30);assert.equal(s.tension,at)
   let pulls=0
   while(s.tension<1&&pulls<10){
    w.held=false;haul(1.59);w.held=true;haul(1.022);pulls++
   }
   assert.equal(s.tension,1)
   const assist=fresh(seed),b=windlass(assist,()=>{});b.tie(0);b.tie(1);b.held=true
   for(let i=0;i<12*fps;i++)b.update(dt,.87,true)
   assert.equal(assist.tension,1);assert.equal(assist.penalty,0)
   profile.push([fps,seed,p.toFixed(2),at.toFixed(2),s.slips,pulls])
 }
}
console.log('4096 valid unique ledgers. [Hz, date, held pilot stop, jam %, slips, pulls]',profile)