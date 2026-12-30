import * as T from 'three'
import {clamp,ease,lerp,prng,TAU} from './mechanism.js'

// Stations are arc lengths in metres, increasing from rostrum towards flukes.
// The live animal faces +Z. Profiles use monotone cubics to keep edge
// landmarks (including the narrow central notch) between measured knots.
export const step=.3,mid=20,segments=49
export function profile(k,x,c=1) {
 let i=1
 while(i<k.length-1&&x>k[i][0])i++
 const a=k[i-1],b=k[i],p=k[i-2],q=k[i+1]
 const d=b[0]-a[0],f=clamp((x-a[0])/d),g=1-f
 const m=(b[c]-a[c])/d
 const l=p?(a[c]-p[c])/(a[0]-p[0]):m
 const r=q?(q[c]-b[c])/(q[0]-b[0]):m
 const da=l*m>0?2*m*l/(m+l):0,db=r*m>0?2*m*r/(m+r):0
 return lerp(a[c],b[c],f*f*(1+2*g))+d*f*g*(g*da-f*db)
}
const trunk=[
 // station, half breadth, dorsal height, ventral height
 [-5.89,.006,.003,.004],[-5.85,.294,.11,.132],[-5.73,.503,.261,.331],
 [-5.5,.678,.354,.464],[-5.09,.846,.424,.613],[-4.25,1.016,.621,.774],
 [-3.46,1.13,.887,.953],[-2.91,1.19,1.117,1.067],[-2.48,1.225,1.195,1.119],
 [-2.03,1.289,1.134,1.19],[-1.021,1.372,1.16,1.273],[.163,1.331,1.194,1.261],
 [1.019,1.193,1.109,1.138],[2.04,.961,.928,.98],[2.57,.836,.891,.874],
 [2.96,.748,.93,.811],[3.31,.678,.874,.763],[3.84,.59,.712,.686],
 [4.81,.414,.572,.589],[5.51,.3,.513,.489],[5.965,.276,.431,.396],
 [6.42,.29,.348,.285],[6.79,.295,.238,.151],[7.071,.186,.126,.08],[7.232,.017,.034,.028]
]
// The fin is a displacement of the dorsal meridian itself. The slender
// recurved point sweeps aft higher up, above a much longer fleshy hump.
const fin=[[1.97,0],[2.406,.112],[2.637,.213],[2.798,.348],[2.927,.602],
 [3.027,.844],[3.121,.965],[3.184,1],[3.224,.889],[3.263,.562],
 [3.341,.296],[3.574,.172],[4.113,.049],[4.46,0]]
function dorsal(s,v){
 const rise=profile(fin,s)
 const stem=gauss((s-3.091)/.33)
 const saddle=gauss(v.x/(.21+.043*stem))
 const spine=gauss(v.x/(.061+.064*stem))
 const blade=rise*((1-.88*stem)*saddle+.88*stem*spine)
 const recurved=ease((blade-.517)/.483)
 v.x-=.055*blade*blade
 v.y+=.514*blade
 v.z+=.168*recurved+.056*blade
 return 1-.103*blade+.048*recurved
}
const leading=[[0,5.405],[.079,5.778],[.151,6.079],[.251,6.241],[.398,6.373],[.544,6.457],
 [.71,6.59],[.82,6.801],[.93,7.194],[.978,7.56],[1,8.152]]
const trailing=[[0,7.209],[.023,7.46],[.049,7.611],[.125,7.68],[.26,7.72],[.49,7.821],
 [.62,7.87],[.78,7.85],[.91,7.961],[.978,8.103],[1,8.152]]
