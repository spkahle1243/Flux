// One lighting model for everything: light falls through the ice, lamps push it back.
import * as THREE from 'three';
export const NL = 8;
const V3 = (n) => Array.from({ length: n }, () => new THREE.Vector3());
export const U = {
  uTime: { value: 0 }, uTop: { value: new THREE.Color(0.4, 0.9, 0.9) }, uAmb: { value: new THREE.Color(0.1, 0.16, 0.22) }, uBounce: { value: new THREE.Color(0.06, 0.08, 0.12) },
  uFog: { value: new THREE.Color(0.05, 0.16, 0.2) }, uFogD: { value: 0.022 }, uIce: { value: new THREE.Color(0.2, 0.75, 0.8) }, uDeep: { value: new THREE.Color(0.01, 0.05, 0.09) },
  uLampP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLampC: { value: V3(NL) },
  uGrid: { value: null }, uFlag: { value: null }, uGridS: { value: new THREE.Vector4(1, 1, 4, 0) }, uPulse: { value: 0 }, uOut: { value: 0 }, uFogM: { value: 1 }, uBig: { value: 0 }, uWarm: { value: new THREE.Color(1, 0.7, 0.42) }, uSun: { value: new THREE.Vector3(0.62, 0.40, 0.42).normalize() },
};
const COMMON = /* glsl */`
uniform float uTime,uFogD,uPulse,uOut,uFogM,uBig; uniform vec3 uWarm,uTop,uAmb,uBounce,uFog,uIce,uDeep,uSun;
uniform vec4 uLampP[${NL}]; uniform vec3 uLampC[${NL}]; uniform sampler2D uGrid,uFlag; uniform vec4 uGridS;
varying vec3 vW; varying vec3 vN;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec2 gUV(vec2 w){ return w/(uGridS.xy*uGridS.z); }
vec3 lamps(vec3 p, vec3 n, float wrap){ vec3 s=vec3(0.);
 for(int i=0;i<${NL};i++){ vec3 d=uLampP[i].xyz-p; float l=dot(d,d); float r=uLampP[i].w; if(l<r*r){ float q=sqrt(l); float a=1.-q/r; a*=a; s+=uLampC[i]*a*(wrap+(1.-wrap)*max(dot(n,d/max(q,.001)),0.))/(1.+l*.05); } } return s; }
vec3 fogged(vec3 c, vec3 p){ vec3 v=p-cameraPosition; float d=length(v); vec3 fc=uFog; float q=d*uFogD*uFogM;
 if(uOut>.5){ vec3 dir=v/max(d,.001); float s=max(dot(dir,uSun),0.); q*=1.+.55*smoothstep(10.,-85.,p.y); fc=mix(uFog,uWarm,clamp(pow(s,4.)*.72+.06,0.,1.)); fc*=.9+.25*smoothstep(-.1,.35,dir.y); }
 else if(uBig>.5||uFogM<.5){ q*=1.+.5*smoothstep(0.,-50.,p.y); }
 float f=1.-exp(-pow(q,1.25)); return mix(c,fc,clamp(f,0.,1.)); }
float caustic(vec2 p){ float t=uTime*.16; vec2 a=p+vec2(sin(p.y*.9+t),cos(p.x*.8-t))*.6; float v=n3(vec3(a*.8,t)); float w=n3(vec3(a*.8+9.,t*1.2)); return pow(max(0.,1.-abs(v-w)*1.9),5.); }
`;
const VERT = /* glsl */`
attribute vec3 aCol; attribute float aEmi;
varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;
uniform vec3 uTint; uniform float uTintA;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=aCol; vE=aEmi;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vC=mix(vC,uTint,uTintA);
 vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;

const shared = () => { const o = {}; for (const k in U) o[k] = U[k]; o.uTint = { value: new THREE.Color(1, 1, 1) }; o.uTintA = { value: 0 }; return o; };

// Stone, timber, cloth, people.
export function solidMat({ frost = 0.5, own = false } = {}) {
  const u = shared(); u.uFrost = { value: frost }; u.uHit = { value: 0 };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: COMMON + /* glsl */`
