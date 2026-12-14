/* Browser-native WebGL scene: no network, libraries, or build step required. */
(()=>{
  'use strict';
  const A=window.Arena,CX=(A.W-1)/2,CZ=(A.H-1)/2,PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),lerp3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=v=>{
    let l=Math.hypot(...v)||1;return v.map(x=>x/l);
  }
  ;
  const M={
    identity:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),mul:(a,b)=>{
      let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;
    }
    ,translate:(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]),scale:(x,y,z)=>new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]),rotX:a=>new Float32Array([1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1]),rotY:a=>new Float32Array([Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1]),rotZ:a=>new Float32Array([Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1,0,0,0,0,1]),ortho:(l,r,b,t,n,f)=>new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]),look:(eye,target)=>{
      let z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
    }
    ,point:(m,p)=>{
      let v=[...p,1],o=[0,0,0,0];for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[r]+=m[c*4+r]*v[c];return o.map(x=>x/o[3]);
    }
    ,inverse:m=>{
      let a=Array.from({
        length:4
      }
      ,(_,r)=>Array.from({
        length:8
      }
      ,(_,c)=>c<4?m[c*4+r]:c-4===r?1:0));for(let c=0;c<4;c++){
        let row=c;for(let r=c+1;r<4;r++)if(Math.abs(a[r][c])>Math.abs(a[row][c]))row=r;[a[c],a[row]]=[a[row],a[c]];let d=a[c][c];if(Math.abs(d)<1e-9)return M.identity();for(let j=0;j<8;j++)a[c][j]/=d;for(let r=0;r<4;r++)if(r!==c){
          let f=a[r][c];for(let j=0;j<8;j++)a[r][j]-=a[c][j]*f;
        }
      }
      return new Float32Array(Array.from({
        length:16
      }
      ,(_,i)=>a[i%4][4+Math.floor(i/4)]));
    }
  }
  ;
  function model(position,scale=[1,1,1],rotation=[0,0,0],parent=M.identity()){
    let r=M.mul(M.rotY(rotation[1]),M.mul(M.rotX(rotation[0]),M.rotZ(rotation[2])));return M.mul(parent,M.mul(M.translate(...position),M.mul(r,M.scale(...scale))));
  }
  function rgb(hex){
    return [parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255];
  }
  class MeshGenerator{
    static triangle(v,n,a,b,c){
      let normal=norm(cross(sub(b,a),sub(c,a)));v.push(...a,...b,...c);n.push(...normal,...normal,...normal);
    }
    static cube(){
      let v=[],n=[];for(let face of [[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]){
        let q=face.map(p=>p.map(x=>x-.5));this.triangle(v,n,q[0],q[1],q[2]);this.triangle(v,n,q[0],q[2],q[3]);
      }
      return {
        v,n
      }
      ;
    }
    static cylinder(cone=false){
      let v=[],n=[],count=24;for(let i=0;i<count;i++){
        let a=i/count*2*PI,b=(i+1)/count*2*PI,p=[Math.cos(a)*.5,-.5,Math.sin(a)*.5],q=[Math.cos(b)*.5,-.5,Math.sin(b)*.5],r=[Math.cos(b)*(cone?0:.5),.5,Math.sin(b)*(cone?0:.5)],t=[Math.cos(a)*(cone?0:.5),.5,Math.sin(a)*(cone?0:.5)];this.triangle(v,n,p,q,r);if(!cone)this.triangle(v,n,p,r,t);this.triangle(v,n,[0,-.5,0],q,p);if(!cone)this.triangle(v,n,[0,.5,0],t,r);
      }
      return {
        v,n
      }
      ;
    }
    static sphere(half=false){
      let v=[],n=[],rows=half?6:10,cols=16;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        let point=(r,c)=>{
          let a=(half?PI/2:PI)*r/rows,b=2*PI*c/cols;return [Math.sin(a)*Math.cos(b)*.5,Math.cos(a)*.5,Math.sin(a)*Math.sin(b)*.5];
        }
        ,p=point(j,i),q=point(j+1,i),r=point(j+1,i+1),t=point(j,i+1);v.push(...p,...q,...r,...p,...r,...t);n.push(...norm(p),...norm(q),...norm(r),...norm(p),...norm(r),...norm(t));
      }
      return {
        v,n
      }
      ;
    }
    static torus(){
      let v=[],n=[];for(let i=0;i<24;i++)for(let j=0;j<4;j++){
        let point=(a,b)=>{
          a=a/24*2*PI;b=b/4*2*PI;let r=.5+.035*Math.cos(b);return [r*Math.cos(a),.035*Math.sin(b),r*Math.sin(a)];
        }
        ,p=point(i,j),q=point(i+1,j),r=point(i+1,j+1),t=point(i,j+1);this.triangle(v,n,p,q,r);this.triangle(v,n,p,r,t);
      }
      return {
        v,n
      }
      ;
    }
    static rounded(){
      const v=[],n=[],segments=3,radius=.16;
      for(let axis=0;axis<3;axis++)for(let sign of [-1,1])for(let i=0;i<segments;i++)for(let j=0;j<segments;j++){
        const point=(a,b)=>{const p=[0,0,0];p[axis]=sign*.5;p[(axis+1)%3]=a/segments- .5;p[(axis+2)%3]=b/segments-.5;const c=p.map(x=>clamp(x,-.5+radius,.5-radius)),d=norm(sub(p,c));return {p:add(c,d.map(x=>x*radius)),n:d};};
        const q=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
        for(const k of sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){v.push(...q[k].p);n.push(...q[k].n);}
      }return {v,n};
    }
    static ramp(){
      let v=[],n=[],p=[[-.5,0,-.5],[.5,0,-.5],[.5,1,-.5],[-.5,0,.5],[.5,0,.5],[.5,1,.5]];for(let q of [[0,2,1],[3,4,5],[0,3,5],[0,5,2],[1,2,5],[1,5,4],[0,1,4],[0,4,3]])this.triangle(v,n,...q.map(i=>p[i]));return {
        v,n
      }
      ;
    }
  }
  class CameraController{
    constructor(){
      this.home={
        yaw:.055,pitch:1.015,size:7.4,target:[0,.55,0]
      }
      ;this.want={
        ...this.home,target:[...this.home.target]
      }
      ;this.now={
        ...this.home,target:[...this.home.target]
      }
      ;this.cinematic=true;this.shake=0;this.shakeTime=0;
    }
    reset(){
      this.follow=false;this.want={...this.home,target:[...this.home.target]};
    }
    orbit(dx,dy){
      this.want.yaw-=dx*.008;this.want.pitch=clamp(this.want.pitch+dy*.006,.3,1.4);
    }
    zoom(delta){
      this.want.size=clamp(this.want.size*Math.exp(delta*.001),1.7,18);
    }
    pan(dx,dy){
      let s=this.viewSize*2/Math.max(260,this.screenHeight||500);this.want.target[0]-=dx*s*Math.cos(this.want.yaw)+dy*s*Math.sin(this.want.yaw);this.want.target[2]+=dx*s*Math.sin(this.want.yaw)-dy*s*Math.cos(this.want.yaw);this.want.target[0]=clamp(this.want.target[0],-11,11);this.want.target[2]=clamp(this.want.target[2],-7,7);
    }
    impact(amount){
      this.shake=Math.max(this.shake,amount);this.shakeTime=performance.now();
    }
    update(dt,action,time,aspect){

      const portrait=aspect<.92;
      if(portrait!==this.vertical){
        this.vertical=portrait;
        this.home.yaw=portrait?PI/2:.055;
        this.home.pitch=portrait?1.09:1.015;
        if(!this.follow)this.reset();this.now={...this.want,target:[...this.want.target]};
      }
      let dest=this.want;if(action&&this.cinematic&&action.kind!=='turn'){
        let t=clamp((time-action.start)/action.duration,0,1),f=Math.sin(PI*t),point=action.focus||[0,.5,0];dest={
          yaw:mix(this.want.yaw,action.angle??(action.jump?-.5:this.want.yaw+.3),f*.7),pitch:mix(this.want.pitch,action.jump?.5:action.dash?.3:.55,f),size:mix(this.want.size,action.shotSize??(action.jump?3.7:action.dash?2.55:action.critical?2.1:2.7),f),target:lerp3(this.want.target,point,f*.98)
        }
        ;
      }
      let e=1-Math.exp(-dt*6);for(let k of ['yaw','pitch','size'])this.now[k]=mix(this.now[k],dest[k],e);this.now.target=lerp3(this.now.target,dest.target,e);let shake=this.shake*Math.exp(-(time-this.shakeTime)/150);if(shake<.001)this.shake=0;let target=[this.now.target[0]+Math.sin(time*.12)*shake,this.now.target[1],this.now.target[2]+Math.cos(time*.17)*shake],r=mix(this.now.size*2.62,24,clamp((this.now.size-4.6)/1.6,0,1)),p=this.now.pitch,y=this.now.yaw,eye=add(target,[r*Math.sin(y)*Math.cos(p),r*Math.sin(p),r*Math.cos(y)*Math.cos(p)]);this.view=M.look(eye,target);// Fit projected grid bounds, including height and room for the HUD.
      const sin=Math.abs(Math.sin(y)),cos=Math.abs(Math.cos(y));
      const spanX=A.W*cos+A.H*sin,spanY=(A.H*cos+A.W*sin)*Math.sin(p)+2.1*Math.cos(p);
      const compact=this.screenHeight*aspect<=700||this.screenHeight<365;
      const safeH=this.screenHeight-(compact&&aspect>2.4?40:compact?124:aspect<2.05?96:24);
      const safeW=this.screenHeight*aspect-(compact?16:106);
      const fit=Math.max(spanX*this.screenHeight/Math.max(180,safeW),spanY*this.screenHeight/Math.max(150,safeH))*.5;
      let size=fit*this.now.size/7.4;this.eye=eye;const blend=clamp((this.now.size-4.6)/1.6,0,1);size=mix(this.now.size*(this.vertical?Math.max(1,.84/aspect):1),size,blend);this.viewSize=size;this.projection=M.ortho(-size*aspect,size*aspect,-size,size,.1,60);const slope=(1-blend)*.89/r;
      // A continuous transition from the close perspective to the overhead map.
      const far=85,near=.15,base=1.-slope*r;
      this.projection[11]=-slope;this.projection[15]=base;
      this.projection[10]=-(2*base+slope*(far+near))/(far-near);
      this.projection[14]=-base-slope*near+near*this.projection[10];
      this.vp=M.mul(this.projection,this.view);this.inverse=M.inverse(this.vp);
    }
  }
  class CharacterComponent{
    constructor(){
      this.cloth=new Map();
    }
    render(scene,u,pos,time,action){
      let d=scene.data.state,near=A.alive(d).filter(e=>e.team!==u.team).sort((a,b)=>A.dist(a,u)-A.dist(b,u))[0],yaw=near?Math.atan2(near.x-u.x,near.y-u.y):u.team?-PI/2:PI/2;let flail=action?.result.events.some(e=>e.id===u.id&&['pull','bounce','burnRun','push'].includes(e.type)),motion=action?.id===u.id&&action.kind==='move',idle=Math.sin(time*.003+u.id*2),stride=flail?Math.sin(time*.035)*1.4:motion?Math.sin(time*.026):Math.sin(time*.002+u.id)*.1,recoil=action?.id===u.id&&action.kind==='attack'?Math.sin(clamp((time-action.start)/400,0,1)*PI)*.12:0,bob=u.c===0?idle*.035:u.c===1?Math.abs(idle)*.045:u.c===3?idle*.009:0,lean=motion&&action.dash&&u.c!==2?-.45:0;if(u.watch){
        bob-=.13;lean=.12;
      }
      
      if(action?.id===u.id&&action.kind==='attack'&&action.result.target){const p=action.result.target;if(p.x!==u.x||p.y!==u.y)yaw=Math.atan2(p.x-u.x,p.y-u.y)}
      else if(!motion&&!flail){
        const view=scene.camera.now.yaw;
        yaw+=Math.sin(time*.001+u.id)*.11;
        if(!action&&!u.watch)yaw+=Math.sin(view-yaw)*.71;
      }
      if(u.facing)yaw=Math.atan2(...u.facing);
      let root=model([pos[0],pos[1]+bob,pos[2]],Array(3).fill(u.minion?.77:u.boss?1.62:u.c===5?1.09:1.18),[flail?Math.sin(time*.023)*.28:lean,yaw,flail?Math.sin(time*.027)*.3:motion&&u.c===1?stride*.12:0]);scene.wire=!!u.cloak;let alpha=u.cloak?.65:1,body=u.c===0?(u.team?'#de3f38':'#1974f5'):u.c===1?'#e89c39':u.c===2?'#284f43':u.c===4?'#d2fff8':u.c===5?'#ff9d16':'#716787',accent=u.team?'#ff4643':'#31caff';
      const shape=(mesh,p,s,c,r=[0,0,0],par=root,a=alpha)=>scene.shape(mesh,p,s,c,r,par,a),box=(p,s,c,r,par,a)=>shape('rounded',p,s,c,r,par,a),cyl=(p,s,c,r,par,a)=>shape('cylinder',p,s,c,r,par,a),sphere=(p,s,c,r,par,a)=>shape('sphere',p,s,c,r,par,a);
      // Persistent team bases match the circle/diamond on each nameplate.
      const base=u.team?'cube':'cylinder',angle=[0,PI/4,0],oldMaterial=scene.material;
      scene.material=7;
      for(const [dy,width,tint] of [[.031,1.09,'#092341'],[.045,1.01,'#ffffff'],[.06,.93,u.team?'#ff2046':'#0062fa']]){
        const d=width*(u.team?.83:1);
        scene.shape(base,[pos[0],pos[1]+dy,pos[2]],[d,.014,d],tint,angle)
      }
      scene.material=oldMaterial;
      for(let i=0;i<3;i++)scene.shape('sphere',[pos[0]+.23,pos[1]+.019+i*.001,pos[2]-.13],[1.04-i*.14,.008,.67-i*.08],'#243d38',[0,-.65,0],M.identity(),.045);
      if(u.facing){
        box([-.17,.62,.43],[.67,.72,.095],'#ffbd42');
        box([-.17,.62,.5],[.56,.62,.09],'#142c58');
        box([-.17,.61,.56],[.22,.22,.08],'#ffbc38',[0,0,.785]);
        for(const side of [-1,1])box([-.17+side*.25,.63,.54],[.026,.54,.04],'#dc7034');
      }
      if(u.forge||u.minion){
        const tint=u.enraged?'#ff2c17':'#ff821f';
        body=u.forge?'#5b2735':tint;accent='#ffcf42';
        for(const a of [-1,1]){
          shape('cone',[.32*a,1.46,0],[.2,.54,.2],tint,[0,0,-a*.42]);
          shape('cone',[.32*a,.85,0],[.29,.32,.32],'#ffc240')
        }
        if(u.enraged)for(let i=0;i<7;i++)shape('sphere',[Math.sin(i*4)*.5,(i*.21+time*.001)%1.75,.5*Math.cos(i*4)],[.08,.14,.08],'#ffbc31')
      }
      let bulk=u.c===3?1.4:u.c===1?.85:u.c===2?.8:1,leg=u.c===2?.43:.3;for(let side of [-1,1]){
        let lroot=M.mul(root,model([side*.15*bulk,.29,0],[1,1,1],[stride*side*.45,0,0]));box([0,-.14,0],[.17*bulk,leg,.19],'#233a44',null,lroot);sphere([0,-.255,.058],[.277*bulk,.2,.39],u.c===3?'#c6b88e':'#243f48',null,lroot);
      }
      sphere([0,.5,0],[.55*bulk,.55,.396],body);box([0,.32,0],[.51*bulk,.08,.34],u.c===0?'#c25c53':'#bba56a');box([.1,.34,.19],[.13,.11,.07],'#dab85a');for(let side of [-1,1]){
        let arm=M.mul(root,model([side*.31*bulk,.66,0],[1,1,1],[motion||flail?stride*side*.7:side===1?-1.2:-.15,0,side*.15]));sphere([0,0,0],[u.c===3?.38:.25,.24,.27],u.c===0?'#d86959':u.c===3?'#dfd9b8':body,null,arm);box([0,-.16,0],[u.c===1&&side===1?.23:.17,.31,.18],u.c===1&&side===1?'#8e9994':body,null,arm);sphere([0,-.31,0],[u.c===0?.29:.24,.239,.274],u.c===3?'#dac36b':'#4d6268',null,arm);
      }

      // Distinct ears, tail, face markings and headgear keep silhouettes legible when zoomed out.
      const k=u.c,fur=['#fa812c','#716072','#338076','#fff0ce','#6ce8ba','#ffad29'][k],cream='#fff1cf',ink='#182339',gold='#ffbc35';
      const head=M.mul(root,model([0,k===2?1.06:.99,0],[1.20,1.17,1.15],[-.18+idle*.055,Math.sin(time*.001+u.id)*.14,flail?.16:idle*.04]));
      const face=(x,y,z,w,h,d,c,r=0)=>sphere([x,y,z],[w,h,d],c,[0,0,r],head);
      const taper=(x,y,z,w,h,d,c,r=0)=>shape('cone',[x,y,z],[w,h,d],c,[0,0,r],head);
      let blink=(time+u.id*755)%3400<110;
      face(0,0,0,k===3?.73:.65,.6,.57,fur);
      for(let side of [-1,1]){
        let a=side;
        if(k===4){
          const r=-a*(.32+.13*idle+(motion?.14*stride:0));
          face(.19*a,.359,0,.177,.51,.15,fur,r);
          face(.19*a,.353,.048,.111,.418,.079,'#ff9896',r);
          face(.049*a,.29,.06,.09,.19,.11,'#86ca29',-.72*a);
        }else if(k===0||k===2){
          taper(.215*a,.266,0,.245,k===0?.38:.28,.23,k===0?fur:'#113c36',-.28*a);
          taper(.214*a,.271,.068,.136,.235,.105,k===0?'#813f37':'#93c18a',-.28*a);
        }else{
          face(.253*a,.22,0,.213,.224,.19,fur);face(.253*a,.22,.07,.13,.137,.067,k===1?'#3d304b':'#b6765c');
        }
        face(.132*a,-.078,.17,.323,.24,.21,k===1?ink:cream,-.25*a);
        if(k===1){face(.145*a,.037,.221,.299,.27,.133,gold);face(.145*a,.037,.257,.244,.215,.12,ink);face(.145*a,.04,.297,.189,.159,.064,'#57c8d9');}
        if(k===2||k===3)face(.132*a,.027,.213,.345,.239,.151,ink);
        face(.13*a,.023,k===1?.334:.289,k===2?.135:.098,blink?.012:k===3?.09:.135,.044,k===2?'#81ffcc':k===3?'#67e0ff':ink);
        if(!blink)face(.13*a-.014,.052,k===1?.355:.311,.032,.041,.021,'#ffffff');
        if(k===0)face(.13*a,.117,.262,.134,.031,.038,'#703133',a*.25);
        box([.30*a,.66,-.01],[.092,.18,.34],accent,[0,0,a*.14]);
      }
      face(0,-.091,.273,.23,.15,.134,cream);
      if(k===2)taper(0,-.084,.324,.112,.134,.11,gold,PI);
      else face(0,-.051,.34,.099,.069,.055,k===4?'#ed6c7a':ink);
      for(let side of [-1,1]){
        face(.215*side,-.075,.251,.087,.039,.023,k===0?'#fc8f64':k===3?'#f5a878':cream);
        if(!blink)face(.13*side+.019,.008,k===1?.352:.308,.018,.022,.014,'#95ebff');
        sphere([side*.155*bulk,.092,.18],[.205,.07,.105],accent);
      }
      face(.018,-.135,.328,.085,.025,.012,ink,.16);
      if(u.boss){
        cyl([0,.354,0],[.52,.088,.505],gold,null,head);
        for(let j=0;j<6;j++)taper(.2*Math.cos(j*1.047),.454,.2*Math.sin(j*1.047),.159,.2,.14,gold)
      }
      if(k===4||k===5){
        const scarf=k===4?'#fe4e6c':'#792fbb';
        sphere([0,.74,0],[.634,.182,.516],scarf);
        box([-.176,.649,-.27],[.195,.354,.066],scarf,[.8+idle*.25,0,-.49]);
        if(k===4){
          sphere([0,.344,-.222],[.27,.25,.26],cream);
          box([0,.536,-.251],[.408,.367,.222],'#159e8d');
          for(let a of [0,1])box([0,.559,-.376],[.063,.202,.017],cream,[0,0,a*1.571]);
          for(let a of [-1,1])sphere([a*.301,.622,0],[.22,.192,.23],'#00b897')
        }else{
          for(let a of [-1,1]){
            face(a*.136,.222,.125,.278,.185,.237,'#d02c30');
            face(a*.136,.229,.17,.206,.145,.202,'#292039');
            face(a*.131,.258,.231,.11,.051,.076,'#baf8ff',-.32);
            for(let j=0;j<3;j++)face(a*(.224+j*.041),.019+j*.027,.188-j*.066,.046,.049,.061,'#553239')
          }
          const tail=M.mul(root,model([0,.42,-.146],[1,1,1],[-1.22,.46*Math.sin(time*.004),.18]));
          for(let j=0;j<6;j++)sphere([.12*Math.sin(.7*j),.12*j,0],[.16,.19,.158],j%2?ink:fur,null,tail);
        }
      }else if(k===0||k===1){
        const tail=M.mul(root,model([0,.39,-.16],[1,1,1],[-1.03,.42*Math.sin(time*.003),0]));
        sphere([0,.22,0],[.236,.54,.238],fur,null,tail);
        sphere([0,.437,0],[.202,.236,.2],cream,null,tail);
        if(k===1)for(let h of [.16,.32])cyl([0,h,0],[.235,.076,.235],ink,null,tail);
        box([0,.746,0],[.49,.124,.43],k===0?'#f74632':gold);
        box([-.15,.65,-.28],[.135,.3,.06],k===0?'#f74632':gold,[.5+idle*.21,0,-.42]);
        if(k===0){face(0,.205,-.025,.49,.24,.484,body);box([0,.17,.19],[.415,.057,.223],body,null,head);face(0,.235,.213,.114,.102,.04,gold);face(0,.322,-.018,.086,.067,.083,gold);for(let a of [-1,1])face(.214*a,-.03,-.03,.092,.205,.196,body)}
      }else if(k===2){
        face(0,.16,-.08,.663,.43,.514,'#1e5047');box([0,.735,0],[.5,.16,.45],'#c2dd55');
        for(let a of [-1,1])box([.17*a,.46,-.217],[.36,.68,.089],'#153f39',[.15+idle*.09,0,a*.14]);
      }else{
        face(0,.185,-.035,.714,.367,.59,'#efe5ca');box([0,.205,.06],[.12,.236,.518],gold,null,head);face(0,.211,.322,.094,.106,.048,accent);
      }
      if(k===1){
        box([0,.57,-.25],[.44,.54,.26],'#536653');for(let x of [-.14,.14])cyl([x,.67,-.32],[.13,.41,.13],'#d98140');sphere([.33,.5,.2],[.19,.19,.19],'#849797');
      }
      if(u.c===2){
        let previous=this.cloth.get(u.id)||0,next=mix(previous,(motion?stride*.2:idle*.045),.1);this.cloth.set(u.id,next);for(let side of [-1,1])box([side*.14,.25,-.07],[.28,.49,.16],'#284d40',[next,0,side*.1]);box([0,.73,.13],[.32,.16,.08],'#416954');
      }
      if(u.c===3){
        for(let side of [-1,1]){
          box([side*.36,.75,0],[.33,.2,.37],'#ece7cf',[0,0,side*.15]);box([side*.36,.78,.17],[.2,.08,.04],'#ceae4d');
        }
        box([0,.57,.18],[.45,.27,.06],'#d7cc9b');box([0,.58,.22],[.1,.16,.03],'#6bd6da');box([0,.87,-.17],[.5,.28,.2],'#665e81');
      }
      let gunRoot=M.mul(root,model([.25*bulk,.6,.2-recoil],[1,1,1],[-.08,0,0]));if(action?.id===u.id&&action.result.slot==='secondary'&&u.c===0){
        box([.08,.24,.24],[.1,.5,.1],'#987a55',null,gunRoot);box([.08,.5,.24],[.55,.24,.26],'#869992',null,gunRoot);box([.08,.5,.39],[.43,.14,.05],'#bddbe1',null,gunRoot);
      }
      else{
        box([0,0,.08],[u.c===3?.29:.18,.15,u.c===2?.6:.36],'#263d46',null,gunRoot);cyl([0,0,u.c===2?.55:.36],[u.c===3?.21:u.c===1?.22:.09,u.c===2?.52:.27,u.c===3?.21:u.c===1?.22:.09],u.c===1?'#bf9f6b':'#64777c',[PI/2,0,0],gunRoot);if(u.c===2){
          cyl([0,.12,.12],[.08,.25,.08],'#4e6b67',[PI/2,0,0],gunRoot);box([0,.14,.28],[.09,.09,.07],'#7ee9c5',null,gunRoot);
        }
        if(u.c===4){sphere([0,.011,.32],[.225,.23,.351],'#30c89d',null,gunRoot);cyl([0,0,.494],[.18,.065,.18],'#ff725c',[PI/2,0,0],gunRoot)}if(u.c===3)for(let x of [-.075,.075])cyl([x,.015,.5],[.07,.14,.07],'#d8bd65',[PI/2,0,0],gunRoot);
      }
      
      if(u.c===1&&action?.result.tech==='magnet'&&action.id===u.id)for(let j=0;j<3;j++)shape('torus',[-.34,.49,.23],[.43,.6,.43],'#eb88ff',[time*.009,j,0]);
      if(u.watch&&near){
        let start=[pos[0],pos[1]+.7,pos[2]],end=[near.x-CX,A.height(d,near)+.6,near.y-CZ];scene.segment(start,end,.013,'#fa645a',.55);
      }
      if(u.cloak){
        scene.shape('torus',[pos[0],pos[1]+.5+Math.sin(time*.004)*.25,pos[2]],[.8,.8,.8],'#70f8ed',[0,0,0],M.identity(),.6);for(let i=0;i<4;i++)scene.shape('torus',[pos[0],pos[1]+.2+i*.22,pos[2]],[.6,1,.6],'#63e7e1',[0,0,0],M.identity(),.4);
      }
      scene.wire=false;if(u.burn)for(let i=0;i<3;i++)scene.shape('cone',[pos[0]+Math.sin(time*.009+i)*.15,pos[1]+.1+(time*.002+i*.35)%1*.45,pos[2]+Math.cos(time*.01+i)*.15],[.1,.2,.1],'#ffbe67',[0,0,0],M.identity(),.65);if(u.honeyActive||u.honeyPending)scene.shape('cylinder',[pos[0],pos[1]+.027,pos[2]],[.9,.025,.9],'#ffbd42',[0,0,0],M.identity(),.75);
    }
  }
  class EnvironmentMeshGenerator{
    render(scene,time){

      const s=scene.data.state,m=s.map===3?0:s.map||0,t=time*.001,forge=m===5,haunt=m===6,pirate=m===4;
      const draw=(name,p,scale,c,r,a)=>scene.shape(name,p,scale,c,r,M.identity(),a);
      const orb=(p,scale,c)=>draw('sphere',p,scale,c);
      const block=(p,scale,c,r)=>draw('cube',p,scale,c,r);
      const green=['#87c653','#ffbe60','#e1f6ff',null,'#ffda85','#66536c','#557088'][m],moss=['#86bc3a','#e49441','#f7ffff',null,'#9ada41','#8f7894','#9e71d8'][m];
      const brick=forge?['#453957','#644868','#98778d','#5c536e']:haunt?['#3c376d','#645385','#846fa6','#45365f']:pirate?['#b36133','#df9555','#b66c3a','#9f5533']:[['#b45d33','#cf7441','#e28d4f','#d98952'],['#923d2a','#bc5330','#e37b41','#db6938'],['#397abc','#528ed3','#75b9e6','#8cdffa']][m];
      const stone=['#95573e','#ac5132','#6199ba',null,'#c47943','#382645','#39346c'][m],lip=['#f9bd7c','#ff9653','#a4d8ec',null,'#ffbf71','#c05e51','#8167bb'][m];
      const close=scene.camera.now.size<5.8,eye=scene.camera.eye;
      const heroes=A.alive(s).map(u=>scene.animatedPosition(u,time));
      function obstructing(x,z){
        return heroes.some(p=>{
          const dx=eye[0]-(close?p[0]:scene.camera.now.target[0]),dz=eye[2]-(close?p[2]:scene.camera.now.target[2]);
          const k=((x-p[0])*dx+(z-p[2])*dz)/Math.max(.001,dx*dx+dz*dz);
          return k>.02&&k<1&&p[1]+.48+(eye[1]-p[1]-.48)*k<1.93&&Math.hypot(p[0]+dx*k-x,p[2]+dz*k-z)<.71;
        })
      }
      const wet=(x,y)=>!A.inside(x,y)||s.tiles[y][x]==='water';
      const box=(x,y,z,w,h,d,c,r)=>draw('rounded',[x,y,z],[w,h,d],c,r);
      const leaf=(x,y,z,h,c,angle,bend)=>draw('sphere',[x,y,z],[.13,h,.074],c,[bend,angle,0]);
      const plant=(x,h,z,seed)=>{
        for(let k=0;k<5;k++){
          const a=seed+1.26*k;
          leaf(x+Math.sin(a)*.099,h+.115,z+Math.cos(a)*.099,.289+.07*Math.sin(seed+k),m===2?'#78bed5':k%2?'#359751':'#a4cd32',a,.8);
        }
        if(seed%3===1){
          for(let j=0;j<5;j++)orb([x+Math.sin(j*1.257)*.072,h+.235,z+Math.cos(j*1.257)*.072],[.112,.076,.11],seed%2?'#fff9dc':'#ff6352');
          orb([x,h+.264,z],[.083,.08,.083],'#ffbb10');
        }
      };
      scene.material=4;block([0,-1.17,0],[97,.04,97],'#46bfc9');
      for(let y=0;y<A.H;y++)for(let x=0;x<A.W;x++){
        if(wet(x,y))continue;
        const tile=s.tiles[y][x],wx=x-CX,wz=y-CZ,h=A.height(s,{x,y}),seed=(x*107+y*53+x*y*11)%47;
        const bridge=(y===2||y===10||y===6)&&(wet(x,y-1)||wet(x,y+1))&&tile==='open';
        const shore=wet(x-1,y)||wet(x+1,y)||wet(x,y-1)||wet(x,y+1);
        if(bridge){
          scene.material=2;
          for(let k=-2;k<=2;k++)box(wx+k*.2,-.067,wz,.195,.14,1.03,brick[2+(k&1)]);
          for(let a of [-1,1]){
            box(wx,-.09,wz+a*.41,1,.24,.093,stone);
            for(let b of [-1,1])draw('cylinder',[wx+b*.39,.01,wz+a*.41],[.057,.047,.057],'#633e32')
          }
        }else{
          scene.material=6;
          if(shore){
            box(wx,-.71,wz,1.026,1.4,1.026,stone);
            box(wx,-.28,wz,1.07,.216,1.07,lip);
            box(wx,-.98,wz,1.17,.24,1.17,lip);
            scene.material=7;box(wx,-1.148,wz,1.28+Math.sin(t*2+seed)*.082,.042,1.28+Math.sin(t*2+seed)*.082,forge?'#ff7232':haunt?'#726ae2':'#bdfff9');
          }
          if(tile==='high'){
            scene.fade=obstructing(wx,wz)&&scene.camera.now.pitch<.91;
            scene.material=6;
            for(let k=0;k<3;k++)box(wx,.157+k*.32,wz,1.002,.34,1.002,k===2?lip:stone);
            if(s.tiles[y+1]?.[x]!=='high')for(let k=0;k<3;k++)box(wx+Math.sin(seed+k*6.8)*.26,.29+.21*k,wz+.508,.27,.116,.044,lip)
          }
          scene.material=1;
          block([wx,tile==='high'?.98:-.07,wz],[1,.14,1],green);
          scene.fade=false;
          if(tile==='lava'){
            scene.material=7;
            block([wx,.008,wz],[.94,.013,.94],Math.sin(t*2+seed)>.3?'#ff8c0a':'#ff581c');
            for(let k=0;k<4;k++)block([wx-.324+k*.216,.019,wz],[.111,.014,.94],'#502932');
            for(const k of [-1,1])block([wx,.02,wz+k*.425],[.95,.015,.059],'#ffd324');
            const ember=(t*.85+seed*.31)%1;
            orb([wx+.22*Math.cos(seed+ember),.09+ember*.69,wz-.2],[.065,.085,.065],'#ffb630');
          }
          if(tile==='ramp'){
            let a=s.tiles[y][x+1]==='high'?1:-1;
            scene.material=2;
            draw('ramp',[wx,0,wz],[.98,1.04,.98],stone,[0,a===1?0:PI,0]);
            for(let j=0;j<7;j++)box(wx+a*(-.428+j/7),.078+j*.15,wz,.201,.048,.99,j%2?'#df9346':'#f9bc66',[0,0,a*.81]);
          }
        }
        const tall=tile==='full',low=tile==='half';
        scene.material=0;
        if(tall||low){
          scene.fade=tall&&obstructing(wx,wz);
          const t0=scene.tremors.get(A.key(x,y)),shake=t0?Math.sin((time-t0)*.035)*Math.exp(-(time-t0)/350)*.07:0;
          const timber=!haunt&&!forge&&m!==2&&(x+y)%3!==0&&(m===0||seed%2===1),levels=tall?5:2;
          scene.material=timber?2:6;
          const par=model([wx,0,wz],[1,1,1],[shake,seed%2?.02:-.02,shake]);
          const plank=(a,b,c,w,h,d,color,r)=>scene.shape('rounded',[a,b,c],[w,h,d],color,r,par);
          const zSize=tall?.85:.66;
          for(let row=0;row<levels;row++){
            const y0=.149+row*.286,offset=(row+seed)&1;
            if(timber){
              for(let z of [-1,1])plank(0,y0,z*zSize*.25,.91,.281,zSize*.493,['#a15b33','#c47a42','#d78e54','#e7a461'][(seed+row+(z>0?1:0))%4]);
            }else{
              const w=offset?.56:.34;
              plank(-.45+w/2,y0,0,w,.28,zSize,brick[(row+seed)%4]);
              plank(w/2,y0,0,.89-w,.28,zSize,brick[(row+seed+2)%4]);
            }
          }
          const top=levels*.286;
          if(timber){
            scene.material=0;
            for(let a of [-1,1]){
              plank(a*.274,top/2,0,.068,top+.038,zSize+.033,'#604235');
              for(let b of [-1,1])plank(a*.274,top-.12,b*(zSize/2+.02),.051,.054,.02,'#f8c778')
            }
          }
          scene.material=3;
          if(!forge&&(seed%3!==1||m===2)){
            plank(-.101,top+.029,0,.62,.081,zSize+.015,moss);
            for(let j=0;j<3;j++)orb([wx-.27+j*.114,top-.03,wz+zSize*.49],[.148,.12+.15*Math.sin(j+1),.117],moss)
          }
          if(forge){
            scene.material=2;plank(0,top,.01,.97,.092,zSize+.091,'#39283f');
            scene.material=7;for(let a of [-1,1])plank(0,top-.121,a*(zSize*.5+.011),.69,.038,.027,'#ffaf38');
          }
          if(haunt&&tall){
            scene.material=7;orb([wx,top+.26,wz],[.155,.369,.155],'#72ffe4');
            draw('torus',[wx,top+.26,wz],[.44,.6,.44],'#debaff',[.2,t,0]);
          }
          if(!forge&&!haunt&&(seed%6===1||tall&&seed%3===0))plant(wx-.16,top+.025,wz-.1,seed);
          if(s.coverHP[y][x]<(tall?80:40))for(let j=0;j<3;j++)plank(.04+j*.07,top-.12-j*.143,zSize/2,.04,.224,.035,'#552b37',[0,0,j%2?.76:-.27]);
          if(!forge&&!haunt&&seed%4===3)plant(wx+.31,.004,wz+.33,seed)
          scene.fade=false;
        }else if(!bridge&&tile!=='ramp'&&!forge&&!haunt){
          scene.material=3;
          if(shore&&seed%2)plant(wx-.32,h,wz+.32,seed);
          if(seed%3===0)for(let j=0;j<3;j++)draw('cone',[wx+.262+j*.052,h+.049,wz-.32+Math.sin(j)*.05],[.048,.125+.05*Math.sin(j),.043],m===0?'#559842':m===1?'#d88440':'#a3dcee',[.24,seed,.41-j*.38]);
          if(seed%4===1)for(let j=0;j<3;j++)orb([wx-.36+j*.087,h+.008,wz-.31+Math.sin(j)*.094],[.08+.02*j,.034,.075],m===2?'#85b6cd':j%2?'#ffde95':'#c78553')
        }
      }
      scene.material=0;
      for(let cache of s.caches.filter(p=>!p.used)){
        let x=cache.x-CX,z=cache.y-CZ;scene.shape('cylinder',[x,.12,z],[.6,.22,.6],'#59666d');scene.shape('rounded',[x,.58+Math.sin(time*.003)*.08,z],[.39,.54,.39],'#27ceff',[.2,time*.001,.2]);draw('torus',[x,.62+.08*Math.sin(t*3),z],[.63,.45,.63],'#dbffff',[.27,t,.57]);scene.shape('torus',[x,.12,z],[.68,1,.68],'#c4f7e8');
      }
      for(let [i,p] of s.pipes.entries()){
        let x=p.x-CX,z=p.y-CZ,c='#7c3ac9';scene.shape('cylinder',[x,.16,z],[.77,.27,.77],c);for(let a=0;a<3;a++)draw('torus',[x,.42+.14*a+.055*Math.sin(t*4),z],[.69-.15*a,.52,.69-.15*a],'#ffd768',null,.65);scene.shape('torus',[x,.34,z],[.72,1,.72],'#ffdb57');scene.shape('cylinder',[x,.33,z],[.58,.02,.58],'#183d3a');for(let j=0;j<3;j++)scene.shape('sphere',[x+Math.sin(time*.002+j)*.16,.5+((time*.00035+j*.3)%1)*.5,z+Math.cos(time*.002+j)*.16],[.045,.045,.045],'#abf5cf');
      }
      for(let m of s.mines){
        let x=m.x-CX,z=m.y-CZ,h=A.height(s,m);scene.shape('cylinder',[x,h+.08,z],[.35,.12,.35],'#58675b');scene.shape('sphere',[x,h+.16,z],[.15,.06,.15],m.team?'#fc8963':'#55ece0');scene.shape('torus',[x,h+.015,z],[.58+Math.sin(time*.006)*.03,1,.58+Math.sin(time*.006)*.03],m.team?'#df8460':'#62ccb9',[0,0,0],M.identity(),.4);
      }
      for(let bomb of s.sentries){
        if(scene.action?.result.events.some(e=>e.type==='sentryMove'&&e.objectId===bomb.id))continue;scene.minion([bomb.x-CX,A.height(s,bomb)+.2,bomb.y-CZ],bomb.team,time);
      }

      if(s.rule==='relay')for(let p of s.nodes){
        let a=A.at(s,p.x,p.y),c=a?(!A.scoring(s,p,a.team)?'#b9b4da':a.team?'#ff533d':'#24acff'):'#ffbf1e',z=p.y-CZ;
        draw('cylinder',[0,.024,z],[.92,.05,.92],'#374557');
        draw('torus',[0,.065,z],[.84,1,.84],c);
        if(!a){draw('rounded',[0,.62+Math.sin(t*3)*.08,z],[.497,.497,.497],c,[.72,t,.76]);
          draw('torus',[0,.055,z],[1.22,1,1.22],'#fffab7');
          draw('cylinder',[0,.8,z],[.65,1.56,.65],'#ffe454',null,.195);draw('torus',[0,.31,z],[.58,.7,.58],'#fff09a')}
      }
      if(s.rule==='reach'){
        scene.material=7;
        let x=s.goal.x-CX,z=s.goal.y-CZ;
        box(x,.022,z,.962,.036,.97,'#ffd128');
        draw('cylinder',[x+.36,.94,z],[.054,1.87,.054],'#fffbd9');
        for(let j=0;j<6;j++)block([x+.28-j*.132,1.60,z+.085*Math.sin(j*.85+t*5)],[.145,.457,.067],j%2?'#ffb703':'#ffe048')
      }
      if(s.map===3){
        // Signal towers and falls beyond both sides of the stream.
        for(const side of [-1,1]){
          const x=-3.54*side,z=-8.86*side;
          if(z*eye[2]>0&&Math.abs(eye[2])>6)continue;
          scene.material=6;
          for(let k=0;k<5;k++)box(x,-.7+.61*k,z,3.18-.09*k,.79,2.96,k%2?'#c78350':'#df9d67');
          scene.material=3;box(x,2.02,z,3.11,.31,3.09,'#82c439');
          for(let k=0;k<6;k++){
            const r=.98-.057*k;
            draw('cylinder',[x,2.38+k*.41,z],[r,.42,r],k%2?'#f14b38':'#fff3c1');
          }
          draw('cylinder',[x,4.87,z],[1.06,.15,1.06],'#184763');
          scene.material=7;draw('cylinder',[x,5.14,z],[.62,.47,.62],'#ffed87');
          scene.material=0;draw('cone',[x,5.59,z],[1.21,.56,1.21],'#d72f28');orb([x,5.91,z],[.22,.25,.22],'#ffc13d');
          plant(x+.82,2.16,z,7);plant(x-.85,2.16,z+.3,4);
          for(let j=0;j<10;j++){
            let q=x+(j-4.5)*.136;
            scene.material=7;
            box(q,.49,z+side*1.57,.156,3.27,.127,j%4?'#4ad9ff':'#b4fff7');
            box(q,2.11-((t*2.4+.75*j)%2.98),z+side*1.65,.05,.46,.048,'#dfffff');
            orb([q,-1.032+.064*Math.sin(t*4+j),z+side*1.76],[.4,.27,.56],'#e4ffff');
          }
        }
        scene.material=3;
        for(let x=0;x<A.W;x++)for(let y=0;y<A.H;y++){
          if(wet(x,y)||A.height(s,{x,y})||[2,6,10].includes(y))continue;
          for(const a of [-1,1]){
            if(wet(x+a,y))box(x-CX+.456*a,.023,y-CZ,.122,.111,1.015,'#68b732');
            if(wet(x,y+a))box(x-CX,.023,y-CZ+.456*a,1.02,.111,.119,'#87c646')
          }
        }
      }
      if(pirate){
        for(const side of [-1,1]){
          const x=-8.75*side,z=-9.18*side,bob=.11*Math.sin(1.5*t+side);
          if(obstructing(x,z)||z*eye[2]>0&&Math.abs(eye[2])>6)continue;
          scene.material=2;
          for(let j=0;j<5;j++)box(x,-.82+bob+j*.23,z,4.7+j*.36,.241,1.63+j*.18,j===4?'#fab443':'#79352c');
          for(let j of [-1,1]){
            const a=x+j*1.32;
            draw('cylinder',[a,1.72+bob,z],[.126,3.88,.126],'#74402a');
            block([a,3.21+bob,z],[2.43,.097,.09],'#6f342a');
            for(let k=0;k<9;k++){
              const h=k/8;
              block([a-1.04+k*.26,2.26+bob,z+.27*Math.sin(h*PI)],[.27,1.75,.137],k%2?'#ffecab':'#c62f45')
            }
            for(let n=0;n<7;n++)block([a+.08+.147*n,3.71+bob,z+Math.sin(t*3+n)*.09],[.16,.55-.047*n,.062],'#212447');
          }
          for(const k of [-1,1])for(let j=-2;j<=2;j++){
            draw('torus',[x+j,-.21+bob,z+k*1.078],[.26,.85,.26],'#f9ca6d',[PI/2,0,0]);
          }
        }
      }
      if(forge||haunt){
        for(let j=0;j<10;j++){
          const x=(j%5-2)*4.5,z=j<5?-9.4:9.4,h=2.2+1.55*Math.sin(j*3.7);
          if(close&&Math.hypot(x-eye[0],z-eye[2])<5)continue;
          scene.material=6;
          if(forge){
            draw('cylinder',[x,h*.5-1,z],[1.82,h+1.36,1.82],stone);
            for(let i=0;i<3;i++)draw('cylinder',[x,h-.43-i*.61,z],[1.98,.15,1.98],'#c8733b');
            scene.material=7;draw('cylinder',[x,h-.26,z],[1.63,.12,1.63],'#ff9a1a');
            for(let k=0;k<5;k++)orb([x+.47*Math.cos(k),h+.12+(t+.41*k)%1.72,z+.31*Math.sin(k)],[.14,.33,.13],k%2?'#ff6522':'#ffdc53')
          }else{
            orb([x,-.83,z],[3,1.2,3],stone);box(x,.54,z,.89,1.66,.53,'#7968a2');
            orb([x,1.37,z],[.89,.81,.53],'#7968a2');
            scene.material=7;box(x,.9,z,.19,.41,.576,'#5af1da',[0,0,.45]);
            for(let n=0;n<3;n++)draw('sphere',[x+Math.sin(t*.45+n),.22+n*.12,z+Math.cos(n+t*.28)],[6,.42,1.8],'#b0a1ff',null,.085);
          }
        }
      }
      // Outlying islands and natural scenery stand beyond the playable area.
      for(let j=0;j<38;j++){
        const a=j*2.39996,x=(18.2+j%4*2)*Math.sin(a),z=(12.45+j%4*2.4)*Math.cos(a);
        const h=(j%5)*.8+.2;
        if(close&&Math.hypot(x-eye[0],z-eye[2])<4.7)continue;
        if(pirate&&Math.min(Math.hypot(x+8.75,z+9.18),Math.hypot(x-8.75,z-9.18))<4.5)continue;
        scene.material=6;
        draw('cylinder',[x,h*.5-1,z],[3.15,h+1.3,3.15],stone);
        for(let k=0;k<4;k++)orb([x+1.26*Math.sin(k*1.58),h*.31-1,z+1.26*Math.cos(k*1.58)],[1.43,1.12+h,1.55],stone);
        draw('cylinder',[x,h-.57,z],[3.27,.51,3.27],lip);
        scene.material=3;
        orb([x,h-.31,z],[3.65,.63,3.65],green);
        if(forge||haunt){
          for(let k=0;k<3;k++)draw('cone',[x+k*.55,h+.63,z],[1.5,1.93+.34*k,1.5],forge?'#5c3749':'#383364');
          continue
        }
        for(let k=0;k<4;k++)orb([x+Math.sin(k*4),h-.04,z+Math.cos(k*4)],[1.13,.74,1.26],m===2?'#ddffff':k%2?'#18976b':'#6ac74a');
        if(m===1){for(let side of [-1,1]){orb([x+side*.54,h+.86,z],[.46,1.35,.45],'#369457');orb([x+side*.37,h+.41,z],[.7,.4,.4],'#329354')}orb([x,h+1,z],[.65,3,.65],'#509c43');orb([x,h+2.51,z],[.32,.19,.33],'#ff467a')}else if(m===2){for(let j=0;j<4;j++){draw('cone',[x,h+.49+j*.67,z],[2.25-j*.39,1.91,2.25-j*.39],'#418599');draw('cone',[x,h+.73+j*.67,z],[2.02-j*.33,1.75,2.02-j*.33],'#f2ffff')}}else if(j%3!==0){
          for(let k=0;k<6;k++)draw('cylinder',[x+.07*k,h+.175+k*.33,z],[.39-.026*k,.38,.39-.026*k],k%2?'#805239':'#ab6535',[0,0,-.21]);
          for(let k=0;k<9;k++){
            const dir=k*.698;
            for(let n=0;n<2;n++){
              const r=.38+n*.72;
              draw('sphere',[x+.42+r*Math.sin(dir),h+1.97-n*.17+.078*Math.sin(k+t),z+r*Math.cos(dir)],[.594-n*.121,.147,1.14],m===2?'#d9ffff':k%2?'#209e61':'#83cb37',[n*.82-.18+.1*Math.sin(t+k),dir,0]);
            }
          }
          for(let k=0;k<3;k++)orb([x+.41+.21*Math.sin(k*2),h+1.72,z+.21*Math.cos(k*2)],[.34,.41,.34],'#98522c')
        }
      }
      scene.material=7;
      for(let i=0;i<25;i++)orb([Math.sin(i*8+t*.08)*11,.6+Math.sin(t+i)*.44,Math.sin(i*15)*7],[.045,.045,.045],forge?'#ff9741':haunt?'#50ffe3':m===2?'#ffffff':'#fff297');
    }
  }
  class ArenaScene{
    constructor(canvas,overlay,callbacks){
      this.canvas=canvas;this.overlay=overlay;this.callbacks=callbacks;this.gl=canvas.getContext('webgl',{
        antialias:true,alpha:true,powerPreference:'high-performance'
      }
      );if(!this.gl)throw new Error('WebGL is unavailable. Enable graphics acceleration in your browser.');this.camera=new CameraController();this.characters=new CharacterComponent();this.environment=new EnvironmentMeshGenerator();this.meshes={
      }
      ;this.effects=[];this.texts=[];this.tremors=new Map();this.action=null;this.data=null;this.last=performance.now();this.hover=null;this.pointer=null;this.tags=new Map();this.pointers=new Map();this.init();this.bind();requestAnimationFrame(t=>this.frame(t));
    }
    init(){
      const gl=this.gl;
      this.inst=gl.getExtension('ANGLE_instanced_arrays');
      const program=(v,f)=>{
        let p=gl.createProgram();
        for(const [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
          let sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
          if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
          gl.attachShader(p,sh)
        }
        for(const [a,j] of Object.entries({position:0,normal:1,m0:2,m1:3,m2:4,m3:5,ink:6,kind:7}))gl.bindAttribLocation(p,j,a);
        gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
        return Object.fromEntries([['p',p],...['vp','sun','clock','eye','noiseMap','shadows','stepSize','island'].map(k=>[k,gl.getUniformLocation(p,k)])]);
      };
      const vs=`attribute vec3 position,normal;
        attribute vec4 m0,m1,m2,m3,ink;
        attribute float kind;
        uniform mat4 vp,sun;
        varying vec3 N,P,U,S;
        varying vec4 dye;
        varying float mat;
        void main(){
          P=(mat4(m0,m1,m2,m3)*vec4(position,1.)).xyz;
          N=normalize(m0.xyz*normal.x/dot(m0.xyz,m0.xyz)+m1.xyz*normal.y/dot(m1.xyz,m1.xyz)+m2.xyz*normal.z/dot(m2.xyz,m2.xyz));
          U=position;mat=kind;dye=ink;
          S=(sun*vec4(P,1.)).xyz*.5+.5;
          gl_Position=vp*vec4(P,1.);
        }`;
      this.depth=program(vs,`precision highp float;
        void main(){float z=gl_FragCoord.z*255.;gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);}`);
      this.day=program(vs,`precision highp float;
        varying vec3 N,P,U,S;
        varying vec4 dye;
        varying float mat;
        uniform vec3 eye;
        uniform sampler2D noiseMap,shadows;
        uniform float clock,stepSize,island;
        float noise(vec2 q){return texture2D(noiseMap,(q+.5)/256.).r;}
        float light(float d){
          if(S.x<.003||S.y<.003||S.x>.997||S.y>.997)return 1.;
          float l=0.,bias=.00065+.0015*(1.-d);
          for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
            vec2 uv=S.xy+vec2(float(x),float(y))*stepSize;
            float z=dot(texture2D(shadows,uv).rg,vec2(1.,1./255.));
            l+=smoothstep(-.0006,.0006,z-S.z+bias);
          }
          return l/9.;
        }
        void main(){
          vec3 n=normalize(N),v=normalize(eye-P),sun=normalize(vec3(-.72,1.,-.48));
          vec3 c=dye.rgb;
          float d=max(dot(n,sun),0.),sky=n.y*.5+.5;
          vec2 q=P.xz;
          float speck=noise(q*89.);
          float shine=.08;
          if(mat>.5&&mat<1.5){
            float f=noise(q*.86)*.64+noise(q*3.9)*.23+noise(q*20.)*.13;
            float patch=smoothstep(.47,.52,f);
            float path=abs(P.z+.095*sin(P.x*2.)+.13*f);
            c*=.78+f*.31+.092*patch+.19*(speck-.5);if(island>1.5)c*=vec3(.89,.95,.98);
            if(island<3.5&&P.y<.02)c=mix(c,island<.5?vec3(.92,.805,.54):island<1.5?vec3(.95,.63,.32):vec3(.65,.86,.97),smoothstep(.54,.60,1.-path+f*.26)*(.78+.15*speck));
            if(island>4.5&&island<5.5){
              vec2 edge=abs(fract(P.xz+.5)-.5);
              c*=.74+.33*noise(P.xz*11.);
              c+=vec3(.17,.052,.011)*smoothstep(.45,.492,max(edge.x,edge.y));
            }
            shine=.01;
          }else if(mat>1.5&&mat<2.5){
            float along=abs(n.z)>.6?P.x:P.z;
            float h=abs(n.y)>.6?P.x:P.y;
            float grain=noise(vec2(along*2.,h*41.+sin(along*5.+h*8.)*.92));
            c*=.81+grain*.31+.09*noise(P.xy*70.);
            c*=.85+.15*smoothstep(-.5,-.26,U.y);
          }else if(mat>2.5&&mat<3.5){
            float f=noise(P.xz*5.+P.y*3.);
            c*=.88+.20*f+.08*noise((P.xz+P.y)*45.);
            c*=.70+.30*smoothstep(-.5,.3,U.y);
          }else if(mat>3.5&&mat<4.5){
            vec2 a=q*.85+vec2(.14,-.07)*clock;
            float f=noise(a)+noise(q*2.4-vec2(.17,.15)*clock)*.36+noise(q*7.+clock*.62)*.072;
            c=mix(vec3(.03,.38,.66),vec3(.11,.89,.85),.27+.47*f);if(island>1.5)c*=vec3(.81,.83,1.12);
            c+=vec3(.25,.30,.28)*(1.-smoothstep(.01,.04,abs(f-.95)));
            c+=smoothstep(.92,.99,noise(q*vec2(4.,24.)+clock*.7))*.51;
            if(island>5.5)c=mix(vec3(.14,.07,.31),vec3(.36,.27,.75),f);
            else if(island>4.5)c=mix(vec3(.64,.065,.024),vec3(1.,.77,.11),smoothstep(.11,.6,abs(f-.45)*1.5));
          }else if(mat>4.5&&mat<5.5){
            c*=.94+.14*noise(P.xz*20.+P.y);
            shine=.18;
          }else if(mat>5.5&&mat<6.5){
            c*=.86+.2*noise(vec2(P.x+P.z,P.y*9.)+noise(P.xz)*.5);
          }
          float sh=light(d);
          float gloss=pow(max(dot(n,normalize(sun+v)),0.),24.);
          float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
          vec3 fill=mix(vec3(.40,.34,.42),vec3(.58,.69,.84),sky);
          vec3 outColor=c*(fill+sh*(.12+d*vec3(.57,.44,.23)))+sh*gloss*shine+rim*vec3(.24,.31,.36)*sky;
          if(mat>4.5&&mat<5.5)outColor+=.16*c+rim*.12;
          if(island>5.5)outColor=outColor*vec3(.8,.88,1.10)+vec3(.07,.045,.13)*rim;
          else if(island>4.5)outColor+=vec3(.34,.069,.016)*(1.-smoothstep(-.65,1.62,P.y))*(.81+.16*sin(clock*3.+P.z));
          if(mat>6.5)outColor=c;
          float haze=smoothstep(11.,33.,length(eye-P))*.44+smoothstep(10.,19.,max(abs(P.x),abs(P.z)*1.35))*.55;
          outColor=mix(outColor,vec3(.67,.88,1.),haze*.34);
          gl_FragColor=vec4(outColor,dye.a);
        }`);
      const tex=(unit,w,h,data,linear)=>{
        const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
        for(const par of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,par,linear?gl.LINEAR:gl.NEAREST);
        return t;
      };
      const noise=new Uint8Array(256*256*4);
      let seed=42931;for(let j=0;j<noise.length;j++)noise[j]=(seed=Math.imul(1664525,seed)+1013904223>>>0)>>>24;
      tex(0,256,256,noise,true);
      this.res=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=2048&&innerWidth>=760?2048:1024;
      const size=this.res,depthTex=tex(1,size,size,null,true);
      this.fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,depthTex,0);
      let buffer=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,size,size);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,buffer);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      this.sun=M.mul(M.ortho(-13,13,-13,13,.1,48),M.look([-14.4,20,-9.6],[0,0,0],[0,1,0]));
      this.batches=new Map();
      this.palette=new Map();
