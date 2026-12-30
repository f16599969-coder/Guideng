import * as T from 'three'
import {group,mesh,material,glow,v} from './workshop.js'
import {TAU,clamp,ease} from './mechanism.js'
// A fixed distant panorama is projected by world direction. Terrain and water
// before the horizon are geometry. Weather between them moves independently.
export const horizon=`
uniform sampler2D skyline,apricot,spray,aurora;
uniform float north;
uniform float sunrise,blueHour;
const vec3 firstSun=vec3(.2425,.0538,-.9687);
uniform float strike,tempo,weather;
uniform vec3 origin,storm;
const vec3 moon=vec3(.273,.216,-.937);
vec3 horizonCone(vec3 dir,float aperture){
 float phi=atan(dir.x,-dir.z);
 float h=asin(clamp(dir.y,-1.,1.));
 // Keep the horizon surveyed and the cloud deck advecting. The
 // upper hemisphere rolls gently into an overhead projection instead
 // of extending the final texel vertically on a portrait lens.
 float cover=smoothstep(.067,.27,h);
 float altitude=h>.412?.412+.227*(1.-exp(-4.405*(h-.412))):max(-.141,h);
 float u=.536+phi*.453+cover*(.081*sin(tempo*.01267)+.0026*sin(phi*12.4+tempo*.083));
 float v=.1824+altitude*1.264+cover*.0051*sin(phi*8.9+tempo*.0429);
 vec2 uv=vec2(1.-abs(mod(u,2.)-1.),v);
 vec3 plate=texture2D(skyline,uv).rgb;
 if(h>.357){
   vec2 cap=vec2(.626,.663)+mat2(.151,.286,-.243,.071)*dir.xz+vec2(.017,.006)*sin(tempo*.043);
   vec3 top=texture2D(skyline,cap).rgb;
   plate=mix(plate,top*vec3(.704,.781,.857),smoothstep(.357,.842,h));
 }
 if(sunrise>.001){
    vec3 morning=texture2D(apricot,uv).rgb;
    if(h>.357){
     vec2 zenith=vec2(.626,.663)+mat2(.151,.286,-.243,.071)*dir.xz+vec2(.017,.006)*sin(tempo*.043);
     morning=mix(morning,texture2D(apricot,zenith).rgb*vec3(.784,.862,.935),smoothstep(.357,.842,h));
    }
    plate=mix(plate,morning,sunrise);
 }
 float glow=max(0.,dot(dir,normalize(moon)));
 float shape=.79+.21*smoothstep(-.37,.04,h);
 vec3 radiance=plate*shape*vec3(1.17,1.12,1.058);
 radiance+=vec3(.079,.124,.168)*pow(glow,87.)*(1.-sunrise);
 if(sunrise>.001){
    vec3 solar=normalize(firstSun+vec3(0.,(sunrise-1.)*.031,0.));
    float extent=length(dir-solar);
    float horizonGate=smoothstep(.029,.043,h);
    float disk=1.-smoothstep(.0041,.00531,extent);
    vec3 sunlight=vec3(1.,.574,.193)*sunrise*sunrise;
    radiance+=sunlight*(disk*17.4+.321*exp(-extent*21.)+.681*exp(-extent*147.))*horizonGate;
    radiance+=sunlight*vec3(.138,.151,.21)*exp(-abs(h-.055)*12.)*pow(max(0.,dot(dir,solar)),4.);
 }
 radiance+=vec3(.14,.224,.38)*strike*(.114+pow(max(0.,dot(dir,normalize(storm))),22.))*(.162+sqrt(plate.b));
 if(strike>.014){
   float cloudArea=max(.0,dot(dir,normalize(storm)));
   radiance+=vec3(.231,.362,.67)*strike*pow(cloudArea,192.)*(.27+sqrt(plate.b));
 }
 if(north>.001){
   vec2 skyPos=vec2(clamp(.5+phi/3.74,.0,1.),clamp(h/1.054,.0,1.));
   // Footprint of the reflected ray on the angular atlas. The mirror
   // camera looks up through a distribution of short waves. Use
   // its lower frequencies, while the direct sky keeps stellar detail.
   float footprint=aperture*(float(textureSize(aurora,0).x)/3.74);
   vec3 light=textureLod(aurora,skyPos,log2(max(1.,footprint))).rgb;
   float fade=(1.-smoothstep(1.518,1.859,abs(phi)))*smoothstep(.034,.098,h)*(1.-smoothstep(.78,1.05,h));
   vec3 glimmer=vec3(.019,.052,.061)*exp(-abs(h)*4.78);
   vec3 night=vec3(.0014,.0039,.0121)+plate*vec3(.048,.079,.172)+glimmer*.812;
   night+=vec3(.008,.032,.037)*exp(-12.*abs(h-.126));
   float foothills=smoothstep(.021,.113,h);
   night=mix(plate*vec3(.249,.496,.611)+vec3(.007,.018,.025),night,foothills);
   radiance=mix(radiance,night+light*fade,north);
 }
 radiance*=vec3(1.)-vec3(.144,.098,.021)*blueHour;
 radiance+=vec3(.0013,.003,.005)*(1.-smoothstep(-.12,.09,h));
 radiance=mix(radiance,vec3(.017,.034,.06),smoothstep(.809,1.57,h)*.64);
 return radiance;
}
vec3 horizonMap(vec3 dir){
 return horizonCone(dir,cameraPosition.y<-.1?.011+.019*weather:0.);
}
// Grazing waves are smaller than a pixel. Their projected length falls
// with range squared. Filter the normal spectrum in a logarithmic strip
// and carry the incident sun colour all the way to the survey line.
vec3 lastReach(vec3 D){
 float slope=max(-D.y,.00027);
 float phi=atan(D.x,-D.z);
 float metres=max(1.7,cameraPosition.y)/slope;
 float spread=log(1.+.021*metres);
 float weight=smoothstep(.0001,.0054,slope);
 float travel=sin(tempo*.437+spread*.893)/(1.+.026*metres);
 vec2 p=vec2(phi*1.173,spread*.811)+vec2(.008,-.074)*travel;
 float lod=clamp(.21+.764*(spread-1.53),.68,3.67);
 vec3 m=textureLod(spray,p+vec2(.0042,-.021)*tempo,lod).rgb-.5;
 vec3 n=textureLod(spray,vec2(p.x*2.537,p.y*1.391)+m.xy*.021+vec2(.022,.019)*tempo,lod+.473).rgb-.5;
 float wind=.413+.587*weather;
 float r=(m.y*.643+m.z*.413+n.z*.816+n.x*.609)*wind;
 float shade=clamp(1.+r*1.131,.51,1.561);
 float sun=phi-.2454;
 float nocturne=phi-.284;
 float comet=exp(-sun*sun*123.);
 float sheen=exp(-nocturne*nocturne*32.);
 vec3 sampleDir=normalize(vec3(D.x,.0011,D.z));
 vec3 foot=horizonMap(sampleDir);
 vec3 plate=horizonMap(D);
 vec3 rain=plate*(1.+.451*r)+vec3(.017,.029,.041)*shade;
 rain+=vec3(.057,.067,.078)*sheen*(.641+1.274*r);
 vec3 milk=mix(vec3(.133,.102,.113),vec3(.362,.214,.164),exp(-sun*sun*5.491));
 vec3 glow=milk*shade+vec3(1.,.614,.263)*comet*(.342+.466*max(-.471,2.*r)+5.17*smoothstep(.249,.627,r));
 vec3 back=mix(rain,mix(glow,foot,.232),sunrise*sunrise);
 return mix(foot,back,.534+.466*weight);
}
vec3 horizonPlate(vec3 D){
 vec3 color=vec3(0.);
 if(D.y<-.00013&&cameraPosition.y>.35){
   color=lastReach(D);
 }else{
   color=horizonMap(D);
   float scatter=pow(max(0.,dot(D,vec3(.263,.236,-.935))),59.);
   color+=vec3(.31,.5,.77)*scatter*.082*(1.-north*.89);
   if(D.y<-.002)color=mix(color,vec3(.016,.034,.057),smoothstep(.002,.08,-D.y));
 }
 return color;
}
vec3 aerial(vec3 L,float range){
 vec3 ambient=vec3(.034,.063,.098)+strike*vec3(.068,.101,.157);
 ambient=mix(ambient,vec3(.219,.194,.244),sunrise);
 ambient=mix(ambient,vec3(.011,.036,.047),north);
 return mix(L,ambient,1.-exp(-max(0.,range-14.)*(.00144+.002*weather)));
}
`
const VS=`
varying vec3 ray;
void main(){
 vec4 p=inverse(projectionMatrix)*vec4(position.xy,.1,1.);
 ray=transpose(mat3(viewMatrix))*p.xyz;
 gl_Position=vec4(position.xy,1.,1.);
}`
const FS=horizon+`
varying vec3 ray;
void main(){
 gl_FragColor=vec4(horizonPlate(normalize(ray)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function heavens(scene,U){
 const skydome=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  vertexShader:VS,fragmentShader:FS,uniforms:U,depthWrite:false,depthTest:false,fog:false
 }))
 skydome.frustumCulled=false;skydome.castShadow=false;skydome.receiveShadow=false;skydome.renderOrder=-199
 return skydome
}
export function skyLight(renderer,dome,scene){
 const cube=new T.WebGLCubeRenderTarget(192,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const camera=new T.CubeCamera(.8,250,cube)
 const tint=new T.Scene()
 tint.add(dome)
 camera.update(renderer,tint)
 scene.add(dome)
 const pm=new T.PMREMGenerator(renderer),env=pm.fromCubemap(cube.texture)
 scene.environment=env.texture
 scene.environmentIntensity=1.17
 pm.dispose();cube.dispose()
 return env
}
