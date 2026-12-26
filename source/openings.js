/* Keep Score openings. Each scene is a pure picture of one moment: draw(c, W, H, t, o) paints time t (seconds)
   on a 2D context W x H, so any frame can be drawn on its own. Sounds are made on the spot, nothing to download. */
const Openings=(()=>{
const INK='#1b1315';
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),part=(t,a,b)=>clamp((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;
const inn=k=>k*k*k,out=k=>1-(1-k)**3,both=k=>k<.5?4*k*k*k:1-(2-2*k)**3/2,back=k=>1+2.7*(k-1)**3+1.7*(k-1)**2;
const dice=s=>()=>{s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};
const SUITS={H:'M12 21.5C5 16 2 12.4 2 8.4A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.4c0 4-3 7.6-10 13.1Z',D:'M12 1.5 20 12l-8 10.5L4 12Z',S:'M12 1.5c4 5.2 9.2 8.2 9.2 12.6a4.5 4.5 0 0 1-8 2.8c.2 2.3.9 4 2.3 5.6h-7c1.4-1.6 2.1-3.3 2.3-5.6a4.5 4.5 0 0 1-8-2.8C2.8 9.7 8 6.7 12 1.5Z',C:'M12 1.8a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4M6.7 9.1a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4M17.3 9.1a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4M10 9h4l1 5h-1.8c.2 3.6.9 6.4 2.3 8.5h-7c1.4-2.1 2.1-4.9 2.3-8.5H9Z'};
const path={};const suit=k=>path[k]||(path[k]=new Path2D(SUITS[k]));
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const kept=new Map();const keep=(k,f)=>{if(!kept.has(k)){if(kept.size>200)kept.clear();kept.set(k,f())}return kept.get(k)};

/* ---------- neon ---------- */
const NIGHT='#070304',GLASS='#14070c',HOT={glow:'#ff1f4b',tube:'#ff4f73',core:'#ffe9ee'},ICE={glow:'#0a9dff',tube:'#3fcbff',core:'#e9fbff'};
const DPR=()=>Math.min(2,window.devicePixelRatio||1);
/* a lit tube along the current path. Wide faint strokes make the glow: blur is far too slow to do every frame */
function tube(c,n,w,a=1){const g=c.globalAlpha;c.lineCap=c.lineJoin='round';for(const[k,z,col]of[[7,.07,n.glow],[4.2,.13,n.glow],[2.3,.32,n.glow],[1.15,1,n.tube],[.5,1,n.core]]){c.globalAlpha=g*a*z;c.lineWidth=w*k;c.strokeStyle=col;c.stroke()}c.globalAlpha=g}
/* the same with real blur, for things painted once and kept */
function bake(c,n,w){c.lineCap=c.lineJoin='round';for(const b of[9,4,1.6]){c.shadowColor=n.glow;c.shadowBlur=w*b*(c.getTransform().a);c.lineWidth=w;c.strokeStyle=n.tube;c.stroke()}c.shadowBlur=0;c.lineWidth=w*.42;c.strokeStyle=n.core;c.stroke()}
/* lettering kept as pictures: solid (a lit face) or hollow (a tube round the edge) */
const letter=(ch,font,px,n,hollow,lit=true)=>keep(['ltr',ch,font,px,n.glow,hollow,lit].join(),()=>{
 const m=sheet(1,1).getContext('2d');m.font=font.replace('#',px);const w=m.measureText(ch).width,pad=px*.45,k=sheet(w+pad*2,px*1.3+pad*2),c=k.getContext('2d');c.font=m.font;c.textBaseline='alphabetic';c.lineJoin='round';const y=pad+px;
 if(hollow){c.fillStyle='#12060bee';c.strokeStyle='#12060b';c.lineWidth=px*.12;c.strokeText(ch,pad,y);c.fillText(ch,pad,y);
  if(lit)for(const b of[.3,.13,.05]){c.shadowColor=n.glow;c.shadowBlur=px*b;c.strokeStyle=n.tube;c.lineWidth=px*.042;c.strokeText(ch,pad,y)}
  c.shadowBlur=0;c.strokeStyle=lit?n.core:'#4a1c27';c.lineWidth=px*(lit?.017:.036);c.strokeText(ch,pad,y)}
 else{for(const b of[.42,.18,.07]){c.shadowColor=n.glow;c.shadowBlur=px*b;c.fillStyle=n.tube;c.fillText(ch,pad,y)}c.shadowBlur=0;c.fillStyle=n.core;c.fillText(ch,pad,y)}
 return{k,w,pad,px}});
/* paint one with its left edge at x and its baseline at y, letters z tall */
const put=(c,l,x,y,z)=>{const q=z/l.px;c.drawImage(l.k,x-l.pad*q,y-(l.pad+l.px)*q,l.k.width*q,l.k.height*q)};
const dip=(t,at,len,to)=>{const q=Math.abs(t-at)/len;return q<1?mix(to,1,both(q)):1};

/* ---------- cards ---------- */
const CW=150,CH=210,PAD=26,BW=CW+PAD*2,BH=CH+PAD*2; /* PAD: room round each card for its glow */
const pack=()=>keep('pack',()=>{
 const r=dice(7),all=[];
 for(const s of'SHDC')for(const n of['A',2,3,4,5,6,7,8,9,10,'J','Q','K'])all.push([s,n]);
 all.sort(()=>r()-.5);
 const blank=n=>{const k=sheet(BW,BH),c=k.getContext('2d');c.translate(PAD,PAD);c.beginPath();c.roundRect(3,3,CW-6,CH-6,13);c.fillStyle=GLASS;c.fill();bake(c,n,5);return[k,c]};
 const face=([s,n])=>{const hue=s==='H'||s==='D'?HOT:ICE,[k,c]=blank(hue);c.textAlign='center';c.font='700 36px system-ui,-apple-system,sans-serif';c.shadowColor=hue.glow;c.shadowBlur=12;c.fillStyle=hue.tube;
  for(let i=0;i<2;i++){c.save();if(i){c.translate(CW,CH);c.rotate(Math.PI)}c.fillText(n,28,44);c.translate(16,51);c.fill(suit(s));c.restore()}
  c.shadowBlur=20;c.translate(CW/2-39,CH/2-39);c.scale(3.25,3.25);c.fill(suit(s));c.shadowBlur=0;c.strokeStyle=hue.core;c.lineWidth=.55;c.stroke(suit(s));return k};
 const[rear,c]=blank(HOT);c.beginPath();c.roundRect(13,13,CW-26,CH-26,7);c.fillStyle='#4a0a1b';c.fill();c.clip();c.strokeStyle='#ff4f73';c.lineWidth=2.5;
 for(let i=-CH;i<CW+CH;i+=17){c.beginPath();c.moveTo(i,0);c.lineTo(i+CH,CH);c.moveTo(i,CH);c.lineTo(i+CH,0);c.stroke()}
 return{faces:all.map(face),rear};
});
const lay=(c,img,w,flip=1)=>{const q=w/CW;c.scale(flip*q,q);c.drawImage(img,-BW/2,-BH/2)};

/* the star of the show: the startled ace from the app's icon. o: gape 0-1 (mouth), wide 0-1 (eyes), look [x,y] */
function ace(c,x,y,w,turn=0,o={}){
 const h=w*1.4,g=o.gape??.35,wide=o.wide??0,[lx,ly]=o.look||[0,0];
 c.save();c.translate(x,y);c.rotate(turn);if(o.squash)c.scale(1+o.squash,1-o.squash);
 const body=keep('ace',()=>{const z=520,p=90,k=sheet(z+p*2,z*1.4+p*2),x=k.getContext('2d');x.translate(p,p);x.beginPath();x.roundRect(8,8,z-16,z*1.4-16,52);x.fillStyle=GLASS;x.fill();bake(x,HOT,13);
  x.translate(z/2,z*.7);x.scale(z*.034,z*.034);x.translate(-12,-12.4);x.fillStyle='#06131c';x.fill(suit('S'));for(const b of[46,20,8]){x.shadowColor=ICE.glow;x.shadowBlur=b;x.strokeStyle=ICE.tube;x.lineWidth=.6;x.lineJoin='round';x.stroke(suit('S'))}x.shadowBlur=0;x.strokeStyle=ICE.core;x.lineWidth=.24;x.stroke(suit('S'));return{k,z,p}});
 const q=w/body.z;c.drawImage(body.k,-w/2-body.p*q,-h/2-body.p*q,body.k.width*q,body.k.height*q);
 const e=w*(.066+.034*wide),ey=-w*.045-w*.02*wide,ex=w*.105+w*.012*wide;
 for(const s of[-1,1]){c.fillStyle='#fff';c.beginPath();c.arc(s*ex,ey,e,0,TAU);c.fill();c.fillStyle=INK;c.beginPath();c.arc(s*ex+lx*e*.5,ey+ly*e*.5,e*(.5-.16*wide),0,TAU);c.fill()}
 const m=mouth(w,g);for(const[z,a]of[[1.7,.1],[1.35,.22],[1,1]]){c.fillStyle=HOT.tube;c.globalAlpha*=a;c.beginPath();c.ellipse(0,m.y,m.rx*z,m.ry*z,0,0,TAU);c.fill();c.globalAlpha/=a}
 if(g>.5){c.fillStyle='#22040b';c.beginPath();c.ellipse(0,m.y,m.rx*.72,m.ry*.76,0,0,TAU);c.fill()}
 c.restore();
}
const mouth=(w,g)=>({y:w*(.1+.055*g),rx:w*(.03+.055*g),ry:w*(.035+.085*g)});

/* ---------- the dark room: deep red in the middle, black at the edges ---------- */
const room=(W,H)=>keep(`room${W}x${H}`,()=>{const k=sheet(W/2,H/2),c=k.getContext('2d'),g=c.createRadialGradient(W/4,H/4,0,W/4,H/4,Math.hypot(W,H)/4);g.addColorStop(0,'#4d0718');g.addColorStop(.55,'#26050e');g.addColorStop(1,NIGHT);c.fillStyle=g;c.fillRect(0,0,W,H);return k});
function table(c,W,H,t,o,dark){
 const a=part(t,0,.38),[x,y]=o.from||[W/2,H/2],r=Math.max(1,both(a)*Math.hypot(Math.max(x,W-x),Math.max(y,H-y)));c.save();
 if(a<1){c.beginPath();c.arc(x,y,r,0,TAU);c.clip()}
 c.drawImage(room(W,H),-20,-20,W+40,H+40);
 if(dark){c.fillStyle=`rgba(5,2,4,${dark})`;c.fillRect(-20,-20,W+40,H+40)}
 c.restore();if(a<1){c.beginPath();c.arc(x,y,r,0,TAU);tube(c,HOT,6)}
}
function rays(c,x,y,r,t,a){c.save();c.translate(x,y);c.rotate(t*.25);c.fillStyle=`rgba(255,50,95,${a})`;c.beginPath();for(let i=0;i<12;i++){const q=i*TAU/12;c.moveTo(0,0);c.lineTo(Math.cos(q)*r,Math.sin(q)*r);c.lineTo(Math.cos(q+TAU/24)*r,Math.sin(q+TAU/24)*r)}c.fill();c.restore()}

/* where the big ace ends up, and the letters it shouts */
const stage=(W,H)=>keep(`stage${W}x${H}`,()=>{
 const tall=H>W,aw=tall?Math.min(W*.6,H*.32):Math.min(H*.4,W*.36),x=W/2,y=tall?H*.31:H*.355;
 const c=sheet(1,1).getContext('2d');c.font='100px "Bowlby One",Impact,sans-serif';
 const lines=tall?['OH','SHIT']:['OH SHIT'],wide=Math.max(...lines.map(l=>c.measureText(l).width)),top=y+aw*.7+H*.02,room=H*.965-top;
 const size=Math.min(W*.88/wide*100,room/lines.length/(tall?.94:.86)),slots=[];
 lines.forEach((l,i)=>{const w=c.measureText(l).width*size/100;let at=x-w/2;const cy=top+room/2+(i-(lines.length-1)/2)*size*.95;for(const ch of l){const cw=c.measureText(ch).width*size/100;if(ch!==' ')slots.push([ch,at+cw/2,cy]);at+=cw}});
 return{x,y,aw,size,slots,r:Math.hypot(W,H)};
});
function shout(c,W,H,t,t0,suck=0){
 const s=stage(W,H),r=dice(5),my=s.y+mouth(s.aw,1).y;
 c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
 s.slots.forEach(([ch,x,y],i)=>{
  const tilt=(r()-.5)*.2,drop=(r()-.5)*s.size*.08,k=part(t,t0+i*.055+(i>1?.16:0),t0+i*.055+(i>1?.16:0)+.34),q=inn(part(suck,i*.05,.7+i*.05));
  if(!k||q===1)return;
  const p=out(k)*(1-q),z=Math.max(.01,back(k)*(1-q)),buzz=(1-q)*Math.sin(t*46+i*2)*s.size*.008*(1-part(t,t0+.4,t0+1));
  c.save();c.translate(mix(s.x,x,p)+buzz,mix(my,y+drop,p)-Math.sin(Math.PI*p)*s.aw*.25*(1-q));c.rotate(tilt+(1-p)*(i%2?2:-2));c.scale(z,z);c.font=`${s.size}px "Bowlby One",Impact,sans-serif`;
  const hue=i<2?ICE:HOT,font='#px "Bowlby One",Impact,sans-serif',px=Math.round(Math.min(360,s.size*DPR())),on=q?1:letterLit(t-t0,i),l=letter(ch,font,px,hue,true),x0=-l.w/l.px*s.size/2,b=s.size*.36;
  put(c,letter(ch,font,px,hue,true,false),x0,b,s.size);c.globalAlpha=on;put(c,l,x0,b,s.size);c.restore();
 });
}
/* the shouted letters strike like tubes: dark on the way out, lit in turn, and the I never quite holds */
const letterLit=(t,i)=>part(t,.3+i*.06,.38+i*.06)*(i===4?dip(t,.95,.08,.15)*dip(t,1.42,.08,.3):1);
const shake=(t,t0,a)=>t<t0?[0,0]:[Math.sin((t-t0)*71)*a*Math.exp(-(t-t0)*6),Math.cos((t-t0)*59)*a*Math.exp(-(t-t0)*6)];

/* ---------- 3: card tornado ---------- */
const SLAM=2.75,BREAK=4.75;
const panes=(W,H)=>keep(`panes${W}x${H}`,()=>{ // the crack, which is also how the glass falls apart
 const s=stage(W,H),hx=s.x+s.aw*.42,hy=s.y-s.aw*.6,r=dice(23),n=15,ring=[0,.06,.17,.34,.6,1.3],p=ring.map((q,i)=>Array.from({length:n},(_,j)=>{const a=(j+(r()-.5)*(i?.55:0))*TAU/n+(i%2)*.1,d=q*s.r*(i===5?1:.82+r()*.36);return[hx+Math.cos(a)*d,hy+Math.sin(a)*d]}));
 const cells=[];for(let i=0;i<5;i++)for(let j=0;j<n;j++){const k=(j+1)%n;cells.push({q:[p[i][j],p[i+1][j],p[i+1][k],p[i][k]],late:r()*.22+(4-i)*.02,spin:(r()-.5)*5,dx:(r()-.5)*W*.35,up:r()*H*.35,ring:r()<.62,i})}
 return cells;
});
function crack(c,W,H,g){
 const s=stage(W,H);c.save();c.beginPath();c.arc(s.x+s.aw*.42,s.y-s.aw*.6,s.r*1.35*g,0,TAU);c.clip();c.lineCap='round';
 for(const[col,w,d]of[['#0a9dff55',.006,0],['#e9fbffe6',.0019,0]]){c.strokeStyle=col;for(const m of panes(W,H)){const[a,b,e]=m.q;c.lineWidth=s.r*w*(1.25-m.i*.17);c.beginPath();c.moveTo(a[0]+s.r*d,a[1]+s.r*d);c.lineTo(b[0]+s.r*d,b[1]+s.r*d);if(m.ring&&m.i<4)c.lineTo(e[0]+s.r*d,e[1]+s.r*d);c.stroke()}}
 c.restore();
}
const whirl=()=>keep('whirl',()=>{const r=dice(11);return Array.from({length:52},(_,i)=>({h:r()*1.25,a:r()*TAU,sp:3.4+r()*1.8,tw:2+r()*5,tp:r()*TAU,lean:(r()-.5)*2,go:.42+i*.013,out:r()}))});
function inWind(m,W,H,t){
 const h=(m.h+t*.42)%1.25,u=Math.min(W,H),wide=mix(.07,W>H?.62:.56,h**1.25)*Math.min(W,H*1.25),a=m.a+t*m.sp*(1.5-h*.5)*mix(.8,1.35,part(t,.4,SLAM));
 return{x:W/2+Math.sin(t*2.1+h*3)*u*.07*h+Math.cos(a)*wide,y:H*1.02-h*H*1.05+Math.sin(a)*wide*.24,z:Math.sin(a),flip:Math.cos(t*m.tw+m.tp),turn:m.lean+t*m.lean};
}
function tornadoScene(c,W,H,t,o){
 const s=stage(W,H),{faces,rear}=pack(),u=Math.min(W*1.15,H),cw=u*.125,storm=part(t,.5,1.7)*.5*(1-part(t,SLAM,SLAM+.25)*.75),[sx,sy]=shake(t,SLAM,u*.05);
 c.save();c.translate(sx,sy);table(c,W,H,t,o,storm);
 if(t>SLAM)rays(c,s.x,s.y,s.r*1.3,t,.1*part(t,SLAM,SLAM+.3));
 const wind=part(t,.7,1.4)*(1-part(t,SLAM-.1,SLAM));
 if(wind){c.lineCap='round';for(let i=0;i<13;i++){const h=((i/13)+t*.3)%1,w=mix(.08,W>H?.7:.62,h**1.25)*Math.min(W,H*1.25),a=t*(7-h*2)+i*2.4;c.beginPath();c.ellipse(W/2+Math.sin(t*2.1+h*3)*u*.07*h,H*1.02-h*H*1.05,w,w*.24,0,a,a+1.9);tube(c,i%3?ICE:HOT,u*.0042*(1+h),.75*wind*Math.sin(Math.PI*h))}}
 /* the pack squares up in the middle, rattles, then goes */
 const rattle=part(t,.38,.75),deckIn=back(part(t,.12,.4)),dx=W/2+Math.sin(t*90)*u*.006*rattle,dy=H*.56;
 const cards=whirl().map((m,i)=>{
  const k=both(part(t,m.go,m.go+.55)),p=inWind(m,W,H,Math.min(t,SLAM));let{x,y,z,flip,turn}=p;
  if(k<1){x=mix(dx+i*.02,x,k);y=mix(dy-i*u*.0011,y,k);z=mix(-1+i*.0001,z,k);flip=mix(-1,flip,k);turn*=k}
  let sc=(.82+.42*z)*(k<1?mix(1.5,1,k):1);
  if(t>SLAM){const q=t-SLAM,ax=x-s.x,ay=y-s.y,d=Math.hypot(ax,ay)||1,v=(1.1+m.out*1.5)*s.r;x+=ax/d*v*q;y+=ay/d*v*q+H*.9*q*q;turn+=q*m.lean*9;sc*=1+q*1.6}
  if(k<1&&k===0)sc=1.5*deckIn;
  return{x,y,z,flip,turn,sc,i,still:k===0};
 }).sort((a,b)=>a.z-b.z);
 for(const m of cards){if(m.still&&m.i%13!==12)continue;/* four are enough for the pack: more would pile up their glow */if(m.y<-u*.3||m.y>H+u*.3||m.sc<=0)continue;c.save();c.translate(m.x,m.y);c.rotate(m.turn);const f=Math.abs(m.flip)<.06?.06:m.flip;lay(c,f>0?faces[m.i]:rear,cw*m.sc,Math.abs(f));c.restore()}
 /* the ace drops in from above the table */
 const fall=part(t,SLAM-.42,SLAM);
 if(fall){const k=inn(fall),w=s.aw*mix(4.6,1,k);
  if(k<1){c.fillStyle=`rgba(30,2,8,${.45*fall})`;c.beginPath();c.ellipse(s.x,s.y,s.aw*mix(.2,.62,k),s.aw*mix(.25,.8,k),0,0,TAU);c.fill()}
  else{const q=part(t,SLAM,SLAM+.5);if(q<1){c.beginPath();c.arc(s.x,s.y,s.aw*.5+out(q)*s.r*.6,0,TAU);tube(c,ICE,u*.02*(1-q),1-q)}}
  const q=t-SLAM;c.save();c.globalAlpha=Math.min(1,fall*2.4);
  ace(c,s.x,mix(-s.aw,s.y,k),w,mix(-1.1,-.09,k),{wide:t>SLAM?back(part(t,SLAM+.08,SLAM+.3)):.4,gape:t>SLAM?mix(.2,1,back(part(t,SLAM+.15,SLAM+.36))):.3,look:t>SLAM+1.1?[Math.sin((t-SLAM-1.1)*9)>0?.8:-.8,.3]:[0,t>SLAM?0:.8],squash:t>SLAM?.12*Math.exp(-q*9)*Math.cos(q*34):0});c.restore()}
 if(t>=SLAM)crack(c,W,H,out(part(t,SLAM,SLAM+.22)));
 if(t>SLAM+.2)shout(c,W,H,t,SLAM+.24);
 c.restore();
 const fl=t>=SLAM?1-part(t,SLAM,SLAM+.16):0;if(fl){c.fillStyle=`rgba(255,255,255,${fl*.3})`;c.fillRect(0,0,W,H)}
}
function tornado(c,W,H,t,o={}){
 if(t<BREAK)return tornadoScene(c,W,H,t,o);
 const R=o.dpr||1,still=keep(`still${W}x${H}x${R}`,()=>{const k=sheet(W*R,H*R),x=k.getContext('2d');x.scale(R,R);tornadoScene(x,W,H,BREAK-.001,o);return k});
 for(const m of panes(W,H)){
  const q=Math.max(0,t-BREAK-m.late),xs=m.q.map(p=>p[0]),ys=m.q.map(p=>p[1]),x0=Math.max(0,Math.min(...xs)),x1=Math.min(W,Math.max(...xs)),y0=Math.max(0,Math.min(...ys)),y1=Math.min(H,Math.max(...ys));
  if(x1-x0<1||y1-y0<1)continue;const mx=(x0+x1)/2,my=(y0+y1)/2,fallen=H*4.2*q*q-m.up*q;if(y0+fallen>H*1.3)continue;
  c.save();c.translate(mx+m.dx*q,my+fallen);c.rotate(m.spin*q);c.translate(-mx,-my);c.beginPath();m.q.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.closePath();c.save();c.clip();c.drawImage(still,x0*R,y0*R,(x1-x0)*R,(y1-y0)*R,x0,y0,x1-x0,y1-y0);c.restore();c.strokeStyle='#a5e6ffc0';c.lineWidth=1.5;c.stroke();c.restore();
 }
}

/* ---------- 4: house of cards ---------- */
const TOP=2.55,SLIP=3.85,DROP=4.2,LAND=4.62,GULP=6.05,SHUT=6.5;
const house=(W,H)=>keep(`house${W}x${H}`,()=>{
 const L=Math.min(W*.265,H*.15),b=L*.33,hh=Math.sqrt(L*L-b*b),step=b*2.12,floor=H*.9,cx=W/2-L*.13,d=[L*.3,-L*.17],r=dice(31),list=[];
 for(let k=0;k<4;k++){const n=4-k,y=floor-k*(hh+L*.03);
  for(let j=0;j<n;j++){const x=cx+(j-(n-1)/2)*step;list.push({p:[x-b,y],u:[b,-hh],k,in:1},{p:[x+b,y],u:[-b,-hh],k})}
  for(let j=0;j<n-1;j++){const x=cx+(j-(n-2)/2)*step;list.push({p:[x-L/2,y-hh-L*.015],u:[L,0],k:k+.5,flat:1})}}
 const n=list.length;list.forEach((m,i)=>{m.at=.42+(TOP-.72)*Math.pow(i/n,.72);m.i=i;m.vx=(m.p[0]+m.u[0]/2-cx)*(1.1+r()*1.6)+(r()-.5)*L*3;m.vy=-r()*L*3.2;m.sp=(r()-.5)*11;m.late=m.k*.035+r()*.05;m.rest=r()*L*.35;m.lie=(r()-.5)*.5});
 return{L,floor,cx,d,list,peak:floor-3*(hh+L*.03)-hh,tall:4*hh};
});
function houseScene(c,W,H,t,o,suck){
 const s=stage(W,H),g=house(W,H),{faces,rear}=pack(),{L,floor,d}=g,u=Math.min(W,H),[sx,sy]=shake(t,LAND,u*.05);
 c.save();c.translate(sx,sy);table(c,W,H,t,o,0);
 const lit=part(t,.4,1)*(1-part(t,SLIP,SLIP+.2));
 if(lit){const q=c.createRadialGradient(W/2,H*.5,0,W/2,H*.5,u*.75);q.addColorStop(0,`rgba(255,60,100,${.2*lit})`);q.addColorStop(1,'rgba(255,60,100,0)');c.fillStyle=q;c.fillRect(-20,-20,W+40,H+40)}
 if(t>LAND)rays(c,s.x,s.y,s.r*1.3,t,.1*part(t,LAND,LAND+.3));
 c.fillStyle=`rgba(0,0,0,${.5*part(t,.35,.7)})`;c.beginPath();c.ellipse(W/2,floor+d[1]*.4,L*1.75,L*.16,0,0,TAU);c.fill();
 const worry=part(t,TOP+.35,SLIP),sway=worry**1.6*.1*Math.sin((t-TOP)*9.5),lean=y=>sway*(floor-y)*((floor-y)/g.tall);
 for(const m of g.list){
  const k=part(t,m.at,m.at+.2);if(!k)continue;let[px,py]=m.p,[ux,uy]=m.u,[vx,vy]=d;
  py-=(1-out(k))*L*1.1;
  if(t<SLIP+m.late){const a=lean(py),b=lean(py+uy);px+=a;ux+=b-a}
  else{ // falling: thrown out, one bounce, then flat on the table
   const base=lean(m.p[1]);px+=base;const q=t-SLIP-m.late,mx=px+ux/2+vx/2,my=py+uy/2+vy/2,G=H*3.4,fl=floor+m.rest*.4;let y=my+m.vy*q+G/2*q*q,f=1,q1=q;
   const hit=(-m.vy+Math.sqrt(m.vy*m.vy+2*G*Math.max(0,fl-my)))/G;
   if(q>hit){const e=q-hit,vb=G*hit*.28;y=Math.min(fl,fl-vb*e+G/2*e*e);f=1-part(e,0,.25);q1=hit+(1-Math.exp(-e*5))/5}
   const end=m.lie,a=Math.atan2(uy,ux),n=mix(end,a+m.sp*q1,f);
   ux=Math.cos(n)*L;uy=Math.sin(n)*L*mix(.3,1,f);const cx=mx+m.vx*q1;px=cx-ux/2-vx/2;py=y-uy/2-vy/2}
  const img=m.in||m.flat?rear:faces[m.i];
  c.save();c.globalAlpha=Math.min(1,k*3)*(m.in?.5:1);c.transform(vx/CW,vy/CW,-ux/CH,-uy/CH,px+ux,py+uy);c.drawImage(img,-PAD,-PAD);
  c.restore();
 }
 /* the ace: steps on top, has second thoughts, hangs in mid-air, then comes at you */
 const put=part(t,TOP,TOP+.34);
 if(put){
  const w0=L*.86,x0=g.cx+d[0]/2+lean(g.peak)*1.25,y0=g.peak+d[1]/2-w0*.7-(1-out(put))*H*.25,hang=part(t,SLIP,SLIP+.12),k=part(t,DROP,LAND),z=inn(k);
  const w=mix(w0,s.aw,z)*(k>0&&k<1?1+Math.sin(Math.PI*k)*.12:1),x=mix(x0,s.x,z),y=mix(y0-hang*L*.12,s.y,z)+Math.sin(Math.PI*k)*H*.13,turn=t<DROP?sway*2.4*(1-hang):mix(0,TAU-.09,both(k)),q=t-LAND;
  const look=t<SLIP?(t<TOP+.55?[0,.2]:[Math.sin((t-TOP)*5.2)>0?.9:-.9,.45]):t<DROP?[0,1]:t>LAND+1?[Math.sin((t-LAND)*8)>0?.8:-.8,.2]:[0,0];
  const m=mouth(w,1);
  ace(c,x,y,w,turn,{wide:hang,gape:Math.max(t<SLIP?.12+.25*worry:.6+.4*part(t,DROP,LAND),0),look,squash:t>LAND?.12*Math.exp(-q*9)*Math.cos(q*34):0});
  if(t>=SLIP&&t<DROP){c.fillStyle=ICE.tube;for(const i of[-1,1]){const q=part(t,SLIP+.04,DROP);c.beginPath();c.ellipse(x+i*w*(.58+.22*q),y-w*(.55+.2*q),w*.045,w*.08,i*.6,0,TAU);c.fill()}}
  if(t>LAND){const q=part(t,LAND,LAND+.5);if(q<1){c.beginPath();c.arc(s.x,s.y,s.aw*.5+out(q)*s.r*.6,0,TAU);tube(c,ICE,u*.02*(1-q),1-q)}}
 }
 if(t>LAND+.1)shout(c,W,H,t,LAND+.14,suck);
 c.restore();
}
function cards(c,W,H,t,o={}){
 const s=stage(W,H),my=s.y+mouth(s.aw,1).y;
 if(t<SHUT){const k=part(t,GULP,SHUT),z=1+inn(k)*2.5;c.save();c.translate(s.x,my);c.scale(z,z);c.translate(-s.x,-my);houseScene(c,W,H,t,o,k*1.25);c.restore();
  if(k){const m=mouth(s.aw,1),g=k**4*s.r*1.1;c.fillStyle=NIGHT;c.beginPath();c.ellipse(s.x,my,m.rx*.72*z+g,m.ry*.76*z+g,0,0,TAU);c.fill()}
  return}
 const r=both(part(t,SHUT+.08,SHUT+.5))*s.r*.62;c.fillStyle=NIGHT;c.fillRect(0,0,W,H);if(!r)return;c.globalCompositeOperation='destination-out';c.beginPath();c.arc(W/2,H/2,r,0,TAU);c.fill();c.globalCompositeOperation='source-over';tube(c,HOT,6);
}

/* ---------- 1 and 2: the Keep Score name. Both are one row, so the opening shrinks straight into the menu's heading ---------- */
const NAME='Keep Score';
/* each paints its row with its left edge at x, middle at y, height h; wide() says how long the row is */
/* when each mark is drawn, shared by the picture and the pencil sound: [start, end] */
const GATE=[[.15,.34],[.39,.58],[.62,.81],[.86,1.05]],SLASH=[1.2,1.44],WRITE=[1.46,2.02];
const TALLY={
 wide:h=>keep('tw',()=>{const c=sheet(1,1).getContext('2d');c.font='700 100px Caveat,cursive';return c.measureText(NAME).width/100})*h*1.12+h*1.42,
 draw(c,x,y,h,t){
  c.save();c.translate(x,y-h/2);const r=dice(3);
  const mark=(x0,y0,x1,y1,k,n,w)=>{const pts=Array.from({length:15},(_,i)=>{const q=i/14;return[mix(x0,x1,q)+Math.sin(q*3+x0/h*9)*h*.012+(r()-.5)*h*.008,mix(y0,y1,q)+(r()-.5)*h*.008]}),m=k*14;
   if(!k)return;c.beginPath();pts.forEach((p,i)=>{if(i<=m)c[i?'lineTo':'moveTo'](...p);else if(i-1<m){const q=m-i+1,a=pts[i-1];c.lineTo(mix(a[0],p[0],q),mix(a[1],p[1],q))}});tube(c,n,w)};
  for(let i=0;i<4;i++)mark(h*(.16+i*.25)+h*.025,h*.06,h*(.13+i*.25),h*(.95-(i%2)*.03),out(part(t,...GATE[i])),ICE,h*.062);
  mark(h*-.02,h*.8,h*1.14,h*.2,both(part(t,...SLASH)),HOT,h*.075);
  const k=both(part(t,...WRITE));if(k){const w=TALLY.wide(h)-h*1.42;c.beginPath();c.rect(h*1.1,-h*.8,(w+h*.9)*k,h*2.6);c.clip();c.globalAlpha=dip(t,WRITE[1]+.1,.08,.45);put(c,letter(NAME,'700 #px Caveat,cursive',h>60?230:110,HOT),h*1.42,h*.86,h*1.12)}
  c.restore();
 },len:2.1};
/* the pencil that draws it: waits at the first mark, follows every stroke, then lifts away */
function pencil(c,x,y,h,t){
 const top=i=>[.185+i*.25,.06],end=i=>[.13+i*.25,.94],stops=[[0,top(0)]];
 GATE.forEach(([a,b],i)=>stops.push([a,top(i),out],[b,end(i),out]));stops.push([SLASH[0],[-.02,.8]],[SLASH[1],[1.14,.2],both],[WRITE[0],[1.42,.6]],[WRITE[1],[TALLY.wide(1),.6],both],[WRITE[1]+.3,[TALLY.wide(1)+1,-.6]]);
 if(t>=WRITE[1]+.3)return;let i=0;while(i<stops.length-2&&t>=stops[i+1][0])i++;
 const[a,p]=stops[i],[b,q,ease=both]=stops[i+1],k=ease(part(t,a,b)),air=i&&![2,4,6,8,10,12].includes(i+1)?Math.sin(Math.PI*k)*.12:0;
 c.save();c.globalAlpha=(1-part(t,WRITE[1],WRITE[1]+.28));c.translate(x+mix(p[0],q[0],k)*h,y-h/2+(mix(p[1],q[1],k)-air+(i===11?Math.sin(t*50)*.13:0))*h);c.rotate(.62+Math.sin(t*22)*.03*part(t,.15,.3));c.scale(h/100,h/100);
 if(t>GATE[0][0]){const g=c.createRadialGradient(0,0,0,0,0,46);g.addColorStop(0,'#ffffffd0');g.addColorStop(.25,'#ff4f7380');g.addColorStop(1,'#ff1f4b00');c.fillStyle=g;c.beginPath();c.arc(0,0,46,0,TAU);c.fill()}
 const l=230,b2=13;c.fillStyle='#e9c79b';c.beginPath();c.moveTo(0,0);c.lineTo(b2,-42);c.lineTo(-b2,-42);c.fill();c.fillStyle='#4a4144';c.beginPath();c.moveTo(0,0);c.lineTo(4.3,-14);c.lineTo(-4.3,-14);c.fill();
 c.fillStyle='#d8203f';c.fillRect(-b2,-l,b2*2,l-41);c.fillStyle='#940a20';c.fillRect(b2*.4,-l,b2*.6,l-41);c.fillStyle='#f0647b';c.fillRect(-b2,-l,b2*.5,l-41);
 c.fillStyle='#b9b2b4';c.fillRect(-b2,-l-16,b2*2,17);c.fillStyle='#ffb3c0';c.beginPath();c.roundRect(-b2,-l-38,b2*2,23,[9,9,0,0]);c.fill();c.restore();
}
/* how tile i turns, shared by the picture and the clicking: flips in all, start and end. They slow down as they settle */
const TURN=i=>({n:6+Math.floor(i*.75),a:.12,b:1.05+i*.075}),EASE=1.9;
const FLAP={
 wide:h=>h*(.68*9+.07*7+.34),
 draw(c,x,y,h,t){
  const w=h*.68,r=dice(9),red=HOT,ink=ICE,font="700 #px system-ui,-apple-system,'Segoe UI',sans-serif",px=h>45?160:70;let at=x;c.save();
  const half=(ch,cx,top,n,sq=1)=>{const l=letter(ch,font,px,n);c.save();c.translate(cx,y);c.scale(1,sq);c.beginPath();c.rect(-w*.54,top?-h:0,w*1.08,h);c.clip();c.beginPath();c.roundRect(-w/2,-h/2,w,h,h*.11);c.fillStyle=top?'#1c1420':'#140d17';c.fill();c.strokeStyle=n.glow;c.globalAlpha=.75;c.lineWidth=h*.022;c.stroke();c.globalAlpha=1;put(c,l,-l.w/l.px*h*.37,h*.265,h*.74);c.restore()};
  [...NAME.toUpperCase()].forEach((ch,i)=>{if(ch===' '){at+=h*.27;return}
   const{n,a:T,b:E}=TURN(i),turns=[...Array.from({length:n},()=>String(Math.floor(r()*10))),ch],cx=at+w/2;at+=w+h*.07;
   const p=n*(1-(1-part(t,T,E))**EASE),a=Math.min(n,Math.floor(p)),f=p-a,cur=turns[a],nxt=turns[Math.min(n,a+1)],col=k=>k===n?red:ink;
   half(a<n?nxt:cur,cx,true,col(Math.min(n,a+(a<n?1:0))));half(cur,cx,false,col(a));
   if(a<n)f<.5?half(cur,cx,true,col(a),Math.max(.02,1-f*2)):half(nxt,cx,false,col(a+1),f*2-1);
   c.fillStyle=NIGHT;c.fillRect(cx-w/2,y-h*.008,w,h*.016);
  });c.restore();
 },len:1.8};
const intro=L=>{const len=L.len,end=len+.95;return{end,cover:0,draw(c,W,H,t,o={}){
 const h0=Math.min(W*.82,560)/L.wide(1),k=both(part(t,len+.1,len+.62)),to=o.to||{x:(W-L.wide(h0))/2,y:H/2,h:h0},h=mix(h0,to.h,k);
 c.globalAlpha=1-part(t,len+.5,end-.02);c.fillStyle=NIGHT;c.fillRect(0,0,W,H);c.globalAlpha=1;
 L.draw(c,mix((W-L.wide(h0))/2,to.x,k),mix(H*.48,to.y,k),h,t);
 if(L===TALLY&&!o.calm)pencil(c,(W-L.wide(h0))/2,H*.48,h0,t);
}}};

/* ---------- sound ---------- */
let ac=null,bus=null,deep=null,level=.5;
const S={
 hush(){if(bus){try{bus.gain.setTargetAtTime(0,ac.currentTime,.04)}catch{}bus=null}},
 wake(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}},
 start(cues){S.hush();const asked=performance.now();try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const go=()=>{if(performance.now()-asked>150)return;/* sound was held back until a tap: too late to match the picture */bus=ac.createGain();bus.gain.value=level;const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=14;lim.attack.value=.002;S.cave();bus.connect(lim).connect(ac.destination);const t=ac.currentTime+.03;cues(t)};ac.state==='running'?go():ac.resume().then(go,()=>{})}catch{}},
 tone(t,type,a,b,len,v,to=bus){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(to);o.start(t);o.stop(t+len)},
 noise(t,len,type,a,b,v,q=1,swell=false,to=bus){const n=S.buf||(S.buf=(()=>{const x=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=x.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return x})()),s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=n;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+len);g.gain.setValueAtTime(swell?.0001:v,t);if(swell){g.gain.exponentialRampToValueAtTime(v,t+len*.94);g.gain.linearRampToValueAtTime(0,t+len)}else g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(to);s.start(t,Math.random()*2);s.stop(t+len)},
 /* everything deep goes through here: driven hard, because an iPad's speakers can't play the lowest notes but do play the
    growl that overdriving adds above them, then into a long dark echo */
 cave(){
  deep=ac.createGain();const d=ac.createWaveShaper(),f=ac.createBiquadFilter(),v=ac.createConvolver(),g=ac.createGain(),n=ac.sampleRate*2.4|0,b=ac.createBuffer(2,n,ac.sampleRate);
  d.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*3.2));f.type='lowpass';f.frequency.value=950;
  const m=ac.createBiquadFilter();m.type='peaking';m.frequency.value=280;m.Q.value=.7;m.gain.value=10;
  for(let c=0;c<2;c++){const x=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){y+=(Math.random()*2-1-y)*.09;x[i]=y*Math.exp(-i/n*5.5)}}
  v.buffer=b;g.gain.value=.55;deep.connect(d).connect(m).connect(f);f.connect(bus);f.connect(v).connect(g).connect(bus)},
 /* one thump. v: how hard, 1 is a door slamming, 2 is the roof coming in */
 thump(t,v=1){S.tone(t,'sine',118,29,.5+.45*v,.95*Math.min(1.5,v),deep);S.tone(t,'triangle',230,52,.2+.1*v,.5*v,deep);S.noise(t,.07,'lowpass',1500,260,.7*v,.7,false,deep);S.noise(t+.01,.5+.7*v,'lowpass',620,70,.45*v,.8,false,deep)},
 thunder(t,len,v,swell){S.noise(t,len,'lowpass',swell?90:260,swell?300:70,v,.9,swell,deep);for(let i=0;i<len*7;i++)S.noise(t+Math.random()*len*.9,.12+Math.random()*.2,'lowpass',340,90,v*(.2+Math.random()*.5)*(swell?i/len/7:1-i/len/9),.9,false,deep)},
 crash(t,v){S.noise(t,.5,'bandpass',1500,320,v,.5);for(let i=0;i<9;i++)S.noise(t+.05+Math.random()*.6,.07,'bandpass',900+Math.random()*700,420,v*.45,1.1)},
 slap(t,v){S.noise(t,.05,'lowpass',900,240,v,.8,false,deep)},
 /* pencil on paper: hiss that catches on the grain, with a little of the table underneath */
 scratch(t,len,v,f){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=Math.max(8,Math.round(len*170)),e=new Float32Array(n);S.noise(t,len,'lowpass',420,260,v*.5);for(let i=0;i<n;i++){const k=i/(n-1);e[i]=v*Math.min(1,k*9,(1-k)*5)*(.45+.55*Math.random())}s.buffer=S.buf;s.loop=true;b.type='bandpass';b.Q.value=.8;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f*.62,t+len);g.gain.setValueCurveAtTime(e,t,len);s.connect(b).connect(g).connect(bus);s.start(t,Math.random()*2);s.stop(t+len)},
 /* a tile dropping onto its stop: a hard tick, and a lower clunk when it locks on its letter */
 click(t,i,last){const f=1+(i%4)*.09;S.noise(t,last?.03:.014,'bandpass',last?2300*f:3400*f,last?1200:2200,last?1.5:.75,1.6);S.tone(t,'square',(last?900:1900)*f,(last?260:800)*f,last?.03:.011,last?.3:.12);if(last)S.tone(t,'triangle',330*f,140,.07,.55)},
 zap(t){S.tone(t,'sawtooth',110,98,.3,.28);S.noise(t,.26,'bandpass',5200,2600,.4,2)},
};
const tallyCues=t=>{GATE.forEach(([a,b],i)=>S.scratch(t+a,b-a,.85,3900+[0,350,-200,150][i]));S.scratch(t+SLASH[0],SLASH[1]-SLASH[0],1.7,3000);for(let i=0;i<8;i++)S.scratch(t+WRITE[0]+.03+i*.063,.05,.28+.12*(i%2),4600-(i%3)*400)};
const flapCues=t=>[...NAME].forEach((ch,i)=>{if(ch===' ')return;const{n,a,b}=TURN(i);for(let j=1;j<=n;j++)S.click(t+a+(b-a)*(1-(1-j/n)**(1/EASE)),i,j===n)});
const tornadoCues=t=>{
 for(let i=0;i<7;i++)S.slap(t+.4+i*.05,1);[[.72,.5],[1.2,.6],[1.62,.7],[1.97,.85],[2.26,1]].forEach(([a,v])=>S.thump(t+a,v));
 S.thunder(t+.6,SLAM-.68,.9,true);S.noise(t+.7,SLAM-.8,'bandpass',130,620,.5,.9,true);
 S.thump(t+SLAM,2);S.crash(t+SLAM,.55);S.thunder(t+SLAM+.05,1.6,.6);S.thump(t+SLAM+.56,1.2);S.thump(t+SLAM+.92,1.7);
 S.thump(t+BREAK,1.6);S.crash(t+BREAK,.8);S.thunder(t+BREAK,1,.6);S.thump(t+BREAK+.42,.7)};
