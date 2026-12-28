/* The winner's cut scene: a wet back alley at night, and somebody sprays the winner's name on the wall.
   WinnerScene.play(canvas,{names,avatars,looks,sound,volume,calm,fade}) resolves when it is over or on a tap. It needs WebGL 2; without it, play resolves at once.
   Every frame is worked out from the time alone, so any moment can be drawn on its own: scene.draw(t).

   How a frame is made:
   1. bricks (once): the wall's colour and bumps
   2. wall (every frame): bricks + paint, lit by the neon and the spotlights, into a picture of the wall
   3. view (every frame): the street from the camera: that wall running away on the right, the road beside it, both again upside
      down in the puddles, then the dancer, mist, beams and drizzle
   The world is in metres. The wall is the plane z=0, the road comes out from it towards larger z, y is up, and far away is -x.
   The paint is two finished pictures plus a "when" map holding the moment each spot gets sprayed. */
const WinnerScene=(()=>{
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),part=(t,a,b)=>clamp((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k,both=k=>k*k*(3-2*k),out=k=>1-(1-k)**3;
const dice=s=>()=>{s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};
const HOT=['#ff1f4b','#ff4f73','#ffe9ee'],ICE=['#0a9dff','#3fcbff','#e9fbff'],GOLD=['#ff9d00','#ffd24a','#fff8df'];
const lin=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);
const SUITS={H:'M12 21.500C5 16 2 12.400 2 8.400A5.300 5.300 0 0 1 12 6a5.300 5.300 0 0 1 10 2.400c0 4-3 7.600-10 13.100Z',D:'M12 1.500 20 12l-8 10.500L4 12Z',S:'M12 1.500c4 5.200 9.200 8.200 9.200 12.600a4.500 4.500 0 0 1-8 2.800c.2 2.300.9 4 2.300 5.600h-7c1.400-1.600 2.100-3.300 2.300-5.600a4.500 4.500 0 0 1-8-2.800C2.800 9.700 8 6.700 12 1.500Z',C:'M9.700 14.700A4.600 4.600 0 1 1 7.800 7.900a4.700 4.700 0 1 1 8.400 0A4.600 4.600 0 1 1 14.300 14.700c.2 3.300.9 5.800 2.200 7.800h-9c1.300-2 2-4.500 2.200-7.800Z'};

/* ---------- what a winner can choose. The first of each is the usual look; anything unknown falls back to it ---------- */
/* paint colours: the letters from top to bottom (four), the block shadow, the keyline round it */
const LOOKS={
 paint:[{id:'sunset',name:'Sunset',colours:['#fff04a','#ffb01e','#ff4a4a','#ff1fa0','#1b0a4a','#dffaff']},{id:'ice',name:'Ice',colours:['#f2ffff','#8ef0ff','#2aa8ff','#3a49ff','#0a1440','#ffe3f4']},{id:'toxic',name:'Toxic',colours:['#faff5a','#b8ff2e','#3fe04a','#00a884','#10243a','#f3ffd9']},
  {id:'candy',name:'Candy',colours:['#fff0fa','#ffa3e0','#ff5cc4','#b13dff','#3a0a52','#c9fbff']},{id:'gold',name:'Gold',colours:['#fffbe0','#ffe27a','#ffb92e','#d97a08','#3a1606','#fff6d0']},{id:'chrome',name:'Chrome',colours:['#ffffff','#b9c6da','#5d6c8c','#e6eefc','#12141f','#ff9ad0']}],
 move:[{id:'headspin',name:'Head spin'},{id:'windmill',name:'Windmill'},{id:'footwork',name:'Footwork'},{id:'freeze',name:'One-hand freeze'}],
 street:[{id:'brick',name:'Red brick'},{id:'tiles',name:'White tiles'},{id:'shutter',name:'Steel shutter'}]};
const pick=(kind,look)=>LOOKS[kind].find(x=>x.id===look?.[kind])||LOOKS[kind][0];

/* ---------- when things happen, in seconds ---------- */
const BOLT=.3,LEFT=.8,RIGHT=1.05,BASE=1.25,SPOTS=[1.2,1.35,1.5,1.65],SKETCH=[1.5,2.4],FILL=[2.45,3.6],LINES=[3.65,8.65],TRACED=.34,SHINE=.4,CROWN=[.4,.5];
/* Close on the wall while the name goes up. At BANG the WINNER sign slams into the bricks; the camera shakes and pulls back,
   the dancer knee slides down the road into the picture, and only then do the drums and the dancing start */
const FLY=.26,BANG=6.7,SLIDE=[BANG+.6,BANG+2],DANCE=SLIDE[1],BEAT=.5,FADE=DANCE+9.1,END=FADE+.6,STILL=DANCE+8;
const BODY=10,TRAIL=6,LIMBS=BODY+TRAIL*2,CAST=3;

/* ---------- shaders ---------- */
const VERT=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const HEAD=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
#define enc(c) sqrt(clamp((c)/6.,0.,1.))
#define dec(c) ((c)*(c)*6.)
`;
const BRICKS=HEAD+`uniform vec2 R;uniform float bumps;uniform int street;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}
const vec2 B=vec2(.25,.084);
vec4 brick(vec2 w){float row=floor(w.y/B.y);vec2 q=vec2(w.x+B.x*.5*mod(row,2.)+(h1(vec2(row,3.))-.5)*.02,w.y);vec2 id=vec2(floor(q.x/B.x),row),f=(fract(q/B)-.5)*B;
 f+=(vec2(ns(w*38.),ns(w*38.+9.))-.5)*.008;vec2 d=B*.5-.0065-abs(f);float e=min(d.x,d.y)-.004*max(0.,1.-min(max(d.x,0.),max(d.y,0.))/.01);
 return vec4(smoothstep(-.001,.008,e),id,h1(id+.5));}
// white glazed tiles, half a tile over on every other row
const vec2 TL=vec2(.30,.15);
vec4 tile(vec2 w){float row=floor(w.y/TL.y);vec2 q=vec2(w.x+TL.x*.5*mod(row,2.),w.y),id=vec2(floor(q.x/TL.x),row),f=abs((fract(q/TL)-.5)*TL);vec2 d=TL*.5-.0035-f;return vec4(smoothstep(-.0005,.006,min(d.x,d.y)),id,h1(id+.5));}
// a roller shutter: curved steel slats, a joint every couple of metres
float slat(vec2 w){return abs(sin(w.y*3.14159/.095));}
float post(vec2 w){return smoothstep(.035,.03,abs(fract(w.x/2.4+.5)-.5)*2.4);}
float hgt(vec2 w){if(street==1){vec4 q=tile(w);return q.x*.007+(ns(w*5.+q.yz)-.5)*.0012*q.x+q.w*.0006;}if(street==2)return pow(slat(w),.55)*.020+post(w)*.02+(ns(w*vec2(3.,9.))-.5)*.004;
 vec4 b=brick(w);float chip=smoothstep(.62,.75,ns(w*21.+b.yz*7.))*step(.6,h1(b.yz+2.2));
 return b.x*(.011+.004*b.w-chip*.005)+fb(w*55.)*.0045*mix(1.4,1.,b.x)+ns(w*190.)*.0012;}
void main(){vec2 w=v*R;vec4 b=brick(w);float h=hgt(w);
 if(bumps>.5){float e=.0024;vec3 n=normalize(vec3(h-hgt(w+vec2(e,0)),h-hgt(w+vec2(0,e)),e*1.05));
  float run=smoothstep(.42,.75,fb(vec2(w.x*5.,w.y*.55)))+.55*smoothstep(.9,0.,w.y)+(street>0?.5:0.);o=vec4(n*.5+.5,clamp(.25+run*.75,0.,1.));return;}
 float r=b.w,r2=h1(b.yz+7.7);vec3 c=mix(vec3(.30,.095,.06),vec3(.46,.19,.12),r);c=mix(c,vec3(.15,.07,.065),step(.8,r2));c=mix(c,vec3(.5,.29,.2),step(.93,h1(b.yz+4.1))*.7);
 c*=.62+.75*fb(w*vec2(34.,48.)+b.yz*3.);vec3 m=vec3(.27,.245,.225)*(.55+.7*fb(w*70.));c=mix(m,c,b.x);
 if(street==1){vec4 q=tile(w);c=vec3(.50,.52,.50)*(.86+.14*q.w)*(.86+.2*fb(w*3.));c=mix(c,vec3(.10,.09,.085),smoothstep(.93,.96,q.w)*.85);c=mix(vec3(.13,.125,.115)*(.5+fb(w*60.)),c,q.x);b.x=mix(.75,1.,q.x);}
 else if(street==2){float rust=smoothstep(.50,.68,fb(vec2(w.x*2.2,w.y*5.)+9.)+.25*smoothstep(.7,0.,w.y));c=vec3(.25,.275,.31)*(.55+.45*slat(w))*(.8+.3*fb(w*vec2(5.,40.)));c=mix(c,vec3(.30,.13,.06)*(.5+fb(w*50.)),rust*.8);b.x=1.;}
 else c=mix(c,vec3(.5,.46,.42),.35*smoothstep(.6,.82,fb(w*2.3+4.)));                                   // salt bloom
 c*=mix(1.,.45,smoothstep(.45,.72,fb(vec2(w.x*6.,w.y*.5)+30.)));                                   // water stains running down
 c*=mix(.35,1.,smoothstep(-.1,.7,w.y+fb(w*3.)*.4-.2));                                             // grime at the foot
 o=vec4(sqrt(c),b.x);}`;
const WALL=HEAD+`uniform vec2 R;uniform sampler2D tC,tN,tF,tL,tW,tG;uniform vec3 when;uniform vec3 eye;
uniform vec4 box[7];uniform float lit[7];uniform vec4 seg[7];uniform vec3 hue[7];uniform vec4 spot[4];uniform vec3 tint[4];uniform vec2 from[4];uniform vec3 washL,washR;uniform float bolt,ox,hit;uniform vec4 fly;
vec3 L(vec3 c){return pow(c,vec3(2.2));}
float on(float w,float t,float soft){return smoothstep(w-.002,w+soft,t)*step(w,.985);}
void main(){vec2 w=vec2((v.x-.5)*R.x+ox,v.y*R.y);vec4 C=texture(tC,v),N=texture(tN,v);vec3 c=C.rgb*C.rgb,n=normalize(N.xyz*2.-1.);float gap=C.a,wet=N.a,p=0.;
 vec3 T=texture(tW,v).rgb;vec4 F=texture(tF,v),K=texture(tL,v);float hold=mix(.72,1.,gap)*mix(.88,1.,smoothstep(.2,.5,c.r*2.+gap*.4));
 if(hit>0.){vec2 q=w-fly.xy;q.x*=.62;float R0=length(q),a=atan(q.y,q.x)*11./6.28318;a+=.35*sin(R0*17.+floor(a)*2.)+.16*sin(R0*41.);float id=floor(a),far=(.55+.55*fract(sin(id*12.99+3.)*437.58))*hit,line=abs(fract(a)-.5)*R0*6.28318/11.;float cr=smoothstep(.013*(1.-R0/far),.0,line-.002)*step(.16,R0)*step(R0,far);c*=1.-.88*cr;gap*=1.-cr;}
 float s=on(T.b,when.x,.02)*.75*hold;c=mix(c,vec3(.75,.85,.9),s);
 float f=F.a*on(T.r,when.y,.07)*hold;c=mix(c,L(F.rgb),f);float k=K.a*on(T.g,when.z,.012)*mix(.88,1.,gap);c=mix(c,L(K.rgb),k);p=max(f,k);
 n=normalize(mix(n,vec3(0,0,1),p*.35));
 vec3 E=normalize(eye-vec3(w,0.)),l=vec3(.010,.013,.030)*(1.+w.y*.3),sp=vec3(0.);float gl=mix(18.,60.,wet);
 for(int i=0;i<7;i++){if(lit[i]<.004)continue;vec2 a=seg[i].xy,b=seg[i].zw,ba=b-a;vec2 q=a+ba*clamp(dot(w-a,ba)/max(dot(ba,ba),1e-4),0.,1.);vec3 d=vec3(q-w,.16);float dd=dot(d,d);d/=sqrt(dd);float g=lit[i]*.30/(.07+dd*3.4);
  l+=hue[i]*g*(.22+.78*max(dot(n,d),0.));sp+=hue[i]*g*pow(max(dot(n,normalize(d+E)),0.),gl)*wet*.55;}
 for(int i=0;i<4;i++){vec2 u=w-spot[i].xy;vec2 ax=normalize(spot[i].xy-from[i]);u=vec2(dot(u,ax)*.8,dot(u,vec2(-ax.y,ax.x)))/spot[i].z;float r=length(u);float g=spot[i].w*(smoothstep(1.,.78,r)*(.6+.55*exp(-r*r*2.5))+.10*exp(-r*r*.7));vec3 d=normalize(vec3(from[i]-w,2.2));
  l+=tint[i]*g*(.06+.94*max(dot(n,d),0.));sp+=tint[i]*g*pow(max(dot(n,normalize(d+E)),0.),gl)*wet*.5;}
 l+=washL*max(dot(n,normalize(vec3(-1.2,.5,.7))),0.)*exp(-v.x*2.2)+washR*max(dot(n,normalize(vec3(1.2,.5,.7))),0.)*exp(-(1.-v.x)*2.2);
 l+=vec3(.55,.7,1.)*bolt*max(dot(n,normalize(vec3(-.5,1.2,.8))),0.);
 c=c*l+sp*mix(1.,.45,p);c+=L(K.rgb)*k*.02+L(F.rgb)*f*(1.-k)*(.06+.12*dot(l,vec3(.3)));
 vec3 g=L(texture(tG,v).rgb);float m=0.;for(int i=0;i<7;i++){if(i==2)continue;vec2 q=step(box[i].xy,w)*step(w,box[i].zw);m=max(m,q.x*q.y*(lit[i]+.012));}
 c+=g*m*4.2;{vec2 q=w-fly.xy;float a=fly.w;q=vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a))/fly.z+fly.xy;vec2 b=step(box[2].xy,q)*step(q,box[2].zw);if(lit[2]>-.012)c+=L(texture(tG,vec2((q.x-ox)/R.x+.5,q.y/R.y)).rgb)*b.x*b.y*(lit[2]+.012)*4.2;}o=vec4(enc(c),1.);}`;
const VIEW=HEAD+`uniform vec2 R;uniform sampler2D tA,tZ,tC,tH;uniform highp sampler2D tJ;uniform vec3 cam,ahead,side;uniform vec3 lens;uniform float t,asp,shine,fade,grain,ox,kerb;uniform vec4 ray[4];uniform vec2 wide[4];uniform vec3 tint[4];uniform float pow4[4];uniform vec4 can;uniform vec3 canc;uniform float bolt,lock;
uniform int crew;uniform vec4 bound[6],head[6],disc[6];uniform vec3 discX[6],discY[6],discZ[6];uniform vec3 suit[3],spotAt[3];uniform vec2 home[3];uniform vec4 dust,wash[3];
const int LIMBS=${LIMBS};
vec3 A(vec2 w,float lod){return dec(textureLod(tA,vec2((w.x-ox)/R.x+.5,w.y/R.y),lod).rgb);}
vec3 soft(vec2 w,float lod){float e=.6*exp2(lod)*R.x/float(textureSize(tA,0).x);return(A(w+vec2(e,e*.4),lod)+A(w+vec2(-e*.4,e),lod)+A(w-vec2(e,e*.4),lod)+A(w+vec2(e*.4,-e),lod))*.25;}
float fb(vec2 p){return texture(tZ,p).r*.5+texture(tZ,p*2.03+.3).g*.27+texture(tZ,p*4.1+.7).b*.15+texture(tZ,p*8.3).a*.08;}
vec4 hs(vec2 p){return textureLod(tZ,(floor(p)+.5)/256.,0.);}
vec2 inside(vec2 w){return vec2(clamp(w.x,ox-R.x*.47,ox+R.x*.47),clamp(w.y,0.,R.y*.96));}
// the glow of the far end of the street, the same whatever stands in front of it. d: which way we look
vec3 haze(vec3 d){return mix(vec3(.012,.030,.078),vec3(.13,.022,.085),pow(max(0.,-d.x/length(d)),22.));}
// the lit wall, and past the edge of the painted stretch, plain bricks in whatever light spills that far
vec3 wall(vec2 w,float lod,float glow){vec2 k=inside(w),o=w-k;float far=length(o);vec3 c=vec3(0.);
 if(far<.25){c=lod>2.?soft(k,lod):A(k,lod);if(glow>0.)c+=soft(k,3.)*.06+soft(k,5.)*.07+soft(k,6.5)*.04;}
 if(far>0.){vec3 b=textureLod(tC,vec2((w.x-ox)/R.x+.5,w.y/R.y),lod+.4).rgb;b*=b;vec3 l=soft(k,5.5)*5.*exp(-far*.75)+vec3(.012,.016,.035)+bolt*vec3(.4,.5,.7);c=mix(c,b*l,smoothstep(0.,.22,far))*smoothstep(8.5,6.,w.y);}
 return c;}
