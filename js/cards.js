// Pure card logic: hand evaluation, blackjack round, no-limit Texas Hold'em engine.
import {shuffle} from './util.js';
export const SUITS='♠♥♦♣',RANKS='23456789TJQKA';
export const deck=()=>{const d=[];for(let s=0;s<4;s++)for(let r=0;r<13;r++)d.push(s*13+r);return d;};
export const rankOf=c=>c%13,suitOf=c=>c/13|0;
const NAMES=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
const pack=(c,a)=>{let v=c;for(let i=0;i<5;i++)v=v*13+(a[i]||0);return v;};
const straight=m=>{for(let h=12;h>=4;h--)if(((m>>(h-4))&31)==31)return h;return(m&0x100f)==0x100f?3:-1;};
// best 5 of 5-7 cards -> comparable integer
export function evaluate(cs){const cnt=new Array(13).fill(0),sm=[0,0,0,0],sc=[0,0,0,0];let m=0;for(const c of cs){const r=c%13,s=c/13|0;cnt[r]++;sm[s]|=1<<r;sc[s]++;m|=1<<r;}
 const top=(mask,n)=>{const o=[];for(let r=12;r>=0&&o.length<n;r--)if(mask>>r&1)o.push(r);return o;};
 const fl=sc.findIndex(x=>x>=5);if(fl>=0){const s=straight(sm[fl]);if(s>=0)return pack(8,[s]);}
 const g=[[],[],[],[],[]];for(let r=12;r>=0;r--)if(cnt[r])g[cnt[r]].push(r);
 if(g[4].length)return pack(7,[g[4][0],...top(m&~(1<<g[4][0]),1)]);
 if(g[3].length&&(g[3].length>1||g[2].length))return pack(6,[g[3][0],Math.max(g[3][1]??-1,g[2][0]??-1)]);
 if(fl>=0)return pack(5,top(sm[fl],5));
 const s=straight(m);if(s>=0)return pack(4,[s]);
 if(g[3].length)return pack(3,[g[3][0],...top(m&~(1<<g[3][0]),2)]);
 if(g[2].length>1)return pack(2,[g[2][0],g[2][1],...top(m&~(1<<g[2][0])&~(1<<g[2][1]),1)]);
 if(g[2].length)return pack(1,[g[2][0],...top(m&~(1<<g[2][0]),3)]);
 return pack(0,top(m,5));}
export const handName=v=>{const c=Math.floor(v/13**5);return c==8&&Math.floor(v/13**4)%13==12?'Royal flush':NAMES[c];};
export function equity(hole,board,opp,n=120){let w=0;const used=new Set([...hole,...board]);const d=deck().filter(c=>!used.has(c));for(let k=0;k<n;k++){const need=5-board.length+opp*2;for(let i=0;i<need;i++){const j=i+Math.floor(Math.random()*(d.length-i));[d[i],d[j]]=[d[j],d[i]];}
  const b=[...board,...d.slice(0,5-board.length)];const me=evaluate([...hole,...b]);let best=true,tie=1;for(let o=0;o<opp;o++){const p=5-board.length+o*2,v=evaluate([d[p],d[p+1],...b]);if(v>me){best=false;break;}if(v==me)tie++;}if(best)w+=1/tie;}return w/n;}
