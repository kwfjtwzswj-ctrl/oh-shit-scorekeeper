/* Texas Holdem's screens: the host's table, and a player's phone. The rules are in holdem.js.
   Each lives in its own shadow root, so nothing here can restyle Oh Shit and Oh Shit's styles don't reach in.
   In the styles "12u" is 12 pixels at the ordinary text size; it grows with the Text and sound size, and on a tablet with the room there is. */
const HoldemUI=(()=>{
const H=Holdem,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),n=v=>v.toLocaleString('en-GB'),copy=o=>JSON.parse(JSON.stringify(o));
const num=s=>/^\d{1,8}$/.test(String(s).trim())?+s:NaN,pence=s=>/^\d{1,4}(\.\d{1,2})?$/.test(String(s).trim())?Math.round(s*100):NaN,gbp=p=>'£'+(p%100?(p/100).toFixed(2):n(p/100));
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const CSS=`
:host{display:block;--glow:#ff1f4b;--tube:#ff4f73;--core:#ffe9ee;--glass:#1d0810;--u:.0625rem;color:#fff;font:500 16u/1.25 var(--hand);font-variant-numeric:tabular-nums;font-size-adjust:inherit}
:host([hidden]){display:none}@media(min-width:700px) and (min-height:600px){:host(.host){--u:max(.9px,min(.0625rem,var(--hh,100dvh)*.00147,.117vw))}}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
button,input{font:inherit;color:inherit}button{border:0;background:none;cursor:pointer;touch-action:manipulation;padding:0;-webkit-tap-highlight-color:transparent}
:focus-visible{outline:3px solid #fff;outline-offset:3px}ul,ol{list-style:none;margin:0;padding:0}p,h1,h2{margin:0}
.ice{--glow:#0a9dff;--tube:#3fcbff;--core:#e9fbff;--glass:#06131c}.gold{--glow:#ff9d00;--tube:#ffd24a;--core:#fff8df;--glass:#1d1202}
.lit{font-family:var(--sign);font-weight:var(--signw,400);color:var(--core);text-shadow:0 0 .06em #fff,0 0 .22em var(--tube),0 0 .6em var(--glow)}
.host>.in,.phone>.in{container-type:inline-size;min-height:var(--hh,100dvh);display:flex;flex-direction:column;padding:14u max(16px,2.5vw,env(safe-area-inset-right)) calc(14u + env(safe-area-inset-bottom)) max(16px,2.5vw,env(safe-area-inset-left));background:radial-gradient(110% 95% at 50% 42%,#4d0718,#26050e 55%,#0d0306)}
.top{display:flex;align-items:center;gap:8u}.qr{width:52u;height:52u;flex:none;margin-right:6u;padding:0;border-radius:5u;background:#fff;overflow:hidden}.qr svg{display:block;width:100%;height:100%}
.br{flex:1;line-height:1.15}.br span{font-size:24u;margin-right:10u;white-space:nowrap}.br b{display:block}
.tb{min-height:44u;padding:0 14u;font-weight:700;border-radius:9u;background:var(--glass)}.tb:disabled{opacity:.45;cursor:default}.tb svg{display:block;width:24u;height:24u;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.steps{display:flex;gap:5u;margin-top:12u}.steps li{flex:1;text-align:center;padding-top:4u;border-top:4u solid #ffffff38;color:#ffffffb0}.steps .was{border-color:var(--tube)}.steps .now{border-color:var(--core);color:#fff;font-weight:700;box-shadow:0 -8px 13px -6px var(--glow)}
/* a neon tube round a box, with the join from the lettering */
.tube{position:relative}
.tube::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;--x:62%;--a:-1px;--b:5.5px;box-shadow:inset 0 0 0 var(--w,2.5px) var(--tube),0 0 8px var(--glow),inset 0 0 8px color-mix(in srgb,var(--glow) 70%,#0000);
clip-path:polygon(evenodd,-5rem -5rem,calc(100% + 5rem) -5rem,calc(100% + 5rem) calc(100% + 5rem),-5rem calc(100% + 5rem),-5rem -5rem,calc(var(--x) - 2px) var(--a),calc(var(--x) + 6px) var(--a),calc(var(--x) + 4px) 1px,calc(var(--x) + 4px) 3.5px,calc(var(--x) + 6px) var(--b),calc(var(--x) - 2px) var(--b),var(--x) 3.5px,var(--x) 1px,calc(var(--x) - 2px) var(--a))}
.tube:nth-child(3n)::after{--x:20%}.tube:nth-child(3n+1)::after{--x:78%}.tube:disabled::after{display:none}
/* the table */
#tb{position:relative;flex:1;min-height:370u;margin:12u 0}
.felt{position:absolute;inset:13% 10%;border-radius:999px;background:#0a0305;--w:4px}
.mid{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;text-align:center;gap:3u}
.mid .lit{font-size:64u;line-height:1}.mid .win{font-size:32u}.mid p{font-size:18u}.mid .say{font-size:21u;font-weight:700}
.seat{position:absolute;left:var(--l);top:var(--t);translate:-50% -50%;width:max(17.5%,150u);padding:6u 9u;border-radius:13u;background:#12060a;box-shadow:inset 0 0 0 1.5px #ffffff75;display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:7u;align-items:center;line-height:1.15}
.seat span.nm{font-weight:700;font-size:18u;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.seat b.lit{grid-column:2/-1;font-size:27u;line-height:1.1}.seat small{grid-column:2/-1;font-size:15u;min-height:1.15em;white-space:nowrap}
.seat .fa{grid-row:1/4;--z:42u}.seat i{font-style:normal;font-size:13u;font-weight:700;color:#1d1202;background:#ffd24a;border-radius:99px;padding:1px 7u;white-space:nowrap}
.seat.turn{--w:4px;box-shadow:0 0 28px var(--glow),inset 0 0 18px var(--glow);background:color-mix(in srgb,var(--glow) 40%,var(--glass))}
.seat.out{color:#ffffff9c;box-shadow:inset 0 0 0 1.5px #ffffff30}.seat.out b{color:inherit;text-shadow:none}.seat.out .fa{opacity:.5}
.av{display:grid;place-items:center;width:var(--z);height:var(--z);border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--glow) 30%,#0a0306),#0a0306);box-shadow:0 0 0 2px var(--tube),0 0 .5rem var(--glow);overflow:hidden}
.av svg{width:68%;height:68%;fill:none;stroke:var(--tube);stroke-linecap:round;stroke-linejoin:round}.av svg .in{fill:#0a0306;stroke:var(--core);stroke-width:.65}.av svg .hot{stroke:var(--core)}.av b{font:400 calc(var(--z)*.56)/1 "Tilt Neon",var(--hand);color:var(--core)}.av img{width:100%;height:100%;object-fit:cover}
.foot{display:grid;gap:9u}.foot h2{font-size:21u;line-height:1.2}.row{display:flex;flex-wrap:wrap;gap:10u;align-items:center}.row>h2{flex:1 1 220u}.row>.say{flex:1 1 200u}.say b{font-size:20u}
.go{min-height:56u;padding:0 24u;border-radius:14u;background:color-mix(in srgb,var(--glow) 30%,var(--glass));font-size:23u}
.go:disabled,.k:disabled{background:#ffffff14;color:#ffffff85;text-shadow:none;cursor:default}
.pick{min-height:50u;padding:0 18u;border-radius:12u;background:#12060a;font-weight:700;font-size:18u;box-shadow:inset 0 0 0 1.5px #ffffff90}.pick[aria-pressed=true]{box-shadow:none;background:color-mix(in srgb,var(--glow) 40%,var(--glass))}
/* placing a bet: the same on the phone and on the host's screen */
.bet{display:grid;gap:10u}.acts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10u}
.k{min-height:64u;padding:4u 8u;border-radius:14u;background:var(--glass);font-size:23u;line-height:1.1}
.amt{display:grid;grid-template-columns:56u minmax(0,1fr) 56u;gap:8u}.amt input{width:100%;height:64u;text-align:center;font-size:38u;border:0;border-radius:12u;background:#0006;box-shadow:inset 0 0 0 1.5px #ffffff75}.amt .k{font-size:34u}
input[type=range]{width:100%;height:44u;margin:0;accent-color:#3fcbff}
.quick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7u}.quick button{min-height:44u;border-radius:10u;font-weight:700;background:#0006;box-shadow:inset 0 0 0 1.5px #ffffff75}.quick button:disabled{opacity:.4;cursor:default}
.why{min-height:1.3em;font-weight:700;color:#ffd24a;text-align:center}
/* on the host's screen the betting box is one wide block, so the table stays in sight */
@container (min-width:621px){.host .bet{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) minmax(0,1fr);align-items:center}.host .bet input[type=range]{display:none}.host .bet .quick{grid-column:1/3}.host .bet .why{grid-column:1/-1;grid-row:3}.host .bet>[data-do=raise]{grid-column:3;grid-row:1/3}.host .bet .k{min-height:52u}.host .bet .amt input{height:52u}.host .bet>p:first-child{grid-column:1/-1}.host .bet>p:first-child+.acts{grid-column:1/-1}.host .bet .why:empty{display:none}}
/* the phone */
.phone>.in{padding-top:18u}.me{display:flex;align-items:end;justify-content:space-between;gap:12u;margin:14u 0}.me b{display:block;font-size:46u;line-height:1}.me div+div{text-align:right}
.big{padding:16u;border-radius:18u;text-align:center;background:#12060a;margin-bottom:14u;display:grid;gap:4u}.big .lit{font-size:33u;line-height:1.1}.big .owes{font-size:27u}.big.on{--w:4px;box-shadow:0 0 26px var(--glow);background:color-mix(in srgb,var(--glow) 34%,var(--glass))}
.all li{display:flex;gap:8u;padding:8u 2px;border-top:1px solid #ffffff2e}.all li span{flex:1;font-weight:700}.all li small{font-size:15u;color:#ffffffd0}.all b{min-width:3.4em;text-align:right}
.off{background:#1b1315;padding:8u 14u;border-radius:8u;margin-bottom:10u}.names{display:grid;gap:10u;margin-top:16u}.names .k{min-height:60u}.ln{min-height:44u;text-decoration:underline;text-underline-offset:3px;margin-top:auto;padding-top:14u;align-self:start}
/* setting up, and the Game page */
.form{display:grid;gap:16u;margin-top:16u;align-content:start}.form h2{font-size:19u;margin-bottom:8u}.fields{display:grid;grid-template-columns:repeat(auto-fill,minmax(150u,1fr));gap:9u}
.form input{width:100%;min-height:48u;padding:0 12u;border:0;border-radius:10u;background:#0006;box-shadow:inset 0 0 0 1.5px #ffffff90;font-size:max(16px,16u)}.two{display:grid;grid-template-columns:repeat(2,minmax(0,13em));gap:12u}.two label{display:grid;gap:5u}.form .n{min-width:48u;padding:0 8u}.form .short{width:7em}
.known{margin-top:10u}.known .pick{min-height:44u;font-size:16u;border-radius:99px}
.pl{display:flex;align-items:center;gap:10u;padding:6u 0;border-top:1px solid #ffffff2e}.pl span{flex:1;font-weight:700}
.hr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:10u 18u;align-items:center;border-top:1px solid #ffffff2e;padding-top:14u}.hr h2{margin-bottom:3px}.hr p{font-size:15u;color:#ffffffd8}.hr .pick{padding:0 15u}
.owe{display:flex;align-items:center;gap:12u;padding:12u 18u;margin-bottom:10u;border-radius:14u;background:#12060a;font-size:22u;font-weight:700}.owe span{flex:1}.owe small{font-size:17u;font-weight:500}.owe b{font-size:32u}
.end{display:grid;grid-template-columns:minmax(0,1.3fr) repeat(3,minmax(0,1fr));gap:8u;padding:9u 2px;border-top:1px solid #ffffff2e;font-size:18u}.end span{font-weight:700;overflow-wrap:anywhere}.end b{text-align:right;font-weight:600}.end.hd{border:0;font-size:15u;color:#ffffffd0}.up{color:#5cf09a}.down{color:#ff8ea5}
@container (max-width:620px){.hr{grid-template-columns:minmax(0,1fr)}.top{flex-wrap:wrap}.host .br{flex:1 0 calc(100% - 70u)}.br span{font-size:min(24u,6.2cqw)}.host .top .tb{flex:1}.host .top .hm{flex:0 0 54u;display:grid;place-items:center}.steps{font-size:min(13u,3.6cqw);gap:3u}
#tb{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9u;align-content:start;min-height:0;flex:none}.felt,.seat{position:relative;inset:auto;translate:none;width:auto}.felt{grid-column:1/-1;min-height:158u;border-radius:26u;display:grid}.mid{position:static;padding:12u 8u}.mid .lit{font-size:50u}.mid .win{font-size:min(30u,8cqw)}.seat{column-gap:6u;padding:6u 8u}.seat .fa{--z:32u}}
@media(prefers-reduced-motion:no-preference){.seat.turn::after,.big.on::after{animation:fl 3.9s linear infinite}@keyframes fl{0%,38%,46%,72%,81%,100%{opacity:1}40%{opacity:.4}42%{opacity:.9}43.5%{opacity:.3}74%{opacity:.55}76%{opacity:.95}78%{opacity:.35}}}
`.replace(/(\d+(?:\.\d+)?)u\b/g,'calc($1*var(--u))');
function root(el,kind){el.classList.add(kind);const r=el.shadowRoot||el.attachShadow({mode:'open'});r.innerHTML=`<style>${CSS}</style><div class="${kind}"><div class="in"></div></div>`;return r}

/* ---------- shared by both: the box where a bet is made. U: the bet being made, not yet placed ---------- */
const fresh=()=>({amt:null,sure:'',here:false,best:[],now:[]});
const slide=(g,a,r)=>Math.max(0,Math.ceil((Math.min(+a||0,r.max)-r.min)/g.sb));
function betting(g,U){
 const i=g.turn;
 if(g.stage==='straddle')return `<div class="bet"><p>Put in ${n(2*g.bb)} before the cards are dealt, and you speak last.</p><div class="acts"><button class="k tube lit" data-str="0">No thanks</button><button class="k tube lit gold" data-str="1">Straddle ${n(2*g.bb)}</button></div></div>`;
 const l=H.legal(g,i),r=l.raise,c=g.rules.chip,amt=U.amt??r?.min,word=l.first?'Bet':'Raise to',pot=H.pot(g)+l.call,only=r&&r.min===r.max;
 const quick=r?[['Least',r.min],['½ pot',Math.floor((g.bet+pot/2)/c)*c],['Pot',Math.floor((g.bet+pot)/c)*c],['All in',l.stack]]:[];
 return `<div class="bet"><div class="acts"><button class="k tube lit" data-do="fold">${U.sure==='fold'?'Yes, fold':'Fold'}</button><button class="k tube lit ice" data-do="${l.check?'check':'call'}">${l.check?'Check':l.allInCall?`All in, ${n(l.call)}`:`Call ${n(l.call)}`}</button></div>${!r?`<p class="why" role="status">${U.sure==='fold'?'You can check for free. Still fold?':esc(H.refuse(g,i,{do:'raise',to:0}))}</p>`:`${only?'':`<div class="amt"><button class="k tube lit ice" data-step="-1" aria-label="Less">−</button><input class="lit ice" id="amt" data-amt inputmode="numeric" autocomplete="off" maxlength="8" aria-label="${word}" value="${esc(amt)}"><button class="k tube lit ice" data-step="1" aria-label="More">+</button></div>
 <input type="range" id="rng" data-rng min="0" max="${Math.ceil((r.max-r.min)/g.sb)}" value="${slide(g,amt,r)}" aria-label="Amount">
 <div class="quick">${quick.map(([t,v])=>`<button data-amtto="${v}" ${v<r.min||v>r.max?'disabled':''}>${t}</button>`).join('')}</div>`}<p class="why" role="status"></p><button class="k tube lit gold" data-do="raise"></button>`}</div>`;
}
/* the message and the button follow the amount without redrawing, so the slider stays under the finger */
function follow(R,g,U){
 const l=H.legal(g),r=l?.raise,k=R.querySelector('[data-do=raise]');if(!r||!k)return;
 const a=num(U.amt??r.min),bad=H.refuse(g,g.turn,{do:'raise',to:a}),at=R.activeElement;
 k.disabled=!!bad;k.textContent=bad?(l.first?'Bet':'Raise'):U.sure==='raise'?`Yes, all in ${n(a)}`:a===l.stack?`All in, ${n(a)}`:`${l.first?'Bet':'Raise to'} ${n(a)}`;
 R.querySelector('.why').textContent=U.sure==='fold'?'You can check for free. Still fold?':U.sure==='raise'?'That’s all your chips. Sure?':bad;
 for(const x of R.querySelectorAll('[data-amt]'))if(x!==at)x.value=U.amt??r.min;
 for(const x of R.querySelectorAll('[data-rng]'))if(x!==at)x.value=slide(g,U.amt??r.min,r);
}
/* a tap or a slide in that box. place(action) is called once a bet is really made */
function betTap(d,g,U,redraw,place){
 if(d.str){place({do:'straddle',yes:d.str==='1'});return true}
 const l=H.legal(g);if(!l)return false;
 if(d.step||d.amtto){const r=l.raise;if(!r)return true;U.sure='';U.amt=d.amtto?+d.amtto:Math.max(r.min,Math.min(r.max,(num(U.amt??r.min)||r.min)+d.step*g.bb));redraw();return true}
 if(!d.do)return false;const to=num(U.amt??l.raise?.min);
 if(d.do==='fold'&&l.check&&U.sure!=='fold'||d.do==='raise'&&to===l.stack&&U.sure!=='raise'){U.sure=d.do;redraw();return true} // giving up a free card, or everything: ask once
 place(d.do==='raise'?{do:'raise',to}:{do:d.do});return true;
}
function betInput(e,R,g,U){
 const d=e.target.dataset,r=H.legal(g)?.raise;if(!r)return false;
 if(d.amt!==undefined)U.amt=e.target.value;else if(d.rng!==undefined)U.amt=Math.min(r.max,r.min+e.target.value*g.sb);else return false;
 U.sure='';follow(R,g,U);return true;
}
const apply=(g,i,a)=>a?.do==='straddle'?H.straddle(g,i,a.yes===true):H.act(g,i,a);
const N=(g,i)=>esc(g.players[i].name);
const did=(g,p)=>!p.dealt||['done','over'].includes(g.stage)&&!p.chips?(p.owed?'next hand':'out of chips'):p.won?`won ${n(p.won)}`:p.did||(p.folded?'folded':'');
const wins=g=>g.players.flatMap((p,i)=>p.won?[`${N(g,i)} wins ${n(p.won)}`]:[]);
const card=g=>g.stage==='straddle'?'Wait before you deal':g.stage==='show'?(g.runout?'Turn over the rest of the cards':'Show your cards'):g.stage==='bet'?['Two cards each','Three cards on the table','Fourth card on the table','Last card on the table'][g.street]:'';

/* ---------- the host's screen ----------
   env: load() and save(state), play() a tap sound, home(), phones() opens the join page, qr() the small code, avatar(name), people() names played with before, changed() tells the phones, now() */
function host(el,env){
 const R=root(el,'host'),box=R.querySelector('.in'),blank=()=>({n:4,names:Array(10).fill(''),chips:'1000',sb:'10',bb:'20',cash:null,pounds:'',win:'chips',rules:{...H.RULES}});
 let S={g:null,past:[],page:'set',from:'',set:blank(),rev:0,last:0},U=fresh(),lastTap=0;
 try{const x=env.load();if(x&&x.set&&Array.isArray(x.set.names)&&x.set.names.length===10&&x.set.rules){const g=x.g?H.clean(x.g):null;S={...S,...x,g,past:(x.past||[]).map(H.clean).filter(Boolean),set:{...blank(),...x.set,rules:{...H.RULES,...x.set.rules}},page:g?x.page:'set'}}}catch{}
 const save=()=>{S.last=env.now();env.save(S)};
 const step=()=>{S.rev++;U=fresh();save();draw();env.changed()};
 function go(f){const was=S.g;let g;try{g=f(S.g)}catch{return draw()}S.past=[...S.past.slice(-40),was];S.g=g;step()}
 const busy=()=>!!S.g&&!['done','over'].includes(S.g.stage),money=()=>S.set.cash?{stake:pence(S.set.pounds),win:S.set.win}:null;
 const again=g=>g.money?`Buy back in, ${gbp(g.money.stake)}`:`Add ${n(g.start)} chips`;
 const badge=(g,i)=>[g.dealer===i&&'D',g.small===i&&g.dealer!==i&&'SB',g.big===i&&'BB'].filter(Boolean).map(x=>`<i aria-label="${{D:'Dealer',SB:'Small blind',BB:'Big blind'}[x]}" role="img">${x}</i>`).join('');
 const HOME='<button class="tb tube ice hm" data-a="home" aria-label="Home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.500 12 4l9 7.500M5.500 9.800V20h4.700v-5.500h3.600V20h4.700V9.800"/></svg></button>',BACK='<button class="tb tube ice" data-a="back">‹ Back</button>';
 const head=(t,b='')=>{const q=env.qr();return `<div class="top">${q?`<button class="qr" data-a="phones" aria-label="Join on a phone: make the code bigger">${q}</button>`:''}<div class="br"><span class="lit">Keep Score</span> <span class="lit ice">Texas Holdem</span><b>${t}</b></div>${b}${HOME}</div>`};
 function table(){
  const g=S.g,m=g.players.length,at=g.stage==='show'?4:g.turn!==null?g.street:5,kitty=g.money?g.money.stake*g.players.reduce((a,p)=>a+p.buys,0):0,nb=g.next?.blinds;
  return `${head(`Hand ${g.hand}${g.money?`, playing for ${gbp(kitty)}`:''}`,`<button class="tb tube gold" data-a="undo" ${S.past.length||U.best.length?'':'disabled'}>Undo</button><button class="tb tube ice" data-a="game">Game</button>`)}
  <ol class="steps">${[...H.STREETS,'Showdown'].map((s,k)=>`<li class="${k<at?'was':k===at?'now':''}">${s}</li>`).join('')}</ol>
  <div id="tb"><div class="felt tube"><div class="mid">${g.pots||g.turn!==null?`<p>Pot</p><b class="lit gold">${n(H.pot(g))}</b><p class="say">${card(g)}</p>`:wins(g).map(w=>`<p class="lit gold win">${w}</p>`).join('')}<p>Blinds ${n(g.sb)} and ${n(g.bb)}${g.rules.ante?`, ante ${n(g.rules.ante)}`:''}${nb&&(nb[0]!==g.sb||nb[1]!==g.bb)?`, then ${n(nb[0])} and ${n(nb[1])}`:''}</p>${g.upAt?'<p id="up"></p>':''}</div></div>
  ${g.players.map((p,i)=>{const a=Math.PI*(.5+2*i/m);return `<div class="seat ${g.turn===i?'turn tube ice':p.won?'tube gold':''} ${!p.dealt||p.folded?'out':''}" style="--l:${(50+41*Math.cos(a)).toFixed(2)}%;--t:${(50+42*Math.sin(a)).toFixed(2)}%"><div class="fa">${env.avatar(p.name)}</div><span class="nm">${N(g,i)}</span><em style="font-style:normal">${badge(g,i)}</em><b class="lit">${n(p.chips)}</b><small>${g.turn===i?g.stage==='straddle'?'straddle?':'to bet':did(g,p)}</small></div>`}).join('')}</div>
  <div class="foot">${foot(g)}</div>`;
 }
 function foot(g){
  if(g.stage==='bet'||g.stage==='straddle'){const l=H.legal(g),w=N(g,g.turn);return `<div class="row"><h2>${!l?`${w}: straddle for ${n(2*g.bb)}?`:l.check?`${w}: nothing to call`:`${w}: ${n(l.call)} to call`}</h2><button class="tb tube ice" data-a="here">${U.here?'Leave it to their phone':l?`Bet for ${w} here`:`Answer for ${w} here`}</button></div>${U.here?betting(g,U):''}`}
  if(g.stage==='show'){
   const names=H.showdown(g,U.best).ask||[],done=H.showdown(g,[...U.best,U.now]),ok=U.now.length&&!done.ask,got=ok&&H.award(g,done.winners).players;
   return `<div class="row"><h2>${U.best.length?`${list(U.best.flat().map(i=>N(g,i)))} can’t win any more. Who has the best hand of the rest?`:'Who has the best hand?'}</h2>${names.map(i=>`<button class="pick ${U.now.includes(i)?'tube gold':''}" data-i="${i}" aria-pressed="${U.now.includes(i)}">${N(g,i)}</button>`).join('')}</div>
   <div class="row"><p class="say" role="status">${got?`<b>${list(got.flatMap((p,i)=>p.won?[`${N(g,i)} gets ${n(p.won)}`]:[]))}</b>`:U.now.length?`${list(U.now.map(i=>N(g,i)))} can only win part of the pot, so there’s one more to pick.`:'If hands tie, tap everyone who tied.'}</p><button class="go tube lit gold" data-a="${ok?'award':'nextbest'}" ${U.now.length?'':'disabled'}>${U.now.length&&!ok?'Next':'Pay out'}</button></div>`;
  }
  const bust=g.players.map((p,i)=>i).filter(i=>!g.players[i].chips),back=bust.map(i=>`<div class="row"><p style="flex:1"><b>${N(g,i)}</b> ${g.players[i].owed?`is back in with ${n(g.players[i].owed)} chips`:g.rules.rebuy?'is out of chips':'is knocked out'}</p>${g.players[i].owed||!g.rules.rebuy?'':`<button class="tb tube ice" data-buy="${i}">${again(g)}</button>`}</div>`).join('');
  if(g.stage==='over')return `${back}<div class="row"><h2>${esc(g.players.find(p=>p.chips)?.name)} has all the chips!</h2><button class="go tube lit gold" data-a="finish">Finish the game</button></div>`;
  return `${back}<div class="row"><h2>${N(g,H.nextDealer(g))} deals next</h2><button class="tb tube ice" data-a="finish" style="min-height:calc(56*var(--u))">Finish the game</button><button class="go tube lit gold" data-a="next">Next hand</button></div>`;
 }
 const blinds=()=>`<div><h2>Blinds</h2><div class="row" style="margin-bottom:10px">${[[5,10],[10,20],[25,50],[50,100],[100,200]].map(([a,b])=>`<button class="pick" data-bl="${a},${b}">${a} and ${b}</button>`).join('')}</div><div class="two"><label>Small blind<input id="sb" data-set="sb" inputmode="numeric" autocomplete="off" maxlength="7" value="${esc(S.set.sb)}"></label><label>Big blind<input id="bb" data-set="bb" inputmode="numeric" autocomplete="off" maxlength="7" value="${esc(S.set.bb)}"></label></div></div>`;
 const known=()=>{const s=S.set,on=s.names.slice(0,s.n).map(x=>x.trim().toLowerCase());return on.includes('')?env.people().filter(x=>!on.includes(x.toLowerCase())).slice(0,14).map(x=>`<button class="pick" data-seat="${esc(x)}">${esc(x)}</button>`).join(''):''};
 function setup(){
  const s=S.set,has=known();return `${head('New game',S.g?BACK:'')}<div class="form"><div><h2>How many players?</h2><div class="row">${[2,3,4,5,6,7,8,9,10].map(k=>`<button class="pick n ${s.n===k?'tube gold':''}" data-n="${k}" aria-pressed="${s.n===k}">${k}</button>`).join('')}</div></div>
  <div><h2>Names, in the order you’re sitting</h2><div class="fields">${s.names.slice(0,s.n).map((x,i)=>`<input id="nm${i}" data-set="names" data-i="${i}" maxlength="16" autocomplete="off" placeholder="Player ${i+1}" aria-label="Player ${i+1}" value="${esc(x)}">`).join('')}</div><div class="row known" id="known" ${has?'':'hidden'}>${has}</div></div>
  <div><h2>Starting chips each</h2><div class="row">${[500,1000,2000,5000].map(v=>`<button class="pick ${+s.chips===v?'tube gold':''}" data-chips="${v}" aria-pressed="${+s.chips===v}">${n(v)}</button>`).join('')}<input class="short" id="chips" data-set="chips" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="Starting chips" value="${esc(s.chips)}"></div></div>
  ${blinds()}${houseRow()}<div><h2>Playing for real money?</h2><div class="row"><button class="pick ${s.cash===false?'tube gold':''}" data-cash="0" aria-pressed="${s.cash===false}">Just for fun</button>${[5,10,20].map(v=>`<button class="pick ${s.cash&&+s.pounds===v?'tube gold':''}" data-cash="${v}" aria-pressed="${!!s.cash&&+s.pounds===v}">£${v} each</button>`).join('')}<label>or £ <input class="short" id="pounds" data-set="pounds" inputmode="decimal" autocomplete="off" maxlength="7" aria-label="Buy-in in pounds" value="${esc(s.pounds)}"></label></div></div>
  <div id="how" ${s.cash?'':'hidden'}><h2>How is it won?</h2><div class="row">${[['chips','Cash in your chips'],['all','Last one standing takes it all']].map(([k,x])=>`<button class="pick ${s.win===k?'tube gold':''}" data-win="${k}" aria-pressed="${s.win===k}">${x}</button>`).join('')}</div></div><p class="why" id="bad" role="status"></p><button class="go tube lit gold" data-a="start" id="start">Deal the first hand</button></div>`;
 }
 const LIM={none:'No limit',pot:'Pot limit',fixed:'Fixed limit'};
 const words=x=>[LIM[x.limit],x.rebuy?'buy back in':'knockout',x.timer?`blinds double every ${x.timer} minutes`:'blinds only change when you say',x.ante?`ante ${n(x.ante)}`:'no antes',x.straddle?'straddles allowed':'no straddles',`smallest chip ${n(x.chip)}`].join(', ');
 const houseRow=()=>`<div><h2>House rules</h2><div class="row"><p style="flex:1 1 220px">${words(S.set.rules)}</p><button class="tb tube ice" data-a="rules">Change house rules</button></div></div>`;
 const anteSays=()=>{const a=S.set.rules.ante;return a?`Everyone puts in ${n(a)} each hand, as well as the blinds.`:a===0?'Only the blinds go in.':''};
 function house(){
  const x=S.set.rules,set=S.from==='set',bb=num(S.set.bb)||20,one=(k,o)=>`<div class="row">${o.map(([v,t])=>`<button class="pick ${x[k]===v?'tube gold':''}" data-rule="${k}" data-to="${v}" aria-pressed="${x[k]===v}">${t}</button>`).join('')}</div>`,sec=(t,p,b)=>`<div class="hr"><div><h2>${t}</h2><p>${p}</p></div>${b}</div>`;
  return `${head('House rules',BACK)}<div class="form">
  ${sec('How much can you bet?',{none:'Anything up to all your chips.',pot:'Up to the size of the pot.',fixed:'The big blind each time, double on the turn and river, and four bets at most in a round.'}[x.limit],one('limit',Object.entries(LIM)))}
  ${sec('Out of chips?',x.rebuy?'You can buy back in for the next hand.':'You’re knocked out for good.',one('rebuy',[[true,'Buy back in'],[false,'Knockout']]))}
  ${sec('Blinds go up',x.timer?`Blinds and antes double at the first hand after ${x.timer} minutes.`:'Only when the host changes them.',one('timer',[[0,'When you say'],...[10,15,20,30].map(v=>[v,`${v} min`])]))}
  ${sec('Antes',`<span id="antep">${anteSays()}</span>`,`<div class="row">${one('ante',[[0,'None'],...[...new Set([bb/4,bb/2,bb].filter(v=>v>=1&&v%1===0&&v%x.chip===0))].map(v=>[v,n(v)])])}<input class="short" id="ante" data-set="ante" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="Ante" value="${esc(x.ante||0)}"></div>`)}
  ${sec('Straddle',x.straddle?'The player after the big blind can put in double before the deal, and then speaks last.':'Nobody bets before the deal, apart from the blinds.',one('straddle',[[false,'No'],[true,'Allowed']]))}
  ${sec('Smallest chip',set?x.chip>1?`Every bet is a multiple of ${x.chip}.`:'Any whole number.':`${n(x.chip)}. This is set when the game starts.`,set?one('chip',[[1,'1'],[5,'5'],[25,'25'],[100,'100']]):'')}
  <p class="why" id="bad" role="status"></p><button class="go tube lit gold" data-a="${set?'back':'blinds'}" id="start">${set?'Done':'Use from the next hand'}</button></div>`;
 }
 function game(){
  const g=S.g;return `${head(`Hand ${g.hand}`,BACK)}<div class="form">${blinds()}${houseRow()}<p class="why" id="bad" role="status"></p><button class="go tube lit gold" data-a="blinds" id="start">Use from the next hand</button>
  ${!g.rules.rebuy?'':`<div><h2>Buy more chips, ready for the next hand</h2>${g.players.map((p,i)=>`<div class="pl"><span>${N(g,i)}</span>${n(p.chips)}${p.owed?` + ${n(p.owed)}`:''}<button class="tb tube ice" data-buy="${i}">${g.money?`${n(g.start)} for ${gbp(g.money.stake)}`:`Add ${n(g.start)}`}</button></div>`).join('')}</div>`}
  <button class="go tube lit" data-a="finish" ${busy()?'disabled':''}>${busy()?'Finish this hand before closing':'Finish the game'}</button></div>`;
 }
 /* game close: who's up, who's down, who pays who */
 function closed(){
  const g=S.g,c=H.closing(g),m=g.money;return `${head('Game over',BACK)}<div class="form">
  ${m?`<div><h2 style="font-size:calc(24*var(--u))">Who owes who</h2>${c.pays.length?c.pays.map(p=>`<div class="owe tube"><span>${N(g,p.from)} <small>pays</small> ${N(g,p.to)}</span><b class="lit gold">${gbp(p.amount)}</b></div>`).join(''):'<p>Nobody owes anything. All square!</p>'}</div>`:''}
  <div>${c.early?'<p style="margin-bottom:8px">Nobody has all the chips yet, so the money is shared out by chips.</p>':''}<div class="end hd"><span></span>${m?'<b>Paid in</b><b>Gets back</b><b>Up or down</b>':'<b>Chips</b>'}</div>${c.rows.map(r=>`<div class="end"><span>${N(g,r.i)}</span>${m?`<b>${gbp(r.paid)}</b><b>${gbp(r.back)}</b><b class="${r.net>0?'up':r.net<0?'down':''}">${r.net>0?'+':r.net<0?'−':''}${gbp(Math.abs(r.net))}</b>`:`<b>${n(r.chips)}</b>`}</div>`).join('')}</div>
  <button class="go tube lit gold" data-a="fresh">New game</button></div>`;
 }
 const $=s=>R.querySelector(s);
 const asked=()=>({names:S.set.names.slice(0,S.set.n),chips:num(S.set.chips),sb:num(S.set.sb),bb:num(S.set.bb),money:money(),rules:S.set.rules});
 function check(){
  const s=S.set,how=$('#how'),b=$('#bad');if(how)how.hidden=!s.cash;if(!b)return;
  const e=S.page==='set'?H.problem(asked())||(s.cash===null?'Say whether you’re playing for real money.':''):H.blindProblem(num(s.sb),num(s.bb))||H.ruleProblem(s.rules,num(s.sb),num(s.bb));
  b.textContent=e;$('#start').disabled=!!e&&!(S.page==='rules'&&S.from==='set');
 }
 /* the buttons beside something typed follow it, without redrawing the box being typed in */
 function light(){
  const s=S.set,on=(b,y)=>{b.setAttribute('aria-pressed',y);b.classList.toggle('tube',y);b.classList.toggle('gold',y)};
  for(const b of R.querySelectorAll('[data-chips]'))on(b,num(s.chips)===+b.dataset.chips);
  for(const b of R.querySelectorAll('[data-cash]'))on(b,b.dataset.cash==='0'?s.cash===false:!!s.cash&&+s.pounds===+b.dataset.cash);
  for(const b of R.querySelectorAll('[data-rule=ante]'))on(b,s.rules.ante===+b.dataset.to);
  const p=$('#antep'),k=$('#known');if(p)p.textContent=anteSays();if(k){k.innerHTML=known();k.hidden=!k.innerHTML}
 }
 const tick=()=>{const e=$('#up'),t=S.g?.upAt;if(!e||!t)return;const s=Math.ceil((t-env.now())/1000);e.textContent=s>0?`Blinds double in ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:'Blinds double next hand'};
 let shown='';
 function draw(){
  if(el.hidden)return;
  if(!S.g&&!['set','rules'].includes(S.page)||S.page==='close'&&busy())S.page=S.g?'table':'set';
  const f=R.activeElement?.id;box.innerHTML=({set:setup,rules:house,game,close:closed}[S.page]||table)();
  if(S.g)follow(R,S.g,U);check();tick();if(f)R.getElementById(f)?.focus({preventScroll:true});
  if(shown!==S.page){if(shown&&!el.hidden)scrollTo(0,0);shown=S.page}
 }
 const turn=p=>{S.page=p;save();draw();env.changed()};
 /* what the pop-up shows before the first hand, and the deal once it's agreed */
 function houseRules(){
  const s=S.set,x=s.rules,m=money();return[['Betting',LIM[x.limit]+(x.straddle?', straddles allowed':', no straddles')],['Blinds',`${n(num(s.sb))} and ${n(num(s.bb))}, ${x.timer?`doubling every ${x.timer} minutes`:'changed when the host says'}`],['Antes',x.ante?`${n(x.ante)} from everyone, each hand`:'None'],['Chips',`${n(num(s.chips))} each, smallest chip ${n(x.chip)}`],['Out of chips',x.rebuy?'Buy back in':'Knocked out'],['Money',m?`${gbp(m.stake)} each, ${m.win==='all'?'last one standing takes it all':'cash in your chips'}`:'Just for fun']];
 }
 function deal(){let g;try{g=H.create({...asked(),now:env.now()})}catch{return check()}S.g=g;S.past=[];S.page='table';step()}
 const A={
  home:()=>env.home(),phones:()=>env.phones(),
  undo(){if(U.best.length){U.now=U.best.pop();return draw()}if(S.past.length){S.g=S.past.pop();S.page='table';step()}},
  back(){turn(S.page==='rules'?S.from:'table')},
  game(){const g=S.g,b=g.next?.blinds||[g.sb,g.bb];S.set.sb=''+b[0];S.set.bb=''+b[1];S.set.rules={...(g.next?.rules||g.rules)};turn('game')},
  rules(){S.from=S.page;turn('rules')},finish(){if(!busy())turn('close')},here(){U.here=!U.here;draw()},
  fresh(){const g=S.g;S.set={...S.set,n:g.players.length,names:Array.from({length:10},(_,i)=>g.players[i]?.name||''),rules:{...g.rules},sb:''+g.sb,bb:''+g.bb,cash:null,pounds:''};turn('set')},
  next(){go(g=>H.nextHand(g,env.now()))},award(){go(g=>H.award(g,H.showdown(g,[...U.best,U.now]).winners))},nextbest(){U.best.push(U.now);U.now=[];draw()},
  start(){if(H.problem(asked())||S.set.cash===null)return check();env.ask(houseRules(),deal,A.rules)},
  blinds(){S.page='table';go(g=>H.change(g,num(S.set.sb),num(S.set.bb),S.set.rules))}
 };
 R.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,s=S.set;
  if(d.do||d.str||d.buy||d.i||['next','award','nextbest','start','undo'].includes(d.a)){const t=Date.now();if(t-lastTap<300)return;lastTap=t} // the second half of a double tap mustn't land on the next player
  env.play();if(d.a)return A[d.a]();
  if(S.page==='table'&&S.g&&betTap(d,S.g,U,draw,a=>go(g=>apply(g,g.turn,a))))return;
  if(d.i){const i=+d.i;U.now=U.now.includes(i)?U.now.filter(x=>x!==i):[...U.now,i];return draw()}
  if(d.buy)return go(g=>H.buyIn(g,+d.buy));
  if(d.rule)s.rules={...s.rules,[d.rule]:d.rule==='limit'?d.to:JSON.parse(d.to)};
  else if(d.n)s.n=+d.n;else if(d.seat){const i=s.names.slice(0,s.n).findIndex(x=>!x.trim());if(i>=0)s.names[i]=d.seat}
  else if(d.chips)s.chips=d.chips;else if(d.bl)[s.sb,s.bb]=d.bl.split(',');else if(d.cash){s.cash=d.cash!=='0';s.pounds=s.cash?d.cash:''}else if(d.win)s.win=d.win;else return;
  save();draw();
 });
 R.addEventListener('input',e=>{
  if(S.g&&S.page==='table'&&betInput(e,R,S.g,U))return;const d=e.target.dataset,s=S.set,v=e.target.value;if(!d.set)return;
  if(d.set==='names')s.names[d.i]=v;else if(d.set==='ante')s.rules={...s.rules,ante:num(v||'0')};else s[d.set]=v;
  if(d.set==='pounds')s.cash=v.trim()?true:null;save();light();check();
 });
 setInterval(()=>{if(!el.hidden)tick()},1000);draw();
 return{draw,
  /* what the phones are sent. close: the game has been closed, so they show who owes who */
  view:()=>S.g?{rev:S.rev,close:S.page==='close',g:S.g}:null,
  names:()=>S.g?S.g.players.map(p=>p.name):[],
  live:()=>!!S.g&&S.page!=='close'&&S.g.stage!=='over'&&env.now()-S.last<3*3600e3,
  /* a bet from a phone. It only counts for the player whose turn it is, on the very hand that phone was looking at, and only if the rules allow it */
  bet(seat,m){
   const g=S.g;if(!g||m.rev!==S.rev||g.turn!==seat||g.players[seat]?.name!==m.name||!m.a||typeof m.a!=='object')return false;
   let to;try{to=apply(g,seat,m.a)}catch{return false}
   S.past=[...S.past.slice(-40),g];S.g=to;S.rev++;U=fresh();save();if(S.page==='table')draw();env.changed();return true;
  }};
}

/* ---------- a player's phone: only for bets ----------
   env: send(message) returns false if the link is down, pick(name or null), who() the name picked, linked(), play(), settings() */
function phone(el,env){
 const R=root(el,'phone'),box=R.querySelector('.in');let V=null,U=fresh(),sent=null,timer=0,key='',cut=false; // cut: the page says the link is down
 const seat=()=>{const w=env.who();return V&&w!==null?V.g.players.findIndex(p=>p.name===w):-1};
 const owed=(g,i)=>{const c=H.closing(g),a=c.pays.filter(p=>p.from===i||p.to===i);return a.length?a.map(p=>p.from===i?`You owe ${N(g,p.to)} ${gbp(p.amount)}`:`${N(g,p.from)} owes you ${gbp(p.amount)}`).join('<br>'):g.money?'You’re all square':`You finish with ${n(g.players[i].chips+g.players[i].owed)}`};
 function view(){
  const g=V.g,i=seat(),off=env.linked()?'':'<p class="off" role="status">Reconnecting to the host’s screen…</p>';
  if(i<0)return `${off}<div class="top"><div class="br"><span class="lit ice">Texas Holdem</span></div></div><h1 class="lit" style="font-size:calc(34*var(--u));margin-top:calc(18*var(--u))">Who are you?</h1><div class="names">${g.players.map((p,j)=>`<button class="k tube lit ${j%2?'ice':''}" data-me="${j}">${N(g,j)}</button>`).join('')}</div>`;
  const p=g.players[i],mine=g.turn===i&&!V.close,l=mine&&H.legal(g,i),wait=sent===V.rev;
  const say=V.close?`<div class="big on tube gold"><p>Game over</p><b class="lit owes">${owed(g,i)}</b></div>`
   :mine?`<div class="big on tube ice"><b class="lit">${wait?'Sending':l?'Your turn':'Straddle?'}</b><p>${!l?'Before any cards are dealt':l.check?'Nothing to call':`${n(l.call)} to call`}</p></div>${wait?'':betting(g,U)}`
   :`<div class="big tube"><b class="lit">${g.turn!==null?`${N(g,g.turn)} ${g.stage==='bet'?'is betting':'may straddle'}`:g.stage==='show'?'Showdown':wins(g).join('<br>')}</b><p>${!p.dealt||['done','over'].includes(g.stage)&&!p.chips?(p.owed?'You’re in from the next hand':g.rules.rebuy?'You’re out of chips. Ask the host to buy back in':'You’re knocked out'):p.won?'Nice hand!':p.folded?'You folded':g.stage==='show'?card(g):p.did?`You: ${p.did}`:'Waiting for your turn'}</p></div>`;
  return `${off}<div class="top"><div class="br"><span class="lit ice">Texas Holdem</span><b>${N(g,i)}, hand ${g.hand}</b></div><button class="tb tube ice" data-a="settings">Settings</button></div><div class="me"><div>Your chips<b class="lit">${n(p.chips+(V.close?p.owed:0))}</b></div><div>${g.pots||g.turn!==null?`Pot<b class="lit gold">${n(H.pot(g))}</b>`:''}</div></div>${say}
  ${mine?'':`<ul class="all">${g.players.map((q,j)=>`<li><span>${N(g,j)}</span><small>${V.close?'':g.turn===j?'betting now':did(g,q)}</small><b>${n(q.chips+(V.close?q.owed:0))}</b></li>`).join('')}</ul><button class="ln" data-a="leave">I’m not ${N(g,i)}</button>`}`;
 }
 function draw(){if(!V)return;cut=!env.linked();const f=R.activeElement?.id;box.innerHTML=view();follow(R,V.g,U);if(f)R.getElementById(f)?.focus({preventScroll:true})}
 const place=a=>{if(!env.send({t:'bet',rev:V.rev,seat:seat(),name:env.who(),a}))return draw();const r=sent=V.rev;clearTimeout(timer);timer=setTimeout(()=>{if(sent===r){sent=null;draw()}},env.patience?.()||5000);draw()};
 let lastTap=0;
 R.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!V)return;const d=b.dataset;if(d.do||d.str){const t=Date.now();if(t-lastTap<300)return;lastTap=t}
  env.play();if(d.me)env.pick(V.g.players[+d.me].name);else if(d.a==='leave')env.pick(null);else if(d.a==='settings')return env.settings();else if(V.g.turn===seat()&&betTap(d,V.g,U,draw,place))return;else return;draw();
 });
 R.addEventListener('input',e=>{if(V&&V.g.turn===seat())betInput(e,R,V.g,U)});
 return{draw,seat,
  /* the same table sent twice isn't redrawn, so an amount being typed stays put */
  show(x){
   const g=x&&Number.isInteger(x.rev)?H.clean(x.g):null;if(!g){V=null;return false}
   if(x.close&&!['done','over'].includes(g.stage))x={...x,close:false};
   const k=JSON.stringify([x.rev,!!x.close,g]);if(k===key&&V){if(cut)draw();return true}
   const was=V?.g.turn===seat()&&V?.rev===x.rev;key=k;V={rev:x.rev,close:!!x.close,g};if(!was){U=fresh();sent=null}draw();
   if(g.turn!==null&&g.turn===seat()&&!was){navigator.vibrate?.(60);scrollTo(0,0)}return true;
  }};
}
return{host,phone,copy};
})();