// everything that isn't road: the wall on the right, the buildings opposite, the lamps down the street
vec3 world(vec3 o,vec3 d,float lod,float glow){vec3 c;float dist;
 if(d.z<-.0001){float k=o.z/-d.z;vec2 h=o.xy+d.xy*k;dist=k*length(d);c=wall(h,lod+clamp(log2(dist/9.),0.,4.)*step(1.,lod),glow)*mix(.55,1.,smoothstep(0.,.05,h.y));}
 else{float k=max(10.-o.z,0.)/max(d.z,.0001);vec2 h=o.xy+d.xy*k;dist=k*length(d);vec2 q=vec2(h.x*.55,h.y*.62);vec4 r=hs(q+91.);vec2 f=abs(fract(q)-.5);float win=smoothstep(.32,.24,f.x)*smoothstep(.38,.30,f.y)*step(1.,q.y)*step(.58,r.x);
  float top=smoothstep(.3,0.,h.y-6.5-3.*hs(vec2(floor(h.x*.18),7.)).y);c=(vec3(.006,.007,.014)+win*mix(vec3(.55,.30,.10),vec3(.12,.30,.5),step(.6,r.y))*(.25+.75*r.z))*top;
  float sg=floor(h.x*.42);vec4 z=hs(vec2(sg,33.));float sx=abs(fract(h.x*.42)-.5);c+=mix(vec3(1.,.08,.3),vec3(.06,.5,1.),step(.5,z.y))*step(.45,z.x)*(exp(-pow(sx*11.,2.))*smoothstep(1.6,2.1,h.y)*smoothstep(4.6+z.z,4.1+z.z,h.y))*.9;}
 float fog=exp(-dist*.042);c=mix(haze(d),c,fog);
 for(int i=0;i<6;i++){float n=float(i);vec3 p=vec3(-7.-n*5.5,3.7,i%2==0?8.4:.9)-o;float k=dot(p,d)/dot(d,d);if(k<=0.)continue;float m=length(p-d*k)/(.16+k*.004),e=exp(-length(p)*.035);vec3 h=i%3==0?vec3(1.,.62,.28):i%3==1?vec3(1.,.25,.5):vec3(.3,.65,1.);c+=h*e*(smoothstep(1.15,.75,m)*1.3+.30/(1.+m*m*.35));}
 return c;}
vec3 rings(vec2 p,float k){vec2 q=p*k;vec4 h=hs(q);vec2 f=fract(q)-.5-(h.xy-.5)*.4;float a=fract(t*(.55+.4*h.z)+h.w*7.),r=length(f),d=r-a*.34;float w=sin(d*75.)*exp(-d*d*900.)*(1.-a)*step(.25,h.w)*smoothstep(.5,.4,max(abs(fract(q.x)-.5),abs(fract(q.y)-.5)));return vec3(f/max(r,.01)*w,abs(w));}
float beam(vec2 s,int i){vec2 a=ray[i].xy,b=ray[i].zw,d=b-a;float L2=dot(d,d),q=dot(s-a,d)/L2;float x=abs((s.x-a.x)*d.y-(s.y-a.y)*d.x)/sqrt(L2)/mix(wide[i].x,wide[i].y,clamp(q,0.,1.3));return exp(-x*x*3.2)*smoothstep(0.,.03,q)*smoothstep(1.06,.8,q)*mix(1.15,.45,q);}
float drops(vec2 s,float k,float sp,float sl){vec2 q=s*vec2(k,k*.085);q.x+=s.y*sl*k;q.y+=t*sp;q.y+=hs(vec2(floor(q.x),k)).x*9.;vec4 h=hs(q+k);vec2 f=fract(q);return smoothstep(.075,.0,abs(f.x-.2-.6*h.x))*smoothstep(0.,.55,f.y)*smoothstep(1.,.92,f.y)*step(.52,h.y)*h.z;}
// one ray against a head: a solid disc, 1 across the radius, with the avatar on both faces and a glowing rim. a is how much of it was hit
vec4 coin(vec2 s,int n,int j,vec3 h,float lod){const float T=.27;vec3 d=ahead+side*(s.x/lens.x)+vec3(0.,s.y/lens.x,0.),o=(cam-disc[n].xyz)/disc[n].w;d=vec3(dot(d,discX[n]),dot(d,discY[n]),dot(d,discZ[n]));o=vec3(dot(o,discX[n]),dot(o,discY[n]),dot(o,discZ[n]));
 float f=o.z>0.?1.:-1.;if(abs(d.z)>1e-5){float k=(T*f-o.z)/d.z;vec2 p=o.xy+d.xy*k;if(k>0.&&dot(p,p)<1.){p.x*=f;/* the back reads the right way round too */vec3 t=pow(textureLod(tH,vec2((float(j)+.5+p.x/2.6)/3.,.5+p.y/2.6),lod).rgb,vec3(2.2));float turned=abs(d.z)/length(d),sheen=exp(-pow((p.x+p.y*.45-d.x/length(d)*f*2.6)*2.6,2.));return vec4(t*1.5*(.6+.4*turned)+(h*.5+.25)*sheen*.22,1.);}}
 float A2=dot(d.xy,d.xy),B=dot(o.xy,d.xy),D=B*B-A2*(dot(o.xy,o.xy)-1.);if(D<0.)return vec4(0.);float k=(-B-sqrt(D))/A2,z=(o.z+d.z*k)/T;if(k<0.||abs(z)>1.)return vec4(0.);return vec4(mix(h*1.5,mix(h,vec3(1.),.75)*3.,smoothstep(.75,.25,abs(z))),1.);}
