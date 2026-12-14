(()=>{
  'use strict';
  const A=Arena,$=id=>document.getElementById(id),teamName=t=>t?'Coral':'Blue';let state=A.create('ai',Date.now(),0,'relay'),selected=0,mode='move',slot='primary',techIndex=0,busy=false,started=true,epoch=0,pendingMode='ai',scene=null;
  const me=()=>state.units.find(u=>u.id===selected),snapshot=()=>state.units.map(u=>({
    ...u,cooldowns:{
      ...u.cooldowns
    }
  }
  ));
  function portrait(k,team=0,skin=null){
    const fur=skin?.fur||['#ff8b31','#887689','#378377','#fff0cb'][k],dark='#112338',teamColor=team?'#e53d3d':'#1264ca',gear=[teamColor,'#f5a124','#194338','#9675b6'][k],cream='#fff3cc';
    const path=(d,f)=>'<path d="'+d+'" fill="'+f+'"/>', oval=(x,y,w,h,f)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+f+'"/>';
    let face=oval(50,49,34,32,fur);
    for(let a of [-1,1]){
      let x=50+14*a;
      face+='<g transform="translate('+(a===1?0:100)+' 0) scale('+a+' 1)">';
      face+=k===0||k===2?path('M58 23 Q76 5 85 4 L81 46Z',fur)+path('M68 23 81 11 78 33Z','#803640'):oval(77,25,14,15,fur)+oval(77,25,8,9,'#654358');
      face+=path('M50 53 Q64 38 90 47 Q82 74 50 80Z',k===1?'#413750':cream);
      face+='</g>'
    }
    if(k===0)face+=path('M25 31Q31 4 55 10 Q74 12 75 30Z',gear)+oval(51,31,30,6,teamColor)+path('M52 12 44 23H50L48 29 59 18H53L55 12Z','#ffe046');
    if(k===2)face+=path('M15 46Q20 7 49 10Q77 5 85 40L48 32Z','#153f36')+path('M19 33 81 33 77 58 23 58Z',dark);
    if(k===3)face+=path('M14 43Q15 9 50 11Q85 10 86 43L50 32Z','#fff3ce')+path('M44 5H56V34L50 40 44 34Z','#ffbb30')+oval(50,47,32,14,dark);
    for(let a of [-1,1]){
      let x=50+a*14;
      if(k===1)face+=oval(x,44,16,16,'#ffbb43')+oval(x,44,13.6,13.6,dark)+oval(x,44,10,10,'#69def5');
      face+=oval(x,46,k>1?9:4.8,k>1?3:7,k>1?'#72fffa':dark)+oval(x-1,43,1.8,2.2,'white')
    }
    face+=oval(50,63,14,10,cream)+(k===2?path('M42 56H58L50 69Z','#f49426'):oval(50,57,7,4.5,dark)+path('M42 64 Q50 69 59 63 Q51 77 42 64Z',dark));
    if(skin)face+=path('M30 24 22 2 40 18Z','#f6ead0')+path('M70 24 78 2 60 18Z','#f6ead0')+(skin.crown?path('M28 22 32 6 41 16 50 3 59 16 68 6 72 22Z','#ffc531'):'');
    return '<svg viewBox="0 0 100 94" xmlns="http://www.w3.org/2000/svg">'+path('M6 99Q9 71 50 72Q91 71 94 99Z',skin?.body||gear)+path('M21 72 50 77 80 70 67 86 44 91Z',k===0?'#f13c32':k===2?'#bedd48':'#ffc84a')+face+'</svg>';
  }
  function say(t,error=false){
    $('status').textContent=t;$('status').classList.toggle('error',error);
  }
  function statuses(u){
    return [u.shield?'◈ SHIELD 50%':null,u.charges?'⬡ AEGIS '+u.charges:null,u.watch?'⌖ SIGHT':null,u.cloak?'◇ CLOAK':null,u.honeyActive||u.honeyPending?'HONEY':null,u.burn?'FIRE':null].filter(Boolean);
  }
  function render(){
    let u=me()||state.units[0],c=A.CLASSES[u.c],active=A.alive(state).filter(t=>t.team===state.team);$('activeLabel').textContent=teamName(state.team).toUpperCase()+' SQUAD';$('teamDot').style.background=state.team?'var(--coral)':'var(--cyan)';$('turnLabel').textContent='TURN '+String(state.turn).padStart(2,'0')+' · '+(busy?(state.team===1&&state.mode==='ai'?'AI IN ACTION':'ACTION IN PROGRESS'):!state.tickets?'END YOUR TURN':'YOUR MOVE');$('ticketCount').textContent=state.tickets+' / 3 remaining';if($('ticketPips').children.length!==Math.max(3,state.tickets)){
      $('ticketPips').innerHTML=Array.from({
        length:Math.max(3,state.tickets)
      }
      ,()=>'<button class="ticket">↗</button>').join('');for(let b of $('ticketPips').children)b.onclick=()=>say('Each medallion is one shared ticket. Move, attack, or use a technique for 1 ticket.');
    }
    Array.from($('ticketPips').children).forEach((b,i)=>{
      b.classList.toggle('used',i>=state.tickets);b.setAttribute('aria-label',(i<state.tickets?'Available':'Spent')+' action ticket');
    }
    );$('modeLabel').innerHTML=modeText()+' <i></i>';document.body.classList.toggle('showtime',!!state.showtime);$('rosterTitle').innerHTML=teamName(state.team)+' squad <span>'+String(active.length).padStart(2,'0')+'</span>';
    $('roster').innerHTML=state.units.filter(t=>t.team===state.team).map(t=>{
      let q={...A.CLASSES[t.c],name:A.label(t)};return '<button class="hero-card '+(t.id===selected?'selected ':'')+(t.team?'coral ':'')+(t.hp<=0?'dead':'')+'" data-hero="'+t.id+'" aria-pressed="'+(t.id===selected)+'" '+(t.hp<=0||busy?'disabled':'')+'><div class="hero-top"><div class="portrait">'+portrait(t.c,t.team,t.skin)+'</div><div class="hero-title"><strong>'+q.name.toUpperCase()+'</strong><small>'+q.role+'</small></div><span class="hero-status">'+(t.hp<=0?'KIA':t.id===selected?'↗':'')+'</span></div><div class="hp-row"><div class="hp-track"><span style="width:'+t.hp/t.max*100+'%"></span></div><span>'+t.hp+' / '+t.max+'</span></div><div class="hero-stats"><span>MOVE <b>'+A.moveRange(t)+'</b> · DASH <b>'+q.dash+'</b></span><div class="action-locks"><i class="'+(t.hasMoved?'spent':'')+'" title="Movement">M</i><i class="'+(t.hasAttacked?'spent':'')+'" title="Attack">A</i><i class="'+(t.hasUsedTech?'spent':'')+'" title="Technique">T</i></div></div>'+(statuses(t).length?'<div class="status-chips">'+statuses(t).map(v=>'<span>'+v+'</span>').join('')+'</div>':'')+'</button>';
    }
    ).join('');$('enemyCount').textContent=A.alive(state).filter(t=>t.team!==state.team).length+' ACTIVE';$('enemies').innerHTML=state.units.filter(t=>t.team!==state.team).map(t=>'<div class="enemy-chip '+(t.team?'coral ':'')+(t.hp<=0?'dead':'')+'"><strong>'+A.label(t)+'</strong><small>'+(t.hp<=0?'KIA':t.hp+' HP')+'</small><div class="hp-track"><span style="width:'+t.hp/t.max*100+'%"></span></div></div>').join('');$('feed').innerHTML=state.log.slice(0,9).map(t=>'<li>'+t+'</li>').join('');$('selectedName').innerHTML=c.name.toUpperCase()+' <span>/ '+c.role.toUpperCase()+'</span>';$('lockLabel').textContent=(u.hasMoved?'MOVE USED':'MOVE READY')+' · '+(u.hasAttacked?'ATTACK USED':'ATTACK READY')+' · '+(u.hasUsedTech?'TECH USED':'TECH READY');let unavailable=busy||!started||state.winner!==null||!state.tickets||u.hp<=0||u.team!==state.team;
    $('moveBtn').disabled=unavailable||u.hasMoved||u.honeyActive;$('moveBadge').textContent=u.honeyActive?'HONEY · NO MOVE':u.hasMoved?'USED THIS TURN':'1 TICKET · [1]';for(let [s,key] of [['primary','2'],['secondary','3']]){
      let w=c[s],b=$(s+'Btn');b.style.display=w?'':'none';if(!w)continue;$(s+'Name').textContent=w.name;let cooldown=u.cooldowns[s],rifle=s==='primary'&&u.c===2&&u.hasMoved;b.disabled=unavailable||u.hasAttacked||cooldown>0||rifle;$(s+'Badge').textContent=cooldown?'READY IN '+cooldown+' OWN TURNS':u.hasAttacked?'ATTACK USED':rifle?'LOCKED AFTER MOVE':'1 TICKET'+(w.cooldown?' · CD '+w.cooldown:'')+' · ['+key+']';b.classList.toggle('active',mode===s);
    }
    for(let index=0;index<2;index++){
      let t=c.techs[index],b=$('tech'+index+'Btn');b.style.display=t?'':'none';if(!t)continue;let cooldown=u.cooldowns['tech'+index];$('tech'+index+'Name').textContent=t.name;b.disabled=unavailable||u.hasUsedTech||cooldown>0;$('tech'+index+'Badge').textContent=cooldown?'READY IN '+cooldown+' OWN TURNS':u.hasUsedTech?'TECH USED':'1 TICKET · CD '+t.cooldown+' · ['+(4+index)+']';b.classList.toggle('active',mode==='tech'&&techIndex===index);
    }
    $('actionBar').classList.toggle('has-extra',c.techs.length>1);$('moveBtn').classList.toggle('active',mode==='move');$('endBtn').disabled=busy||!started||state.winner!==null;for(let b of $('keyboardGrid').children){
      let x=Number(b.dataset.x),y=Number(b.dataset.y),t=A.at(state,x,y),hp=state.coverHP[y][x];b.textContent=String.fromCharCode(65+x)+(y+1);b.setAttribute('aria-label',b.textContent+', '+state.tiles[y][x]+(state.rule==='relay'&&state.nodes.some(n=>n.x===x&&n.y===y)?', beacon':'')+(state.caches.some(n=>!n.used&&n.x===x&&n.y===y)?', shield cache':'')+(state.pipes.some(n=>n.x===x&&n.y===y)?', warp pipe':'')+(hp?', '+hp+' cover HP':'')+(t?', '+teamName(t.team)+' '+A.label(t)+', '+t.hp+' HP':''));
    }

    document.body.dataset.map=state.map;
    const held=state.nodes.filter(n=>A.at(state,n.x,n.y)?.team===state.team).length;
    $('endBtn').innerHTML='End turn <span>'+(held&&state.rule==='relay'?'+'+held:'➜')+'</span>';
    $('newBtn').disabled=busy;$('inspect').disabled=busy;$('undoBtn').hidden=!undo||busy||state.winner!==null;
    $('mapName').textContent=state.level!=null?'Level '+(state.level+1)+' · '+League.LEVELS[state.level].name:A.maps[state.map]+'  ·  '+(state.mode==='ai'?'Solo':'Local');
    $('mission').textContent=missionText();
    $('endBtn').style.filter=state.tickets?'':'brightness(1.18)';
    for(let b of $('roster').children){
      let hero=state.units[+b.dataset.hero];
      b.title=A.CLASSES[hero.c].role+' · '+[hero.hasMoved?'':'Move',hero.hasAttacked?'':'Attack',hero.hasUsedTech?'':'Technique'].filter(Boolean).join(' · ');
      b.querySelector('.hp-row>span').textContent=hero.hp+' HP';
    }
    $('enemies').innerHTML=state.units.filter(t=>t.team!==state.team).map(t=>'<div title="'+A.label(t)+' · '+t.hp+' HP" class="enemy-chip '+(t.team?'coral ':'')+(t.hp?'':'dead')+'"><span class="portrait">'+portrait(t.c,t.team,t.skin)+'</span><div class="hp-track"><span style="width:'+t.hp/t.max*100+'%"></span></div></div>').join('');
    for(let b of $('actionBar').querySelectorAll('[data-mode]')){
      let key=b.dataset.mode,w=key==='move'?null:c[key],tech=c.techs[+key.at(-1)],cd=u.cooldowns[key];
      let icon=key==='move'?0:w?({direct:1,cone:7,melee:2,arc:3,sentry:4,mine:6}[w.type]):tech?({watch:5,heal:8,barrier:9,magnet:10,cloak:11}[tech.kind]):1;
      b.querySelector('.icon').innerHTML=picture(icon);
      b.title=w?w.name+' · '+w.damage+' damage · range '+w.range+' · '+howWeapon(w):tech?tech.description:'Move up to '+u.moveRange+' tiles';
      $(key+'Badge').textContent=cd?'CD '+cd:b.disabled&&state.tickets&&!busy?(key==='primary'&&u.c===2&&u.hasMoved?'MOVED':'USED'):w?w.damage+' DMG · '+w.range+' RNG':tech?'CD '+tech.cooldown+' · 1 TKT':A.moveRange(u)+' TILES · +3 JUMP';
    }
    scene?.update(state,selected,mode,slot,techIndex);
    for(let b of $('keyboardGrid').children){let x=+b.dataset.x,y=+b.dataset.y;b.className=A.at(state,x,y)?'occupied':scene?.range.has(A.key(x,y))?'reachable':''}
    if(!busy&&started&&(state.winner!==null||!(state.team===1&&state.mode==='ai'))){
      try{if(state.winner===null)localStorage.setItem('relay-sunbreak-1',JSON.stringify({state,selected}));else localStorage.removeItem('relay-sunbreak-1')}catch{}
    }

  }
  function select(id){
    if(busy||state.winner!==null)return;let u=state.units[id];if(!u||u.hp<=0||u.team!==state.team)return;selected=id;pad.cursor={x:u.x,y:u.y};mode=u.hasMoved&&!u.hasAttacked&&u.c!==2?'primary':'move';slot='primary';if(tracking)track(u);sound('select');if(scene)scene.hover=null;render();say(A.CLASSES[u.c].techs.map(t=>t.name+': '+t.description).join(' '));
  }
  async function execute(fn,pre=null){
    if(busy||!started)return;let token=epoch,before=snapshot(),result=fn();if(!result.ok){
      say(result.reason,true);return;
    }
    busy=true;render();sound(result.trajectory||result.tech||'move');say(state.log[0]);if(scene)await scene.play(result,before);if(token!==epoch)return;busy=false;coach(result.kind);undo=result.kind==='move'&&pre&&!result.dashed&&result.events.every(e=>e.type==='warp'||e.type==='shield')?pre:null;if(result.kind==='move'&&!undo&&pre)setTimeout(()=>{if(!busy)say(state.log[0]+' (No undo: this move dashed, opened a ?-block or triggered a trap.)')},0);if(result.kind==='move'&&!me().hasAttacked&&me().c!==2){mode='primary';slot='primary'}else if(result.kind!=='move'){mode='move';slot='primary'}if(me()?.hp<=0)selected=A.alive(state).find(u=>u.team===state.team)?.id??0;if(tracking)track(me());render();if(state.winner!==null){
      victory();return;
    }
    if(scene)scene.hover=null;if(!state.tickets)say('All three tickets spent. End turn to pass control.');else say(state.log[0]);
  }
  function choose(action){
    if(busy||!started||state.winner!==null)return;let u=me();if(action==='move'){
      let reason=A.TurnManager.guard(state,u,'move');if(reason||u.honeyActive){
        say(reason||'Honey prevents movement and jumps.',true);return;
      }
      mode='move';say('Choose a blue tile. Routes through allies grant +3 movement and vault cover.');
    }
    else if(action==='primary'||action==='secondary'){
      let reason=A.TurnManager.guard(state,u,'attack'),w=A.CLASSES[u.c][action];if(reason||!w||u.cooldowns[action]||action==='primary'&&u.c===2&&u.hasMoved){
        say(reason||'That weapon is unavailable this turn.',true);return;
      }
      mode=action;slot=action;if(w.type==='sentry'){
        mode='move';slot='primary';fire(u,u,'secondary');return;
      }
      say(w.name+' · '+w.damage+' dmg · range '+w.range+' · '+howWeapon(w));
    }
    else{
      techIndex=Number(action.slice(-1));let reason=A.TurnManager.guard(state,u,'tech'),t=A.CLASSES[u.c].techs[techIndex];if(reason||!t||u.cooldowns['tech'+techIndex]){
        say(reason||'Technique is recharging.',true);return;
      }
      mode='tech';if(t.kind==='heal'){
        say('Choose a wounded self or ally within 3 tiles to restore 50 HP.');
      }
      else{
        execute(()=>A.technique(state,u.id,u.id,techIndex));return;
      }
    }
    render();
  }

  function forecast(actor,target,weapon){
    const copy=JSON.parse(JSON.stringify(state));copy.seed=1000;
    const result=A.attack(copy,actor.id,target.id??target,weapon);
    if(!result.ok)return null;
    const damage=state.units.map((v,i)=>({hero:v,n:v.hp-copy.units[i].hp})).filter(v=>v.n>0);
    const friends=damage.filter(v=>v.hero.team===actor.team);
    const lost=result.events.filter(v=>v.type==='coverBreak').length;
    const detail=damage.map(v=>A.CLASSES[v.hero.c].name+' −'+v.n).join('  ·  ');
    return {friends,detail:detail+(lost?'  ·  '+lost+' cover broken':'')};
  }
  function fire(u,target,weapon){
    let f=forecast(u,target,weapon);
    const shoot=()=>execute(()=>A.attack(state,u.id,target,weapon));
    if(!f?.friends.length){shoot();return}
    dialog('<span class="eyebrow">FRIENDLY FIRE</span><h2>Allies in range</h2><p>Expected damage before critical hits</p><strong>'+f.friends.map(({hero,n})=>A.label(hero)+' −'+n+' HP').join(' · ')+'</strong><button id="reAim">Choose another target</button><button class="primary" id="fireNow">Fire anyway</button>');
    $('reAim').onclick=closeModal;$('fireNow').onclick=()=>{closeModal();shoot()};
  }
  function click(x,y){
    if(!started||busy||state.winner!==null||$('modal').children.length)return;
    if(clearThreat())return;
    let t=A.at(state,x,y),u=me();
    if(mode==='tech'&&A.CLASSES[u.c].techs[techIndex]?.kind==='heal'&&t){execute(()=>A.technique(state,u.id,t.id,techIndex));return}
    if(t&&t.team===state.team){select(t.id);return}
    if(mode==='move'&&t){fire(u,t,'primary');return}
    if(mode==='move'){const pre=JSON.stringify({state,selected});execute(()=>A.move(state,u.id,x,y),pre)}
    else if(mode==='primary'||mode==='secondary')fire(u,t||{x,y},slot);
  }
  function hover(x,y){
    if(scene?.threat)return;
    if(busy||!started||$('modal').children.length||state.winner!==null||!state.tickets)return;let u=me(),p={
      x,y
    }
    ,t=A.at(state,x,y);if(t&&t.team!==u.team&&mode==='move'){
      let info=A.aim(state,u,t);say(A.label(t)+' · '+t.hp+' HP · '+(info.valid&&!u.hasAttacked?'Tap to attack · '+info.damage+' base damage':info.reason||'Attack used'));return;
    }
    if(mode==='move'){
      const pl=A.plan(state,u,x,y),pos=String.fromCharCode(65+x)+(y+1);
      if(!pl.ok){say(pos+' · '+pl.reason+(state.coverHP[y][x]?' ('+state.coverHP[y][x]+' HP left)':''),true);return}
      const dash=pl.dash&&state.units[pl.dash.id],ally=pl.ally!=null&&state.units[pl.ally];
      say(pos+' · costs '+pl.cost+' of '+pl.allow+' tiles'+(ally?' · TEAM JUMP off '+A.label(ally)+' (+3)':'')+(dash?' · DASH '+A.label(dash)+' −'+pl.dash.n:'')+(pl.warp?' · warps to '+String.fromCharCode(65+pl.warp.x)+(pl.warp.y+1):'')+(A.height(state,{x,y})>=1?' · High ground +20%':'')+(state.caches.some(v=>v.x===x&&v.y===y&&!v.used)?' · Aegis +2':'')+(state.boxes?.some(v=>v.x===x&&v.y===y)?' · ?-block':'')+(state.rule==='relay'&&state.nodes.some(v=>v.x===x&&v.y===y)?' · Relay +1':'')+(pl.vent?' · HOT VENT: −20 if you end your turn here':'')+' · 1 ticket');
    }
    else if(mode==='primary'||mode==='secondary'){
      let info=A.aim(state,u,t||p,slot);
      if(info.valid&&['arc','cone','melee'].includes(info.w.type)){
        const f=forecast(u,t||p,slot);
        if(f?.detail){say((f.friends.length?'Friendly fire · ':'Base damage · ')+f.detail,!!f.friends.length);return}
      }
      say(info.valid?(t?A.label(t):String.fromCharCode(65+x)+(y+1))+' · '+info.hit+'%'+(info.w.status&&info.w.type==='direct'?' · '+info.w.status.toUpperCase()+' on crit '+Math.round((info.critChance||.2)*100)+'%':'')+(info.cover?' damage (half cover)':' hit')+' · '+info.damage+' damage'+(info.flanked?' · FLANKED (+25% crit chance)':'')+(info.elevated?' · HIGH GROUND':'')+(t?.charges?' · Aegis blocks next hit':t?.shield?' · shield halves damage':''):aimWhy(u,t||p,info),!info.valid);
    }
  }
  async function endTurn(){
    if(busy||!started||state.winner!==null)return;undo=null;clock=state.meta?.timer||0;coach('turn');sound('turn');let before=snapshot(),result=A.end(state);selected=A.alive(state).find(u=>u.team===state.team)?.id??0;mode='move';slot='primary';if(scene)scene.hover=null;if(result.events.length){
      busy=true;render();if(scene)await scene.play(result,before);busy=false;
    }
    if(tracking)track(me());render();if(state.winner!==null){
      victory();return;
    }
    if(state.mode==='ai'&&state.team===1){
      aiTurn(epoch);return;
    }
    if(state.mode==='local'){
      dialog('<span class="eyebrow">PASS & PLAY · TURN '+state.turn+'</span><h2>Pass to<br><em style="color:'+(state.team?'var(--coral)':'var(--blue)')+'">'+teamName(state.team)+' squad.</em></h2><p>Three shared tickets.<br>Each hero can move, attack, and use a technique once this turn.</p><button id="continueBtn" class="primary">Start turn <span>→</span></button>');$('continueBtn').onclick=closeModal;
    }
    else say('Blue squad is up. Three tickets, refreshed action locks.');
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms));async function aiTurn(token){
    busy=true;render();say('Coral squad is planning its next action…');await wait(600);while(token===epoch&&state.winner===null&&state.team===1&&state.tickets){
      if($('modal').children.length){
        await wait(400);continue;
      }
      let q=A.ai(state);if(!q)break;selected=q.id;mode=q.kind==='attack'?q.slot:q.kind==='tech'?'tech':'move';slot=q.slot||'primary';techIndex=q.index||0;let before=snapshot(),result=q.kind==='move'?A.move(state,q.id,q.x,q.y):q.kind==='attack'?A.attack(state,q.id,q.target,q.slot):A.technique(state,q.id,q.target??q.id,q.index||0);if(!result.ok){
        say(result.reason);break;
      }
      if(tracking)track(me());sound(result.trajectory||result.tech||'move');render();say(state.log[0]);if(scene)await scene.play(result,before);await wait(350);
    }
    if(token!==epoch)return;busy=false;if(state.winner!==null){
      render();victory();return;
    }
    let before=snapshot(),result=A.end(state);selected=A.alive(state).find(u=>u.team===0)?.id??0;mode='move';slot='primary';if(result.events.length&&scene){
      busy=true;render();await scene.play(result,before);busy=false;
    }
    clock=state.meta?.timer||0;if(tracking)track(me());render();if(state.winner!==null)victory();else say(state.showtime?'SHOWTIME! ?-blocks are super now. Your turn.':'Your turn. Action locks and cooldowns have refreshed.');
  }
  function dialog(html,cls=''){
    let modal=$('modal');modal.innerHTML='<section class="dialog '+cls+'" role="dialog" aria-modal="true" aria-label="Relay Arena">'+html+'</section>';setTimeout(()=>modal.querySelector('button')?.focus(),0);
  }
  function closeModal(){
    $('modal').innerHTML='';$('arena').focus();
  }


  function miniature(map){
    let m=A.create('local',1,map);
    let colors=[['#8cd84e','#60a341','#30cdda'],['#ffb146','#ce6236','#8468ae'],['#d1f4fa','#61b3cd','#3172ae']][map];
    let svg='<svg viewBox="0 0 210 130" style="background:'+colors[2]+';width:100%;margin-bottom:8px">';
    m.tiles.forEach((row,y)=>row.forEach((c,x)=>{
      if(c==='water')return;
      let fill=c==='full'?'#184642':c==='half'?'#9f633b':c==='ramp'?'#ffe59f':colors[+(c==='high')];
      svg+='<rect x="'+(x*10)+'" y="'+(y*10)+'" width="10" height="10" fill="'+fill+'"/>'
    }));
    for(let p of m.nodes)svg+='<circle cx="105" cy="'+(p.y*10+5)+'" r="6" fill="gold" stroke="#422819"/>';
    return svg+'</svg>'
  }
  function setup(){
    if(busy){say('Finish this action before starting a new match.');return}
    pendingMode=state.mode;let m=state.map,r=state.rule;
    dialog('<span class="eyebrow">RELAY ARENA · QUICK MATCH</span><h2>Classic 4 v 4</h2><div class="choices">'+A.maps.map((n,i)=>'<button class="island" data-map="'+i+'">'+miniature(i)+n+'</button>').join('')+'</div><div class="choices"><button data-rule="relay">Relay</button><button data-rule="elimination">Elimination</button></div><p id="goal"></p><div class="choices"><button data-vs="ai">Solo vs AI</button><button data-vs="local">Local 2 player</button></div><button class="primary" id="deployBtn">Deploy squad →</button><button id="cancelBtn">Back</button>');
    const refresh=()=>{for(let b of $('modal').querySelectorAll('button[data-map],button[data-rule],button[data-vs]')){
      let on=b.dataset.map==m||b.dataset.rule===r||b.dataset.vs===pendingMode;
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
      b.onclick=()=>{if(b.dataset.map)m=+b.dataset.map;if(b.dataset.rule)r=b.dataset.rule;if(b.dataset.vs)pendingMode=b.dataset.vs;refresh()}
    }
    $('goal').textContent=(r==='relay'?'Hold the gold beacons at turn end for one point each. Reach 12 or eliminate the other squad.':'Take out all four opposing heroes.')+(pendingMode==='ai'?' You command Blue.':' Share one screen and pass it after each turn.')};
    refresh();$('cancelBtn').onclick=home;
    $('deployBtn').onclick=()=>{epoch++;state=A.create(pendingMode,Date.now(),m,r);state.meta={timer:0,cmd:null};selected=0;mode='move';slot='primary';techIndex=0;busy=false;started=true;tracking=true;
      if(scene){scene.action=null;scene.effects=[];scene.camera.reset();scene.hover=null;for(let item of scene.texts)item.el.remove();scene.texts=[]}
      closeModal();render();track(me());intro();sound('turn');
    }
  }
  function manual(back=false){
    dialog('<span class="eyebrow">ISLAND LEAGUE · FIELD MANUAL</span><h2>Control the chaos.</h2><p>Each island has 273 tiles. In Relay, end your turn on gold beacons for 1 point each. Score 12 or wipe out the other squad. Elimination ends only on a wipeout. Water blocks walking. Use a bridge, warp pipe or team jump. Click a friendly portrait to select, then Hero info for a close look.</p><div class="rule-grid"><div><h3>01 / Three tickets. One of each.</h3><p>Each turn has 3 shared tickets. Each hero may move once, attack once (primary OR secondary), and use one technique. All actions cost 1 ticket. M / A / T markers dim as actions are used. A gold + on End turn previews relay points. End Turn passes control; cooldowns tick down at the owner’s turn start.</p></div><div><h3>02 / Angles, arcs & cover</h3><p>Direct rays are blocked by full cover; half cover adjacent to the target halves damage. A flank ignores the protected face and adds 25% critical chance. High ground adds 20% damage and ignores lower half cover. Grenades arc over all cover; explosives and cones can hit allies. Target badges show 0 / 50 / 100% (50% uses deterministic damage reduction).</p></div><div><h3>03 / Kinetic movement</h3><p>Move through or next to an enemy for one dash hit. Routes through an ally gain 3 tiles, vault crates, and reach elevated tiles. Blue parabolas show jump routes. Ramps also reach high ground. Landing on a warp pipe transfers you to the other pipe when its exit is clear.</p></div><div><h3>04 / Cover & shields</h3><p>Crates have 40 HP; full cover has 80. Heavy weapons and Echo’s rifle damage cover. Atlas’s hammer instantly breaks all cover in its 3×3 impact zone. Bastion’s barrier halves incoming damage through the enemy turn, but allows displacement. Collect a floating Aegis capsule to absorb the next 2 hits; dash damage consumes a charge.</p></div><div><h3>05 / Super effects</h3><p>Critical chance is 20%, or 45% when flanking, with +25% damage. Blaster criticals cause Burn: 15 immediate fire damage and a forced 2-step run. Rifle criticals and mines apply Honey: no movement or jumps next turn. Grenades push 2 tiles; blocked pushes deal 15 collision damage. Hammer hits and Bastion dashes Bounce 2 tiles, triggering available mid-air Hero Sight.</p></div><div><h3>06 / Deployables & cloak</h3><p>Sentry bombs travel up to 8 tiles toward the nearest reachable enemy, detonate for 50 in a 3×3 area, and continue at their owner’s next turn if still active. Mines trigger when an enemy enters their tile or a cardinal adjacent tile: 45 splash damage + Honey. Cloak blocks direct targeting and overwatch until Echo’s next turn, and breaks on any weapon use.</p></div></div><div class="rules-roster"><b>ATLAS / VANGUARD</b> · 220 HP · Move 6 · Dash 30 · Blaster 35 / Range 7 · Hammer 55 / CD 2 · Hero Sight CD 3<br><b>FUSE / DEMOLITIONIST</b> · 200 HP · Move 5 · Dash 25 · Grenade 30 / Range 6 · Sentry 50 / CD 2 · Magnet (radius 5) CD 2<br><b>ECHO / SHARPSHOOTER</b> · 160 HP · Move 5 · Dash 20 · Rifle 55 / Range 12 (locked after moving) · Mine 45 / Range 4 / CD 2 · Cloak CD 3<br><b>BASTION / PALADIN</b> · 260 HP · Move 5 · Dash 25 · Boomshot 40 / Range 4 / 90° cone · Barrier 50% / CD 3 · Medic 50 HP / Range 3 / CD 2</div><div class="key-hint">CAMERA: drag orbit · Shift / right-drag pan · wheel / pinch zoom · R reset · Cinematic Camera toggle disables action cuts.<br>KEYS: 1 Move · 2 Primary · 3 Secondary · 4 Technique · 5 Medic · E End Turn. Tab to the accessible battlefield grid; arrows navigate and Enter acts.</div><button class="primary" id="closeManual">'+(back?'Back to deployment':'Return to arena')+' <span>→</span></button>','rules-dialog');$('closeManual').onclick=back?setup:closeModal;
  }
  function victory(){
    busy=false;render();hideCoach();const lv=state.level,camp=lv!=null,won=state.winner===0;sound(won||state.mode==='local'?'win':'turn');
    let st=0;if(camp&&won){st=League.stars(state);progress.stars[lv]=Math.max(progress.stars[lv]||0,st);progress.unlocked=Math.max(progress.unlocked,lv+2);saveProgress()}
    const title=state.mode==='local'?teamName(state.winner)+' prevails.':won?'Victory.':'Defeat.';
    const team=A.alive(state).filter(u=>u.team===state.winner);
    dialog('<span class="eyebrow">MATCH COMPLETE / ROUND '+Math.ceil(state.turn/2)+'</span><h2>'+title+'</h2>'+(camp&&won?'<div class="stars">'+[0,1,2].map(i=>i<st?'<b style="animation-delay:'+(.25+i*.35)+'s">★</b>':'<span>★</span>').join('')+'</div>':'')+'<p>'+(state.verdict||'')+'<br>'+team.length+' operative(s) remain standing'+(camp?' · par '+League.LEVELS[lv].par+' rounds':'')+'.</p>'+statsTable()+
      (camp&&won&&lv+1<League.LEVELS.length?'<button id="nextBtn" class="primary">Next level →</button>':'')+'<button id="againBtn" class="'+(camp&&won&&lv+1<League.LEVELS.length?'':'primary')+'">'+(camp?'Retry level':'Rematch')+'</button>'+(camp?'<button id="mapBtn">Campaign map</button>':'')+'<button id="homeBtn">Main menu</button><button id="reviewBtn">Review battlefield</button>');
    if($('nextBtn'))$('nextBtn').onclick=()=>draft('campaign',{level:lv+1});
    $('againBtn').onclick=()=>camp?draft('campaign',{level:lv}):state.meta?.squads?draft(state.mode==='ai'?'ai':'local',{again:true}):setup();
    if($('mapBtn'))$('mapBtn').onclick=campaign;$('homeBtn').onclick=home;$('reviewBtn').onclick=closeModal;
  }
  try{
    scene=new ArenaScene($('arena'),$('billboards'),{
      click,hover
    }
    );scene.camera.cinematic=!matchMedia('(prefers-reduced-motion: reduce)').matches;$('cinematic').checked=scene.camera.cinematic;
  }
  catch(e){
    $('sceneError').textContent=e.message;
  }
  for(let y=0;y<A.H;y++)for(let x=0;x<A.W;x++){
    let b=document.createElement('button');b.dataset.x=x;b.dataset.y=y;b.tabIndex=x===0&&y===0?0:-1;b.onclick=()=>click(x,y);b.onfocus=()=>{
      if(scene)scene.hover={
        x,y
      }
      ;hover(x,y);
    }
    ;b.onkeydown=e=>{
      let d={
        ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]
      }
      [e.key];if(d){
        e.preventDefault();let nx=x+d[0],ny=y+d[1];if(A.inside(nx,ny)){
          b.tabIndex=-1;let next=$('keyboardGrid').children[ny*A.W+nx];next.tabIndex=0;next.focus();
        }
      }
    }
    ;$('keyboardGrid').append(b);
  }
  $('gridToggle').onclick=()=>{
    let open=$('keyboardGrid').classList.toggle('open');$('gridToggle').setAttribute('aria-expanded',open);if(open)$('keyboardGrid').querySelector('button[tabindex="0"]').focus();
  }
  ;
  $('roster').onclick=e=>{
    let b=e.target.closest('[data-hero]');if(b)select(Number(b.dataset.hero));
  }
  ;$('actionBar').onclick=e=>{
    let b=e.target.closest('[data-mode]');if(b&&!b.disabled)choose(b.dataset.mode);
  }
  ;$('endBtn').onclick=endTurn;$('newBtn').onclick=home;$('manualBtn').onclick=()=>manual(false);$('cinematic').onchange=e=>{
    if(scene)scene.camera.cinematic=e.target.checked;
  }

  ;let tracking=true;
  function track(hero){if(!scene||!hero)return;const cam=scene.camera,portrait=innerWidth<700;
    cam.follow=true;
    const p=addHeight(scene.world(hero));p[0]+=hero.team?-1.10:1.10;
    cam.want.target=p;cam.want.size=portrait?2.84:3.33;cam.want.pitch=portrait?.76:.60;cam.want.yaw=hero.team?-.55:.55;}
  function addHeight(p){return [p[0],p[1]+.5,p[2]]}
  $('focusArena').onclick=()=>{if(!scene)return;clearThreat();tracking=true;track(me());say('Following selected hero. Tap Map for an overview.')};
  $('topView').onclick=()=>{if(!scene)return;tracking=false;scene.camera.reset();Object.assign(scene.camera.want,{pitch:1.397,yaw:scene.camera.vertical?Math.PI/2:0,size:7.35})};
  ;$('zoomIn').onclick=()=>scene?.camera.zoom(-170);$('zoomOut').onclick=()=>scene?.camera.zoom(170);$('resetCamera').onclick=()=>{tracking=false;scene?.camera.reset()};document.querySelector('.brand').onclick=e=>{
    e.preventDefault();home();
  }
  ;document.addEventListener('keydown',e=>{
    if($('modal').children.length){
      if(e.key==='Escape'&&started&&!$('continueBtn'))closeModal();if(e.key==='Tab'){
        let buttons=Array.from($('modal').querySelectorAll('button:not(:disabled)')),first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){
          e.preventDefault();last.focus();
        }
        else if(!e.shiftKey&&document.activeElement===last){
          e.preventDefault();first.focus();
        }
      }
      return;
    }
    if(scene?.threat&&['Escape','1','2','3','4','5','e','E','r','R'].includes(e.key)){clearThreat();return}
    if(e.key==='p'||e.key==='P'){pause();return}
    if(e.key==='u'||e.key==='U'||(e.ctrlKey&&e.key.toLowerCase()==='z')){e.preventDefault();doUndo();return}
    if(!e.target.closest?.('#keyboardGrid')){const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();padMove(d[0],d[1]);return}if((e.key==='Enter'||e.key===' ')&&pad.cursor&&e.target===$('arena')){e.preventDefault();click(pad.cursor.x,pad.cursor.y);return}if(e.key==='['||e.key===']'){cycleHero(e.key===']'?1:-1);return}}
    let action={
      1:'move',2:'primary',3:'secondary',4:'tech0',5:'tech1'
    }
    [e.key];if(action)choose(action);if(e.key.toLowerCase()==='e')endTurn();if(e.key.toLowerCase()==='r')$('resetCamera').click();if(e.key==='Escape'){if($('keyboardGrid').classList.contains('open'))$('gridToggle').click();$('journal').hidden=true;select(selected)}
  }

  );
  const paths=['M3 12h17m-6-6 6 6-6 6M3 6h5M3 18h5','M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0','M3 19 14 8M9 5l4-4 10 10-4 4z','M3 17Q9 -5 18 11M21 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M3 7h18v12H3zM12 7V3m-5 9v2m10-2v2','M2 12Q12 -1 22 12 12 25 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M3 18h18l-4-8H7ZM12 10V3M4 5l2 2m12 0 2-2','M3 12 19 3q4 9 0 18ZM3 12h11','M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z','M12 2 3 6v6q2 7 9 10 7-3 9-10V6Z','M4 4v10a8 8 0 1 0 16 0V4h-5v10a3 3 0 1 1-6 0V4ZM4 9h5m6 0h5','M3 3l18 18M3 11Q8 3 18 9M6 14Q14 21 21 12','M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q6 7 0 14','M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6'];
  function picture(i){return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'}
  let audio,muted=false;
  function sound(kind){
    if(muted||!window.AudioContext)return;
    try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
    let notes=({select:[640],move:[320,440],turn:[440,660,880],win:[392,494,587,784],direct:[300,110],cone:[140,64],arc:[380,190,95],heal:[523,659,784]})[kind]||[262,392];
    notes.forEach((hz,i)=>{let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.085;o.type=hz<200?'triangle':'sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.067,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.21);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.22)})}catch{}
  }
  $('sound').innerHTML=picture(12);$('sound').onclick=()=>{muted=!muted;$('sound').innerHTML=picture(muted?13:12);$('sound').setAttribute('aria-pressed',muted);sound('select')};
  $('logBtn').onclick=()=>$('journal').hidden=!$('journal').hidden;
  $('closeLog').onclick=()=>$('journal').hidden=true;
  function inspectHero(t){
    if(!t||busy||!t.hp)return;
    const cls=A.CLASSES[t.c],w=cls.primary,enemy=t.team!==state.team;
    const squad=A.alive(state).filter(v=>v.team===t.team);
    const stat=(symbol,label,value)=>'<div class="field"><i>'+symbol+'</i><span>'+label+'<b>'+value+'</b></span></div>';
    const attack=(v,n)=>v?stat(n,v.name,v.damage+' dmg · '+v.range+' tiles'):'';
    const selectSquad=squad.map(v=>'<button class="mini '+(v===t?'active':'')+'" data-unit="'+v.id+'" aria-label="'+A.label(v)+'">'+portrait(v.c,v.team,v.skin)+'</button>').join('');
    dialog('<div class="who"><div><span class="eyebrow">'+teamName(t.team)+' squad · '+cls.role+'</span><h2>'+cls.name+'</h2><div class="minis">'+selectSquad+'</div></div><div class="face">'+portrait(t.c,t.team,t.skin)+'</div></div>'+
      '<div class="fields">'+stat('♥','Health',t.hp+' / '+t.max)+stat('↗','Movement',A.moveRange(t)+' tiles')+stat('↯','Dash',cls.dash+' dmg')+attack(w,'◎')+attack(cls.secondary,'✦')+stat('◆','Elevation',A.height(state,t)>=1?'High · +20%':'Ground')+'</div>'+[w,cls.secondary].filter(Boolean).map(v=>'<p class="skill"><b>'+v.name+' · '+v.damage+' dmg · '+v.range+' tiles</b> '+howWeapon(v)+'</p>').join('')+
      cls.techs.map((z,j)=>'<p class="skill"><b>'+z.name+(t.cooldowns['tech'+j]?' · '+t.cooldowns['tech'+j]+' turns':'')+'</b> '+z.description+'</p>').join('')+
      (statuses(t).length?'<p>'+statuses(t).join(' · ')+'</p>':'')+
      '<div class="choices"><button id="back">Back to battle</button><button id="checkRange" class="primary">'+(enemy?'Show threat':'Follow hero')+' →</button></div>','scout '+(enemy?'rival':''));
    for(let b of $('modal').querySelectorAll('[data-unit]'))b.onclick=()=>inspectHero(state.units[+b.dataset.unit]);
    $('back').onclick=closeModal;
    $('checkRange').onclick=()=>{
      closeModal();
      if(!enemy){tracking=true;select(t.id);return}
      if(!scene)return;
      tracking=false;scene.camera.reset();scene.threat=t;
      const cells=[],copy=JSON.parse(JSON.stringify(state)),actor=copy.units[t.id];
      copy.team=actor.team;copy.tickets=3;actor.hasMoved=actor.hasAttacked=false;
      for(let y=0;y<A.H;y++)for(let x=0;x<A.W;x++){
        if((x===t.x&&y===t.y)||state.tiles[y][x]==='water')continue;
        const q={x,y};
        if(A.dist(t,q)>w.range)continue;
        if(A.aim(copy,actor,{...q,id:-1,team:state.team,hp:1},'primary').hit>0)cells.push(q)
      }
      scene.redTiles=cells;
      $('danger').hidden=false;$('danger').textContent=cls.name+' · '+w.name+' range   ×';
      say('Red marks potential range from this position. Tap × to return.')
    }
  }
  function clearThreat(){
    if(!scene?.threat)return false;
    scene.threat=null;$('danger').hidden=true;tracking=true;track(me());intro();return true
  }
  $('danger').onclick=clearThreat;
  document.addEventListener('click',e=>{if(e.target.closest('button:not(#danger)')&&!e.target.closest('.tools'))clearThreat()},true);
  $('inspect').onclick=()=>inspectHero(me());$('undoBtn').onclick=doUndo;
  $('rivals').onclick=()=>inspectHero(A.alive(state).find(t=>t.team!==state.team));
  $('enemies').onclick=e=>{
    const chip=e.target.closest('.enemy-chip');
    if(chip)inspectHero(state.units.filter(t=>t.team!==state.team)[[...$('enemies').children].indexOf(chip)])
  };
  function intro(){say(({relay:'End turns on gold beacons. First to '+state.target+' wins. Tap inside blue to move.',reach:'Get any hero onto a gold landing zone before the round limit.',survive:'Stay alive for '+state.limit+' rounds. Reinforcements arrive every round.',boss:'Defeat King Grumble. His guards will shield him.'})[state.rule]||'Eliminate all rivals. Tap inside the blue line to move or choose an action.')}
  /* ===================== Island League: menus, draft, campaign, timer, controller ===================== */
  var pad={on:false,prev:[],cursor:null,rep:0,dir:''},undo=null;
  // Plain-language weapon rules, shown on buttons, hero info and while aiming.
  const HOW={direct:'Straight shot. Full cover in the line blocks it; half cover beside the target halves damage. Shoot from the side to flank.',arc:'Lobbed over all cover. Explodes in a 3×3 area and hits allies too.',cone:'90° blast reaching 4 tiles. Hits everyone in the cone, allies included, and chips cover.',melee:'Hits the tile beside you and the 3×3 around it, and smashes all cover there.',mine:'Placed on an empty tile up to 4 away. Explodes when a rival steps beside it.',sentry:'Rolls up to 8 tiles toward the nearest rival, then explodes in a 3×3 area.'};
  const FXT={burn:'Critical hits Burn: 15 damage and a forced 2-step run.',honey:'Critical hits Honey: no movement next turn.',push:'Critical hits Push 2 tiles; slamming into something deals 15.',bounce:'Hits Bounce the target 2 tiles.'};
  function howWeapon(w){return HOW[w.type]+(w.status?' '+FXT[w.status]:'')+(w.cooldown?' Recharges after '+w.cooldown+' turns.':'')+(w.name==='Precision rifle'?' Cannot fire after moving.':'')}
  function aimWhy(u,t,info){
    const w=A.CLASSES[u.c][slot],d=A.dist(u,t);
    if(info.reason==='Out of range.')return 'Out of range: '+d.toFixed(1)+' tiles away, '+w.name+' reaches '+w.range+'.';
    if(info.reason==='Full cover blocks the ray.'){const b=A.ray(u,t).find(q=>A.terrain(state,q)==='full');return 'Blocked by full cover at '+String.fromCharCode(65+b.x)+(b.y+1)+'. Move to flank it, break it, or lob a grenade over it.'}
    return info.reason;
  }
  function doUndo(){
    if(!undo||busy)return;const q=JSON.parse(undo);state=q.state;selected=q.selected;mode='move';slot='primary';undo=null;
    if(scene){scene.action=null;scene.hover=null}pad.cursor=null;render();sound('select');say('Move undone and ticket refunded. Pick a different tile.');
  }
  const PROGRESS='relay-league-progress',CPU=[['rex','Easy'],['scotch','Normal'],['frost','Hard']],ISLANDS=['Cobalt Cay','Ember Grove','Frostfall'];
  let progress={unlocked:1,stars:{}};try{Object.assign(progress,JSON.parse(localStorage.getItem(PROGRESS))||{})}catch{}
  const saveProgress=()=>{try{localStorage.setItem(PROGRESS,JSON.stringify(progress))}catch{}};
  let clock=0;
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function modeText(){const c=League.COMMANDERS[state.meta?.cmd||(state.level!=null?League.LEVELS[state.level]?.cmd:'')];return state.level!=null&&c?'CAMPAIGN · '+c.name.toUpperCase():state.mode==='ai'?(c?'VS '+c.name.toUpperCase():'SOLO vs AI'):'LOCAL 2 PLAYER'}
  function missionText(){
    const r=Math.ceil(state.turn/2),boss=state.units.find(u=>u.boss);
    const goal=({relay:'Blue '+state.score[0]+'  •  Coral '+state.score[1]+'  /  First to '+state.target,reach:'Reach a gold landing zone',survive:'Survive '+state.limit+' rounds',boss:'Defeat '+(boss?A.label(boss):'the boss')})[state.rule]||'Eliminate the opposing squad';
    return goal+(state.limit?'  ·  Round '+Math.min(r,state.limit)+' / '+state.limit:'')+(state.showtime?'  ·  SHOWTIME':'');
  }
  function startMatch(vs,o,meta){
    hideCoach();undo=null;epoch++;state=A.create(vs,o.seed??Date.now(),o.map,o.rule,o.opts);state.meta={timer:0,cmd:null,...meta};
    selected=A.alive(state).find(u=>u.team===0)?.id??0;mode='move';slot='primary';techIndex=0;busy=false;started=true;tracking=true;clock=state.meta.timer;pad.cursor=null;
    if(scene){scene.action=null;scene.effects=[];scene.camera.reset();scene.hover=null;for(let item of scene.texts)item.el.remove();scene.texts=[]}
    closeModal();render();track(me());intro();sound('turn');
    const c=meta.cmd&&League.COMMANDERS[meta.cmd];
    if(c)dialog('<div class="rival"><span class="portrait">'+cmdPortrait(meta.cmd)+'</span><div><span class="eyebrow">'+esc(c.style)+' commander</span><h2>'+esc(c.name)+'</h2><p>“'+esc(c.quote)+'”</p></div></div>'+(state.level!=null?'<p>'+esc(League.LEVELS[state.level].tip)+'</p>':'')+'<button id="fightBtn" class="primary">Fight! →</button>','intro');
    if($('fightBtn'))$('fightBtn').onclick=()=>{closeModal();coach('start')};
  }
  function cmdPortrait(id){const c=League.COMMANDERS[id],k={rex:0,clank:0,sable:2,scotch:0,wilma:3,queen:1,frost:2,grumble:3}[id];return portrait(k,1,id==='grumble'?{...c.skin,crown:true}:c.skin)}
  function padHint(){return '<p class="pad-hint">Controller: D-pad / stick move · A select · B back · X map · Y end turn · LB/RB hero · LT/RT action · Start pause</p>'}
  function home(){
    if(busy){say('Finish this action before leaving the match.');return}
    const live=started&&state.winner===null,done=Object.keys(progress.stars).length;
    dialog('<span class="eyebrow">RELAY ARENA · ISLAND LEAGUE</span><h2>Squad tactics on <em>floating islands.</em></h2><p>Three shared tickets a turn. Move, blast, dash through rivals and team-jump off your allies.</p>'+
      (live?'<button id="hContinue" class="primary">Continue match →</button>':'')+
      '<div class="menu-grid"><button data-go="campaign"><b>Campaign</b><small>8 commanders · '+done+' / 8 cleared</small></button><button data-go="local"><b>Versus · 2 players</b><small>Draft squads · pass & play</small></button><button data-go="ai"><b>Versus · CPU</b><small>Easy · Normal · Hard</small></button><button data-go="quick"><b>Quick match</b><small>Classic 4 v 4</small></button></div><button id="hManual">Field manual</button>'+padHint(),'home');
    if($('hContinue'))$('hContinue').onclick=closeModal;$('hManual').onclick=()=>{manual(false);$('closeManual').onclick=home};
    for(const b of $('modal').querySelectorAll('[data-go]'))b.onclick=()=>({campaign,local:()=>draft('local'),ai:()=>draft('ai'),quick:setup})[b.dataset.go]();
  }
  function campaign(){
    const L=League;
    dialog('<span class="eyebrow">ISLAND LEAGUE · CAMPAIGN</span><h2>Eight commanders. Three islands.</h2><p>Each rival has a style: some rush, some snipe, some turtle. Clear a level to unlock the next. Finish under par for three stars.</p><div class="levels">'+
      L.LEVELS.map((v,i)=>{const c=L.COMMANDERS[v.cmd],lock=i+1>progress.unlocked,st=progress.stars[i]||0;
        return '<button class="level'+(lock?' locked':'')+'" data-level="'+i+'" '+(lock?'disabled':'')+'><span class="portrait">'+cmdPortrait(v.cmd)+'</span><span class="lv-text"><small>Level '+(i+1)+' · '+ISLANDS[v.map]+'</small><b>'+esc(v.name)+'</b><small>vs '+esc(c.name)+' · '+esc(c.style)+'</small><small class="obj">'+L.OBJECTIVES[v.rule]+(v.limit?' · '+v.limit+' rounds':'')+'</small><span class="stars">'+'★'.repeat(st)+'<span>'+'★'.repeat(3-st)+'</span></span></span></button>'}).join('')+
      '</div><button id="cBack">Main menu</button>','wide');
    for(const b of $('modal').querySelectorAll('[data-level]'))b.onclick=()=>draft('campaign',{level:+b.dataset.level});$('cBack').onclick=home;
  }
  let D=null;
  function draft(kind,opt={}){
    const prev=D,again=opt.again&&state.meta?.squads;
    D={kind,level:opt.level??null,team:0,teams:kind==='campaign'?[(prev?.kind==='campaign'&&prev.teams[0].length===4?prev.teams[0]:[0,1,2,3]).slice(),[]]:again?state.meta.squads.map(t=>t.slice()):[[],[]],
      map:again?state.map:0,rule:again?state.rule:'relay',limit:again?state.limit:7,items:again?state.items:true,hazards:again?!!state.hazards?.length:false,diff:progress.diff||'standard',timer:again?state.meta.timer:0,cmd:again?state.meta.cmd||'scotch':'scotch'};
    const lv=D.level!=null&&League.LEVELS[D.level];
    dialog('<span class="eyebrow">'+(kind==='campaign'?'LEVEL '+(D.level+1)+' · '+esc(lv.name):kind==='ai'?'VERSUS · CPU':'VERSUS · 2 PLAYERS')+'</span><h2>'+(kind==='campaign'?'Pick your squad.':'Draft your squads.')+'</h2><div id="draftBody"></div>','wide draft');
    paintDraft();
  }
  function paintDraft(){
    const d=D,camp=d.kind==='campaign',cpu=d.kind==='ai',keep=document.activeElement?.dataset?.k;
    const slots=t=>'<div class="slots '+(t?'coral':'blue')+'">'+[0,1,2,3].map(i=>{const c=d.teams[t][i];return '<button data-k="slot'+t+i+'" data-slot="'+t+','+i+'" class="slot">'+(c==null?'<i>+</i>':'<span class="portrait">'+portrait(c,t)+'</span><small>'+A.CLASSES[c].name+'</small>')+'</button>'}).join('')+'</div>';
    const head=t=>'<button data-k="head'+t+'" data-team="'+t+'" class="dh '+(t?'coral':'blue')+(d.team===t?' cur':'')+'"><b>'+(t?'TEAM 2':'TEAM 1')+'</b><span>'+(t&&cpu?esc(League.COMMANDERS[d.cmd].name)+(d.teams[1].length?'':' · auto-drafts'):d.teams[t].map(c=>A.CLASSES[c].name).join(' · ')||'Pick 4 heroes')+'</span></button>';
    const roster='<div class="roster-pick">'+A.CLASSES.map((q,c)=>{const n0=d.teams[0].filter(x=>x===c).length,n1=d.teams[1].filter(x=>x===c).length;
      return '<button data-k="hero'+c+'" data-hero-pick="'+c+'" class="pick"><span class="portrait">'+portrait(c,d.team)+'</span><b>'+q.name+'</b><small>'+q.role+' · '+q.hp+' HP · Move '+q.move+'</small><small>'+q.primary.name+' '+q.primary.damage+' · '+q.techs.map(t=>t.name).join(' · ')+'</small>'+(n0||n1?'<em>'+(n0?'<i class="blue">TEAM 1'+(n0>1?' ×'+n0:'')+'</i>':'')+(n1?'<i class="coral">TEAM 2'+(n1>1?' ×'+n1:'')+'</i>':'')+'</em>':'')+'</button>'}).join('')+'</div>';
    const pick=(label,key,vals)=>'<div class="opt"><span>'+label+'</span>'+vals.map(([v,t])=>'<button data-k="'+key+v+'" data-opt="'+key+'" data-val="'+v+'" class="'+(String(d[key])===String(v)?'active':'')+'">'+t+'</button>').join('')+'</div>';
    const options=camp?pick('Difficulty','diff',Object.entries(League.DIFFICULTY).map(([k,v])=>[k,v.name])):pick('Island','map',ISLANDS.map((n,i)=>[i,n]))+pick('Rule','rule',[['relay','Relay'],['elimination','Elimination']])+pick('Rounds','limit',[[0,'No limit'],[7,'7'],[10,'10']])+pick('?-blocks','items',[[true,'On'],[false,'Off']])+pick('Hot vents','hazards',[[false,'Off'],[true,'On']])+pick('Turn timer','timer',[[0,'Off'],[45,'45s'],[75,'75s'],[120,'120s']])+(cpu?pick('Opponent','cmd',CPU.map(([id,t])=>[id,t+' · '+League.COMMANDERS[id].name])):'');
    const ready=d.teams[0].length===4&&(camp||cpu||d.teams[1].length===4);
    $('draftBody').innerHTML='<div class="draft-head">'+head(0)+(camp?'':head(1))+'</div><div class="draft-slots">'+slots(0)+(camp?'':slots(1))+'</div>'+roster+'<p class="hint">'+(camp?'Up to 2 of each hero. Tap a slot to clear it.':'Team '+(d.team+1)+' is picking. Up to 2 of each hero. Tap a team banner to switch, a slot to clear it.')+'</p>'+options+
      '<div class="choices"><button data-k="auto" id="dAuto">Auto-fill</button><button data-k="back" id="dBack">Back</button></div><button data-k="go" id="dGo" class="primary" '+(ready?'':'disabled')+'>'+(camp?'Deploy →':'Fight! →')+'</button>'+padHint();
    const body=$('draftBody');
    for(const b of body.querySelectorAll('[data-team]'))b.onclick=()=>{if(!(cpu&&+b.dataset.team===1)){d.team=+b.dataset.team;paintDraft()}};
    for(const b of body.querySelectorAll('[data-slot]'))b.onclick=()=>{const [t,i]=b.dataset.slot.split(',').map(Number);if(d.teams[t][i]!=null){d.teams[t].splice(i,1);d.team=t;paintDraft()}};
    for(const b of body.querySelectorAll('[data-hero-pick]'))b.onclick=()=>{const c=+b.dataset.heroPick,t=d.teams[d.team];
      if(t.length>=4){say('That squad is full. Tap a slot to clear it.',true);return}if(t.filter(x=>x===c).length>=2){say('Up to 2 of each hero per squad.',true);return}
      t.push(c);sound('select');if(t.length===4&&!camp&&!cpu&&d.teams[1-d.team].length<4)d.team=1-d.team;paintDraft()};
    for(const b of body.querySelectorAll('[data-opt]'))b.onclick=()=>{const k=b.dataset.opt,v=b.dataset.val;d[k]=k==='items'||k==='hazards'?v==='true':k==='rule'||k==='cmd'||k==='diff'?v:+v;paintDraft()};
    $('dAuto').onclick=()=>{for(const t of camp?[0]:cpu?[0]:[0,1])while(d.teams[t].length<4){const c=[0,1,2,3].find(c=>!d.teams[t].includes(c))??Math.floor(Math.random()*4);d.teams[t].push(c)}paintDraft()};
    $('dBack').onclick=camp?campaign:home;
    $('dGo').onclick=deploy;
    const f=keep&&body.querySelector('[data-k="'+keep+'"]');(f&&!f.disabled?f:body.querySelector('[data-hero-pick]')).focus();
  }
  function statsTable(){
    const st=state.stats||{dealt:{},kos:{}},side=state.mode==='local'?state.winner:0;
    const rows=state.units.filter(u=>u.team===side).map(u=>({u,d:st.dealt[u.id]||0,k:st.kos[u.id]||0})).sort((a,b)=>b.d-a.d||b.k-a.k);if(!rows.length)return '';
    const top=rows[0],max=Math.max(1,top.d);
    return '<div class="mvp"><span class="portrait">'+portrait(top.u.c,top.u.team,top.u.skin)+'</span><div><span class="eyebrow">MVP · '+teamName(side)+' squad</span><b>'+esc(A.label(top.u))+'</b><small>'+top.d+' damage · '+top.k+' knockout'+(top.k===1?'':'s')+'</small></div></div><div class="statrows">'+
      rows.map(r=>'<div><span>'+esc(A.label(r.u))+(r.u.hp?'':' · KO')+'</span><i><b style="width:'+(r.d/max*100)+'%"></b></i><small>'+r.d+' · '+r.k+' KO</small></div>').join('')+'</div>';
  }
  // First campaign battle: short coach tips that advance as you play.
  const COACH=['Pick a hero (portrait, or LB/RB). Blue tiles show where it can move: tap one. Routes through an ally team-jump 3 tiles farther.','Red rings mark targets. Choose a weapon and tap a rival. Shoot from the side of their cover to flank it for full damage.','Your squad shares 3 tickets per turn. Spend them, then press End turn (Y on a controller).','Last tip: path straight through a rival to dash them for free damage, and grab ?-blocks and Aegis capsules on the way. Good luck!'];
  let coachStep=-1;
  function showCoach(i){coachStep=i;const el=$('coach');el.hidden=false;el.innerHTML='<b>Coach · '+(i+1)+' / '+COACH.length+'</b><span>'+COACH[i]+'</span><button id="coachSkip">'+(i===COACH.length-1?'Got it':'Skip tips')+'</button>';$('coachSkip').onclick=()=>{hideCoach();progress.coached=true;saveProgress()}}
  function hideCoach(){coachStep=-1;$('coach').hidden=true}
  function coach(kind){
    if(state.level!==0||progress.coached||state.mode!=='ai')return;
    if(kind==='start')showCoach(0);
    else if(coachStep===0&&kind==='move')showCoach(1);
    else if(coachStep===1&&kind==='attack')showCoach(2);
    else if(coachStep===2&&kind==='turn')showCoach(3);
    else if(coachStep===3&&kind==='turn'){hideCoach();progress.coached=true;saveProgress()}
  }
  function deploy(){
    const d=D;
    if(d.kind==='campaign'){progress.diff=d.diff;saveProgress();const o=League.options(d.level,d.teams[0],Date.now(),d.diff);startMatch('ai',o,{cmd:League.LEVELS[d.level].cmd,squads:[d.teams[0]]});return}
    let t1=d.teams[1].slice();if(d.kind==='ai'&&t1.length<4){const pool=[0,0,1,1,2,2,3,3].filter(c=>t1.filter(x=>x===c).length<2);while(t1.length<4)t1.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])}
    startMatch(d.kind==='ai'?'ai':'local',{map:d.map,rule:d.rule,opts:{squads:[d.teams[0],t1],items:d.items,hazards:d.hazards,limit:d.limit,ai:d.kind==='ai'?League.COMMANDERS[d.cmd].ai:null}},{timer:d.timer,cmd:d.kind==='ai'?d.cmd:null,squads:[d.teams[0].slice(),d.kind==='ai'?d.teams[1].slice():t1]});
  }
  // Turn timer (versus option). Pauses while a dialog is open or the computer is acting.
  setInterval(()=>{
    const el=$('clock'),t=state.meta?.timer;
    if(!t||!started||state.winner!==null){el.hidden=true;return}
    el.hidden=false;const human=!(state.mode==='ai'&&state.team===1);
    if(human&&!busy&&!$('modal').children.length){clock-=.25;if(clock<=0){clock=t;say('Time! Turn passes.',true);endTurn()}}
    el.textContent=Math.max(0,Math.ceil(clock))+'s';el.classList.toggle('low',clock<=10);
  },250);
  // ---------- Controller (standard mapping; Xbox, PlayStation, Switch Pro, Steam Deck) ----------
  function padStatus(on){pad.on=on;$('padPill').hidden=!on}
  addEventListener('gamepadconnected',()=>{padStatus(true);say('Controller connected. D-pad moves the cursor, A acts, Start pauses.')});
  addEventListener('gamepaddisconnected',()=>padStatus(false));
  function screenStep(from,dx,dy){
    if(!scene)return A.inside(from.x+dx,from.y+dy)?{x:from.x+dx,y:from.y+dy}:from;
    const a=scene.project(scene.world(from));let best=null,score=.2;
    for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:from.x+ox,y:from.y+oy};if(!A.inside(n.x,n.y))continue;const b=scene.project(scene.world(n)),vx=b.x-a.x,vy=b.y-a.y,l=Math.hypot(vx,vy)||1,s=(vx*dx+vy*dy)/(l*Math.hypot(dx,dy));if(s>score){score=s;best=n}}
    return best||from;
  }
  function modalNav(dx,dy){
    const list=[...$('modal').querySelectorAll('button:not(:disabled)')].filter(b=>b.offsetParent);if(!list.length)return;const cur=document.activeElement;
    if(!list.includes(cur)){list[0].focus();return}
    const r=cur.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bs=1e9;
    for(const b of list){if(b===cur)continue;const q=b.getBoundingClientRect(),vx=q.left+q.width/2-cx,vy=q.top+q.height/2-cy,along=vx*dx+vy*dy;if(along<=4)continue;const sc=along+Math.abs(vx*dy-vy*dx)*2.5;if(sc<bs){bs=sc;best=b}}
    if(best){best.focus();best.scrollIntoView({block:'nearest'})}
  }
  function padMove(dx,dy){
    if($('modal').children.length){modalNav(dx,dy);return}
    if(!started||state.winner!==null)return;const from=pad.cursor||me()||{x:0,y:0};pad.cursor=screenStep(from,dx,dy);if(scene)scene.hover=pad.cursor;hover(pad.cursor.x,pad.cursor.y);
  }
  function cycleHero(dir){const list=A.alive(state).filter(u=>u.team===state.team);if(!list.length||busy)return;const i=list.findIndex(u=>u.id===selected);select(list[(i+dir+list.length)%list.length].id);if(scene)scene.hover=pad.cursor}
  function cycleAction(dir){const list=[...$('actionBar').querySelectorAll('[data-mode]')].filter(b=>!b.disabled&&b.style.display!=='none');if(!list.length)return;const cur=list.findIndex(b=>b.classList.contains('active'));choose(list[(cur+dir+list.length)%list.length].dataset.mode)}
  function pause(){
    if(!started){home();return}if(busy)return;
    dialog('<span class="eyebrow">PAUSED · ROUND '+Math.ceil(state.turn/2)+'</span><h2>Take a breather.</h2><p>'+esc(missionText())+'</p><button id="pResume" class="primary">Resume →</button><button id="pManual">Field manual</button><button id="pHome">Main menu</button>');
    $('pResume').onclick=closeModal;$('pManual').onclick=()=>{manual(false);$('closeManual').onclick=pause};$('pHome').onclick=home;
  }
  function padBack(){
    const m=$('modal');if(m.children.length){const b=m.querySelector('#cancelBtn,#back,#reAim,#pResume,#dBack,#cBack,#closeManual,#hContinue,#fightBtn,#reviewBtn');if(b)b.click();return}
    if(scene?.threat){clearThreat();return}if(undo){doUndo();return}select(selected);
  }
  function padButton(i){
    const open=$('modal').children.length>0;
    if(i===9){if(open&&$('pResume'))closeModal();else if(!open)pause();return}
    if(i===0){if(open){const f=document.activeElement;if(f&&$('modal').contains(f)&&f.tagName==='BUTTON')f.click();else $('modal').querySelector('button:not(:disabled)')?.focus();return}
      if(pad.cursor)click(pad.cursor.x,pad.cursor.y);else{pad.cursor={x:me().x,y:me().y};if(scene)scene.hover=pad.cursor}return}
    if(i===1){padBack();return}
    if(open||!started)return;
    if(i===2){$('topView').click();return}
    if(i===3){endTurn();return}
    if(i===4)cycleHero(-1);if(i===5)cycleHero(1);if(i===6)cycleAction(-1);if(i===7)cycleAction(1);if(i===8)inspectHero(me());if(i===10||i===11)$('focusArena').click();
  }
  function padPoll(){
    const g=[...(navigator.getGamepads?.()||[])].find(Boolean);
    if(g){
      if(!pad.on)padStatus(true);
      g.buttons.forEach((b,i)=>{const p=b.pressed;if(p&&!pad.prev[i]&&(i<12||i>15))padButton(i);pad.prev[i]=p});
      const ax=g.axes[0]||0,ay=g.axes[1]||0;let dx=0,dy=0;
      if(g.buttons[14]?.pressed||ax<-.5)dx=-1;else if(g.buttons[15]?.pressed||ax>.5)dx=1;
      if(g.buttons[12]?.pressed||ay<-.5)dy=-1;else if(g.buttons[13]?.pressed||ay>.5)dy=1;
      const key=dx+','+dy,now=performance.now();
      if(dx||dy){if(key!==pad.dir||now>pad.rep){padMove(dx,dy);pad.rep=now+(key!==pad.dir?300:120);pad.dir=key}}else pad.dir='';
      const rx=g.axes[2]||0,ry=g.axes[3]||0;
      if(scene&&!$('modal').children.length){if(Math.abs(rx)>.25){tracking=false;scene.camera.want.yaw+=rx*.035}if(Math.abs(ry)>.3)scene.camera.zoom(ry*22)}
    }
    requestAnimationFrame(padPoll);
  }
  requestAnimationFrame(padPoll);

  let resumed=false;
  try{let q=JSON.parse(localStorage.getItem('relay-sunbreak-1'));if(q&&q.state.tiles.length===A.H&&q.state.units[q.selected]?.hp>0){state=q.state;selected=q.selected;resumed=true}}catch{}
  render();track(me());intro();if(resumed)say('Match resumed. Select a hero to continue.');else{started=false;home()}
  if(!scene){$('gridToggle').click();say('3D is unavailable. Play using the grid.')}

}
)();
