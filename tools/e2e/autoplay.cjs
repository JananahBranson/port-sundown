const ids=process.argv.slice(2);
require('./harness.cjs')(async(p,snap)=>{for(const id of ids){const r=await p.evaluate(async id=>{const G=__G,P=G.player,M=G.missions;const m=await import('/js/missions.js');if(!G.goDone){G.go();G.goDone=1;}G.interiors.leaveNow();P.god=true;P.hp=100;if(P.veh)P.exit(true);G.police.clear();for(const v of G.vehicles.slice())v.remove();for(const a of G.actors.slice())if(a!==P)a.remove();for(const g in M.givers)M.givers[g].a=null;
 for(let i=0;i<400&&!G.crowd.loaded;i++)await new Promise(r=>setTimeout(r,50));
 let def=m.JOBS.find(j=>j.id==id),o={};if(!def)for(const H of m.HEISTS){if(H.id==id){def={...H,heist:1};o={crew:['ace','pip','bull'][m.HEISTS.indexOf(H)],cut:12};}const s=H.setups.find(s=>s.id==id);if(s)def=s;}
 if(id.startsWith('race')){const n=+id[4];G.tp(0,0);const R=m.RACES[n];return await go(()=>{const l=M;const q={x:(R.at[0]-5)*100,z:(R.at[1]-5)*100};G.tp(q.x,q.z);P.cash=9999;const s=M.spots(P).find(s=>/entry/.test(s.t));if(!s)throw new Error('no race spot');s.f();});}
 const g=M.givers[def.giver];if(g){const q=G.C.pois[g.poi];G.tp(q.x,q.z+(q.side=='s'?1:-1));}else{const q=G.C.pois.safehouse;G.tp(q.x,q.z+1);}
 return await go(()=>M.start(def,o));
 async function go(start){const cash=P.cash;start();const c=M.active,log=[];let last='',t0=G.t,real=performance.now();const over=c.fin;let res=null;const fin=M.finish.bind(M);M.finish=(c2,ok,why)=>{res??={ok,why};fin(c2,ok,why);};
  for(let i=0;i<30*420&&!res&&performance.now()-real<50000;i++){G.I.poll(1/30);G.step(1/30);if(i%3==0)G.player.camera(1/30);G.I.end();await new Promise(r=>i%4?Promise.resolve().then(r):setTimeout(r,0));
   const ob=(c.o||'').replace(/<[^>]+>/g,'');if(ob!=last){last=ob;log.push(((G.t-t0)|0)+'s '+ob);}if(i%12)continue;const k=c.mark,v=P.veh;
   if(/Lose|Shake|Get away clean/.test(ob)){G.police.clear();continue;}if(/Get out/.test(ob)){if(G.inside)G.interiors.leave();continue;}
   if(/Smash/.test(ob)&&k){P.x=k.x;P.z=k.z+1.2;G.I.rel('use');G.I.press('use');continue;}
   if(c.targets){for(const t of c.targets){if(t.dead)continue;if(t.s){if(id=='saints2'){t.hitBy=P;t.damage(400);}}else t.hit(60,P);}if(i%60==0&&k)G.tp(k.x+8,k.z+8);continue;}
   if(id=='club1'&&/vehicle/.test(ob)){if(!P.veh){const V=(await import('/js/vehicles.js')).Vehicle;const e=k.ent;const q=new V('sedan',e.x+3,e.z+4,1.5);q.keep=true;G.tp(e.x+3,e.z+6);P.enter(q);}continue;}
   if(/car or bike/.test(ob)){if(!P.veh){const V=(await import('/js/vehicles.js')).Vehicle;const q=new V('super',P.x+1,P.z,0);q.keep=true;P.enter(q);}continue;}
   if(k?.ring){if(v){v.x=k.x;v.z=k.z;v.y=k.y;v.sp=50;}continue;}
   if(k?.ent){const e=k.ent;if(e.s){if(/Steal|ake the|Get back/.test(ob)){if(e.driver!=='player'){if(v)P.exit(true);G.tp(e.x+2,e.z);P.enter(e);}}else{G.tp(e.x+9,e.z+9);e.hitBy=P;e.damage(150);}}else{if(v)P.exit(true);G.tp(e.x+4,e.z);e.hit&&e.hit(80,P);}continue;}
   if(k){if(/race|Position|start line/.test(ob)||id.startsWith('race')){if(!P.veh){const V=(await import('/js/vehicles.js')).Vehicle;const q=new V('super',P.x,P.z,0);q.keep=true;P.enter(q);}const q=P.veh;q.x=k.x;q.z=k.z;q.y=G.C.ground(k.x,k.z,50);q.vx=q.vz=0;continue;}
    if(id=='club1'&&!v&&/Drive/.test(ob)){}if(v){if(/Copy|Drill|fountain|Grab|Pick up/.test(ob)&&!/van|truck/.test(c.o)||/Go to|Drill|Bag|Empty|Hack|Copy|Grab|Pick up|Take the money/.test(ob)){P.exit(true);G.tp(k.x,k.z);}else{v.x=k.x;v.z=k.z;v.vx=v.vz=0;v.y=G.C.ground(k.x,k.z,50);}}else G.tp(k.x,k.z,P.camY);}}
  M.finish=fin;if(!res){res={ok:false,why:'STUCK at '+last+' mark '+JSON.stringify(c.mark&&{x:c.mark.x,z:c.mark.z,e:!!c.mark.ent})};M.abort('x');}return{id,...res,pay:P.cash-cash,t:(G.t-t0)|0,log};}
 },id);console.log((r.ok?'PASS ':'**FAIL ')+id,r.why||'','pay',r.pay,'game-s',r.t,r.ok?'':JSON.stringify(r.log));}});
