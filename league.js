// Island League campaign: computer commanders, enemy squads and level rules.
// Pure data plus a builder that turns a level into Arena.create options.
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./engine.js'));else root.League=factory(root.Arena);
})(typeof globalThis!=='undefined'?globalThis:this,function(A){
  'use strict';
  // AI weights: aggr (attack/advance), caution (cover, avoids exposure), focus (finish wounded targets),
  // flank (values flanked shots), mistake (chance to take a weaker option).
  const COMMANDERS={
    rex:{name:'Rookie Rex',style:'Reckless',quote:'Charge! Uh… where was the cover again?',ai:{aggr:1.35,caution:0,focus:.6,flank:.2,mistake:.35},skin:{fur:'#9b6ad6',body:'#6a42a8'}},
    clank:{name:'Captain Clank',style:'Brawler',quote:'My crew only knows one direction: at you.',ai:{aggr:1.7,caution:.2,focus:.9,flank:.5,mistake:.18},skin:{fur:'#d4573f',body:'#8f2d22'}},
    sable:{name:'Sharpshooter Sable',style:'Patient',quote:'Step into the open. Just once.',ai:{aggr:.9,caution:1.4,focus:1.2,flank:.4,mistake:.1},skin:{fur:'#5f8fa3',body:'#2f5566'}},
    scotch:{name:'Hop-Scotch',style:'Flanker',quote:'Your cover faces the wrong way!',ai:{aggr:1.2,caution:.6,focus:1,flank:1.8,mistake:.12},skin:{fur:'#e8b23a',body:'#a8741a'}},
    wilma:{name:'Warden Wilma',style:'Turtle',quote:'Nobody gets past the wall.',ai:{aggr:.8,caution:1.8,focus:1,flank:.3,mistake:.08},skin:{fur:'#4fa384',body:'#256650'}},
    queen:{name:'Swarm Queen',style:'Relentless',quote:'There are always more of us.',ai:{aggr:1.55,caution:.1,focus:.8,flank:.8,mistake:.15},skin:{fur:'#d873c9',body:'#8d3a82'}},
    frost:{name:'General Frost',style:'Tactician',quote:'Every mistake you make, I will punish.',ai:{aggr:1.15,caution:1.1,focus:1.4,flank:1.3,mistake:.02},skin:{fur:'#9ccbf0',body:'#3b6fa6'}},
    grumble:{name:'King Grumble',style:'Tyrant',quote:'BOW before your king!',ai:{aggr:1.3,caution:.6,focus:1.3,flank:1,mistake:.04},skin:{fur:'#8a4fb8',body:'#4a2470'}},
  };
  // Enemy names for each class slot (Atlas, Fuse, Echo, Bastion).
  const ROLE_NAMES=['Brawler','Lobber','Longshot','Warden'];
  const OBJECTIVES={elimination:'Defeat all',relay:'Hold the beacons',reach:'Reach the zone',survive:'Survive',boss:'Defeat the boss'};
  const LEVELS=[
    {name:'Tide Pool Tussle',map:0,cmd:'rex',rule:'elimination',foes:[0,0,2],mod:{hp:.75,power:.8},limit:12,par:5,tip:'Three rookies who forget about cover. Flank them and use your hammer.'},
    {name:'Ember Brawl',map:1,cmd:'clank',rule:'elimination',foes:[0,0,3,3],mod:{hp:.9},limit:12,par:6,hazards:true,tip:'Brawlers charge in. Set Hero Sight and let them walk into it.'},
    {name:'Sniper Ridge',map:2,cmd:'sable',rule:'reach',foes:[2,2,2,3],mod:{hp:.85},limit:8,par:6,goalAt:{x:17,y:6},tip:'Reach a gold landing zone before the round limit. Longshots punish open ground.'},
    {name:'Hop-Scotch Harbor',map:0,cmd:'scotch',rule:'relay',target:8,foes:[0,1,0,1],mod:{hp:.9,move:1},limit:10,par:7,tip:'First to 8 relay points. Flankers move one tile farther than you.'},
    {name:'The Shield Wall',map:1,cmd:'wilma',rule:'elimination',foes:[3,3,1,2],mod:{hp:1.1},limit:12,par:8,tip:'Wardens hide behind barriers. Use grenades and the hammer to break their cover.'},
    {name:'Swarm Night',map:2,cmd:'queen',rule:'survive',foes:[0,1,0],mod:{hp:.7,power:.9},limit:6,par:6,reinforce:[0,1,2,0],reinforceMod:{hp:.6,power:.85},tip:'Hold out for 6 rounds. Two more arrive every round.'},
    {name:'Frost Fortress',map:2,cmd:'frost',rule:'elimination',foes:[0,1,2,3],mod:{hp:1.15,power:1.1},limit:12,par:8,hazards:true,tip:'A full elite squad led by a commander who rarely slips.'},
    {name:'King Grumble',map:0,cmd:'grumble',rule:'boss',foes:[3,0,1],mod:{hp:.8},boss:{hp:2.7,power:1.35,scale:1.55,name:'King Grumble',boss:true},limit:12,par:8,items:true,hazards:true,reinforce:[0,1],reinforceMod:{hp:.55,power:.8},reinforceEvery:2,reinforceCount:1,minion:'Royal Guard',tip:'Defeat the King. He enrages at half health and calls a Royal Guard every other round.'},
  ];
  function goalsNear(map,at){
    const s=A.create('local',1,map),out=[];
    const spots=[];for(let y=0;y<A.H;y++)for(let x=0;x<A.W;x++)if(['open','high'].includes(s.tiles[y][x])&&!A.at(s,x,y)&&!s.pipes.some(p=>p.x===x&&p.y===y)&&!s.caches.some(p=>p.x===x&&p.y===y))spots.push({x,y});
    spots.sort((a,b)=>A.man(a,at)-A.man(b,at));for(const p of spots){if(out.length===3)break;out.push(p)}
    return out;
  }
  // Difficulty scales rival health and damage and nudges how often commanders slip.
  const DIFFICULTY={story:{name:'Story',hp:.75,power:.8,mistake:.12},standard:{name:'Standard',hp:1,power:1,mistake:0},veteran:{name:'Veteran',hp:1.25,power:1.15,mistake:-.1}};
  function options(index,squad=[0,1,2,3],seed=Date.now(),diff='standard'){
    const L=LEVELS[index],C=COMMANDERS[L.cmd],skin={...C.skin},D=DIFFICULTY[diff]||DIFFICULTY.standard;
    const scale=m=>({...m,hp:(m.hp||1)*D.hp,power:(m.power||1)*D.power});
    const mods=L.foes.map(c=>scale({...L.mod,name:ROLE_NAMES[c],skin}));
    if(L.boss)mods[0]=scale({...L.boss,skin:{fur:'#b07ad8',body:'#5a2a86',crown:true}});
    return {mode:'ai',seed,map:L.map,rule:L.rule,opts:{squads:[squad,L.foes],mods:[[],mods],ai:{...C.ai,mistake:Math.max(0,C.ai.mistake+D.mistake)},limit:L.limit,target:L.target,items:!!L.items,hazards:!!L.hazards,level:index,
      goals:L.goalAt?goalsNear(L.map,L.goalAt):undefined,reinforce:L.reinforce,reinforceEvery:L.reinforceEvery,reinforceCount:L.reinforceCount,reinforceCap:L.reinforce?5:undefined,
      reinforceMod:L.reinforce?scale({...L.reinforceMod,name:L.minion||'Swarmling',skin}):undefined}};
  }
  function build(index,squad,seed,diff){const o=options(index,squad,seed,diff);return A.create(o.mode,o.seed,o.map,o.rule,o.opts)}
  function stars(s){
    if(s.level==null||s.winner!==0)return 0;const L=LEVELS[s.level],rounds=Math.ceil(s.turn/2);
    if(L.rule==='survive')return Math.max(1,Math.min(3,A.alive(s).filter(u=>u.team===0).length-1));
    return rounds<=L.par?3:rounds<=L.par+2?2:1;
  }
  return {COMMANDERS,LEVELS,OBJECTIVES,ROLE_NAMES,DIFFICULTY,options,build,stars};
});