// ---------- blackjack
export const bjVal=h=>{let t=0,a=0;for(const c of h){const r=c%13;if(r==12){a++;t+=11;}else t+=Math.min(10,r+2);}while(t>21&&a){t-=10;a--;}return{t,soft:a>0};};
export const isBJ=h=>h.length==2&&bjVal(h).t==21;
export class Blackjack{ // six decks, dealer stands on all 17s, blackjack pays 3:2, one split
 constructor(){this.shoe=[];this.state='bet';this.hands=[];this.dealer=[];this.net=0;}
 draw(){if(this.shoe.length<60)this.shoe=shuffle([0,1,2,3,4,5].flatMap(()=>deck()));return this.shoe.pop();}
 deal(bet){this.hands=[{c:[this.draw(),this.draw()],bet,done:false}];this.dealer=[this.draw(),this.draw()];this.cur=0;this.state='play';this.net=0;this.results=[];this.staked=bet;if(isBJ(this.hands[0].c)||isBJ(this.dealer))this.finish();return this;}
 get hand(){return this.hands[this.cur];}
 canDouble(){return this.state=='play'&&this.hand.c.length==2;}
 canSplit(){const h=this.hand;return this.state=='play'&&this.hands.length==1&&h.c.length==2&&bjVal([h.c[0]]).t==bjVal([h.c[1]]).t;}
 hit(){const h=this.hand;h.c.push(this.draw());if(bjVal(h.c).t>=21)this.next();}
 stand(){this.next();}
 double(){const h=this.hand;this.staked+=h.bet;h.bet*=2;h.c.push(this.draw());this.next();}
 split(){const h=this.hand,c=h.c.pop();this.staked+=h.bet;this.split_=true;h.c.push(this.draw());this.hands.push({c:[c,this.draw()],bet:h.bet});if(bjVal(h.c).t==21)this.next();}
 next(){this.cur++;while(this.cur<this.hands.length&&bjVal(this.hand.c).t>=21)this.cur++;if(this.cur>=this.hands.length)this.finish();}
 finish(){this.state='done';this.cur=-1;const D=this.dealer,db=isBJ(D);if(this.hands.some(h=>bjVal(h.c).t<=21)&&!(this.hands.length==1&&isBJ(this.hands[0].c)))while(bjVal(D).t<17)D.push(this.draw());const d=bjVal(D).t;this.payout=0;
  for(const h of this.hands){const t=bjVal(h.c).t,bj=this.hands.length==1&&isBJ(h.c);let r,p;if(t>21){r='Bust';p=0;}else if(bj&&!db){r='Blackjack!';p=h.bet*2.5;}else if(db&&!bj){r='Dealer blackjack';p=0;}else if(d>21||t>d){r='Win';p=h.bet*2;}else if(t==d){r='Push';p=h.bet;}else{r='Lose';p=0;}this.results.push(r);this.payout+=p;}this.net=this.payout-this.staked;}
}
// ---------- hold'em
export class Holdem{ // seats: {name,chips,bot?:{tight,aggr}}
 constructor(seats,sb,bb){this.seats=seats;this.sb=sb;this.bb=bb;this.btn=-1;this.street='idle';this.log=[];}
 live(){return this.seats.filter(s=>s.in&&!s.fold);}
 nextIdx(i,f){for(let k=1;k<=this.seats.length;k++){const j=(i+k)%this.seats.length;if(f(this.seats[j]))return j;}return -1;}
 start(){for(const s of this.seats){s.in=s.chips>0;s.fold=false;s.bet=0;s.put=0;s.hole=[];s.acted=false;s.say='';s.show=false;s.won=0;}
  const n=this.seats.filter(s=>s.in).length;if(n<2){this.street='idle';return false;}
  this.deck=shuffle(deck());this.board=[];this.street='preflop';this.btn=this.nextIdx(this.btn,s=>s.in);
  const sbI=n==2?this.btn:this.nextIdx(this.btn,s=>s.in),bbI=this.nextIdx(sbI,s=>s.in);
  for(const s of this.seats)if(s.in)s.hole=[this.deck.pop(),this.deck.pop()];
  this.post(sbI,this.sb);this.post(bbI,this.bb);this.toCall=this.bb;this.minRaise=this.bb;this.turn=this.nextIdx(bbI,s=>s.in&&s.chips>0);if(this.turn<0||this.settled())this.advance();return true;}
 post(i,a){const s=this.seats[i];a=Math.min(a,s.chips);s.chips-=a;s.bet+=a;s.put+=a;}
 get pot(){return this.seats.reduce((a,s)=>a+(s.put||0),0);}
 settled(){const can=this.live().filter(s=>s.chips>0);return can.every(s=>s.acted&&s.bet==this.toCall)||(can.length==1&&can[0].bet>=this.toCall&&this.live().every(s=>s===can[0]||s.chips==0))||can.length==0;}
 legal(i=this.turn){const s=this.seats[i];const call=Math.min(this.toCall-s.bet,s.chips);return{call,minTo:Math.min(this.toCall+this.minRaise,s.bet+s.chips),maxTo:s.bet+s.chips,canRaise:s.chips>call&&!(s.acted&&!this.reopened(s))};}
 reopened(s){return this.toCall-(s.seen??0)>=this.minRaise||!s.acted;}
 act(type,to){const i=this.turn,s=this.seats[i],l=this.legal(i);
  if(type=='fold'){s.fold=true;s.say='Fold';}
  else if(type=='raise'&&l.canRaise){to=Math.round(Math.max(l.minTo,Math.min(l.maxTo,to)));const inc=to-this.toCall;this.post(i,to-s.bet);if(inc>=this.minRaise){this.minRaise=inc;for(const o of this.seats)if(o!==s)o.acted=false;}else for(const o of this.seats)if(o!==s&&o.bet<to&&!o.fold){o.short=true;}
   this.toCall=Math.max(this.toCall,s.bet);s.say=s.chips?`Raise ${to}`:'All in';}
  else{this.post(i,l.call);s.say=l.call?(s.chips?`Call ${l.call}`:'All in'):'Check';}
  s.acted=true;s.seen=this.toCall;
  if(this.live().length==1)return this.showdown();
  if(this.settled())return this.advance();
  this.turn=this.nextIdx(i,o=>o.in&&!o.fold&&o.chips>0&&(!o.acted||o.bet<this.toCall));if(this.turn<0)this.advance();}
 advance(){for(const s of this.seats){s.bet=0;s.acted=false;s.seen=0;}this.toCall=0;this.minRaise=this.bb;
  const n={preflop:3,flop:1,turn:1}[this.street];if(!n)return this.showdown();for(let k=0;k<n;k++)this.board.push(this.deck.pop());this.street={preflop:'flop',flop:'turn',turn:'river'}[this.street];
  if(this.live().filter(s=>s.chips>0).length<2){this.runout=true;this.turn=-1;return;}
  this.turn=this.nextIdx(this.btn,s=>s.in&&!s.fold&&s.chips>0);}
 showdown(){const L=this.live();this.street='showdown';this.turn=-1;this.runout=false;const res=[];
  if(L.length>1)for(const s of L){s.show=true;s.val=evaluate([...s.hole,...this.board]);s.hand=handName(s.val);}else L[0].val=1;
  const lv=[...new Set(this.seats.filter(s=>s.put>0).map(s=>s.put))].sort((a,b)=>a-b);let prev=0;
  for(const v of lv){let pot=0;for(const s of this.seats)pot+=Math.max(0,Math.min(s.put,v)-prev);let el=L.filter(s=>s.put>=v);if(!el.length)el=L;const best=Math.max(...el.map(s=>s.val)),w=el.filter(s=>s.val==best);const share=Math.floor(pot/w.length);w.forEach((s,k)=>{const g=share+(k==0?pot-share*w.length:0);s.chips+=g;s.won+=g;});prev=v;}
  for(const s of this.seats){if(s.won>0)res.push({s,won:s.won});s.put=0;s.bet=0;}this.res=res;return res;}
 botAct(){const s=this.seats[this.turn],l=this.legal(),opp=Math.min(4,this.live().length-1),eq=equity(s.hole,this.board,Math.max(1,opp),90);const pot=this.pot,odds=l.call/(pot+l.call||1);const {tight=.5,aggr=.5}=s.bot||{};
  const fair=1/(opp+1),str=eq/fair,x=Math.random();
  if(l.canRaise&&(str>1.75-aggr*.5&&x<.35+aggr*.5||x<aggr*.07)){const size=this.toCall+Math.max(this.minRaise,Math.round(pot*(.4+Math.random()*.6)/this.sb)*this.sb);return this.act('raise',str>2.6&&x<.2?l.maxTo:Math.min(size,Math.max(l.minTo,l.maxTo*.6)));}
  if(l.call==0)return this.act('call');
  if(eq>odds*(1+tight*.45)+.02&&(l.call<s.chips*.35||str>1.55))return this.act('call');return this.act('fold');}
}