const foil=[[0,.359],[.081,.286],[.16,.189],[.334,.143],[.551,.119],[.72,.092],[.897,.057],[1,.001]]
const bumps=[[0,-4.21,11,.031],[.455,-4.1,10,.051],[.84,-4.36,12,.068]]
const gauss=x=>Math.exp(-x*x)
const width=d=>d<0?2.685:2.577
export const joint=38
const count=segments-joint+1
export const branch=d=>segments+1-joint+(d>0?count:0)
export const flexWeight=u=>ease((u-.056)/1.022)
export function edge(d,u) {
 return profile(leading,u)+d*(.14*u*u-.022*Math.sin(u*TAU))
}
function scallop(u,d){
 const v=u+.021*Math.sin(17*u)+.009*Math.cos(41*u+d)
 const minor=.012*Math.cos(v*78+d)+.008*Math.cos(366*v+d)+.014*Math.sin(u*146-d)
 const injury=d>0?.135*gauss((u-.635)/.019)+.041*gauss((u-.55)/.013):.091*gauss((u-.281)/.018)+.069*gauss((u-.374)/.009)
 return (minor-injury)*ease(u/.037)*ease((1-u)/.051)
}
function lip(d,u){return profile(trailing,u)+d*.14*u*u}
function camber(d,u,v) {
 return .098*Math.sin(u*4.222)-.119*u*u + d*(.081*u+.073*u*u*u)
  +(-.126*v*v*(.84+.16*u)+v*v*v*(.049*Math.sin(11.2*u+d)+.011*Math.cos(u*24.21+d)))*ease((1-u)*10.)
}
export function flipperPoint(d,u,v,out){
 // Old nicks affect the trailing margin, not the entire waterfoil.
 const s=lerp(edge(d,u),lip(d,u),v)+scallop(u,d)*v**8
 return out.set(d*u*width(d),camber(d,u,v),s)
}
export function breadth(s){return profile(trunk,s)}
export function height(s){return profile(trunk,s,2)}
function skin(s,a,out){
 const c=Math.cos(a),x=Math.sin(a)
 const nose=ease((s+5.92)/.496)*ease((-s-2.01)/.844)
 const chin=ease((s+5.858)/.641)*ease((1.27-s)/2.77)
 const ventral=chin*ease((-c-.041)/.259)
 const cranium=gauss((s+2.459)/.525)*ease((c-.45)/.393)
 const lip=gauss((c-(.199-.088*nose))/.043)*nose
 const throat=.013*(Math.cos(a*46+s*.078)+.182*Math.cos(a*92))*ventral
 const keel=.064*ease((s-3.15)/2.097)*ease((7.28-s)/.635)*Math.pow(Math.abs(c),16)
 const crest=.048*gauss(x/.202)*nose*ease(c*3.5)
 const nostril=gauss((Math.abs(x)-.089)/.038)*gauss((s+2.431)/.195)
 const shield=.096*cranium*(gauss((s+2.743)/.151)+.321*gauss((Math.abs(x)-.196)/.052))
 const r=1+throat-.052*lip
 const head=.098*nose*x*x*c
 const y=c*(c>=0?height(s):profile(trunk,s,3))*r+head+crest+shield-.059*nostril+c*keel
 const w=profile(trunk,s)*(1+.087*nostril*cranium)
 const side=x*w*r*(1+.096*nose*c*c)
 out.set(side,y,s)
 return 1-.85*lip-.715*nostril
}

