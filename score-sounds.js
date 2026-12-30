/* Sounds for the scoring page. All but the voices are made on the spot. "Oh yeah" is by OMAGOD (freesound.org/s/684666) and metrostock99 (freesound.org/s/345086), both public domain (CC0), played as recorded. The ducks are real, from freesound.org, all CC0: 188375 by calodas, 456770 by WavJunction.com, 719115 by OwennewO. Also CC0 from freesound.org: "Excellent" 497240 by bogenseeberg, schwings 524215 by magnuswaker and 513739 by Daleonfire, explosion 523365 by LilMati. "Oops" is a computer voice (Flite, rms).
   ScoreSounds.make(key, rate) returns the samples, a little different every time.
 The app calls ScoreSounds.ready() on the Score page, then ScoreSounds.play(audio, out, right) as each score goes in. */
const ScoreSounds=(()=>{
const R=Math.random,rnd=(a,b)=>a+(b-a)*R(),TAU=Math.PI*2;
// a resonance: rings at f, wider when q is small
const ring=(f,q,sr)=>{const w=TAU*f/sr,a=Math.sin(w)/(2*q),n=1+a,b1=-2*Math.cos(w)/n,b2=(1-a)/n,g=a/n;let x1=0,x2=0,y1=0,y2=0;return x=>{const y=g*(x-x2)-b1*y1-b2*y2;x2=x1;x1=x;y2=y1;y1=y;return y}};
const low=(f,sr)=>{const k=1-Math.exp(-TAU*f/sr);let a=0,b=0;return x=>{a+=k*(x-a);b+=k*(a-b);return b}};
// loudness evened out, and the ends taken to nothing so they never click
const finish=(d,sr,peak)=>{let m=0;for(const x of d)m=Math.max(m,Math.abs(x));const f=sr*.004|0,n=d.length;for(let i=0;i<n;i++){d[i]=Math.tanh(d[i]/m*1.5)/Math.tanh(1.5)*peak*Math.min(1,i/f,(n-1-i)/(f*4))}return d};

/* a flapping valve: each flap lets out a puff, no two alike. pitch and push are curves over 0..1 */
function fart(sr,{len,pitch,push,rough=.12,wet=.25,flap=0,flapTo=flap,bright=1}){
 const n=len*sr|0,d=new Float32Array(n),bod=[ring(230*bright,1.6,sr),ring(560*bright,2.2,sr),ring(1150*bright,2.5,sr)],top=low(4200*bright,sr),air=low(1800,sr);
 let ph=0,puff=1,off=1,drift=0,fp=0;const tune=rnd(.93,1.08);
 for(let i=0;i<n;i++){const k=i/n;drift+=(R()-.5)*.004;drift*=.9995;
  ph+=pitch(k)*tune*off*(1+drift*4)/sr;
  if(ph>=1){ph-=1;puff=1-rough*2*R();off=1+rough*(R()-.5)*1.6}
  const open=ph<.42?Math.sin(ph/.42*Math.PI)**.7:0,snap=ph<.42?0:-Math.exp(-(ph-.42)*26)*1.3;
  let g=push(k)*puff;if(flap){fp+=(flap+(flapTo-flap)*k)/sr;g*=.12+.88*Math.max(0,Math.sin(TAU*fp))**.6}
  const x=(open+snap+open*air(R()*2-1)*wet*9)*g;
  d[i]=top(bod[0](x)*.9+bod[1](x)*2.4+bod[2](x)*2.8+x*.12)}
 return finish(d,sr,.9)}
const swell=(a,b)=>k=>Math.min(1,k/a)*Math.min(1,(1-k)/b);

/* drums. each adds itself to the track at t seconds */
const drum=(d,sr,t,from,to,len,v)=>{let p=0;const s=t*sr|0,n=len*sr*1.6|0;for(let i=0;i<n&&s+i<d.length;i++){const k=i/sr;p+=(to+(from-to)*Math.exp(-k*28))/sr;d[s+i]+=v*(Math.sin(TAU*p)+.35*Math.sin(TAU*p*1.59)*Math.exp(-k*20))*Math.exp(-k*4.5/len)+(k<.006?(R()-.5)*v*.8:0)}};
const snare=(d,sr,t,v)=>{drum(d,sr,t,330,190,.13,v*.6);const f=ring(2300,.6,sr),s=t*sr|0;for(let i=0;i<sr*.2&&s+i<d.length;i++)d[s+i]+=f(R()*2-1)*v*1.5*Math.exp(-i/sr*24)};
const cymbal=(d,sr,t,len,v)=>{const s=t*sr|0,fs=[2050,3010,3690,4110,5230,5870,6730,8210].map(f=>f*rnd(.97,1.03)),ps=fs.map(()=>R()),hi=ring(7200,.5,sr),mid=ring(4200,.7,sr);
 for(let i=0;s+i<d.length;i++){const k=i/sr;let m=0;for(let j=0;j<8;j++){ps[j]+=fs[j]/sr;m+=ps[j]%1<.5?1:-1}const w=R()*2-1;d[s+i]+=v*(hi(w+m*.12)*1.4+mid(w+m*.1)*.7)*(.55*Math.exp(-k*4/len)+.6*Math.exp(-k*30))}};
const kit=(sr,len,play)=>{const d=new Float32Array(len*sr|0);play(d,rnd(.97,1.03));return finish(d,sr,.8)};

/* played notes. shape 'brass' and 'buzz' are bright, 'pipe' is a plain whistle, 'square' is an arcade chip. hz is a curve over 0..1 */
const note=(d,sr,t,len,hz,v,{shape='pipe',wah=0,fade=.06}={})=>{let p=0,y=0,z=0;const s=t*sr|0,n=len*sr|0;for(let i=0;i<n&&s+i<d.length;i++){const k=i/n;p+=hz(k)/sr;const u=p%1;
 let x=shape==='brass'||shape==='buzz'?1-2*u:shape==='square'?(u<.5?.6:-.6):Math.sin(TAU*p)+.12*Math.sin(TAU*2*p)+(R()-.5)*.08;
 if(shape==='brass'){const c=1-Math.exp(-TAU*(500+wah*Math.sin(Math.PI*Math.min(1,k*1.15))**2)/sr);y+=c*(x-y);z+=c*(y-z);x=z*1.6}
 d[s+i]+=v*x*Math.min(1,i/sr/.012)*Math.min(1,(1-k)*len/fade)}};
const chime=(d,sr,t,f,len,v)=>{const s=t*sr|0;for(let i=0;s+i<d.length;i++){const k=i/sr;let x=0;for(const [m,a,q] of[[1,1,1],[2.76,.45,2],[5.4,.25,4],[8.9,.12,7]])x+=a*Math.sin(TAU*f*m*k)*Math.exp(-k*q*4/len);d[s+i]+=v*x*Math.min(1,k/.001)}};
const flatNote=f=>()=>f;

/* a voice: a buzz in the throat shaped by the mouth. path is where the mouth is over time, [moment 0..1, f1, f2, f3] */
const voice=(d,sr,t,len,{hz,path,v=1,rasp=.01,breath=.03,attack=.03,fade=.08,size=1})=>{const s=t*sr|0,n=len*sr|0,wide=[70,100,150,220,300],y=wide.map(()=>[0,0]),c=wide.map(()=>[0,0,0]),o=[];let p=0,wob=1,low1=0,top=0;
 for(let i=0;i<n&&s+i<d.length;i++){const k=i/n;
  if(i%32===0){let j=0;while(j<path.length-2&&k>path[j+1][0])j++;const a=path[j],b=path[j+1],m=Math.min(1,Math.max(0,(k-a[0])/(b[0]-a[0]))),e=m*m*(3-2*m);
   [1,2,3].map(q=>(a[q]+(b[q]-a[q])*e)*size).concat(3500*size,4500*size).forEach((f,q)=>{const C=-Math.exp(-TAU*wide[q]/sr),B=2*Math.exp(-Math.PI*wide[q]/sr)*Math.cos(TAU*f/sr);c[q]=[1-B-C,B,C]})}
  p+=hz(k)*wob/sr;if(p>=1){p-=1;wob=1+rasp*(R()-.5)*2}
  const g=p<.6?3*(p/.6)**2-2*(p/.6)**3:0;let x=(g-low1)*sr/9000+(R()*2-1)*breath*(.3+g);low1=g; // the push of air, and its sudden stop
  for(let q=0;q<5;q++){const z=c[q][0]*x+c[q][1]*y[q][0]+c[q][2]*y[q][1];y[q][1]=y[q][0];y[q][0]=z;x=z}
  x*=Math.min(1,i/sr/attack)*Math.min(1,(1-k)*len/fade);o.push(x);top=Math.max(top,Math.abs(x))}
 o.forEach((x,i)=>d[s+i]+=x/top*v)};
const hiss=(d,sr,t,len,f,q,v,env=k=>Math.sin(Math.PI*k))=>{const r=ring(f,q,sr),s=t*sr|0,n=len*sr|0;for(let i=0;i<n&&s+i<d.length;i++)d[s+i]+=r(R()*2-1)*v*env(i/n)};

const SOUND={
 wrong:{
  // holds one flat note, then slides up at the end like a question
  fart:['Fart: flat, then up',sr=>fart(sr,{len:rnd(.5,.58),pitch:k=>k<.55?104:104+175*((k-.55)/.45)**1.5,push:k=>Math.min(1,k/.04)*Math.min(1,(1-k)/.12)*(k>.5&&k<.58?.55:1),rough:.09,wet:.18,bright:1.1})],
  trombone:['Sad trombone',sr=>kit(sr,1.35,(d,s)=>{[311,294,277].forEach((f,i)=>note(d,sr,i*.2,.17,flatNote(f*s),1,{shape:'brass',wah:1900}));note(d,sr,.6,.7,k=>s*(262-14*k+7*Math.sin(k*32)),1,{shape:'brass',wah:1700,fade:.25})})],
  buzzer:['Quiz show buzzer',sr=>kit(sr,.62,d=>{for(const f of[98,103.5,147])note(d,sr,0,.6,flatNote(f),.5,{shape:'buzz',fade:.03})})],
  whistle:['Slide whistle, falling',sr=>kit(sr,.85,(d,s)=>note(d,sr,0,.8,k=>s*1500*(.26**k)+18*Math.sin(k*45),1,{fade:.12}))],
  plop:['Plop',sr=>kit(sr,.42,(d,s)=>{hiss(d,sr,0,.03,900,.8,.8,k=>1-k);const drop=(t,a,b,len,v)=>{let p=0;const n=t*sr|0;for(let i=0;n+i<d.length;i++){const k=i/sr;p+=s*(a+(b-a)*Math.min(1,k/len)**1.7)/sr;d[n+i]+=v*Math.sin(TAU*p)*Math.min(1,k/.004)*Math.exp(-k*3.2/len)}};drop(.012,290,980,.1,1);drop(.2,520,1350,.055,.28);hiss(d,sr,.05,.25,2600,.7,.09,k=>(1-k)**2)})],
  duck1:['Real duck: honky quack','duck-sweden.mp3'],
  duck2:['Real duck: classic quack','duck-mallard.mp3'],
  duck3:['Real ducks: two, chatting','duck-pair.mp3'],
  qqo:['Real quack, quack, deep “oops”','quack-quack-oops.mp3'],
  boing:['Boing',sr=>kit(sr,.8,(d,s)=>{let p=0;const r=ring(900,1.2,sr);for(let i=0;i<d.length;i++){const k=i/sr;p+=s*(150+170*k+(95*Math.exp(-k*3))*Math.sin(TAU*(13+9*k)*k))/sr;d[i]+=(Math.sin(TAU*p)+.5*r(p%1<.5?1:-1)*3)*Math.exp(-k*4.2)*Math.min(1,k/.004)}})]},
 right:{
  drums:['Ba-dum-tsk',sr=>kit(sr,1.5,(d,s)=>{snare(d,sr,0,.8);drum(d,sr,.17*s,190,105,.28,1);drum(d,sr,.45*s,150,58,.25,.7);cymbal(d,sr,.45*s,.9,.9)})],
  till:['Ka-ching',sr=>kit(sr,1.2,(d,s)=>{const c=(t,f,v)=>{const r=ring(f,3,sr),n=t*sr|0;for(let i=0;i<sr*.05;i++)d[n+i]+=r(R()*2-1)*v*Math.exp(-i/sr*90)};c(0,1900,3);c(.055,2900,2.5);c(.11,1500,3);chime(d,sr,.16,2093*s,.9,.5);chime(d,sr,.23,2637*s,1.1,.6)})],
  ding:['Quiz show ding-ding',sr=>kit(sr,1.1,(d,s)=>{chime(d,sr,0,1318*s,.9,.7);chime(d,sr,.17,1318*s,1.2,.8)})],
  tada:['Ta-da!',sr=>kit(sr,1.15,(d,s)=>{for(const f of[392,523.3,659.3]){note(d,sr,0,.12,flatNote(f*s),.4,{shape:'brass',wah:2600});note(d,sr,.17,.85,k=>f*s*(1+.004*Math.sin(k*32)),.45,{shape:'brass',wah:3200,fade:.3})}cymbal(d,sr,.17,.5,.12)})],
  arrow:['Arrow hits the target',sr=>kit(sr,1.1,(d,s)=>{hiss(d,sr,0,.24,2400,1.1,.55,k=>k**2.2);drum(d,sr,.24,260,115,.09,1);hiss(d,sr,.24,.05,1300,1,2.2,k=>(1-k)**3);const n=.245*sr|0;let p=0;for(let i=0;n+i<d.length;i++){const k=i/sr;p+=s*(205+12*Math.sin(TAU*24*k)*Math.exp(-k*5))/sr;d[n+i]+=(Math.sin(TAU*p)+.5*Math.sin(TAU*p*2.7))*.5*Math.abs(Math.cos(TAU*12*k))*Math.exp(-k*5.5)}})],
  homer:['Home run',sr=>kit(sr,2.1,(d,s)=>{hiss(d,sr,0,.05,1050*s,3,5,k=>(1-k)**4);hiss(d,sr,0,.03,2700,2,3,k=>(1-k)**4);chime(d,sr,0,820*s,.12,.9);drum(d,sr,0,330,170,.06,.8);
   // the crowd: a roar shaped like a big open "aah", swelling and fading, with clapping in it
   const up=k=>Math.min(1,(k/.35)**1.6)*Math.min(1,(1-k)/.45);for(const [f,q,v] of[[620,1.6,1.15],[1150,2,1],[2500,1.5,.45]]){const a=rnd(0,6);hiss(d,sr,.18,1.9,f,q,v,k=>up(k)*(1+.18*Math.sin(a+k*31)+.12*Math.sin(a*2+k*53)))}
   for(let i=0;i<9;i++)voice(d,sr,.25+R()*.3,rnd(1,1.4),{hz:(f=>k=>f*(1+.25*Math.sin(Math.PI*k)))(rnd(170,400)),path:[[0,550,1000,2500],[.4,780,1250,2600],[1,650,1100,2500]],v:.13,rasp:.05,breath:.2,attack:.3,fade:.5,size:rnd(.95,1.2)});
   for(let i=0;i<70;i++)hiss(d,sr,.4+R()*1.4,.012,rnd(1200,2600),1.5,.5,k=>1-k)})],
  yeah:['“Oh yeah”, deep voice','oh-yeah-684666.mp3'],
  yeahvery:['“Oh yeah”, very deep voice','oh-yeah-345086.mp3'],
  boom:['Tick, tick, BOOM','tick-tick-boom.mp3'],
  excellent:['“Excellent!”','excellent-497240.mp3'],
  schwing:['Schwing! Knives','schwing-524215.mp3'],
  schwing2:['Schwing! Sword','schwing-513739.mp3'],
  whip:['Wah-pah! Whip crack',sr=>kit(sr,.75,(d,s)=>{hiss(d,sr,0,.2,900*s,1.4,.5,k=>k**1.6);hiss(d,sr,.1,.13,2600*s,1.2,.7,k=>k**2.5);for(const [t,v] of[[.235,1],[.243,.7],[.33,.16],[.42,.07]]){hiss(d,sr,t,.05,3300*s,.6,6*v,k=>(1-k)**5);hiss(d,sr,t,.03,1200*s,.8,4*v,k=>(1-k)**4)}})],
  coin:['Arcade coin',sr=>kit(sr,.65,d=>{note(d,sr,0,.08,flatNote(988),.6,{shape:'square',fade:.01});note(d,sr,.08,.5,flatNote(1319),.6,{shape:'square',fade:.45})})]}};
// a coin and a drum kit at the same peak are nowhere near the same loudness, so match their loudest moment instead
const even=(d,sr)=>{const w=sr*.08|0;let top=0,pk=0;for(let i=0;i+w<=d.length;i+=w>>1){let e=0;for(let j=i;j<i+w;j++)e+=d[j]*d[j];top=Math.max(top,Math.sqrt(e/w))}for(const x of d)pk=Math.max(pk,Math.abs(x));const g=Math.min(.95/pk,.26/top);for(let i=0;i<d.length;i++)d[i]*=g;return d};
const last={};
// the voices are short recordings, fetched once and kept
const kept={};
return{SOUND,even,file:(kind,key)=>{const x=SOUND[kind][key][1];return typeof x==='string'?x:''},make:(kind,key,sr)=>kept[key]||even(SOUND[kind][key][1](sr),sr),keep(key,d,sr){let i=0;while(i<d.length&&Math.abs(d[i])<.01)i++;return kept[key]=even(d.slice(Math.max(0,i-sr*.01|0)),sr)}, // starts on the first sound; otherwise as recorded
 // any sound, never the same one twice running
 pick(kind,keys=Object.keys(SOUND[kind])){const c=keys.length>1?keys.filter(k=>k!==last[kind]):keys;return last[kind]=c[R()*c.length|0]}}})();