// the dancers, as tubes already flattened to the screen. up: 0 as they are, 1 upside down in the water
vec3 dancers(vec3 c,vec2 s,int up,float k){
 for(int j=0;j<crew;j++){int n=j*2+up;vec4 b=bound[n];float lit=b.w*k;if(lit<.004||distance(s,b.xy)>b.z)continue;float glow=0.,core=0.,tube=0.,trail=0.;
  for(int i=0;i<LIMBS;i++){vec4 e=texelFetch(tJ,ivec2(j*LIMBS+i,up*2),0),w=texelFetch(tJ,ivec2(j*LIMBS+i,up*2+1),0);vec2 ab=e.zw-e.xy,q=s-e.xy;float h=clamp(dot(q,ab)/max(dot(ab,ab),1e-7),0.,1.),z=mix(w.x,w.y,h),d=length(q-ab*h)/z;
   if(w.z>.99){tube=max(tube,smoothstep(1.12,.88,d));core=max(core,smoothstep(.62,.30,d));glow=max(glow,pow(max(0.,1.-d/15.),3.5));}else trail=max(trail,w.z*(smoothstep(1.,.2,d)*.8+.25*pow(max(0.,1.-d/6.),2.)));}
  vec3 h=suit[j];c+=h*lit*(glow*.85+trail*.8);c=mix(c,h*2.4+.12,tube*min(1.,.25+lit));c=mix(c,mix(h,vec3(1.),.78)*3.4*lit+.03,core);
  // the head: its halo narrows as it turns edge on
  vec4 H=head[n];vec2 q=(s-H.xy)/H.z;float L=length(q);if(L<3.5){vec3 N=discZ[n],V=normalize(disc[n].xyz-cam);vec2 ax=vec2(dot(N,side),N.y);ax/=max(length(ax),1e-4);float e=max(abs(dot(N,V)),.2);vec2 u=q/max(L,1e-4);float rim=1./length(vec2(dot(u,ax)/e,dot(u,vec2(-ax.y,ax.x))));c+=h*lit*.55*pow(clamp(1.-(L-rim)/2.,0.,1.),3.);
   if(L<1.35){float px=1./(lens.z*H.z),lod=clamp(log2(98.*px),0.,5.);vec4 S=vec4(0.);for(int i=0;i<4;i++){vec2 g=(vec2(i&1,i>>1)-.5)*.5/lens.z+(i==0||i==3?vec2(.12,-.12):vec2(-.12,-.12))/lens.z;S+=coin(s+g,n,j,h,lod);}if(S.a>0.)c=mix(c,S.rgb/S.a*(min(lit,1.4)+.03),S.a*.25*smoothstep(0.,.05,lit));}}}
 return c;}
