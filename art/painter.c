// Lays real brush strokes over a tileable source image, broad first, then finer only where the picture still needs it.
// gcc -O3 -march=native -ffast-math -shared -fPIC painter.c -o painter.so -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
static unsigned int S; static inline float rnd(void){ S^=S<<13; S^=S>>17; S^=S<<5; return (S&0xffffff)/16777216.f; }
static inline int W(int a,int n){ a%=n; return a<0?a+n:a; }
static float bris(const float*t,float x){ x=x-floorf(x/256.f)*256.f; int i=(int)x; float f=x-i; return t[i&255]*(1-f)+t[(i+1)&255]*f; }
// src,can: n*n*4 (rgb+height). ang: n*n radians. blur: src blurred to this brush. det: how strongly detail matters (0..1)
void layer(const float*blur,float*can,const float*ang,const float*len,int n,float w,float L,float jitter,float angj,float thr,float cover,float opacity,float impasto,unsigned seed){
  S=seed*2654435761u|1; float T[256]; for(int i=0;i<256;i++) T[i]=rnd(); for(int k=0;k<1;k++){ float U[256]; for(int i=0;i<256;i++) U[i]=T[i]*.6f+.2f*(T[(i+1)&255]+T[(i+255)&255]); memcpy(T,U,sizeof T); }
  float step=w/cover; int g=(int)(n/step); int N=g*g; int*ord=malloc(N*sizeof(int)); for(int i=0;i<N;i++)ord[i]=i; for(int i=N-1;i>0;i--){ int j=(int)(rnd()*(i+1)); if(j>i)j=i; int t=ord[i]; ord[i]=ord[j]; ord[j]=t; }
  for(int q=0;q<N;q++){ int i=ord[q]; float cx=((i%g)+rnd())*(float)n/g, cy=((i/g)+rnd())*(float)n/g; int X=W((int)cx,n),Y=W((int)cy,n); int o=(Y*n+X); const float*s=blur+o*4; const float*c=can+o*4;
    float e=fabsf(s[0]-c[0])+fabsf(s[1]-c[1])+fabsf(s[2]-c[2])+.5f*fabsf(s[3]-c[3]); if(e<thr*(.5f+rnd())) continue;
    float a=ang[o]+(rnd()-.5f)*angj, ca=cosf(a), sa=sinf(a), l=L*len[o]*(.6f+.8f*rnd()), hw=w*(.35f+.3f*rnd()), cur=(rnd()-.5f)*.5f/l; float v=1+(rnd()-.5f)*jitter, hu=(rnd()-.5f)*jitter*.45f; float col[3]={s[0]*(v+hu),s[1]*v,s[2]*(v-hu)}; float bo=rnd()*256, dry=.25f+.6f*rnd(), hh=s[3];
    int R=(int)(l*.5f+hw+2); for(int dy=-R;dy<=R;dy++)for(int dx=-R;dx<=R;dx++){ float u=dx*ca+dy*sa, y=-dx*sa+dy*ca-cur*u*u; float au=fabsf(u)/(l*.5f), av=fabsf(y)/hw; if(au>1.05f||av>1) continue; float b=bris(T,bo+(y/hw)*7.f), b2=bris(T,bo*1.7f+y*1.1f); float t=(u/(l*.5f)+1)*.5f; float al=(1-av*av*av*av); float endd=1-.16f*b; if(au>endd) continue; float fade=t>dry?1-(t-dry)/(1-dry)*1.15f*(1.1f-b2):1; if(fade<=0) continue; if(fade>1)fade=1; al*=fade*opacity; if(al<=0.01f) continue; if(al>1)al=1;
      float*p=can+(W((int)cy+dy,n)*n+W((int)cx+dx,n))*4; float m=1+(b-.5f)*.13f+(b2-.5f)*.06f; for(int k=0;k<3;k++) p[k]+=(col[k]*m-p[k])*al; float ht=hh+impasto*(b*.6f+b2*.4f+(av>.7f?.5f*(av-.7f)/.3f:0)-.35f); p[3]+=(ht-p[3])*al; } }
  free(ord); }
