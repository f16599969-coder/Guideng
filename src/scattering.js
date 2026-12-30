// Single-scattered light integral across an actual finite ray. The depth
// texture gives the last visible sample before the hull, tower or waves.
// The screen pass uses radiance in scene-linear space, before tone mapping.
export const fogBeam=`
uniform vec4 lighthouse,optic;
uniform sampler2D motes;
uniform mat4 worldFromEye;
vec3 volume(vec3 dv){
 vec3 ray=normalize(mat3(worldFromEye)*dv);
 vec3 toEye=worldFromEye[3].xyz-lighthouse.xyz;
 vec3 axis=optic.xyz;
 float proj=dot(ray,axis);
 float sine2=max(.00084,1.-proj*proj);
 float q=dot(toEye,axis);
 float r=dot(ray,toEye);
 float s=clamp((q-proj*r)/sine2,0.,optic.w);
 // Project the closest point of the finite axis back to the view
 // ray. The infinite-line solution cut an annulus into head-on light.
 float center=proj*s-r;
 float sigma0=.88+.0731*s;
 float span=min(optic.w+8.,(2.26*sigma0+.35)*inversesqrt(sine2)*1.131);
 float start=max(0.,center-span);
 float end=min(length(dv),center+span);
 // When looking back down the beam, a closest point at the lens
 // misses the illuminated column between the camera and the lamp.
 // Switch to the intersection of the two axial planes in that case.
 float alignment=q*inversesqrt(max(.001,dot(toEye,toEye)));
 if(proj<-.84){
  float weight=smoothstep(.84,.94,-proj)*smoothstep(.936,.989,alignment);
  start=mix(start,max(0.,(optic.w-q)/proj),weight);
  end=mix(end,min(length(dv),(1.47-q)/proj),weight);
 }
 if(end<=start)return vec3(0.);
 float ds=(end-start)/12.;
 vec3 x=toEye+ray*(start+ds*.5);
 // Along the optic, a single view ray can remain inside the diverging
 // beam for tens of metres. Model a narrower forward component and a
 // wider side lobe. The same angular response is used across the frame:
 // there is no screen-space halo, mask or tower-specific depth test.
 float axial=smoothstep(.932,.994,alignment);
 float focus=1.+axial*2.627;
 float extinction=.00062+.001339*axial;
 float depth=0.;
 float air=0.;
 for(int i=0;i<12;i++){
   float u=dot(x,axis);
   vec3 l=x-u*axis;
   float gate=smoothstep(1.47,3.15,u)*(1.-smoothstep(.72*optic.w,optic.w,u));
   float sigma=.84+.0713*max(0.,u);
   float r2=dot(l,l)*focus/(sigma*sigma);
   // A slight fan, with the core at the first-order focus of the optics.
   float visible=(exp(-1.093*r2)+.893*exp(-4.87*r2));
   float fog=textureLod(motes,x.xz*.00293+x.y*.0053+vec2(.0047,-.0027)*clock,.85).b;
   float density=gate*(.56+.83*fog)/(1.+u*u*extinction);
   depth+=density*visible;
   air+=density*exp(-.391*r2);
   x+=ray*ds;
 }
 float phase=.881/pow(1.134+.529*proj,1.51);
 vec3 lamp=vec3(1.,.636,.273);
 vec3 core=lamp*phase*(1.-exp(-.079*depth*ds));
 vec3 veil=.016*air*ds*(1.-.427*axial)*vec3(.51,.431,.342);
 // Fine cables leave continuous transmittance in the alpha channel of
 // the linear surface pass. A binary depth cut would turn a fine line
 // in front of a bright shaft into a series of disconnected dashes.
 float transmittance=clamp(texture2D(colorT,U).a,0.,1.);
 return (core+veil)*lighthouse.w*mix(.061,1.,transmittance);
}
`
