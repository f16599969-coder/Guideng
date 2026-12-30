import {approach,clamp,ease} from './mechanism.js'

// Dead slow at a station. The track stays fixed while the pilot counters
// a cross-current. A brief burst comes before the disturbed water fans
// out astern. Use the same phase for rudder, screws, engine and foam.
export function stationKeeper(s){
 let active=0,time=0,turn=0,power=0,age=0,notified=false,wasWaiting=false
 // A reload at a stopped buoy is still the same wait. Carry both
 // the helm phase and the one-shot whistle across a cold return.
 const memo=s.keeper
 if(memo&&memo.at===s.pilot&&[memo.time,memo.age,memo.turn,memo.power,memo.active].every(Number.isFinite)){
   active=memo.active;time=memo.time;age=memo.age
   turn=memo.turn;power=memo.power
   notified=memo.called===true;wasWaiting=memo.waiting===true
 }
 return function tend(p,dt){
   const slow=(s.marks&&s.pilot>0&&s.pilot<45)?1-ease(p.speed/.72):0
   active=approach(active,slow,slow>active?1.239:2.977,dt)
   if(active<.00018&&!slow){active=time=age=turn=power=0;wasWaiting=notified=false;if(s.keeper)delete s.keeper;return 0}
   if(slow>.89){
     age+=dt
     if(!wasWaiting&&age>.34){s.holds=(s.holds||0)+1;wasWaiting=true}
     if(wasWaiting)s.heldSeconds=(s.heldSeconds||0)+dt
   }else if(slow<.07){wasWaiting=notified=false;age=0}
   const current=clamp(Math.abs(p.cross)*2.17+Math.abs(p.along)*.41)
   time+=dt*(.924+.314*current)
   const surge=Math.sin(time*1.236+.72*Math.sin(.437*time-.43))
   const burst=ease((surge-.043)*1.31)
   const reverse=Math.sin(.536*time+1.16+.77*p.cross)
   const bias=p.cross+reverse*.36
   const target=active*(.104+.252*current+burst*.644)
   power=approach(power,target,target>power?3.744:1.718,dt)
   turn=approach(turn,active*(.0187*reverse+.011*surge-.019*p.cross),1.37,dt)
   p.yaw+=turn
   p.helmWork=power
   p.deflection=bias*active
   // One audible request per prolonged stop. Moving even a little
   // rearms it. A held position should not sound an endless alarm.
   const call=!notified&&age>5.383
   if(call)notified=true
   if(slow>.89){
     const memo=s.keeper??={}
     memo.at=s.pilot;memo.age=age;memo.time=time;memo.turn=turn;memo.power=power
     memo.active=active;memo.called=notified;memo.waiting=wasWaiting
   }else if(s.keeper)delete s.keeper
   return call?1:0
 }
}