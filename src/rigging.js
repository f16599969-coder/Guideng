import * as T from 'three'

// Thin standing rigging. A six-sided tube can cross a pixel between two
// sample centres, especially with MSAA disabled. Keep a continuous spine
// in metres and integrate the projected diameter over a pixel instead.
// All stays, lifts and falls live in a single indexed draw.
// A pendulum wiper parks to port. This same clock drives the blade and
// the wet fan on both wheelhouses. The final quarter is the park dwell.
export const wiperClock=`
float wipePhase(float t,float lane){return fract((t+.054*lane)*.4287);}
float wipeTravel(float rain){return .681*smoothstep(.526,.626,rain);}
float wipeAngle(float phase,float travel){
 return -.34+.5*travel*(1.-cos(6.2831853*min(1.,phase/.756)));
}
`
export const clearPane=wiperClock+`
float justWiped(vec3 p,float t,float rain){
 float z=abs(p.z);
 if(p.y>6.85||p.y<5.8||z<5.861||z>6.095||abs(p.x)>1.629||rain<=.526)return 0.;
 float along=(6.847-p.y)/.989214;
 float x=-sign(p.z)*p.x;
 float lane=floor(x/.814);
 vec2 d=vec2(x-(.814*lane+.406),along);
 float r=length(d);
 float travel=wipeTravel(rain);
 float a=atan(d.x,max(.001,d.y))+.34;
 float bounds=smoothstep(.212,.248,r)*(1.-smoothstep(.907,.945,r));
 float width=smoothstep(-.023,.024,a)*(1.-smoothstep(travel-.023,travel+.024,a));
 float pass=acos(clamp(1.-2.*a/max(.001,travel),-1.,1.))*.120321;
 float phase=wipePhase(t,lane);
 float age=min(fract(phase-pass),fract(phase-(.756-pass)));
 return bounds*width*(.31+.69*exp(-3.28*age))*smoothstep(.0,.18,travel);
}
`
const vertex=wiperClock+`
uniform vec2 viewport;
uniform vec3 gust;
uniform float weather;
attribute vec3 axis;
attribute vec4 lay;
varying vec4 cable,reflection;
uniform vec4 sun;
uniform vec3 tint;
varying float fogRange;
void main(){
  vec3 p=position;
  // The centre of each moving span drifts with the same gust that drives
  // the pennant. A zero envelope on both ends pins it to the shackle.
  vec3 along=axis;
  if(lay.z<0.){
    float angle=wipeAngle(wipePhase(gust.z,lay.w),wipeTravel(weather));
    float down=cos(angle);
    along=vec3(axis.x*sin(angle),-.989214*down,axis.x*.146471*down);
    p+=along*uv.y;
  }else if(lay.z>0.){
    float t=gust.z+lay.w;
    float sway=.54+.251*sin(t*1.97+uv.y*.37)+.163*sin(t*3.64-uv.y*.83);
    p.xz+=gust.xy*(sway*lay.z);
  }
  vec4 eye=modelViewMatrix*vec4(p,1.);
  vec4 here=projectionMatrix*eye;
  vec3 tangent=normalize(mat3(modelViewMatrix)*along);
  vec4 slope=projectionMatrix*vec4(tangent,0.);
  vec3 towards=normalize(-eye.xyz);
  vec3 binormal=cross(towards,tangent);
  binormal*=inversesqrt(max(.000001,dot(binormal,binormal)));
  vec3 crown=cross(tangent,binormal);
  vec3 incident=mat3(viewMatrix)*sun.xyz,halfway=incident+towards;
  halfway*=inversesqrt(max(.000001,dot(halfway,halfway)));
  reflection=vec4(dot(binormal,incident),dot(crown,incident),
                   dot(binormal,halfway),dot(crown,halfway));
  vec2 delta=(slope.xy*here.w-here.xy*slope.w)*viewport;
  vec2 side=vec2(-delta.y,delta.x)*inversesqrt(max(.0000001,dot(delta,delta)));
  float halfWidth=lay.x*projectionMatrix[1][1]*viewport.y*.5/max(.04,here.w);
  float outwards=uv.x*(max(.52,halfWidth)+1.03);
  here.xy+=2.*side*outwards*here.w/viewport;
  gl_Position=here;
  fogRange=max(.0,-eye.z);
  cable=vec4(outwards,halfWidth,uv.y,lay.y);
}`
const fragment=`
uniform vec4 air;
varying vec4 cable,reflection;
uniform vec4 sun;
uniform vec3 tint;
varying float fogRange;
void main(){
  float edge=cable.x,radius=cable.y;
  float width=max(.562,radius);
  float amount=clamp(width+.5-abs(edge),0.,1.);
  float coverage=amount*min(1.,2.021*radius+.053);
  float across=clamp(edge/width,-1.,1.);
  float winding=cable.z*208.+across*1.426;
  float thread=sin(winding)*(1.-smoothstep(.273,2.58,fwidth(winding)));
  if(coverage<.008)discard;
  float top=sqrt(max(0.,1.-across*across));
  vec2 profile=vec2(across,top);
  float wrap=max(.0,dot(profile,reflection.xy));
  float rim=max(.0,dot(profile,reflection.zw));
  float hemp=cable.w;
  vec3 strand=mix(vec3(.012,.016,.021),vec3(.068,.04,.021),hemp);
  vec3 sheen=mix(vec3(.087,.109,.138),vec3(.046,.028,.012),hemp);
  strand*=.687+.216*top+.167*thread;
  strand*=.741+.371*tint*(sun.w*wrap);
  strand+=tint*sheen*(sun.w*pow(rim,17.))*smoothstep(.497,1.64,radius);
  float haze=air.w*fogRange;
  strand=mix(air.rgb,strand,exp(-haze*haze));
  gl_FragColor=vec4(strand,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*coverage,1.-coverage);
}`