varying vec3 vC; varying float vE; uniform float uFrost,uHit;
void main(){ vec3 N=normalize(vN); vec3 base=vC;
 float inside=texture2D(uFlag,gUV(vW.xz+N.xz*.35)).r*(1.-uOut);
 if(N.y>.9&&uOut<.5&&vE<.01&&vW.y<8.){ vec2 q=vW.xz*vec2(1.6,1.1); q.x+=mod(floor(q.y),2.)*.5; vec2 f=abs(fract(q)-.5); float ln=smoothstep(.44,.5,max(f.x,f.y))*(1.-inside); base*=1.-ln*.42; base*=.86+.28*h21(floor(q)); }
 float dr=n3(vW*vec3(.55,.3,.55))*.6+n3(vW*vec3(2.3,.5,2.3))*.28+n3(vW*vec3(7.,1.,7.))*.12; float fr=uFrost*smoothstep(.45,.95,N.y)*(1.-inside)*smoothstep(.36,.70,dr); base=mix(base,vec3(.66,.80,.87),fr);
 { vec3 w=vW*(uFogM<.5||length(vW-cameraPosition)>140.?.12:1.); float br=n3(w*vec3(5.5,1.3,5.5)+3.)*.5+n3(w*vec3(1.6,.7,1.6))*.5; base*=.80+.42*br; base=mix(base,base*vec3(1.10,.99,.88),n3(w*.8+7.)*.6); }
 float sky=mix(1.,.1,inside);
 vec3 L=mix(uBounce,uAmb,N.y*.5+.5)*mix(1.,.95,inside);
 if(uOut<.5){ float c=caustic(vW.xz*.42+vW.y*.2); L+=uTop*sky*(.16+max(N.y,0.)*(.62+.85*c)+.22*max(dot(N,vec3(.4,.3,.5)),0.)); }
 else { L+=uTop*max(dot(N,uSun),0.); }
 L+=lamps(vW,N,.3);
 vec3 c=base*L+vC*vE; c=mix(c,vec3(1.,.95,.9),uHit*.6);
 gl_FragColor=vec4(fogged(c,vW),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  m.userData.own = own; return m;
}
// The ice. Cracks come from the real stress value, so what you see is what will fall.
export function iceMat({ ceil = false } = {}) {
  return new THREE.ShaderMaterial({ uniforms: shared(), side: ceil ? THREE.DoubleSide : THREE.FrontSide, defines: ceil ? { CEIL: 1 } : {}, vertexShader: /* glsl */`
varying vec3 vW; varying vec3 vN; varying float vRaise; uniform sampler2D uGrid; uniform vec4 uGridS;
void main(){ vec3 p=position; vRaise=0.;
#ifdef CEIL
 vRaise=texture2D(uGrid,p.xz/(uGridS.xy*uGridS.z)).b; p.y+=vRaise*3.2;
#endif
 vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: COMMON + /* glsl */`
varying float vRaise;
float cracks(vec2 p,out float cell){ vec2 g=floor(p),f=fract(p); float a=8.,b=8.; cell=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); vec2 q=o+h22(g+o)-f; float d=dot(q,q); if(d<a){ b=a;a=d; cell=h21(g+o);} else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
float towers(vec2 p){ float s=0.; for(int i=0;i<2;i++){ float w=3.2+float(i)*2.1; float id=floor(p.x/w+float(i)*.37); float hh=2.+h21(vec2(id,7.+float(i)))*8.; float e=abs(fract(p.x/w+float(i)*.37)-.5)*w; float bw=.55+h21(vec2(id,3.))*.8; float roof=max(0.,bw-e)*1.4; s=max(s,(e<bw&&p.y<hh+roof)?(1.-float(i)*.35):0.); } return s; }
void main(){
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); vec3 V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N;
 vec4 g=texture2D(uGrid,gUV(vW.xz));
 vec2 uv; float st;
#ifdef CEIL
 uv=vW.xz; st=g.r;
#else
 uv=abs(vN.x)>abs(vN.z)?vW.zy:vW.xy; st=.16+.25*n3(vW*.22);
#endif
 float id; float e1=cracks(uv*.55+n3(vW*.6)*.5,id); float e2=cracks(uv*1.7+3.,id);
 float c1=smoothstep(.07*smoothstep(.2,1.,st)+.004,0.,e1)*smoothstep(.3,.5,st); float c2=smoothstep(.10,0.,e2)*smoothstep(.45,.85,st);
 float deep=n3(vW*.16+vec3(0.,uTime*.01,0.)); float vein=n3(vW*vec3(.5,.13,.5));
 float light=.35+.5*deep+.25*vein;
#ifdef CEIL
 light+=.35*caustic(vW.xz*.2);
#else
 vec3 R=vW-V*1.8/max(.35,dot(N,V)); vec2 tv=abs(vN.x)>abs(vN.z)?R.zy:R.xy; if(uBig>.5) tv.x*=.12; float bs=uBig>.5?-56.:vW.y>9.2?9.6:vW.y>-.9?-.2:vW.y>-9.6?-9.2:-14.2; float hl=uBig>.5?70.:bs>9.?5.:bs>-1.?22.:bs>-10.?14.:20.; tv.y=(tv.y-bs)*(11./hl)*.82; light*=1.-.62*towers(tv+vec2(floor(R.x*.04)*3.,0.));
 light*=uBig>.5?.35+.75*smoothstep(-40.,90.,vW.y):.62+.42*smoothstep(0.,24.,vW.y-(vW.y>9.6?9.6:vW.y>-.9?0.:-9.));
#endif
 vec3 col=mix(uDeep,uIce,clamp(light,0.,1.)*.85);
 float white=smoothstep(.42,.8,st); col=mix(col,vec3(.62,.74,.8)*(uIce*.5+dot(uIce,vec3(.33))*.9+.05),white*.55);
 col+=(uIce*.55+.12)*(c1*.9+c2*.65)*(.4+dot(uIce,vec3(.4)));
 float wet=smoothstep(.74,.92,st); col=mix(col,col*.62+vec3(.10,.03,.05)*wet,wet*.6);
 col+=uIce*vRaise*1.6; col+=vec3(1.,.42,.12)*uPulse*(1.-smoothstep(-13.,-2.,vW.y))*(.25+.75*deep);
 float F=pow(1.-max(dot(N,V),0.),3.); col+=uIce*F*.35;
 col+=lamps(vW,N,.45)*(.22+.3*light+c1*.3);
 float sp=step(.985,h31(floor(vW*9.)))*pow(max(0.,sin(uTime*1.3+h31(floor(vW*9.)+4.)*40.)),20.); col+=sp*uIce*.7;
 gl_FragColor=vec4(fogged(col,vW),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
}
// Soft light and dark: shafts, glows, shadows under feet.
export function glowMat({ add = true } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uCol: { value: new THREE.Color(1, 1, 1) }, uA: { value: 1 }, uMode: { value: 0 }, uTime: U.uTime },
    vertexShader: `varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
 p=instanceMatrix*p;
#endif
 vec4 m=modelViewMatrix*p; vD=-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 vU; varying float vD; uniform vec3 uCol; uniform float uA,uMode,uTime; void main(){ float a; if(uMode<.5){ float d=length(vU-.5)*2.; a=pow(max(0.,1.-d),1.8); } else { a=pow(vU.y,1.2)*smoothstep(1.,.62,vU.y)*1.5*smoothstep(0.,.25,vU.y)*(.75+.25*sin(vU.x*37.+uTime*.4)); } a*=uA*smoothstep(.3,2.5,vD); gl_FragColor=vec4(uCol,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
}
// The glacier from above: snow, with the light of the city coming up through the cracks.
export function glacierMat() {
  return new THREE.ShaderMaterial({ uniforms: shared(), vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: COMMON + `
float edge(vec2 p){ vec2 g=floor(p),f=fract(p); float a=8.,b=8.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); vec2 q=o+h22(g+o)-f; float d=dot(q,q); if(d<a){b=a;a=d;} else if(d<b)b=d; } return sqrt(b)-sqrt(a); }
void main(){ vec2 p=vW.xz; float n=n3(vec3(p*.035,1.)); float e=edge(p*.034+n*1.2); float e2=edge(p*.11+3.); float open=smoothstep(.3,.75,n3(vec3(p*.012,4.))+.12*sin(uTime*.3));
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); if(N.y<0.)N=-N; vec3 snow=vec3(.72,.80,.87)*(mix(uBounce,uAmb,.9)+uTop*max(dot(N,uSun),0.)*.8); snow*=.9+.2*n3(vec3(p*.3,2.));
 float w=smoothstep(.2,.0,e)*(.45+.55*open)+smoothstep(.05,.0,e2)*.35*open; vec2 b=floor(p/vec2(17.,13.)); float bl=step(.45,h21(b))*step(.12,fract(p.x/17.))*step(.16,fract(p.y/13.)); vec3 glow=mix(uIce*2.1+.05,uDeep*3.+uIce*.4,bl*.8);
 vec3 c=mix(snow,glow,clamp(w,0.,1.)); gl_FragColor=vec4(fogged(c,vW),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
}
export function skyMat() {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uA: { value: new THREE.Color(0x3f6d94) }, uB: { value: new THREE.Color(0xffc488) }, uC: { value: new THREE.Color(0xa9bac2) }, uSun: U.uSun, uTime: U.uTime },
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uA,uB,uC,uSun; uniform float uTime;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*n3(p); p=p*2.07+vec3(3.1,1.7,9.2); a*=.5; } return v; }
float cov(vec2 p){ vec3 q=vec3(p,uTime*.004); float b=fbm(q*1.1); float d=fbm(q*2.6+b*1.8); return b*.62+d*.5; }
void main(){ vec3 d=normalize(vD); float s=max(dot(d,uSun),0.); float y=max(d.y,0.); vec3 c=mix(uC,uA,smoothstep(.0,.5,y)); c=mix(c,uB,pow(s,4.)*.7*smoothstep(.8,.0,y)+.42*smoothstep(.2,0.,abs(d.y)));
 vec2 p=d.xz/(y+.16)*.62; float k=cov(p); vec2 sd=normalize(uSun.xz)*.16; float l=cov(p+sd); float m=smoothstep(.50,.70,k)*smoothstep(.015,.12,d.y); float lit=clamp((k-l)*4.5+.5,0.,1.); vec3 cl=mix(vec3(.30,.36,.46),vec3(1.12,.86,.62),lit); cl=mix(cl,vec3(1.3,1.0,.68),pow(s,6.)*.6); c=mix(c,cl,m*.88);
 float st=smoothstep(.55,.8,fbm(vec3(d.x*3.,d.y*26.,d.z*3.))); c=mix(c,vec3(1.05,.74,.5),st*.35*smoothstep(.02,.1,d.y)*smoothstep(.34,.12,d.y));
 c+=vec3(1.,.82,.55)*(pow(s,900.)*4.+pow(s,40.)*.35)*(1.-m*.55); gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
}
