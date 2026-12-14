const A=require('./engine.js'),assert=require('node:assert/strict');
const games=Number(process.argv[2]||2);
for(let level=0;level<=4;level++){
 let wins=0,count=0,decisions=0,ms=0,worst=0;
 for(let map=0;map<A.maps.length;map++)for(let j=0;j<games;j++){
 const team=[[0,1,2],[3,4,5],[0,4,5],[1,2,3]][j%4];
 const s=A.create('ai',104+j,map,'elimination',[team,team],level);
 s.team=j%2;count++;
 for(let step=0;step<320&&s.winner===null;step++){
   const now=performance.now();
   let q=s.tickets&&A.ai(s);
   const delta=performance.now()-now;
   if(s.team===1&&q){ms+=delta;worst=Math.max(worst,delta);decisions++}
   if(!q){A.end(s);continue}
   let r=q.kind==='move'?A.move(s,q.id,q.x,q.y):q.kind==='attack'?A.attack(s,q.id,q.target,q.slot):A.technique(s,q.id,q.target??q.id,q.index??0);
   assert(r.ok,JSON.stringify({q,r,map,j,level}));
 }
 assert.notEqual(s.winner,null,JSON.stringify({map,j,level}));
 wins+=+(s.winner===1);
 }
 console.log({level,wins,count,avg:ms/decisions,worst});
}
