/* Texas Holdem betting, with no screen in it. The table (iPad) and the players' phones both use this file:
   the phone to offer only what is allowed, the table to check every bet again before it counts.
   Amounts are whole chips. A game is plain JSON, so it can be saved, sent and undone by copying. */
const Holdem=(()=>{
const STREETS=['Pre-flop','Flop','Turn','River'],whole=v=>Number.isSafeInteger(v)&&v>0;
/* house rules. limit: 'none', 'pot' or 'fixed'. rebuy: may players buy back in? timer: minutes until the blinds double, 0 for never.
   ante: chips from everyone each hand. straddle: may the player after the big blind put in double before the deal? chip: the smallest chip, which every amount is a multiple of */
const RULES={limit:'none',rebuy:true,timer:0,ante:0,straddle:false,chip:1};
function ruleProblem(r,sb,bb,chips=0){
 if(!['none','pot','fixed'].includes(r.limit)||typeof r.rebuy!=='boolean'||typeof r.straddle!=='boolean'||!Number.isInteger(r.timer)||r.timer<0||r.timer>600)return 'Check the house rules.';
 if(!whole(r.chip)||r.chip>1e5)return 'The smallest chip must be a whole number above 0.';
 if(r.ante!==0&&!whole(r.ante))return 'The ante must be a whole number, or none.';
 if(r.ante>bb)return 'The ante can’t be more than the big blind.';
 return [sb,bb,r.ante,chips].some(v=>v%r.chip)?`The smallest chip is ${r.chip}, so blinds, antes and starting chips must be multiples of ${r.chip}.`:'';
}
/* what is wrong with a set-up, or '' */
function problem({names,chips,sb,bb,money,rules}){
 if(!Array.isArray(names)||names.length<2||names.length>10)return 'Holdem needs 2 to 10 players.';
 const k=names.map(n=>String(n).trim().toLowerCase());
 if(k.some(n=>!n))return 'Every player needs a name.';
 if(new Set(k).size<k.length)return 'Two players have the same name.';
 return blindProblem(sb,bb)||(!whole(chips)||chips>1e7?'Starting chips must be a whole number.':ruleProblem({...RULES,...rules},sb,bb,chips)?ruleProblem({...RULES,...rules},sb,bb,chips):chips<bb*2?`Start with at least ${bb*2} chips, two big blinds.`:'')||(money&&(!whole(money.stake)||money.stake>1e6||!['chips','all'].includes(money.win))?'The buy-in must be an amount of money above 0.':'');
}
const blindProblem=(sb,bb)=>!whole(sb)||!whole(bb)||bb>1e6?'Blinds must be whole numbers above 0.':sb>bb?'The small blind can’t be more than the big blind.':'';
function create(o){
 const e=problem(o);if(e)throw Error(e);
 return deal({hand:0,turn:null,runout:0,dealer:o.names.length-1,start:o.chips,money:o.money?{stake:o.money.stake,win:o.money.win}:null, // stake: pence for each buy-in. win: 'chips', each chip is worth its share, or 'all', the last one standing takes the lot
  sb:o.sb,bb:o.bb,rules:{...RULES,...o.rules},next:null,upAt:o.rules?.timer?(o.now||0)+o.rules.timer*6e4:null,players:o.names.map(n=>({name:String(n).trim(),chips:o.chips,owed:0,buys:1}))});
}
const seats=(g,from,ok)=>g.players.map((_,k)=>(from+k)%g.players.length).filter(i=>ok(g.players[i],i));
const live=p=>p.dealt&&!p.folded,able=p=>live(p)&&p.chips>0;
function pay(g,i,v){const p=g.players[i];v=Math.min(v,p.chips);p.chips-=v;p.bet+=v;p.put+=v;return v}
/* who is in, starting with the next dealer. Two left: nobody is big blind twice running, so the last one deals */
const order=(g,ok)=>{const on=seats(g,g.dealer+1,ok);return on.length===2&&on[1]===g.big?on.reverse():on};
/* the next hand: the button moves on, new blinds and added chips come in, blinds go in by themselves */
function deal(g,now=0){
 const up=g.rules.timer&&g.upAt!==null&&now>=g.upAt;
 if(g.next){const was=g.rules.timer;[g.sb,g.bb]=g.next.blinds;g.rules=g.next.rules;g.next=null;if(up||g.rules.timer!==was)g.upAt=g.rules.timer?now+g.rules.timer*6e4:null}
 else if(up){if(g.bb<=5e5){g.sb*=2;g.bb*=2;g.rules={...g.rules,ante:g.rules.ante*2}}g.upAt=now+g.rules.timer*6e4}
 for(const p of g.players){p.chips+=p.owed;Object.assign(p,{owed:0,bet:0,put:0,acted:null,did:'',won:0,folded:false});p.dealt=p.chips>0}
 const on=order(g,p=>p.dealt);
 if(on.length<2){g.stage='over';g.turn=null;return g}
 g.hand++;g.dealer=on[0];
 const [s,b]=on.length===2?[on[0],on[1]]:[on[1],on[2]]; // two players: the dealer is the small blind
 Object.assign(g,{small:s,big:b,street:0,stage:'bet',bet:g.bb,step:g.bb,raises:1,pots:null});
 if(g.rules.ante)for(const i of on){const p=g.players[i],v=Math.min(g.rules.ante,p.chips);p.chips-=v;p.put+=v;if(!p.chips)p.did='all in'} // antes go in first and don't count towards a bet
 for(const [i,v,t] of [[s,g.sb,'small blind'],[b,g.bb,'big blind']]){pay(g,i,v);g.players[i].did=g.players[i].chips?t:'all in'}
 const u=on[(on.indexOf(b)+1)%on.length];
 if(g.rules.straddle&&on.length>2&&g.players[u].chips>2*g.bb){g.stage='straddle';g.turn=u;return g}
 return move(g,b);
}
/* the player after the big blind puts in double before seeing any cards, and then speaks last, or says no */
function straddle(g,i,yes){
 if(g.stage!=='straddle'||i!==g.turn)throw Error('It isn’t your turn.');
 g=JSON.parse(JSON.stringify(g));g.stage='bet';if(!yes)return move(g,g.big);
 pay(g,i,2*g.bb);g.players[i].did='straddled '+2*g.bb;g.bet=g.step=2*g.bb;g.raises=2;return move(g,i);
}
/* does this player still have to speak? */
function owes(g,i){
 const p=g.players[i];if(!able(p))return false;
 const others=g.players.filter((q,j)=>j!==i&&live(q));
 if(!others.some(able)&&p.bet>=Math.max(...others.map(q=>q.bet)))return false; // everyone else is all in and covered
 return p.acted===null||p.bet<g.bet;
}
function move(g,from){
 if(g.players.filter(live).length<2)return close(g);
 const n=seats(g,from+1,(_,i)=>owes(g,i));
 if(n.length){g.turn=n[0];return g}
 return close(g);
}
/* the end of a betting round */
function close(g){
 const by=[...g.players].sort((a,b)=>b.bet-a.bet),over=by[0].bet-by[1].bet; // chips nobody matched go back
 if(over>0){by[0].bet-=over;by[0].put-=over;by[0].chips+=over}
 g.turn=null;const in_=g.players.filter(live);
 for(const p of g.players)p.bet=0;
 g.bet=0;g.step=g.bb;g.raises=0;
 if(in_.length===1){g.runout=0;return settle(g,[[g.players.indexOf(in_[0])]],[{amount:pot(g),who:[g.players.indexOf(in_[0])]}])}
 if(g.street===3||in_.filter(able).length<2){g.runout=3-g.street;g.street=3;g.stage='show';g.pots=pots(g);return g}
 g.street++;for(const p of g.players){p.acted=null;if(able(p))p.did=''}
 return move(g,g.dealer);
}
const pot=g=>g.players.reduce((a,p)=>a+p.put,0);
/* main pot first, then a side pot for each all-in that others went beyond */
function pots(g){
 const out=[];let was=0;
 for(const l of [...new Set(g.players.filter(live).map(p=>p.put))].sort((a,b)=>a-b)){
  if(!l)continue;
  out.push({amount:g.players.reduce((a,p)=>a+Math.min(p.put,l)-Math.min(p.put,was),0),who:g.players.map((_,i)=>i).filter(i=>live(g.players[i])&&g.players[i].put>=l)});was=l;
 }
 const left=pot(g)-out.reduce((a,p)=>a+p.amount,0);if(left)out[out.length-1].amount+=left;
 return out;
}
/* what the player whose turn it is may do. raise: null, or {min,max} as the total they would have in this round */
function legal(g,i=g.turn){
 if(g.stage!=='bet'||i===null||i!==g.turn)return null;
 const p=g.players[i],due=g.bet-p.bet,stack=p.bet+p.chips,call=Math.min(due,p.chips),kind=g.rules.limit;
 const open=p.acted===null||g.bet-p.acted>=g.step, // a short all-in doesn't let those who have already bet raise again
  rival=g.players.some((q,j)=>j!==i&&able(q)),size=kind==='fixed'?g.bb*(g.street<2?1:2):g.step,min=Math.min(g.bet+size,stack),
  max=kind==='fixed'?min:kind==='pot'?Math.max(min,Math.min(stack,g.bet+pot(g)+due)):stack,
  capped=kind==='fixed'&&g.raises>=4&&g.players.filter(live).length>2; // fixed limit: a bet and three raises, unless only two are left
 return{call,check:due===0,allInCall:due>0&&call===p.chips,first:g.bet===0,stack,capped,raise:open&&rival&&!capped&&stack>g.bet?{min,max}:null};
}
/* why a bet is refused, or '' */
function refuse(g,i,a){
 const l=legal(g,i);if(!l)return 'It isn’t your turn.';
 if(a?.do==='fold')return '';
 if(a?.do==='check')return l.check?'':`There’s ${l.call} to call.`;
 if(a?.do==='call')return l.check?'There’s nothing to call.':'';
 if(a?.do!=='raise')return 'That isn’t a bet.';
 const word=l.first?'bet':'raise to';
 if(!l.raise)return l.capped?'No more raises this round: four is the limit.':g.players.some((q,j)=>j!==i&&able(q))?'You can only call or fold here.':'Nobody else has chips left to bet.';
 if(!whole(a.to))return 'Whole chips only.';
 if(a.to>l.stack)return `You only have ${l.stack} to bet.`;
 if(g.rules.limit==='fixed'&&a.to!==l.raise.min)return `You can only ${word} ${l.raise.min}.`;
 if(a.to>l.raise.max)return `The most you can ${word} is ${l.raise.max}, the size of the pot.`;
 if(a.to<l.raise.min)return `The least you can ${word} is ${l.raise.min}.`;
 if(a.to%g.rules.chip)return `Bets go up in ${g.rules.chip}s.`;
 return '';
}
function act(g,i,a){
 const e=refuse(g,i,a);if(e)throw Error(e);
 g=JSON.parse(JSON.stringify(g));const p=g.players[i],was=g.bet;
 if(a.do==='fold'){p.folded=true;p.did='folded'}
 else if(a.do==='check')p.did='checked';
 else if(a.do==='call'){pay(g,i,g.bet-p.bet);p.did='called '+p.bet}
 else{pay(g,i,a.to-p.bet);const full=g.rules.limit==='fixed'?g.bb*(g.street<2?1:2):g.step;if(a.to-was>=full)g.raises++;g.step=g.rules.limit==='fixed'?full:Math.max(g.step,a.to-was);g.bet=a.to;p.did=(was?'raised to ':'bet ')+a.to}
 if(!p.chips&&!p.folded)p.did='all in';
 p.acted=g.bet;
 return move(g,i);
}
/* share out the pots. winners: for each pot, the seats that won it; more than one splits it */
function settle(g,winners,ps=g.pots){
 ps.forEach((o,k)=>{
  const w=o.who.length===1?o.who:winners[k];
  if(!Array.isArray(w)||!w.length||new Set(w).size<w.length||w.some(i=>!o.who.includes(i)))throw Error('Pick who won each pot.');
  const c=g.rules.chip;let odd=o.amount/c%w.length;const each=(o.amount-odd*c)/w.length;
  for(const i of seats(g,g.dealer+1,(_,i)=>w.includes(i))){const v=each+(odd-->0?c:0);g.players[i].chips+=v;g.players[i].won+=v} // odd chips go to the left of the dealer
 });
 for(const p of g.players)p.put=0;
 g.pots=null;g.stage=g.players.filter(p=>p.chips+p.owed>0).length<2?'over':'done';return g;
}
/* the host only says who has the best hand, then the next best if chips are still unclaimed. best: groups of seats, best first; a group of more than one tied.
   gives the winners of each pot so far (null: not known yet) and ask: who could still win the rest, or null when it is all settled */
function showdown(g,best){
 const winners=g.pots.map(p=>p.who.length===1?p.who:best.map(b=>b.filter(i=>p.who.includes(i))).find(b=>b.length)||null),left=g.pots.filter((_,k)=>!winners[k]);
 return{winners,ask:left.length?[...new Set(left.flatMap(p=>p.who))].sort((a,b)=>a-b):null};
}
/* closing the game: what each player gets back, and the fewest easy payments that square it. Money in pence; the sums always come to nothing left over */
function closing(g){
 if(g.stage!=='done'&&g.stage!=='over')throw Error('Finish this hand first.');
 const have=g.players.map(p=>p.chips+p.owed),buys=g.players.reduce((a,p)=>a+p.buys,0),stake=g.money?.stake||0,kitty=stake*buys,one=have.filter(Boolean).length===1,
  exact=have.map(c=>c*stake/g.start),back=exact.map(Math.floor);let left=kitty-back.reduce((a,b)=>a+b,0); // odd pennies go to the largest fractions
  for(const i of exact.map((_,i)=>i).sort((a,b)=>exact[b]-back[b]-exact[a]+back[a]||a-b))if(left>0){back[i]++;left--}
 const rows=g.players.map((p,i)=>({i,chips:have[i],buys:p.buys,paid:p.buys*stake,back:back[i],net:back[i]-p.buys*stake})),owe=rows.map(x=>x.net),pays=[];
 for(;;){const a=owe.indexOf(Math.min(...owe)),b=owe.indexOf(Math.max(...owe));if(owe[b]<=0)break;const v=Math.min(-owe[a],owe[b]);owe[a]+=v;owe[b]-=v;pays.push({from:a,to:b,amount:v})}
 return{kitty,rows:rows.sort((a,b)=>b.net-a.net||b.chips-a.chips),pays,early:g.money?.win==='all'&&!one};
}
/* a game that came from somewhere else, such as a phone's link or an old save: a tidy copy, or null if anything about it isn't right */
function clean(g){
 const int=(v,m=1e12)=>Number.isInteger(v)&&v>=0&&v<=m,text=v=>typeof v==='string';
 if(!g||!Array.isArray(g.players)||g.players.length<2||g.players.length>10)return null;const n=g.players.length,seat=v=>int(v,n-1);
 if(!g.players.every(p=>p&&text(p.name)&&text(p.did)&&['chips','owed','buys','bet','put','won'].every(k=>int(p[k]))&&(p.acted===null||int(p.acted))&&typeof p.dealt==='boolean'&&typeof p.folded==='boolean'))return null;
 if(!['bet','straddle','show','done','over'].includes(g.stage)||!['hand','start','sb','bb','bet','step','raises'].every(k=>int(g[k]))||!whole(g.start)||!whole(g.sb)||!whole(g.bb)||!int(g.street,3)||![g.dealer,g.small,g.big].every(seat)||(['bet','straddle'].includes(g.stage)?!seat(g.turn):g.turn!==null))return null;
 const rule=r=>!!r&&typeof r==='object'&&!ruleProblem({...r,chip:1},g.sb,Infinity)&&whole(r.chip),rules=r=>Object.fromEntries(Object.keys(RULES).map(k=>[k,r[k]]));
 if(!rule(g.rules)||g.next&&!(Array.isArray(g.next.blinds)&&g.next.blinds.length===2&&g.next.blinds.every(whole)&&rule(g.next.rules))||g.money&&!(whole(g.money.stake)&&['chips','all'].includes(g.money.win))||!(g.upAt===null||Number.isFinite(g.upAt)))return null;
 if(g.stage==='show'?!(Array.isArray(g.pots)&&g.pots.length&&g.pots.every(p=>p&&int(p.amount)&&Array.isArray(p.who)&&p.who.length&&p.who.every(seat))):g.pots!==null)return null;
 const pick=(o,ks)=>Object.fromEntries(ks.map(k=>[k,o[k]]));
 return{...pick(g,['hand','dealer','start','sb','bb','upAt','small','big','street','stage','bet','step','raises','turn']),runout:int(g.runout,3)?g.runout:0,rules:rules(g.rules),money:g.money?pick(g.money,['stake','win']):null,next:g.next?{blinds:[...g.next.blinds],rules:rules(g.next.rules)}:null,
  pots:g.pots?g.pots.map(p=>({amount:p.amount,who:[...p.who]})):null,players:g.players.map(p=>({...pick(p,['chips','owed','buys','bet','put','acted','won','dealt','folded']),name:p.name.slice(0,16),did:p.did.slice(0,24)}))};
}
const copy=g=>JSON.parse(JSON.stringify(g));
return{STREETS,nextDealer:g=>order(g,p=>p.chips+p.owed>0)[0],problem,blindProblem,create,legal,refuse,act,pot,pots,live,able,
 award:(g,w)=>{if(g.stage!=='show')throw Error('There’s no pot to give out.');return settle(copy(g),w)},
 nextHand:(g,now)=>{if(g.stage!=='done')throw Error('Finish this hand first.');return deal(copy(g),now)},
 straddle,RULES,ruleProblem,
 /* new blinds and house rules, from the next hand. The smallest chip stays as it was, because the stacks are made of it */
 change:(g,sb,bb,rules=g.rules)=>{rules={...rules,chip:g.rules.chip};const e=blindProblem(sb,bb)||ruleProblem(rules,sb,bb);if(e)throw Error(e);g=copy(g);g.next=sb===g.sb&&bb===g.bb&&Object.keys(RULES).every(k=>rules[k]===g.rules[k])?null:{blinds:[sb,bb],rules};return g},
 closing,showdown,clean,
 buyIn:(g,i)=>{if(!g.players[i])throw Error('Nobody sits there.');if(!g.rules.rebuy)throw Error('This game is a knockout, so nobody buys back in.');g=copy(g);g.players[i].owed+=g.start;g.players[i].buys++;if(g.stage==='over')g.stage='done';return g}};
})();
if(typeof module!=='undefined')module.exports=Holdem;