// One skinned mesh, one material. Primitive seams stay closed under bending.
// The pigment coordinates travel with the unbent skin, including in replays.
export function animal(U,lite){
 const random=prng(8934)
 const xyz=[],id=[],amount=[],tris=[],paint=[]
 const v=new T.Vector3(),p=new T.Vector3()
 function point(x,y,s,zone,a,b,anchor=s,dorsal=0){
   const i=clamp(mid+anchor/step,0,segments-1),j=Math.floor(i)
   xyz.push(x,y,-s)
   const f=i-j
   const flex=zone===2||zone===3&&s>7.028
   const w=flex?flexWeight(Math.abs(x)/width(Math.sign(x))):0
   const k=flex?j+branch(Math.sign(x)):0
   id.push(j,j+1,k,k+1)
   amount.push((1-f)*(1-w),f*(1-w),(1-f)*w,f*w)
   paint.push(zone,a,b,dorsal)
 }
 function ring(n,m,make,flip=false){
  const k=xyz.length/3
  for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
   make(i/n,TAU*j/m)
   if(i<n){
    const a=k+i*m+j,b=k+i*m+(j+1)%m
    if(flip)tris.push(a,a+m,b,b,a+m,b+m)
    else tris.push(a,b,a+m,b,b+m,a+m)
   }
  }
 }
 function knob(center,rx,ry,radius,shade,scale=1){
  const {x,y,z}=center
  ring(Math.round((lite?3:5)*scale),Math.round((lite?5:8)*scale),(u,a)=>{
   const t=Math.PI*(u-.5),w=Math.cos(t)
   point(x+Math.sin(a)*rx*w,y+Math.cos(a)*ry*w,z+Math.sin(t)*radius,3,shade,0)
  })
 }
 // Sample follicles as smooth displacements of the head, never as balls
 // sitting on top of it. Concentrate the ring budget on the rostrum.
 const roots=[]
 const shells=prng(461)
 for(const [angle,s0,n,a0] of bumps){
   for(const d of angle?[-1,1]:[1])for(let i=0;i<n;i++){
    const s=s0+(i/(n-1)-.5)*2.53+(random()-.5)*.171
    const a=d*angle+(random()-.5)*.119
    skin(s,a,p)
    const w=(.051+a0*.57)*(.679+random()*.691)
    const rise=w*(.578+random()*.382)
    roots.push({s,x:p.x,y:p.y,w,rise})
    if(shells()<.312){
     for(let j=0;j<(lite?2:5);j++){
      const r=.012+shells()*.017
      const dx=w*(shells()-.5)*1.016,dz=w*(shells()-.5)*1.138
      const h=rise*Math.exp(-(.86*dx*dx+.63*dz*dz)/(w*w))
      v.copy(p)
      v.x+=h*Math.sin(a)+dx*Math.cos(a)
      v.y+=h*Math.cos(a)-dx*Math.sin(a)-.011
      v.z+=dz
      knob(v,r,r*.84,r,.103+.227*shells())
     }
    }
   }
 }
 const trunkBase=xyz.length/3,around=lite?60:92
 const longitudinal=lite?145:213
 ring(longitudinal,around,(u,a)=>{
   const s=u<.43?lerp(-5.89,-2.016,u/.43):
    u<.638?lerp(-2.016,2.176,(u-.43)/.208):
    u<.866?lerp(2.176,3.666,(u-.638)/.228):lerp(3.666,5.4,(u-.866)/.134)
   const cap=ease((s-1.37)/1.06)*ease((4.972-s)/1.1)
   a-=(.296*ease((-s-1.049)/1.036)+.697*cap)*Math.sin(a)
   let shade=skin(s,a,v)
   if(s>1.97&&s<4.46&&Math.cos(a)>.04)shade*=dorsal(s,v)
   if(s< -2.399&&Math.cos(a)>.147){
    let h=0
    for(const root of roots){
      if(Math.abs(s-root.s)>.327)continue
      const dist=(v.x-root.x)**2+(v.y-root.y)**2+.631*(s-root.s)**2
      if(dist<.093)h+=root.rise*Math.exp(-dist/(root.w*root.w))
    }
    v.x+=Math.sin(a)*h
    v.y+=Math.cos(a)*h
    shade*=1-2.57*h
   }
   point(v.x,v.y,v.z,0,shade,Math.cos(a))
 })
 const prow=xyz.length/3
 point(0,0,-5.894,0,.84,0)
 for(let i=0;i<around;i++)tris.push(prow,trunkBase+(i+1)%around,trunkBase+i)
 // Fine ridges on either side of the double blowhole.
 for(const d of [-1,1]){
   ring(lite?10:18,lite?8:14,(u,a)=>{
    const s=-2.671+.407*u,w=Math.sin(Math.PI*u)**.59
    const x=d*(.084+.078*u-.017*Math.sin(u*4.1))+.046*Math.sin(a)*w
    const h=height(s)+.091*gauss((s+2.743)/.15)
    point(x,h-.012+.019*Math.cos(a)*w,s,3,.087,0)
   })
 }
 for(const d of [-1,1]){
   skin(-2.211,d*1.664,v);knob(v,.049,.067,.127,.01,1.68)
   v.x+=d*.033
   knob(v,.036,.033,.042,.004,1.65)
 }
 // Long, narrow, nodular pectoral flippers. The left is held further out.
 for(const d of [-1,1]){
   ring(lite?37:56,lite?14:19,(u,a)=>{
    const w=Math.sin(u*Math.PI)**.541,c=Math.cos(a)
    const chord=(.526+.178*(1-u))*w+.245*(1-u)**7
    const bumps=.085*Math.sin(92*u+.48*Math.sin(u*7))*Math.max(c,0)**4*w
    const x=d*(1.047+u*(2.731-.247*d)+.132*w-.242*c*w)
    const y=-.367-u*(1.25+.37*d)-.41*w+.129*w*Math.sin(a)
    const s=-1.625+u*2.827+u*u*.419-(chord+bumps)*c
    point(x,y,s,4,u,c,-1.53+.54*u)
   },d>0)
 }
 // The peduncle ends in a fork, not in a stack of separate overlapping
 // hulls. Four quarter-surfaces share every edge index with their
 // neighbours, including the ventral Y and both fluke shoulders.
 const split=.206,radial=around/4,root=trunkBase+longitudinal*around
 const across=lite?70:112,foilRings=lite?18:26,half=foilRings/2
 const round=lite?8:12,rows=round+half
 const centre=[[],[]],margins=[]
 for(const d of [-1,1]){
   const outer=xyz.length/3,hinge=width(d)*split
   ring(across-1,foilRings,(u,a)=>{
    u=lerp(split,1,u*(across-1)/across)
    const t=.5-.5*Math.cos(a)
    flipperPoint(d,u,t,v)
    const h=profile(foil,u)*(1-.437*t)*Math.sin(a)
    point(v.x,v.y+h,v.z,2,d*u,t,v.z,Math.sin(a))
   },d>0)
   const apex=xyz.length/3
   flipperPoint(d,1,.56,v)
   point(v.x,v.y,v.z,2,d,.56)
   margins.push(outer)
   for(let j=0;j<foilRings;j++){
     const a=apex-foilRings+j,b=apex-foilRings+(j+1)%foilRings
     if(d>0)tris.push(b,a,apex)
     else tris.push(a,b,apex)
   }
   const rim=[],rear=[]
   for(const side of [1,-1]){
    const spine=centre[side>0?0:1],grid=[],forward=d*side>0
    for(let i=0;i<=rows;i++){
     const branch=clamp(i/round),arc=Math.max(0,i-round)*Math.PI/half
     const t=.5-.5*Math.cos(arc),chord=arc/Math.PI
     const w=.53*t+.47*chord
     const f=lerp(5.4,6.052,branch)+w*1.157
     const fork=lerp(5.4,edge(d,split),1-(1-branch)**1.51)
     const girth=profile(trunk,f,side>0?2:3)
     const narrow=ease((7.209-f)/.257)
     const start=breadth(5.4)-.043*branch
     const span=lerp(start,hinge,Math.pow(branch,3.71))
     const axis=lerp(fork,lip(d,split),t)+scallop(split,d)*t**8
     const rib=profile(foil,split)*(1-.437*t)*Math.sin(arc)
     const line=[]
     grid.push(line)
     for(let j=0;j<=radial;j++){
      const base=(side>0?0:2*radial)+d*side*j
      const a=j/radial
      const c=Math.cos(a*Math.PI*.5)
      let index
      if(!i)index=root+(base+around)%around
      else if(!j&&(d>0||i===rows&&side<0)){
       index=i===rows?centre[0][i]:spine[i]
      }else if(j===radial&&i>=round)index=outer+((i-round)*side+foilRings)%foilRings
      else if(j===radial&&side<0)index=rim[i]
      else if(i===rows&&side<0)index=rear[j]
      else{
       const x=span*lerp(Math.sin(a*Math.PI*.5),a,ease((branch-.123)/.877))
       const u=split*a
       const notch=lip(d,u)+scallop(u,d)
       const bend=notch-lerp(7.209,lip(d,split)+scallop(split,d),a*a)
       const s=lerp(f,axis,a*a)+bend*t**3
       const centreY=.5*(camber(-1,0,t)+camber(1,0,t))
       const cam=lerp(centreY,camber(d,u,t),a)*ease(branch)
       const keel=.064*ease((7.28-f)/.635)*c**17
       const y=cam+side*((girth*c**(1+.643*ease(branch))+keel)*narrow+rib*(1-c*c))
       const face=side*lerp(c,Math.sin(arc),a)
       index=xyz.length/3
       point(d*x,y,s,2,d*u,t,s,face)
      }
      if(!j)spine[i]=index
      if(j===radial)rim[i]=index
      if(i===rows)rear[j]=index
      line[j]=index
      if(i&&j){
       const A=grid[i-1][j-1],B=grid[i-1][j],C=line[j-1]
       if(forward)tris.push(A,B,C,B,index,C)
       else tris.push(A,C,B,B,C,index)
      }
     }
    }
   }
   for(let i=0;i<(lite?18:44);i++){
    const u=.222+random()*.542
    // Mount each individual epibiont in the living trailing lip rather
    // than positioning it on an uncut analytical chord.
    const j=Math.floor((u-split)*across/(1-split))
    const edgeVertex=outer+foilRings*j+half
    p.set(xyz[edgeVertex*3],xyz[edgeVertex*3+1],-xyz[edgeVertex*3+2])
    const r=(.007+random()**2*.019)
    p.z-=r*.27
    knob(p,r*1.37,r*.9,r,.13+.27*random())
   }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(id,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(amount,4))
 geometry.setAttribute('traits',new T.Float32BufferAttribute(paint,4))
 geometry.setIndex(tris)
 geometry.computeVertexNormals()
 const body=new T.SkinnedMesh(geometry,hide(U,lite))
 body.name='座头鲸 · 石榴缺口'
 body.castShadow=true;body.receiveShadow=true;body.frustumCulled=false
 const bones=Array.from({length:segments+1},(_,i)=>{
   const bone=new T.Bone()
   bone.position.z=(mid-i)*step
   body.add(bone)
   return bone
 })
 // Auxiliary wing bones bend only the distal foils, independently on
 // each side. The same skin indices are used by the shadow renderer.
 for(let d=-1;d<=1;d+=2)for(let i=joint;i<=segments;i++){
   const bone=new T.Bone()
   bone.position.copy(bones[i].position)
   body.add(bone)
   bones.push(bone)
 }
 const skeleton=new T.Skeleton(bones,bones.map(b=>new T.Matrix4().makeTranslation(0,0,-b.position.z)))
 body.bind(skeleton,new T.Matrix4())
 // Bake a handful of rim attachments once into weighted bone-local
 // coordinates. The solver reads the very same pair of indexed vertices
 // as the visible margin, even when a tooth is smaller than one pixel.
 const scratch=new T.Vector3()
 function moisten(d,u,t){
   const k=clamp((u-split)/(1-split))*across
   const records=[],offset=margins[d>0?1:0]
   for(let i=Math.floor(k);i<=Math.ceil(k);i++){
    const vertex=offset+i*foilRings+(i===across?0:half*t)
    const mix=1-Math.abs(k-i)
    for(let c=0;c<4;c++){
     const bone=id[vertex*4+c],w=amount[vertex*4+c]*mix
     if(w<.00000001)continue
     let entry=records.find(e=>e.bone===bone)
     if(!entry){
       entry={bone,scale:0,v:new T.Vector3()};records.push(entry)
     }
     const segment=bone>segments?bone-branch(d):bone
     entry.v.x+=w*xyz[vertex*3]
     entry.v.y+=w*xyz[vertex*3+1]
     entry.v.z+=w*(xyz[vertex*3+2]+(segment-mid)*step)
     entry.scale+=w
    }
   }
   return sampleEdge(body,bones,scratch,records)
 }
 return {body,bones,moisten}
}

