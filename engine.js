(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();else root.Arena=factory();
}
)(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const W=21,H=13,DIR=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>x+','+y,inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),man=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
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
  class Unit{
    constructor(id,team,c,x,y){
      Object.assign(this,{
        id,team,c,x,y,hp:CLASSES[c].hp,max:CLASSES[c].hp,baseMoveRange:CLASSES[c].move,moveRange:CLASSES[c].move,hasMoved:false,hasAttacked:false,hasUsedTech:false,cooldowns:{
          primary:0,secondary:0,tech0:0,tech1:0
        }
        ,watch:false,shield:0,charges:0,cloak:false,honeyActive:false,honeyPending:false,burn:false,power:1,boost:0
      }
      );
    }
  }

  const maps=['Cobalt Cay','Ember Grove','Frostfall'];
  const label=u=>u?.name||CLASSES[u.c].name;
  // Optional per-unit modifiers: {hp, power, move, name, skin, scale, boss}.
  function applyMod(u,m){
    if(!m)return;const base=CLASSES[u.c];
    if(m.hp){u.max=u.hp=Math.round(base.hp*m.hp)}
    if(m.power)u.power=m.power;
    if(m.move){u.baseMoveRange=u.moveRange=base.move+m.move}
    for(const k of ['name','skin','scale'])if(m[k]!==undefined)u[k]=m[k];
    if(m.boss)u.boss=true;
  }
  const BOXES=['ticket','ticket','power','heal','aegis'];
  function create(mode='ai',seed=Date.now(),map=0,rule='elimination',opts={}){
    const tiles=Array.from({length:H},()=>Array(W).fill('open')),coverHP=Array.from({length:H},()=>Array(W).fill(0));
    const both=(points,type)=>{for(const [a,b] of points)for(const [x,y] of [[a,b],[W-1-a,H-1-b]]){
      tiles[y][x]=type;coverHP[y][x]=type==='full'?80:type==='half'?40:0;
    }};
    const creeks=[[[10,0],[10,1],[10,3],[10,4],[10,5],[9,4],[9,5],[8,4],[0,0],[1,0],[0,1],[0,12],[0,11],[1,12]],
      [[5,0],[5,1],[5,2],[5,3],[5,5],[5,6],[5,7],[6,7],[7,7],[8,7],[9,7],[0,0],[0,12]],
      [[0,0],[1,0],[0,1],[0,12],[1,12],[0,11],[7,3],[8,3],[9,3],[10,3],[11,3],[12,3],[13,3],[7,4],[7,5],[7,7],[7,8]]];
    both(creeks[map],'water');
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
    const squads=opts.squads||[[0,1,2,3],[0,1,2,3]],mods=opts.mods||[[],[]],units=[];
    for(let t=0;t<2;t++)squads[t].slice(0,4).forEach((c,i)=>{let y=[5,2,8,10][i],u=new Unit(units.length,t,c,t?19:1,t?12-y:y);applyMod(u,mods[t]?.[i]);units.push(u)});
    let nodes=[2,6,10].map(y=>({x:10,y})),caches=[],pipes=[];
    for(let [x,y,cache] of [[4,6,1],[8,5,1],[6,11,1],[7,8,0]])for(let [i,j] of [[x,y],[20-x,12-y]]){
      if(!open(i,j)){let candidates=[];for(let a=2;a<10;a++)for(let b=0;b<13;b++)if(open(a,b)&&!caches.some(c=>c.x===a&&c.y===b))candidates.push({x:a,y:b});
        let nearest=candidates.sort((a,b)=>man(a,{x,y})-man(b,{x,y}))[0];if(i>10){let prior=(cache?caches:pipes).at(-1);i=20-prior.x;j=12-prior.y}else{i=nearest.x;j=nearest.y}}
      (cache?caches:pipes).push({x:i,y:j,used:false});
    }
    if(opts.goals)nodes=opts.goals.map(p=>({x:p.x,y:p.y}));
    const s={tiles,coverHP,units,team:0,tickets:3,turn:1,mode,map,rule,nodes,score:[0,0],seed:seed>>>0,winner:null,mines:[],sentries:[],nextObjectId:1,caches,pipes,log:['Blue squad lands at '+maps[map]+'.'],events:[],
      limit:opts.limit||0,target:opts.target||12,items:!!opts.items,boxes:[],showtime:false,ai:opts.ai||null,reinforce:opts.reinforce||null,reinforceMod:opts.reinforceMod||null,reinforceCap:opts.reinforceCap||5,reinforceEvery:opts.reinforceEvery||1,reinforceCount:opts.reinforceCount||2,reinforced:0,level:opts.level??null,verdict:'',
      hazards:[],stats:{dealt:{},kos:{}},actor:null};
    if(opts.hazards)placeVents(s);
    if(s.items)spawnBoxes(s);
    return s;
  }
  function rand(s){
    s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296;
  }
  const alive=s=>s.units.filter(u=>u.hp>0),at=(s,x,y)=>alive(s).find(u=>u.x===x&&u.y===y),terrain=(s,p)=>s.tiles[p.y]?.[p.x],height=(s,p)=>terrain(s,p)==='high'?1.05:terrain(s,p)==='ramp'?.5:0,moveRange=u=>u.honeyActive?0:(u.moveRange??CLASSES[u.c].move);
  function log(s,t){
    s.log.unshift(t);s.log=s.log.slice(0,40);
  }
  function emit(s,event){
    s.events.push(event);
  }
  function finish(s,team,verdict){s.winner=team;s.tickets=0;s.verdict=verdict;log(s,verdict);return true}
  function winner(s){
    if(s.winner!==null)return true;
    for(let t=0;t<2;t++)if(!alive(s).some(u=>u.team===t))return finish(s,1-t,(t?'Coral':'Blue')+' squad has been wiped out.');
    if(s.rule==='reach'&&alive(s).some(u=>u.team===0&&s.nodes.some(n=>n.x===u.x&&n.y===u.y)))return finish(s,0,'Blue reached the landing zone.');
    if(s.rule==='boss'&&s.units.some(u=>u.boss)&&!alive(s).some(u=>u.boss))return finish(s,0,'The boss has fallen.');
    return false;
  }
  const kos=(s,t)=>s.units.filter(u=>u.team!==t&&u.hp<=0).length,vitality=(s,t)=>s.units.filter(u=>u.team===t).reduce((n,u)=>n+u.hp/u.max,0);
  function timeUp(s){
    if(s.rule==='survive')return finish(s,0,'Blue held out for '+s.limit+' rounds.');
    if(s.rule==='reach'||s.rule==='boss')return finish(s,1,'Out of rounds.');
    if(s.rule==='relay'&&s.score[0]!==s.score[1])return finish(s,s.score[0]>s.score[1]?0:1,'Time! Relay score '+s.score[0]+'–'+s.score[1]+'.');
    const k=[kos(s,0),kos(s,1)];if(k[0]!==k[1])return finish(s,k[0]>k[1]?0:1,'Time! Knockouts '+k[0]+'–'+k[1]+'.');
    const v=[vitality(s,0),vitality(s,1)];return finish(s,v[0]>=v[1]?0:1,'Time! Knockouts tied, decided on remaining health.');
  }
  function reinforce(s){
    if(!s.reinforce||s.team!==1||s.turn<4||Math.ceil(s.turn/2)%s.reinforceEvery)return;
    for(let n=0;n<s.reinforceCount&&alive(s).filter(u=>u.team===1).length<s.reinforceCap;n++){
      let spot=null;for(let x=W-1;x>=W-4&&!spot;x--)for(let y of [6,5,7,4,8,3,9,2,10,1,11])if(walkable(s,{x,y})&&terrain(s,{x,y})!=='ramp'){spot={x,y};break}
      if(!spot)return;const c=s.reinforce[s.reinforced++%s.reinforce.length],u=new Unit(s.units.length,1,c,spot.x,spot.y);applyMod(u,s.reinforceMod);s.units.push(u);
      emit(s,{type:'spawn',id:u.id,x:u.x,y:u.y});log(s,'Reinforcement: '+label(u)+' joins Coral.');
    }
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
  function weapon(s,u,slot='primary'){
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
    ;let elevated=height(s,a)>height(s,target),half=!options.airborne&&!elevated&&w.type==='direct'&&line.some(p=>terrain(s,p)==='half'&&man(p,target)<=1),adjacentCover=t&&DIR.some(([dx,dy])=>['half','full'].includes(s.tiles[t.y+dy]?.[t.x+dx])),flanked=!!t&&!!adjacentCover&&!half&&!line.some(p=>terrain(s,p)==='full');let base=Math.round(w.damage*(a.power||1)*(a.boost||1)*(height(s,a)>=1?1.2:1)*(half?.5:1));let coneBlocked=!!t&&w.type==='cone'&&line.some(p=>terrain(s,p)==='full'&&s.coverHP[p.y][p.x]>base);return {
      valid:true,hit:coneBlocked?0:half?50:100,damage:coneBlocked?0:base,baseDamage:base,cover:half,flanked,elevated,w,line,critChance:.2+(flanked?.25:0)
    }
    ;
  }
  function sameTeamTarget(t,a){
    return t&&t.id!==a.id&&t.team===a.team;
  }
  function damage(s,u,n,kind='hit'){
    if(u.hp<=0)return 0;if(u.charges>0){
      u.charges--;emit(s,{
        type:'absorb',id:u.id,x:u.x,y:u.y,n:0,charges:u.charges
      }
      );log(s,label(u)+' absorbs a hit ('+u.charges+' aegis charges left).');return 0;
    }
    let actual=Math.round(n*(1-u.shield)),before=u.hp;u.hp=Math.max(0,u.hp-actual);
    const src=s.actor!=null?s.units[s.actor]:null;
    if(src&&s.stats&&src.team!==u.team&&actual){s.stats.dealt[src.id]=(s.stats.dealt[src.id]||0)+Math.min(actual,before);if(!u.hp)s.stats.kos[src.id]=(s.stats.kos[src.id]||0)+1}
    if(u.boss&&!u.enraged&&u.hp>0&&u.hp<=u.max/2){u.enraged=true;u.power=(u.power||1)*1.3;emit(s,{type:'enrage',id:u.id,x:u.x,y:u.y});log(s,label(u)+' is ENRAGED! Damage up 30%.')}emit(s,{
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
        );const was=s.actor;s.actor=w.id;damage(s,mover,info.damage,'watch');s.actor=was;log(s,label(w)+' fires Hero Sight for '+info.damage+'.');if(mover.hp<=0)break;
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
      else if(u.hp>0)damage(s,u,15,'collision');
    }
    else {
      for(let i=0;i<2;i++){
        let p={
          x:u.x+dx,y:u.y+dy
        }
        ;if(!walkable(s,p)){
          damage(s,u,15,'collision');log(s,'Collision: '+label(u)+' takes 15 damage.');break;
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
      u.burn=true;damage(s,u,15,'burn');let start={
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
            if(pass)continue;pass=true;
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
  const dashOf=u=>Math.round(CLASSES[u.c].dash*(u.power||1));
  // ?-blocks: spawned in mirrored pairs so neither side is favoured.
  function spawnBoxes(s){
    if(!s.items||s.winner!==null)return;
    const taken=p=>[...s.pipes,...s.caches.filter(c=>!c.used),...s.nodes,...s.boxes,...s.mines].some(q=>q.x===p.x&&q.y===p.y)||alive(s).some(u=>man(u,p)<=1);
    const spots=[];for(let y=0;y<H;y++)for(let x=6;x<=9;x++){const a={x,y},b={x:W-1-x,y:H-1-y};if(walkable(s,a)&&walkable(s,b)&&!taken(a)&&!taken(b))spots.push([a,b])}
    for(let n=0;n<(s.showtime?2:1)&&spots.length;n++){
      const [a,b]=spots.splice(Math.floor(rand(s)*spots.length),1)[0],kind=BOXES[Math.floor(rand(s)*BOXES.length)];
      for(const p of [a,b])s.boxes.push({x:p.x,y:p.y,kind,sup:s.showtime});
      emit(s,{type:'boxSpawn',x:a.x,y:a.y,kind});
    }
  }
  // Hot vents: mirrored hazard tiles that burn whoever ends their own turn on them.
  function placeVents(s){
    const taken=p=>[...s.pipes,...s.caches,...s.nodes].some(q=>q.x===p.x&&q.y===p.y)||s.units.some(u=>man(u,p)<=2);
    const spots=[];for(let y=1;y<H-1;y++)for(let x=3;x<=8;x++){const a={x,y},b={x:W-1-x,y:H-1-y};if(terrain(s,a)==='open'&&terrain(s,b)==='open'&&!taken(a)&&!taken(b))spots.push([a,b])}
    for(let n=0;n<3&&spots.length;n++){const [a,b]=spots.splice(Math.floor(rand(s)*spots.length),1)[0];s.hazards.push(a,b);for(let i=spots.length-1;i>=0;i--)if(man(spots[i][0],a)<=2)spots.splice(i,1)}
  }
  const onVent=(s,p)=>(s.hazards||[]).some(h=>h.x===p.x&&h.y===p.y);
  function openBox(s,u,box){
    s.boxes=s.boxes.filter(b=>b!==box);const sup=box.sup;let text='';
    if(box.kind==='ticket'){if(u.team===s.team)s.tickets+=sup?2:1;text=(sup?'+2 tickets':'+1 ticket')}
    if(box.kind==='power'){u.boost=sup?2:1.5;text='next attack ×'+u.boost}
    if(box.kind==='heal'){for(const t of sup?alive(s).filter(v=>v.team===u.team):[u]){const n=Math.min(t.max-t.hp,sup?t.max:60);t.hp+=n;if(n)emit(s,{type:'heal',id:t.id,x:t.x,y:t.y,n})}text=sup?'squad heal':'+60 HP'}
    if(box.kind==='aegis'){for(const t of sup?alive(s).filter(v=>v.team===u.team):[u])shield(s,t,{charges:sup?1:2});text=sup?'Aegis for the squad':'Aegis +2'}
    emit(s,{type:'box',kind:box.kind,sup,id:u.id,x:u.x,y:u.y});log(s,label(u)+' opens a '+(sup?'SUPER ':'')+'?-block: '+text+'.');
  }
  // Explains a move before it happens: cost, spaces left, dash target, ally jumped, warp exit, or why it is blocked.
  function plan(s,u,x,y){
    const k=key(x,y),route=moves(s,u).get(k),allow=moveRange(u);
    if(route){
      let dash=null;for(const p of route.path){const e=alive(s).find(t=>t.team!==u.team&&(t.id===p.enemy||man(t,p)<=1));if(e){dash={id:e.id,n:dashOf(u)};break}}
      const pipe=s.pipes.findIndex(p=>p.x===x&&p.y===y),exit=pipe>=0?s.pipes[1-pipe]:null,cap=allow+(route.jump?3:0);
      return {ok:true,cost:route.cost,allow:cap,left:cap-route.cost,jump:route.jump,ally:route.path.find(q=>q.ally!==null)?.ally??null,dash,warp:exit&&!at(s,exit.x,exit.y)?{x:exit.x,y:exit.y}:null,path:route.path,vent:onVent(s,{x,y})};
    }
    const t=at(s,x,y),tile=terrain(s,{x,y});let reason;
    if(!inside(x,y))reason='Outside the arena.';
    else if(u.hasMoved)reason=label(u)+' already moved this turn.';
    else if(u.honeyActive)reason='Honey: '+label(u)+' cannot move this turn.';
    else if(x===u.x&&y===u.y)reason=label(u)+' is standing here.';
    else if(t)reason='Occupied by '+(t.team===u.team?'ally ':'rival ')+label(t)+'.';
    else if(tile==='full')reason='Full cover blocks movement. Break it or go around.';
    else if(tile==='half')reason='Crate: a team jump can vault over it, but nobody can stop on it.';
    else if(tile==='water')reason='Water: cross a bridge, take a pipe, or team-jump over it.';
    else{
      const far=moves(s,{...u,moveRange:60,hasMoved:false}).get(k);
      if(far)reason='Too far: '+far.cost+' tiles away'+(far.jump?' even with a team jump':'')+'. '+label(u)+' moves '+allow+(far.jump?' (+3 when jumping)':'')+'.';
      else if(tile==='high')reason='High ground: climb a ramp or team-jump up to it.';
      else reason='No route: cover, water or rivals block every path.';
    }
    return {ok:false,reason};
  }
  function pickup(s,u){
    let box=s.boxes.find(b=>b.x===u.x&&b.y===u.y);if(box)openBox(s,u,box);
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
    ;s.events=[];s.tickets--;u.hasMoved=true;s.actor=u.id;let start={
      x:u.x,y:u.y
    }
    ,dashed=false,dashTarget=null,traversed=[];for(let p of route.path){
      if(u.hp<=0)break;let e=alive(s).find(t=>t.team!==u.team&&(t.id===p.enemy||man(t,p)<=1));if(e&&!dashed){
        dashTarget=e.id;let blocked=e.charges>0;damage(s,e,dashOf(u),'dash');if(!blocked&&u.c===3&&e.hp>0)statusEffect(s,e,u,'bounce');log(s,label(u)+' dashes '+label(e)+' for '+dashOf(u)+'.');dashed=true;
      }
      u.x=p.x;u.y=p.y;traversed.push(p);pickup(s,u);reaction(s,u);mineCheck(s,u);
    }
    if(u.hp>0){
      u.x=x;u.y=y;let pipe=s.pipes.findIndex(p=>p.x===x&&p.y===y);if(pipe>=0){
        let exit=s.pipes[1-pipe];if(!at(s,exit.x,exit.y)){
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
          );reaction(s,u);mineCheck(s,u);log(s,label(u)+' warps to the far gate.');
        }
      }
      pickup(s,u);
    }
    if(u.hp>0&&alive(s).some(v=>v.id!==u.id&&v.x===u.x&&v.y===u.y)){
      let safe=[...traversed].reverse().find(p=>!['half','full','water'].includes(terrain(s,p))&&!alive(s).some(v=>v.id!==u.id&&v.x===p.x&&v.y===p.y))||start;u.x=safe.x;u.y=safe.y;let stop=traversed.findLastIndex(p=>p.x===safe.x&&p.y===safe.y);if(stop>=0)traversed=traversed.slice(0,stop+1);log(s,'The landing changed after a displacement; the mover stops on the last clear tile.');
    }
    log(s,label(u)+' moved'+(route.jump?' with a team jump.':'.'));winner(s);return {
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
      let blocked=u.charges>0;damage(s,u,amount,type==='mine'?'mine':'blast');let effect=type==='mine'?'honey':type==='sentry'?'burn':type==='grenade'?'push':null;if(effect&&!blocked)statusEffect(s,u,source||center,effect);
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
      if(p.path.length>=8)continue;for(let [dx,dy] of DIR){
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
    ;bomb.x=best.x;bomb.y=best.y;emit(s,{
      type:'sentryMove',objectId:bomb.id,team:bomb.team,start,path:best.path,end:{
        x:bomb.x,y:bomb.y
      }
    }
    );if(near(bomb)<=1){
      const was=s.actor;s.actor=bomb.owner;blast(s,bomb,50,'sentry',bomb,false);s.actor=was;s.sentries=s.sentries.filter(v=>v.id!==bomb.id);log(s,'Sentry bomb detonates for 50 damage.');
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
    ;s.events=[];s.tickets--;a.hasAttacked=true;s.actor=a.id;a.cloak=false;a.cooldowns[slot]=w.cooldown;let start={
      x:a.x,y:a.y
    }
    ,center={
      x:target.x,y:target.y
    }
    ,critical=rand(s)<(info.critChance||.2),amount=Math.round((w.type==='cone'?info.baseDamage:info.damage)*(critical?1.25:1)),cells=[];a.boost=0;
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
        let blocked=u.charges>0;damage(s,u,amount,'hammer');if(!blocked)statusEffect(s,u,a,'bounce');
      }
      emit(s,{
        type:'impact',x:center.x,y:center.y
      }
      );log(s,label(a)+' swings the hammer for '+amount+' area damage.');
    }
    else if(w.type==='cone'){
      cells=coneCells(s,a,center);for(let p of cells)coverDamage(s,p,amount);for(let u of alive(s).filter(u=>cells.some(p=>p.x===u.x&&p.y===u.y))){
        if(ray(a,u).some(p=>terrain(s,p)==='full'))continue;let half=height(s,a)<=height(s,u)&&ray(a,u).some(p=>terrain(s,p)==='half'&&man(p,u)<=1);let blocked=u.charges>0;damage(s,u,Math.round(amount*(half?.5:1)),'shotgun');if(critical&&!blocked)statusEffect(s,u,a,'push');
      }
      log(s,'Bastion fires a '+amount+' damage cone'+(critical?' — CRIT!':'.'));
    }
    else {
      let t=at(s,center.x,center.y);if(t){
        let blocked=t.charges>0;damage(s,t,amount,'hit');if(critical&&!blocked)statusEffect(s,t,a,w.status);log(s,label(a)+' hits '+label(t)+' for '+amount+(critical?' — CRIT!':info.cover?' (half cover).':'.'));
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
    ;s.events=[];s.tickets--;u.hasUsedTech=true;s.actor=u.id;u.cooldowns[timer]=tech.cooldown;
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
  function end(s){
    if(s.winner!==null)return {
      ok:false
    }
    ;if(s.rule==='relay'){
      let held=s.nodes.filter(n=>at(s,n.x,n.y)?.team===s.team).length;
      s.score[s.team]+=held;
      if(held)log(s,(s.team?'Coral':'Blue')+' scored '+held+' relay point'+(held===1?'':'s')+'.');
      if(s.score[s.team]>=s.target){s.events=[];finish(s,s.team,(s.team?'Coral':'Blue')+' reached '+s.target+' relay points.');return {ok:true,kind:'turn',events:[]}}
    }
    const outgoing=s.team;s.actor=null;
    s.team=1-s.team;s.turn++;s.tickets=3;s.events=[];
    for(const u of alive(s).filter(u=>u.team===outgoing&&onVent(s,u))){damage(s,u,20,'burn');emit(s,{type:'vent',id:u.id,x:u.x,y:u.y});log(s,label(u)+' is scorched by a hot vent for 20.')}for(let u of alive(s).filter(u=>u.team===s.team)){
      u.hasMoved=false;u.hasAttacked=false;u.hasUsedTech=false;for(let k of Object.keys(u.cooldowns))u.cooldowns[k]=Math.max(0,u.cooldowns[k]-1);u.watch=false;u.shield=0;u.cloak=false;u.burn=false;u.honeyActive=u.honeyPending;u.honeyPending=false;u.moveRange=u.honeyActive?0:u.baseMoveRange;
    }
    for(let bomb of [...s.sentries].filter(b=>b.team===s.team))sentryStep(s,bomb);
    const round=Math.ceil(s.turn/2);
    if(!winner(s)&&s.limit&&s.team===0&&round>s.limit)timeUp(s);
    if(s.winner===null){
      if(s.limit&&round>=s.limit-1&&!s.showtime){s.showtime=true;for(const b of s.boxes)b.sup=true;emit(s,{type:'showtime'});log(s,'SHOWTIME! ?-blocks are now super.')}
      if(s.team===0&&(round%2===1||s.showtime))spawnBoxes(s);
      reinforce(s);
      log(s,(s.team?'Coral':'Blue')+' squad begins turn '+s.turn+'.');
    }return {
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
  function ai(s){
    if(s.winner!==null||!s.tickets)return null;const P={aggr:1,caution:0,focus:1,flank:0,mistake:0,...(s.ai||{})};
    let allies=alive(s).filter(u=>u.team===s.team),enemies=alive(s).filter(u=>u.team!==s.team),out=[],pursue=pathField(s,enemies);
    const guarded=p=>DIR.some(([dx,dy])=>['half','full'].includes(s.tiles[p.y+dy]?.[p.x+dx]));
    const danger=(u,p)=>enemies.reduce((n,e)=>{const i=aim(s,e,{...u,x:p.x,y:p.y});return n+(i.valid?i.hit/100*i.damage:0)},0);
    for(let u of allies){
      let c=CLASSES[u.c];if(!u.hasUsedTech){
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
          let w=c[slot];if(!w||u.cooldowns[slot])continue;if(w.type==='sentry'){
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
            let info=aim(s,u,t,slot);if(!info.valid)continue;let score=info.damage*(t.charges?0.3:1-t.shield)*P.aggr+(t.hp<=info.damage?75*P.focus:0)+(info.flanked?12*P.flank:0)+(1-t.hp/t.max)*10*(P.focus-1);if(['arc','melee'].includes(w.type))score+=alive(s).filter(v=>v.id!==t.id&&v.id!==u.id&&Math.abs(v.x-t.x)<=1&&Math.abs(v.y-t.y)<=1).reduce((n,v)=>n+(v.team===u.team?-60:22),0);if(w.type==='cone')score+=alive(s).filter(v=>v.id!==t.id&&coneCells(s,u,t).some(p=>p.x===v.x&&p.y===v.y)).reduce((n,v)=>n+(v.team===u.team?-60:22),0);out.push({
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
        for(let d of moves(s,u).values()){
          let near=Math.min(...enemies.map(e=>man(e,d))),probe={
            ...u,x:d.x,y:d.y
          }
          ,canFire=enemies.some(e=>aim(s,probe,e).valid),dash=d.path.some(p=>enemies.some(e=>man(e,p)<=1)),score=(s.rule==='relay'? (onPoint(d)?65:onPoint(u)?-80:(distance(u)-distance(d))*4):0)+((before-near)*.6+(pursue(u)-pursue(d))*2.7)*P.aggr+(canFire?12:0)+(dash?dashOf(u)*.85*P.aggr:0)+(terrain(s,d)==='high'?7:0)-d.cost*.16+(s.caches.some(p=>!p.used&&p.x===d.x&&p.y===d.y)?15:0)+(s.boxes.some(p=>p.x===d.x&&p.y===d.y)?16:0)-(onVent(s,d)?30:0);
          if(P.caution)score+=P.caution*((guarded(d)?9:0)-danger(u,d)*.12);out.push({
            kind:'move',id:u.id,x:d.x,y:d.y,score
          }
          );
        }
      }
    }
    out.sort((a,b)=>b.score-a.score);
    if(P.mistake&&out.length>2&&out[0].score>=-25&&rand(s)<P.mistake){const pick=out[1+Math.floor(rand(s)*Math.min(3,out.length-1))];if(pick.score>-25)return pick}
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
    W,H,maps,CLASSES,label,plan,spawnBoxes,timeUp,Unit,Weapon,CombatSystem,StatusManager,TurnManager,key,inside,dist,man,create,alive,at,terrain,height,ray,aim,shot:aim,moves,move,attack,technique,end,ai,rand,damage,coverDamage,statusEffect,shield,reaction,coneCells,moveRange
  }
  ;
}
);