const houseCues=t=>{
 for(const m of house(innerWidth,innerHeight).list)S.slap(t+m.at+.14,1+.6*m.k/3);for(let i=0;i<62;i++)S.noise(t+.6+i*.031,.05,'lowpass',240,110,.15+.6*(i/62)**2,.8,false,deep);
 S.thump(t+TOP+.3,.8);for(const a of[.62,.8,1.06,1.22])S.thump(t+TOP+a,.32+a*.12); // the ace's heartbeat
 S.thunder(t+SLIP,.55,1);for(let i=0;i<9;i++)S.thump(t+SLIP+.03+i*.045,.35+Math.random()*.4);S.noise(t+DROP+.02,LAND-DROP-.04,'lowpass',90,520,1.1,.9,true,deep);
 S.thump(t+LAND,2);S.crash(t+LAND,.35);S.thunder(t+LAND+.05,1.5,.6);S.thump(t+LAND+.46,1.2);S.thump(t+LAND+.82,1.7);
 S.thunder(t+GULP,SHUT-GULP,1,true);S.thump(t+SHUT,1.3)};

const scenes={tally:{...intro(TALLY),cues:tallyCues},flap:{...intro(FLAP),cues:flapCues},tornado:{draw:tornado,end:BREAK+1,cover:.4,cues:tornadoCues},house:{draw:cards,end:SHUT+.52,cover:.4,cues:houseCues}};
const CALM=2;scenes.tally.still=WRITE[1]+.01;scenes.flap.still=FLAP.len+.05;scenes.tornado.still=SLAM+1.05;scenes.house.still=LAND+.95;
const logo={tally:TALLY,flap:FLAP};
/* ---------- the neon sign ---------- */
/* Phones keep web sound off until the first touch, so the app opens on this and that touch starts the opening.
   The sign is painted once, lit and unlit, and only its brightness changes. No part of it dips more than twice in any second. */
