// The finish: light that bleeds, edges a brush might have made, and colour pulled together.
import * as THREE from 'three';
const VS = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor() {
    this.on = true; const o = { type: THREE.HalfFloatType, samples: 4 }, h = { type: THREE.HalfFloatType }; this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, h); this.c = new THREE.WebGLRenderTarget(4, 4, h);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.bright = M('varying vec2 vU; uniform sampler2D t; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); vec3 c=min(texture2D(t,vU+o*px).rgb,vec3(6.)); float l=max(c.r,max(c.g,c.b)); s+=c*smoothstep(.72,1.5,l); } gl_FragColor=vec4(s*.25,1.); }', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.blur = M('varying vec2 vU; uniform sampler2D t; uniform vec2 d; void main(){ vec3 s=texture2D(t,vU).rgb*.2; s+=(texture2D(t,vU+d*1.4).rgb+texture2D(t,vU-d*1.4).rgb)*.2; s+=(texture2D(t,vU+d*3.3).rgb+texture2D(t,vU-d*3.3).rgb)*.13; s+=(texture2D(t,vU+d*5.6).rgb+texture2D(t,vU-d*5.6).rgb)*.07; gl_FragColor=vec4(s,1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.fin = M(`varying vec2 vU; uniform sampler2D t,bl; uniform vec2 px,sun; uniform float out_,sunA,paint,asp;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec3 aces(vec3 v){ v*=.66; vec3 a=v*(2.51*v+.03), b=v*(2.43*v+.59)+.14; return clamp(a/b,0.,1.); }
void main(){ vec2 P=vU/px; float sc=1./(px.y*900.);
 vec2 w=vec2(n(P/(9.*sc))-.5,n(P/(9.*sc)+57.)-.5)+.5*vec2(n(P/(3.4*sc)+11.)-.5,n(P/(3.4*sc)+91.)-.5); vec2 u=vU+w*px*1.9*sc*paint;
 vec3 c=texture2D(t,u).rgb;
 if(paint>.01){ vec3 m0=vec3(0.),s0=vec3(0.),best=c; float bv=1e9; for(int k=0;k<4;k++){ vec2 g=vec2(k==0||k==2?-1.:1.,k<2?-1.:1.); m0=s0=vec3(0.); for(int i=0;i<3;i++)for(int j=0;j<2;j++){ vec3 q=min(texture2D(t,u+g*px*sc*vec2(float(i),float(j)+.5)*1.25).rgb,vec3(4.)); m0+=q; s0+=q*q; } m0/=6.; s0=abs(s0/6.-m0*m0); float v=s0.r+s0.g+s0.b; if(v<bv){ bv=v; best=m0; } } c=mix(c,best,.85*paint); }
 c+=texture2D(bl,vU).rgb*.5;
 if(sunA>.01){ vec3 r=vec3(0.); vec2 d=(sun-vU)/16.; vec2 q=vU; float k=1.; for(int i=0;i<14;i++){ q+=d*.92; r+=texture2D(bl,q).rgb*k; k*=.93; } c+=r*.03*sunA*vec3(1.,.82,.6); }
 c=aces(c*1.18); float l=dot(c,vec3(.3,.59,.11)); vec3 sh=mix(vec3(.93,.99,1.07),vec3(.95,.98,1.06),out_), hi=mix(vec3(1.03,1.01,.97),vec3(1.07,1.0,.90),out_); c*=mix(sh,hi,smoothstep(.12,.72,l)); c=mix(vec3(l),c,1.08);
 float br=n(P*vec2(.34,.06)/sc+w*3.)*.6+n(P*vec2(.07,.30)/sc)*.4; c*=1.+(br-.5)*.085*paint; c+=(h(P)-.5)*.007*smoothstep(.02,.3,l);
 vec2 e=(vU-.5)*vec2(min(asp,1.6),1.); c*=1.-.30*smoothstep(.35,.95,length(e)); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }`, { t: { value: null }, bl: { value: null }, px: { value: new THREE.Vector2() }, sun: { value: new THREE.Vector2() }, out_: { value: 0 }, sunA: { value: 0 }, paint: { value: 1 }, asp: { value: 1.6 } });
    this.v = new THREE.Vector3(); this.f = new THREE.Vector3(); this.paint = 1;
  }
  size(w, h) { w = Math.max(2, w); h = Math.max(2, h); if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.a.setSize(w, h); const q = [Math.max(1, w >> 2), Math.max(1, h >> 2)]; this.b.setSize(...q); this.c.setSize(...q); this.bright.uniforms.px.value.set(1 / w, 1 / h); this.fin.uniforms.px.value.set(1 / w, 1 / h); this.fin.uniforms.asp.value = w / h; }
  pass(R, m, to) { this.q.material = m; R.setRenderTarget(to); R.render(this.sc, this.cam); }
  render(R, scene, cam, out) {
    if (!this.on) { R.setRenderTarget(null); R.render(scene, cam); return; }
    R.setRenderTarget(this.a); R.render(scene, cam); const B = this.blur.uniforms, F = this.fin.uniforms, qw = 1 / this.b.width, qh = 1 / this.b.height;
    this.bright.uniforms.t.value = this.a.texture; this.pass(R, this.bright, this.b); for (const k of [1, 2.2]) { B.t.value = this.b.texture; B.d.value.set(qw * k, 0); this.pass(R, this.blur, this.c); B.t.value = this.c.texture; B.d.value.set(0, qh * k); this.pass(R, this.blur, this.b); }
    F.t.value = this.a.texture; F.bl.value = this.b.texture; F.out_.value = out; F.paint.value = this.paint; F.sunA.value = 0;
    if (out) { this.v.set(0.62, 0.40, 0.42).normalize(); cam.getWorldDirection(this.f); const d = this.v.dot(this.f); if (d > 0.2) { this.v.multiplyScalar(1000).add(cam.position).project(cam); F.sun.value.set(this.v.x * 0.5 + 0.5, this.v.y * 0.5 + 0.5); F.sunA.value = Math.min(1, (d - 0.2) * 1.6); } }
    this.pass(R, this.fin, null);
  }
}
