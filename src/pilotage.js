import {clamp,ease,lerp,approach,voyageT,gates} from './mechanism.js'
import {helmDemand,hullPose,reach,maxDrift} from './channel.js'

// Commands last through the swing of the beam. An unanswered turn can
// bring the engine to a stop. Position is integrated once per substep,
// including during a missed contact or while looking at a wrong light.
export const lookAhead=[3.35,12.81,22.1]
export const exitPoint=45.73
export function duty(s){
 if(s.pilot>=exitPoint)return -2 // she is in the sheltered reach
 if(s.reacquire)return -1
 if(s.marks>0&&s.marks<=3&&s.pilot>=lookAhead[s.marks-1])return s.marks-1
 return -1 // follow the ship between marks
}
export function crossing(s,event){
 let throttle=0,coast=0,hold=0,chase=0,incorrect=0,shy=0,notice=0,attached=false
 let target=duty(s),wrongLock=false
 const lane=s.lane||0,daily=!!s.seed,current=s.current||0
 const length=reach(lane).length
 const coasting=lane<0?4.31:lane>0?(daily?1.83:2.11):daily?2.19:3.64
 const sailing=lane<0?.851+(current===-1?.046:0):lane>0?1.046+current*.071:1
 const braking=daily?3.86:3.27
 function stopPoint(){
   if(s.reacquire&&s.marks>=2)return gates[s.marks-2]+2.566
   return s.marks>0&&s.marks<4?gates[s.marks-1]:voyageT+5
 }
 let overrun=0
 if(s.pilot>0&&s.marks>0){
   coast=.98
   // Older saves contain no shaft speed. Never restore a boat waiting
   // exactly at an unlit gate with a moving screw and stationary hull.
   throttle=s.pilot>=exitPoint?1:Math.min(.28,Math.sqrt(2*Math.max(0,stopPoint()-s.pilot)/braking))
 }
 // Optional checkpoint data keeps a mid-turn save from snapping back to
 // a tangent or restarting a stopped engine. Ignore stale/invalid records.
 const saved=s.rudder
 const canRestore=saved&&saved.at===s.pilot&&saved.lane===lane&&saved.current===current&&
   [saved.power,saved.coast,saved.drift,saved.swing].every(Number.isFinite)&&
   saved.power>=0&&saved.power<=1.15&&saved.coast>=0&&saved.coast<=coasting&&
   Math.abs(saved.drift)<=maxDrift&&Math.abs(saved.swing)<.4
 if(canRestore){throttle=saved.power;coast=saved.coast}
 let frame=helmDemand(s.pilot,throttle,lane,current)
 let drift=canRestore?saved.drift:frame.drift,swing=canRestore?saved.swing:0
 let surge=canRestore&&Number.isFinite(saved.surge)?clamp(saved.surge,-3,3):0
 function steer(dt){
   const next=helmDemand(s.pilot,throttle,lane,current)
   // Exact critically damped step around the mean helm demand. The rudder
   // loses authority as headway falls, so a stop settles instead of snapping.
   const command=(frame.drift+next.drift)*.5
   const omega=1.93+.336*Math.min(4.5,next.speed)
   const decay=Math.exp(-omega*dt),error=drift-command,h=swing+omega*error
   drift=clamp(command+(error+h*dt)*decay,-maxDrift,maxDrift)
   swing=(swing-omega*h*dt)*decay
   surge=approach(surge,clamp((next.speed-frame.speed)/dt,-3,3),5.5,dt)
   if(s.pilot>=voyageT){drift=0;swing=0;surge=0}
   frame=next
 }
 function tick(dt,lock){
   let old=target
   target=duty(s)
   if(old!==target){hold=0;incorrect=0;shy=0}
   const match=target===lock
   const duration=target<0?s.marks?.456:.917:lane<0?.981:lane>0?1.53:daily?1.44:1.066
   notice=Math.max(0,notice-dt)
   if(target===-2){
    attached=true;coast=coasting;hold=1
   }else if(match){
    hold=clamp(hold+dt/duration)
    incorrect=0;shy=0
    if(target===-1&&s.marks>0){
      if(hold>=1&&s.reacquire){s.reacquire=false;event('tracked',s.marks-1)}
      if(!s.reacquire)coast=coasting
    }
    if(hold>=1&&(!s.marks||target>=0)){
     const found=target
     s.marks++;s.reacquire=found>=0;target=duty(s)
     if(found>=0){hold=0;notice=.88}else{hold=1;notice=.3}
     coast=coasting;chase=0;attached=true
     event(found<0?'acquire':'light',found)
    }
   }else{
    hold=clamp(hold-dt*1.43)
    shy+=dt
    if(lock>=0&&lock<s.marks-1)incorrect=0
    else if(target>=0&&lock>=0){
     incorrect+=dt
     if(incorrect>.717&&!notice&&!wrongLock){wrongLock=true;s.penalty++;s.misses=(s.misses||0)+1;event('miss',lock);incorrect=0;notice=3}
    }else incorrect=0
   }
   if(target<0&&target!==-2&&(!match||s.reacquire))coast=Math.max(0,coast-dt)
   if(target>=0)coast=coasting
   if(shy>6+chase*8&&target!==-2){event('wait',target);chase++}
   attached=!!s.marks&&((match&&!s.reacquire)||target===-2||coast>0)
   // Reserve enough distance for a constant-deceleration stop. The
   // approach speed for a subsequent gate never jumps back to full.
   const stop=stopPoint()
   const gap=Math.max(0,stop-s.pilot)
   if(!dt)return
   // Stop inside this step. Reserve the trapezoid traveled from v to u,
   // then the exact remaining stopping distance, braking*u*u/2.
   const previous=throttle
   const coastLimit=Math.max(0,(-dt+Math.sqrt(Math.max(0,dt*dt+4*braking*(2*gap-previous*dt))))/(2*braking))
   const cruise=lerp(sailing,1,ease((s.pilot-32)/11))
   const requested=attached?Math.min(cruise,coastLimit):0
   throttle=clamp(requested,Math.max(0,previous-dt/braking),Math.min(1.15,previous+dt/3.63))
   if(!attached&&throttle<.001)throttle=0
   const delta=Math.min(gap,(previous+throttle)*.5*dt)
   if(gap-delta<1e-5&&throttle<.012){
     throttle=0
     s.pilot=Math.min(voyageT,stop)
   }else{
     const next=s.pilot+delta
     if(next>=voyageT)overrun+=dt*(1-(voyageT-s.pilot)/Math.max(1e-10,delta))
     s.pilot=Math.min(voyageT,next)
   }
   if(s.pilot>=voyageT)throttle=1
   steer(dt)
   if(s.pilot>=exitPoint&&target!==-2){target=-2;event('safe')}
 }
 function update(dt,lock){
   overrun=0
   const n=Math.max(1,Math.ceil(dt*60))
   for(let i=0;i<n;i++)tick(dt/n,lock)
   if(dt>0)s.rudder={at:s.pilot,lane,current,power:throttle,coast,drift,swing,surge}
 }
 return {update,newCommand(){wrongLock=false;incorrect=0;notice=0},get target(){return target},get hold(){return hold},get sight(){return coast/coasting},
   get speed(){return throttle},get lost(){return shy},get moving(){return attached},
   get excess(){return overrun},get pose(){return hullPose(frame,drift,swing,surge)},get progress(){return frame.distance/length}}
}

