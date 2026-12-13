(()=>{
  'use strict';
  const A=Arena,$=id=>document.getElementById(id),teamName=t=>t?'Coral':'Blue';let state=A.create('ai',Date.now(),3,'elimination'),selected=0,mode='move',slot='primary',techIndex=0,busy=false,started=true,epoch=0,showRisk=false,scene=null;
  const me=()=>state.units.find(u=>u.id===selected),snapshot=()=>state.units.map(u=>({
    ...u,cooldowns:{
      ...u.cooldowns
    }
  }
  ));
  const portrait=k=>'<span aria-hidden="true" class="art h'+k+'"></span>';
  const challenges=['Rookie','Ranger','Ace'];
  const intel=[
    'Move into a lane and set a reaction shot. The hammer breaks nearby walls.',
    'Throw over walls or pull enemies into a cluster. Keep allies clear of the blast.',
    'Take the high route. Shoot before moving or leave a mine behind.',
    'Knock rivals back on a dash. Protect adjacent allies or patch up one hero.',
    'Heal everyone within three tiles at once. Use Bloom to release stuck allies.',
    'Dash through two different rivals. Use Slipstream before moving to extend your reach.'
  ];
  let stars=[0,0,0],plan=null,hasMatch=false;
  try{let saved=JSON.parse(localStorage.getItem('scout-stars'));if(Array.isArray(saved)&&saved.length===3)stars=saved}catch{}
  function setup(next){
    if(busy)return;
    cancelPlan();clearThreat();document.body.classList.add('lobby');
    const old=hasMatch?state:null;
    plan={kind:old?.mission>=0?'story':old?.mode||'ai',stage:old?.mission>=0?old.mission:0,map:old?.map??3,
      order:[],draft:old?.draft?'alternate':'free',rule:['blitz','relay'].includes(old?.rule)?old.rule:'elimination',level:old?.style??1,side:0,focus:0,
      squads:old?old.picks.map(a=>a.slice()):[[0,4,5],[1,3,2]]};
    if(Number.isInteger(next)){plan.kind='story';plan.stage=next}
    plan.focus=plan.squads[0][0];drawLobby();
  }
  function drawLobby(){
    const {kind,stage,map,rule,level,focus,draft,order}=plan,story=kind==='story',match=A.missions[stage];
    const duel=kind==='local'&&draft==='alternate',ready=order.length===6;
    const side=duel?order.length%2:plan.side,squads=duel?A.draftTeams(order):plan.squads,team=squads[side];
    const hero=A.CLASSES[focus],blue=side===0;
    const tabs=(field,items,value)=>items.map(([id,label])=>'<button data-choice="'+field+'" data-value="'+id+'" aria-pressed="'+(value===id)+'">'+label+'</button>').join('');
    const roster=A.CLASSES.map((v,k)=>{
      if(duel){
        const i=order.indexOf(k),assigned=i>=0;
        const color=i%2?'coral':'blue';
        const badge=assigned?teamName(i%2)+' '+(1+Math.floor(i/2)):'+';
        return '<button data-pick="'+k+'" class="pick '+(assigned?'taken '+color:'')+'" '+(assigned?'disabled':'')+'>'+portrait(k)+'<span class="index">'+badge+'</span><span class="cap"><b>'+v.name+'</b><small>'+v.role+'</small></span></button>'
      }
      let n=team.indexOf(k);
      return '<button data-pick="'+k+'" aria-pressed="'+(n!==-1)+'" class="pick '+(n!==-1?'picked':'')+'">'+portrait(k)+
        '<span class="index">'+(n!==-1?n+1:'+')+'</span><span class="cap"><b>'+v.name+'</b><small>'+v.role+'</small></span></button>'
    }).join('');
    const swap=!duel&&team.length===3&&!team.includes(focus);
    const missionList=A.missions.map((v,j)=>'<button data-choice="stage" data-value="'+j+'" aria-pressed="'+(j===stage)+'" '+(j&&!stars[j-1]?'disabled':'')+'>'+(j&&!stars[j-1]?'Locked':'0'+(j+1)+'  '+'★'.repeat(stars[j]))+'</button>').join('');
    const stat=(v,k)=>'<span><b>'+v+'</b>'+k+'</span>';
    const heading=duel?(ready?'Squads ready':teamName(side)+' picks next'):kind==='local'?teamName(side)+' squad':'Pick your squad';
    const deploy=duel?(ready?'Deploy squads →':'Pick '+(6-order.length)+' more'):swap?'Pick a hero to replace':team.length<3?'Pick '+(3-team.length)+' more':kind==='local'&&blue?'Choose Coral squad →':'Deploy squad →';
    const ruleHint=rule==='blitz'?'Six rounds. Keep the highest percentage of starting HP or defeat all rivals.':rule==='relay'?'Hold beacons after Coral plays. Lead with 12 points or defeat all rivals.':'Defeat all three rivals. No round limit.';
    const canReturn=hasMatch&&state.winner===null;
    $('modal').innerHTML=`<section class="hangar" aria-label="Squad selection">
      <div class="lhead">
        <div class="titlemark"><span>⚡</span>BLAST <em>BRIGADE</em></div>
        ${canReturn?'<button id="backIn">Resume match →</button>':'<span class="edition">Scout edition</span>'}
      </div>
      <div class="base">
        <div class="switches">${tabs('kind',[['ai','Solo vs AI'],['local','Pass & play'],['story','Campaign']],kind)}</div>
        <div class="loadout">
         <section class="selection">
          <div class="subline"><h1 aria-live="polite">${heading}</h1><b>${duel?order.length+' / 6':team.length+' / 3'}</b></div>
          <div class="cast">${roster}</div>
          <div class="hint">${duel?'Take turns picking one hero each. No duplicates.':swap?'Swap '+hero.name+' in by tapping a numbered hero.':'Tap + to swap heroes. Numbers show deployment order.'}</div>
         </section>
         <section class="brief">
           <div class="fact">
            <div class="heroBadge">${portrait(focus)}<div><small>${hero.role}</small><h2>${hero.name}</h2></div>
            <div class="nums">${stat(hero.hp,'HP')+stat(hero.move,'Move')+stat(hero.dash,'Dash')}</div></div>
            <p><strong>${hero.primary.name} · ${hero.primary.damage} dmg · ${hero.primary.range} tiles</strong> ${intel[focus]}</p>
           </div>
           ${story?`<div class="mapline">Campaign <span>${stars.reduce((a,b)=>a+b,0)} / 9 ★</span></div>
           <div class="chips">${missionList}</div><div class="order"><b>${match.name}</b> · ${A.maps[match.map]}<p>${match.goal}</p>
           <div class="opposition">${match.foes.map(k=>'<span>'+portrait(k)+A.CLASSES[k].name+'</span>').join('')}</div>
           <small>★ Win &nbsp; ★ All 3 survive &nbsp; ★ Finish in ${match.par} rounds</small></div>`:
           `<div class="mapline">Arena <span>21 × 13</span></div>
            <div class="terrain"><button id="prevMap" aria-label="Previous arena">‹</button>${miniature(map)}<div><b>${A.maps[map]}</b><small>${['Jungle inlets','Sandstone passes','Glacial ravine','Twin gates & falls'][map]}</small></div><button id="nextMap" aria-label="Next arena">›</button></div>
            <div class="chips">${tabs('rule',[['elimination','Elimination'],['relay','Relay'],['blitz','Blitz']],rule)}</div>
            <p class="ruleHint">${ruleHint}</p>
            ${kind==='ai'?'<div class="chips diff">'+tabs('level',challenges.map((v,k)=>[k,v]),level)+'</div>':'<div class="chips">'+tabs('draft',[['free','Free pick'],['alternate','Alternate picks']],draft)+'</div>'}`}
           ${duel?'<div class="pickControls"><button id="undoPick" '+(order.length?'':'disabled')+'>Undo</button><button id="fillPicks">'+(ready?'Redraft':'Auto-pick')+'</button></div>':''}
           <div class="deploy">${side&&!duel?'<button id="goBack">Back</button>':''}<button id="deployBtn" ${duel?ready?'':'disabled':team.length===3&&!swap?'':'disabled'}>${deploy}</button></div>
         </section>
        </div>
      </div>
    </section>`;
    const refresh=()=>{sound('select');drawLobby()};
    if(canReturn)$('backIn').onclick=closeModal;
    for(const b of $('modal').querySelectorAll('[data-pick]'))b.onclick=()=>{
      const k=+b.dataset.pick,v=team.indexOf(k);
      if(duel){if(!ready&&!order.includes(k)){plan.focus=k;order.push(k);refresh()}return}
      if(swap&&v>=0)team[v]=focus;
      else if(swap&&k===focus)plan.focus=team[0];
      else{plan.focus=k;if(v>=0)team.splice(v,1);else if(team.length<3)team.push(k)}
      refresh()
    };
    for(const b of $('modal').querySelectorAll('[data-choice]'))b.onclick=()=>{
      const {choice:k,value:v}=b.dataset;plan[k]=['level','stage'].includes(k)?+v:v;
      if(k==='kind'||k==='draft'){plan.side=0;plan.focus=plan.kind==='local'&&plan.draft==='alternate'?order.at(-1)??0:plan.squads[0][0]??0}
      refresh()
    };
    if(!story){
      $('prevMap').onclick=()=>{plan.map=(map+3)%4;refresh()};
      $('nextMap').onclick=()=>{plan.map=(map+1)%4;refresh()}
    }
    if(duel){
      $('undoPick').onclick=()=>{order.pop();plan.focus=order.at(-1)??0;refresh()};
      $('fillPicks').onclick=()=>{plan.order=ready?[]:A.autoDraft(order);plan.focus=plan.order.at(-1)??0;refresh()};
    }
    if(side&&!duel)$('goBack').onclick=()=>{plan.side=0;plan.focus=squads[0][0];refresh()};
    $('deployBtn').onclick=()=>{
      if(kind==='local'&&blue&&!duel){plan.side=1;plan.focus=squads[1][0]??0;refresh();return}
      const enemy=story?match.foes:kind==='local'?squads[1]:[[0,4,3],[1,3,2],[5,2,4]][level];
      const picks=[squads[0].slice(),enemy.slice()];
      epoch++;state=A.create(kind==='local'?'local':'ai',Date.now(),story?match.map:map,story?match.rule:rule,picks,story?match.style:level,story?stage:-1);
      state.draft=duel;showRisk=false;selected=0;mode='move';slot='primary';techIndex=0;busy=false;started=true;tracking=true;hasMatch=true;
      if(scene){scene.action=null;scene.effects=[];scene.camera.reset();scene.hover=null;scene.tremors.clear();for(let item of scene.texts)item.el.remove();scene.texts=[]}
      $('journal').hidden=true;$('keyboardGrid').classList.toggle('open',!scene);$('gridToggle').setAttribute('aria-expanded',!scene);
      closeModal();render();track(me());intro();sound('turn')
    };
  }
  function say(t,error=false){
    $('status').textContent=t;$('status').classList.toggle('error',error);
  }
  function statuses(u){
    return [u.shield?'◈ SHIELD 50%':null,u.charges?'⬡ AEGIS '+u.charges:null,u.watch?'⌖ SIGHT':null,u.cloak?'◇ CLOAK':null,u.honeyActive||u.honeyPending?'HONEY':null,u.burn?'FIRE':null].filter(Boolean);
  }
  function render(){
    let u=me()||state.units[0],c=A.CLASSES[u.c],active=A.alive(state).filter(t=>t.team===state.team);$('activeLabel').textContent=teamName(state.team).toUpperCase()+' SQUAD';$('teamDot').style.background=state.team?'var(--coral)':'var(--cyan)';$('turnLabel').textContent='TURN '+String(state.turn).padStart(2,'0')+' · '+(busy?(state.team===1&&state.mode==='ai'?'AI IN ACTION':'ACTION IN PROGRESS'):!state.tickets?'END YOUR TURN':'YOUR MOVE');$('ticketCount').textContent=state.tickets+' / 3 remaining';if(!$('ticketPips').children.length){
      $('ticketPips').innerHTML=Array.from({
        length:3
      }
      ,()=>'<button class="ticket">↗</button>').join('');for(let b of $('ticketPips').children)b.onclick=()=>say('Each medallion is one shared ticket. Move, attack, or use a technique for 1 ticket.');
    }
    Array.from($('ticketPips').children).forEach((b,i)=>{
      b.classList.toggle('used',i>=state.tickets);b.setAttribute('aria-label',(i<state.tickets?'Available':'Spent')+' action ticket');
    }
    );$('modeLabel').innerHTML=(state.mode==='ai'?'SOLO vs AI':'LOCAL 2 PLAYER')+' <i></i>';$('rosterTitle').innerHTML=teamName(state.team)+' squad <span>'+String(active.length).padStart(2,'0')+'</span>';
    $('roster').innerHTML=state.units.filter(t=>t.team===state.team).map(t=>{
      let q=A.CLASSES[t.c];return '<button class="hero-card '+(t.id===selected?'selected ':'')+(t.team?'coral ':'')+(t.hp<=0?'dead':'')+'" data-hero="'+t.id+'" aria-pressed="'+(t.id===selected)+'" '+(t.hp<=0||busy?'disabled':'')+'><div class="hero-top"><div class="portrait">'+portrait(t.c,t.team)+'</div><div class="hero-title"><strong>'+q.name.toUpperCase()+'</strong><small>'+q.role+'</small></div><span class="hero-status">'+(t.hp<=0?'KIA':t.id===selected?'↗':'')+'</span></div><div class="hp-row"><div class="hp-track"><span style="width:'+t.hp/t.max*100+'%"></span></div><span>'+t.hp+' / '+t.max+'</span></div><div class="hero-stats"><span>MOVE <b>'+A.moveRange(t)+'</b> · DASH <b>'+q.dash+'</b></span><div class="action-locks"><i class="'+(t.hasMoved?'spent':'')+'" title="Movement">M</i><i class="'+(t.hasAttacked?'spent':'')+'" title="Attack">A</i><i class="'+(t.hasUsedTech?'spent':'')+'" title="Technique">T</i></div></div>'+(statuses(t).length?'<div class="status-chips">'+statuses(t).map(v=>'<span>'+v+'</span>').join('')+'</div>':'')+'</button>';
    }
    ).join('');$('enemyCount').textContent=A.alive(state).filter(t=>t.team!==state.team).length+' ACTIVE';$('enemies').innerHTML=state.units.filter(t=>t.team!==state.team).map(t=>'<div class="enemy-chip '+(t.team?'coral ':'')+(t.hp<=0?'dead':'')+'"><strong>'+A.CLASSES[t.c].name+'</strong><small>'+(t.hp<=0?'KIA':t.hp+' HP')+'</small><div class="hp-track"><span style="width:'+t.hp/t.max*100+'%"></span></div></div>').join('');$('feed').innerHTML=state.log.slice(0,9).map(t=>'<li>'+t+'</li>').join('');$('selectedName').innerHTML=c.name.toUpperCase()+' <span>/ '+c.role.toUpperCase()+'</span>';$('lockLabel').textContent=(u.hasMoved?'MOVE USED':'MOVE READY')+' · '+(u.hasAttacked?'ATTACK USED':'ATTACK READY')+' · '+(u.hasUsedTech?'TECH USED':'TECH READY');let unavailable=busy||!started||state.winner!==null||!state.tickets||u.hp<=0||u.team!==state.team;
    $('moveBtn').disabled=unavailable||u.hasMoved||u.honeyActive;$('moveBadge').textContent=u.honeyActive?'HONEY · NO MOVE':u.hasMoved?'USED THIS TURN':'1 TICKET · [1]';for(let [s,key] of [['primary','2'],['secondary','3']]){
      let w=c[s],b=$(s+'Btn');b.style.display=w?'':'none';if(!w)continue;$(s+'Name').textContent=w.name;let cooldown=u.cooldowns[s],rifle=s==='primary'&&u.c===2&&u.hasMoved;b.disabled=unavailable||u.hasAttacked||cooldown>0||rifle;$(s+'Badge').textContent=cooldown?'READY IN '+cooldown+' OWN TURNS':u.hasAttacked?'ATTACK USED':rifle?'LOCKED AFTER MOVE':'1 TICKET'+(w.cooldown?' · CD '+w.cooldown:'')+' · ['+key+']';b.classList.toggle('active',mode===s);
    }
    for(let index=0;index<2;index++){
      let t=c.techs[index],b=$('tech'+index+'Btn');b.style.display=t?'':'none';if(!t)continue;let cooldown=u.cooldowns['tech'+index];$('tech'+index+'Name').textContent=t.name;b.disabled=unavailable||u.hasUsedTech||cooldown>0;$('tech'+index+'Badge').textContent=cooldown?'READY IN '+cooldown+' OWN TURNS':u.hasUsedTech?'TECH USED':'1 TICKET · CD '+t.cooldown+' · ['+(4+index)+']';b.classList.toggle('active',mode==='tech'&&techIndex===index);
    }
    $('actionBar').classList.toggle('has-extra',c.techs.length>1);$('moveBtn').classList.toggle('active',mode==='move');$('endBtn').disabled=busy||!started||state.winner!==null;for(let b of $('keyboardGrid').children){
      let x=Number(b.dataset.x),y=Number(b.dataset.y),t=A.at(state,x,y),hp=state.coverHP[y][x];b.textContent=String.fromCharCode(65+x)+(y+1);b.setAttribute('aria-label',b.textContent+', '+state.tiles[y][x]+(state.rule==='relay'&&state.nodes.some(n=>n.x===x&&n.y===y)?', beacon':'')+(state.caches.some(n=>!n.used&&n.x===x&&n.y===y)?', shield cache':'')+(state.pipes.some(n=>n.x===x&&n.y===y)?', warp pipe':'')+(hp?', '+hp+' cover HP':'')+(t?', '+teamName(t.team)+' '+A.CLASSES[t.c].name+', '+t.hp+' HP':''));
    }

    document.body.dataset.map=state.map;
    const held=state.nodes.filter(n=>A.scoring(state,n,state.team)).length;
    $('endBtn').innerHTML='End turn <span>'+(held&&state.rule==='relay'?'+'+held:'➜')+'</span>';
    $('newBtn').disabled=busy;$('inspect').disabled=busy;
    $('mapName').textContent=state.mission>=0?A.missions[state.mission].name:A.maps[state.map]+' · '+(state.mode==='ai'?challenges[state.style]:'Local');
    const round=Math.ceil(state.turn/2);
    $('mission').textContent=state.rule==='blitz'?'Round '+round+'/6 · Blue '+A.vitality(state,0)+'% · Coral '+A.vitality(state,1)+'%':state.rule==='relay'?'Blue '+state.score[0]+'  •  Coral '+state.score[1]+'  /  12 pts':state.rule==='reach'?'Reach flag · Round '+Math.ceil(state.turn/2)+' / 6':state.rule==='boss'?'Defeat the king · '+state.units[3].hp+' HP':'Eliminate the opposing squad';
    if(state.rule==='blitz')$('mapName').textContent='Blitz · '+A.maps[state.map];
    if(state.mission>=0)$('mapName').textContent='0'+(state.mission+1)+' · '+A.missions[state.mission].name;
    $('endBtn').style.filter=state.tickets?'':'brightness(1.18)';
    for(let b of $('roster').children){
      let hero=state.units[+b.dataset.hero];
      b.title=A.CLASSES[hero.c].role+' · '+[hero.hasMoved?'':'Move',hero.hasAttacked?'':'Attack',hero.hasUsedTech?'':'Technique'].filter(Boolean).join(' · ');
      b.querySelector('.hp-row>span').textContent=hero.hp+' HP';
    }
    $('enemies').innerHTML=state.units.filter(t=>t.team!==state.team).map(t=>'<div title="'+A.CLASSES[t.c].name+' · '+t.hp+' HP" class="enemy-chip '+(t.team?'coral ':'')+(t.hp?'':'dead')+'"><span class="portrait">'+portrait(t.c,t.team)+'</span><div class="hp-track"><span style="width:'+t.hp/t.max*100+'%"></span></div></div>').join('');
    for(let b of $('actionBar').querySelectorAll('[data-mode]')){
      let key=b.dataset.mode,w=key==='move'?null:c[key],tech=c.techs[+key.at(-1)],cd=u.cooldowns[key];
      let icon=key==='move'?0:w?({direct:1,cone:7,melee:2,arc:3,sentry:4,mine:6}[w.type]):tech?({watch:5,heal:8,barrier:9,magnet:10,cloak:11,bloom:8,rush:0}[tech.kind]):1;
      b.querySelector('.icon').innerHTML=picture(icon);
      b.title=w?w.damage+' damage · Range '+w.range:tech?tech.description:'Move up to '+u.moveRange+' tiles';
      $(key+'Badge').textContent=cd?'CD '+cd:b.disabled&&state.tickets&&!busy?(key==='primary'&&u.c===2&&u.hasMoved?'MOVED':'USED'):w?w.damage+' DMG · '+w.range+' RNG':tech?'CD '+tech.cooldown+' · 1 TKT':u.moveRange+' TILES';
    }
    scene?.update(state,selected,mode,slot,techIndex);
    const reach=scene?.range||A.moves(state,u);
    const riskVisible=showRisk&&!busy&&state.winner===null&&!scene?.threat;
    $('risk').disabled=busy||state.winner!==null;
    $('risk').setAttribute('aria-pressed',String(riskVisible));
    $('riskKey').hidden=!riskVisible;
    const threats=[];
    if(scene)scene.risks=threats;
    for(let b of $('keyboardGrid').children){
      const x=+b.dataset.x,y=+b.dataset.y,v=A.at(state,x,y),k=A.key(x,y),tile=state.tiles[y][x];
      const on=points=>points.some(p=>p.x===x&&p.y===y&&!p.used);
      const goal=state.rule==='reach'&&on([state.goal])||state.rule==='relay'&&on(state.nodes);
      b.className=[tile,v?v.team?'coral-unit':'blue-unit':mode==='move'&&reach.has(k)?'reachable':'',v?.id===selected?'chosen':'',goal?'point':''].join(' ');
      if(riskVisible&&(!v||v.team===state.team)){
        const hits=A.exposure(state,{x,y});
        if(hits.length){
          const level=hits.every(h=>h.cover)?'cover':hits.length>1?'multi':'single';
          b.classList.add('risk-'+level);
          b.setAttribute('aria-label',b.getAttribute('aria-label')+', '+describeRisk(hits));
          threats.push({x,y,level});
        }
      }
      const feature=goal?'★':on(state.pipes)?'⇄':on(state.caches)?'⬡':on(state.mines)?'✹':({full:'██',half:'▃',water:'≈',ramp:'↗',high:'▲'})[tile];
      if(v)b.textContent=A.CLASSES[v.c].name.slice(0,2)+' '+v.hp;
      else if(feature)b.textContent=feature;
      if(goal&&state.rule==='reach')b.setAttribute('aria-label',b.getAttribute('aria-label')+', goal flag');
    }
    if(hasMatch&&!busy&&started&&(state.winner!==null||!(state.team===1&&state.mode==='ai'))){
      try{if(state.winner===null)localStorage.setItem('bb-scout-1',JSON.stringify({state,selected}));else localStorage.removeItem('bb-scout-1')}catch{}
    }

  }
  function select(id){
    cancelPlan();
    if(busy||state.winner!==null)return;let u=state.units[id];if(!u||u.hp<=0||u.team!==state.team)return;selected=id;mode=u.hasMoved&&!u.hasAttacked&&u.c!==2?'primary':'move';slot='primary';if(tracking)track(u);sound('select');if(scene)scene.hover=null;render();say(A.CLASSES[u.c].techs.map(t=>t.name+': '+t.description).join(' '));
  }
  async function execute(fn){
    if(busy||!started)return;let token=epoch,before=snapshot(),result=fn();if(!result.ok){
      say(result.reason,true);return;
    }
    busy=true;render();sound(result.trajectory||result.tech||'move');say(state.log[0]);if(scene)await scene.play(result,before);if(token!==epoch)return;busy=false;if(result.kind==='move'&&!me().hasAttacked&&me().c!==2){mode='primary';slot='primary'}else if(result.kind!=='move'){mode='move';slot='primary'}if(me()?.hp<=0)selected=A.alive(state).find(u=>u.team===state.team)?.id??0;if(tracking)track(me());render();if(state.winner!==null){
      victory();return;
    }
    if(scene)scene.hover=null;techIndex=0;if(!state.tickets)say('All three tickets spent. End turn to pass control.');else say(state.log[0]);
  }
  function choose(action){
    cancelPlan();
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
        mode='move';slot='secondary';planShot(u,u,'secondary');return;
      }
      say(w.name+': '+w.damage+' damage · range '+w.range+(w.type==='mine'?' · choose an empty tile.':['arc','cone','melee'].includes(w.type)?' · area damage includes allies.':' · target an enemy'+(u.c===2?' or cover.':'.')));
    }
    else{
      techIndex=Number(action.slice(-1));let reason=A.TurnManager.guard(state,u,'tech'),t=A.CLASSES[u.c].techs[techIndex];if(reason||!t||u.cooldowns['tech'+techIndex]){
        say(reason||'Technique is recharging.',true);return;
      }
      mode='tech';if(t.kind==='heal'){
        say('Choose a wounded self or ally within 3 tiles to restore 50 HP.');
      }
      else{
        render();planTechnique(u,techIndex,u);return;
      }
    }
    render();
  }

  let armed=null;
  const cell=p=>String.fromCharCode(65+p.x)+(p.y+1);
  function cancelPlan(){
    armed=null;$('plan').hidden=true;
    if(scene){scene.pinned=false;scene.hover=null}
  }
  function commit(){
    if(!armed||busy||$('modal').children.length)return;
    const f=armed.fn;cancelPlan();f()
  }
  function arm(key,label,detail,fn,p){
    if(armed?.key===key){commit();return}
    armed={key,fn};
    if(scene){scene.pinned=true;scene.hover=p||null}
    $('intent').textContent=label+'  ·  1 ticket';
    $('outcome').textContent=detail;
    $('plan').hidden=false;
  }
  function abandon(){
    cancelPlan();
    mode=me().hasMoved&&!me().hasAttacked&&me().c!==2?'primary':'move';
    slot='primary';techIndex=0;render();intro()
  }
  $('cancelPlan').onclick=abandon;
  $('commitPlan').onclick=commit;
  function describeRisk(hits){
    if(!hits.length)return 'Outside primary aim';
    return 'In range of '+hits.map(h=>h.name+(h.cover?' (half)':'')).join(', ')
  }
  function planMove(u,p){
    const d=A.moves(state,u).get(A.key(p.x,p.y));
    if(!d){cancelPlan();say('Choose a reachable tile inside the boundary.',true);return}
    let sim=JSON.parse(JSON.stringify(state)),r=A.move(sim,u.id,p.x,p.y);
    if(!r.ok){cancelPlan();say(r.reason,true);return}
    const notes=[d.cost+(d.cost===1?' step':' steps')];
    if(r.jump)notes.push('team jump');
    for(const e of r.events){
      if(e.type==='dash')notes.push('dash −'+e.n);
      if(e.type==='warp')notes.push('gate → '+cell(e.end));
      if(e.type==='reaction')notes.push('reaction risk');
      if(e.type==='mine')notes.push('mine');
      if(e.type==='shield')notes.push('shield')
    }
    if(A.height(sim,r.end)>=1)notes.push('high ground +20%');
    if(state.rule==='relay'&&sim.nodes.some(n=>!A.man(n,r.end)))notes.push('beacon');
    const moved=sim.units[u.id];
    if(moved.hp<u.hp)notes.push('−'+(u.hp-moved.hp)+' HP en route');
    if(!moved.hp)notes.push('Knockout');
    else if(sim.winner===null)notes.push(describeRisk(A.exposure(sim,r.end)));
    if(moved.hp&&state.rule==='reach'&&A.man(r.end,state.goal)===0)notes.push('Mission goal');
    arm('m'+cell(p),'Move to '+cell(p),notes.join(' · '),()=>execute(()=>A.move(state,u.id,p.x,p.y)),p)
  }
  function planShot(u,t,s){
    const info=A.aim(state,u,t,s),guard=A.TurnManager.guard(state,u,'attack');
    if(guard||!info.valid||u.cooldowns[s]){cancelPlan();say(guard||info.reason||'On cooldown',true);return}
    if(mode==='move'&&s==='primary'){mode=slot='primary';render()}
    const w=info.w,f=forecast(u,t,s),details=[];
    if(f?.friends.length)details.push('Ally at risk!');
    if(w.type==='mine')details.push('Proximity trap');
    else if(w.type==='sentry')details.push('Auto pursuit · area damage');
    else{
      details.push(info.cover?'Half damage':info.flanked?'Flanked':info.elevated?'High ground':'Clear');
      details.push(f?.detail||info.damage+' base damage');
      if(info.critChance)details.push(Math.round(info.critChance*100)+'% crit')
    }
    arm(s+cell(t),w.name+' · '+cell(t),details.join(' · '),()=>fire(u,t,s),t)
  }
  function planTechnique(u,index,t){
    const tech=A.CLASSES[u.c].techs[index],copy=JSON.parse(JSON.stringify(state));
    const r=A.technique(copy,u.id,t.id,index);
    if(!r.ok){if(tech.kind==='heal')cancelPlan();else abandon();say(r.reason,true);return}
    const recovery=r.events.filter(e=>e.type==='heal').map(e=>A.CLASSES[state.units[e.id].c].name+' +'+e.n);
    arm('tech'+index+'-'+t.id,tech.name,recovery.length?recovery.join(' · '):tech.description,()=>execute(()=>A.technique(state,u.id,t.id,index)),t)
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
    dialog('<span class="eyebrow">FRIENDLY FIRE</span><h2>Allies in range</h2><p>Expected damage before critical hits</p><strong>'+f.friends.map(({hero,n})=>A.CLASSES[hero.c].name+' −'+n+' HP').join(' · ')+'</strong><button id="reAim">Choose another target</button><button class="primary" id="fireNow">Fire anyway</button>');
    $('reAim').onclick=closeModal;$('fireNow').onclick=()=>{closeModal();shoot()};
  }
  function click(x,y){
    if(!started||busy||state.winner!==null||$('modal').children.length)return;
    if(clearThreat())return;
    let t=A.at(state,x,y),u=me();
    if(mode==='tech'&&A.CLASSES[u.c].techs[techIndex]?.kind==='heal'&&t){planTechnique(u,techIndex,t);return}
    if(t&&t.team===state.team){select(t.id);return}
    if(mode==='move'&&t){planShot(u,t,'primary');return}
    if(mode==='move')planMove(u,{x,y});
    else if(mode==='primary'||mode==='secondary')planShot(u,t||{x,y},slot);
  }
  function hover(x,y){
    if(armed||scene?.threat)return;
    if(busy||!started||$('modal').children.length||state.winner!==null||!state.tickets)return;let u=me(),p={
      x,y
    }
    ,t=A.at(state,x,y);if(t&&t.team!==u.team&&mode==='move'){
      let info=A.aim(state,u,t);say(A.CLASSES[t.c].name+' · '+t.hp+' HP · '+(info.valid&&!u.hasAttacked?'Tap to attack · '+info.damage+' base damage':info.reason||'Attack used'));return;
    }
    if(mode==='move'){
      let d=(scene?.range||A.moves(state,u)).get(A.key(x,y));
      if(!d&&state.coverHP[y][x])say((state.tiles[y][x]==='half'?'Half cover':'Full cover')+' · '+state.coverHP[y][x]+' HP · Use a heavy attack or Echo’s rifle to break it.');
      if(!d&&state.tiles[y][x]==='water')say('Channel · Cross by bridge or jump from an ally.');
      if(d){
        let dash=d.path.some(p=>A.alive(state).some(e=>e.team!==u.team&&A.man(e,p)<=1)),pipe=state.pipes.find(v=>v.x===x&&v.y===y);say(String.fromCharCode(65+x)+(y+1)+' · '+d.cost+(d.cost===1?' tile':' tiles')+(d.jump?' · TEAM JUMP (+3)':'')+(dash?' · DASH '+A.CLASSES[u.c].dash:'')+(pipe?' · warp to the opposite pipe':'')+(A.height(state,d)>=1?' · High ground +20%':'')+(state.caches.some(v=>v.x===x&&v.y===y&&!v.used)?' · Aegis +2':'')+(state.rule==='relay'&&state.nodes.some(v=>v.x===x&&v.y===y)?' · Relay beacon':'')+' · 1 ticket');
      }
    }
    else if(mode==='primary'||mode==='secondary'){
      let info=A.aim(state,u,t||p,slot);
      if(info.valid&&['arc','cone','melee'].includes(info.w.type)){
        const f=forecast(u,t||p,slot);
        if(f?.detail){say((f.friends.length?'Friendly fire · ':'Base damage · ')+f.detail,!!f.friends.length);return}
      }
      say(info.valid?(t?A.CLASSES[t.c].name:String.fromCharCode(65+x)+(y+1))+' · '+info.hit+'%'+(info.cover?' damage (half cover)':' hit')+' · '+info.damage+' damage'+(info.flanked?' · FLANKED (+25% crit chance)':'')+(info.elevated?' · HIGH GROUND':'')+(t?.charges?' · Aegis blocks next hit':t?.shield?' · shield halves damage':''):info.reason,!info.valid);
    }
  }
  async function endTurn(){
    cancelPlan();
    if(busy||!started||state.winner!==null)return;showRisk=false;sound('turn');let before=snapshot(),result=A.end(state);selected=A.alive(state).find(u=>u.team===state.team)?.id??0;mode='move';slot='primary';if(scene)scene.hover=null;if(result.events.length){
      busy=true;render();if(scene)await scene.play(result,before);busy=false;
    }
    if(tracking)track(me());render();if(state.winner!==null){
      victory();return;
    }
    if(state.mode==='ai'&&state.team===1){
      aiTurn(epoch);return;
    }
    if(state.mode==='local'){
      intro();dialog('<span class="eyebrow">PASS & PLAY · TURN '+state.turn+'</span><h2>Pass to<br><em style="color:'+(state.team?'var(--coral)':'var(--blue)')+'">'+teamName(state.team)+' squad.</em></h2><p>Three shared tickets.<br>Each hero can move, attack, and use a technique once this turn.'+(state.rule==='relay'?'<br>Both teams score after Coral plays. Stand beside a rival to contest their beacon.':'')+'</p><button id="continueBtn" class="primary">Start turn <span>→</span></button>');$('continueBtn').onclick=closeModal;
    }
    else intro();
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
    if(tracking)track(me());render();if(state.winner!==null)victory();else intro();
  }
  function dialog(html,cls=''){
    cancelPlan();
    let modal=$('modal');modal.innerHTML='<section class="dialog '+cls+'" role="dialog" aria-modal="true" aria-label="Blast Brigade">'+html+'</section>';setTimeout(()=>modal.querySelector('button')?.focus(),0);
  }
  function closeModal(){
    document.body.classList.remove('lobby');$('modal').innerHTML='';$('arena').focus();
  }


  function miniature(map){
    let m=A.create('local',1,map);
    let colors=[['#8cd84e','#60a341','#30cdda'],['#ffb146','#ce6236','#8468ae'],['#d1f4fa','#61b3cd','#3172ae'],['#83c931','#2b8b51','#15bada']][map];
    let svg='<svg viewBox="0 0 210 130" style="background:'+colors[2]+';width:100%;margin-bottom:8px">';
    m.tiles.forEach((row,y)=>row.forEach((c,x)=>{
      if(c==='water')return;
      let fill=c==='full'?'#184642':c==='half'?'#9f633b':c==='ramp'?'#ffe59f':colors[+(c==='high')];
      svg+='<rect x="'+(x*10)+'" y="'+(y*10)+'" width="10" height="10" fill="'+fill+'"/>'
    }));
    for(let p of m.nodes)svg+='<circle cx="105" cy="'+(p.y*10+5)+'" r="6" fill="gold" stroke="#422819"/>';
    return svg+'</svg>'
  }
  function manual(back=false){
    dialog('<span class="eyebrow">BLAST BRIGADE · FIELD MANUAL</span><h2>Control the chaos.</h2><p>Each island spans a 21 × 13 grid. Tap a tile or target for a preview, then confirm or tap the same spot again. In Relay, both squads score 1 point per gold beacon held at the end of each round, after Coral plays. An adjacent enemy contests the beacon and stops scoring. Lead with 12+ at the end of a full round, or wipe out the other squad. Elimination ends only on a wipeout. Blitz ends after six full rounds or a wipeout. The squad with the highest percentage of starting HP wins. Matching scores to one decimal place give a draw. Water blocks walking. Use a bridge, warp pipe or team jump. Click a friendly portrait to select, then Hero info for a close look.</p><div class="rule-grid"><div><h3>01 / Three tickets. One of each.</h3><p>Each turn has 3 shared tickets. Each hero may move once, attack once (primary OR secondary), and use one technique. All actions cost 1 ticket. M / A / T markers dim as actions are used. A + on End turn shows uncontested beacons held now. Threats (X) marks primary aim from current enemy positions. Amber means all shots cross half cover, pink means multiple rivals and red means one. Rivals may move, use splash attacks or trigger reactions outside these tiles. End Turn passes control. Cooldowns tick down at the owner’s turn start.</p></div><div><h3>02 / Angles, arcs & cover</h3><p>Direct rays are blocked by full cover. Half cover adjacent to the target halves damage. A flank ignores the protected face and adds 25% critical chance. High ground adds 20% damage and ignores lower half cover. Grenades arc over all cover. Explosives and cones can hit allies. Target badges show 0 / 50 / 100% (50% uses deterministic damage reduction).</p></div><div><h3>03 / Kinetic movement</h3><p>Move through or next to an enemy for one dash hit. Routes through an ally gain 3 tiles, vault crates, and reach elevated tiles. Teal tiles require a team jump. Dashed arcs show the route. Zip’s Slipstream lets him dash into two different enemies. Ramps also reach high ground. Landing on a warp pipe transfers you to the other pipe when its exit is clear.</p></div><div><h3>04 / Cover & shields</h3><p>Crates have 40 HP. Full cover has 80. Heavy weapons and Echo’s rifle damage cover. Atlas’s hammer instantly breaks all cover in its 3×3 impact zone. Bastion’s barrier halves incoming damage through the enemy turn, but allows displacement. Collect a floating Aegis capsule to absorb the next 2 hits. Dash damage consumes a charge.</p></div><div><h3>05 / Super effects</h3><p>Critical chance is 20%, or 45% when flanking, with +25% damage. Blaster criticals cause Burn: 15 immediate fire damage and a forced 2-step run. Rifle criticals and mines apply Honey: no movement or jumps next turn. Grenades push 2 tiles; blocked pushes deal 15 collision damage. Hammer hits and Bastion dashes Bounce 2 tiles, triggering available mid-air Hero Sight.</p></div><div><h3>06 / Deployables & cloak</h3><p>Sentry bombs travel up to 8 tiles toward the nearest reachable enemy, detonate for 50 in a 3×3 area, and continue at their owner’s next turn if still active. Mines trigger when an enemy enters their tile or a cardinal adjacent tile: 45 splash damage + Honey. Cloak blocks direct targeting and overwatch until Echo’s next turn, and breaks on any weapon use.</p></div></div><div class="rules-roster"><b>ATLAS / VANGUARD</b> · 220 HP · Move 6 · Dash 30 · Blaster 35 / Range 7 · Hammer 55 / CD 2 · Hero Sight CD 3<br><b>FUSE / DEMOLITIONIST</b> · 200 HP · Move 5 · Dash 25 · Grenade 30 / Range 6 · Sentry 50 / CD 2 · Magnet (radius 5) CD 2<br><b>ECHO / SHARPSHOOTER</b> · 160 HP · Move 5 · Dash 20 · Rifle 55 / Range 12 (locked after moving) · Mine 45 / Range 4 / CD 2 · Cloak CD 3<br><b>BASTION / PALADIN</b> · 260 HP · Move 5 · Dash 25 · Boomshot 40 / Range 4 / 90° cone · Barrier 50% / CD 3 · Medic 50 HP / Range 3 / CD 2<br><b>MINT / MEDIC</b> · 175 HP · Move 6 · Dash 20 · Seed pop 32 / Range 6 · Spore pod 45 · Bloom heals 45 and clears Honey within 3 tiles.<br><b>ZIP / SCOUT</b> · 165 HP · Move 7 · Dash 24 · Spark 33 / Range 5 · Flash lob 26 · Slipstream adds 2 tiles, a second dash and a one-hit shield.</div><div class="key-hint">CAMERA: drag orbit · Shift / right-drag pan · wheel / pinch zoom · R reset · Cinematic Camera toggle disables action cuts.<br>KEYS: 1 Move · 2 Primary · 3 Secondary · 4 Technique · 5 Medic · E End Turn. Tab to the accessible battlefield grid; arrows navigate and Enter previews. Confirm with the yellow button.</div><button class="primary" id="closeManual">'+(back?'Back to deployment':'Return to arena')+' <span>→</span></button>','rules-dialog');$('closeManual').onclick=back?setup:closeModal;
  }
  function victory(){
    busy=false;render();sound('win');
    const won=state.winner===0&&state.mission>=0,stage=state.mission;
    let award=0;
    if(won){
      award=1+Number(A.alive(state).filter(v=>v.team===0).length===3)+Number(Math.ceil(state.turn/2)<=A.missions[stage].par);
      stars[stage]=Math.max(stars[stage],award);
      try{localStorage.setItem('scout-stars',JSON.stringify(stars))}catch{}
    }
    const draw=state.winner===-1;
    const result=draw?'Both squads finished level.':teamName(state.winner)+' squad wins on '+A.maps[state.map]+'.';
    const left=A.alive(state).filter(u=>u.team===state.winner).length;
    const summary=state.rule==='blitz'?'Blue '+A.vitality(state,0)+'% · Coral '+A.vitality(state,1)+'% of starting HP':left+(left===1?' hero':' heroes')+' still standing.';
    let title=draw?'Draw.':state.mode==='ai'?(state.winner===0?'Victory.':'Defeat.'):(teamName(state.winner)+' prevails.');dialog('<span class="eyebrow">MATCH COMPLETE / TURN '+state.turn+'</span><h2>'+title+'</h2>'+(won?'<h3>'+('★'.repeat(award))+' · '+A.missions[stage].name+'</h3><p>Victory ★ &nbsp; All three standing '+(A.alive(state).filter(v=>v.team===0).length===3?'★':'☆')+' &nbsp; Within '+A.missions[stage].par+' rounds '+(Math.ceil(state.turn/2)<=A.missions[stage].par?'★':'☆')+'</p>':'')+'<p>'+result+'<br>'+summary+'</p><div class="dialog-art">'+A.alive(state).filter(u=>u.team===state.winner).map(u=>'<div><span class="portrait">'+portrait(u.c,u.team)+'</span><small>'+A.CLASSES[u.c].name.toUpperCase()+'</small></div>').join('')+'</div><button id="againBtn" class="primary">Play again <span>→</span></button><button id="reviewBtn" class="secondary">Review battlefield</button>');if(won&&stage<2)$('againBtn').textContent='Next mission →';$('againBtn').onclick=()=>setup(won&&stage<2?stage+1:null);$('reviewBtn').onclick=closeModal;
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
  ;$('endBtn').onclick=endTurn;$('newBtn').onclick=setup;$('manualBtn').onclick=()=>manual(false);$('cinematic').onchange=e=>{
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
    e.preventDefault();setup();
  }
  ;document.addEventListener('keydown',e=>{
    if($('modal').children.length){
      if(e.key==='Escape'&&started&&!$('continueBtn')&&(!document.body.classList.contains('lobby')||$('backIn')))closeModal();if(e.key==='Tab'){
        let buttons=Array.from($('modal').querySelectorAll('button:not(:disabled)')),first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){
          e.preventDefault();last.focus();
        }
        else if(!e.shiftKey&&document.activeElement===last){
          e.preventDefault();first.focus();
        }
      }
      return;
    }
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key.toLowerCase()==='x'&&!e.repeat){$('risk').click();return}
    if(armed&&e.key==='Escape'){abandon();return}
    if(armed&&e.key==='Enter'&&e.target===document.body){commit();return}
    if(showRisk&&e.key==='Escape'){$('risk').click();return}
    if(scene?.threat&&['Escape','1','2','3','4','5','e','E','r','R'].includes(e.key)){clearThreat();return}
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
  $('risk').onclick=()=>{
    if(busy||state.winner!==null)return;
    showRisk=!showRisk;render();
    if(showRisk)say('Primary range only. Rivals can move or hit nearby tiles with splash damage.');
    else intro()
  };
  $('logBtn').onclick=()=>$('journal').hidden=!$('journal').hidden;
  $('closeLog').onclick=()=>$('journal').hidden=true;
  function inspectHero(t){
    if(!t||busy||!t.hp)return;
    const cls=A.CLASSES[t.c],w=cls.primary,enemy=t.team!==state.team;
    const squad=A.alive(state).filter(v=>v.team===t.team);
    const stat=(symbol,label,value)=>'<div class="field"><i>'+symbol+'</i><span>'+label+'<b>'+value+'</b></span></div>';
    const attack=(v,n)=>v?stat(n,v.name,v.damage+' dmg · '+v.range+' tiles'):'';
    const selectSquad=squad.map(v=>'<button class="mini '+(v===t?'active':'')+'" data-unit="'+v.id+'" aria-label="'+A.CLASSES[v.c].name+'">'+portrait(v.c,v.team)+'</button>').join('');
    dialog('<div class="who"><div><span class="eyebrow">'+teamName(t.team)+' squad · '+cls.role+'</span><h2>'+cls.name+'</h2><div class="minis">'+selectSquad+'</div></div><div class="face">'+portrait(t.c,t.team)+'</div></div>'+
      '<div class="fields">'+stat('♥','Health',t.hp+' / '+t.max)+stat('↗','Movement',A.moveRange(t)+' tiles')+stat('↯','Dash',cls.dash+' dmg')+attack(w,'◎')+attack(cls.secondary,'✦')+stat('◆','Elevation',A.height(state,t)>=1?'High · +20%':'Ground')+'</div>'+
      cls.techs.map((z,j)=>'<p class="skill"><b>'+z.name+(t.cooldowns['tech'+j]?' · '+t.cooldowns['tech'+j]+' turns':'')+'</b> '+z.description+'</p>').join('')+
      (statuses(t).length?'<p>'+statuses(t).join(' · ')+'</p>':'')+
      '<div class="choices"><button id="back">Back to battle</button><button id="checkRange" class="primary">'+(enemy?'Show threat':'Follow hero')+' →</button></div>','scout '+(enemy?'rival':''));
    for(let b of $('modal').querySelectorAll('[data-unit]'))b.onclick=()=>inspectHero(state.units[+b.dataset.unit]);
    $('back').onclick=closeModal;
    $('checkRange').onclick=()=>{
      closeModal();
      if(!enemy){tracking=true;select(t.id);return}
      if(!scene)return;
      showRisk=false;render();tracking=false;scene.camera.reset();scene.threat=t;
      const cells=[];
      for(let y=0;y<A.H;y++)for(let x=0;x<A.W;x++){
        if(A.exposure(state,{x,y},state.team,t.id).length)cells.push({x,y})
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
  $('inspect').onclick=()=>inspectHero(me());
  $('rivals').onclick=()=>inspectHero(A.alive(state).find(t=>t.team!==state.team));
  $('enemies').onclick=e=>{
    const chip=e.target.closest('.enemy-chip');
    if(chip)inspectHero(state.units.filter(t=>t.team!==state.team)[[...$('enemies').children].indexOf(chip)])
  };
  function intro(){say(state.mission>=0?A.missions[state.mission].goal:state.rule==='blitz'?'Six rounds. Keep the highest share of starting HP or defeat all rivals.':state.rule==='relay'?'Hold beacons through Coral’s turn. Adjacent rivals contest. Lead with 12+ to win.':'Tap a tile to preview. Threats shows enemy range. Map shows the island.')}
  let resumed=false;
  try{let q=JSON.parse(localStorage.getItem('bb-scout-1'));if(q&&q.state.tiles.length===A.H&&q.state.units[q.selected]?.hp>0){state=q.state;selected=q.selected;resumed=true}}catch{}
  render();track(me());intro();hasMatch=resumed;if(resumed)say('Match resumed. Select a hero to continue.');else setup();
  if(!scene){if(resumed)$('gridToggle').click();say('3D is unavailable. Play using the grid.')}

}
)();