// Kept at module scope so the live sampler cannot retain the temporary
// JS vertex and index arrays created during the geometry build.
function sampleEdge(body,bones,scratch,records){
 return out=>{
  out.set(0,0,0)
  for(let j=0;j<records.length;j++){
   const e=records[j],b=bones[e.bone]
   out.add(scratch.copy(e.v).applyQuaternion(b.quaternion)).addScaledVector(b.position,e.scale)
  }
  return out.applyQuaternion(body.quaternion).add(body.position)
 }
}

function hide(U,lite){
 const material=new T.MeshPhysicalMaterial({
  color:0xffffff,roughness:.323,envMapIntensity:1.183,clearcoat:lite?0:.628,clearcoatRoughness:.251,
  specularIntensity:.81
 })
 material.onBeforeCompile=shader=>{
  shader.uniforms.cellular=U.spray
  shader.uniforms.waveTime=U.tempo
  shader.uniforms.morning=U.sunrise??{value:0}
  shader.uniforms.waterline={value:material.userData.waterline}
  shader.uniforms.dive=material.userData.dive
  const pass='varying vec4 fol; varying vec3 hideP,skinWorld;\n'
  shader.vertexShader='attribute vec4 traits;\n'+pass+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    fol=traits;hideP=position;
  `).replace('#include <project_vertex>',`
    #include <project_vertex>
    skinWorld=(modelMatrix*vec4(transformed,1.)).xyz;
  `)
  shader.fragmentShader='uniform sampler2D cellular; uniform float waveTime,dive,morning; uniform vec4 waterline;\n'+pass+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    // Dark epidermis, mottled pigment, and short hairline scratches. Surface
    // coordinates remain attached in the original rest space during dives.
    vec2 stretch=hideP.xz+hideP.y*vec2(.417,.293);
    vec3 broad=texture2D(cellular,stretch*.313).rgb-.5;
    vec3 fine=texture2D(cellular,stretch*vec2(2.45,1.76)+.13*broad.xy).rgb-.5;
    float specks=texture2D(cellular,stretch*vec2(4.83,1.02)+.014*fine.xy).r-.5;
    float fleck=clamp(.157+1.33*fine.g+1.8*broad.b+.44*specks,0.,1.);
    // Broken rivulets follow the changing surface normal. They alter
    // roughness and refraction, without replacing the pigment pattern.
    float onWing=1.-step(.49,abs(fol.x-2.));
    vec2 sheet=mix(vec2(hideP.z,hideP.y),vec2(hideP.x,-hideP.z),onWing);
    vec2 stream=sheet*vec2(1.016,.133)+vec2(.037*broad.g,.074*waveTime);
    vec3 runnel=texture2D(cellular,stream).rgb-.5;
    float vein=smoothstep(.054,.196,runnel.g+.43*runnel.b+.116*fine.g);
    // Filaments still on the skin. At an upright angle gravity carries
    // the film along the chord towards the lower edge. The capillary
    // breaks are wider near the notches than over the ridged peduncle.
    float liberated=smoothstep(8.183,8.861,dive)*(1.-smoothstep(9.33,11.67,dive));
    float drain=liberated*onWing;
    vec2 trail=vec2(hideP.x+.046*broad.g+.016*fine.b,-hideP.z+.572*dive);
    vec3 sluice=texture2D(cellular,trail*vec2(2.977,.252)).rgb-.5;
    float line=smoothstep(.071,.239,sluice.b+.614*sluice.r+.136*specks);
    float glaze=drain*(.311+.689*vein)*line;
    float white=0.;
    float pigment=.031;
    float scar=0.;
    float hue=broad.g+.127*fine.r;
    if(fol.x<.5){
      pigment*=fol.y;
      white=(1.-smoothstep(-.827,-.624,fol.z+.275*hue))*smoothstep(-2.3,-.55,hideP.z);

      scar=.018*smoothstep(.14,.36,broad.b+.136*specks)*smoothstep(.59,.68,abs(fol.z));
      // Old dorsal rake marks cross the grain on the port shoulder.
      vec2 spot=hideP.xz-vec2(-.617,-.632);
      float cuts=spot.x-.45*spot.y+.341*spot.y*spot.y+.024*broad.y+.013*fine.b;
      float strokes=1.-smoothstep(.001,.011,abs(fract(cuts*20.5)-.5)/20.5);
      scar+=.105*strokes*(1.-smoothstep(.094,.137,abs(cuts)))*(1.-smoothstep(.035,.146,abs(spot.y-.081*cuts)))*step(.59,fol.z);
      float finBase=smoothstep(1.053,1.409,hideP.y)*(1.-smoothstep(.14,.63,abs(hideP.z+3.248)));
      scar+=finBase*.083*smoothstep(.061,.297,broad.b+.211*fine.y);
    }else if(fol.x<2.5){
      // The two wings carry a single individual ID. Do not mirror the mask.
      float u=abs(fol.y),v=fol.z,s=sign(fol.y);
      float grain=dot(broad,vec3(.169,.239,.183))+dot(fine,vec3(.082,.046,.064));
      float distorted=u+.071*sin(v*4.28+2.67*u+s)+.019*sin(v*8.37+17.9*fol.y)+grain*.284;
      float margin=abs(u-.493)*.161+.084+.029*sin(19.*fol.y+s*1.74);
      float central=.121+.167*(1.-v)+.063*sin(5.*v+s);
      float trailing=.948-.024*sin(18.1*u)-.085*sin(7.2*u+s*1.63)-.16*pow(abs(sin(29.3*distorted)),12.);
      float outer=.811+.117*v+.028*sin(v*11.63);
      float inner=smoothstep(central-.019,central+.012,u+grain*.843);
      float edge=1.-smoothstep(outer-.021,outer+.012,u+.471*grain);
      float mask=inner*edge*smoothstep(margin-.02,margin+.01,v+grain)*(1.-smoothstep(trailing-.034,trailing+.011,v+.579*grain));
      float notch=length((vec2(fol.y,v)-vec2(.462,.503))*vec2(1.55,.788));
      float black=1.-smoothstep(.032,.066,notch+grain*.44);
      float smallSpots=smoothstep(.171,.282,fine.b+broad.x*.33+specks*.61);
      float underside=1.-smoothstep(-.214,.024,fol.w);
      white=mask*underside*(1.-.99*black)*(1.-.79*smallSpots);
      float trailingRim=smoothstep(.934,.991,v+grain*.252);
      scar=.13*trailingRim*(.078+fleck)+.041*smoothstep(.133,.281,broad.r+.37*fine.b);
    }else if(fol.x<3.5){
      pigment=fol.y;
    }else{
      white=.915*smoothstep(.021,.186,fol.y+.31*hue);
    }
    vec3 charcoal=vec3(.952,1.041,1.104)*(pigment*max(.61,1.+.81*broad.g+.45*fine.g+.29*specks+.181*vein)+scar);
    vec3 chalk=vec3(.683,.699,.656)*(.839+.227*fleck+.267*broad.b);
    float dapple=smoothstep(.042,.244,runnel.g+.36*specks+.369*fine.r);
    chalk*=mix(vec3(1.),vec3(.78,.77,.716),dapple*.47);
    diffuseColor.rgb=mix(charcoal,chalk,white)*(1.-.183*glaze);
    // The final film creeps up the stalk while the surrounding collar
    // breaks into spray. Use the same waterline as the splash emitters.
    float rise=skinWorld.y-waterline.y-.061-.134*broad.g-.192*fine.b-.102*runnel.g;
    float capillary=(1.-smoothstep(.008,.136,abs(rise)))*smoothstep(9.087,9.701,dive)*(1.-smoothstep(11.542,12.304,dive));
    capillary*=1.-smoothstep(.373,.879,distance(skinWorld.xz,waterline.xz));
    diffuseColor.rgb+=vec3(.261,.349,.41)*capillary*(.388+.811*fleck);
  `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.287+.102*fine.g+.128*broad.g+.049*fleck+.036*white-.073*vein-.128*glaze,.129,.471);
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 tangentX=dFdx(-vViewPosition),tangentY=dFdy(-vViewPosition);
    float film=glaze*.00191+.000277*specks+.000419*vein;
    vec3 B=cross(tangentY,normal),T=cross(normal,tangentX);
    float area=dot(B,tangentX);
    vec3 bend=(B*dFdx(film)+T*dFdy(film))*sign(area)/max(.0000001,abs(area));
    normal=normalize(normal+(.031*fine.xyz+.034*broad.yzx+.044*runnel.xyz*vein)
      -bend*inversesqrt(1.+6.213*dot(bend,bend)));
  `).replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    // A low, warm reflection off the sunrise water. The ocean isn't part
    // of the environment probe, so a downward-facing lobe misses this fill.
    vec3 worldN=inverseTransformDirection(normal,viewMatrix);
    float waterBounce=(.227+.773*max(0.,-worldN.y+.071))*morning;
    reflectedLight.indirectDiffuse+=vec3(.093,.079,.058)*diffuseColor.rgb*waterBounce;
    float edgeGlint=pow(1.-max(.0,dot(normal,normalize(vViewPosition))),3.);
    reflectedLight.indirectSpecular+=morning*(.005+.247*glaze)*(.039+.961*edgeGlint)*vec3(1.,.773,.541);
  `)
 }
 return material
}