// A surge loads both lines equally. With the capstan disengaged, the
// slip clutch eases off. Overload loses only the last few centimetres.
export function windlass(s,event){
 let load=.09,turning=false,brake=0,stroke=0,ratchet=0,jam=false,released=true
 function tie(i){
  if(s.ropes&(1<<i))return
  s.ropes|=1<<i;event('tied',i)
 }
 function update(dt,surge,assisted=false){
  if(s.ropes!==3||s.tension===1)return
  if(brake>0)brake=Math.max(0,brake-dt)
  if(jam&&released&&brake===0&&load<.471)jam=false
  const engaged=turning&&!jam&&(!assisted||load<.777)
  const strain=engaged?.37+.268*clamp(surge)+.097*s.tension:-.613+.179*clamp(surge)
  load=clamp(load+dt*strain)
  if(load>=1){
   load=.846;brake=.798;jam=true;released=false;s.penalty++;s.slips=(s.slips||0)+1;s.tension=Math.max(0,s.tension-.049)
   event('slip')
  }else if(engaged){
   const gain=dt*(.31-.063*clamp(surge))
   s.tension=clamp(s.tension+gain)
   stroke+=gain
   if(stroke>=.057){
    stroke-=.057;event('ratchet',ratchet++%2)
   }
   if(s.tension===1){turning=false;event('docked')}
  }
 }
 return {tie,update,set held(v){turning=!!v;if(!v)released=true},get held(){return turning},get load(){return load},get brake(){return jam?Math.max(.001,brake):0}}
}