;for(let [name,mesh] of Object.entries({
        cube:MeshGenerator.cube(),rounded:MeshGenerator.rounded(),cylinder:MeshGenerator.cylinder(),cone:MeshGenerator.cylinder(true),sphere:MeshGenerator.sphere(),dome:MeshGenerator.sphere(true),torus:MeshGenerator.torus(),ramp:MeshGenerator.ramp()
      }
      )){
        let buffer=gl.createBuffer(),data=[];for(let i=0;i<mesh.v.length;i+=3)data.push(...mesh.v.slice(i,i+3),...mesh.n.slice(i,i+3));gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);let edges=[];for(let i=0;i<data.length;i+=18){
          let a=data.slice(i,i+6),b=data.slice(i+6,i+12),c=data.slice(i+12,i+18);edges.push(...a,...b,...b,...c,...c,...a);
        }
        let wireBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,wireBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(edges),gl.STATIC_DRAW);this.meshes[name]={
          buffer,count:mesh.v.length/3,wireBuffer,wireCount:edges.length/6
        }
        ;
      }
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    }
    shape(mesh,p,s,c,r=[0,0,0],parent=M.identity(),alpha=1){
      this.raw(mesh,model(p,s,r||[0,0,0],parent),c,this.fade?.102:alpha);
    }
    raw(name,matrix,color,alpha=1){
      const gl=this.gl,wire=!!this.wire,trans=alpha<.95||wire,kind=this.material||0;
      if(wire)color='#89fff0';
      const id=name+(wire?'W':trans?'T':kind===7?'E':'');
      let batch=this.batches.get(id);
      if(!batch){
        batch={mesh:this.meshes[name],wire,trans,cast:!trans&&kind!==7,stream:gl.createBuffer(),n:0,arr:new Float32Array(21*64)};
        this.batches.set(id,batch)
      }
      if(!this.palette.has(color))this.palette.set(color,rgb(color));
      let offset=batch.n++*21;
      if(offset>=batch.arr.length){
        let old=batch.arr;batch.arr=new Float32Array(old.length*2);batch.arr.set(old)
      }
      batch.arr.set(matrix,offset);batch.arr.set(this.palette.get(color),offset+16);
      batch.arr[offset+19]=alpha;batch.arr[offset+20]=kind;
    }
    flush(time,w,h){
      const gl=this.gl,ext=this.inst;
      for(let b of this.batches.values())if(b.n&&ext){
        gl.bindBuffer(gl.ARRAY_BUFFER,b.stream);
        gl.bufferData(gl.ARRAY_BUFFER,b.arr.subarray(0,b.n*21),gl.DYNAMIC_DRAW)
      }
      const draw=(pass,transparent)=>{
        for(let b of this.batches.values()){
          if(!b.n||b.trans!==transparent||pass===this.depth&&!b.cast)continue;
          const m=b.mesh,count=b.wire?m.wireCount:m.count,mode=b.wire?gl.LINES:gl.TRIANGLES;
          gl.bindBuffer(gl.ARRAY_BUFFER,b.wire?m.wireBuffer:m.buffer);
          for(let j=0;j<2;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,24,j*12)}
          if(ext){
            gl.bindBuffer(gl.ARRAY_BUFFER,b.stream);
            for(let j=2;j<=7;j++){
              gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,j===7?1:4,gl.FLOAT,false,84,(j-2)*16);
              ext.vertexAttribDivisorANGLE(j,1)
            }
            ext.drawArraysInstancedANGLE(mode,0,count,b.n)
          }else for(let i=0;i<b.n*21;i+=21){
            for(let j=0;j<5;j++)gl.vertexAttrib4fv(j+2,b.arr.subarray(i+j*4,i+j*4+4));
            gl.vertexAttrib1f(7,b.arr[i+20]);gl.drawArrays(mode,0,count)
          }
        }
      };
      gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.viewport(0,0,this.res,this.res);
      gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.depth.p);gl.uniformMatrix4fv(this.depth.vp,false,this.sun);draw(this.depth,false);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const d=this.day;gl.useProgram(d.p);gl.uniformMatrix4fv(d.vp,false,this.camera.vp);
      gl.uniformMatrix4fv(d.sun,false,this.sun);gl.uniform1i(d.shadows,1);gl.uniform1i(d.noiseMap,0);
      gl.uniform1f(d.clock,time*.001);gl.uniform1f(d.stepSize,1.08/this.res);gl.uniform1f(d.island,this.data.state.map===3?0:this.data.state.map);
      gl.uniform3fv(d.eye,this.camera.eye);
      draw(d,false);gl.enable(gl.BLEND);gl.depthMask(false);draw(d,true);gl.depthMask(true);
      for(let b of this.batches.values())b.n=0;
    }
    segment(a,b,width,color,alpha=1){
      let y=norm(sub(b,a)),x=norm(cross(y,[0,0,1]));if(Math.hypot(...x)<.1)x=[1,0,0];let z=cross(x,y),mid=lerp3(a,b,.5),len=Math.hypot(...sub(b,a));let m=new Float32Array([x[0]*width,x[1]*width,x[2]*width,0,y[0]*len,y[1]*len,y[2]*len,0,z[0]*width,z[1]*width,z[2]*width,0,...mid,1]);this.raw('cube',m,color,alpha);
    }
    world(p){
      return [p.x-CX,A.height(this.data.state,p),p.y-CZ];
    }
    project(p,r=this.canvas.getBoundingClientRect()){
      let q=M.point(this.camera.vp,p);return {
        x:(q[0]+1)*r.width/2,y:(1-q[1])*r.height/2,visible:q[2]>=-1&&q[2]<=1&&Math.abs(q[0])<1.05&&Math.abs(q[1])<1.12
      }
      ;
    }
    update(state,selected,mode,slot,tech){
      this.data={
        state,selected,mode,slot,tech
      }
      ;this.attackTiles=[];
      const actor=state.units[selected],w=actor&&A.CLASSES[actor.c][slot];
      if(actor&&!actor.hasAttacked&&(mode==='primary'||mode==='secondary')&&w&&['arc','cone','melee','mine'].includes(w.type))
        for(let y=0;y<A.H;y++)for(let x=0;x<A.W;x++)if(A.dist(actor,{x,y})<=w.range&&A.aim(state,actor,{x,y},slot).valid)this.attackTiles.push({x,y});
      this.range=state.units[selected]&&state.units[selected].team===state.team?A.moves(state,state.units[selected]):new Map();
    }
    minion(p,team,time){
      this.shape('sphere',p,[.42,.4,.42],'#424f56');this.shape('cube',[p[0],p[1]+.12,p[2]+.15],[.22,.08,.08],team?'#f79568':'#91f3cd');for(let side of [-1,1])this.shape('cylinder',[p[0]+side*.23,p[1]-.09,p[2]],[.18,.11,.18],'#788474',[0,0,PI/2]);
    }
    focusRing(p,color,size=.85){
      let v=this.world(p);this.shape('torus',[v[0],v[1]+.035,v[2]],[size,1,size],color);
    }
    routeLine(points,color,jump=false,dotted=false){
      for(let i=0;i<points.length-1;i++){
        let a=points[i],b=points[i+1],n=jump?20:4;for(let j=0;j<n;j++){
          if(dotted&&j%2)continue;let t=j/n,t2=(j+1)/n,p=lerp3(a,b,t),q=lerp3(a,b,t2);if(jump){
            p[1]+=Math.sin(PI*t)*1.25;q[1]+=Math.sin(PI*t2)*1.25;
          }
          this.segment(p,q,jump?.083:.069,color);
        }
      }
    }
    drawRoute(steps,color){
      const warp=steps.at(-1)?.warp,course=warp?steps.slice(0,-1):steps;
      const launch=course.findIndex(p=>p.ally!=null);
      const points=course.map((p,i)=>{
        const air=launch>=0&&i>launch?Math.sin(PI*(i-launch)/(course.length-1-launch))*2.2:0;
        return add(this.world(p),[0,.15+air,0])
      });
      if(launch>=0)this.focusRing(course[launch],'#60ffde',1.23);
      this.routeLine(points,color,false,launch>=0);
      if(warp)this.routeLine([points.at(-1),add(this.world(steps.at(-1)),[0,.28,0])],'#ffdf38',true,true)
    }
    canWarp(p,u){
      const exit=A.gateExit(this.data.state,p);
      if(!exit)return false;
      const other=A.at(this.data.state,exit.x,exit.y);
      return !other||other.id===u.id
    }
    picking(clientX,clientY){
      if(!this.data||!this.camera.vp)return null;let rect=this.canvas.getBoundingClientRect(),px=clientX-rect.left,py=clientY-rect.top,unit=rect.height/(2*this.camera.viewSize);
      let ndc=[px/rect.width*2-1,1-py/rect.height*2],start=M.point(this.camera.inverse,[...ndc,-1]),end=M.point(this.camera.inverse,[...ndc,1]),dir=sub(end,start),best=null;for(let h of [1.05,.5,0]){
        let t=(h-start[1])/dir[1],p=add(start,dir.map(v=>v*t)),x=Math.floor(p[0]+A.W/2),y=Math.floor(p[2]+A.H/2);if(t>=0&&A.inside(x,y)&&Math.abs(A.height(this.data.state,{
          x,y
        }
        )-h)<.01&&(!best||t<best.t))best={
          x,y,t
        }
        ;
      }
      // In Move mode the projected center of a legal landing takes priority
      // over a tall model in the row below it. The base always selects a unit.
      if(best&&A.at(this.data.state,best.x,best.y))return best;
      if(this.data.mode==='move'){
        // Elevated terrain can project over a lower row. On the map view,
        // prefer the exact center dot of a reachable tile at either level.
        let nearest=unit*.33,landing;
        for(const q of this.range.values()){
          const center=this.project(this.world(q),rect),delta=Math.hypot(center.x-px,center.y-py);
          if(center.visible&&delta<nearest){landing=q;nearest=delta}
        }
        if(landing)return {x:landing.x,y:landing.y}
      }
      for(let u of A.alive(this.data.state)){
        let p=this.project(add(this.world(u),[0,.7,0])),head=this.project(add(this.world(u),[0,1.34,0]));
        if(p.visible&&Math.min(Math.hypot(p.x-px,p.y-py),Math.hypot(head.x-px,head.y-py))<Math.max(10,unit*.43))return {
          x:u.x,y:u.y
        }
        ;
      }
      for(let y=0;y<A.H;y++)for(let x=0;x<A.W;x++){
        let tile=this.data.state.tiles[y][x];if(['half','full'].includes(tile)){
          let p=this.project(add(this.world({
            x,y
          }
          ),[0,tile==='half'?.4:1.1,0]));if(Math.hypot(p.x-px,p.y-py)<Math.min(29,unit*.39)&&this.data.mode!=='move')return {
            x,y
          }
          ;
        }
      }
      return best;
    }
    bind(){
      let c=this.canvas;c.addEventListener('contextmenu',e=>e.preventDefault());c.addEventListener('pointerdown',e=>{
        c.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{
          x:e.clientX,y:e.clientY
        }
        );this.pointer={
          x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,pan:e.shiftKey||e.button===2
        }
        ;if(this.pointers.size===2){
          let p=[...this.pointers.values()];this.pinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);this.pointer.moved=true;
        }
      }
      );c.addEventListener('pointermove',e=>{
        if(this.pointers.has(e.pointerId))this.pointers.set(e.pointerId,{
          x:e.clientX,y:e.clientY
        }
        );if(this.pointers.size===2){
          let p=[...this.pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);const mx=(p[0].x+p[1].x)/2,my=(p[0].y+p[1].y)/2;
          if(this.mid)this.camera.pan(mx-this.mid.x,my-this.mid.y);
          this.mid={x:mx,y:my};this.camera.zoom(1000*Math.log(Math.max(2,this.pinch)/Math.max(2,d)));this.pinch=d;return;
        }
        if(this.pointer&&this.pointers.has(e.pointerId)){
          let dx=e.clientX-this.pointer.x,dy=e.clientY-this.pointer.y;if(Math.hypot(e.clientX-this.pointer.startX,e.clientY-this.pointer.startY)>5)this.pointer.moved=true;if(this.pointer.moved){
            this.pointer.pan?this.camera.pan(dx,dy):this.camera.orbit(dx,dy);
          }
          this.pointer.x=e.clientX;this.pointer.y=e.clientY;
        }
        else{
          if(this.pinned||this.locked)return;let p=this.picking(e.clientX,e.clientY);if(p&&(this.hover?.x!==p.x||this.hover?.y!==p.y)){
            this.hover=p;this.callbacks.hover(p.x,p.y);
          }
          if(!p&&!this.pinned)this.hover=null;
        }
      }
      );c.addEventListener('pointerup',e=>{
        let p=this.pointer;if(p&&!p.moved&&this.pointers.size<2){
          let tile=this.picking(e.clientX,e.clientY);if(tile){this.hover=tile;this.callbacks.click(tile.x,tile.y)};
        }
        this.mid=null;this.pointers.delete(e.pointerId);this.pointer=null;
      }
      );c.addEventListener('pointercancel',()=>{
        this.pointers.clear();this.pointer=null;
      }
      );c.addEventListener('pointerleave',()=>{
        if(!this.pointer&&!this.pinned)this.hover=null;
      }
      );c.addEventListener('wheel',e=>{
        e.preventDefault();this.camera.zoom(e.deltaY);
      }
      ,{
        passive:false
      }
      );
    }
    text(label,p,color='#fff0b3'){
      let el=document.createElement('div');el.className='battle-pop';el.textContent=label;el.style.color=color;this.overlay.append(el);this.texts.push({
        el,p,start:performance.now(),life:1600
      }
      );
    }
    particles(p,color,count=14,force=1){
      for(let i=0;i<count;i++){
        let angle=i/count*PI*2;this.effects.push({
          type:'particle',p:[...p],velocity:[Math.sin(angle)*(.5+(i%3)*.4)*force,.9+(i%5)*.35,Math.cos(angle)*(.5+(i%4)*.25)*force],start:performance.now(),life:900+i%5*120,color,size:.045+(i%3)*.025
        }
        );
      }
    }
    play(result,before){
      let duration=result.kind==='move'?Math.min(2800,Math.max(900,result.path.length*150+(result.dashed?300:0))+(result.jump?340:0)+(result.path.some(p=>p.warp)?480:0)):result.critical?1800:result.kind==='turn'?900:1250;let focus=result.target?add(this.world(result.target),[0,.5,0]):this.world(this.data.state.units[result.id]||{
        x:4,y:3
      }
      );this.action={
        kind:result.kind,id:result.id,result,start:performance.now(),duration,jump:result.jump,dash:result.dashed,critical:result.critical,focus,before
      }

      ;if(result.kind==='attack'&&result.start&&result.target){
        const a=this.world(result.start),b=this.world(result.target),dist=Math.hypot(...sub(b,a));
        this.action.focus=add(lerp3(a,b,.53),[0,.63,0]);
        this.action.shotSize=clamp(dist*.51+1.02,2.3,6.5);
        const angle=Math.atan2(b[0]-a[0],b[2]-a[2])-1.91;
        this.action.angle=this.camera.want.yaw+Math.asin(Math.sin(angle-this.camera.want.yaw));
      }
      const eventPass=()=>{
      if(this.action?.result!==result)return;
      for(let e of result.events||[]){
        let p=this.world(e.end||e),pos=add(p,[0,.9,0]);if(e.type==='enrage'||e.type==='summon'||e.type==='lava'){
          this.text(e.type==='enrage'?'ENRAGED!':e.type==='summon'?'SUMMON!':'LAVA',add(pos,[0,.59,0]),'#ff9952');
          this.particles(pos,'#ff671a',17,.55);
          this.effects.push({type:'ring',p,color:'#ffe55a',life:630,start:performance.now()})
        }
        if(e.type==='death')this.text('KO!',add(pos,[0,.71,0]),'#ffdc43');
        if(e.type==='heal'){
          this.effects.push({type:'bloom',p,start:performance.now(),life:1260});
          this.particles(add(p,[0,.5,0]),'#abff73',18,.7);
        }
        if(e.type==='coverBreak'){
          this.tremors.set(A.key(e.x,e.y),performance.now());this.particles(add(p,[0,.45,0]),e.material==='half'?'#e0b57d':'#bfc8af',26,1.4);
        }
        else if(e.type==='coverHit')this.tremors.set(A.key(e.x,e.y),performance.now());else if(e.n>0&&e.id!==undefined&&e.type!=='shield')this.text(e.type==='heal'?'+'+e.n+' HP':'−'+e.n+' HP',pos,e.type==='heal'?'#bdff8a':'#fff3b9');if(e.type==='death')this.particles(add(p,[0,.4,0]),'#cee4b0',18,.7);if(e.type==='absorb'){
          this.text('BLOCK!',pos,'#8cfff1');this.particles(pos,'#ffe495',8);
        }
        if(['push','bounce','honey','burn','critical','warp'].includes(e.type))this.text(e.type==='critical'?'CRIT!':e.type.toUpperCase()+'!',add(pos,[0,.25,0]),e.type==='honey'?'#ffd169':'#fff0b3');if(e.type==='dash'||e.type==='impact'||e.type==='hammer'){
          this.effects.push({
            type:'burst',p:pos,color:'#ffe78c',start:performance.now(),life:650
          }
          );this.particles(pos,'#ffe783',18,1.2);this.camera.impact(.08);
        }
        if(e.type==='explosion'){
          this.particles(add(p,[0,.35,0]),'#fbc06c',30,1.6);this.effects.push({
            type:'ring',p:[...p],color:'#ffb16d',start:performance.now(),life:750
          }
          );this.camera.impact(.12);
        }
        if(e.type==='magnet')this.effects.push({
          type:'ring',p:[...p],color:'#c477f2',start:performance.now(),life:1100,magnet:true
        }
        );if(e.shield>0)this.particles(pos,'#ffde66',9,.78);if(e.type==='shield'||e.type==='heal')this.particles(pos,e.type==='heal'?'#b4ee81':'#ffe4a0',12,.5);if(e.type==='reaction'){
          this.effects.push({
            type:'tracer',a:add(this.world(e),[0,.8,0]),b:add(this.world(e.target),[0,.8,0]),color:'#ffedab',start:performance.now(),life:900
          }
          );
        }
      }

      };
      const impactDelay=result.trajectory==='arc'||result.trajectory==='mine'||result.trajectory==='sentry'?820:result.dashed?duration*.45:result.trajectory==='melee'?240:0;
      this.action.delay=impactDelay;
      if(impactDelay)setTimeout(eventPass,impactDelay);else eventPass();
      if(result.kind==='attack'&&['direct','cone'].includes(result.trajectory)){
        let origin=add(this.world(result.start),[0,.8,0]);this.particles(origin,'#e7e7ca',7,.4);if(this.data.state.units[result.id]?.c===2){
          this.text('✦',origin,'#ffffe4');this.texts.at(-1).el.style.fontSize='55px';
        }
      }
      if(result.jump){
        let ally=result.path.find(p=>p.ally!=null);if(ally)this.particles(add(this.world(ally),[0,.5,0]),this.data.state.units[result.id]?.c===1?'#ffd398':'#e6e2c0',12,.65);
      }
      return new Promise(resolve=>setTimeout(()=>{
        if(this.action?.result===result)this.action=null;if(result.jump||this.data.state.units[result.id]?.c===3)this.camera.impact(.075);resolve();
      }
      ,duration));
    }
    animatedPosition(u,time){
      let current=this.world(u),a=this.action;if(!a||a.kind==='move'&&!a.result.path.length)return current;let t=clamp((time-a.start)/a.duration,0,1);if(a.kind==='move'&&u.id===a.id){
        let points=[a.result.start,...a.result.path],progress=ease(t)*(points.length-1),i=Math.min(Math.floor(progress),points.length-2),f=progress-i,p=this.world(points[i]),q=this.world(points[i+1]);let v=lerp3(p,q,f);if(points[i+1].warp){
          v= f<.5?p:q;v[1]-=Math.sin(f*PI)*.5;
        }
        else if(points[i+1].jump){
          let j=points.findIndex(p=>p.ally!==null&&p.ally!==undefined);if(j<0)j=0;let flight=clamp((progress-j)/(points.length-1-j-(points.at(-1).warp?1:0)||1),0,1);v[1]+=Math.sin(flight*PI)*2.2;
        }
        else v[1]+=Math.abs(Math.sin(f*PI))*(u.c===1?.19:u.c===3?.01:u.c===4?.25:u.c===5?.135:.071);if(a.dash&&u.c===0)v[1]-=Math.sin(PI*t)*.16;return v;
      }
      let events=a.result.events.filter(e=>e.id===u.id&&e.start&&e.end&&['push','bounce','burnRun','pull'].includes(e.type));if(events.length){
        let event=events.at(-1),p=this.world(event.start),q=this.world(event.end),f=ease(clamp((t*a.duration-a.delay)/(a.duration-a.delay)*1.25,0,1));let points=[event.start,...event.path],v=lerp3(p,q,f);if(points.length>1){
          let progress=f*(points.length-1),i=Math.min(Math.floor(progress),points.length-2);v=lerp3(this.world(points[i]),this.world(points[i+1]),progress-i);
        }
        if(event.type==='bounce')v[1]+=Math.sin(PI*f)*2;if(event.type==='pull')v[1]+=Math.abs(Math.sin(f*PI*4))*.18;return v;
      }
      return current;
    }
    highlights(time){
      let {
        state:s,selected,mode,slot,tech
      }
      =this.data,u=s.units[selected];
      if(this.threat){
        for(let q of this.redTiles){
          let p=this.world(q);
          this.shape('cube',[p[0],p[1]+.04,p[2]],[.94,.02,.94],'#ff294f',null,M.identity(),.37);
        }
        this.focusRing(this.threat,'#ff1941',1.16);return
      }
      if(this.reveal){
        const path=[u,...this.reveal.path],exit=A.gateExit(s,this.reveal);
        if(exit&&this.canWarp(this.reveal,u))path.push({...exit,warp:true});
        this.drawRoute(path,'#ff3761');this.focusRing(path.at(-1),'#fff346',1.2);
        return
      }
      if(this.action?.kind==='move'){
        const {start,path}=this.action.result;
        this.drawRoute([start,...path],s.team?'#ff3459':'#fff46a');
      }
      if(!u||u.team!==s.team||s.winner!==null||this.action||this.locked)return;
      if(this.risks?.length){
        for(const tile of this.risks){
          const [x,h,z]=this.world(tile),slope=s.tiles[tile.y][tile.x]==='ramp'?(s.tiles[tile.y][tile.x+1]==='high'?1:-1):0;
          const y=slope?.619:h+.056;
          const color=tile.level==='multi'?'#e90062':tile.level==='cover'?'#ffb220':'#ff4232';
          const at=(a,b)=>[x+a,y+a*slope*1.04,z+b];
          const fill=mode==='move'&&this.range.has(A.key(tile.x,tile.y))?.14:.26;
          this.shape('cube',[x,y-.005,z],[slope?1.21:.84,.005,.84],color,[0,0,slope*.805],M.identity(),fill);
          for(const k of [-.42,.42]){
            this.segment(at(-.42,k),at(.42,k),.045,color);
            this.segment(at(k,-.42),at(k,.42),.045,color)
          }
          if(tile.level==='multi')this.segment(at(-.34,.32),at(.34,-.32),.049,color);
          if(tile.level==='cover')this.segment(at(-.22,.3),at(.22,.3),.068,color)
        }
      }
      if(!s.tickets)return;this.focusRing(u,'#ffdf28',1.28+Math.sin(time*.005)*.036);this.focusRing(u,u.team?'#ff1640':'#0987ff',.986);if(mode==='move'){
        for(let p of this.range.values()){
          const v=this.world(p),ramp=s.tiles[p.y][p.x]==='ramp',a=ramp?(s.tiles[p.y][p.x+1]==='high'?1:-1):0;
          const y=ramp?.58:v[1]+.027;
          this.shape('cube',[v[0],y,v[2]],[ramp?1.37:.947,.005,.947],p.jump?'#00cfbc':'#0862ff',[0,0,a*.805],M.identity(),p.jump?.43:.49);
          const at=(x,z)=>[v[0]+x,y+.009+a*x*1.04,v[2]+z];
          if(s.tiles[p.y][p.x]==='lava'){
            for(const j of [-1,1])this.segment(at(-.29,j*.32),at(.29,j*.32),.064,'#ff9511')
          }
          for(let [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
            const x=p.x+dx,z=p.y+dz;
            if(this.range.has(A.key(x,z))||x===u.x&&z===u.y)continue;
            const edge=f=>at(.48*dx+dz*f,.48*dz-dx*f);
            this.segment(edge(-.5),edge(.5),.053,p.jump?'#02cab2':'#0554ef');
            for(let f of [-.42,.06])this.segment(add(edge(f),[0,.013,0]),add(edge(f+.219),[0,.013,0]),.052,p.jump?'#93ffeb':'#4dcfff');
          }
          if(s.tiles[p.y][p.x]==='lava'){
            this.segment(at(-.11,-.15),at(.11,.15),.077,'#ffcd39');
            this.segment(at(-.11,.15),at(.11,-.15),.077,'#ffcd39')
          }
          else if(p.jump)this.shape('torus',at(0,0),[.21,.6,.21],'#abfff2');
          else this.shape('cylinder',at(0,0),[.082,.012,.082],'#bbecff');
        }
        let p=this.hover&&this.range.get(A.key(this.hover.x,this.hover.y));if(p){
          this.drawRoute([u,...p.path],p.jump?'#acffdf':'#fff164');this.focusRing(p,'#fff462');
          const k=s.pipes.findIndex(a=>A.man(a,p)===0);
          if(k>=0&&this.canWarp(p,u)){const exit=s.pipes[1-k];this.focusRing(exit,'#ffed69',1.08);this.routeLine([add(this.world(p),[0,.47,0]),add(this.world(exit),[0,.47,0])],'#ffe680',true,true)}

        }
      }
      if(mode==='move'&&!u.hasAttacked)for(let v of A.alive(s))if(v.team!==s.team&&A.aim(s,u,v).valid)this.focusRing(v,'#ff3535',.98);if(mode==='primary'||mode==='secondary'){
        for(let e of A.alive(s).filter(e=>e.team!==u.team)){
          let info=A.aim(s,u,e,slot);if(info.valid)this.focusRing(e,'#ff976d',.95);
        }
        for(let p of this.attackTiles||[]){let v=this.world(p);this.shape('cube',[v[0],v[1]+.02,v[2]],[.83,.012,.83],'#ff5549',[0,0,0],M.identity(),.34)}
        if(this.hover){
          let target=A.at(s,this.hover.x,this.hover.y)||this.hover,info=A.aim(s,u,target,slot);if(info.valid){
            let arc=['arc','mine'].includes(info.w.type),start=add(this.world(u),[0,.8,0]),end=add(this.world(target),[0,.12,0]);this.routeLine([start,end],arc?'#ffde85':'#fff2a8',arc,arc);if(['arc','melee'].includes(info.w.type)){
              for(let y=target.y-1;y<=target.y+1;y++)for(let x=target.x-1;x<=target.x+1;x++)if(A.inside(x,y)){
                let v=this.world({
                  x,y
                }
                );this.shape('cube',[v[0],v[1]+.02,v[2]],[.9,.012,.9],'#ff977b',[0,0,0],M.identity(),.23);
              }
            }
            if(info.w.type==='cone')for(let p of A.coneCells(s,u,target)){
              let v=this.world(p);this.shape('cube',[v[0],v[1]+.02,v[2]],[.9,.012,.9],'#ffbe6d',[0,0,0],M.identity(),.23);
            }
          }
        }
      }
      if(mode==='tech'){
        let k=A.CLASSES[u.c].techs[tech]?.kind;for(let t of A.alive(s)){
          if(k==='bloom'&&t.team===u.team&&A.dist(u,t)<=3)this.focusRing(t,'#65ffab',1.1);if(k==='heal'&&t.team===u.team&&A.dist(u,t)<=3&&t.hp<t.max)this.focusRing(t,'#d9ff93');if(k==='barrier'&&t.team===u.team&&A.man(u,t)<=1)this.focusRing(t,'#ffe18b');if(k==='magnet'&&t.team!==u.team&&A.dist(u,t)<=5)this.focusRing(t,'#d28cfb');
        }
      }
      
      if(this.hover&&['half','full'].includes(A.terrain(s,this.hover))){
        let h=A.height(s,this.hover),v=this.world(this.hover);this.shape('torus',[v[0],h+.08,v[2]],[1,1,1],'#ffca42')
      }
      if(this.hover)this.focusRing(this.hover,'#f9ffcf',.85);
    }
    billboards(time){
      let {
        state:s,selected,mode,slot
      }
      =this.data;
      const width=this.canvas.clientWidth,height=this.canvas.clientHeight,small=width<701||height<365;
      const unit=height/(2*this.camera.viewSize);
      const occupied=A.alive(s).map(u=>{
        const pos=this.animatedPosition(u,time),feet=this.project(pos);
        const head=this.project(add(pos,[0,u.boss?2.4:1.5,0]));
        return {x:feet.x,y:feet.y,w:unit*.86,h:feet.y-head.y+unit*.18,id:u.id}
      });
      const put=(el,p,w,h,id)=>{
        // Look beside a crowded unit before shifting a label over another face.
        const x0=clamp(p.x,w/2+2,width-w/2-2),y0=clamp(p.y,h+3,height-3);
        let x=x0,y=y0;
        const dx=w/2+unit*.55;
        for(const [sx,sy] of [[0,0],[-dx,h*.38],[dx,h*.38],[-dx,h],[dx,h],[0,-h-3],[0,-2*h-6]]){
          const a=x0+sx,b=y0+sy;
          if(a<w/2||a>width-w/2||b<h||b>height)continue;
          if(!occupied.some(r=>(id==null||r.id!==id)&&Math.abs(r.x-a)<(r.w+w)*.5+1&&b>r.y-r.h-1&&b-h<r.y+1)){
            x=a;y=b;break
          }
        }
        occupied.push({x,y,w,h});
        el.style.left=x+'px';el.style.top=y+'px';
        const shift=x0-x;
        el.style.setProperty('--leader',Math.round(Math.abs(shift))+'px');
        el.style.setProperty('--from',shift<0?'auto':'50%');
        el.style.setProperty('--to',shift<0?'50%':'auto');
      };
      for(const [id,node] of this.tags)if(!s.units[id])node.style.display='none';for(let u of s.units){
        let el=this.tags.get(u.id);if(!el){
          el=document.createElement('div');el.className='unit-tag';this.overlay.append(el);this.tags.set(u.id,el);
        }
        if(u.hp<=0){
          el.style.display='none';continue;
        }
        let pos=this.animatedPosition(u,time),p=this.project(add(pos,[0,u.minion?1.53:u.boss?2.97:u.c===4?2.39:u.c===2?2.05:1.98,0])),target=s.units[selected],aim=!this.locked&&(mode==='primary'||mode==='secondary')&&u.team!==s.team&&target?A.aim(s,target,u,slot):null;let statuses=[u.enraged?'RAGE':null,u.shield?'◈ 50%':null,u.charges?'⬡ '+u.charges:null,u.watch?'⌖':null,u.cloak?'◇':null,u.honeyActive||u.honeyPending?'HONEY':null,u.burn?'FIRE':null].filter(Boolean);el.style.display=p.visible?'':'none';if(!p.visible)continue;el.className='unit-tag '+(u.team?'coral':'blue')+(u.id===selected?' selected':'');let markup=(aim?'<b class="hit-badge '+(!aim.valid||aim.hit===0?'blocked':'')+'">'+(aim.frontal?'GUARD ':aim.flanked?'FLANKED ':aim.reason==='Out of range.'?'FAR ':!aim.valid||aim.hit===0?'BLOCKED ':'')+aim.hit+'%</b>':'')+'<span class="unit-status">'+statuses.join(' · ')+'</span><span class="tag-name">'+(u.team?'◆ ':'● ')+(u.boss&&!u.forge?'King ': '')+A.label(u)+(this.camera.now.size<5?"  "+u.hp:"")+'</span><span class="tag-hp"><i style="width:'+u.hp/u.max*100+'%"></i></span>';if(el._html!==markup||el._small!==small){
          el.innerHTML=markup;el._html=markup;el._small=small;
          el._w=el.offsetWidth;el._h=el.offsetHeight;
        }
        // At high pitches, anchor the tag just above the silhouette.
        p.y-=Math.max(0,Math.sin(this.camera.now.pitch)-.75)*unit*1.9;
        put(el,p,el._w,el._h,u.id)
      }
      this.gates??=s.pipes.map(()=>{
        const el=document.createElement('div');el.className='gate-tag';this.overlay.append(el);return el
      });
      const actor=s.units[selected],moving=this.action?.kind==='move',preview=mode==='move'&&(this.reveal||this.hover);
      const entry=moving?this.action.result.events.find(e=>e.type==='warp')?.start:preview&&this.range.has(A.key(preview.x,preview.y))?preview:null;
      for(const [i,p] of s.pipes.entries()){
        const el=this.gates[i],at=this.project(add(this.world(p),[0,.76,0]));
        const reach=this.range.has(A.key(p.x,p.y)),linked=entry&&A.gateExit(s,entry);
        const visible=at.visible&&(!A.at(s,p.x,p.y)||moving&&linked)&&!this.threat&&s.winner===null&&(linked||!this.action&&mode==='move'&&s.tickets&&!actor.hasMoved&&!this.locked);
        el.hidden=!visible;if(!visible)continue;
        const caption=linked?!A.man(entry,p)?'IN':(moving||this.canWarp(entry,actor))?'EXIT':'BLOCKED':(small?'⇄ ':'⇄ Tunnel ')+(i?'B':'A');
        el.className='gate-tag'+(linked||reach?' lit':'');
        if(el.textContent!==caption)el.textContent=caption;
        put(el,at,small?35:73,18)
      }
    }
    fx(time){
      let action=this.action;if(action?.kind==='attack'){
        let r=action.result,t=clamp((time-action.start)/900,0,1),a=add(this.world(r.start),[0,.8,0]),b=add(this.world(r.target),[0,.3,0]);if(r.trajectory==='arc'||r.trajectory==='mine'){
          let p=lerp3(a,b,ease(t));p[1]+=Math.sin(PI*t)*2.5;if(t<1){
            this.shape('sphere',p,[.22,.24,.22],'#535c49');this.shape('sphere',[p[0],p[1]+.12,p[2]],[.08,.12,.08],'#ffc46e');for(let i=1;i<4;i++){
              let v=lerp3(a,b,clamp(t-i*.06,0,1));v[1]+=Math.sin(PI*clamp(t-i*.06,0,1))*2.5;this.shape('sphere',v,[.11+i*.035,.11+i*.035,.11+i*.035],'#e3ddba',[0,0,0],M.identity(),.5-i*.1);
            }
          }
        }
        else if(['direct','cone'].includes(r.trajectory)&&t<.65){
          this.segment(a,b,r.trajectory==='direct'&&this.data.state.units[r.id].c===2?.055:.03,'#fff2ad',1-t);let burst=add(a,sub(b,a).map(v=>v*.08));this.shape('sphere',burst,[.35*(1-t),.25*(1-t),.3*(1-t)],'#fff4b5');if(t<.34)for(let j=0;j<9;j++){
            const rad=(.16+(j%3)*.11)*(1-t*2.5),theta=j*2.4;
            this.segment(burst,add(burst,[Math.cos(theta)*rad,Math.sin(theta)*rad,Math.sin(j)*rad]),.054,j%2?'#ffbc19':'#fff9ac',.98);
          }
          if(r.trajectory==='cone'){
            let cells=A.coneCells(this.data.state,this.data.state.units[r.id],r.target);for(let p of cells.filter((_,i)=>i%3===0))this.segment(a,add(this.world(p),[0,.5,0]),.025,'#ffe0a0',1-t);
          }
        }
        for(let e of r.events.filter(e=>e.type==='sentryMove')){
          let pts=[e.start,...e.path],v=t*(pts.length-1),i=Math.min(Math.floor(v),pts.length-2);if(pts.length>1&&t<1)this.minion(add(lerp3(this.world(pts[i]),this.world(pts[i+1]),v-i),[0,.25,0]),e.team,time);
        }
      }
      if(action?.kind==='turn'){
        let t=clamp((time-action.start)/900,0,1);for(let e of action.result.events.filter(e=>e.type==='sentryMove')){
          let pts=[e.start,...e.path],v=t*(pts.length-1),i=Math.min(Math.floor(v),pts.length-2);if(pts.length>1&&t<1)this.minion(add(lerp3(this.world(pts[i]),this.world(pts[i+1]),v-i),[0,.25,0]),e.team,time);
        }
      }
      if(action?.kind==='move'&&time-(action.lastDust||0)>85){
        action.lastDust=time;let u=this.data.state.units[action.id];if(u){
          let p=this.animatedPosition(u,time);this.particles(p,u.c===1?'#f3ceb0':'#d7d6a8',2,.2);if(u.c===3)this.camera.impact(.025);
        }
      }
      for(let f of this.effects){
        let t=(time-f.start)/1000;if(f.type==='particle'){
          let p=add(f.p,[f.velocity[0]*t,f.velocity[1]*t-2.8*t*t,f.velocity[2]*t]);this.shape('cube',p,[f.size,f.size,f.size],f.color,[t*5,t*3,t*4],M.identity(),clamp(1-t/(f.life/1000),0,1));
        }
        else if(f.type==='bloom'){
          const n=(time-f.start)/f.life;
          for(let j=0;j<3;j++)this.shape('torus',add(f.p,[0,.075+n*(j+1)*.49,0]),[1.25+.16*j,.84,1.25+.16*j],j===1?'#b6ff42':'#51ff95',null,M.identity(),1-n);
          for(let j=0;j<6;j++){
            const a=j*1.047+n*3,q=add(f.p,[.69*Math.cos(a),.35+((j*.341+n)%1)*1.86,.69*Math.sin(a)]);
            for(let k=0;k<2;k++)this.shape('rounded',q,k?[.08,.3,.076]:[.3,.08,.076],'#24ff8b',[0,this.camera.now.yaw,0],M.identity(),1-n)
          }
        }
        else if(f.type==='burst'){
          let n=(time-f.start)/f.life;for(let j=0;j<8;j++){
            let theta=j/8*PI*2,q=add(f.p,[Math.cos(theta)*(.15+n*.65),Math.sin(theta)*(.15+n*.65),0]);this.segment(f.p,q,.04*(1-n),f.color,1-n);
          }
        }
        else if(f.type==='ring'){
          let n=(time-f.start)/f.life,size=f.magnet?n*10:n*3;this.shape('torus',[f.p[0],f.p[1]+.08+(f.magnet?Math.sin(n*PI)*.5:0),f.p[2]],[size,1,size],f.color,[0,0,0],M.identity(),1-n);
        }
        else if(f.type==='tracer')this.segment(f.a,f.b,.025,f.color,clamp(1-t,0,1));
      }
      this.effects=this.effects.filter(f=>time-f.start<f.life);for(let t of this.texts){
        let age=(time-t.start)/t.life,p=this.project(add(t.p,[Math.sin(age*4)*.12,age*.85,0]));t.el.style.left=p.x+'px';t.el.style.top=p.y+'px';t.el.style.opacity=String(clamp((1-age)*2,0,1));t.el.style.transform='translate(-50%,-50%) scale('+(1+Math.sin(clamp(age*3,0,1)*PI)*.3)+')';if(age>1)t.el.remove();
      }
      this.texts=this.texts.filter(t=>time-t.start<t.life);
    }
    frame(time){
      if(document.hidden||time-this.last<21){requestAnimationFrame(t=>this.frame(t));return}let dt=Math.min((time-this.last)/1000,.1);this.last=time;if(this.data&&!document.body.classList.contains('lobby')){
        if(this.samples===undefined){this.samples=0;this.slow=0;this.detail=1.65}
        if(dt>.054)this.slow++;
        if(++this.samples>=48){
          if(this.slow>21)this.detail=Math.max(1,this.detail-.25);
          else if(this.slow<3)this.detail=Math.min(1.65,this.detail+.1);
          this.samples=this.slow=0
        }
        let rect=this.canvas.getBoundingClientRect(),dpr=Math.min(Math.max(1.15,devicePixelRatio),this.detail),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(this.canvas.width!==w||this.canvas.height!==h){
          this.canvas.width=w;this.canvas.height=h;
        }
        if(this.action?.kind==='move')this.action.focus=add(this.animatedPosition(this.data.state.units[this.action.id],time),[0,.55,0]);this.camera.screenHeight=rect.height;this.camera.update(dt,this.action,time,rect.width/rect.height);this.environment.render(this,time);this.material=7;this.highlights(time);this.material=5;for(let u of A.alive(this.data.state))this.characters.render(this,u,this.animatedPosition(u,time),time,this.action);this.material=0;for(let u of A.alive(this.data.state).filter(u=>u.shield||u.charges)){
          let p=this.animatedPosition(u,time),c=u.charges?'#93fff0':'#ffdf86';this.shape('dome',p,[1.15,2.8,1.15],c,[0,0,0],M.identity(),.15);this.shape('torus',[p[0],p[1]+.04,p[2]],[1.14,1,1.14],c);for(let j=0;j<3;j++)this.shape('torus',[p[0],p[1]+.22+j*.27,p[2]],[1-j*.17,1,1-j*.17],c,[0,time*.0002,0],M.identity(),.25);
        }
        this.material=7;this.fx(time);this.material=0;this.flush(time,w,h);this.billboards(time);
      }
      requestAnimationFrame(t=>this.frame(t));
    }
  }
  window.ArenaScene=ArenaScene;window.CameraController=CameraController;window.EnvironmentMeshGenerator=EnvironmentMeshGenerator;window.CharacterComponent=CharacterComponent;
}
)();
