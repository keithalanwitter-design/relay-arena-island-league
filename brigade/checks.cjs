const A=require('./engine.js'),assert=require('node:assert/strict');
for(let m=0;m<A.maps.length;m++){
 const s=A.create('local',1,m,'relay');
 assert.equal(s.units.length,6);
 for(let p of [...s.nodes,...s.caches,...s.pipes,...s.units])assert.equal(A.terrain(s,p),'open');
 for(let u of s.units)assert(A.moves(s,u).size>0);
 for(let y=0;y<A.H;y++)for(let x=0;x<A.W;x++)assert.equal(s.tiles[y][x],s.tiles[A.H-1-y][A.W-1-x]);
}
const fresh=()=>A.create('ai',10,3,'relay');
let s=fresh();
assert(!A.technique(s,1).ok);assert.equal(s.tickets,3);
s.units[0].hp-=65;s.units[1].hp-=18;s.units[0].honeyPending=true;
assert(A.technique(s,1).ok);assert.equal(s.units[0].hp,200);assert.equal(s.units[1].hp,175);assert(!s.units[0].honeyPending);
assert(A.technique(s,2).ok);assert.equal(s.units[2].moveRange,9);assert.equal(s.units[2].charges,1);
assert(A.technique(s,0).ok);assert.equal(s.tickets,0);
assert(!A.move(s,2,1,8).ok);A.end(s);assert.equal(s.tickets,3);
s=fresh();assert(A.move(s,2,4,10).ok);assert.equal(s.units[2].x,16);
s=fresh();s.score[0]=11;Object.assign(s.units[0],s.nodes[0]);A.end(s);assert.equal(s.score[0],11);assert.equal(s.winner,null);A.end(s);assert.equal(s.winner,0);
s=fresh();Object.assign(s.units[0],s.nodes[0]);A.end(s);Object.assign(s.units[3],{x:10,y:3});A.end(s);assert.deepEqual(s.score,[0,0]);
s=fresh();Object.assign(s.units[0],s.nodes[0]);Object.assign(s.units[3],s.nodes[2]);s.score=[11,11];A.end(s);A.end(s);assert.deepEqual(s.score,[12,12]);assert.equal(s.winner,null);
s=fresh();s.rule='reach';s.turn=11;A.end(s);assert.equal(s.winner,1);
s=fresh();s.rule='reach';Object.assign(s.units[3],{x:17,y:6});Object.assign(s.units[0],{x:18,y:6});A.move(s,0,19,6);assert.equal(s.winner,0);
s=fresh();s.rule='boss';s.units[3].hp=0;A.technique(s,0);assert.equal(s.winner,0);
s=fresh();Object.assign(s.units[2],{x:1,y:6});s.units[0].y=8;Object.assign(s.units[3],{x:3,y:6});Object.assign(s.units[4],{x:5,y:6});let dash=A.move(s,2,6,6);assert(dash.ok);assert.equal(dash.events.filter(v=>v.type==='dash').length,2);
console.log('Structure, tickets, healing, dash, gates, scoring and objectives passed.');
const games=Number(process.argv[2]||2);
for(const rule of ['relay','elimination','campaign']){
 let first=0,n=0,warps=0,turns=0,blue=0;
 for(let j=0;j<(rule==='campaign'?3:4);j++)for(let a=1;a<=games;a++)for(let starter of (rule==='campaign'?[0]:[0,1])){
  const mis=rule==='campaign'?A.missions[j]:null,team=[0,1,2,3,4,5].map(k=>(k+a)%6).slice(0,3);
  let s=A.create('ai',a,mis?.map??j,mis?.rule??rule,[team,mis?.foes??team],mis?.style??1,mis?j:-1);
  s.team=starter;
  for(let step=0;step<480&&s.winner===null;step++){
   let q=s.tickets&&A.ai(s);
   if(!q){A.end(s);continue}
   const t=s.tickets;
   let r=q.kind==='move'?A.move(s,q.id,q.x,q.y):q.kind==='attack'?A.attack(s,q.id,q.target,q.slot):A.technique(s,q.id,q.target??q.id,q.index??0);
   assert(r.ok,JSON.stringify({q,r,rule,j,a,starter}));
   warps+=r.events.filter(v=>v.type==='warp').length;
   if(s.winner===null)assert.equal(s.tickets,t-1);
   assert.equal(new Set(A.alive(s).map(p=>A.key(p.x,p.y))).size,A.alive(s).length);
  }
  assert.notEqual(s.winner,null,JSON.stringify({rule,j,a,starter}));
  first+=+(s.winner===starter);blue+=+(s.winner===0);turns+=s.turn;n++;
 }
 console.log(rule,{n,first,blue,warps,averageTurns:turns/n});
}