/* one right and one wrong are made ahead of time, so the sound lands with the tap */
{const SR=44100,next={},voices={};let asked,playing;
const load=()=>asked=asked||Object.entries(ScoreSounds.SOUND).flatMap(([k,x])=>Object.keys(x).map(j=>{const f=ScoreSounds.file(k,j);if(!f)return;
 const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 return fetch(f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(a=>new Promise((y,n)=>new Off(1,1,SR).decodeAudioData(a,y,n))).then(b=>{ScoreSounds.keep(j,Float32Array.from(b.getChannelData(0)),SR);voices[j]=1}).catch(()=>{})}));
const brew=kind=>{if(next[kind])return next[kind];const key=ScoreSounds.pick(kind,Object.keys(ScoreSounds.SOUND[kind]).filter(j=>!ScoreSounds.file(kind,j)||voices[j]));return next[kind]={key,d:ScoreSounds.make(kind,key,SR)}};
ScoreSounds.ready=()=>{load();setTimeout(()=>brew('right'),550);setTimeout(()=>brew('wrong'),700)}; // after the wheel has turned
ScoreSounds.play=(ac,out,right)=>{load();const kind=right?'right':'wrong',{key,d}=brew(kind),b=ac.createBuffer(1,d.length,SR);b.getChannelData(0).set(d);
 try{playing&&playing.stop()}catch{}playing=ac.createBufferSource();playing.buffer=b;playing.connect(out);playing.start();delete next[kind];ScoreSounds.played=kind+' '+key;ScoreSounds.ready()};}
if(typeof module!=='undefined')module.exports=ScoreSounds;
