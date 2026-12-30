import {clamp,lerp,ease,prng} from './mechanism.js'
import {shore} from './shore.js'

// Sources here are dry field recordings. Their apparent size and filtering
// follow the real camera range. HRTF positions are camera-relative metres,
// so the room and the outdoors share one AudioListener, facing -Z.
export function maritime(c,dry,fetchAudio,noise){
 let file=null,last=-1,inside=true,pressure=0,highest=0,swellAt=0,bellAt=0,flagAt=0,stopped=true
 const r=prng(35)
 const rand=()=>.963+.078*r()
 function gain(to,value=1){const g=c.createGain();g.gain.value=value;g.connect(to);return g}
 function follow(param,value,k=.17){param.setTargetAtTime(value,c.currentTime,k)}
 const bus=gain(dry,0)
 const slap=c.createDelay(.52),distant=c.createBiquadFilter()
 distant.type='lowpass';distant.frequency.value=3160
 slap.delayTime.value=.269
 const shoreReturn=gain(dry,.153)
 bus.connect(slap);slap.connect(distant);distant.connect(shoreReturn)
 const local=gain(dry,.97),loops={}
 function clip(tag,end,vol,rate=1,after=0,repeat=false){
   if(!file)return
   const [offset,dur]=shore[tag]
   const src=c.createBufferSource(),amp=gain(end,vol)
   src.connect(amp);src.buffer=file;src.playbackRate.value=rate
   if(repeat){
    src.loop=true;src.loopStart=offset;src.loopEnd=offset+dur
    src.start(c.currentTime+after,offset)
    loops[tag]={src,g:amp.gain}
   }else src.start(c.currentTime+after,offset,dur)
   src.onended=()=>{src.disconnect();amp.disconnect()}
   return src
 }
 function point(to){
   const f=c.createBiquadFilter(),p=c.createPanner()
   f.type='lowpass';f.frequency.value=1234;f.Q.value=.591
   p.distanceModel='inverse';p.panningModel='HRTF';p.refDistance=16;p.maxDistance=198;p.rolloffFactor=.621
   f.connect(p);p.connect(to)
   return {in:f,anchor(x,y,z,hz){
     if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}
     else p.setPosition(x,y,z)
     f.frequency.value=hz
   },pos(x,y,z,hz){
     if(p.positionX){follow(p.positionX,x,.073);follow(p.positionY,y,.073);follow(p.positionZ,z,.073)}
     else p.setPosition(x,y,z)
     follow(f.frequency,hz,.161)
   }}
 }
 const engine=point(bus),wake=point(bus),stone=point(bus)
 function spin(to,pan){
  const p=c.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(to);return p
 }
 const wind=spin(bus,-.163),back=spin(bus,.207)
 // In the winter channel air runs across the stays, then the small
 // pressure cracks in shore ice answer the next arriving swell. Keep
 // both effects independent of the ordinary voyage's random stream.
 const frost=prng(4189),chips=[]
 let breeze=null,nextCrack=0,building=null
 function* iceShard(index){
   const sr=c.sampleRate,rng=prng(7823+index*951)
   const chunk=c.createBuffer(1,Math.floor(.884*sr),sr)
   const d=chunk.getChannelData(0)
   // A primary fracture, fragmented cracks, isolated grains settling.
   // A dry snap scatters against the edge of floating ice. The plate
   // has a brief hollow body, without a sustained pitch or regular beat.
   for(let k=0;k<37;k++){
     const root=k===0,grain=k>24
     const when=(k<9?.038*rng()**2:grain?.28+.406*rng():.049+(.16+.121*index)*rng()**1.62)
     const f=(root?247:grain?3190:1340)*(1+1.29*rng())
     const amp=(root?.119:grain?.029:.077)*(.43+.57*rng())
     const span=sr*(root?.139:grain?.021:.04)*(.6+.4*rng())
     const from=Math.floor(sr*when)
     let prev=0
     for(let j=0;j<span;j++){
       const q=j/span,t=f*j/sr
       const snap=rng()-.5
       const hiss=(snap+.26*prev)*(1-q)**2
       const fracture=Math.sin(t*6.283185)*.74+Math.sin(t*9.47776)*.53
       d[from+j]+=amp*(1-q)**3*(fracture*(root?.52:.89)*Math.min(1,q*73)+hiss*1.92)
       prev=snap
       if((j&1023)===1023)yield
     }
     if(k%3===0)yield
   }
   return chunk
 }
 function still(){
   if(!breeze)return
   const {src,amp}=breeze
   follow(amp.gain,0,.091)
   src.stop(c.currentTime+.56)
   breeze=null
 }
 function winter(t,out,near,ramp){
   // Build a few milliseconds of the next cached fracture per tick.
   // Never bake a whole sound at the instant a wave reaches the reef.
   if(chips.length<3){
     building??=iceShard(chips.length)
     for(let j=0;j<3;j++){
       const step=building.next()
       if(step.done){chips.push(step.value);building=null;break}
     }
   }
   if(!breeze){
     const src=c.createBufferSource(),f=c.createBiquadFilter()
     const p=spin(bus,.26),amp=gain(p,0)
     src.buffer=noise;src.loop=true;src.playbackRate.value=.639
     f.type='bandpass';f.frequency.value=798;f.Q.value=2.12
     src.connect(f);f.connect(amp);src.start(t)
     src.onended=()=>{src.disconnect();f.disconnect();amp.disconnect();p.disconnect()}
     breeze={src,f,amp,p}
     nextCrack=t+.71
   }
   const {src,f,amp,p}=breeze
   const gust=clamp(.48+.38*Math.sin(.583*t)+.26*Math.sin(1.47*t+3.71))
   const edge=Math.sin((out.bearing||0)-1.29)
   follow(p.pan,.54*edge+.26*Math.sin(t*.451),.626)
   follow(f.frequency,623+537*gust+239*ramp,.351)
   follow(src.playbackRate,.552+.171*gust,.423)
   follow(amp.gain,(.019+.066*gust)*(.76+.42*out.weather)*(1-.48*(out.shelter||0)),.364)
   if(chips.length&&t>nextCrack&&out.breaker>.321&&out.breaker>highest){
     const i=Math.floor(frost()*chips.length),b=c.createBufferSource()
     b.buffer=chips[i]
     b.playbackRate.value=.766+.439*frost()
     const scale=.761+near*.181
     const g=gain(stone.in,(.736+.67*out.breaker)*scale)
     b.connect(g)
     b.onended=()=>{b.disconnect();g.disconnect()}
     b.start(t+Math.min(.38,Math.hypot(...out.rocks)/336.8))
     nextCrack=t+3.37+4.18*frost()
   }
 }
 let fetching=null
 function prepare(){
   if(!fetching)fetching=fetchAudio('shore.mp3').then(b=>{file=b;return true}).catch(()=>{fetching=null;return false})
   return fetching
 }
 function start(){
   if(!file||!stopped)return
   stopped=false
   clip('surf',back,.001,.954,0,true)
   clip('wind',wind,.001,.962,0,true)
   // The valve recording belongs under a steel enclosure, while
   // the whistle and ensign remain audible in the high frequencies.
   const wall=c.createBiquadFilter()
   wall.type='lowpass';wall.frequency.value=850;wall.Q.value=.441
   wall.connect(engine.in)
   clip('engine',wall,.001,1,0,true)
   loops.engine.wall=wall
   clip('hull',wake.in,.001,.998,0,true)
 }
 function end(){
   still()
   if(stopped)return
   stopped=true
   for(const id of Object.keys(loops)){
    // Let the engine and wake travel through the cut to the table.
    const {src,g,wall}=loops[id],t=c.currentTime
    if(wall)follow(wall.frequency,398,.39)
    g.setTargetAtTime(0,t+.34,.62)
    src.stop(t+2.24)
    delete loops[id]
   }
 }
 // A low camera by the western breakwater has a second, longer path
 // from the blowhole to the rocks and back to the lens. At sea the
 // repeated sound goes away, and the nearby water falling off the fluke
 // becomes audible. Place the first transient before starting the sound.
 function surface(name,x,y,z,buffer,site){
  if(!file)return
  const distance=Math.hypot(x,y,z),delay=distance/341.6
  const source=point(bus)
  const offshore=site==='boat'
  source.anchor(x,y,z,Math.min(offshore?7213:14350,226000/Math.max(1,distance)))
  if(name==='spray'&&buffer){
    const b=c.createBufferSource(),level=gain(source.in,offshore?.48:site?.wall?.85:.77)
    b.buffer=buffer;b.playbackRate.value=rand()*(offshore?.873:1.016)
    b.connect(level)
    const start=c.currentTime+delay
    if(offshore){
     // The surrounding swell masks the small pop at the end of the blow.
     level.gain.setValueAtTime(.48,start+1.02)
     level.gain.exponentialRampToValueAtTime(.012,start+1.773)
    }
    if(site?.wall){
     const first=point(bus),[a,h,n]=site.wall
     const leg=Math.hypot(x-a,y-h,z-n)+Math.hypot(a,h,n)
     first.anchor(a,h,n,3872)
     const echo=c.createDelay(.4)
     echo.delayTime.value=clamp((leg-distance)/341.6,0,.393)
     b.connect(echo);echo.connect(gain(first.in,.337))
    }
    b.onended=()=>{b.disconnect();level.disconnect()}
    b.start(start)
  }else if(name==='drain'){
    // One very short filtered noise impulse per small cluster of drops.
    const noise=c.createBuffer(1,Math.floor(c.sampleRate*.78),c.sampleRate)
    const data=noise.getChannelData(0)
    const random=prng(314+Math.round(distance*5)),sr=c.sampleRate
    for(let i=0;i<57;i++){
      const t=Math.floor((random()*.644)*sr)
      const len=Math.floor(sr*(.021+.056*random()))
      const pitch=740+random()**2*4173
      const g=(.034+random()*.09)*(1-t/data.length)
      for(let j=0;j<len;j++){
        const q=j/len
        data[t+j]+=g*Math.min(1,q*42)*(1-q)**2*(Math.sin(6.283185*j/sr*pitch*(1+.23*q))*.38+random()-.5)
      }
    }
    const b=c.createBufferSource()
    b.buffer=noise;b.connect(source.in)
    b.onended=()=>b.disconnect()
    b.start(c.currentTime+delay)
  }else if(name==='wash'){
    clip(offshore?'foam':'slap',source.in,offshore?.379:.431,(offshore?1.249:.902)*rand(),delay)
  }else{
    clip('foam',source.in,name==='spray'?.41:.827,.957*rand(),delay)
    if(name==='dive')clip('slap',source.in,.368,.714*rand(),delay+.21)
  }
 }
 function event(name,x=0,a=1){
  if(!file)return
  if(name==='tie'||name==='strain'||name==='slip'){
    const p=spin(local,x*.653)
    if(name==='tie'){
     clip('rope',p,.447*a,rand()*.882)
     clip('link',p,.163*a,rand()*.93,.391)
    }else clip('strain',p,(name==='slip'?.562:.173)*a,name==='slip'?.722:1.12*rand())
  }else if(name==='order')clip('order',engine.in,.482*a,rand()*.822)
 }
 // The water trapped under the bow gives the much smaller synthetic
 // bubbles a short, irregular pressure wave. Strip the engine and fold
 // the stereo recording to a point before the contact's own pan law.
 function fan(out,t,x,a){
   if(!file)return
   const src=c.createBufferSource(),cut=c.createBiquadFilter(),amp=gain(out,0)
   src.buffer=file;src.playbackRate.value=1.207+.083*x
   cut.channelCount=1;cut.channelCountMode='explicit'
   cut.type='highpass';cut.frequency.value=1133;cut.Q.value=.651
   src.connect(cut);cut.connect(amp)
   amp.gain.setValueAtTime(0,t)
   amp.gain.linearRampToValueAtTime(.798*a,t+.017)
   amp.gain.linearRampToValueAtTime(.676*a,t+.077)
   amp.gain.exponentialRampToValueAtTime(.001,t+.282)
   src.onended=()=>{src.disconnect();cut.disconnect();amp.disconnect()}
   src.start(t,shore.hull[0]+8.197,.435)
 }
 function update(out){
  if(!file)return
  const t=c.currentTime
  if(!out){
    if(!inside){inside=true;follow(bus.gain,0,.512);end()}
    return
  }
  if(inside){
   inside=false;start();follow(bus.gain,1,.365)
   last=-1;highest=pressure=0;swellAt=t+1.78;flagAt=t+2.11;bellAt=t+.21
  }
  if(t-last<.026)return
  last=t
  const {speed,local:[x,y,z],range,pan,weather,slam,pressure:impact,breaker,rocks,throttle,relative,shelter=0}=out
  const polar=!!out.polar
  follow(shoreReturn.gain,out.openWater?.047:polar?.197:.153,.431)
  const near=1-ease((range-20)/98),ramp=clamp(speed/4.22)
  const turn=clamp(-relative/343,-.049,.049)
  engine.pos(x,y,z,1720+near*2491)
  follow(loops.engine.wall.frequency,524+798*near*(1-.762*shelter)+319*ramp,.253)
  wake.pos(x*.96,y-2,z+5,4291+near*5411)
  stone.pos(rocks[0],rocks[1],rocks[2],7743)
  if(polar)winter(t,out,near,ramp)
  else still()
  follow(loops.surf.g,(.298*weather+.107)*(polar?.72:1),.72)
  follow(loops.wind.g,(.301*weather-.097*near)*(polar?.38:1),.54)
  follow(wind.pan,-.134+.217*Math.cos(t*.321),.72)
  const screws=out.effort||0
  follow(loops.engine.g,out.silentShip?0:(.152+.391*throttle+.294*screws)*(.88+near*.14)*(1-.43*shelter),.288)
  follow(loops.engine.src.playbackRate,(.391+.61*ramp+turn+.384*screws),.477)
  follow(loops.hull.g,out.silentShip?0:.139+(.191+.377*impact)*ramp+.049*shelter+.143*screws,.106)
  follow(loops.hull.src.playbackRate,.727+.442*ramp+turn,.191)
  if(slam>.26&&slam>pressure+.069&&t>bellAt){
   clip('slap',wake.in,(.181+.443*slam)*ramp,(.824+.194*r()),range/340.7)
   bellAt=t+.497
  }
  if(t>flagAt&&ramp>.09){
    clip('whip',engine.in,(polar?.097:.178)*weather,rand()*1.271)
    flagAt=t+2.43+r()*4.71
  }
  if(t>swellAt&&breaker>.429&&breaker>highest){
    clip(r()<.57?'crash':'foam',stone.in,(.267+.412*breaker)*(polar?.697:1),rand()*.963,Math.min(.36,Math.hypot(...rocks)/343))
    swellAt=t+1.64+r()*1.28
  }
  pressure=slam;highest=breaker
 }
 return {prepare,event,surface,fan,update,ready:()=>!!file}
}