const LEAD=.8,ODD=6; /* ODD: the letter with the loose connection, the s of start */
const sign=(W,H,R)=>keep(`sign${W}x${H}x${R}`,()=>{
 const lines=H>W?['Tap to','start']:['Tap to start'],m=sheet(1,1).getContext('2d'),font=z=>`${z}px "Tilt Neon","Arial Rounded MT Bold",system-ui,sans-serif`;m.font=font(100);
 const size=Math.min(Math.min(W*.8,820)/Math.max(...lines.map(l=>m.measureText(l).width))*100,H*.62/lines.length),at=[];
 lines.forEach((l,i)=>{const x=W/2-m.measureText(l).width*size/200,y=H/2+(i-(lines.length-1)/2)*size*1.02+size*.35;[...l].forEach((ch,j)=>{if(ch!==' ')at.push([ch,x+m.measureText(l.slice(0,j)).width*size/100,y])})});
 const layer=f=>{const k=sheet(W*R,H*R),c=k.getContext('2d');c.scale(R,R);c.font=font(size);f(c);return k},put=(c,which)=>at.forEach(([ch,x,y],i)=>{if(which(i))c.fillText(ch,x,y)});
 const lit=which=>layer(c=>{for(const[b,col]of[[.75,'#ff1f4b'],[.32,'#ff2f5a'],[.1,'#ff5c7d']]){c.shadowColor=col;c.shadowBlur=size*b*R;c.fillStyle=col;put(c,which)}c.shadowBlur=size*.03*R;c.shadowColor='#fff';c.fillStyle='#ffe9ee';put(c,which)});
 return{off:layer(c=>{c.fillStyle='#34141b';put(c,()=>true)}),rest:lit(i=>i!==ODD-1),odd:lit(i=>i===ODD-1)};
});
const glow=t=>{const c=t%5.6;return part(t,.25,.33)*(1-part(t,.36,.44)*.8*(1-part(t,.85,1)))*(.84+.16*Math.cos((t-1)*2.3))*dip(c,3.1,.09,.4)*dip(c,3.62,.07,.55)};
const loose=t=>{const c=t%4.3;return dip(c,1.9,.12,.12)*dip(c,2.45,.09,.3)*dip(c,3.3,.2,.08)};
function night(c,W,H,R,a,b){ // a: how bright the sign is, b: how bright its loose letter is
 const g=sign(W,H,R);c.fillStyle=NIGHT;c.fillRect(0,0,W,H);c.drawImage(g.off,0,0,W,H);c.globalAlpha=clamp(a);c.drawImage(g.rest,0,0,W,H);c.globalAlpha=clamp(a*b);c.drawImage(g.odd,0,0,W,H);c.globalAlpha=1;
}
/* from the tap to the opening, k 0-1: the sign burns bright, goes out, and the opening is already there in the dark */
function leave(c,W,H,R,k,paint){paint();const a=1-part(k,.55,.95);if(!a)return;c.globalAlpha=a;const g=sign(W,H,R);if(a===1)night(c,W,H,R,1-part(k,.18,.42),1);else{c.fillStyle=NIGHT;c.fillRect(0,0,W,H);c.drawImage(g.off,0,0,W,H)}c.globalAlpha=1}
const leaveCue=t=>{S.zap(t);S.tone(t+.12,'sine',220,40,.3,.4)};
const fit=cv=>{const R=Math.min(2,devicePixelRatio||1),W=cv.clientWidth||innerWidth,H=cv.clientHeight||innerHeight;if(cv.width!==Math.round(W*R)||cv.height!==Math.round(H*R)){if(cv.sized)kept.clear();cv.sized=true;cv.width=Math.round(W*R);cv.height=Math.round(H*R)}return[W,H,R]};
function wait(cv,o){
 const c=cv.getContext('2d'),t0=performance.now();let live=true;cv.hidden=false;cv.style.opacity=1;
 return new Promise(res=>{
  cv.onclick=()=>{live=false;cv.onclick=null;S.wake();res()};
  const step=now=>{if(!live)return;const[W,H,R]=fit(cv),t=Math.max(0,now-t0)/1000;c.setTransform(R,0,0,R,0,0);night(c,W,H,R,o.calm?1:glow(t),o.calm?1:loose(t));requestAnimationFrame(step)};
  requestAnimationFrame(step);
 });
}
/* o.cold: comes from the neon sign. o.calm: Reduce Motion is on, so one still picture fades in and out instead.
   play a scene on a full-screen canvas. covered(): the screen underneath can change now. Resolves when over, or on a tap */
