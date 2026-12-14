(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.Arena=factory();
}
)(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const W=23,H=13,DIR=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>x+','+y,inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),man=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  class Weapon{
    constructor(name,type,range,damage,cooldown=0,status=null){
      Object.assign(this,{
        name,type,range,damage,cooldown,status
      }
      );
    }
  }
  const CLASSES=[
  {
    name:'Atlas',role:'Vanguard',hp:220,move:6,dash:30,primary:new Weapon('Blaster','direct',7,35,0,'burn'),secondary:new Weapon('Hammer','melee',1,55,2,'bounce'),techs:[{
      name:'Hero Sight',cooldown:3,kind:'watch',description:'One reaction shot at the first moving enemy in sight.'
    }
    ]
  }
  ,
  {
    name:'Fuse',role:'Demolitionist',hp:200,move:5,dash:25,primary:new Weapon('Grenade launcher','arc',6,30,0,'push'),secondary:new Weapon('Sentry bomb','sentry',8,50,2,'burn'),techs:[{
      name:'Magnet Pulse',cooldown:2,kind:'magnet',description:'Pull every enemy within 5 tiles up to 2 tiles closer.'
    }
    ]
  }
  ,
  {
    name:'Echo',role:'Sharpshooter',hp:160,move:5,dash:20,primary:new Weapon('Precision rifle','direct',12,55,0,'honey'),secondary:new Weapon('Proximity mine','mine',4,45,2,'honey'),techs:[{
      name:'Stealth Cloak',cooldown:3,kind:'cloak',description:'Untargetable by direct weapons until your next turn. Firing breaks cloak.'
    }
    ]
  }
  ,
  {
    name:'Bastion',role:'Paladin',hp:260,move:5,dash:25,primary:new Weapon('Boomshot','cone',4,40,0,'push'),secondary:null,techs:[{
      name:'Energy Barrier',cooldown:3,kind:'barrier',description:'Self and adjacent allies gain 50% damage reduction through the enemy turn.'
    }
    ,{
      name:'Field Medic',cooldown:2,kind:'heal',description:'Restore 50 HP to self or an ally within 3 tiles.'
    }
    ]
  }
  ];

  CLASSES.push(
    {name:'Mint',role:'Medic',hp:175,move:6,dash:20,primary:new Weapon('Seed pop','direct',6,32,0,'honey'),secondary:new Weapon('Spore pod','mine',4,45,2,'honey'),
    techs:[{name:'Bloom',kind:'bloom',cooldown:3,description:'Restore up to 45 HP and clear Honey for each ally within 3 tiles, including Mint.'}]},
    {name:'Zip',role:'Scout',hp:165,move:7,dash:24,primary:new Weapon('Spark','direct',5,33,0,'push'),secondary:new Weapon('Flash lob','arc',4,26,2,'push'),
    techs:[{name:'Slipstream',kind:'rush',cooldown:3,description:'Before moving, gain 2 extra tiles and absorb the next hit. Dash through two different rivals in one move.'}]}
  );
  const missions=[
    {name:'First landing',map:3,rule:'elimination',foes:[0,3,1],style:0,par:7,goal:'Defeat the beach patrol. Use the gates to get behind cover.'},
    {name:'Break the line',map:1,rule:'reach',foes:[1,2,5],style:1,par:4,goal:'Reach the gold flag in 6 rounds or wipe out the guards.'},
    {name:'Polar crown',map:2,rule:'boss',foes:[3,4,2],style:2,par:8,goal:'Defeat the crowned polar bear. Mint can heal his squad.'},
    {name:'Raid the cove',map:4,rule:'elimination',foes:[3,5,0],style:2,par:10,goal:'Defeat the pirate crew. Flank the Shieldbearer or lob over his guard.'},
    {name:'Lantern watch',map:6,rule:'relay',foes:[2,3,4],style:3,par:12,goal:'Hold the lanterns. Lead with 12 points after a full round or defeat the patrol.'},
    {name:'Heart of the forge',map:5,rule:'boss',foes:[1,3,0],style:4,par:10,goal:'Defeat the Forge King. He summons sparks and enrages at half HP. Avoid hot grates.'}
  ];
  class Unit{
    constructor(id,team,c,x,y){
      Object.assign(this,{
        id,team,c,x,y,hp:CLASSES[c].hp,max:CLASSES[c].hp,baseMoveRange:CLASSES[c].move,moveRange:CLASSES[c].move,hasMoved:false,hasAttacked:false,hasUsedTech:false,cooldowns:{
          primary:0,secondary:0,tech0:0,tech1:0
        }
        ,watch:false,shield:0,charges:0,cloak:false,honeyActive:false,honeyPending:false,burn:false
      }
      );
    }
  }

  const maps=['Cobalt Cay','Ember Grove','Frostfall','Lighthouse Falls','Corsair Cove','Lava Foundry','Moonveil Hollow'];
  function create(mode='ai',seed=Date.now(),map=3,rule='elimination',picks=[[0,4,5],[1,3,2]],style=1,mission=-1){
    const coreWidth=W-2;
    const tiles=Array.from({length:H},()=>Array(coreWidth).fill('open')),coverHP=Array.from({length:H},()=>Array(coreWidth).fill(0));
    const both=(points,type)=>{for(const [a,b] of points)for(const [x,y] of [[a,b],[coreWidth-1-a,H-1-b]]){
      tiles[y][x]=type;coverHP[y][x]=type==='full'?80:type==='half'?40:0;
    }};
    const creeks=[[[10,0],[10,1],[10,3],[10,4],[10,5],[9,4],[9,5],[8,4],[0,0],[1,0],[0,1],[0,12],[0,11],[1,12]],
      [[5,0],[5,1],[5,2],[5,3],[5,5],[5,6],[5,7],[6,7],[7,7],[8,7],[9,7],[0,0],[0,12]],
      [[0,0],[1,0],[0,1],[0,12],[1,12],[0,11],[7,3],[8,3],[9,3],[10,3],[11,3],[12,3],[13,3],[7,4],[7,5],[7,7],[7,8]]];
    both(creeks[map]||[],'water');
    const terrace=(x,y,w,h)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)both([[x+i,y+j]],'high');both([[x-1,y+1],[x+w,y+1]],'ramp')};
    if(!map){terrace(4,1,3,3);terrace(5,8,2,3)}
    if(map===1){terrace(7,0,2,3);terrace(3,9,3,3)}
    if(map===2){terrace(3,4,3,3);terrace(8,0,2,3)}
    const open=(x,y)=>tiles[y][x]==='open';
    const blocks=(arr,type)=>both(arr.filter(([x,y])=>open(x,y)),type);
    blocks([[2,3],[3,8],[3,11],[5,5],[6,7],[7,0],[7,3],[8,6],[8,9],[9,11],[9,1],[4,9],[6,2],[3,5],[1,6]],'full');
    blocks([[1,4],[2,9],[3,1],[3,6],[4,4],[4,7],[5,3],[5,11],[6,4],[6,8],[6,12],[7,5],[7,10],[8,2],[8,7],[9,3],[9,8],[9,12],[10,4],[2,0],[2,12]],'half');
    for(let y of [2,6,10])for(let x=2;x<19;x++)if(['half','full','water'].includes(tiles[y][x]))both([[x,y]],'open');
    if(map===2)both([[10,3],[10,4],[10,5],[7,5],[7,7],[5,3],[5,7]],'open');
    if(map===1)both([[5,4],[6,4],[5,8],[6,8],[7,6]],'open');
    both([[1,6],[2,5],[2,7],[2,8],[3,7],[8,2],[9,2]],'open');
    if(map===3){
      for(const row of tiles)row.fill('open');
      for(const row of coverHP)row.fill(0);
      both([[0,0],[1,0],[0,1],[0,12],[0,11],[1,12],[2,12],[6,0],[6,1],[6,3],[6,4],[6,5],[6,7],[6,8],[6,9],[6,11],[6,12],[7,0],[7,1],[7,4],[7,5],[7,7],[7,8],[7,11],[7,12],[10,0],[10,1],[10,4],[10,5],[9,5]],'water');
      terrace(3,3,2,3);terrace(8,8,2,2);
      both([[2,2],[2,9],[3,9],[5,7],[4,1],[8,3],[8,4],[9,7],[9,10],[3,7],[1,5]],'half');
      both([[4,8],[4,9],[5,3],[8,1],[9,4],[2,11],[5,11]],'full');
      both([[5,4],[2,4],[7,9],[10,9]],'ramp');
    }
    if(map>=4){
      for(const row of tiles)row.fill('open');
      for(const row of coverHP)row.fill(0);
      if(map===4){
        both([[0,0],[0,1],[0,11],[0,12],[1,12],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[6,1],[7,0],[7,1],[6,3],[6,4],[6,5],[7,4],[8,4],[9,4],[10,4],[10,5],[10,0],[10,1],[5,11],[5,12],[5,9],[5,8],[6,9],[6,8],[7,9]],'water');
        terrace(2,7,2,2);terrace(8,0,2,2);
        blocks([[2,4],[4,5],[8,8],[8,9],[9,7]],'full');
        blocks([[1,2],[2,5],[3,6],[3,10],[4,1],[4,7],[4,11],[5,3],[8,3],[7,5],[7,7],[9,9],[9,11],[10,3]],'half');
      }else if(map===5){
        both([[0,0],[1,0],[0,12],[1,12],[5,0],[5,1],[5,4],[5,5],[5,7],[5,8],[5,11],[5,12],[9,0],[9,1],[10,0],[10,1],[9,4],[10,4],[10,5],[9,8],[9,11],[9,12]],'water');
        terrace(2,1,2,2);terrace(7,8,2,2);
        blocks([[3,4],[3,8],[6,3],[6,7],[8,1],[8,5],[9,10]],'full');
        blocks([[1,5],[2,9],[3,11],[4,6],[4,10],[6,5],[6,9],[7,2],[7,11],[8,7],[9,3]],'half');
        blocks([[2,6],[3,5],[4,4],[4,8],[5,3],[5,9],[6,2],[6,10],[7,5],[7,6],[8,3],[9,5],[9,7],[10,3]],'lava');
      }else{
        both([[0,0],[0,12],[1,0],[1,12],[4,4],[4,5],[4,7],[4,8],[5,4],[5,8],[8,0],[8,1],[8,3],[8,4],[8,8],[8,9],[8,11],[8,12],[10,4],[10,8]],'water');
        terrace(3,0,3,2);terrace(3,10,3,2);
        blocks([[2,4],[2,8],[3,3],[3,9],[6,5],[6,7],[7,3],[7,9],[9,1],[9,11]],'full');
        blocks([[1,1],[1,11],[3,6],[4,3],[4,9],[6,2],[6,10],[7,6],[9,5],[9,7],[10,3]],'half');
      }
      both([[1,3],[1,6],[1,9],[10,2],[10,6],[10,10]],'open');
    }
    // Extend the original island by one file on each side. New starts have
    // two walkable steps towards the center even with the shortest range.
    for(let y=0;y<H;y++){
      const coast=y===0||y===H-1?'water':'open';
      tiles[y].unshift(coast);tiles[y].push(coast);
      coverHP[y].unshift(0);coverHP[y].push(0);
    }
    for(const y of [3,6,9])for(const x of [1,2,3,W-4,W-3,W-2]){
      if(tiles[y][x]!=='lava')tiles[y][x]='open';
      coverHP[y][x]=0;
    }
    const units=[];
    for(let t=0;t<2;t++){
      const trio=picks[t];
      if(trio.length!==3||new Set(trio).size!==3||trio.some(k=>!CLASSES[k]))throw Error('Choose three different heroes.');
      trio.forEach((k,j)=>{const y=[6,3,9][j];units.push(new Unit(units.length,t,k,t?W-2:1,t?12-y:y))});
    }
    if(mission===0)for(let u of units.filter(v=>v.team===1))u.max=u.hp=Math.round(u.hp*.68);
    if(rule==='boss'){
      const boss=units[3];boss.boss=true;boss.hp=boss.max=mission===5?380:335;
      if(mission===5){boss.forge=true;boss.title='Forge King';boss.summons=0}
    }
    if(mission>=3){
      const guard=units.find(v=>v.team===1&&v.c===3);
      if(guard){guard.title='Shieldbearer';guard.facing=[-1,0];guard.max=guard.hp=210}
    }
    let nodes=[2,6,10].map(y=>({x:(W-1)/2,y})),caches=[],pipes=[];
    for(let [x,y,cache] of (map===4?[[5,6,1],[7,2,1],[3,3,0]]:map===5?[[4,5,1],[8,6,1],[4,9,0]]:map===6?[[5,6,1],[9,2,1],[3,7,0]]:map===3?[[4,6,1],[9,1,1],[4,10,0]]:[[4,6,1],[8,5,1],[6,11,1],[7,8,0]])){
      const free=(i,j)=>open(i,j)&&![...caches,...pipes,...nodes,...units].some(p=>p.x===i&&p.y===j);
      const choices=[];
      for(let i=3;i<(W-1)/2;i++)for(let j=0;j<H;j++)if(free(i,j)&&free(W-1-i,H-1-j))choices.push({x:i,y:j});
      const home={x:x+1,y},p=choices.sort((a,b)=>man(a,home)-man(b,home))[0];
      (cache?caches:pipes).push({...p,used:false},{x:W-1-p.x,y:H-1-p.y,used:false});
    }
    return {tiles,coverHP,units,style,mission,picks,goal:{x:W-2,y:6},team:0,tickets:3,turn:1,mode,map,rule,nodes,score:[0,0],seed:seed>>>0,winner:null,mines:[],sentries:[],nextObjectId:1,caches,pipes,log:['Blue squad lands at '+maps[map]+'.'],events:[]}
  }
  function restoreBoard(s){
    if(s?.tiles?.length!==H||!s.tiles.every(r=>r.length===s.tiles[0].length))return false;
    if(s.tiles[0].length===W)return true;
    if(s.tiles[0].length!==W-2)return false;
    // Preserve old battles exactly. The extra coast is water until a new match.
    for(const row of s.tiles){row.unshift('water');row.push('water')}
    for(const row of s.coverHP){row.unshift(0);row.push(0)}
    for(const p of [s.goal,...s.nodes,...s.caches,...s.pipes,...s.units,...s.mines,...s.sentries])p.x++;
    s.events=[];
    return true;
  }
  function gateExit(s,p){
    const i=s.pipes.findIndex(q=>!man(p,q));
    return i<0?null:s.pipes[1-i];
  }
  const coord=p=>String.fromCharCode(65+p.x)+(p.y+1);
  function rand(s){
    s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296;
  }
  const alive=s=>s.units.filter(u=>u.hp>0),at=(s,x,y)=>alive(s).find(u=>u.x===x&&u.y===y),terrain=(s,p)=>s.tiles[p.y]?.[p.x],height=(s,p)=>terrain(s,p)==='high'?1.05:terrain(s,p)==='ramp'?.5:0,moveRange=u=>u.honeyActive?0:(u.moveRange??CLASSES[u.c].move);
  function log(s,t){
    s.log.unshift(t);s.log=s.log.slice(0,100);
  }
  function emit(s,event){
    s.events.push(event);
  }
  function winner(s){
    if(s.rule==='boss'&&s.units[3].hp<=0||s.rule==='reach'&&at(s,s.goal.x,s.goal.y)?.team===0){
      s.winner=0;s.tickets=0;return true;
    }
    for(let t=0;t<2;t++)if(!alive(s).some(u=>u.team===t)){
      s.winner=1-t;s.tickets=0;return true;
    }
    return false;
  }
  // A supercover ray includes both cells touched at a corner, avoiding diagonal gaps.
  function ray(a,b){
    let out=[],seen=new Set(),dx=b.x-a.x,dy=b.y-a.y,n=Math.max(Math.abs(dx),Math.abs(dy))*32;for(let i=1;i<n;i++){
      let px=a.x+.5+dx*i/n,py=a.y+.5+dy*i/n,xs=[Math.floor(px)],ys=[Math.floor(py)];if(Math.abs(px-Math.round(px))<1e-8)xs.push(Math.floor(px)-1);if(Math.abs(py-Math.round(py))<1e-8)ys.push(Math.floor(py)-1);for(let x of xs)for(let y of ys){
        let k=key(x,y);if(inside(x,y)&&!seen.has(k)&&k!==key(a.x,a.y)&&k!==key(b.x,b.y)){
          out.push({
            x,y
          }
          );seen.add(k);
        }
      }
    }
    return out;
  }
  function guard(s,u,kind){
    if(s.winner!==null||!u||u.hp<=0||u.team!==s.team)return 'That hero cannot act.';if(!s.tickets)return 'No tickets remain. End your turn.';if(kind==='move'&&u.hasMoved)return 'This hero already moved this turn.';if(kind==='attack'&&u.hasAttacked)return 'Primary and secondary share one attack per turn.';if(kind==='tech'&&u.hasUsedTech)return 'This hero already used a technique this turn.';return null;
  }
  function label(u){return u.title||CLASSES[u.c].name}
  function guarded(a,t){
    if(!t?.facing)return false;
    const dx=a.x-t.x,dy=a.y-t.y,[x,y]=t.facing;
    return dx*x+dy*y>Math.abs(dx*y-dy*x);
  }
  function weapon(s,u,slot='primary'){
    if(u.forge&&slot==='primary')return new Weapon('Magma blast','arc',u.enraged?9:8,u.enraged?48:36,0,'push');
    if(u.minion)return slot==='primary'?new Weapon('Cinder','direct',5,19):null;
    return CLASSES[u.c][slot];
  }
  function aim(s,a,target,slot='primary',options={
  }
  ){
    let w=a&&weapon(s,a,slot);if(!a||!target||!w)return {
      valid:false,hit:0,reason:'Choose a target.'
    }
    ;if(!inside(target.x,target.y))return {
      valid:false,hit:0,reason:'Outside the arena.'
    }
    ;let t=target.id!==undefined?target:at(s,target.x,target.y);if(t&&t.hp<=0)return {
      valid:false,hit:0,reason:'That unit was eliminated.'
    }
    ;let tile=terrain(s,target),isCover=['half','full'].includes(tile),line=ray(a,target),range=w.type==='melee'?man(a,target):dist(a,target);if(range>w.range+.001||range===0&&w.type!=='arc'&&w.type!=='mine'&&w.type!=='sentry')return {
      valid:false,hit:0,reason:'Out of range.'
    }
    ;if(slot==='primary'&&a.c===2&&a.hasMoved&&!options.reaction)return {
      valid:false,hit:0,reason:'Echo cannot fire after moving.'
    }
    ;if(sameTeamTarget(t,a)&&!['arc','cone','melee'].includes(w.type))return {
      valid:false,hit:0,reason:'Choose an enemy.'
    }
    ;if(w.type==='sentry'&&!DIR.some(([x,y])=>walkable(s,{x:a.x+x,y:a.y+y})))return {valid:false,reason:'No open tile beside Fuse.'};if(w.type==='sentry')return {
      valid:true,hit:100,damage:w.damage,w
    }
    ;if(w.type==='mine'){
      let occupied=t||tile==='water'||isCover||s.mines.some(m=>m.x===target.x&&m.y===target.y);return occupied?{
        valid:false,hit:0,reason:'Place the mine on an empty, walkable tile.'
      }
      :{
        valid:true,hit:100,damage:w.damage,w
      }
      ;
    }
    if(t?.cloak&&['direct','cone'].includes(w.type))return {
      valid:false,hit:0,reason:'Cloaked: cannot target with a direct weapon.'
    }
    ;if(w.type==='direct'&&!options.airborne&&line.some(p=>terrain(s,p)==='full'))return {
      valid:false,hit:0,reason:'Full cover blocks the ray.'
    }
    ;if(!t&&!isCover&&!['arc','cone','melee'].includes(w.type))return {
      valid:false,hit:0,reason:'Choose an enemy or destructible cover.'
    }
    ;if(w.type==='direct'&&isCover&&a.c!==2)return {
      valid:false,hit:0,reason:'Use a heavy weapon or precision rifle to break cover.'
    }
    ;let frontal=w.type==='direct'&&guarded(a,t),elevated=height(s,a)>height(s,target),half=frontal||(!options.airborne&&!elevated&&w.type==='direct'&&line.some(p=>terrain(s,p)==='half'&&man(p,target)<=1)),adjacentCover=t&&DIR.some(([dx,dy])=>['half','full'].includes(s.tiles[t.y+dy]?.[t.x+dx])),flanked=!!t&&(!!adjacentCover||!!t.facing)&&!half&&!line.some(p=>terrain(s,p)==='full');let base=Math.round(w.damage*(height(s,a)>=1?1.2:1)*(half?.5:1));let coneBlocked=!!t&&w.type==='cone'&&line.some(p=>terrain(s,p)==='full'&&s.coverHP[p.y][p.x]>base);return {
      valid:true,hit:coneBlocked?0:half?50:100,damage:coneBlocked?0:base,baseDamage:base,cover:half,frontal,flanked,elevated,w,line,critChance:.2+(flanked?.25:0)
    }
    ;
  }
  function sameTeamTarget(t,a){
    return t&&t.id!==a.id&&t.team===a.team;
  }
  function damage(s,u,n,kind='hit',source=null,detail=''){
    if(u.hp<=0)return 0;if(u.charges>0){
      u.charges--;emit(s,{
        type:'absorb',id:u.id,x:u.x,y:u.y,n:0,charges:u.charges
      }
      );log(s,label(u)+' absorbs a hit ('+u.charges+' aegis charges left).');return 0;
    }
    const actual=Math.min(u.hp,Math.round(n*(1-u.shield)));
    u.hp-=actual;
    const actor=source?.owner!==undefined?s.units[source.owner]:source?.team!==undefined?source:null;
    if(actor&&actor.team!==u.team)actor.dealt=(actor.dealt||0)+actual;
    log(s,(actor?label(actor)+' → ':'')+label(u)+' −'+actual+' HP · '+(detail||kind)+(u.hp?'':' · KO'));
    if(u.forge&&u.hp>0&&u.hp<=u.max/2&&!u.enraged){
      u.enraged=true;emit(s,{type:'enrage',id:u.id,x:u.x,y:u.y});
      log(s,'Forge King enraged! Magma blast now deals 48 damage at range 9.');
    }
    emit(s,{
      type:kind,id:u.id,x:u.x,y:u.y,n:actual,shield:u.shield
    }
    );if(u.hp===0){
      u.watch=false;u.cloak=false;emit(s,{
        type:'death',id:u.id,x:u.x,y:u.y
      }
      );log(s,label(u)+' was eliminated.');
    }
    return actual;
  }
  function coverDamage(s,p,n){
    let hp=s.coverHP[p.y]?.[p.x];if(!hp)return;let material=terrain(s,p);s.coverHP[p.y][p.x]=Math.max(0,hp-n);emit(s,{
      type:s.coverHP[p.y][p.x]?'coverHit':'coverBreak',x:p.x,y:p.y,n:Math.min(n,hp),material
    }
    );if(!s.coverHP[p.y][p.x]){
      s.tiles[p.y][p.x]='open';log(s,(material==='half'?'Crate':'Full cover')+' destroyed at '+String.fromCharCode(65+p.x)+(p.y+1)+'.');
    }
  }
  function shield(s,u,{
    reduction=0,charges=0
  }
  ={
  }
  ){
    u.shield=Math.max(u.shield,reduction);u.charges+=charges;emit(s,{
      type:'shield',id:u.id,x:u.x,y:u.y,n:charges
    }
    );
  }
  function mineCheck(s,mover){
    if(mover.hp<=0)return;let triggered=s.mines.filter(m=>m.team!==mover.team&&man(m,mover)<=1);for(let mine of triggered){
      if(!s.mines.includes(mine))continue;s.mines=s.mines.filter(m=>m!==mine);blast(s,mine,45,'mine',null,false);log(s,'Proximity mine detonates for 45 damage and Honey.');
    }
  }
  function reaction(s,mover,options={
  }
  ){
    if(mover.hp<=0||mover.cloak)return;for(let w of alive(s).filter(u=>u.watch&&u.team!==mover.team&&(options.force||u.team!==s.team))){
      let info=aim(s,w,mover,'primary',{
        reaction:true,airborne:options.airborne
      }
      );if(info.valid){
        w.watch=false;emit(s,{
          type:'reaction',id:w.id,x:w.x,y:w.y,target:{
            x:mover.x,y:mover.y
          }
          ,airborne:options.airborne
        }
        );damage(s,mover,info.damage,'watch',w,'Hero Sight');if(mover.hp<=0)break;
      }
    }
  }
  function walkable(s,p){
    return inside(p.x,p.y)&&!['half','full','water'].includes(terrain(s,p))&&!at(s,p.x,p.y);
  }
  function displacement(s,u,source,type){
    if(u.hp<=0)return;let start={
      x:u.x,y:u.y
    }
    ,dx=Math.sign(u.x-source.x),dy=Math.sign(u.y-source.y);if(!dx&&!dy)dx=1;if(Math.abs(u.x-source.x)>=Math.abs(u.y-source.y))dy=0;else dx=0;let path=[];if(type==='bounce'){
      let preferred={
        x:u.x+dx*2,y:u.y+dy*2
      }
      ,choices=[preferred,...DIR.map(([x,y])=>({
        x:u.x+x*2,y:u.y+y*2
      }
      ))].filter(p=>walkable(s,p));let landing=choices.find(p=>!DIR.some(([x,y])=>['half','full'].includes(s.tiles[p.y+y]?.[p.x+x])))||choices[0];reaction(s,u,{
        airborne:true,force:true
      }
      );if(landing&&u.hp>0){
        u.x=landing.x;u.y=landing.y;path.push(landing);mineCheck(s,u);
      }
      else if(u.hp>0)damage(s,u,15,'collision',source);
    }
    else {
      for(let i=0;i<2;i++){
        let p={
          x:u.x+dx,y:u.y+dy
        }
        ;if(!walkable(s,p)){
          damage(s,u,15,'collision',source);log(s,'Collision: '+label(u)+' takes 15 damage.');break;
        }
        u.x=p.x;u.y=p.y;path.push(p);reaction(s,u);mineCheck(s,u);if(u.hp<=0)break;
      }
    }
    emit(s,{
      type,id:u.id,start,end:{
        x:u.x,y:u.y
      }
      ,path,x:u.x,y:u.y
    }
    );
  }
  function statusEffect(s,u,source,type){
    if(u.hp<=0)return;if(type==='push'||type==='bounce'){
      displacement(s,u,source,type);return;
    }
    if(type==='honey'){
      u.honeyPending=true;emit(s,{
        type:'honey',id:u.id,x:u.x,y:u.y
      }
      );log(s,label(u)+' is stuck: no movement or jumps next turn.');
    }
    if(type==='burn'){
      u.burn=true;damage(s,u,15,'burn',source);let start={
        x:u.x,y:u.y
      }
      ,path=[];for(let i=0;i<2&&u.hp>0;i++){
        let options=DIR.map(([dx,dy])=>({
          x:u.x+dx,y:u.y+dy
        }
        )).filter(p=>walkable(s,p));if(!options.length)break;let p=options[Math.floor(rand(s)*options.length)];u.x=p.x;u.y=p.y;path.push(p);reaction(s,u);mineCheck(s,u);
      }
      emit(s,{
        type:'burnRun',id:u.id,start,end:{
          x:u.x,y:u.y
        }
        ,path
      }
      );log(s,label(u)+' burns for 15 and runs involuntarily.');
    }
  }
  function moves(s,u){
    let range=moveRange(u);if(!range||u.hasMoved||u.hp<=0)return new Map();let queue=[{
      x:u.x,y:u.y,jump:false,pass:false,path:[],cost:0
    }
    ],seen=new Map(),out=new Map();while(queue.length){
      let p=queue.shift();for(let [dx,dy] of DIR){
        let x=p.x+dx,y=p.y+dy,cost=p.cost+1;if(!inside(x,y)||cost>range+(p.jump?3:0))continue;let tile=s.tiles[y][x],occupant=at(s,x,y),jump=p.jump,pass=p.pass;if(tile==='full'||tile==='water'&&!jump)continue;if(occupant&&occupant.id!==u.id){
          if(occupant.team===u.team)jump=true;else{
            if(+pass>=(u.c===5?2:1))continue;pass=+pass+1;
          }
        }
        if(tile==='half'&&!jump)continue;if(tile==='high'&&height(s,p)<1&&terrain(s,p)!=='ramp'&&!jump)continue;if(cost>range+(jump?3:0))continue;let k=key(x,y)+':'+jump+':'+pass;if(seen.has(k)&&seen.get(k)<=cost)continue;seen.set(k,cost);let step={
          x,y,jump,ally:occupant&&occupant.team===u.team&&occupant.id!==u.id?occupant.id:null,enemy:occupant&&occupant.team!==u.team?occupant.id:null
        }
        ,next={
          x,y,jump,pass,path:[...p.path,step],cost
        }
        ;queue.push(next);if(!occupant&&tile!=='half'&&tile!=='water'){
          let old=out.get(key(x,y));if(!old||cost<old.cost||(cost===old.cost&&jump&&!old.jump))out.set(key(x,y),next);
        }
      }
    }
    out.delete(key(u.x,u.y));return out;
  }
  function pickup(s,u){
    let cache=s.caches.find(p=>!p.used&&p.x===u.x&&p.y===u.y);if(cache){
      cache.used=true;shield(s,u,{
        charges:2
      }
      );log(s,label(u)+' collects Aegis: the next 2 hits are absorbed.');
    }
  }
  function move(s,id,x,y){
    let u=s.units.find(u=>u.id===id),reason=guard(s,u,'move');if(reason)return {
      ok:false,reason
    }
    ;if(u.honeyActive)return {
      ok:false,reason:'Honey prevents moving and jumping this turn.'
    }
    ;let route=moves(s,u).get(key(x,y));if(!route)return {
      ok:false,reason:'That tile is unreachable.'
    }
    ;s.events=[];s.tickets--;u.hasMoved=true;let start={
      x:u.x,y:u.y
    }
    ,dashed=false,dashTarget=null,traversed=[],struck=new Set();for(let p of route.path){
      if(u.hp<=0)break;let e=alive(s).find(t=>t.team!==u.team&&!struck.has(t.id)&&(t.id===p.enemy||man(t,p)<=1));if(e&&struck.size<(u.c===5?2:1)){struck.add(e.id);
        dashTarget=e.id;let blocked=e.charges>0;damage(s,e,u.minion?12:CLASSES[u.c].dash,'dash',u);if(!blocked&&u.c===3&&e.hp>0)statusEffect(s,e,u,'bounce');dashed=true;
      }
      u.x=p.x;u.y=p.y;traversed.push(p);pickup(s,u);reaction(s,u);mineCheck(s,u);
    }
    if(u.hp>0){
      u.x=x;u.y=y;const exit=gateExit(s,u);if(exit){
        if(!at(s,exit.x,exit.y)){
          u.x=exit.x;u.y=exit.y;traversed.push({
            ...exit,warp:true,jump:true
          }
          );emit(s,{
            type:'warp',id:u.id,start:{
              x,y
            }
            ,end:{
              ...exit
            }
          }
          );reaction(s,u);mineCheck(s,u);
        }
      }
      pickup(s,u);
    }
    if(u.hp>0&&alive(s).some(v=>v.id!==u.id&&v.x===u.x&&v.y===u.y)){
      let safe=[...traversed].reverse().find(p=>!['half','full','water'].includes(terrain(s,p))&&!alive(s).some(v=>v.id!==u.id&&v.x===p.x&&v.y===p.y))||start;u.x=safe.x;u.y=safe.y;let stop=traversed.findLastIndex(p=>p.x===safe.x&&p.y===safe.y);if(stop>=0)traversed=traversed.slice(0,stop+1);log(s,'The landing changed after a displacement; the mover stops on the last clear tile.');
    }
    if(u.facing){
      const foe=alive(s).filter(t=>t.team!==u.team).sort((a,b)=>dist(u,a)-dist(u,b))[0];
      if(foe)u.facing=Math.abs(foe.x-u.x)>=Math.abs(foe.y-u.y)?[Math.sign(foe.x-u.x),0]:[0,Math.sign(foe.y-u.y)];
    }
    const spring=traversed.find(p=>p.ally!=null),warp=traversed.find(p=>p.warp);
    log(s,(u.team?'Coral':'Blue')+' · '+label(u)+' '+coord(start)+' → '+coord(u)+
      (spring?' · jump via '+label(s.units[spring.ally])+' (+3)':'')+
      (warp?' · tunnel '+coord({x,y})+' → '+coord(warp):''));
    winner(s);return {
      ok:true,kind:'move',id,start,end:{
        x:u.x,y:u.y
      }
      ,path:traversed,jump:route.jump,dashed,dashTarget,events:s.events
    }
    ;
  }
  function coneCells(s,a,target){
    let dx=target.x-a.x,dy=target.y-a.y,length=Math.hypot(dx,dy),out=[];if(!length)return out;for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      let vx=x-a.x,vy=y-a.y,d=Math.hypot(vx,vy);if(d>.01&&d<=4.001&&(vx*dx+vy*dy)/(d*length)>=Math.SQRT1_2-1e-6)out.push({
        x,y
      }
      );
    }
    return out;
  }
  function blast(s,center,amount,type,source,critical){
    let cells=[];for(let y=center.y-1;y<=center.y+1;y++)for(let x=center.x-1;x<=center.x+1;x++)if(inside(x,y))cells.push({
      x,y
    }
    );for(let p of cells)coverDamage(s,p,amount);let victims=alive(s).filter(u=>Math.abs(u.x-center.x)<=1&&Math.abs(u.y-center.y)<=1);for(let u of victims){
      let blocked=u.charges>0;damage(s,u,amount,type==='mine'?'mine':'blast',source||center);let effect=type==='mine'?'honey':type==='sentry'?'burn':type==='grenade'?'push':null;if(effect&&!blocked)statusEffect(s,u,source||center,effect);
    }
    emit(s,{
      type:'explosion',x:center.x,y:center.y,n:amount,critical
    }
    );return cells;
  }
  function sentryStep(s,bomb){
    let enemies=alive(s).filter(u=>u.team!==bomb.team);if(!enemies.length)return;let queue=[{
      x:bomb.x,y:bomb.y,path:[]
    }
    ],seen=new Set([key(bomb.x,bomb.y)]),best=queue[0],near=p=>Math.min(...enemies.map(e=>man(e,p)));while(queue.length){
      let p=queue.shift();if(near(p)<near(best))best=p;if(near(p)<=1){
        best=p;break;
      }
      if(p.path.length>=32)continue;for(let [dx,dy] of DIR){
        let v={
          x:p.x+dx,y:p.y+dy
        }
        ;if(!walkable(s,v)||seen.has(key(v.x,v.y)))continue;seen.add(key(v.x,v.y));queue.push({
          ...v,path:[...p.path,v]
        }
        );
      }
    }
    let start={
      x:bomb.x,y:bomb.y
    }
    ;if(best.path.length>8)best={...best.path[7],path:best.path.slice(0,8)};
    bomb.x=best.x;bomb.y=best.y;emit(s,{
      type:'sentryMove',objectId:bomb.id,team:bomb.team,start,path:best.path,end:{
        x:bomb.x,y:bomb.y
      }
    }
    );if(near(bomb)<=1){
      blast(s,bomb,50,'sentry',bomb,false);s.sentries=s.sentries.filter(v=>v.id!==bomb.id);log(s,'Sentry bomb detonates for 50 damage.');
    }
  }
  function attack(s,id,target,slot='primary'){
    let a=s.units.find(u=>u.id===id),reason=guard(s,a,'attack');if(reason)return {
      ok:false,reason
    }
    ;let w=weapon(s,a,slot);if(!w)return {
      ok:false,reason:'No secondary weapon.'
    }
    ;if(a.cooldowns[slot])return {
      ok:false,reason:w.name+' is on cooldown.'
    }
    ;if(typeof target==='number')target=s.units.find(u=>u.id===target);if(w.type==='sentry')target={
      x:a.x,y:a.y
    }
    ;let info=aim(s,a,target,slot);if(!info.valid)return {
      ok:false,reason:info.reason
    }
    ;s.events=[];s.tickets--;a.hasAttacked=true;a.cloak=false;a.cooldowns[slot]=w.cooldown;let start={
      x:a.x,y:a.y
    }
    ,center={
      x:target.x,y:target.y
    }
    ,critical=rand(s)<(info.critChance||.2),amount=Math.round((w.type==='cone'?info.baseDamage:info.damage)*(critical?1.25:1)),cells=[];
    if(w.type==='mine'){
      s.mines.push({
        id:s.nextObjectId++,team:a.team,owner:a.id,...center
      }
      );emit(s,{
        type:'mineDeploy',id:a.id,x:center.x,y:center.y
      }
      );log(s,label(a)+' deploys a proximity mine.');
    }
    else if(w.type==='sentry'){
      let options=DIR.map(([dx,dy])=>({
        x:a.x+dx,y:a.y+dy
      }
      )).filter(p=>walkable(s,p));if(!options.length){
        s.tickets++;a.hasAttacked=false;a.cooldowns[slot]=0;return {
          ok:false,reason:'No free adjacent tile to deploy the sentry.'
        }
        ;
      }
      let bomb={
        id:s.nextObjectId++,team:a.team,owner:a.id,...options[0]
      }
      ;s.sentries.push(bomb);log(s,'Fuse deploys a sentry bomb (8-tile pursuit / 50 area damage).');sentryStep(s,bomb);
    }
    else if(w.type==='arc'){
      cells=blast(s,center,amount,'grenade',a,critical);log(s,label(a)+' launches a '+amount+' damage grenade'+(critical?' — CRIT!':'.'));
    }
    else if(w.type==='melee'){
      for(let y=center.y-1;y<=center.y+1;y++)for(let x=center.x-1;x<=center.x+1;x++)if(inside(x,y)){
        let p={
          x,y
        }
        ;cells.push(p);coverDamage(s,p,Infinity);
      }
      for(let u of alive(s).filter(u=>u.id!==a.id&&Math.abs(u.x-center.x)<=1&&Math.abs(u.y-center.y)<=1)){
        let blocked=u.charges>0;damage(s,u,amount,'hammer',a);if(!blocked)statusEffect(s,u,a,'bounce');
      }
      emit(s,{
        type:'impact',x:center.x,y:center.y
      }
      );log(s,label(a)+' swings the hammer for '+amount+' area damage.');
    }
    else if(w.type==='cone'){
      cells=coneCells(s,a,center);for(let p of cells)coverDamage(s,p,amount);for(let u of alive(s).filter(u=>cells.some(p=>p.x===u.x&&p.y===u.y))){
        if(ray(a,u).some(p=>terrain(s,p)==='full'))continue;let half=height(s,a)<=height(s,u)&&ray(a,u).some(p=>terrain(s,p)==='half'&&man(p,u)<=1);let blocked=u.charges>0;damage(s,u,Math.round(amount*(half?.5:1)),'shotgun',a);if(critical&&!blocked)statusEffect(s,u,a,'push');
      }
      log(s,'Bastion fires a '+amount+' damage cone'+(critical?' — CRIT!':'.'));
    }
    else {
      let t=at(s,center.x,center.y);if(t){
        let blocked=t.charges>0;damage(s,t,amount,'hit',a,w.name+(info.frontal?' · frontal guard':info.cover?' · half cover':info.flanked?' · FLANKED':'')+(critical?' · CRIT':''));if(critical&&!blocked)statusEffect(s,t,a,w.status);
      }
      else{
        coverDamage(s,center,amount);log(s,'Echo targets cover for '+amount+' damage.');
      }
    }
    if(critical&&!['mine','sentry'].includes(w.type))emit(s,{
      type:'critical',x:center.x,y:center.y
    }
    );winner(s);return {
      ok:true,kind:'attack',id,start,target:center,slot,trajectory:w.type,damage:amount,critical,cells,events:s.events
    }
    ;
  }
  function technique(s,id,target=id,index=0){
    let u=s.units.find(u=>u.id===id),reason=guard(s,u,'tech');if(reason)return {
      ok:false,reason
    }
    ;let tech=CLASSES[u.c].techs[index];if(!tech)return {
      ok:false,reason:'No technique.'
    }
    ;let timer='tech'+index;if(u.cooldowns[timer])return {
      ok:false,reason:tech.name+' is on cooldown.'
    }
    ;let t=typeof target==='number'?s.units.find(u=>u.id===target):at(s,target.x,target.y);if(tech.kind==='heal'&&(!t||t.hp<=0||t.team!==u.team||dist(u,t)>3.001||t.hp===t.max))return {
      ok:false,reason:'Choose a wounded ally within 3 tiles, or self.'
    }
    ;if(tech.kind==='magnet'&&!alive(s).some(e=>e.team!==u.team&&dist(u,e)<=5))return {
      ok:false,reason:'No enemies in the 5-tile magnet radius.'
    }
    ;const care=alive(s).filter(a=>a.team===u.team&&dist(a,u)<=3&&(a.hp<a.max||a.honeyActive||a.honeyPending));
    if(tech.kind==='bloom'&&!care.length)return {ok:false,reason:'No wounded or stuck allies within 3 tiles.'};
    if(tech.kind==='rush'&&(u.hasMoved||u.honeyActive))return {ok:false,reason:'Use Slipstream before moving, while free of Honey.'};
    s.events=[];s.tickets--;u.hasUsedTech=true;u.cooldowns[timer]=tech.cooldown;
    if(tech.kind==='rush'){
      u.moveRange+=2;u.rush=true;shield(s,u,{charges:1});log(s,'Zip gains 2 movement and one hit of protection.');
    }
    if(tech.kind==='bloom'){
      let total=0;
      for(const a of care){
        let n=Math.min(45,a.max-a.hp);a.hp+=n;total+=n;
        a.honeyActive=a.honeyPending=false;a.moveRange=a.baseMoveRange+(a.rush?2:0);
        emit(s,{type:'heal',id:a.id,x:a.x,y:a.y,n});
      }
      log(s,'Bloom restores '+total+' HP across '+care.length+' heroes.');
    }
    if(tech.kind==='watch'){
      u.watch=true;log(s,'Atlas arms Hero Sight.');
    }
    if(tech.kind==='cloak'){
      u.cloak=true;log(s,'Echo disappears into a holographic cloak.');
    }
    if(tech.kind==='heal'){
      let n=Math.min(50,t.max-t.hp);t.hp+=n;emit(s,{
        type:'heal',id:t.id,x:t.x,y:t.y,n
      }
      );log(s,'Bastion restores '+n+' HP to '+label(t)+'.');
    }
    if(tech.kind==='barrier'){
      for(let t of alive(s).filter(t=>t.team===u.team&&man(t,u)<=1))shield(s,t,{
        reduction:.5
      }
      );log(s,'Energy Barrier: 50% reduction for self and adjacent allies.');
    }
    if(tech.kind==='magnet'){
      for(let e of alive(s).filter(e=>e.team!==u.team&&dist(u,e)<=5)){
        let start={
          x:e.x,y:e.y
        }
        ,path=[];for(let i=0;i<2;i++){
          let choices=DIR.map(([dx,dy])=>({
            x:e.x+dx,y:e.y+dy
          }
          )).filter(p=>walkable(s,p)&&man(p,u)<man(e,u)).sort((a,b)=>dist(a,u)-dist(b,u));if(!choices.length)break;e.x=choices[0].x;e.y=choices[0].y;path.push(choices[0]);reaction(s,e);mineCheck(s,e);if(e.hp<=0)break;
        }
        emit(s,{
          type:'pull',id:e.id,start,end:{
            x:e.x,y:e.y
          }
          ,path
        }
        );
      }
      emit(s,{
        type:'magnet',id:u.id,x:u.x,y:u.y
      }
      );log(s,'Magnet Pulse pulls nearby enemies up to 2 tiles.');
    }
    emit(s,{
      type:tech.kind,id:u.id,x:u.x,y:u.y
    }
    );winner(s);return {
      ok:true,kind:'tech',id,tech:tech.kind,events:s.events
    }
    ;
  }
  // Estimate primary attacks from current positions, before any enemy movement.
  // Use the combat ray and elevation checks without spending tickets or rolling crits.
  function exposure(s,p,team=s.team,only=null){
    if(!inside(p.x,p.y)||['water','half','full'].includes(terrain(s,p)))return [];
    const target={x:p.x,y:p.y,id:-1,hp:1,team};
    const hits=[];
    for(const rival of s.units){
      if(!rival.hp||rival.team===team||only!==null&&rival.id!==only||man(p,rival)===0)continue;
      const w=weapon(s,rival);
      if(dist(rival,p)>w.range+.001)continue;
      const info=aim(s,{...rival,hasMoved:false},target);
      if(!info.valid||!info.hit)continue;
      let damage=info.damage,cover=info.cover;
      if(w.type==='cone'){
        // A cone destroys damaged cover in its footprint before applying damage.
        if(info.line.some(q=>terrain(s,q)==='full'&&s.coverHP[q.y][q.x]>damage))continue;
        cover=height(s,rival)<=height(s,p)&&info.line.some(q=>terrain(s,q)==='half'&&man(p,q)===1&&s.coverHP[q.y][q.x]>damage);
        if(cover)damage=Math.round(damage/2);
      }
      hits.push({id:rival.id,name:CLASSES[rival.c].name,cover,damage});
    }
    return hits;
  }
  const BLITZ_ROUNDS=6;
  function vitality(s,team){
    const squad=s.units.filter(u=>u.team===team);
    const sum=k=>squad.reduce((total,u)=>total+Math.max(0,u[k]),0);
    return Math.round(1000*sum('hp')/sum('max'))/10;
  }
  function draftTeams(picks){
    if(picks.length>6||new Set(picks).size!==picks.length||picks.some(k=>!Number.isInteger(k)||!CLASSES[k]))throw Error('Invalid draft');
    return [0,1].map(t=>picks.filter((_,i)=>i%2===t));
  }
  function autoDraft(picks){
    const out=picks.slice(),teams=draftTeams(out);
    // Try to split the two healers and two longest ranged heroes.
    for(let i=out.length;i<6;i++){
      const squad=teams[i%2],free=CLASSES.map((_,k)=>k).filter(k=>!out.includes(k));
      const role=k=>[[3,4],[0,2],[1,5]].findIndex(pair=>pair.includes(k));
      const best=free.filter(k=>!squad.some(j=>role(k)===role(j)));
      const pool=best.length?best:free,k=pool[Math.floor(Math.random()*pool.length)];
      squad.push(k);out.push(k);
    }
    return out;
  }
  function scoring(s,n,team){
    return at(s,n.x,n.y)?.team===team&&!alive(s).some(v=>v.team!==team&&man(v,n)<=1);
  }
  function summon(s){
    const boss=s.units[3];
    if(!boss?.forge||!boss.hp||s.team!==1||boss.summons>=3)return;
    if(s.turn<4+boss.summons*(boss.enraged?4:6))return;
    if(alive(s).filter(u=>u.minion).length>=2)return;
    const p=DIR.map(([x,y])=>({x:boss.x+x,y:boss.y+y})).find(q=>walkable(s,q)&&terrain(s,q)==='open');
    if(!p)return;
    const spark=new Unit(s.units.length,1,5,p.x,p.y);
    Object.assign(spark,{title:'Spark '+(++boss.summons),minion:true,max:54,hp:54,baseMoveRange:5,moveRange:5});
    s.units.push(spark);emit(s,{type:'summon',id:spark.id,...p});log(s,'Forge King calls '+spark.title+' into battle.');
  }
  function end(s){
    if(s.winner!==null)return {
      ok:false
    }
    ;s.events=[];
    if(s.map===5){
      for(const u of alive(s))if(u.team===s.team&&terrain(s,u)==='lava'){
        u.burn=true;damage(s,u,25,'lava');
      }
      if(winner(s))return {ok:true,kind:'turn',events:s.events}
    }
    if(s.rule==='blitz'&&s.turn>=BLITZ_ROUNDS*2){
      const a=vitality(s,0),b=vitality(s,1);
      s.winner=a===b?-1:a>b?0:1;
      s.tickets=0;
      log(s,'Blitz complete · Blue '+a+'% · Coral '+b+'%');
      return {ok:true,kind:'turn',events:s.events}
    }
    if(s.rule==='reach'&&s.team===0&&s.turn>=11){
      s.winner=1;s.tickets=0;return {ok:true,kind:'turn',events:s.events}
    }
    if(s.rule==='relay'){
      if(s.turn%2===0)for(const team of [0,1]){
        const held=s.nodes.filter(n=>scoring(s,n,team)).length;
        s.score[team]+=held;
        if(held)log(s,(team?'Coral':'Blue')+' scored '+held+' relay point'+(held===1?'':'s')+'.');
      }
      if(s.turn%2===0&&!s.overtime&&s.score[0]===s.score[1]&&s.score[0]>=12){
        s.overtime=true;s.nodes=[{x:(W-1)/2,y:6}];log(s,'Overtime! Only the middle beacon scores.');
      }
      if(s.turn%2===0&&Math.max(...s.score)>=12&&s.score[0]!==s.score[1]){s.tickets=0;s.winner=s.score[0]>s.score[1]?0:1;s.events=[];return {ok:true,kind:'turn',events:s.events}}
    }
    s.team=1-s.team;s.turn++;s.tickets=3;summon(s);for(let u of alive(s).filter(u=>u.team===s.team)){
      u.hasMoved=false;u.hasAttacked=false;u.hasUsedTech=false;for(let k of Object.keys(u.cooldowns))u.cooldowns[k]=Math.max(0,u.cooldowns[k]-1);u.watch=false;u.shield=0;u.cloak=false;u.burn=false;u.honeyActive=u.honeyPending;u.honeyPending=false;u.rush=false;u.moveRange=u.honeyActive?0:u.baseMoveRange;
    }
    for(let bomb of [...s.sentries].filter(b=>b.team===s.team))sentryStep(s,bomb);winner(s);log(s,(s.team?'Coral':'Blue')+' squad begins turn '+s.turn+'.');return {
      ok:true,kind:'turn',events:s.events
    }
    ;
  }

  function pathField(s,goals) {
    const table=new Map(),queue=[...goals];
    for(const p of queue)table.set(key(p.x,p.y),0);
    for(let i=0;i<queue.length;i++){
      const p=queue[i],cost=table.get(key(p.x,p.y))+1;
      for(const [dx,dy] of DIR){
        const q={x:p.x+dx,y:p.y+dy},k=key(q.x,q.y);
        if(!inside(q.x,q.y)||table.has(k)||['full','half','water'].includes(terrain(s,q)))continue;
        if(terrain(s,p)==='high'&&height(s,q)===0)continue;
        table.set(k,cost);queue.push(q);
      }
    }
    return p=>table.get(key(p.x,p.y))??50;
  }
  // Difficulty changes information evaluated, never health, damage, range or tickets.
  function ai(s,skill=s.team===1?s.style:1){
    const advanced=skill>=2,expert=skill>=3,master=skill>=4;
    const danger=new Map();
    function incoming(p){
      const k=key(p.x,p.y);
      if(!danger.has(k))danger.set(k,exposure(s,p).reduce((sum,v)=>sum+v.damage,0));
      return danger.get(k)
    }
    if(s.winner!==null||!s.tickets)return null;let allies=alive(s).filter(u=>u.team===s.team),enemies=alive(s).filter(u=>u.team!==s.team),out=[],pursue=pathField(s,enemies);for(let u of allies){
      let c=CLASSES[u.c];if(!u.hasUsedTech&&!u.minion){
        if(u.c===4&&!u.cooldowns.tech0){
          const recovery=allies.filter(v=>dist(u,v)<=3).reduce((n,v)=>n+Math.min(45,v.max-v.hp)+(v.honeyActive?35:0),0);
          if(recovery>=20)out.push({kind:'tech',id:u.id,index:0,score:recovery*1.3});
        }
        if(u.c===5&&!u.hasMoved&&!u.honeyActive&&!u.cooldowns.tech0&&s.tickets>=2)out.push({kind:'tech',id:u.id,index:0,score:33});
        if(u.c===3&&!u.cooldowns.tech1)for(let t of allies.filter(t=>dist(u,t)<=3&&t.max-t.hp>=35))out.push({
          kind:'tech',id:u.id,target:t.id,index:1,score:45
        }
        );if(u.c===3&&!u.cooldowns.tech0&&enemies.some(e=>dist(u,e)<6))out.push({
          kind:'tech',id:u.id,index:0,score:25
        }
        );if(u.c===0&&!u.cooldowns.tech0)out.push({
          kind:'tech',id:u.id,index:0,score:22
        }
        );if(u.c===2&&!u.cooldowns.tech0&&u.hp<70)out.push({
          kind:'tech',id:u.id,index:0,score:30
        }
        );if(u.c===1&&!u.cooldowns.tech0&&enemies.some(e=>dist(u,e)<=5))out.push({
          kind:'tech',id:u.id,index:0,score:18
        }
        );
      }
      if(!u.hasAttacked){
        for(let slot of ['primary','secondary']){
          let w=weapon(s,u,slot);if(!w||u.cooldowns[slot]||u.c===2&&u.hasMoved&&slot==='primary')continue;if(w.type==='sentry'){
            if(!DIR.some(([dx,dy])=>walkable(s,{x:u.x+dx,y:u.y+dy})))continue;
            out.push({
              kind:'attack',id:u.id,slot,target:{
                x:u.x,y:u.y
              }
              ,score:26
            }
            );continue;
          }
          if(w.type==='mine'){
            let closest=[...enemies].sort((a,b)=>dist(u,a)-dist(u,b))[0];let spots=DIR.map(([dx,dy])=>({
              x:closest.x+dx,y:closest.y+dy
            }
            )).filter(p=>walkable(s,p)&&dist(p,u)<=4&&!s.mines.some(m=>m.x===p.x&&m.y===p.y));if(spots[0])out.push({
              kind:'attack',id:u.id,slot,target:spots[0],score:20
            }
            );continue;
          }
          for(let t of enemies){
            let info=aim(s,u,t,slot);if(!info.valid||info.hit===0)continue;let score=(s.rule==='boss'&&t.boss?55:0)+info.damage*(t.charges?.42:1-t.shield)*(skill===0?.75:1)+(advanced?(1-t.hp/t.max)*28:0)+(s.rule==='relay'&&s.nodes.some(n=>man(t,n)===0)?24:0)+(t.hp<=info.damage?75:0);if(info.flanked&&advanced)score+=9;
            if(expert&&w.type==='arc'&&Math.max(Math.abs(t.x-u.x),Math.abs(t.y-u.y))<=1)score-=65;
            if(u.forge)score+=40;
            if(['arc','melee'].includes(w.type))score+=alive(s).filter(v=>v.id!==t.id&&v.id!==u.id&&Math.abs(v.x-t.x)<=1&&Math.abs(v.y-t.y)<=1).reduce((n,v)=>n+(v.team===u.team?-60:22),0);if(w.type==='cone')score+=alive(s).filter(v=>v.id!==t.id&&coneCells(s,u,t).some(p=>p.x===v.x&&p.y===v.y)).reduce((n,v)=>n+(v.team===u.team?-60:22),0);out.push({
              kind:'attack',id:u.id,target:t.id,slot,score
            }
            );
          }
        }
      }
      if(!u.hasMoved&&!u.honeyActive){
        let before=Math.min(...enemies.map(e=>man(e,u)));
        const goals=s.nodes.filter(n=>at(s,n.x,n.y)?.team!==u.team);
        const distance=pathField(s,goals);
        const onPoint=p=>s.nodes.some(n=>man(n,p)===0);
        for(let entry of moves(s,u).values()){
          const exit=gateExit(s,entry);
          const warp=exit&&(!at(s,exit.x,exit.y)||!man(exit,u));
          const d=warp?{...entry,...exit}:entry;
          let near=Math.min(...enemies.map(e=>man(e,d))),probe={
            ...u,x:d.x,y:d.y
          }
          ,canFire=!u.hasAttacked&&u.c!==2&&enemies.some(e=>aim(s,probe,e).valid),dash=d.path.some(p=>enemies.some(e=>man(e,p)<=1)),score=(s.rule==='relay'? (onPoint(d)?42:onPoint(u)?-40:(distance(u)-distance(d))*4):0)+(before-near)*.6+(pursue(u)-pursue(d))*2.7+(canFire?12:0)+(dash?c.dash*.85:0)+(terrain(s,d)==='high'?7:0)-d.cost*.16+(s.caches.some(p=>!p.used&&p.x===d.x&&p.y===d.y)?15:0);
          if(s.overtime&&onPoint(d))score+=45;
          if(skill===1&&dash)score-=7;
          if(terrain(s,d)==='lava')score-=skill===0?8:36;
          if(terrain(s,u)==='lava')score+=skill===0?10:30;
          if(advanced){
            const risk=incoming(d),oldRisk=incoming(u),canShoot=canFire&&s.tickets>1;
            score+=Math.max(-26,Math.min(25,(oldRisk-risk)*(u.charges?.04:expert?.29:.16)));
            if(u.hp<=risk&&!u.charges)score-=14;
            if(s.mines.some(m=>m.team!==u.team&&entry.path.some(step=>man(m,step)<=1)))score-=48;
            if(canShoot){
              let gain=0;
              for(const e of enemies){
                const shot=aim(s,probe,e);
                if(shot.valid&&shot.hit){
                  gain=Math.max(gain,shot.damage*(shot.flanked?.52:.33)+(shot.damage>=e.hp&&!e.charges?52:0)+(e.boss?15:0));
                }
              }
              score+=gain;
            }
            if(expert){
              if(s.tickets>=2&&canShoot&&risk<=45)score+=6;
              if(near===1&&u.hp<=60&&!dash)score-=14;
              if(s.rule==='relay'&&enemies.some(e=>onPoint(e)&&man(d,e)===1))score+=22;
              if(s.rule==='relay'&&onPoint(d)&&near<=1)score-=14;
              if(enemies.some(e=>e.watch&&entry.path.some(p=>aim(s,e,{...probe,x:p.x,y:p.y},'primary',{reaction:true}).hit>0)))score-=u.charges?0:22;
              if(allies.some(v=>v.id!==u.id&&man(d,v)===1)&&enemies.some(e=>e.c===1))score-=9;
              if(u.c===4&&!u.cooldowns.tech0&&s.tickets>1)score+=allies.filter(v=>v.id!==u.id&&dist(d,v)<=3&&dist(u,v)>3&&v.max-v.hp>=30).length*19;
            }
          }
          out.push({
            kind:'move',id:u.id,x:entry.x,y:entry.y,score:score+(s.rule==='reach'&&u.team===0?(man(u,s.goal)-man(d,s.goal))*18+(man(d,s.goal)===0?500:0):0)+
              (warp&&near<=c.primary.range?9:0)+
              (advanced&&DIR.some(([x,y])=>['full','half'].includes(s.tiles[d.y+y]?.[d.x+x]))?5:0)+
              (advanced&&u.hp<90&&near<3?-9:0)+
              (s.rule==='reach'&&u.team===1?(man(u,s.goal)-man(d,s.goal))*1.65:0)
          }
          );
        }
      }
    }
    out.sort((a,b)=>b.score-a.score);
    if(skill===1&&s.team===1&&out.length>1&&(s.tickets+s.turn)%2===0){
      const choices=out.filter(a=>a.score>0&&a.score>=out[0].score*.45).slice(0,6);
      if(choices.length)return choices[((s.seed>>>5)+s.tickets*17+s.turn*31)%choices.length];
    }
    if(skill===0&&out.length>1){
      const choices=out.filter(v=>v.score>0&&v.score>=out[0].score*.36).slice(0,9);
      if(choices.length)return choices[((s.seed>>>5)+s.tickets*17+s.turn*31)%choices.length];
    }
    if((master||skill===3&&s.tickets>=2)&&out.length){
      // Search a small set of alternatives. Fixed noncritical rolls keep the planner
      // from knowing the actual random result of the player's next encounter.
      const pool=out.slice(0,master?4:2);
      for(const k of (master?['attack','move','tech']:['attack','move'])){
        const q=out.find(v=>v.kind===k);
        if(q&&!pool.includes(q))pool.push(q);
      }
      let best=null,high=-Infinity;
      for(const q of pool){
        const test=JSON.parse(JSON.stringify(s));test.seed=1000;
        const r=q.kind==='move'?move(test,q.id,q.x,q.y):q.kind==='attack'?attack(test,q.id,q.target,q.slot):technique(test,q.id,q.target??q.id,q.index??0);
        if(!r.ok)continue;
        let value=q.score*.63;
        for(const a of s.units){
          const b=test.units[a.id],loss=a.hp-b.hp;
          if(!a.hp)continue;
          value+=(loss+(b.hp===0?90:0))*(a.team===s.team?-1:.64);
        }
        if(test.winner===s.team)return q;
        if(test.winner!==null)value-=500;
        else if(test.tickets){
          const follow=ai(test,2);
          value+=Math.min(95,follow?.score||0)*.57;
        }
        if(value>high){high=value;best=q}
      }
      if(best)return best;
    }
    return out[0]?.score < -25?null:out[0]||null;
  }
  class CombatSystem{
    static aim=aim;static attack=attack;static damage=damage;static damageCover=coverDamage;
  }
  class StatusManager{
    static apply=statusEffect;static grantShield=shield;static reaction=reaction;
  }
  class TurnManager{
    static end=end;static guard=guard;
  }
  return {
    W,H,restoreBoard,gateExit,maps,missions,label,weapon,guarded,scoring,exposure,vitality,BLITZ_ROUNDS,draftTeams,autoDraft,CLASSES,Unit,Weapon,CombatSystem,StatusManager,TurnManager,key,inside,dist,man,create,alive,at,terrain,height,ray,aim,shot:aim,moves,move,attack,technique,end,ai,rand,damage,coverDamage,statusEffect,shield,reaction,coneCells,moveRange
  }
  ;
}
);
