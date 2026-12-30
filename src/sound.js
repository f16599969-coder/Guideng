import {prng,clamp,TAU} from './mechanism.js'
import {maritime} from './exterior.js'
import {atlas} from './atlas.js'
import {asset} from './workshop.js'
// All emitters share the room response. The window and ferry have their own
// occlusion filters upstream of the master. No playback until the first gesture.
export function makeAudio(){
 let c=null,main,dry,fx,send,music,shore,pane,enabled=true,clock=0,song=null,nextSong=0,alerts=0,paused=false,musicOn=true
 let daylight=null,archiveCue=false,photoHorn=null,rain=null
 let exterior=null,cuePending=null,offshore=false,chapterBegin=0,cueBeat=false
 let motor=0,sequence=0,lastUpdate=0,phase=0,nextStorm=12.4,roll=0,clearNight=false
 const random=prng(13147),buffers={},loops={},scheduled=new Set()
 const choose=n=>Math.floor(random()*n)
 function gain(to,value=1){
   const g=c.createGain();g.gain.value=value;g.connect(to);return g
 }
 function impulse(sec,room=false){
  const n=Math.ceil(c.sampleRate*sec),b=c.createBuffer(2,n,c.sampleRate)
  for(let k=0;k<2;k++){
   const a=b.getChannelData(k)
   let prev=0
   for(let i=0;i<n;i++){
    prev=(random()-.5)*1.28+prev*(room?.473:.2)
    a[i]=prev*(room?(i<c.sampleRate*.019?0:Math.pow(1-i/n,6)*.53):1)
   }
   if(room)for(const [t,f] of [[.0048,2.8],[.009,4.9],[.016,3.9],[.023,3.1],[.041,1.4]])a[Math.floor((t+k*.00075)*c.sampleRate)]+=f
  }
  return b
 }
 function panBus(pan,wet=.18,output=fx){
  const p=c.createStereoPanner()
  p.pan.value=clamp(pan,-1,1);p.connect(output)
  if(wet)p.connect(gain(send,wet))
  return p
 }
 function filterBus(freq,pan,wet=.146){
  const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;f.Q.value=.414
  const out=panBus(pan,wet);f.connect(out)
  return {input:f,pan:out.pan,freq:f.frequency}
 }
 function tone(bus,f,t,d,a,type='sine',startPitch=1,attack=.002,hold=.001){
  const s=c.createOscillator(),g=gain(bus,0)
  s.type=type;s.frequency.setValueAtTime(f*startPitch,t);s.frequency.exponentialRampToValueAtTime(f,t+Math.min(.143,d*.42))
  g.gain.setValueAtTime(.000001,t);g.gain.linearRampToValueAtTime(a,t+attack)
  g.gain.linearRampToValueAtTime(.93*a,t+attack+hold);g.gain.exponentialRampToValueAtTime(.00001,t+d)
  s.connect(g);s.start(t);s.stop(t+d+.02)
 }
 function scrape(bus,freq,q,t,d,a){
  const s=c.createBufferSource(),filter=c.createBiquadFilter(),g=gain(bus,0)
  s.buffer=buffers.noise;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q
  s.connect(filter);filter.connect(g)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+d)
  s.start(t,random());s.stop(t+d+.03)
 }
 // Two fans of air pockets meet at the photographed point. The first
 // is dense, the second separates into smaller, shorter-lived drops.
 // One mono source preserves a precise position after stereo panning.
 function droplets(){
   const sr=c.sampleRate,b=c.createBuffer(1,Math.ceil(.349*sr),sr)
   const data=b.getChannelData(0),rng=prng(4971)
   for(let i=0;i<72;i++){
     const second=i>=37,tail=i>=56
     const start=tail?.126+.154*rng():second?.061+.088*rng()**1.6:.064*rng()**2.1
     const n=Math.floor(sr*start)
     const hz=(second?1630:1320)+rng()**1.17*3470
     const d=(.007+.021*rng())*Math.sqrt(2600/hz)
     const amp=(.038+.057*rng())*(tail?.71:second?.94:1)
     const len=Math.floor(sr*d)
     const bend=.018+.053*rng()
     let prev=0
     for(let j=0;j<len;j++){
       const x=j/len
       const noise=rng()-.5
       const wet=Math.sin(TAU*hz*j/sr*(1+bend*x))
       data[n+j]+=amp*Math.min(1,x*25)*(1-x)**2*(wet+.39*(noise+prev))
       prev=noise
     }
   }
   return b
 }
 function confluence(x,a=1){
   const at=c.currentTime+.003
   const b=c.createBufferSource(),p=panBus(x*.94,.101)
   b.buffer=buffers.drops??=droplets()
   b.playbackRate.value=1+.049*x
   const amp=gain(p,.91*a)
   exterior?.fan(p,at,x,a)
   b.connect(amp)
   b.start(at)
   b.onended=()=>{b.disconnect();amp.disconnect()}
   // Open a narrow time window in the photographic whistle's overtones.
   // Its fundamental stays put. No ducking of music or voyage signals.
   if(photoHorn){
     photoHorn.setTargetAtTime(1090,at,.009)
     photoHorn.setTargetAtTime(3340,at+.207,.082)
   }
 }
 function clip(id,out,vol,rate=1,delay=0,loop=false){
  const file=buffers.atlas,meta=atlas[id]
  if(!c||!file||!meta)return
  const src=c.createBufferSource(),amp=gain(out,vol),t=c.currentTime+delay
  src.buffer=file;src.playbackRate.value=rate;src.connect(amp)
  if(loop){
   src.loop=true;src.loopStart=meta[0];src.loopEnd=meta[0]+meta[1]
   src.start(t,meta[0])
   loops[id]={src,amp:amp.gain}
  }else{
   src.start(t,meta[0],meta[1]);scheduled.add(src)
   src.onended=()=>{src.disconnect();amp.disconnect();scheduled.delete(src)}
  }
  return src
 }
 function score(where=0,kind='music',fade=.41){
  const track=buffers[kind]
  if(!c||!track||!musicOn)return
  const t=c.currentTime
  if(song){
    song.gain.cancelScheduledValues(t)
    song.gain.setTargetAtTime(0,t,fade);song.src.stop(t+Math.max(1.7,fade*5))
  }
  const src=c.createBufferSource(),g=gain(music,0)
  src.buffer=track;src.connect(g)
  g.gain.setTargetAtTime(1,t,where?fade:.206)
  src.start(t,where)
  song={src,gain:g.gain,kind,at:t-where}
  nextSong=t+track.duration-where+16.2+random()*19.3
 }
 async function fetchAudio(name){
  const r=await fetch(asset(name))
  if(!r.ok)throw Error('Unavailable local audio '+name)
  const src=await r.arrayBuffer()
  return c.decodeAudioData(src)
 }
 function warm(){
   if(!c||!exterior)return
   exterior.prepare()
   if(!cuePending&&musicOn){
     cuePending=fetchAudio('passage.mp3').then(b=>{buffers.passage=b}).catch(()=>{cuePending=null})
   }
 }
 function observe(includeScore=true){
  if(!c)return
  exterior?.prepare()
  if(includeScore&&!buffers.drops)buffers.drops=droplets()
  if(!daylight)daylight=fetchAudio('breath.mp3').then(b=>buffers.air=b).catch(()=>{daylight=null})
  if(includeScore&&!buffers.morning&&musicOn&&!buffers.queuing){
    buffers.queuing=true
    fetchAudio('morning.mp3').then(b=>buffers.morning=b).catch(()=>{}).finally(()=>buffers.queuing=false)
  }
 }
 function spot(event,x,y,z,site){
   if(!enabled||!c||paused)return
   if(event==='spray'||event==='dive'||event==='wash'||event==='drain')exterior?.surface(event,x,y,z,buffers.air,site)
   else if(event==='confluence')confluence(x,y)
   else play(event,x,y,undefined,true)
 }
 function open(){
  if(paused)return
  try{
   if(!c){
    c=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive',sampleRate:44100})
    const comp=c.createDynamicsCompressor()
    comp.threshold.value=-9;comp.ratio.value=7;comp.attack.value=.002;comp.release.value=.203;comp.knee.value=9
    // A short transient can beat the attack when a wave, pawl and bell
    // arrive together. Keep quiet details bit-linear and bend only the
    // loud peaks. Some headroom remains for output resampling.
    const crest=c.createWaveShaper(),curve=new Float32Array(4097)
    for(let i=0;i<curve.length;i++){
      const v=i/2048-1,a=Math.abs(v)
      curve[i]=a<.594?v:Math.sign(v)*(.594+.273*Math.tanh((a-.594)/.273))
    }
    crest.curve=curve;crest.oversample='2x'
    comp.connect(crest);crest.connect(c.destination)
    main=gain(comp,enabled?.88:0);dry=gain(main);fx=gain(dry,.95);music=gain(dry,.42)
    send=c.createConvolver();send.buffer=impulse(.931,true);send.connect(gain(dry,.71))
    buffers.noise=impulse(2.12)
    exterior=maritime(c,dry,fetchAudio,buffers.noise)
    pane=filterBus(4240,-.154,.14)
    rain=gain(pane.input)
    shore=filterBus(744,-.39,.25)
    fetchAudio('chronicle.mp3').then(b=>{
      buffers.atlas=b
      clip('pane',rain,.001,.976,0,true)
      clip('water',shore.input,.001,1,0,true)
      if(phase===0)clip('horn',shore.input,.252,1.04,.88)
    }).catch(()=>{})
    fetchAudio('dawn.mp3').then(b=>{buffers.music=b;if(!offshore)score()}).catch(()=>{})
   }
   if(c.state!=='running')c.resume().catch(()=>{})
  }catch{}
 }
 let lastTooth=-9
 // The bell sits on the beacon, beyond the machinery of the lamp.
 // Time-align the direct strike and the reflected strike with their
 // respective paths in metres. Air attenuates the transients first.
 function markBell(x,range,bearing,reflected,index,reply=false){
   if(!c||!enabled||paused)return
   const r=[.938,1.088,.824][index]
   const intensity=(reply?.48:.854)/(.69+range*.0068)
   const arrival=c.currentTime+.009+range/340.7
   const direct=filterBus(8756/(1+range*.011),x*.93,.046).input
   const rock=filterBus(2917/(1+reflected*.009),bearing*.89,.024).input
   const stamp=(node,t,gain,bounce)=>{
     for(const [hz,amp,decay] of [[641,.146,1.96],[985,.069,1.02],[1651,.065,.667],[2706,.045,.474],[4159,.027,.337],[5848,.019,.279]]){
       tone(node,hz*r,t,decay,gain*amp,'sine',1.012,bounce?.019:.003)
     }
     scrape(node,2460,1.64,t,.088,gain*.293)
   }
   stamp(direct,arrival,intensity,false)
   stamp(rock,c.currentTime+.01+Math.max(range+9,reflected)/340.7,.279*intensity,true)
 }
 function play(kind,x=0,intensity=1,delay=.351,photograph=false){
  if(!c||!enabled||paused)return
  const t=c.currentTime+.003,p=panBus(x*.78),r=.953+random()*.094,a=intensity
  if(['tie','strain','slip','order'].includes(kind)){
   exterior?.event(kind,x,a)
   if(kind==='slip'){
     // Less than one tooth of line pays back. The drum hits the brake
     // before the pawl seats again and the short rope recoil dies away.
     scrape(p,962,1.47,t+.031,.193,.41*a)
     clip('pawl3',p,.42*a,.673*r,.123)
     tone(p,91*r,t+.124,.364,.158*a,'sine',1.81,.004)
     tone(p,259*r,t+.137,.196,.067*a,'sine',1.13)
   }
   return
  }
  if(kind==='thunder'){
    const remote=filterBus(4691,x*.873,.078)
    clip('storm',remote.input,.374*a,.914*r)
    scrape(p,88,.715,t+.148,1.924,1.593*a)
    scrape(p,157,.91,t+.327,3.291,.71*a)
    return
  }
  if(kind==='seat'){
   // The stop takes the strain. A stroke shorter than a tooth gives
   // a small hemp rub and a heavier stroke rings the flange.
   const tail=panBus(-x*.738,.086),k=.743+random()*.22
   scrape(tail,397+418*a,1.63,t,.272,.314*a)
   scrape(tail,1862*r,2.05,t+.052,.124,.147*a)
   tone(tail,103*k,t+.017,.266,.065+.04*a,'sine',1.49,.009)
   clip('pawl1',p,.283*a,k,.042)
   exterior?.event('strain',-x,.934*a)
   return
  }
  if(kind==='winch'){
   // Pawl on the near flange, then the heavy winding drum. The hemp
   // fibres start to creak before the slip clutch opens.
   const strain=clamp((a-.49)*2.43)
   const speed=clamp((.251-(t-lastTooth))*11.3)
   const fresh=t-lastTooth>.416
   lastTooth=t
   const k=(sequence++ + choose(3))%4
   const bite=fresh?1.34:.64+.227*speed+random()*.29
   clip('gear'+(2+choose(2)),p,(.102+.067*speed)*bite,r*(.853+.157*speed-.181*a))
   const seat=.018+.028*a+.017*(1-speed)
   clip('pawl'+k,p,(.233+.067*a)*bite,r*(.781+.194*speed-.121*a),seat)
   if(fresh)clip('gear0',p,.114,r*.72,.057)
   if(!fresh&&speed<.641)scrape(p,412*r,2.35,t+.101,.167,.223*(1.-speed))
   tone(p,(139-28*a)*r,t+seat,.314,.068+.046*a,'sine',1.53,.004)
   tone(p,317*r,t+seat+.009,.233,.032+.012*a,'sine',1.06)
   if(strain>0){
     scrape(p,676+728*strain,4.29,t+.053,.236,.43*strain)
     const pinch=clamp((a-.687)*3.61)
     if(pinch>0){
       scrape(p,1967*r,2.13,t+.097,.146,.31*pinch)
       scrape(p,2431*r,2.76,t+.123,.087,.25*pinch)
     }
     tone(p,(558+231*strain)*r,t+.046,.201,.031*strain,'sine',.836,.038,.027)
   }
   if(k%2===0)exterior?.event('strain',x*2,.52+strain*1.87)
  }else if(kind==='key'){
   const k=sequence++%4
   clip('pawl'+k,p,.53*a,r*.69)
   clip('bolt',p,.29*a,r*.83,.021)
   scrape(p,2221*r,1.41,t,.066,.181*a)
   tone(p,489*r,t,.152,.056*a,'sine',1.51)
   tone(p,1791*r,t,.086,.027*a)
  }else if(kind==='ring'){
   clip('gear'+(2+choose(2)),p,.342*a,r*1.37)
   scrape(p,1321*r,2.6,t,.189,.194*a)
   tone(p,187*r,t,.141,.081*a,'sine',1.26)
   tone(p,708*r,t,.288,.022*a)
   clip('pawl2',p,.144*a,r*.899,.046)
  }else if(kind==='tile'){
   clip('bolt',p,.603*a,r*1.153)
   clip('gear3',p,.337*a,r*1.42,.034)
   scrape(p,1703*r,.85,t,.06,.198*a)
   tone(p,711*r,t,.163,.085*a,'sine',1.33)
   tone(p,264*r,t+.054,.126,.064*a,'sine',1.61)
   tone(p,1471*r,t+.028,.217,.056*a)
  }else if(kind==='start'||kind==='release'||kind==='block'){
   const rate=kind==='release'?.74:1.14
   tone(p,84*rate,t,.614,.167*a,'sine',1.65)
   scrape(p,427*rate,1.8,t,.363,.76*a)
   tone(p,213*rate,t+.008,.37,.149*a,'sine',.93)
   clip('lever',p,kind==='release'?.375:.196,r*rate)
   if(kind==='release'){
    clip('gear0',p,.367*a,.911*r,.02)
    for(let i=0;i<7;i++)clip('pawl'+i%4,p,.095,.81*r,.055*Math.pow(i,1.47))
   }
  }else if(kind==='tap'||kind==='pulse'){
   const d=a>.5?.474:.128,f=kind==='pulse'?411:644
   tone(p,f,t,d+.127,.121,'sine',.993,.023,d-.019)
   tone(p,f*2.012,t,d+.116,.036,'sine',.984,.028,d-.022)
   clip('bolt',p,.22,1.32)
   clip('pawl1',p,.158,.783,d+.03)
   scrape(p,2011,2,t,.053,.18)
   alerts=t+d+1.0
  }else if(kind==='bell'){
   for(const [freq,g] of [[846,.088],[1757,.049],[2753,.021],[4279,.016],[6670,.008]])tone(p,freq,t,1.813,a*g)
   scrape(p,3021,2,t,.057,.23)
   clip('pawl0',p,.19,r)
  }else if(kind==='horn'){
   if(buffers.atlas){
     const remote=offshore?filterBus(3340,x*.86,.21):shore
     if(photograph&&offshore)photoHorn=remote.freq
     clip('horn',remote.input,(offshore?.554:.626)*a,.946,offshore?clamp(delay,.011,.57):0)
   }
   else for(let i=0;i<5;i++)tone(p,[121,178,242,363,487][i],t,4.7,[.129,.069,.077,.042,.016][i]*a,'sine',.965,.286,3.42)
  }else if(kind==='photo'){
   clip('bolt',p,.25*a,1.71*r)
   clip('pawl2',p,.286*a,1.34*r,.066)
   scrape(p,1626,2,t,.037,.28*a)
  }else if(kind==='paper'){
   clip('paper',p,.622*a,r)
  }else if(kind==='splash'||kind==='tick'){
   scrape(p,1850,.53,t,.37,.141*a)
   tone(p,503*r,t,.119,.059*a,'sine',.48)
   tone(p,1034*r,t+.031,.14,.04*a,'sine',.53)
  }
 }
 function update(time,s,azimuth=0,velocity=0,near=0,field=null){
  phase=s.part
  if(!c||!enabled||paused||c.state!=='running')return
  const t=c.currentTime
  const winter=!!field?.polar||!!s.polar&&!field&&phase>=5
  if(clearNight!==winter){
    clearNight=winter
    rain.gain.setTargetAtTime(winter?0:1,t,.133)
  }
  if(offshore!==!!field){
    offshore=!!field
    if(offshore){chapterBegin=t;cueBeat=false;if(field.watch)observe();else warm()}
    else if(phase<5&&buffers.music&&song?.kind==='passage')score(0,'music',.741)
  }
  exterior?.update(field)
  if(offshore){
    if(field.watch){
     archiveCue=true
     if(!buffers.morning&&musicOn&&!buffers.queuing)observe()
     if(buffers.morning&&musicOn&&(song?.kind!=='morning'||t>=nextSong))score(0,'morning',.916)
     if(t<lastUpdate+.045)return
     lastUpdate=t
     music.gain.setTargetAtTime(musicOn?.545:0,t,.484)
     loops.pane?.amp.setTargetAtTime(.004,t,.26)
     loops.water?.amp.setTargetAtTime(.112,t,.512)
     return
    }
    if(buffers.passage&&musicOn){
     const pos=song?t-song.at:0
     const needed=field.pilot
     if(!cueBeat||song?.kind!=='passage'){
       score(needed<4?0:Math.min(67,needed+4.35),'passage',.633);cueBeat=true
     }else if(pos>39.3&&needed<28.61)score(16.2,'passage',1.31)
     else if(needed>37.273&&pos<37.03)score(41.13,'passage',1.28)
     else if(pos>82.39&&needed<45.32)score(12.5,'passage',.679)
     else if(pos>82.39&&needed<52.1)score(61.98,'passage',.882)
    }
    if(t<lastUpdate+.045)return
    lastUpdate=t
    const swell=clamp((field.pilot-28)/13)
    music.gain.setTargetAtTime(!musicOn?0:field.locating?.305: t<alerts?.372:.514+swell*.136,t,.441)
    loops.pane?.amp.setTargetAtTime(.021,t,.38)
    loops.water?.amp.setTargetAtTime(.048,t,.43)
    return
  }
  if(archiveCue){
    archiveCue=false
    if(buffers.music&&musicOn&&song?.kind==='morning')score(0,'music',.571)
  }
  if(t>nextSong&&buffers.music&&musicOn)score()
  if(phase>0&&t>=clock){
    const n=roll++%4
    clip('clock'+n,panBus(.124*Math.cos(azimuth),.24),(.104+near*.034)*(phase>=3?.54:1),.94)
    clock=t+.5
  }
  if(t<lastUpdate+.045)return
  lastUpdate=t
  if(t>nextStorm&&phase<4){clip('storm',rain,.228,.97);nextStorm=t+42+random()*32}
  const port=phase>=3,docked=phase===7,alert=t<alerts||phase===3
  music.gain.setTargetAtTime(!musicOn?0:alert?.108:docked?.663:port?.372:.452,t,.146)
  pane.pan.setTargetAtTime(clamp(Math.sin(azimuth)*.482-.174,-.8,.81),t,.137)
  pane.freq.setTargetAtTime(port?2317:4496,t,.58)
  shore.freq.setTargetAtTime(docked?3720:port?2436+velocity*862:853,t,.347)
  shore.pan.setTargetAtTime(clamp(Math.sin(azimuth-.46)*.638,-.91,.8),t,.162)
  loops.pane?.amp.setTargetAtTime(port?.065:.147,t,.657)
  loops.water?.amp.setTargetAtTime(port?.249+velocity*.129:.122,t,.498)
 }
 function sleep(){
  paused=true
  if(c)c.suspend().catch(()=>{})
 }
 function wake(){
  paused=false
  if(c&&c.state!=='running')c.resume().catch(()=>{})
 }
 return {open,play,markBell,update,score,warm,spot,observe,ready:()=>({ambient:!!buffers.atlas,theme:!!buffers.music,cue:!!buffers.passage,exterior:exterior?.ready()}),get ctx(){return c},mute(m){enabled=!m;if(c)main.gain.setTargetAtTime(enabled?.88:0,c.currentTime,.025)},music(m){musicOn=m;if(m&&c&&!song)score();if(m&&c&&offshore)warm()},sleep,wake}
}