function play(name,cv,o,covered){
 const s=scenes[name];let live=true,done;const c=cv.getContext('2d'),t0=performance.now();
 for(const k of[...kept.keys()])if(k.startsWith('still'))kept.delete(k);
 const lead=o.cold&&!o.calm?LEAD:0;cv.hidden=false;cv.style.opacity=1;
 level=o.volume??.5;if(o.sound&&!o.calm)S.start(t=>{if(lead)leaveCue(t);s.cues(t+lead)});
 let under=false;const show=()=>{if(!under){under=true;covered?.()}};
 return new Promise(res=>{
  done=()=>{if(!live)return;live=false;show();cv.onclick=null;cv.hidden=true;cv.style.opacity=1;S.hush();res()};
  cv.onclick=done;
  const step=now=>{if(!live)return;const[W,H,R]=fit(cv),t=Math.max(0,now-t0)/1000-lead,scene=k=>s.draw(c,W,H,k,{...o,dpr:R,to:k>0?o.to?.():null});
   c.setTransform(R,0,0,R,0,0);c.clearRect(0,0,W,H);
   if(o.calm){if(t>=CALM)return done();cv.style.opacity=(o.cold?1:part(t,0,.4))*(1-part(t,CALM-.4,CALM));if(t>.5)show();scene(s.still);return requestAnimationFrame(step)}
   if(t<0)leave(c,W,H,R,1+t/lead,()=>scene(0));
   else{if(t>=s.end){if(o.sound)bus=null;return done()}if(t>=s.cover)show();scene(t)}
   requestAnimationFrame(step)};
  requestAnimationFrame(step);
 });
}
/* the game's tile on the menu: name and ace, side by side or stacked to suit the space */
function poster(cv,W,H,R){
 cv.width=W*R;cv.height=H*R;const c=cv.getContext('2d'),flat=W>H*1.25,{faces}=pack();c.scale(R,R);c.drawImage(room(Math.round(W),Math.round(H)),0,0,W,H);
 const aw=flat?Math.min(H*.56,W*.3):Math.min(W*.5,H*.36),x=flat?W*.74:W/2,y=flat?H*.5:H*.33;rays(c,x,y,Math.hypot(W,H),.4,.09);
 for(const[i,q]of[[4,-.42],[9,.34]]){c.save();c.translate(x+Math.sin(q)*aw*.75,y+aw*.05);c.rotate(q);lay(c,faces[i],aw*.92);c.restore()}
 ace(c,x,y,aw,-.05,{gape:.45,wide:.35});
 const font='#px "Bowlby One",Impact,sans-serif',m=(l,n)=>letter(l,font,300,n,true),a=m('OH',ICE),b=m('SHIT',HOT),w=b.w/b.px,z=flat?Math.min(W*.42/w,H*.36):Math.min(W*.78/w,H*.21),tx=flat?W*.29:W/2,ty=flat?H*.5:H*.78;
 [a,b].forEach((l,i)=>put(c,l,tx-l.w/l.px*z/2,ty+(i-.5)*z*.98+z*.36,z));
}
return{scenes,logo,ace,wait,play,poster,frame(cv,name,t,W,H,R=1,o={}){cv.width=W*R;cv.height=H*R;const c=cv.getContext('2d');c.scale(R,R);scenes[name].draw(c,W,H,t,{...o,dpr:R})}};
})();