export function rigging(parent){
 const position=[],uv=[],axis=[],lay=[],index=[]
 function span(points,radius,hemp=0,drift=0,segments=1){
   const line=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
   const samples=line.getPoints(segments)
   const slope=new T.Vector3(),first=position.length/3
   const offset=first*1.713
   let length=0
   for(let i=0;i<=segments;i++){
     const point=samples[i]
     if(i>0)length+=point.distanceTo(samples[i-1])
     slope.subVectors(samples[Math.min(i+1,segments)],samples[Math.max(i-1,0)]).normalize()
     const u=i/segments,flex=4*u*(1-u)*drift
     for(const side of [-1,1]){
       position.push(point.x,point.y,point.z)
       axis.push(slope.x,slope.y,slope.z)
       uv.push(side,length)
       lay.push(radius,hemp,flex,offset)
     }
     if(i>0){
       const j=first+2*i
       index.push(j-2,j-1,j,j,j-1,j+1)
     }
   }
 }
 // Both wheelhouses have the same sloping glazing. In a wiper vertex,
 // position is its fixed pivot and uv.y is the distance from that pivot.
 function wiper(station,lane,x,y,z){
   for(const [start,end,radius,dz] of [[0,.59,.011,.126],[.23,.929,.013,.095],[.534,.629,.021,.111]]){
     const first=position.length/3
     for(const d of [start,end])for(const side of [-1,1]){
       position.push(-station*x,4.873+y,station*(4.579-z+dz))
       axis.push(-station,0,0)
       uv.push(side,d)
       lay.push(radius,0,-1,lane)
     }
     index.push(first,first+1,first+2,first+2,first+1,first+3)
   }
 }
 function finish(){
  const geometry=new T.BufferGeometry()
  for(const [name,data,n] of [['position',position,3],['axis',axis,3],['uv',uv,2],['lay',lay,4]]){
   geometry.setAttribute(name,new T.Float32BufferAttribute(data,n))
  }
  geometry.setIndex(index)
  const gust=new T.Vector3(),viewport=new T.Vector2(1,1),air=new T.Vector4(.03,.07,.12,.00421)
  const sun=new T.Vector4(.36,.46,-.78,1.35),tint=new T.Color(0xd3e8ff)
  let keyLight
  const m=new T.ShaderMaterial({
   name:'Tarred stays and running rigging',transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   // RGB uses premultiplied reflected radiance and transmitted sky.
   // Alpha is the uncovered portion of the pixel, used by fogBeam.
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.SrcAlphaFactor,
   blendEquationAlpha:T.MinEquation,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
   uniforms:{weather:{value:1},sun:{value:sun},tint:{value:tint},viewport:{value:viewport},air:{value:air},gust:{value:gust}},
   vertexShader:vertex,fragmentShader:fragment
  })
  const mesh=new T.Mesh(geometry,m)
  mesh.name='Rigging'
  mesh.renderOrder=12
  mesh.userData.dynamic=true
  mesh.onBeforeRender=(renderer,scene)=>{
    // The sea reflection and the main view have different resolutions.
    const target=renderer.getRenderTarget()||renderer.domElement
    viewport.set(target.width,target.height)
    // Follow the directional key through lightning and sunrise. Avoid
    // a second rig shader variant and a new light traversal per frame.
    keyLight??=scene.children.find(o=>o.isDirectionalLight)
    if(keyLight){
      const d=keyLight.position
      sun.set(d.x,d.y,d.z,0).normalize()
      sun.w=keyLight.intensity
      tint.copy(keyLight.color)
    }
    const f=scene.fog
    if(f)air.set(f.color.r,f.color.g,f.color.b,f.density)
    m.uniformsNeedUpdate=true
  }
  parent.add(mesh)
  return (t,yaw,speed,wind,weather)=>{
    m.uniforms.weather.value=weather
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const x=wind?.x??4.5,z=wind?.z??1.7
    gust.set((c*x-s*z)*.198,(s*x+c*z+speed)*.146,t)
  }
 }
 return {span,wiper,finish}
}
