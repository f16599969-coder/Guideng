import * as T from 'three'
import {level} from './swell.js'
import {angle,approach,clamp} from './mechanism.js'
import {turnPivot} from './channel.js'
import {clearPane} from './rigging.js'

// Water histories live on the shell, not in world-space noise. The two
// wet fronts (zw) are advected with each of the bent bands of plating.
// Sample the same displaced waves as the boat integrator and all the buoys.
const count=24
const hull=`
 varying vec3 section;
 varying vec2 tideLine;
 uniform float shineClock,foamGlow,peakPower;
 uniform sampler2D grain;
 uniform vec3 beamEye,beamAxis;
`
const paint=`
 #include <roughnessmap_fragment>
 vec3 detail0=texture2D(grain,section.zy*vec2(.299,.613)).rgb-.5;
 float uneven=detail0.r*.047+detail0.b*.096;
 float draft=section.y-tideLine.x+uneven;
 float recent=section.y-tideLine.y+.03*detail0.g+uneven*.689;
 float fringe=1.-smoothstep(-.038,.117,abs(recent));
 float gleam=1.-smoothstep(.078,.516,recent);
 float salt=1.-smoothstep(-.058,.071,draft);
 float bead=1.-smoothstep(-.013,.068,abs(draft));
 vec2 drips=vec2(section.z*.474,section.y*.035);
 vec3 pool=texture2D(grain,drips).rgb-.5;
 float curtain=smoothstep(.04,.48,pool.g+.414*detail0.b);
 float wet=clamp(.093+.386*curtain+.561*gleam+.32*salt,.01,1.);
 roughnessFactor=mix(roughnessFactor,max(.119,roughnessFactor*.463),wet);
 diffuseColor.rgb*=mix(vec3(1.21,1.24,1.29),vec3(.614,.772,.872),wet);
`
const bounced=`
 #include <lights_fragment_end>
 vec3 Vb=normalize(vViewPosition);
 vec3 ray=reflect(-Vb,normal);
 vec3 seawards=transpose(mat3(viewMatrix))*ray;
 vec3 localNormal=transpose(mat3(viewMatrix))*normal;
 vec3 where=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
 vec3 beamPath=where-beamEye;
 float soak=smoothstep(.981,.9999,dot(normalize(beamPath),beamAxis)) * peakPower;
 float fres=.037+.963*pow(1.-saturate(dot(Vb,normal)),5.);
 float oc=.42+.58*smoothstep(-.26,.36,section.y);
 float distanceToRim=section.y-.086*abs(section.z);
 float rim=1.-smoothstep(.86,1.29,distanceToRim);
 // Bright water is a local secondary source. The prefiltered distant sky
 // cannot include the ship's foam, its blue bloom or the moving light.
 float shimmer=.943+.44*detail0.b+.69*pool.g+.087*sin(shineClock*1.26+1.86*section.z);
 float band=exp(-18.*pow(abs(seawards.y+.092+.034*detail0.g),2.));
 vec3 skyBounce=vec3(.131,.229,.334)*(.117+.657*band)*oc;
 vec3 foamBounce=(vec3(.072,.136,.188)+vec3(.019,.277,.714)*foamGlow);
 foamBounce*=max(0.,shimmer)*exp(-max(.0,draft)*2.84)*(1.174-.35*seawards.y);
 vec3 bronze=vec3(.849,.513,.27)*soak*.36*
  (.081+pow(max(.0,dot(seawards,normalize(-beamPath))),11.));
 float facing=smoothstep(.14,.68,length(localNormal.xz));
 float shelter=mix(.81,1.,smoothstep(.23,.55,abs(abs(section.z)-4.38)));
 vec3 wetShell=(skyBounce+foamBounce+bronze)*(.239+wet*.817)*shelter;
 reflectedLight.indirectSpecular+=wetShell*(.022+fres*.74)*(1.31-roughnessFactor)*facing;
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.079,.147,.218)*(.49+wet*.913)*rim;
 reflectedLight.indirectSpecular+=bead*vec3(.021,.0455,.054)*max(0.,shimmer);
`
function install(coat,U,strip){
 coat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{strip:{value:strip},grain:U.spray,shineClock:U.tempo,foamGlow:U.luciferin,beamEye:U.lensAt,beamAxis:U.beamDirection,peakPower:U.power})
   shader.vertexShader=`varying vec3 section; varying vec2 tideLine;
     uniform vec4 strip[${count}];
     `+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       section=position;
       float az=clamp((position.z+11.48)/22.96,0.,.9999999)*${count-1}.;
       int idx=int(floor(az));
       vec4 sideLevel=mix(strip[idx],strip[idx+1],fract(az));
       tideLine=position.x>0.?sideLevel.yw:sideLevel.xz;
     `)
   shader.fragmentShader=hull+shader.fragmentShader.replace('#include <roughnessmap_fragment>',paint).replace('#include <lights_fragment_end>',bounced)
 }
 coat.customProgramCacheKey=()=> 'waterline-3'
}
// Coaming and triangular porthole reflections alter the cabin light
// according to angle. The glazing is spotted with droplets elongated by
// gravity. Droplets modulate the normal, not the whole screen.
function windows(C,U){
 const c=C.glass
 c.opacity=.236
 c.onBeforeCompile=s=>{
  s.uniforms.grain=U.spray;s.uniforms.shineClock=U.tempo;s.uniforms.paneRain=U.weather
  s.vertexShader='varying vec3 pane;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    pane=position;
  `)
  s.fragmentShader='varying vec3 pane; uniform sampler2D grain; uniform float shineClock,paneRain;\n'+clearPane+s.fragmentShader
    .replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec2 surface=vec2((pane.x+pane.z)*.591,pane.y*.696);
     vec3 film=texture2D(grain,surface).rgb-.5;
     vec3 tear=texture2D(grain,surface*vec2(1.32,.242)+vec2(.0,shineClock*.05)).rgb-.5;
     float path=smoothstep(.128,.329,tear.b);
     float droplet=smoothstep(.049,.321,film.b);
     float wet=1.-.96*justWiped(pane,shineClock,paneRain);
     path*=wet;droplet*=wet;film*=wet;
     vec3 prev=normal;
     normal=normalize(normal+vec3(film.rg,.0)*(.086+.484*droplet)+vec3(tear.rg,0.)*path*.248);
     float fr=1.-saturate(dot(prev,normalize(vViewPosition)));
     roughnessFactor=clamp(.148+.066*film.b-.086*path+.163*droplet,.05,.36);
     diffuseColor.a=clamp(.163+.209*droplet+.142*path+.476*pow(fr,3.),.084,.783);
    `)
    .replace('#include <opaque_fragment>',`
     outgoingLight+=vec3(.066,.121,.161)*(.234+.71*path+.476*droplet);
     #include <opaque_fragment>
    `)
 }
 c.customProgramCacheKey=()=> 'wick-glass'
 // Each lamp sits at a different distance from the fine-grained partition.
 C.inside.onBeforeCompile=s=>{
  s.uniforms.shineClock=U.tempo
  s.vertexShader='varying vec3 compartment;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   compartment=position;
  `)
  s.fragmentShader='varying vec3 compartment; uniform float shineClock;\n'+s.fragmentShader
    .replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float k=compartment.z*.657+1.8*compartment.x;
      float station=.5+.5*sin(k*3.175+sin(2.47*k));
      float lamp=.68+.21*station+.174*sin(.6*k-.9)-.038*sin(6.02*shineClock+k);
      vec3 colorShift=mix(vec3(1.,.893,.713),vec3(.824,1.,1.276),station);
      float bridge=smoothstep(4.58,5.33,compartment.y);
      float bar=.13+.09*sin(k+shineClock*.79);
      float glazing=mix(.695+.63*station,1.-.63*exp(-11.*abs(mod(k+.54,1.)-.417)),bridge);
      float softFalloff=1.-.76*exp(-4.31*abs(compartment.y-3.06));
      totalEmissiveRadiance*=lamp*colorShift*glazing*max(.354,softFalloff);
    `)
 }
 C.inside.customProgramCacheKey=()=> 'wick-panel'
 C.warm.onBeforeCompile=s=>{
   s.uniforms.grain=U.spray
   s.vertexShader='varying vec3 woodFrame;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwoodFrame=position;')
   s.fragmentShader='varying vec3 woodFrame;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     vec3 stain=texture2D(grain,woodFrame.zy*vec2(.97,.62)).rgb-.5;
     float louver=sin(woodFrame.z*67.+.634*stain.r);
     float upper=smoothstep(5.,5.73,woodFrame.y);
     vec3 tint=mix(vec3(.68,.784,.82),vec3(1.16,.928,.73),upper);
     totalEmissiveRadiance*=tint*(.71+.19*louver+.31*stain.g)*(.6+.42*sin(woodFrame.z*3.54+woodFrame.y*.371));
     diffuseColor.rgb*=.73+.24*stain.r+.098*louver;
   `)
 }
 C.warm.customProgramCacheKey=()=> 'wick-louver'
}
// Plank runs and caulk are defined in hull metres. The welded shell shares
// an object frame, so this also works in the reflected camera.
function gangways(C,U){
 const mat=C.deck
 mat.onBeforeCompile=s=>{
   s.uniforms.seaGrain=U.spray
   s.uniforms.deckRain=U.weather
   s.uniforms.deckLight=U.lensAt
   s.vertexShader=`
     varying vec3 plank,beacon;
     uniform vec3 deckLight;
   `+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     plank=position;
     beacon=transpose(mat3(modelMatrix))*(deckLight-modelMatrix[3].xyz);
   `)
   s.fragmentShader=`
     varying vec3 plank,beacon;
     uniform sampler2D seaGrain;
     uniform float deckRain;
     float caulk(float x,float halfGap){
       float pixel=max(.0009,.65*fwidth(x));
       return min(1.,halfGap/pixel)*(1.-smoothstep(max(0.,halfGap-pixel),halfGap+pixel,abs(x)));
     }
   `+s.fragmentShader.replace('#include <map_fragment>',`
     float roof=step(7.,plank.y);
     float upper=step(4.7,plank.y)-step(4.96,plank.y);
     float panel=step(4.96,plank.y)-roof;
     float lower=1.-step(2.89,plank.y);
     vec2 p=abs(plank.xz);
     float bay=floor((plank.x+.092)/.184);
     float seed=fract(bay*.618034);
     float run=.092-abs(plank.x-bay*.184);
     float end=mod(plank.z+seed*3.61,3.61)-1.805;
     float gap=max(caulk(run,.0056),caulk(end,.0058));
     vec2 timber=plank.xz*vec2(.809,.229)+vec2(.34*seed,.83*seed);
     vec3 oak=texture2D(map,timber).rgb;
     vec3 weathering=texture2D(seaGrain,plank.xz*.367).rgb-.5;
     float fibres=clamp(.41+2.51*oak.r+.326*seed+weathering.g*.16,.394,1.372);
     float stain=clamp(.42*deckRain+weathering.b+.51*weathering.g+.16*seed,.0,1.);
     vec3 timberTone=mix(vec3(.138,.076,.039),vec3(.069,.055,.039),upper);
     vec3 boards=timberTone*fibres*(1.-.63*gap)*(1.-.291*stain);
     diffuseColor.rgb=mix(boards,vec3(.022,.029,.031)*(1.+weathering.r),roof);
     // Recess under the wheelhouse sill. Salt washes down the jambs;
     // darker oxide is retained just above the lower drip edge.
     vec2 skin=vec2(p.x+.823*plank.z,plank.y-5.414);
     vec3 flake=texture2D(seaGrain,skin*.56).rgb-.5;
     vec3 streak=texture2D(seaGrain,skin*vec2(.677,.047)).rgb-.5;
     float seal=1.-smoothstep(.0,.103,.382-abs(skin.y));
     float rust=smoothstep(.186,.372,streak.b+flake.g*.676+seal*.113);
     vec3 enamel=vec3(.503,.429,.268)*(1.+.48*flake.r-.273*streak.b);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(enamel,vec3(.156,.062,.023),.634*rust)*(1.-.536*seal),panel);
     // Foot sockets, lifebuoys and the coaming sit at fixed positions in this frame.
     vec2 foot=vec2(p.x-2.571,mod(p.y+.57208,1.14417)-.57208);
     vec2 crossFoot=vec2(mod(p.x+.5835,1.217)-.6085,p.y-7.009);
     float fastener=min(length(foot),length(crossFoot));
     float buoy=length((p-vec2(2.616,4.799))*vec2(2.3,1.));
     float cabin=max(p.x-1.806,abs(p.y-4.579)-1.461);
     float joint=min(cabin,length(p)-1.168);
     float socket=1.-smoothstep(.025,.166,fastener);
     float shade=upper*max(.692*socket,max(.63*(1.-smoothstep(.074,.467,buoy)),.76*(1.-smoothstep(-.034,.273,joint))));
     shade=max(shade,lower*.716*(1.-smoothstep(0.,.442,max(p.x-2.113,p.y-6.896))));
     vec3 ray=beacon-plank;
     vec2 slope=ray.xz/max(.01,ray.y);
     vec2 awning=abs(plank.xz+(4.72-plank.y)*slope)-vec2(2.669,7.154);
     float cover=lower*(1.-smoothstep(-.228,.217,max(awning.x,awning.y)));
     float toBridge=(4.579*sign(plank.z)-plank.z)*ray.z/max(.05,ray.z*ray.z);
     vec2 atBridge=abs(plank.xz+clamp(toBridge,0.,.124)*ray.xz);
     float cabinShade=upper*(1.-smoothstep(-.115,.192,max(atBridge.x-1.808,abs(atBridge.y-4.579)-1.46)));
     // Intersect the ray to the lantern with the plane of the nearest rail.
     float h=(2.594*sign(plank.x)-plank.x)*slope.x/max(.0001,slope.x*slope.x);
     float station=plank.z+slope.y*h;
     float post=abs(mod(station+.57208,1.14417)-.57208);
     float ring=abs(length(vec2(abs(station)-4.799,h-.47))-.377);
     float postSilhouette=(1.-smoothstep(.011,.084,post))*(1.-smoothstep(6.811,6.912,abs(station)));
     float shadow=max(postSilhouette,1.-smoothstep(.035,.137,ring));
     shadow*=upper*smoothstep(.0,.092,h)*(1.-smoothstep(.795,.94,h));
     float exposure=(1.-max(.678*cover,.615*cabinShade))*(1.-.762*shadow);
   `).replace('#include <roughnessmap_fragment>',`
     float roughnessFactor=mix(.812-.238*stain+.123*gap+.151*weathering.g,.86+.218*weathering.b,roof+panel);
   `).replace('#include <lights_physical_fragment>',`
     #include <lights_physical_fragment>
     material.specularColor*=1.-.469*stain*(1.-panel);
     material.specularColorBlended=mix(material.specularColor,diffuseColor.rgb,metalnessFactor);
   `).replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace(
     'getSpotLightInfo( spotLight, geometryPosition, directLight );',
     '$&\n directLight.color*=exposure;'
   )).replace('#include <lights_fragment_end>',`
     #include <lights_fragment_end>
     reflectedLight.directSpecular*=(1.-.941*shade)*(.63+.104*stain);
     reflectedLight.directSpecular/=1.+reflectedLight.directSpecular*.215;
     reflectedLight.directDiffuse*=1.-.865*shade;
     reflectedLight.indirectSpecular*=1.-.884*shade;
     reflectedLight.indirectDiffuse*=1.-.815*shade;
   `)
 }
 mat.customProgramCacheKey=()=> 'wick-deck'
}
export function freeboard(vessel,U){
 const {C,g}=vessel
 const strip=Array.from({length:count},()=>new T.Vector4())
 gangways(C,U)
 install(C.plated,U,strip)
 windows(C,U)
 let last=-1,heading=0,swing=0
 function tick(t,dt,weather){
  if(!g.visible)return
  g.updateMatrix()
  const E=g.matrix.elements
  const keep=last>=0&&t>=last&&t-last<.29
  if(!keep)swing=0
  else if(t-last>1e-5){
   const d=t-last
   swing=approach(swing,clamp(angle(g.rotation.y-heading)/d,-.29,.29),8,d)
  }
  heading=g.rotation.y
  last=t
  for(let i=0;i<count;i++){
   const p=strip[i],z=(i/(count-1)-.5)*22.96,d=Math.abs(z)/11.48
   const radius=2.63*(1.-d*d*(.407+.588*d**3.13))
   // The bow and quarter push opposite faces into the stream. Leave the
   // sampled free surface untouched, wetting only the swept side up to a
   // fraction of its lateral stagnation head, in metres.
   const swept=(z+turnPivot)*swing
   const runup=.52*swept*swept/(2*9.80665)*radius/2.63
   for(let s=0;s<2;s++){
     const x=(s*2-1)*radius
     const px=E[0]*x+E[8]*z+E[12],py=E[1]*x+E[9]*z+E[13],pz=E[2]*x+E[10]*z+E[14]
     const y=clamp((level(px,pz,t,weather)-py)/E[5],-1.42,1.828)
     const wet=y+((s*2-1)*swept>0?runup:0)
     const trail=keep?Math.max(p.getComponent(2+s)-.231*dt,wet):wet
     p.setComponent(s,y);p.setComponent(2+s,trail)
   }
  }
 }
 return {tick,reset(){last=-1},strip}
}