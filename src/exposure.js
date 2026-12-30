import * as T from 'three'
import {fogBeam} from './scattering.js'
import {clamp,TAU} from './mechanism.js'
// Generate the radiance probe for the desk. A dim photographic room is the
// diffuse source. High luminance apertures have the same bearing as the actual
// window and the desk lamp. Work in scene-linear radiance before PMREM.
export function reflectRoom(env){
 const {width:w,height:h,data:d}=env.image
 const from=T.DataUtils.fromHalfFloat,to=T.DataUtils.toHalfFloat
 for(let j=0;j<h;j++){
  const e=(.5-(j+.5)/h)*Math.PI,y=Math.sin(e),radius=Math.cos(e)
  for(let i=0;i<w;i++){
   const theta=((i+.5)/w-.5)*TAU,x=radius*Math.cos(theta),z=radius*Math.sin(theta)
   const index=(j*w+i)*4
   const X=x/(.0001+Math.abs(z)),Y=y/(.0001+Math.abs(z))
   let cold=0,warm=0
   if(z<0&&Math.abs(X)<1.43&&Y>-.05&&Y<1.082){
    const paneX=X/.525,paneY=(Y+.036)/.483
    if(Math.abs(paneX-Math.round(paneX))>.042&&Math.abs(paneY-Math.round(paneY))>.047) cold=.5+1.3*clamp(Y+.57)*(.78+.22*Math.sin(4*X))
   }
   if(x<0&&z<0){
    const dd=Math.hypot((z/x-.78)*.61,(y/-x-.297))
    warm+=dd<.094?21:dd<.195?3.7:0
   }
   // The broad pool of light that has bounced once from the chart and blotter.
   if(y<0)warm+=Math.max(0,-.641*x-.678*y-.372*z)**8*.51
   if(z>0&&X<-.29&&X>-.425&&Y>.012&&Y<1.03)warm+=1.63
   if(z>0&&X>.33&&X<.49&&Y>.12&&Y<1.39)cold+=.97
   const floor=y<0?.082:.046
   d[index]=to(Math.min(1.04,from(d[index])*.237)+floor+warm+cold*.321)
   d[index+1]=to(Math.min(1.12,from(d[index+1])*.249)+floor*.732+warm*.501+cold*.62)
   d[index+2]=to(Math.min(1.25,from(d[index+2])*.26)+floor*.527+warm*.203+cold)
  }
 }
 env.needsUpdate=true
}
// One pass at half size, one full-resolution edge-aware resolve. The near plane
// is close to a macroscopic lens, so raw depth differences are unusable.
// Estimate surface orientation from the nearest neighbor on each side and
// distribute the cosine samples over a Vogel spiral. A second tight radius
// keeps the watch hands and chamfered rings in contact with their bases.
export function photographic(renderer){
 const half=renderer.extensions.has('EXT_color_buffer_float')
 const beauty=new T.WebGLRenderTarget(4,4,{type:half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,samples:2})
 beauty.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType)
 const field=new T.WebGLRenderTarget(4,4,{type:half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const cam=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2)),scene=new T.Scene()
 quad.frustumCulled=false;scene.add(quad)
 const u={colorT:{value:beauty.texture},Z:{value:beauty.depthTexture},occ:{value:field.texture},
  px:{value:new T.Vector2()},lens:{value:new T.Vector4()},range:{value:new T.Vector2()},maritime:{value:1},
  lighthouse:{value:new T.Vector4(0,0,0,0)},optic:{value:new T.Vector4(1,0,0,0)},worldFromEye:{value:new T.Matrix4()},motes:{value:null},
  level:{value:1},ev:{value:1},ambient:{value:.94},clock:{value:0},dawn:{value:0}}
 const prelude=`
 varying vec2 U;
 uniform sampler2D colorT,Z,occ;
 uniform vec4 lens;uniform vec2 px,range;
 uniform float level,clock,maritime,ev,ambient,dawn;
 float depthAt(vec2 p){return range.x/(range.y-texture2D(Z,p).r);}
 vec3 xyz(ivec2 ij){
   ij=clamp(ij,ivec2(0),textureSize(Z,0)-ivec2(1));
   vec2 p=(vec2(ij)+.5)*px;
   float d=range.x/(range.y-texelFetch(Z,ij,0).r);
   return vec3(((p*2.-1.)+lens.zw)/lens.xy,-1.)*d;
 }
 vec3 at(vec2 p){return xyz(ivec2(p/px));}
 float noise(vec2 c){return fract(52.982*fract(dot(c,vec2(.06711056,.00583715))));}
 `
 function pass(code){
  return new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:u,
   vertexShader:'varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:prelude+code})
 }
 const occlude=pass(`
 void main(){
  // Anchor the half-size pass to one actual depth texel. A normalized
  // sample between texels can otherwise pick the same neighbour twice.
  ivec2 origin=min(ivec2(gl_FragCoord.xy)*2+ivec2(1),textureSize(Z,0)-ivec2(1));
  vec2 uv=(vec2(origin)+.5)*px;
  vec3 p=xyz(origin),left=p-xyz(origin-ivec2(1,0)),right=xyz(origin+ivec2(1,0))-p;
  vec3 up=xyz(origin+ivec2(0,1))-p,down=p-xyz(origin-ivec2(0,1));
  vec3 n=cross(abs(left.z)<abs(right.z)?left:right,abs(up.z)<abs(down.z)?up:down);
  n*=inversesqrt(max(dot(n,n),1.e-20));
  float phase=noise(gl_FragCoord.xy)*6.2831853;
  vec2 rotor=vec2(cos(phase),sin(phase)),jitter=vec2(0);
  float sum=0.;
  vec2 r=.5*lens.xy/max(-p.z,.2);
  mat2 rot=mat2(-.7373689,.6754903,-.6754903,-.7373689);
  for(int i=0;i<18;i++){
    float t=(float(i)+.72)/18.;
    vec2 q=uv+rotor*(r*(.011+.433*t*t)+px*.83);
    vec3 delta=at(q)-p;
    float d2=dot(delta,delta);
    float cosine=(dot(delta,n)-.002)*inversesqrt(.00002+d2);
    sum+=max(0.,cosine-.052)*(1.-smoothstep(.01,.28,d2));
    rotor=rot*rotor;
  }
  float o=exp(-sum*.244);
  gl_FragColor=vec4(o,-p.z,0.,1.);
 }`)
 const expose=pass(fogBeam+`
 float visibility(vec2 uv, float z) {
   if(level<.5)return 1.;
   vec2 res=vec2(textureSize(occ,0));
   vec2 pixel=(uv/px)*.5-.75;
   vec2 start=floor(pixel);
   float k=0.,sum=0.;
   for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++){
    vec2 tap=start+vec2(x,y);
    vec2 a=texture2D(occ,(tap+.5)/res).rg;
    vec2 delta=tap-pixel;
    float dz=abs(a.g-z)/(.012+z*.0034);
    float w=exp2(-dot(delta,delta)*.91-dz*1.17);
    k+=w;sum+=w*a.r;
   }
   return k<.002?1.:clamp(sum/k,.185,1.);
 }
 void main(){
  float z=depthAt(U);
  vec3 hdr=texture2D(colorT,U).rgb;
  float lum=dot(hdr,vec3(.2126,.7152,.0722));
  float occlusion=visibility(U,z);
  float weight=1.-.59*smoothstep(.46,1.36,lum);
  hdr*=mix(1.,occlusion,weight*ambient);
  // Exposure in linear light. Preserve hue on neutral highlights. No bloom,
  // no radial blur, chromatic aberration or contrast crushing vignette.
  if(lighthouse.w>0.)hdr+=volume(vec3(((U*2.-1.)+lens.zw)/lens.xy,-1.)*z);
  hdr*=ev;
  hdr*=vec3(1.017,1.,.985);
  hdr=mix(hdr,vec3(dot(hdr,vec3(.205,.683,.112))),.019);
  gl_FragColor=vec4(max(hdr,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(noise(gl_FragCoord.xy)-.5)/255.;
 }`)
 let on=false,lastSamples=0
 function size(w,h,q,touch){
  on=half&&q!=='lite'&&(!touch||q==='fine'||q==='max')
  if(!on)return
  const ms=w*h>6000000||touch?0:2
  if(lastSamples!==ms){beauty.dispose();beauty.samples=ms;lastSamples=ms}
  beauty.setSize(w,h)
  field.setSize(Math.ceil(w*.5),Math.ceil(h*.5))
  u.px.value.set(1/w,1/h)
 }
 function render(view,camera,t,dawn,projector=null){
  const m=camera.projectionMatrix.elements,near=camera.near,far=camera.far
  const level=1.01+dawn*.063
  renderer.toneMappingExposure=level
  if(!on&&!projector){renderer.render(view,camera);return}
  if(projector){
    const pos=projector.lensAt.value,D=projector.beamDirection.value
    u.lighthouse.value.set(pos.x,pos.y,pos.z,projector.power.value)
    u.optic.value.set(D.x,D.y,D.z,projector.extent.value)
    u.motes.value=projector.spray.value;u.worldFromEye.value.copy(camera.matrixWorld)
    if(!on){
     if(beauty.samples!==0){beauty.dispose();beauty.samples=lastSamples=0}
     const c=renderer.domElement
     beauty.setSize(c.width,c.height);u.px.value.set(1/c.width,1/c.height)
    }
  }else u.lighthouse.value.w=0
  u.level.value=on?1:0
  u.lens.value.set(m[0],m[5],m[8],m[9]);u.range.value.set(near*far/(far-near),far/(far-near))
  u.clock.value=t;u.dawn.value=dawn
  renderer.setRenderTarget(beauty);renderer.render(view,camera)
  if(on){renderer.setRenderTarget(field);quad.material=occlude;renderer.render(scene,cam)}
  renderer.setRenderTarget(null);quad.material=expose;renderer.render(scene,cam)
 }
 function precompile(){quad.material=expose;return renderer.compileAsync(scene,cam)}
 return {render,size,beauty,field,u,precompile,...(__STUDIO__?{occlude,expose}:{}),get active(){return on}}
}
