// Gangs: territory, reputation and income.
import {G} from './g.js';import {clamp,rand,dist} from './util.js';import {MAP} from './city.js';
export const FACTIONS={
 saints:{name:'Ninth Street Saints',short:'Saints',color:'#b06bff',looks:['Male_Adult_18','Male_Adult_10','Male_Adult_04'],guns:['pistol','smg','pistol','bat'],boss:'Reverend Cole',bossLook:'Male_Adult_18',rival:'kings'},
 kings:{name:'Tidewater Kings',short:'Kings',color:'#ffb13d',looks:['Sports_Male_04','Male_Adult_17','Male_Adult_16'],guns:['pistol','machete','smg','shotgun'],boss:'Marla "Riptide" Voss',bossLook:'Female_Adult_12',rival:'saints'},
 union:{name:'Harbor Union',short:'Union',color:'#ff5c5c',looks:['Construction_Male_01','Construction_Male_07','Male_Adult_05'],guns:['shotgun','ak','bat','pistol'],boss:'Big Otto Brandt',bossLook:'Male_Adult_05',rival:'meridian'},
 meridian:{name:'Meridian Group',short:'Meridian',color:'#4dd2ff',looks:['Business_Male_04','Business_Male_01','Business_Male_03'],guns:['pistol','smg','rifle'],boss:'Vivian Sato-Reyes',bossLook:'Business_Female_01',rival:'union'}};
const HOME={saints:(b,z,t)=>t=='B',kings:(b,z,t)=>t=='S'||t=='C'||t=='N',union:(b,z,t)=>t=='I'||t=='D'||t=='E',meridian:(b,z,t)=>t=='T'};
export class Factions{
 constructor(s){this.f={};for(const k in FACTIONS)this.f[k]={id:k,...FACTIONS[k],rep:s?.rep?.[k]??0};this.turf={};for(const l of G.C.lots){const k=l.bx+','+l.bz;this.turf[k]=s?.turf?.[k]??(Object.keys(HOME).find(h=>HOME[h](l.bx,l.bz,MAP[l.bz][l.bx]))||null);}this.inc=0;}
 owner(l){return l?this.turf[l.bx+','+l.bz]:null;}
 color(o){return o=='player'?'#4dff88':this.f[o]?.color;}
 rep(k,d,quiet){const f=this.f[k];const o=f.rep;f.rep=clamp(f.rep+d,-100,100);if(!quiet&&Math.abs(d)>=5)G.hud.toast(`${f.short} respect ${d>0?'+':''}${Math.round(d)}`,f.color);if(o>-30&&f.rep<=-30)G.hud.toast(`${f.name} now shoot on sight`,f.color);}
 hostile(k){return this.f[k]?.rep<=-30;}
 mine(){return Object.values(this.turf).filter(x=>x=='player').length;}
 attacked(a,from){if(from!==G.player)return;for(const b of G.actors)if(b!==a&&b.faction===a.faction&&!b.dead&&b.kind=='gang'&&dist(a,b)<32&&b.state!='fight')b.fight(G.player);}
 killed(a,pl){if(!pl||a.war)return;this.rep(a.faction,-6,true);const r=this.f[a.faction].rival;if(r)this.rep(r,2,true);const l=G.C.lotAt(a.x,a.z);if(l&&this.owner(l)==a.faction&&!G.missions.active){const k=l.bx+','+l.bz;this.cnt=this.cnt&&this.cnt.k==k&&G.t-this.cnt.t<50?this.cnt:{k,n:0};this.cnt.n++;this.cnt.t=G.t;if(this.cnt.n==3){this.cnt=null;G.missions.turfWar(l,a.faction);}}}
 take(l,who){this.turf[l.bx+','+l.bz]=who;G.hud.mapDirty=true;}
 update(dt){const p=G.player;this.inc+=dt;if(this.inc>120){this.inc=0;if(G.missions.done.ownclub){p.cash+=2000;G.hud.toast('The Velvet Room paid you $2,000','#ff4fa3');}const n=this.mine();if(n){const c=n*250;p.cash+=c;G.hud.toast(`Territory income +$${c} (${n} block${n>1?'s':''})`,'#4dff88');}}
  this.t=(this.t||0)-dt;if(this.t>0||G.inside)return;this.t=.7;if(p.dead)return;for(const a of G.actors)if(a.kind=='gang'&&!a.dead&&a.state!='fight'&&!a.ally&&this.hostile(a.faction)&&dist(a,p)<24&&!p.veh)a.fight(p);}
 save(){return{rep:Object.fromEntries(Object.values(this.f).map(f=>[f.id,f.rep])),turf:this.turf};}
}
