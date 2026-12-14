const A=require('./engine.js'),assert=require('node:assert/strict');
for(let m=0;m<A.maps.length;m++){
 const s=A.create('local',1,m,'relay');
 assert.equal(s.units.length,6);
 for(let p of [...s.nodes,...s.caches,...s.pipes,...s.units])assert.equal(A.terrain(s,p),'open');
 for(let u of s.units){
   const range=A.moves(s,u);
   assert.equal(range.get(A.key(u.x+(u.team?-2:2),u.y))?.cost,2);
   assert([...range.values()].some(p=>p.jump));
 }
 assert.equal(A.gateExit(s,s.pipes[0]),s.pipes[1]);
 assert.equal(s.tiles[0].length,A.W);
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
s=fresh();assert(A.move(s,2,5,10).ok);assert.equal(s.units[2].x,17);
s=fresh();s.score[0]=11;Object.assign(s.units[0],s.nodes[0]);A.end(s);assert.equal(s.score[0],11);assert.equal(s.winner,null);A.end(s);assert.equal(s.winner,0);
s=fresh();Object.assign(s.units[0],s.nodes[0]);A.end(s);Object.assign(s.units[3],{x:11,y:3});A.end(s);assert.deepEqual(s.score,[0,0]);
s=fresh();Object.assign(s.units[0],s.nodes[0]);Object.assign(s.units[3],s.nodes[2]);s.score=[11,11];A.end(s);A.end(s);assert.deepEqual(s.score,[12,12]);assert.equal(s.winner,null);assert.deepEqual(s.nodes,[{x:11,y:6}]);
s=fresh();s.rule='reach';s.turn=11;A.end(s);assert.equal(s.winner,1);
s=fresh();s.rule='reach';Object.assign(s.units[3],{x:19,y:6});Object.assign(s.units[0],{x:20,y:6});A.move(s,0,21,6);assert.equal(s.winner,0);
s=fresh();s.rule='boss';s.units[3].hp=0;A.technique(s,0);assert.equal(s.winner,0);
s=fresh();Object.assign(s.units[2],{x:1,y:6});s.units[0].y=8;Object.assign(s.units[3],{x:3,y:6});Object.assign(s.units[4],{x:5,y:6});let dash=A.move(s,2,6,6);assert(dash.ok);assert.equal(dash.events.filter(v=>v.type==='dash').length,2);
// A fresh threat preview must never mutate the opposing hero or the board.
s=fresh();
for(const row of s.tiles)row.fill('open');
const rival=s.units[3],cell={x:6,y:6};
Object.assign(rival,{x:2,y:6,c:2,hasMoved:true});
const risk=()=>A.exposure(s,cell,0,rival.id);
const snap=JSON.stringify(s);
assert.equal(risk()[0].damage,55);
assert.equal(JSON.stringify(s),snap);
s.tiles[6][5]='half';assert.equal(risk()[0].damage,28);
s.tiles[6][2]='high';assert.equal(risk()[0].damage,66);
s.tiles[6][5]='full';s.coverHP[6][5]=80;assert.deepEqual(risk(),[]);
rival.c=1;assert.equal(risk()[0].damage,36);
rival.c=3;assert.deepEqual(risk(),[]);
rival.hp=0;assert.deepEqual(risk(),[]);
for(const order of [[0],[3,1],[5,4,3],[]]){
 const picks=A.autoDraft(order),squads=A.draftTeams(picks);
 assert.deepEqual(picks.slice(0,order.length),order);
 assert.equal(new Set(picks).size,6);
 assert.deepEqual(squads.map(t=>t.length),[3,3]);
 assert.equal(squads[1][0],picks[1]);
}
assert.throws(()=>A.draftTeams([2,2]));
for(const result of [-1,0,1]){
 s=fresh();s.rule='blitz';
 assert.notEqual(s.units[0].max+s.units[1].max+s.units[2].max,s.units[3].max+s.units[4].max+s.units[5].max);
 for(let turn=1;turn<=11;turn++){A.end(s);assert.equal(s.winner,null)}
 if(result!==-1)s.units[result===0?3:0].hp-=15;
 A.end(s);assert.equal(s.winner,result);assert.equal(s.tickets,0);
}
console.log('Exposure, exclusive picks, auto-draft and Blitz passed.');
console.log('Structure, tickets, healing, dash, gates, scoring and objectives passed.');
s=A.create('ai',44,5,'boss',[[0,1,2],[1,3,0]],4,5);
const king=s.units[3],bear=s.units[4];
assert(king.forge);assert(A.guarded({x:15,y:9},bear));assert(!A.guarded({x:21,y:8},bear));
A.damage(s,king,190,'hit',s.units[0]);assert.equal(s.units[0].dealt,190);assert(king.enraged);assert.equal(A.weapon(s,king).damage,48);
Object.assign(s.units[2],{x:3,y:6});const health=s.units[2].hp;
A.end(s);assert.equal(s.units[2].hp,health-25);assert(s.events.some(e=>e.type==='lava'));
A.end(s);A.end(s);assert(s.units.some(v=>v.minion));
s=fresh();A.damage(s,s.units[3],500,'hit',s.units[0]);assert.equal(s.units[0].dealt,s.units[3].max);
for(let map=4;map<A.maps.length;map++){
 const state=A.create('local',1,map);
 for(const pos of state.pipes)assert(!state.caches.some(q=>A.man(pos,q)===0));
}
console.log('Forge boss, flank, lava, summons and damage credit passed.');
{
 const s=A.create('ai',1,4),entry=s.pipes[0],exit=s.pipes[1];
 Object.assign(s.units[4],exit);
 const r=A.move(s,1,entry.x,entry.y);
 assert(r.ok);assert.deepEqual(r.end,{x:entry.x,y:entry.y});assert(!r.path.some(p=>p.warp));
}
{
 const s=A.create('ai',13,4);
 const before=JSON.stringify(s.units);
 for(const row of [...s.tiles,...s.coverHP]){row.pop();row.shift()}
 for(const p of [s.goal,...s.nodes,...s.caches,...s.pipes,...s.units])p.x--;
 assert(A.restoreBoard(s));assert(A.restoreBoard(s));assert.equal(JSON.stringify(s.units),before);
 assert.equal(s.tiles[6][0],'water');
 const d=A.moves(s,s.units[0]).get('4,3');assert(d.jump);
 const r=A.move(s,0,4,3);assert(r.ok);assert(r.path.at(-1).warp);assert.equal(s.tickets,2);
 assert.match(s.log[0],/jump via.*tunnel/);
}
const games=Number(process.argv[2]||2);
for(const rule of ['relay','elimination','blitz','campaign']){
 let first=0,n=0,warps=0,turns=0,blue=0;
 for(let j=0;j<(rule==='campaign'?A.missions.length:A.maps.length);j++)for(let a=1;a<=games;a++)for(let starter of (rule==='campaign'?[0]:[0,1])){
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