void main(){vec2 s=(v*2.-1.)*vec2(asp,1.);vec3 r=ahead+side*(s.x/lens.x)+vec3(0.,s.y/lens.x,0.);bool road=r.y<0.&&(r.z>=0.||cam.y+r.y*cam.z/-r.z<0.)&&(r.z<=0.||cam.z-r.z*cam.y/r.y<10.);vec3 c;vec2 at;float foot=0.,wet=0.;vec2 rip=vec2(0.);
 vec3 lamps=vec3(0.);float cloud=.35+.95*fb(s*.16+vec2(t*.012,-t*.006)+fb(s*.1-t*.008)*.2);
 for(int i=0;i<4;i++)lamps+=tint[i]*pow4[i]*beam(s,i)*cloud;
 float away;
 if(!road){float k=r.z<-.0001?cam.z/-r.z:40.;at=cam.xy+r.xy*k;away=min(k,40.);c=world(cam,r,0.,1.);foot=at.y;}
 else{float d=-cam.y/r.y;away=d;vec3 P=cam+r*d;vec2 g=P.xz;at=vec2(g.x,0.);float near1=smoothstep(14.,3.,d);
  vec2 bp=g*vec2(.055,.095)+vec2(.13,.41);float big=texture(tZ,bp).r*.62+texture(tZ,bp*2.3+.3).g*.38;for(int j=0;j<crew;j++){vec2 q=g-home[j];big+=.11*exp(-dot(q,q)*.5);}
  float path=smoothstep(kerb+.01,kerb-.01,g.y);big-=path*.03;big+=.05*exp(-pow((g.y-kerb-.12)*5.,2.));                      // water gathers along the kerb
  float pool=smoothstep(.435,.49,big);vec2 e=vec2(.004,0.);float a0=fb(g*1.9),gr=texture(tZ,g*1.4).g;vec2 bump=vec2(a0-fb((g+e.xy)*1.9),a0-fb((g+e.yx)*1.9))*22.*near1;
  vec3 w1=rings(g,3.1),w2=rings(g+3.7,5.3);rip=((w1.xy+w2.xy*.7)*.13*near1+(vec2(fb(g*.5+t*.02),fb(g*.5+4.-t*.023))-.5)*.018);
  vec3 n=normalize(vec3(mix(bump*.13,rip,pool),1.)).xzy;vec3 rd=normalize(r);float fr=pow(1.-max(dot(-rd,n),0.),4.);vec3 q=reflect(rd,n);q.y=max(q.y,.02);
  vec3 mir=world(P,q,1.,0.);vec3 rough=vec3(0.);for(int i=0;i<4;i++){vec3 q2=normalize(vec3(rd.x,abs(rd.y)*(.5+float(i)*.6)+.03,rd.z));rough+=world(P,q2,4.5,0.);}rough*=.25;
  vec3 lamp=soft(inside(vec2(g.x,.5+P.z*.3)),6.)*exp(-max(g.y-2.,0.)*.18)+vec3(.012,.012,.026)+bolt*.12;for(int j=0;j<crew;j++){vec2 z=g-spotAt[j].xy;lamp+=suit[j]*spotAt[j].z*.09/(.14+dot(z,z));}
  vec3 tar=vec3(.055,.056,.062)*(.4+1.1*a0)*(.6+.8*gr);
  // paving, the kerb, double yellow lines and the dashes down the middle, all worn
  vec2 slab=abs(fract(vec2(g.x/.9,g.y/(kerb*.5)))-.5);float joint=smoothstep(.485,.497,max(slab.x,slab.y))*near1;vec3 pave=vec3(.13,.125,.13)*(.5+.8*a0)*(1.-.7*joint);tar=mix(tar,pave,path);
  float lip=smoothstep(.075,.055,abs(g.y-kerb+.05));tar=mix(tar,vec3(.24,.23,.23)*(.6+.6*a0)*(1.-.6*smoothstep(.48,.495,abs(fract(g.x/.9)-.5))),lip);float worn=smoothstep(.33,.52,a0+gr*.12);
  float yel=smoothstep(.042,.030,abs(g.y-kerb-.26))+smoothstep(.042,.030,abs(g.y-kerb-.42));tar=mix(tar,vec3(.62,.42,.04),yel*worn*.85);float dash=smoothstep(.06,.045,abs(g.y-kerb-3.55))*smoothstep(.02,.05,.31-abs(fract(g.x/3.)-.5));tar=mix(tar,vec3(.55),dash*worn*.8);
  vec3 dry=tar*(lamp*1.9+.012)+rough*(.05+.6*fr)*(.15+1.5*a0*a0);vec3 water=mir*(.50+.50*fr)+lamp*(w1.z+w2.z)*.14*near1+tar*lamp*.6;
  c=mix(dry,water,pool);c*=mix(.4,1.,smoothstep(0.,.10,P.z));c+=lamp*.035*smoothstep(.06,.02,abs(g.y-kerb-.005));c=mix(haze(r),c,exp(-d*.05));wet=mix(.16,.85,pool);
  vec2 jog=rip*vec2(1.5,3.5)*pool+(vec2(a0,gr)-.5)*.05*(1.-pool);c=dancers(c,s+jog*lens.x*.35,1,wet);}
 // mist: three sheets, thick low down and far off, lit by whatever is glowing behind it
 vec2 k0=inside(vec2(at.x,max(at.y,.35)));float past=length(at-inside(at));vec3 near=(soft(k0,6.)*.40+soft(inside(vec2(at.x*.6,1.2)),7.5)*.22)*exp(-past*.25)+haze(r)*.9*smoothstep(3.,14.,away)+vec3(.004,.006,.013);
 float hor=s.y/lens.x+ahead.y;
 for(int i=0;i<3;i++){float z=float(i),k=.13-.03*z;vec2 q=vec2(s.x+cam.x*(.2+z*.3),s.y*1.9)*k+vec2(t*(.010+.008*z)*(i==1?-1.:1.),z*.37-t*.003);float m=fb(q+fb(q*1.7+t*.01)*.22);
  float den=smoothstep(.42,.64,m)*(exp(-abs(hor+.10)*5.5)*.8+.08);c=mix(c,near*(.75+.5*m),clamp(den,0.,.8));}
 c+=lamps*mix(.42,.2,lock);c=dancers(c,s,0,1.);
 // the hit: dust rolling out from behind the sign, and sparks
 if(dust.w>0.&&dust.w<2.2){vec2 q=(s-dust.xy)/dust.z;q.y+=.12*dust.w*dust.w;float a=dust.w,m=length(q*vec2(.62,1.)),R0=.35+.95*(1.-exp(-a*3.2)),n=fb(q*.05+vec2(a*.012,-a*.02)+3.);float puff=smoothstep(R0+.25,R0-.15,m)*smoothstep(R0-.75,R0-.1,m+a*.1)*smoothstep(.28,.74,n)*exp(-a*1.7);c=mix(c,near*1.3+vec3(.16,.10,.085),clamp(puff*1.1,0.,.85));
  float g=atan(q.y,q.x*.62)*30./6.28318;vec4 h=hs(vec2(floor(g),5.));float rr=.25+(.8+2.2*h.x)*(1.-exp(-a*2.4))*.75,w=abs(fract(g)-.5)*m*6.28318/30.;c+=vec3(1.,.62,.22)*2.6*smoothstep(.014,.0,w)*smoothstep(.11,.0,abs(m-rr))*step(.35,h.y)*exp(-a*3.4);}
 for(int j=0;j<crew;j++)if(wash[j].w>.01){vec2 q=(s-wash[j].xy)/wash[j].z;float n=fb(q*vec2(.05,.07)+vec2(t*.16,-t*.09)),fan=exp(-abs(q.x)*1.5)*smoothstep(.75*exp(-q.x*q.x*.6)+.05,.0,q.y)*smoothstep(-.12,.03,q.y);c+=(near*2.5+suit[j]*.35+vec3(.10,.14,.2))*fan*smoothstep(.34,.76,n)*1.5*wash[j].w;}
 // the puff from the spray can
 vec2 cd=(s-can.xy)/can.z;float cr=length(cd);c+=canc*can.w*(exp(-cr*cr*900.)*.9+exp(-cr*cr*90.)*.30*(.4+fb(cd*2.+t*3.)*1.2));
 vec3 rl=near*1.6+lamps*.9+vec3(.012,.016,.028)+bolt*.25;float dr=drops(s,26.,2.6,.10)*.55+drops(s+3.1,42.,3.3,.08)*.38+drops(s+7.7,66.,3.9,.07)*.25;c+=rl*dr*.85;
 c*=1.-.5*smoothstep(.55,1.75,length(vec2(s.x/max(asp,1.),s.y*.8)*1.25));c=c*shine*fade;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.38);
 c+=(hs(gl_FragCoord.xy+grain).r-.5)*.035*(1.-c.g)*fade;o=vec4(c,1.);}`;

/* ---------- the paint ---------- */
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const FONT=z=>`${z}px Knewave,"Marker Felt","Arial Black",sans-serif`,NEON=z=>`${z}px "Tilt Neon","Arial Rounded MT Bold",system-ui,sans-serif`;
/* names to lines: a long name takes a line for each word, and players who tie share the wall */
const linesOf=names=>{const l=names.flatMap((n,who)=>{n=String(n).trim().toLocaleUpperCase();return(n.length>9?n.split(/\s+/):[n]).filter(Boolean).map(text=>({text,who}))});if(!l.length)return[{text:'?',who:0}];if(names.length>1&&names.length===l.length)l.forEach((q,i)=>{if(i<l.length-1)q.text+=' &'});return l};
/* the edges of whatever is drawn in some pixels, as closed loops of points in the order a hand would follow them */
function edges(k,grow){
 const{width:W,height:H,data:d}=k,on=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&d[(y*W+x)*4+3]>127,next=new Map(),V=W+1,add=(a,b)=>{const l=next.get(a);l?l.push(b):next.set(a,[b])};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(on(x,y)){const a=y*V+x;if(!on(x,y-1))add(a,a+1);if(!on(x+1,y))add(a+1,a+1+V);if(!on(x,y+1))add(a+1+V,a+V);if(!on(x-1,y))add(a+V,a)}
 const loops=[];for(const[start]of next){let a=start,l=[];while(next.get(a)?.length){l.push([a%V,Math.floor(a/V)]);a=next.get(a).pop()}if(l.length<24)continue;
  const n=l.length,p=[];for(let i=0;i<n;i+=4){let x=0,y=0;for(let j=-3;j<=3;j++){const q=l[(i+j+n)%n];x+=q[0]/7;y+=q[1]/7}p.push([x*grow,y*grow])}p.push(p[0]);loops.push(p)}
 return loops.sort((a,b)=>Math.min(...a.map(p=>p[0]))-Math.min(...b.map(p=>p[0])));
}
/* a hand's path with a clock on it: at(k) is the point it has reached, k 0-1 */
function track(loops){
 const s=[];let all=0;for(const l of loops)for(let i=1;i<l.length;i++){const n=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);s.push([l[i-1],l[i],all,all+=n])}
 return{at:k=>{const d=clamp(k)*all;let a=0,b=s.length-1;while(a<b){const m=a+b>>1;s[m][3]<d?a=m+1:b=m}const q=s[a];if(!q)return[0,0];const u=(d-q[2])/(q[3]-q[2]||1);return[mix(q[0][0],q[1][0],u),mix(q[0][1],q[1][1],u)]},
  /* paint the moment each bit is reached as a shade of grey, latest first so the first pass wins */
  stamp(c,w,t0,t1){c.lineCap=c.lineJoin='round';c.lineWidth=w;for(let i=s.length-1;i>=0;i--){const g=Math.round(255*mix(t0,t1,s[i][3]/all));c.strokeStyle=`rgb(${g},${g},${g})`;c.beginPath();c.moveTo(...s[i][0]);c.lineTo(...s[i][1]);c.stroke()}}};
}
function paint(names,looks,W,H,at){ // at: middle and size of the space for the name, in pixels
 const said=linesOf(names),lines=said.map(q=>q.text),coats=said.map(q=>pick('paint',looks?.[q.who]).colours),m=sheet(1,1).getContext('2d'),r=dice(lines.join().length*7+3);m.font=FONT(100);
 const wide=Math.max(...lines.map(l=>m.measureText(l).width)),gap=.98,z=Math.min(at.w/wide*100,at.h/(gap*(lines.length-1)+.95)),row=lines.map((l,i)=>({l,coat:coats[i],w:m.measureText(l).width*z/100,y:at.y+(i-(lines.length-1)/2)*z*gap+z*.35}));
 const face=(c,f)=>{c.font=FONT(z);c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin=c.lineCap='round';for(const q of row){c.save();c.translate(at.x,q.y);c.rotate(-.035);f(q.l,q);c.restore()}};
 const box={x0:at.x-Math.max(...row.map(q=>q.w))/2,x1:at.x+Math.max(...row.map(q=>q.w))/2,y0:row[0].y-z*.82,y1:row[row.length-1].y+z*.12};
 // body: overspray, a pale keyline, the block shadow, then the letters
 const body=sheet(W,H),b=body.getContext('2d');
 for(let i=0;i<46;i++){const x=mix(box.x0-z*.1,box.x1+z*.1,r()),y=mix(box.y0-z*.05,box.y1+z*.12,r()),q=z*(.25+r()*.35),g=b.createRadialGradient(x,y,0,x,y,q);const col=i%3?'20,150,255':'150,40,255';g.addColorStop(0,`rgba(${col},.20)`);g.addColorStop(1,`rgba(${col},0)`);b.fillStyle=g;b.fillRect(x-q,y-q,q*2,q*2)}
 const deep=9;for(const[w,n]of[[.20,5],[.115,4]]){b.lineWidth=z*w;for(let i=deep;i>=0;i--)face(b,(l,q)=>{b.strokeStyle=b.fillStyle=q.coat[n];b.translate(-i*z*.009,i*z*.012);b.strokeText(l,0,0);b.fillText(l,0,0)})}
 const text=sheet(W,H),x=text.getContext('2d');face(x,l=>{x.fillStyle='#fff';x.fillText(l,0,0)});
 x.globalCompositeOperation='source-in';const lh=z*gap,ink=sheet(W,H),k=ink.getContext('2d');
 for(const q of row){const g=k.createLinearGradient(0,q.y-z*.78,0,q.y+z*.06);[0,.36,.62,1].forEach((k,n)=>g.addColorStop(k,q.coat[n]));k.fillStyle=g;k.fillRect(0,q.y-z*.86,W,lh)}
 for(let i=0;i<70;i++){const X=mix(box.x0,box.x1,r()),Y=mix(box.y0,box.y1,r()),q=z*(.03+r()*.09);k.fillStyle=`rgba(255,255,255,${i%2?.10+r()*.16:.05+r()*.06})`;k.beginPath();k.arc(X,Y,q,0,7);k.fill()}
 x.drawImage(ink,0,0);b.drawImage(text,0,0);
 // specks that missed
 for(let i=0;i<240;i++){const X=mix(box.x0-z*.35,box.x1+z*.35,r()),Y=mix(box.y0-z*.25,box.y1+z*.35,r());b.fillStyle=[coats[0][3],coats[0][1],'#7fe9ff'][i%3]+(i%2?'88':'cc');b.beginPath();b.arc(X,Y,z*(.002+r()**4*.012),0,7);b.fill()}
 // the lines: outline, gleams, sparkles, crown, drips
 const lines2=sheet(W,H),c=lines2.getContext('2d');c.strokeStyle='#0a0312';face(c,l=>{c.lineWidth=z*.047;c.strokeText(l,0,0)});
 const gl=sheet(W,H),g=gl.getContext('2d');face(g,(l,q)=>{let X=-q.w/2;g.strokeStyle='#fff';for(const ch of l){g.font=FONT(z);const w=g.measureText(ch).width;if(ch!==' '){g.lineWidth=z*.036;g.beginPath();g.moveTo(X+w*.2,-z*.44);g.quadraticCurveTo(X+w*.23,-z*.6,X+w*.42,-z*.655);g.moveTo(X+w*.66,-z*.67);g.lineTo(X+w*.67,-z*.668);g.moveTo(X+w*.14,-z*.33);g.lineTo(X+w*.135,-z*.3);g.stroke()}X+=w}});
 g.globalCompositeOperation='destination-in';g.drawImage(text,0,0);c.drawImage(gl,0,0);
 const stars=[[box.x1+z*.06,box.y0+z*.10,.17],[box.x0-z*.09,box.y1-z*.16,.13],[mix(box.x0,box.x1,.63),box.y0-z*.05,.09]];
 const star=(X,Y,q)=>{c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,d=i%2?q*.17:q;c.lineTo(X+Math.cos(a)*d,Y+Math.sin(a)*d*1.25)}c.closePath();c.fillStyle='#fff';c.fill()};
 const cz=Math.min(z*.44,at.w*.16),cx=box.x0+Math.min(row[0].w*.2,cz*.8)+(Math.max(...row.map(q=>q.w))-row[0].w)/2,cy=box.y0-cz*.42+z*.05,crown=[[-.5,.32],[-.62,-.3],[-.26,.02],[-.02,-.52],[.26,.02],[.62,-.32],[.5,.32],[-.5,.32]].map(([X,Y])=>{const a=-.2;return[cx+(X*Math.cos(a)-Y*Math.sin(a))*cz,cy+(X*Math.sin(a)+Y*Math.cos(a))*cz]});
 c.lineJoin=c.lineCap='round';const crownPath=()=>{c.beginPath();crown.forEach(p=>c.lineTo(...p));c.closePath()};crownPath();c.strokeStyle='#0a0312';c.lineWidth=cz*.27;c.stroke();c.fillStyle='#ffd21f';c.fill();crownPath();c.strokeStyle='#fff6c9';c.lineWidth=cz*.075;c.stroke();
 // the edge of the letters, for the hand to follow
 const S=Math.max(2,Math.round(z/110)),small=sheet(W/S,H/S),sm=small.getContext('2d',{willReadFrequently:true});sm.drawImage(text,0,0,W/S,H/S);const solid=sm.getImageData(0,0,small.width,small.height);const walk=track(edges(solid,S)),crowned=track([crown]);
 const drips=[];for(let i=0,n=Math.round(clamp((box.x1-box.x0)/z*3,5,16));i<n;i++){const X=mix(box.x0+z*.12,box.x1-z*.12,(i+r()*.8)/n);let Y=-1;for(let j=solid.height-1;j>0;j--)if(solid.data[(j*solid.width+Math.round(X/S))*4+3]>200){Y=j*S;break}if(Y>0)drips.push({x:X-z*.045,y:Y+z*.09,len:z*(.12+r()**2*.5),w:z*(.014+r()*.014),col:coats[coats.length-1][[5,4,3][i%3]],a:.2+r()*.35})}
 for(const d of drips){c.strokeStyle=c.fillStyle=d.col;c.lineWidth=d.w;c.beginPath();c.moveTo(d.x,d.y-z*.04);c.lineTo(d.x,d.y+d.len);c.stroke();c.beginPath();c.ellipse(d.x,d.y+d.len,d.w*.8,d.w*1.2,0,0,7);c.fill()}
 for(const q of stars)star(q[0],q[1],q[2]*z);
 // the "when" map: red for the body, green for the lines, blue for the first sketch
 const zig=[];for(const q of row){const n=Math.max(4,Math.round(q.w/z*4.5)),l=[];for(let i=0;i<=n;i++){const X=at.x-q.w/2-z*.18+(q.w+z*.36)*i/n;l.push([X,q.y-z*(i%2?.88:-.2)])}zig.push(l)}
 const zags=track(zig),grey=()=>{const k=sheet(W,H),c=k.getContext('2d');return[k,c]};
 const[k1,c1]=grey();c1.fillStyle='#fff';c1.fillRect(0,0,W,H);zags.stamp(c1,z*.62,.56,.93);const[k0,c0]=grey();zags.stamp(c0,z*.42,0,.55);c0.globalCompositeOperation='destination-in';c0.drawImage(text,0,0);c1.drawImage(k0,0,0);
 const[k2,c2]=grey();c2.fillStyle='#fff';c2.fillRect(0,0,W,H);walk.stamp(c2,z*.11,0,TRACED);
 const shade=t=>{const q=Math.round(t*255);return`rgb(${q},${q},${q})`};{const[k,q]=grey();q.fillStyle=shade(SHINE);q.fillRect(0,0,W,H);q.globalCompositeOperation='destination-in';q.drawImage(gl,0,0);c2.drawImage(k,0,0)}
 for(const d of drips){const G=c2.createLinearGradient(0,d.y-z*.04,0,d.y+d.len+d.w*2);G.addColorStop(0,shade(d.a));G.addColorStop(.45,shade(d.a+.12));G.addColorStop(1,shade(Math.min(.97,d.a+.42)));c2.fillStyle=G;c2.fillRect(d.x-d.w*1.5,d.y-z*.04,d.w*3,d.len+d.w*3+z*.04)}
 c2.save();crowned.stamp(c2,cz*.62,CROWN[0],CROWN[1]);c2.restore();
 stars.forEach((q,i)=>{c2.fillStyle=shade(.51+i*.012);c2.fillRect(q[0]-q[2]*z*1.1,q[1]-q[2]*z*1.4,q[2]*z*2.2,q[2]*z*2.8)});
 const[k3,c3]=grey();c3.fillStyle='#fff';c3.fillRect(0,0,W,H);walk.stamp(c3,z*.02,0,.94);
 const when=sheet(W,H),w=when.getContext('2d');w.fillStyle='#fff';w.fillRect(0,0,W,H);[[k1,'#0ff'],[k2,'#f0f'],[k3,'#ff0']].forEach(([k,mask])=>{const q=k.getContext('2d');q.globalCompositeOperation='lighten';q.fillStyle=mask;q.fillRect(0,0,W,H);w.globalCompositeOperation='multiply';w.drawImage(k,0,0)});
 return{body,lines:lines2,when,walk,zags,crowned,box};
}

/* ---------- the neon signs: drawn once, each in its own patch of wall, brightness set as it runs ---------- */
function signs(o,W,H,px,view){ // view: {w: how wide the camera sees at the end, tall}
 const k=sheet(W,H),c=k.getContext('2d'),list=[],X=x=>W/2+(x-view.ox)*px,Y=y=>H-y*px;c.fillStyle='#000';c.fillRect(0,0,W,H);
 const glowing=(n,w,f)=>{c.save();c.globalCompositeOperation='lighter';for(const[b,a]of[[7,.35],[3,.5],[1.2,.8]]){c.shadowColor=n[0];c.shadowBlur=w*b*px;c.globalAlpha=a;c.fillStyle=c.strokeStyle=n[0];f(1)}c.shadowBlur=0;c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle=c.strokeStyle=n[1];f(1);c.fillStyle=c.strokeStyle=n[2];f(.42);c.restore()};
 const letters=(l,x,y,z,n)=>{c.font=NEON(z*px);c.textAlign='center';c.textBaseline='alphabetic';glowing(n,z*.09,k=>{if(k===1)c.fillText(l,X(x),Y(y));else{c.globalAlpha=.75;c.fillText(l,X(x),Y(y));c.globalAlpha=1}})};
 const tube=(p,w,n)=>{c.lineCap=c.lineJoin='round';glowing(n,w,k=>{c.lineWidth=w*px*k;c.beginPath();p.forEach(q=>c.lineTo(X(q[0]),Y(q[1])));c.stroke()})};
 const frame=(x,y,w,h,q,n)=>{glowing(n,q,k=>{c.lineWidth=q*px*k;c.beginPath();c.roundRect(X(x-w/2),Y(y+h/2),w*px,h*px,.09*px);c.stroke()})};
 const suit=(s,x,y,z,n)=>{const p=new Path2D;p.addPath(new Path2D(SUITS[s]),new DOMMatrix([z*px/24,0,0,z*px/24,X(x)-z*px/2,Y(y)-z*px/2]));c.lineJoin='round';glowing(n,z*.075,k=>{c.lineWidth=z*.075*px*k;c.stroke(p)})};
 const put=(rect,seg,n,power)=>list.push({rect,seg,hue:lin(n[0]).map(q=>q*power)});const word=[...(o.sign||'OH SHIT').toUpperCase()],e=view.w/2;
 const label=o.many?'WINNERS':'WINNER',long=o.many?1.95:1.7;
 if(view.tall){
  letters(word.join(''),0,3.05,.34,ICE);put([-2.2,2.93,1.8,3.7],[-.55,3.16,.55,3.16],ICE,1.1);
'HCDS'.split('').forEach((k,i)=>suit(k,-1.62,2.55-i*.42,.3,i%2?ICE:HOT));put([-2.2,1,-1.3,2.42],[-1.62,1.25,-1.62,2.5],['#a030c8'],1);
    letters(label,0,2.62,.25,HOT);frame(0,2.71,1.55,.37,.022,GOLD);put([-2.2,2.42,1.8,2.93],[-.6,2.71,.6,2.71],HOT,1.3);
 }else{
  const x=-2.62,n=word.length,z=.235,y0=1.36+(n-1)/2*z;word.forEach((ch,i)=>letters(ch,x,y0-i*z-.09,.25,ICE));frame(x,1.36,.38,n*z+.14,.02,HOT);put([-2.98,.22,-2.27,2.5],[x,.7,x,2.05],ICE,1.25);
  'HCDS'.split('').forEach((k,i)=>suit(k,-3.4,2.1-i*.48,.36,i%2?ICE:HOT));put([-4.1,.22,-2.98,2.5],[-3.4,.65,-3.4,2.1],HOT,1.25);
  letters(label,.1,2.2,.33,HOT);frame(.1,2.31,long,.45,.024,GOLD);put([-1.2,1.96,1.6,2.72],[-.55,2.31,.75,2.31],HOT,1.35);
 }
 const L=view.ox-view.RW*.46,E=view.ox+view.RW*.46,g=view.tall?.12:.35;tube([[L,.1],[-g,.1]],.026,ICE);put([-9,-1,0,.2],[L,.1,-g,.1],ICE,.55);tube([[g,.1],[E,.1]],.026,HOT);put([0,-1,9,.2],[g,.1,E,.1],HOT,.55);
 const top=view.tall?3.8:2.92;tube([[L,top],[E,top]],.022,['#8a2bff','#b98aff','#f3eaff']);put([-9,top-.1,9,top+.12],[L,top,E,top],['#7a20ff'],.6);
 return{k,list};
}

/* ---------- lights ---------- */
const dip=(t,at,len,to)=>{const q=Math.abs(t-at)/len;return q<1?mix(to,1,both(q)):1};
const strike=(t,at)=>t<at?0:part(t,at,at+.05)*(1-.85*part(t,at+.09,at+.13)*(1-part(t,at+.36,at+.44)))*(1+.5*Math.exp(-Math.max(0,t-at-.4)*5)); // on, nearly out, then on for good
function lights(t,v){
 const n=strike(t,LEFT),h=strike(t,RIGHT),w=t<BANG-FLY?-.012/* not there yet */:t<BANG?part(t,BANG-FLY,BANG-FLY*.5):(1+1.6*Math.exp(-(t-BANG)*3.5))*(.93+.07*Math.cos(t*2.6)),c=t%5.3;
 const lit=[n*dip(c,3.1,.1,.35)*dip(c,3.7,.08,.6),h*dip((t+2)%6.1,2.2,.09,.4),w,strike(t,BASE),strike(t,BASE+.25),strike(t,BASE+.5)];
 return lit;
}
function lamps(t,v){ // four spotlights: they sweep, find the wall, and lock on to the name at the bang
 const lock=both(part(t,BANG-.35,BANG)),b=v.name,tall=v.tall,[lo,hi]=v.sweep;
 return[0,1,2,3].map(i=>{const on=t<SPOTS[i]?0:part(t,SPOTS[i],SPOTS[i]+.05)*(1+.8*Math.exp(-(t-SPOTS[i])*7)),s=[.95,-1.1,.72,-.83][i],p=[0,2.1,4.2,1.2][i],a=t*s+p;
  const sweep=[mix(lo,hi,.5+.5*Math.sin(a)),b.y+Math.cos(a*1.31+i)*(tall?.8:.62)],home=[b.x+(i-1.5)/1.5*b.w*.36+Math.sin(a*.8)*b.w*.10,b.y+Math.cos(a)*.07];
  return{on:on*mix(i>1?.8:1,1.15,lock),x:mix(sweep[0],home[0],lock),y:mix(sweep[1],home[1],lock),r:mix(tall?.42:.52,Math.max(b.w*.26,b.h*.72,.4),lock),from:[[lo-.4,7],[hi+.1,6],[mix(lo,hi,.35),7],[mix(lo,hi,.7),6.5]][i]}});
}
const TINT=[[1,.16,.42],[.12,.55,1],[1,.86,.70],[.72,.36,1]];

/* ---------- the dancer ---------- */
/* A pose is where the hips, chest, hands and feet are, and which way the head points; the elbows and knees are worked out from
   that, so limbs never stretch. face is which way the avatar looks (left out: at the camera). In metres: x across the dancer, y up from the road, z towards the camera. */
const V={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len:a=>Math.hypot(...a),mix:(a,b,k)=>a.map((x,i)=>mix(x,b[i],k)),dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]},unit=a=>{const n=V.len(a)||1;return a.map(x=>x/n)};
const THIGH=.42,SHIN=.42,UPPER=.30,FORE=.29,SPINE=.5,SKULL=.19,HEAD_AT=.30;
const bend=(a,b,m,n,way)=>{let d=V.sub(b,a),q=V.len(d);const u=unit(d),far=(m+n)*.995;if(q>far){b=V.add(a,u,far);q=far}q=Math.max(q,Math.abs(m-n)+.02);const x=(m*m-n*n+q*q)/(2*q),h=Math.sqrt(Math.max(0,m*m-x*x)),w=unit(V.add(way,u,-V.dot(way,u)));return[V.add(V.add(a,u,x),w,h),b]};
const flat=(a,r,y=0)=>[Math.cos(a)*r,y,Math.sin(a)*r];
const MOVES={
 /* on the knees, leaning back, arms flung wide */
 slide(b){const w=Math.sin(b*9)*.02;return{hip:[0,.34,-.08],chest:[0,.82,-.24+w],look:[0,1,-.12],face:[0,.15,1],hl:[-.72,1.04+w,.02],hr:[.72,1.04-w,.02],fl:[-.20,.04,-.37],fr:[.20,.04,-.37],kl:[-.16,-.15,.26],kr:[.16,-.15,.26],el:[-.2,-1,-.3],er:[.2,-1,-.3]}},
 /* standing, rocking from foot to foot, arms swinging open and crossed */
 rock(b){const p=b*Math.PI/1,s=Math.sin(p),u=Math.max(0,s),d=Math.max(0,-s),hop=Math.abs(Math.sin(p))*.05;
  return{hip:[s*.07,.76+hop,.02],chest:[s*.13,1.24+hop,.09],look:[s*.25,1,.12],face:[s*.45,0,1],hl:[-.22-.42*Math.abs(s)+.2*u,1.02+.22*u,.30],hr:[.22+.42*Math.abs(s)-.2*d,1.02+.22*d,.30],fl:[-.17+.42*d,.03+.16*Math.sin(Math.PI*d)*.6,.05+.34*d],fr:[.17-.42*u,.03+.16*Math.sin(Math.PI*u)*.6,.05+.34*u],kl:[-.5,.1,1],kr:[.5,.1,1],el:[-1,-.4,-.2],er:[1,-.4,-.2]}},
 /* down on the hands, legs running round in a circle */
 six(b){const a=b*Math.PI,q=flat(a,1),c=Math.cos(a*.5)**2;
  return{hip:V.add([0,.34,0],q,.06),chest:V.add([0,.60,0],q,-.32),look:unit([-q[0]*.6,.9,-q[2]*.6+.35]),face:[-q[0]*.6,0,1],hl:mix(0,1,c)>.5?V.add([-.1,.02,0],q,-.55):V.add([-.1,.02+.9*(1-c*2),.1],q,-.6),hr:c<.5?V.add([.1,.02,0],q,-.55):V.add([.1,.02+.9*(c*2-1),.1],q,-.6),
   fl:V.add(flat(a+.25,.86),[0,.05,0]),fr:V.add(flat(a-1.5,.55),[0,.04+.08*Math.abs(Math.sin(a)),0]),kl:[0,1,0],kr:[0,1,.3],el:[-1,.2,-.6],er:[1,.2,-.6]}},
 /* on the shoulders, legs wide and high, whirling */
 mill(b){const a=b*Math.PI*1.25,q=flat(a,1),p=flat(a+Math.PI/2,1),w=Math.sin(a*1.0)*.12;
  return{hip:V.add([0,.42+w*.4,0],q,.10),chest:V.add([0,.17,0],q,-.30),look:unit([-q[0],.28,-q[2]]),face:[p[0]*.5,.55,.85],hl:V.add(V.add([0,.05,0],q,-.25),p,-.50),hr:V.add(V.add([0,.05,0],q,-.25),p,.50),fl:V.add(V.add([0,.86+w,0],q,.52),p,-.52),fr:V.add(V.add([0,.86-w,0],q,.52),p,.52),kl:p.map(x=>-x),kr:p,el:p.map(x=>-x),er:p}},
 /* balanced on the head and spinning, legs like a propeller */
 spin(b){const a=b*Math.PI*1.5,q=flat(a,1),lean=[Math.sin(a*.5)*.05,0,Math.cos(a*.5)*.04],k=.5+.5*Math.sin(b*1.4),p=flat(a+Math.PI/2,1);
  return{hip:V.add([0,.98,0],lean),chest:[0,.49,0],look:[Math.sin(a*.5)*.06,-1,0],face:p,hl:V.add([0,.34+.22*k,0],q,-.52),hr:V.add([0,.34+.22*k,0],q,.52),fl:V.add([lean[0],1.42-.18*k,0],q,.66),fr:V.add([lean[0],1.42-.18*k,0],q,-.66),kl:[q[0],1,q[2]],kr:[-q[0],1,-q[2]],el:[0,-1,0],er:[0,-1,0]}},
 /* the freeze: all the weight on one hand, one leg kicked out */
 hold(b){const w=Math.sin(b*2.2)*.012;
  return{hip:[-.10+w,.98,0],chest:[.10,.56,.03],look:[.8,-.06,.3],face:[Math.sin(b*1.1)*.3-.1,0,1],hl:[.02,.01,.02],hr:[.52,.98+w,.28],fl:[-.80+w,1.30,.05],fr:[.24+w,1.50,.10],kl:[-.2,1,.2],kr:[1,.3,.3],el:[-1,.1,.3],er:[.3,-1,.2]}},
};
/* in beats from the end of the slide. The same round then repeats for as long as anyone watches */
const routine=(...m)=>{let at=0;return m.map(([n,len])=>[n,at,at+=len])},ROUND=18.5;
/* the chosen move gets the longest turn, last before the freeze, or a longer freeze */
const ROUTINES={headspin:routine(['rock',3.5],['six',3],['mill',2.5],['spin',5],['hold',4.5]),windmill:routine(['rock',3.5],['six',2.5],['spin',2.5],['mill',5.5],['hold',4.5]),footwork:routine(['rock',3],['mill',2.5],['spin',2.5],['six',6],['hold',4.5]),freeze:routine(['rock',3],['six',2.5],['mill',2],['spin',2.5],['hold',8.5])};
const danceAt=(t,j,move)=>{const ROUTINE=ROUTINES[move],b=(t-DANCE)/BEAT,at=b+j*.7;if(b<0)return MOVES.slide(b);
 const x=b%ROUND,i=ROUTINE.findIndex(m=>x<m[2]),m=ROUTINE[i],p=MOVES[m[0]](at),k=part(x,m[1],m[1]+(b<1?.9:.5));
 if(k>=1)return p;const f=MOVES[b<ROUND&&!i?'slide':ROUTINE[(i+ROUTINE.length-1)%ROUTINE.length][0]](at),e=both(k);if(V.dot(f.face,p.face)<0)f.face=f.face.map(x=>-x);/* both sides look the same, so turn the short way */return Object.fromEntries(Object.keys(p).map(n=>[n,V.mix(f[n],p[n],e)]))};
/* where the dancer is: far down the road, then sliding up to their spot */
const placeAt=(t,p,j)=>{const k=part(t,SLIDE[0]+j*.12,SLIDE[1]),far=9.5*(1-k)**1.8;return{...p,x:p.x-far,z:p.z-far*.05,turn:mix(Math.PI/2,p.turn,both(part(t,SLIDE[1]-.3,SLIDE[1]+.4)))}};
/* every joint of a pose, in the street */
function joints(p,place){
 const chest=V.add(p.hip,unit(V.sub(p.chest,p.hip)),SPINE),[kl,fl]=bend(p.hip,p.fl,THIGH,SHIN,p.kl),[kr,fr]=bend(p.hip,p.fr,THIGH,SHIN,p.kr),[el,hl]=bend(chest,p.hl,UPPER,FORE,p.el),[er,hr]=bend(chest,p.hr,UPPER,FORE,p.er),up=unit(p.look),neck=V.add(chest,up,HEAD_AT-SKULL*1.02),head=V.add(chest,up,HEAD_AT);
 const low=Math.min(fl[1],fr[1],hl[1],hr[1],kl[1],kr[1],p.hip[1],chest[1],head[1]-SKULL+.03),drop=low<.03?.03-low:0,{x,z,turn,size}=place,c=Math.cos(turn)*size,s=Math.sin(turn)*size,w=q=>[x+q[0]*c+q[2]*s,(q[1]+drop)*size,z-q[0]*s+q[2]*c],aim=q=>unit([q[0]*c+q[2]*s,q[1]*size,-q[0]*s+q[2]*c]);
 const front=unit(V.add(p.face,up,-V.dot(p.face,up))),across=[up[1]*front[2]-up[2]*front[1],up[2]*front[0]-up[0]*front[2],up[0]*front[1]-up[1]*front[0]];
 return{limbs:[[p.hip,chest],[chest,neck],[p.hip,kl],[kl,fl],[p.hip,kr],[kr,fr],[chest,el],[el,hl],[chest,er],[er,hr]].map(l=>l.map(w)),head:w(head),axes:[across,up,front].map(aim),feet:[w(fl),w(fr)]};
}
/* the avatar as a picture for the head. a: {outline,detail} (24 x 24 paths), {letter} or {photo: an image}, and tint: [tube, glow, core] */
function face(c,x,z,a){
 const[tube,glow,core]=a.tint,m=x+z/2,r=z/2.7;c.save();c.beginPath();c.arc(m,z/2,r,0,7);c.closePath();const g=c.createRadialGradient(m,z/2,0,m,z/2,r);g.addColorStop(0,'#2a0d1c');g.addColorStop(1,'#0a0306');c.fillStyle=g;c.fill();c.save();c.clip();
 if(a.photo){const p=a.photo,w=p.naturalWidth||p.width,h=p.naturalHeight||p.height,q=2*r/Math.min(w,h);c.drawImage(p,m-w*q/2,z/2-h*q/2,w*q,h*q)}
 else if(a.outline){const q=2*r*.70/24;c.translate(m-12*q,z/2-12*q);c.scale(q,q);c.lineCap=c.lineJoin='round';const o=new Path2D(a.outline),d=new Path2D(a.detail||'');c.strokeStyle=tube;for(const[w,k]of[[4.6,.16],[2.9,.3],[1.9,1]]){c.globalAlpha=k;c.lineWidth=w;c.stroke(o)}c.globalAlpha=1;c.fillStyle='#0a0306';c.fill(o);c.strokeStyle=core;c.lineWidth=.8;c.stroke(o);c.strokeStyle=tube;c.lineWidth=1.7;c.stroke(d);c.strokeStyle=core;c.lineWidth=.8;c.stroke(d)}
 else{c.font=NEON(r*1.35);c.textAlign='center';c.textBaseline='alphabetic';c.shadowColor=glow;c.shadowBlur=r*.3;c.fillStyle=tube;const l=a.letter||'?';c.fillText(l,m,z/2+r*.47);c.shadowBlur=0;c.fillStyle=core;c.fillText(l,m,z/2+r*.47)}
 c.restore();for(const[w,k]of[[.26,.18],[.15,.45],[.085,1]]){c.globalAlpha=k;c.lineWidth=r*w;c.strokeStyle=k<1?glow:tube;c.beginPath();c.arc(m,z/2,r,0,7);c.stroke()}c.globalAlpha=1;c.strokeStyle=core;c.lineWidth=r*.03;c.beginPath();c.arc(m,z/2,r,0,7);c.stroke();c.restore();
}

/* ---------- putting it on the screen ---------- */
function make(cv,o){
 const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!o.keep});if(!gl)return null;
 const prog=f=>{const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);const u={};return{p,u:n=>n in u?u[n]:u[n]=gl.getUniformLocation(p,n)}};
 let P;try{P={bricks:prog(BRICKS),wall:prog(WALL),view:prog(VIEW)}}catch(e){console.warn('Winner scene:',e.message);return null}
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const tex=(set,mips,wrap)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);set();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const a of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,wrap||gl.CLAMP_TO_EDGE);if(mips)gl.generateMipmap(gl.TEXTURE_2D);return t};
 const blank=(w,h,mips,wrap)=>tex(()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null),mips,wrap),pic=(k,mips)=>tex(()=>{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,k);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)},mips);
 const r=dice(99),fuzz=tex(()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.from({length:262144},()=>r()*256)),true,gl.REPEAT);
 const aim=(p,t,w,h)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t);gl.viewport(0,0,w,h);gl.useProgram(p.p)},use=(p,n,i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u(n),i)},go=()=>gl.drawArrays(gl.TRIANGLES,0,3);
 const target=t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f};
 let S=null,Q=1; // S: everything that depends on the shape of the screen; Q: quality, lowered if frames come too slowly
 function build(asp){
  if(S){for(const t of[...S.all,S.wall])gl.deleteTexture(t);for(const f of[...S.fbs,S.wf])gl.deleteFramebuffer(f)}
  const tall=asp<1,RW=tall?4.4:7,RH=tall?4:3.2,ox=tall?-.35:-.72,px=Math.min(2048/RW,2048/RH),W=Math.round(RW*px),H=Math.round(RH*px);
  const seat=tall?{x:.02,y:1.86,w:1.95,h:.95}:{x:.05,y:1.12,w:3.8,h:1.05};
  const p=paint(o.names,o.looks,W,H,{x:W/2+(seat.x-ox)*px,y:H-seat.y*px,w:seat.w*px,h:seat.h*px}),name={x:seat.x,y:seat.y,w:(p.box.x1-p.box.x0)/px,h:(p.box.y1-p.box.y0)/px};
  const cast=Math.min(CAST,o.avatars?.length||0),v={tall,ox,RW,name,cast,sign:tall?[0,2.71]:[.1,2.31],kerb:tall?.72:1.25,sweep:tall?[-1.7,1.3]:[-3.3,2.1],shot:shot(asp,tall)},g=signs({...o,many:o.names.length>1},W,H,px,v);
  const Z=256,heads=sheet(Z*CAST,Z),hc=heads.getContext('2d');for(let j=0;j<cast;j++)face(hc,Z*j,Z,o.avatars[j]);
  v.places=Array.from({length:cast},(_,j)=>{const c=v.shot,q=[0,-.21,.17][j]*(tall?.75:1),deep=c.stand[1]*(1+(j?.16+j*.05:0)),m=c.stand[0]+q+(cast>1&&!tall?.09:0),x=c.x+c.f[0]*deep+c.r[0]*m*deep,z=c.z+c.f[1]*deep+c.r[1]*m*deep;return{x,z,move:pick('move',o.looks?.[j]).id,turn:Math.atan2(c.x-x,c.z-z),size:(tall?.78:1)*(cast>1?.88:1)}});
  const col=blank(W,H,true),bump=blank(W,H,true),fbs=[target(col),target(bump)];fbs.forEach((f,i)=>{aim(P.bricks,f,W,H);gl.uniform2f(P.bricks.u('R'),RW,RH);gl.uniform1f(P.bricks.u('bumps'),i);gl.uniform1i(P.bricks.u('street'),LOOKS.street.indexOf(pick('street',o.looks?.[0])));go()});for(const t of[col,bump]){gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D)}
  const pics=[p.body,p.lines,p.when,g.k,heads].map((k,i)=>pic(k,i!==2));
  S={asp,W,H,RW,RH,ox,px,v,p,g,col,bump,pics,all:[col,bump,...pics],fbs};size();
 }
 function size(){if(S.wall){gl.deleteTexture(S.wall);gl.deleteFramebuffer(S.wf)}S.Q=Q;S.aw=Math.round(S.W*Q);S.ah=Math.round(S.H*Q);S.wall=blank(S.aw,S.ah,true,gl.MIRRORED_REPEAT);S.wf=target(S.wall)}
 /* where the camera ends up: beside the road, looking along it, with the wall on the right. f and r: which way is ahead and which is right,
    across the ground. sx, sy: the picture slid sideways and up without turning, so upright things stay upright. stand: where the dancer goes */
 function shot(asp,tall){
  const a=(tall?50:58)*Math.PI/180,q={f:[-Math.sin(a),-Math.cos(a)],r:[Math.cos(a),-Math.sin(a)],a};
  return tall?{...q,x:2.75,y:1.75,z:3.75,F:1.62,sx:.285-clamp(asp-.46,0,.5)*.5,sy:-.20,stand:[.262-clamp(asp-.46,0,.5)*.55,2.75]}:{...q,x:3.3,y:1.35,z:4.2,F:clamp(asp/.89,1.62,2.15),sx:.02,sy:-.085,stand:[-.37,3.1]};
 }
 /* first it is close to the wall and nearly square on, easing up from the water and in; the hit knocks it about, and it swings back
    and round to the long view down the street */
 const camera=(t,v)=>{const s=v.shot,tall=v.tall,rise=both(part(t,.1,2.2)),k=both(part(t,BANG+.12,BANG+1.75)),q=t-BANG,hit=q>0?Math.exp(-q*4.2):0,lean=both(part(t,DANCE,END+4))*.25,sway=Math.sin(t*.43)*.03,push=.3*part(t,1,BANG);
  const near=tall?{x:1.02,y:1.9,z:3.95-push,a:.26,sx:.02,sy:.02}:{x:1.06,y:1.4,z:3.2-push,a:.34,sx:.0,sy:.05},a=mix(near.a,s.a,k),far=[s.x+s.f[0]*lean,s.z+s.f[1]*lean];
  return{x:mix(near.x,far[0],k)+sway+hit*Math.sin(q*47)*.05,y:mix(mix(.4,near.y,rise),s.y,k)+hit*Math.sin(q*61+1)*.09,z:mix(near.z,far[1],k)+hit*Math.sin(q*39)*.06,F:s.F,f:[-Math.sin(a),-Math.cos(a)],r:[Math.cos(a),-Math.sin(a)],sx:mix(near.sx,s.sx,k)+hit*Math.sin(q*53)*.022,sy:mix(mix(near.sy+.05,near.sy,rise),s.sy,k)+hit*Math.cos(q*44)*.03}};
 const web=new Float32Array(LIMBS*CAST*4*4),bones=tex(()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,LIMBS*CAST,4,0,gl.RGBA,gl.FLOAT,web));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 /* the dancers' tubes, flattened to the screen twice: as they are, and upside down under the road for the reflection */
 function dance(t,v,see){
  const bound=[],head=[],disc=[],axes=[[],[],[]],R=.026;
  v.places.forEach((spot,j)=>{const at=placeAt(t,spot,j),now=joints(danceAt(t,j,spot.move),at),lit=part(t,SLIDE[0]+j*.12,SLIDE[0]+j*.12+.12)*(t<DANCE?1:dip(t%5.3,2.4,.08,.6)),l=[...now.limbs.map(q=>[...q,R,R,1])];
   for(const f of[0,1]){let a=now.feet[f];for(let i=1;i<=TRAIL;i++){const b=joints(danceAt(t-i*.035,j,spot.move),placeAt(t-i*.035,spot,j)).feet[f],k=.55*(1-(i-1)/TRAIL)*clamp(V.len(V.sub(a,b))*9-.25)*(t>SLIDE[0]+.2?1:0);l.push([a,b,R*1.3*(1-(i-1)/TRAIL*.7),R*1.3*(1-i/TRAIL*.7),Math.min(.9,k)]);a=b}}
   for(const up of[0,1]){const flip=q=>up?[q[0],-q[1],q[2]]:q;let x0=9,x1=-9,y0=9,y1=-9,big=0;
    l.forEach(([a,b,m,n,k],i)=>{const p=see(...flip(a)),q=see(...flip(b)),o=(j*LIMBS+i)*4,row=LIMBS*CAST*4;web.set([p[0],p[1],q[0],q[1]],row*up*2+o);web.set([m*at.size*p[2],n*at.size*q[2],k,0],row*(up*2+1)+o);for(const e of[p,q]){x0=Math.min(x0,e[0]);x1=Math.max(x1,e[0]);y0=Math.min(y0,e[1]);y1=Math.max(y1,e[1]);big=Math.max(big,e[2])}});
    const h=see(...flip(now.head));bound.push((x0+x1)/2,(y0+y1)/2,Math.hypot(x1-x0,y1-y0)/2+big*.62,lit);head.push(h[0],h[1],SKULL*at.size*h[2],0);disc.push(...flip(now.head),SKULL*at.size);now.axes.forEach((a,i)=>axes[i].push(...flip(a)))}});
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bones);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,LIMBS*CAST,4,gl.RGBA,gl.FLOAT,web);
  const fill=(a,n)=>[...a,...Array(n-a.length).fill(0)];return{bound:fill(bound,24),head:fill(head,24),disc:fill(disc,24),axes:axes.map(a=>fill(a,18))};
 }
 function draw(t){
  const w=cv.width,h=cv.height,asp=w/h;if(!S||Math.abs(S.asp-asp)>.004)build(asp);else if(S.Q!==Q)size();const{v,px,W,H}=S,c=camera(t,v),lit=lights(t,v),sp=lamps(t,v);
  const see=(x,y,z)=>{const X=x-c.x,Z=z-c.z,d=Math.max(.15,X*c.f[0]+Z*c.f[1]),k=c.F/d;return[(X*c.r[0]+Z*c.r[1])*k-c.sx*c.F,(y-c.y)*k-c.sy*c.F,k]};
  const bolt=t<BOLT?0:Math.exp(-(t-BOLT)*5)*2.2,bang=t<BANG?0:Math.exp(-(t-BANG)*2.6),beat=t<SPOTS[0]?0:part(t,SPOTS[0],SPOTS[0]+1);
  // the flashing lights: two slow beacons, one each side, taking turns, well under three flashes a second
  const blink=q=>beat*Math.max(0,Math.sin(t*Math.PI*1.5+q))**3*1.5;
  let p=P.wall;aim(p,S.wf,S.aw,S.ah);use(p,'tC',0,S.col);use(p,'tN',1,S.bump);['tF','tL','tW','tG'].forEach((n,i)=>use(p,n,i+2,S.pics[i]));
  gl.uniform2f(p.u('R'),S.RW,S.RH);gl.uniform3f(p.u('when'),part(t,...SKETCH),part(t,...FILL),part(t,...LINES));gl.uniform3f(p.u('eye'),c.x,c.y,c.z);
  const L=S.g.list;gl.uniform4fv(p.u('box'),[...L.flatMap(q=>q.rect),0,0,0,0].slice(0,28));gl.uniform1fv(p.u('lit'),[...lit,0]);gl.uniform4fv(p.u('seg'),[...L.flatMap(q=>q.seg),0,0,0,0]);gl.uniform3fv(p.u('hue'),[...L.flatMap(q=>q.hue),0,0,0]);
  gl.uniform4fv(p.u('spot'),sp.flatMap(q=>[q.x,q.y,q.r,q.on*1.8]));gl.uniform3fv(p.u('tint'),TINT.flat());gl.uniform2fv(p.u('from'),sp.flatMap(q=>q.from));
  const a=blink(0),b=blink(Math.PI);gl.uniform3f(p.u('washL'),1.0*a,.08*a,.26*a);gl.uniform3f(p.u('washR'),.07*b,.36*b,1.15*b);gl.uniform1f(p.u('bolt'),bolt);gl.uniform1f(p.u('ox'),S.ox);{const k=part(t,BANG-FLY,BANG)**2,q=t-BANG,rattle=q>0?Math.exp(-q*7)*Math.sin(q*55)*.035:0;gl.uniform4f(p.u('fly'),...v.sign,mix(4.5,1,k),mix(.5,0,k)+rattle);gl.uniform1f(p.u('hit'),q>0?out(part(q,0,.14)):0)}go();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,S.wall);gl.generateMipmap(gl.TEXTURE_2D);
  const d=dance(t,v,see),hues=(o.avatars||[]).slice(0,CAST).map(a=>lin(a.tint[0]));while(hues.length<CAST)hues.push([0,0,0]);
  p=P.view;aim(p,null,w,h);use(p,'tC',2,S.col);use(p,'tH',3,S.pics[4]);use(p,'tJ',4,bones);use(p,'tA',0,S.wall);
  gl.uniform1i(p.u('crew'),v.cast);gl.uniform4fv(p.u('bound'),d.bound);gl.uniform4fv(p.u('head'),d.head);gl.uniform4fv(p.u('disc'),d.disc);['discX','discY','discZ'].forEach((n,i)=>gl.uniform3fv(p.u(n),d.axes[i]));gl.uniform3fv(p.u('suit'),hues.flat());gl.uniform3fv(p.u('spotAt'),[0,1,2].flatMap(j=>{if(!v.places[j])return[0,0,0];const q=placeAt(t,v.places[j],j);return[q.x,q.z,part(t,SLIDE[0]+j*.12,SLIDE[0]+.3)]}));gl.uniform2fv(p.u('home'),[0,1,2].flatMap(j=>v.places[j]?[v.places[j].x,v.places[j].z]:[0,-99]));gl.uniform4fv(p.u('wash'),[0,1,2].flatMap(j=>{if(!v.places[j])return[0,0,1,0];const q=placeAt(t,v.places[j],j),h=see(q.x-.15,0,q.z);return[...h,part(t,SLIDE[0],SLIDE[0]+.15)*(1-part(t,SLIDE[1]-.35,SLIDE[1]+.25))]}));{const b=v.sign,h=see(b[0],b[1],.1);gl.uniform4f(p.u('dust'),...h,t-BANG)};gl.uniform1f(p.u('ox'),S.ox);gl.uniform1f(p.u('kerb'),v.kerb);
  gl.uniform3f(p.u('ahead'),c.f[0]+c.r[0]*c.sx,c.sy,c.f[1]+c.r[1]*c.sx);gl.uniform3f(p.u('side'),c.r[0],0,c.r[1]);use(p,'tZ',1,fuzz);gl.uniform2f(p.u('R'),S.RW,S.RH);gl.uniform3f(p.u('cam'),c.x,c.y,c.z);gl.uniform3f(p.u('lens'),c.F,0,h/2);gl.uniform1f(p.u('t'),t+3);gl.uniform1f(p.u('asp'),asp);gl.uniform1f(p.u('grain'),Math.floor(t*24)*37%251);gl.uniform1f(p.u('bolt'),bolt);
  gl.uniform1f(p.u('lock'),part(t,BANG-.35,BANG));gl.uniform1f(p.u('shine'),1.15+bang*.7);gl.uniform1f(p.u('fade'),part(t,0,.25)*(o.fade?1-part(t,FADE,END):1));
  const rays=sp.map(q=>[...see(q.from[0],q.from[1]+.35,1.3).slice(0,2),...see(q.x,q.y,0).slice(0,2)]);gl.uniform4fv(p.u('ray'),rays.flat());gl.uniform2fv(p.u('wide'),sp.flatMap(q=>[.05,q.r*see(q.x,q.y,0)[2]*.9]));gl.uniform3fv(p.u('tint'),TINT.flat());gl.uniform1fv(p.u('pow4'),sp.map(q=>q.on*.42));
  const can=nozzle(t);if(can){const s=see((can[0]-W/2)/px+S.ox,(H-can[1])/px,0);gl.uniform4f(p.u('can'),s[0],s[1],s[2]/.75,.8+.2*Math.sin(t*50));gl.uniform3fv(p.u('canc'),can[2])}else gl.uniform4f(p.u('can'),0,0,1,0);go();
 }
 const nozzle=t=>{const k=(a,b)=>part(t,a,b),run=(q,a,b,c)=>t>a&&t<b?[...q.at(k(a,b)),c]:null,at=q=>mix(LINES[0],LINES[1],q),half=mix(...FILL,.55);const p=S.p;
  return run(p.walk,SKETCH[0],mix(...SKETCH,.94),[.8,.9,1])||run(p.zags,FILL[0],half,[1,.42,.25])||run(p.zags,half,mix(...FILL,.93),[.35,.7,1])||run(p.walk,LINES[0],at(TRACED),[.45,.25,.8])||run(p.crowned,at(CROWN[0]),at(CROWN[1]),[1,.75,.15])};
 return{draw,redo(){if(S)S.asp=-1},lower(){if(Q>.5){Q*=.75;return true}return false},get quality(){return Q},lost:()=>gl.isContextLost(),free(){gl.getExtension('WEBGL_lose_context')?.loseContext()}};
}

/* ---------- sound: rain, electricity, a rattled spray can and heavy thumps, all made on the spot ---------- */
let ac;
function sound(volume){
 try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{return null}
 const bus=ac.createGain(),lim=ac.createDynamicsCompressor(),T=ac.currentTime+.04;bus.gain.value=volume*1.5;lim.threshold.value=-10;lim.ratio.value=8;const soft=ac.createWaveShaper(),trim=ac.createGain();trim.gain.value=.4;soft.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*2.6)*.97);/* the hit leans on this: it rounds off instead of crackling */bus.connect(lim).connect(trim).connect(soft).connect(ac.destination);
 const n=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const env=(g,t,len,v,rise)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+rise);g.gain.exponentialRampToValueAtTime(.0001,t+len)};
 const noise=(t,len,type,a,b,v,q=1,rise=.004)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=n;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(a,T+t);f.frequency.exponentialRampToValueAtTime(b,T+t+len);env(g,T+t,len,v,Math.min(rise,len*.8));s.connect(f).connect(g).connect(bus);s.start(T+t,Math.random()*2);s.stop(T+t+len+.02)};
 const tone=(t,type,a,b,len,v,rise=.004)=>{const s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.setValueAtTime(a,T+t);s.frequency.exponentialRampToValueAtTime(b,T+t+len);env(g,T+t,len,v,rise);s.connect(g).connect(bus);s.start(T+t);s.stop(T+t+len+.02)};
 const thump=(t,v)=>{tone(t,'sine',118,29,.5+.45*v,.9*Math.min(1.4,v));tone(t,'triangle',230,52,.25,.45*v);noise(t,.07,'lowpass',1500,260,.6*v,.7);noise(t+.01,.5+.6*v,'lowpass',620,70,.4*v,.8)};
 const zap=t=>{tone(t,'sawtooth',110,98,.32,.2);noise(t,.2,'bandpass',5200,2600,.28,2);noise(t+.36,.16,'bandpass',4600,3000,.2,2)};
 const hum=(t,len,v)=>{for(const f of[50,100,151])tone(t,f>100?'sawtooth':'triangle',f,f,len,v*(f>100?.18:1),.3)};
 const spray=(a,b,v,f=6200)=>{noise(a,b-a+.05,'highpass',f*.55,f*.62,v*.5,.7,.03);noise(a,b-a+.05,'bandpass',f,f*.9,v,.9,.03)};
 const rattle=(a,k)=>{for(let i=0;i<k;i++){noise(a+i*.085,.035,'bandpass',2100+(i%2)*700,1500,.55,5);tone(a+i*.085,'triangle',1250+(i%2)*260,900,.03,.10)}};
 // the bed
 {const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=n;s.loop=true;f.type='bandpass';f.frequency.value=2600;f.Q.value=.35;g.gain.setValueAtTime(.0001,T);g.gain.exponentialRampToValueAtTime(.10,T+.5);g.gain.setValueAtTime(.10,T+FADE-.6);g.gain.exponentialRampToValueAtTime(.0001,T+END+.4);s.connect(f).connect(g).connect(bus);s.start(T);s.stop(T+END+.5)}
 for(let i=0;i<100;i++){const t=.2+Math.random()*(END-.6);tone(t,'sine',900+Math.random()*1500,500,.035,.03+Math.random()*.04)}
 noise(BOLT+.05,2.6,'lowpass',420,60,1.1,.9,.06);for(let i=0;i<12;i++)noise(BOLT+.1+Math.random()*1.6,.2+Math.random()*.25,'lowpass',340,80,.5*Math.random()+.15,.9);
 zap(LEFT);zap(RIGHT);zap(BASE);hum(LEFT+.4,END-LEFT-.4,.045);
 SPOTS.forEach((t,i)=>{thump(t,.45+i*.05);noise(t,.04,'bandpass',900,400,.8,2)});
 rattle(.95,6);const at=q=>mix(LINES[0],LINES[1],q);spray(SKETCH[0],SKETCH[1],.20,7200);
 const half=mix(...FILL,.55),strokes=(a,b,k,v)=>{for(let i=0;i<k;i++)spray(mix(a,b,i/k),mix(a,b,(i+.86)/k),v*(i%2?1:.8),i%2?5200:4500)};strokes(FILL[0],half,7,.42);strokes(half,FILL[1],5,.36);
 rattle(FILL[1]-.05,3);strokes(LINES[0]+.08,at(TRACED),6,.26);for(let i=0;i<3;i++)noise(at(SHINE)-.12+i*.1,.07,'bandpass',7000,6000,.4,1);spray(at(CROWN[0]),at(CROWN[1]),.36,5600);
 // the hit: a rush of air, then one huge solid blow. Weight underneath, iron and brick on top, bits falling after
 noise(BANG-.75,.74,'bandpass',180,1500,.7,.8,.68);tone(BANG-.75,'sine',34,62,.74,.4,.68);
 tone(BANG,'sine',96,30,1.5,1.7,.002);tone(BANG,'sine',62,24,2.1,1.1,.004);tone(BANG,'triangle',190,44,.35,1.1,.002);noise(BANG,.05,'lowpass',5200,900,1.6,.6,.001);noise(BANG,.42,'lowpass',1300,90,1.5,.8,.002);noise(BANG+.02,2.4,'lowpass',260,45,1.1,.9,.02);
 for(const[f,v,l]of[[173,.30,.8],[262,.20,.6],[419,.14,.45],[688,.08,.3]])tone(BANG,'square',f,f*.985,l,v,.002);noise(BANG,.12,'bandpass',2600,1400,.7,1.2,.001);
 for(let i=0;i<16;i++){const t=BANG+.18+Math.random()**1.5*1.1;noise(t,.04+Math.random()*.05,'bandpass',700+Math.random()*1500,500,.12+Math.random()*.25,2.5)}
 noise(BANG+.12,.18,'bandpass',4800,2600,.22,2);
 // knees on wet tarmac
 noise(SLIDE[0],SLIDE[1]-SLIDE[0]+.1,'bandpass',900,2600,.55,.7,.5);noise(SLIDE[0]+.1,SLIDE[1]-SLIDE[0]+.15,'highpass',3200,5200,.22,.7,.7);noise(SLIDE[1]-.12,.35,'bandpass',1500,500,.4,.8);
 // the drums: a heavy break, starting with the dancing
 const kick=(t,v)=>{tone(t,'sine',150,42,.22,1.0*v);noise(t,.02,'lowpass',1800,500,.35*v,.7)},snare=(t,v)=>{noise(t,.17,'bandpass',1900,1300,.62*v,.6);tone(t,'triangle',210,130,.10,.35*v)},hat=(t,v)=>noise(t,.045,'highpass',7500,7000,.17*v,.7);
 for(let b=0;b<(FADE-DANCE)/BEAT;b++){const t=DANCE+b*BEAT,q=((b%4)+4)%4;if(q===0||q===2)kick(t,q?.7:.95);if(q===1){snare(t,.75);kick(t+BEAT*.75,.55)}if(q===2)kick(t+BEAT*.5,.75);if(q===3)snare(t,.8);hat(t,1);hat(t+BEAT*.5,.7);if(q===3)hat(t+BEAT*.75,.5);
  tone(t,'sawtooth',q===2?49:q===3?58:41,q===2?49:q===3?58:41,BEAT*.8,.10,.02);tone(t,'sine',q===2?49:q===3?58:41,q===2?49:q===3?58:41,BEAT*.85,.34,.02)}
 return{stop(){try{bus.gain.cancelScheduledValues(0);bus.gain.setValueAtTime(bus.gain.value,ac.currentTime);bus.gain.linearRampToValueAtTime(0,ac.currentTime+.15);setTimeout(()=>bus.disconnect(),250)}catch{}}};
}

const ready=()=>Promise.all([document.fonts.load('40px Knewave'),document.fonts.load('40px "Tilt Neon"')]).catch(()=>{});
const fit=(cv,s)=>{const r=Math.min(1.5,devicePixelRatio||1)*(s?.quality??1),w=Math.max(2,Math.round(cv.clientWidth*r)),h=Math.max(2,Math.round(cv.clientHeight*r));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}};
/* names: the winner, or everyone who tied. looks: one {paint,move,street} of ids each, see LOOKS; the street is the first winner's. avatars: one each, see face(); up to three dance, and none is fine. calm: Reduce Motion is on, so one still picture. fade: end in black, for the winner's screen to follow */
async function play(cv,o){
 await ready();const s=o.scene||make(cv,o);if(!s)return;
 return new Promise(res=>{
  let live=true,noise=null,t0=0,last=0,slow=0,seen=0;const over=()=>{if(!live)return;live=false;cv.removeEventListener('click',over);noise?.stop();if(!o.scene)s.free();res()};cv.addEventListener('click',over);
  const step=now=>{if(!live)return;if(s.lost())return over();fit(cv,s);
   if(!t0){s.draw(o.calm?STILL:0);if(o.calm)return setTimeout(over,3000);/* setting up is done before the clock and the sound start */t0=performance.now();if(o.sound)noise=sound(o.volume??.5);last=t0;return requestAnimationFrame(step)}
   const t=(now-t0)/1000,ms=now-last;last=now;if(t>.3&&++seen>4){slow=slow*.9+ms*.1;if(seen>16&&slow>30&&s.lower())seen=slow=0}
   if(t>=END)return over();s.draw(Math.max(0,t));requestAnimationFrame(step)};
  requestAnimationFrame(step);
 });
}
return{play,make,ready,fit,LOOKS,END,STILL,BANG};
})();
