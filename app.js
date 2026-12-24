'use strict';
/* ---------- 資料層（之後可換 Firebase） ---------- */
const Store={
  key:'zanying.v1',
  blank:()=>({ink:0,up:{atk:0,hp:0,def:0,dash:0},stars:{},char:'gakuto',devAll:false,mute:false,sound:true,tut:false,tut2:false,tut3:false,longIntro:0,shake:2,slow:true,
    weapon:'base',own:{base:true},clears:{},vol:100,lefty:false,btnSize:1,btnAlpha:1,pos:{},lite:false,nums:true,onehand:false,quickUlt:false,a2hs:false}),
  load(){try{return Object.assign(this.blank(),JSON.parse(localStorage.getItem(this.key))||{})}catch(e){return this.blank()}},
  save(d){try{localStorage.setItem(this.key,JSON.stringify(d))}catch(e){}}
};
let data=Store.load();
if(typeof data.shake==='boolean')data.shake=data.shake?2:0;
for(const k in data.stars)if(data.stars[k]&&!data.clears[k])data.clears[k]=1;

/* ---------- 設定 ---------- */
const CHARS={
  gakuto:{name:'學徒',tag:'木刀・均衡',dmg:10,cd:.42,range:62,speed:175,heavy:2.2,unlock:()=>true,cond:''},
  ronin:{name:'浪人',tag:'大太刀・穩',dmg:17,cd:.62,range:84,speed:155,heavy:2.4,unlock:()=>data.stars[2]>0||data.devAll,cond:'過第 2 關解鎖'},
  twin:{name:'雙燕',tag:'雙刀・連擊',unlock:()=>false,cond:'即將推出'},
  fox:{name:'狐面',tag:'居合・快',unlock:()=>false,cond:'即將推出'},
  oni:{name:'鬼薙',tag:'長柄・範圍',unlock:()=>false,cond:'即將推出'}
};
/* 武器：dmg/cd/range 是倍率，gauge 是每打中一下加的絕招條 */
const WEAPONS={
  base:{name:'本命刀',tag:'角色原本的刀・均衡',cost:0,dmg:1,cd:1,range:1,gauge:2,tier:0},
  nunchaku:{name:'雙節棍',tag:'甩棍繞身，打中爆星',cost:300,dmg:.68,cd:.62,range:.9,gauge:2,tier:1,art:'w_nstick',len:200,trail:['#c9962f','#7a5a1c']},
  dagger:{name:'雙短刀',tag:'超快十字斬，要貼身',cost:600,dmg:.62,cd:.54,range:.74,gauge:2,tier:2,art:'w_dagger',len:150,glow:'255,255,255'},
  spear:{name:'長槍',tag:'突刺貫穿，打得最遠',cost:900,dmg:.98,cd:1,range:1.55,gauge:2.2,tier:3,art:'w_spear',len:310,glow:'255,186,70'},
  odachi:{name:'大太刀',tag:'紅光重斬，劈裂地面',cost:1400,dmg:1.75,cd:1.42,range:1.25,gauge:3,tier:4,art:'w_odachi',len:350,glow:'255,60,40'},
  moon:{name:'月影刀',tag:'藍月之刃，放出月牙劍氣',cost:2200,dmg:1.35,cd:.95,range:1.35,gauge:3,tier:5,art:'w_moon',len:310,glow:'80,165,255',trail:['#4f9dff','#1c3f8f']}
};
const SOON_WEAPONS=['弓','鐮刀'];
const owns=k=>!!data.own[k]||data.devAll;
const weaponNow=()=>owns(data.weapon)?data.weapon:'base';
const reachOf=(char,w)=>CHARS[char].range*WEAPONS[w].range;
const LEVELS={
  1:{name:'木樁王',hp:470,boss:'stake',radius:40,y:420,first:1.5,hint:'紅圈快滿時閃開',tip:['紅圈落下的瞬間閃開，就是「見切」','剛剛的你回來了，一起打！','分身越多越快。撐住','最後一次，全力輸出']},
  2:{name:'盾衛',hp:410,boss:'guard',radius:36,y:400,first:1.7,hint:'正面打不穿，繞背或見切',tip:['正面會被擋。見切他的重擊，盾就打開','他會盯住分身，你繞到背後！','再多一個夾擊他','最後一次，從背後打']},
  3:{name:'雙鎖門',hp:550,boss:'gate',radius:42,y:400,first:1.8,hint:'左右兩個鎖輪流打，傷害加倍',tip:['先打一邊的鎖，記住自己打哪邊','分身在打一邊，你去打另一邊！','兩邊一起打＝共鳴，傷害加倍','最後一次，守住另一個鎖']},
  4:{name:'衝撞獸',hp:600,boss:'beast',radius:42,y:400,first:1.4,hint:'閃開衝撞，牠暈了就猛打',tip:['看到紅色直線就往旁邊閃','牠衝完會暈，暈的時候傷害 ×1.5','讓分身當誘餌','最後一次，趁暈打爆']},
  5:{name:'鏡王',hp:720,boss:'mirror',radius:36,y:390,first:1.6,hint:'紅圈會成對出現',tip:['他的招式是成對的，兩邊都要看','分身幫你分散他的注意','血剩一半他會變快','鏡中人，就是最後的你']}
};
const NLV=5;
const DIFF=[{k:'',name:'普通',hp:1,rate:1,warn:1,dmg:34,mult:1},{k:'h',name:'困難',hp:1.5,rate:.88,warn:.9,dmg:45,mult:2},{k:'s',name:'修羅',hp:2.1,rate:.76,warn:.8,dmg:50,mult:3}];
const BASE=[0,100,150,200,250,300];
const skey=(n,d)=>d?n+DIFF[d].k:String(n);
const starsOf=(n,d)=>data.stars[skey(n,d)]||0;
const openStage=(n,d)=>data.devAll||(d===0?n===1||starsOf(n-1,0)>0:starsOf(n,d-1)>0);
const rateOf=c=>c===0?1:c===1?.2:.1;
const rewardOf=(n,d)=>Math.round(BASE[n]*DIFF[d].mult*rateOf(data.clears[skey(n,d)]||0));
function nextGoal(){for(let d=0;d<3;d++)for(let n=1;n<=NLV;n++)if(!starsOf(n,d))return{n,d};return null}
function unlocks(n,d){
  if(d===0)return[n<NLV?`第 ${n+1} 關`:null,n===2?'角色「浪人」':null,'本關困難'].filter(Boolean).join('、');
  return d===1?'本關修羅':'修羅的榮耀';
}
const UPS={atk:['刀力','攻擊 +5%',10],hp:['體魄','血量 +1 格',5],def:['護身','受傷 -6%',5],dash:['身法','閃避冷卻 -0.1 秒',5]};
const COSTS={atk:[50,80,110,150,200,250,300,360,420,500],hp:[80,140,220,320,450],def:[80,140,220,320,450],dash:[80,140,220,320,450]};
const costOf=k=>COSTS[k][data.up[k]];
const canUp=()=>Object.keys(UPS).some(k=>data.up[k]<UPS[k][2]&&data.ink>=costOf(k));
const canArm=()=>Object.entries(WEAPONS).some(([k,w])=>!data.own[k]&&data.ink>=w.cost);
const atkMul=()=>1+.05*data.up.atk;
const ROUND=10,ROUNDS=4,DT=1/60,W=450,H=800;
let VH=800,OY=0,PT=0;   /* 實際畫面高度、遊戲區往下的偏移、上方留白 */
const BOUND={x0:34,x1:416,y0:285,y1:625};


/* ---------- 圖片 ---------- */
const PARTS={"w_nstick":[-20.0,-11.2,138.8,23.8],"w_moon":[-62.5,-72.5,360.0,87.5],"t_post":[-77.5,-353.8,155.0,380.0],"t_door":[-7.5,-262.5,136.2,263.8],"t_lintel":[-236.2,-86.2,472.5,117.5],"q_body":[-228.8,-253.8,391.2,221.2],"q_head":[-145.0,-262.5,290.0,306.2],"q_leg":[-37.5,-11.2,77.5,121.2],"w_odachi":[-81.2,-55.0,406.2,78.8],"w_dagger":[-33.8,-23.8,158.8,42.5],"w_spear":[-160.0,-18.8,486.2,70.0],"leg":[-37.5,-7.5,97.5,215.0],"arm":[-21.2,-8.8,60.0,116.2],"g_torso":[-60.0,-138.8,117.5,145.0],"r_torso":[-60.0,-138.8,117.5,145.0],"g_head":[-48.8,-106.2,95.0,110.0],"r_head":[-131.2,-127.5,261.2,146.2],"r_cape":[-171.2,-8.8,198.8,288.8],"w_bokken":[-51.2,-25.0,256.2,37.5],"w_katana":[-53.8,-37.5,303.8,58.8],"b_leg":[-48.8,-7.5,128.8,215.0],"b_torso":[-151.2,-235.0,302.5,241.2],"b_head":[-115.0,-170.0,227.5,183.8],"b_arm":[-28.8,-16.2,96.2,181.2],"b_shield":[-110.0,-133.8,220.0,293.8],"s_body":[-87.5,-412.5,175.0,413.8],"s_post":[-26.2,-228.8,52.5,230.0],"s_bar":[-208.8,-40.0,417.5,82.5]};
const META={gakuto:[200,362,88,357],ronin:[296,379,190,374],fox:[404,399,180,395],twin:[391,384,197,367],oni:[348,414,158,410]};
const IMG={},TINT={},SIL={};
function load(key,src){return new Promise(res=>{const i=new Image();i.onload=()=>{IMG[key]=i;res()};i.onerror=res;i.src=src})}
function tint(k){const i=IMG[k];if(!i)return;const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(120,132,160,.74)';g.fillRect(0,0,c.width,c.height);TINT[k]=c;
  const d=document.createElement('canvas');d.width=i.width;d.height=i.height;const h=d.getContext('2d');h.drawImage(i,0,0);h.globalCompositeOperation='source-atop';h.fillStyle='#100c0b';h.fillRect(0,0,d.width,d.height);SIL[k]=d}
const loading=Promise.all([...Object.keys(PARTS).map(k=>load(k,`img/p/${k}.png`)),...Object.keys(META).map(k=>load(k,`img/${k}.png`)),load('bg','img/bg.jpg'),load('bg1','img/bg1.jpg'),load('bg2','img/bg2.jpg'),load('bg3','img/bg3.jpg'),load('bg4','img/bg4.jpg'),load('bg5','img/bg5.jpg'),load('dojo','img/dojo.jpg'),load('enso','img/enso.png')]).then(()=>Object.keys(PARTS).forEach(tint));

/* ---------- 聲音：每個事件由幾層音效疊起來 [素材, 音量, 速度, 延遲秒] ---------- */
const MIX={
  swing:[['slice',.45,1.15],['cloth',.5,1.5]], heavy:[['draw',.5,.85],['slice',.8,.8,.08],['cloth',.6,1]],
  hit:[['punchm',.7,1],['chop',.45,1.1]], bighit:[['punch',1,.85],['plate',.55,.9],['wood',.6,.8]],
  block:[['metal',.6,1.1]], break:[['glassh',.7,.8],['plate',.8,.7]],
  dash:[['cloth',.9,1.7]], perfect:[['glass',.7,1.2],['bell',.25,2,.02]],
  hurt:[['punch',1,.7],['soft',.9,.8]], slam:[['soft',.9,.6],['wood',.7,.6]],
  rewind:[['flip',.8,.6],['flip',.7,.7,.18],['flip',.6,.85,.34],['flip',.5,1,.48]],
  kill:[['draw',.7,.9],['slice',.9,.7,.12],['bell',.7,.6,1.45],['plate',.9,.6,1.45]],
  charge:[['draw',.45,.55],['cloth',.5,.7]], ready:[['glass',.8,1.5],['bell',.35,2.2]],
  nun:[['cloth',.7,1.9],['wood',.45,1.5,.05]], wave:[['glass',.35,1.6],['slice',.5,.75]], charge2:[['soft',.9,.5],['cloth',.9,.6]], seal:[['bell',.3,1.7],['metal',.3,1.4]],
  h_nunchaku:[['wood',.9,1.25],['punchm',.6,1.3]], h_dagger:[['slice',.6,1.7],['chop',.5,1.6,.05],['slice',.5,1.9,.1]], h_spear:[['metal',.7,1.3],['slice',.5,.9]], h_odachi:[['punch',1,.6],['wood',.9,.5,.04],['soft',.9,.45]], h_moon:[['glassh',.55,1.15],['bell',.45,1.6]],
  crit:[['plate',.55,1.3],['punch',.8,1.05]], down:[['glassh',.8,.6],['wood',1,.45,.05],['punch',1,.5]], rage:[['bell',.8,.45],['soft',1,.5,.1]],
  cleave:[['slice',1,.6],['draw',.6,1.1],['punch',.7,.55,.06]],
  stamp:[['plank',.8,.9]], tap:[['click',.5,1]],
  win:[['bell',.8,1],['bell',.55,1.25,.22],['bell',.55,1.5,.44]], lose:[['bell',.8,.5],['bell',.6,.42,.5]]
};
let AC=null,master=null;const BUF={},lastPlay={};
function audio(){
  if(AC){if(AC.state!=='running')AC.resume().catch(()=>{});return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C||typeof SND==='undefined')return;
  AC=new C();const comp=AC.createDynamicsCompressor();comp.connect(AC.destination);master=AC.createGain();master.gain.value=.8*data.vol/100;master.connect(comp);
  for(const k in SND){BUF[k]=[];SND[k].forEach((b64,i)=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)u[j]=bin.charCodeAt(j);AC.decodeAudioData(u.buffer,b=>{BUF[k][i]=b},()=>{})})}
}
for(const ev of ['pointerdown','keydown','touchend'])addEventListener(ev,audio,true);
function sfx(name){
  if(!AC||!data.sound||AC.state!=='running'||document.hidden)return;
  const now=AC.currentTime;if(now-(lastPlay[name]??-1)<.05)return;lastPlay[name]=now;
  for(const [k,vol,rate,delay] of MIX[name]||[]){
    const list=(BUF[k]||[]).filter(Boolean);if(!list.length)continue;
    const s=AC.createBufferSource(),g=AC.createGain();s.buffer=list[Math.random()*list.length|0];
    s.playbackRate.value=rate*(name==='win'||name==='lose'?1:.95+Math.random()*.1);g.gain.value=vol;
    s.connect(g);g.connect(master);s.start(now+(delay||0));
  }
}

/* ---------- 角色骨架 ---------- */
const cv=document.getElementById('cv'),x=cv.getContext('2d');
const ov=document.getElementById('ov'),o2=ov.getContext('2d');
const lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),D=Math.PI/180;
let SILMODE=false;
function part(name,px,py,rot=0,{g=false,sx=1,sy=1}={}){
  const im=(SILMODE?SIL:g?TINT:IMG)[name];if(!im)return;const [ox,oy,w,h]=PARTS[name];
  x.save();x.translate(px,py);x.rotate(rot);x.scale(sx,sy);x.drawImage(im,ox,oy,w,h);x.restore();
}
/* [手臂角度, 刀角度, 身體傾斜] */
const SWING={1:[[-168,-135,-6],[-52,42,15]],2:[[14,125,10],[-132,-72,-8]],3:[[62,182,-10],[-96,-4,18]],4:[[-196,-175,-14],[-30,66,26]]};
function poseFor(s){
  const t=s.t,br=Math.sin(t*2.6+(s.seed||0));
  if(s.u)return ultPose(s.u.c,s.u.t,br);
  let p={armF:-28+br*3,wp:-50+br*4,armB:12-br*3,lean:br*.8,legF:-9,legB:9,crouch:2+br*2,hop:0,head:br*1.6};
  if(s.moving){const w=Math.sin(t*15+(s.seed||0));p={armF:38+w*8,wp:158,armB:-w*40,lean:13,legF:w*40,legB:-w*40,crouch:8,hop:Math.abs(Math.cos(t*15+(s.seed||0)))*14,head:0}}
  if(s.charge>0){const q=Math.min(1,s.charge),j=q>=1?Math.sin(t*50)*2:0;p={armF:-28-168*ease(q),wp:-50-125*ease(q)+j,armB:12+30*q,lean:-12*q,legF:-30*q,legB:30*q,crouch:40*q,hop:0,head:0}}
  if(s.dash){p={armF:42,wp:170,armB:55,lean:34,legF:-62,legB:52,crouch:22,hop:20,head:4}}
  if(s.atk!=null){
    const set=s.w==='spear'?THRUST:SWING,q=s.atk,[a,b]=set[s.kind]||set[1],rest=[p.armF,p.wp,p.lean,0];
    let v;if(q<.16)v=rest.map((r,i)=>lerp(r,a[i],ease(q/.16)));
    else if(q<.42){const k=1-Math.pow(1-(q-.16)/.26,3);v=a.map((r,i)=>lerp(r,b[i],k))}
    else if(q<.66)v=b;else v=b.map((r,i)=>lerp(r,rest[i],ease((q-.66)/.34)));
    const m=Math.sin(Math.min(1,q/.7)*Math.PI);
    if(s.w==='nunchaku'){const d=s.kind===2?-1:1,spin=-150+d*ease(Math.min(1,q/.75))*900;v=[-70+Math.sin(spin*D)*(q<.75?65:20),spin,v[2]*.6];p.wb=spin-d*(q<.75?75:10)}
    p={...p,armF:v[0],wp:v[1],lean:v[2],ext:v[3]||0,legF:-30*m-9,legB:28*m+9,crouch:22*m,hop:s.kind===4?Math.sin(Math.min(1,q/.5)*Math.PI)*70:0,armB:40*m+12};
  }
  if(s.hurt>0){p={...p,lean:-24,head:-8,armF:30,wp:100,armB:-50,crouch:14}}
  if(s.kneel){p={armF:4,wp:80,armB:10,lean:17+br*1.4,legF:-34,legB:32,crouch:58,hop:0,head:24}}
  if(s.raise){p={armF:-162+br*3,wp:-92,armB:20,lean:-4,legF:-14,legB:14,crouch:0,hop:0,head:-4}}
  return p;
}
/* 長槍：[手臂, 槍角度, 身體傾斜, 往前送] 拉弓→刺出 */
const THRUST={1:[[52,-4,-8,-30],[-92,2,14,70]],2:[[40,-18,-6,-20],[-104,-12,12,80]],3:[[58,10,-10,-40],[-86,8,20,100]],4:[[70,0,-16,-60],[-96,0,28,140]]};
const ULTSEQ={gakuto:{dur:1.15,dash:.34,land:.46,hit:.9},ronin:{dur:1.2,dash:.28,land:.82,hit:.84}};
/* 絕招時身體怎麼動，只看進行到第幾秒，分身重播才會一模一樣 */
function ultPose(char,t,br){
  const k=(a,b)=>clamp((t-a)/(b-a),0,1),mix=(A,B,q)=>Object.fromEntries(Object.keys(A).map(n=>[n,lerp(A[n],B[n],q)]));
  const base={armF:-28,wp:-50,armB:12,lean:0,legF:-9,legB:9,crouch:2,hop:0,head:br,ext:0};
  const iai={armF:34,wp:150,armB:-20,lean:30,legF:-52,legB:46,crouch:70,hop:0,head:14,ext:0};
  if(char==='gakuto'){
    const fly={armF:-112,wp:4,armB:70,lean:40,legF:-70,legB:60,crouch:40,hop:24,head:6,ext:0};
    const after={armF:-62,wp:34,armB:30,lean:18,legF:-48,legB:42,crouch:46,hop:0,head:16,ext:0};
    const sheath={armF:18,wp:148,armB:-8,lean:6,legF:-20,legB:18,crouch:16,hop:0,head:22,ext:0};
    if(t<.34)return mix(base,iai,ease(k(0,.2)));
    if(t<.46)return fly;
    if(t<.9)return mix(after,sheath,ease(k(.6,.88)));
    return mix(sheath,base,ease(k(.95,1.15)));
  }
  if(t<.82){
    const up=Math.sin(k(0,.82)*Math.PI*.55),spin=(t-.2)*22;
    if(t<.68)return{armF:t<.2?-60:-90+Math.sin(spin)*110,wp:t<.2?-110:(spin*57)%360,armB:60+Math.cos(spin)*50,lean:Math.sin(spin)*14,legF:-48,legB:30,crouch:34,hop:up*190,head:0,ext:0};
    const q=ease(k(.68,.82));return{armF:lerp(-196,-30,q),wp:lerp(-175,66,q),armB:30,lean:lerp(-16,30,q),legF:-40,legB:34,crouch:lerp(20,60,q),hop:lerp(190,0,q),head:0,ext:0};
  }
  const land={armF:-30,wp:66,armB:44,lean:28,legF:-46,legB:40,crouch:62,hop:0,head:14,ext:0};
  return mix(land,base,ease(k(1,1.2)));
}
const ribbons=new Map();
function ribbon(key,ax,ay,dir,n,len,color,w,alpha,dt,t){
  let r=ribbons.get(key);
  if(!r||Math.hypot(r[0].x-ax,r[0].y-ay)>120){r=Array.from({length:n},(_,i)=>({x:ax-dir*i*len,y:ay}));ribbons.set(key,r)}
  r[0]={x:ax,y:ay};
  for(let i=1;i<n;i++){
    const p=r[i],q=r[i-1];
    p.x+=(-dir*95+Math.sin(t*7+i*.9)*30)*dt;p.y+=(55+Math.sin(t*9+i*1.3)*75)*dt;
    const d=Math.hypot(p.x-q.x,p.y-q.y)||1;p.x=q.x+(p.x-q.x)/d*len;p.y=q.y+(p.y-q.y)/d*len;
  }
  x.save();x.globalAlpha=alpha;x.strokeStyle=color;x.lineCap='round';
  for(let i=1;i<n;i++){x.lineWidth=Math.max(1,w*(1-i/n));x.beginPath();x.moveTo(r[i-1].x,r[i-1].y);x.lineTo(r[i].x,r[i].y);x.stroke()}
  x.restore();
}
/* 高級武器的光：越貴越亮 */
function bladeGlow(bx,by,a,W_,t){
  const L=W_.len-30,c=Math.cos(a),sn=Math.sin(a),pulse=.85+.15*Math.sin(t*5);
  x.save();x.lineCap='round';
  for(let i=0;i<3;i++){x.strokeStyle=`rgba(${W_.glow},${(.09+i*.06)*pulse*(.5+W_.tier*.12)})`;x.lineWidth=(70-i*22)*(.5+W_.tier*.12);x.beginPath();x.moveTo(bx+c*40,by+sn*40);x.lineTo(bx+c*L,by+sn*L);x.stroke()}
  if(W_.tier>=4&&!data.lite)for(let i=0;i<6;i++){const q=(t*(.7+i*.09)+i/6)%1,d=50+i*(L-60)/6;x.fillStyle=`rgba(${W_.glow},${1-q})`;x.beginPath();x.arc(bx+c*d+Math.sin(i*4+t*3)*14,by+sn*d-q*70,(1-q)*9+2,0,7);x.fill()}
  x.restore();
}
const trails=new Map();
function swordTrail(key,tip,mid,active,color,alpha,dt){
  let a=trails.get(key);if(!a){a=[];trails.set(key,a)}
  for(const p of a)p.age+=dt;
  if(active)a.push({t:tip,m:mid,age:0});
  while(a.length&&(a[0].age>.16||Math.hypot(a[0].t[0]-tip[0],a[0].t[1]-tip[1])>520))a.shift();
  if(a.length<2)return;
  x.save();
  for(let i=1;i<a.length;i++){
    const p=a[i-1],q=a[i],f=Math.max(0,1-q.age/.16)*alpha;
    const quad=(k,col,al)=>{x.globalAlpha=al;x.fillStyle=col;x.beginPath();x.moveTo(p.t[0],p.t[1]);x.lineTo(q.t[0],q.t[1]);
      x.lineTo(lerp(q.t[0],q.m[0],k),lerp(q.t[1],q.m[1],k));x.lineTo(lerp(p.t[0],p.m[0],k),lerp(p.t[1],p.m[1],k));x.fill()};
    quad(1,color,f*.55);quad(.55,color,f*.8);quad(.16,'#fffaf0',f);
    x.globalAlpha=f;x.strokeStyle='#181514';x.lineWidth=2.5;x.beginPath();x.moveTo(p.t[0],p.t[1]);x.lineTo(q.t[0],q.t[1]);x.stroke();
  }
  x.restore();
}
function drawHero(char,px,py,s,dir,pose,{ghost=false,alpha=1,key='h',dt=.016,t=0,swinging=false,trail=true,w='base'}={}){
  const g=ghost,ro=char==='ronin',o={g},W_=WEAPONS[w]||WEAPONS.base,blade=W_.art||(ro?'w_katana':'w_bokken'),hip=-205+pose.crouch,ls=(205-pose.crouch)/205,py2=py-pose.hop*s;
  const an=pose.lean*D,c=Math.cos(an),sn=Math.sin(an);
  const world=(fx,fy)=>{const rx=fx*c-(fy+205)*sn,ry=fx*sn+(fy+205)*c+hip;return[px+dir*rx*s,py2+ry*s]};
  /* 飄帶 */
  const [ax,ay]=world(ro?-14:-34,ro?-322:-394+pose.head);
  ribbon(key,ax,ay,dir,ro?9:8,ro?11:9,SILMODE?'#100c0b':g?'#7d89a5':ro?'#2e5c70':'#e8dec8',(ro?26:17)*s*2.2,alpha,dt,t);
  x.save();x.globalAlpha=alpha;x.translate(px,py2);x.scale(dir*s,s);
  const arm=(sx,sy,a,front)=>{
    const hx=sx-Math.sin(a*D)*92,hy=sy+Math.cos(a*D)*92,e=pose.ext||0,wa=pose.wp*D;
    if(front){
      const bx=hx+Math.cos(wa)*e,by=hy+Math.sin(wa)*e;
      if(W_.glow&&!SILMODE&&!g)bladeGlow(bx,by,wa,W_,t);
      part(blade,bx,by,wa,o);
      if(w==='nunchaku'){
        /* 鐵鍊＋另一根棍 */
        const ex=bx+Math.cos(wa)*104,ey=by+Math.sin(wa)*104,wb=(pose.wb??96+Math.sin(t*3)*7)*D,cx=ex+Math.cos(wb)*44,cy=ey+Math.sin(wb)*44;
        x.strokeStyle=SILMODE?'#100c0b':g?'#59627a':'#2c2624';x.lineWidth=7;x.setLineDash([9,5]);x.beginPath();x.moveTo(ex,ey);x.quadraticCurveTo((ex+cx)/2+10,(ey+cy)/2+14,cx,cy);x.stroke();x.setLineDash([]);
        part(blade,cx,cy,wb,o);
      }
    }
    else if(w==='dagger')part(blade,hx,hy,(a+118)*D,o);
    part('arm',sx,sy,a*D,o);
  };
  if(trail&&!SILMODE){
    const hx=28-Math.sin(pose.armF*D)*92,hy=-316+Math.cos(pose.armF*D)*92,wa=pose.wp*D;
    const at=L=>world(hx+Math.cos(wa)*L,hy+Math.sin(wa)*L);
    swordTrail(key,at(W_.len||(ro?330:290)),at(w==='spear'?210:w==='dagger'?40:w==='nunchaku'?90:70),swinging,g?'#59627a':W_.trail?W_.trail[0]:'#be2c22',g?.6:1,dt);
  }
  const upper=fn=>{x.save();x.translate(0,hip);x.rotate(an);x.translate(0,205);fn();x.restore()};
  upper(()=>{if(ro)part('r_cape',0,-325,(pose.lean*.6+Math.sin(t*3)*2+(Math.abs(pose.legF)>30?16:0))*D,o);arm(-26,-316,pose.armB,false)});
  part('leg',-22,hip,pose.legB*D,{g,sy:ls,sx:-1});
  part('leg',22,hip,pose.legF*D,{g,sy:ls});
  upper(()=>{part(ro?'r_torso':'g_torso',0,-205,0,o);part(ro?'r_head':'g_head',2,-338+pose.head,pose.head*.6*D,o);arm(28,-316,pose.armF,true)});
  x.restore();
}

/* ---------- 特效 ---------- */
const particles=[],motes=[];
const decal=document.createElement('canvas');decal.width=900;decal.height=1600;const dg=decal.getContext('2d');
let inked=false;
function clearDecal(){dg.clearRect(0,0,900,1600);inked=false}
function paint(px,py,a,big,red){
  inked=true;
  dg.save();dg.scale(2,2);dg.fillStyle=red?'rgba(190,44,34,.5)':'rgba(24,21,20,.42)';
  const n=big?46:14;
  for(let i=0;i<n;i++){const d=Math.random()**1.6*(big?120:66),an=a+(Math.random()-.5)*(big?.9:1.3),r=(1-d/(big?130:74))*(big?9:5)*Math.random()+.8;
    dg.beginPath();dg.ellipse(px+Math.cos(an)*d,py+Math.sin(an)*d*.7,r*1.7,r,an,0,7);dg.fill()}
  if(big){dg.strokeStyle=dg.fillStyle;dg.lineCap='round';for(let i=0;i<5;i++){dg.lineWidth=2+Math.random()*7;const an=a+(i-2)*.16;dg.beginPath();dg.moveTo(px,py);dg.lineTo(px+Math.cos(an)*(80+Math.random()*90),py+Math.sin(an)*(56+Math.random()*60));dg.stroke()}}
  dg.restore();
}
let slowT=0;
let shake=0,zoom=0,time=0;
const LIFE={cleave:.62,arc:.26,hit:.42,num:.7,text:.9,slam:.45,poof:.55,hurt:.4,dust:.4,ring:.45,rise:.7,spark:.6,flash:.22,cut:.3,shard:1.1,perfect:.9,crack:1.4,edge:.9,speed:.3};
function add(f){
  if(f.k==='num'&&!data.nums)return;
  if(data.lite&&(f.k==='spark'||f.k==='shard')&&Math.random()<.65)return;
  particles.push({...f,age:-(f.delay||0),life:LIFE[f.k],seed:Math.random()*9});
}
LIFE.pow=.34;LIFE.flurry=.5;LIFE.lance=.34;LIFE.bigarc=.34;LIFE.erupt=.7;LIFE.moonslash=.55;LIFE.moonhit=.55;LIFE.banner=1.1;
LIFE.ultline=.7;LIFE.pierce=.24;LIFE.burst=.6;LIFE.nunring=.3;LIFE.wave=.34;LIFE.stars=.5;LIFE.cleft=.8;LIFE.charge=.4;
function spawn(list){
  for(const f of list){
    if(f.k==='arc'){
      const d=f.heavy?.1:.05,h=f.hero;
      if(f.w==='spear'){add({...f,k:'pierce',delay:d});add({...f,k:'lance',delay:d})}
      else if(f.w==='nunchaku'){add({...f,k:'nunring',delay:d});add({...f,k:'nunring',kind:f.kind===2?1:2,r:f.r*.7,delay:d+.07});sfx('nun')}
      else if(f.w==='dagger'){add({...f,r:f.r*.8,delay:.03});add({...f,kind:f.kind===2?1:2,r:f.r*.66,delay:.09})}
      else if(f.w==='odachi'){add({...f,k:'bigarc',delay:f.heavy?.1:.06})}
      else if(f.w==='moon'){add({...f,delay:.04});add({...f,k:'moonslash',delay:.07});sfx('wave')}
      else add({...f,delay:f.heavy?.1:.045});
    }else if(!['ult','ulthit','whirl','chargefx','sealfx','hit','down','rage'].includes(f.k))add(f);
    if(f.k==='chargefx'){sfx('charge2');for(let i=1;i<=6;i++)add({k:'dust',x:lerp(f.x,f.x1,i/6),y:lerp(f.y,f.y1,i/6),delay:i*.03});shake=Math.max(shake,8)}
    if(f.k==='sealfx')sfx('seal');
    if(f.k==='down'){sfx('down');shake=22;zoom=Math.max(zoom,.12);add({k:'flash'});add({k:'crack',x:f.x,y:f.y+16});add({k:'ring',x:f.x,y:f.y-40,r:150});add({k:'burst',x:f.x,y:f.y-50});add({k:'banner',s:'架勢崩潰',x:225,y:272,size:34,bg:'#181514'})}
    if(f.k==='rage'){sfx('rage');shake=16;add({k:'edge'});add({k:'ring',x:f.x,y:f.y-40,r:190,col:'#d8321f'});add({k:'banner',s:'暴怒',x:225,y:272,size:58,bg:'#be2c22'})}
    if(f.k==='hit'){
      const h=G&&G.hero,a=h?Math.atan2(f.y-(h.y-48),f.x-h.x):-1.5,me=f.hero!==false,big=f.big||f.crit,al=me?1:.55,w=f.w||'base';
      const spray=(n,c,v,sp)=>{for(let i=0;i<n;i++)add({k:'spark',x:f.x,y:f.y,a:a+(Math.random()-.5)*v,v:sp+Math.random()*260,col:c})};
      sfx(w==='base'?(f.big?'bighit':'hit'):'h_'+w);
      if(w==='base'){
        paint(f.x,f.y+50,a,f.big,Math.random()<.55);add({k:'hit',x:f.x,y:f.y,big});
        add({k:'cut',x:f.x,y:f.y,a:Math.random()*Math.PI,len:big?190:92});
        for(let i=0;i<(big?10:3);i++)add({k:'shard',x:f.x,y:f.y,vx:(Math.random()-.5)*(big?520:300),vy:-90-Math.random()*(big?380:220),r:3+Math.random()*(big?9:5),floor:f.y+44+Math.random()*34});
      }else if(w==='nunchaku'){add({k:'pow',x:f.x+Math.random()*44-22,y:f.y+Math.random()*36-18,big,al});spray(big?12:6,'#e89a1c',6.3,100)}
      else if(w==='dagger'){add({k:'flurry',x:f.x,y:f.y,al})}
      else if(w==='spear'){spray(big?20:12,'#ffb320',.45,300);for(let i=0;i<3;i++)add({k:'ring',x:f.x+Math.cos(a)*i*30,y:f.y+Math.sin(a)*i*30,r:22+i*10,col:'#e89a1c',delay:i*.04})}
      else if(w==='odachi'){add({k:'erupt',x:f.x,y:f.y+48,big,al});spray(14,'#ff5a1e',2.4,200);if(me){shake=Math.max(shake,14);zoom=Math.max(zoom,.07)}}
      else if(w==='moon'){add({k:'moonhit',x:f.x,y:f.y,big,al})}
      if(f.big){shake=Math.max(shake,11);zoom=Math.max(zoom,.09);add({k:'flash'});add({k:'crack',x:f.x,y:f.y+50})}
      else if(f.crit&&me){shake=Math.max(shake,10);zoom=Math.max(zoom,.055);sfx('crit');add({k:'ring',x:f.x,y:f.y,r:80,col:'#d8321f'})}
      else{shake=Math.max(shake,3);zoom=Math.max(zoom,.018)}
    }
    if(f.k==='ulthit')ultImpact(f);
    if(f.k==='ultline')sfx('cleave');
    if(f.k==='whirl')sfx('swing');
    if(f.k==='slam'){shake=9;add({k:'ring',x:f.x,y:f.y,r:f.r})}
    if(f.k==='cleave'){sfx('cleave');shake=f.hit?18:9;zoom=Math.max(zoom,f.hit?.11:.04);if(f.hit){add({k:'crack',x:f.bx,y:f.by+4});for(let i=0;i<22;i++)add({k:'spark',x:f.bx,y:f.by-50,a:f.a+(Math.random()-.5)*1.5,v:220+Math.random()*420})}}
    if(f.k==='text'&&!f.quiet)sfx(f.grey?'block':'break');
    if(f.k==='ult')startCine(f);
    if(f.k==='hit'){sfx(f.big?'bighit':'hit');add({k:'ring',x:f.x,y:f.y,r:f.big?64:30});for(let i=0;i<(f.big?14:6);i++)add({k:'spark',x:f.x,y:f.y,a:Math.random()*7,v:80+Math.random()*(f.big?260:150)});if(f.big){shake=11;zoom=.06;add({k:'flash'})}else shake=Math.max(shake,3)}
    if(f.k==='hit'){
      const h=G&&G.hero,a=h?Math.atan2(f.y-(h.y-48),f.x-h.x):-1.5;
      paint(f.x,f.y+50,a,f.big,Math.random()<.55);
      add({k:'cut',x:f.x,y:f.y,a:Math.random()*Math.PI,len:f.big?190:92});
      if(f.big){add({k:'cut',x:f.x,y:f.y,a:Math.random()*Math.PI,len:150,delay:.07});add({k:'crack',x:f.x,y:f.y+50})}
      for(let i=0;i<(f.big?10:3);i++)add({k:'shard',x:f.x,y:f.y,vx:(Math.random()-.5)*(f.big?520:300),vy:-90-Math.random()*(f.big?380:220),r:3+Math.random()*(f.big?9:5),floor:f.y+44+Math.random()*34});
      zoom=Math.max(zoom,f.big?.09:.018);
    }
    if(f.k==='hurt'){shake=20;zoom=.09;add({k:'edge'});add({k:'flash'});paint(f.x,f.y,1.57,true,true)}
    if(f.k==='dust'){add({k:'ring',x:f.x,y:f.y,r:46});add({k:'speed',x:f.x,y:f.y})}
    if(f.k==='perfect'){sfx('perfect');if(data.slow)slowT=.75;shake=8;add({k:'ring',x:f.x,y:f.y-40,r:110});add({k:'flash'});zoom=.1}
    if(f.k==='slam'){paint(f.x,f.y,Math.random()*7,true,false)}
  }
}
function brushArc(cx,cy,r,a0,a1,w,color,alpha){
  x.save();x.strokeStyle=color;x.lineCap='round';
  for(let i=0;i<7;i++){
    const o=(i-3)*w/7;x.globalAlpha=alpha*(1-Math.abs(i-3)*.17);x.lineWidth=w/5*(1-Math.abs(i-3)*.18);
    x.beginPath();x.arc(cx,cy,Math.max(2,r+o),a0+Math.abs(i-3)*.09,a1-((i*7)%5)*.05);x.stroke();
  }
  x.restore();
}
function drawParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];p.age+=dt;if(p.age<0)continue;const q=p.age/p.life;
    if(q>=1){particles.splice(i,1);continue}
    const out=1-Math.pow(1-q,3);
    if(p.k==='arc'){
      const col=p.hero?(p.w==='moon'?'#4f9dff':'#be2c22'):'#59627a',dirn=p.kind===2?-1:1,sp=p.heavy?2.5:p.kind===3?2.1:1.6,wide=p.w==='odachi'?1.6:p.w==='dagger'?.6:1;
      const lead=p.a-dirn*sp+2*dirn*sp*Math.min(1,q*2.8),tail=p.a-dirn*sp+2*dirn*sp*Math.max(0,q*1.7-.55);
      const a0=Math.min(lead,tail),a1=Math.max(lead,tail),R=p.r*(.85+out*.3),al=(1-q*q)*(p.hero?1:.6),cx=p.x+Math.cos(p.a)*10,cy=p.y-32+Math.sin(p.a)*10;
      if(a1-a0>.05){brushArc(cx,cy,R,a0,a1,(p.heavy?42:24)*wide,col,al);brushArc(cx,cy,R+4,a0+(a1-a0)*.2,a1,p.heavy?9:5,'#181514',al);brushArc(cx,cy,R-5,a0+(a1-a0)*.35,a1,4,'#fffaf0',al)}
      if(a1-a0>.05&&p.w==='odachi'&&p.hero){brushArc(cx,cy,R+22,a0,a1,30,'#ff5a3c',al*.45)}
    }else if(p.k==='nunring'){
      const col=p.hero?'#c9962f':'#59627a',d=p.kind===2?-1:1,al=(1-q*q)*(p.hero?1:.6);
      for(let j=0;j<2;j++){const a=p.a+d*(q*9+j*3.14);brushArc(p.x,p.y-38,p.r*(.7+j*.25),a-1.5,a+.5,j?12:18,j?'#181514':col,al)}
    }else if(p.k==='wave'){
      const d=30+out*(p.r+55),al=(1-q*q)*(p.hero?1:.55);
      x.save();x.translate(p.x+Math.cos(p.a)*d,p.y-40+Math.sin(p.a)*d);x.rotate(p.a);x.globalAlpha=al;
      for(const[sc,c]of[[1.35,'rgba(80,165,255,.35)'],[1,p.hero?'#4f9dff':'#59627a'],[.55,'#eaf4ff']]){x.fillStyle=c;x.beginPath();x.moveTo(-10*sc,-52*sc);x.quadraticCurveTo(44*sc,0,-10*sc,52*sc);x.quadraticCurveTo(18*sc,0,-10*sc,-52*sc);x.fill()}
      x.restore();
    }else if(p.k==='stars'){
      x.save();x.globalAlpha=1-q*q;for(let j=0;j<5;j++){const a=j*1.26+p.seed+q*3,d=14+out*42,px=p.x+Math.cos(a)*d,py=p.y+Math.sin(a)*d,r=(1-q)*11+3;
        x.fillStyle=j%2?'#f2b632':'#fff6da';x.strokeStyle='#181514';x.lineWidth=1.5;x.beginPath();for(let k=0;k<10;k++){const b=k*.628+q*8,rr=k%2?r*.45:r;x[k?'lineTo':'moveTo'](px+Math.cos(b)*rr,py+Math.sin(b)*rr)}x.closePath();x.fill();x.stroke()}x.restore();
    }else if(p.k==='cleft'){
      x.save();x.translate(p.x,p.y+4);x.rotate(p.a);x.scale(1,.7);x.globalAlpha=1-q*q;
      for(const[w,c]of[[9,'#181514'],[3,'#ff6a3c']]){x.strokeStyle=c;x.lineWidth=w*(1-q*.6);x.lineCap='round';x.beginPath();x.moveTo(-42,0);for(let i=1;i<7;i++)x.lineTo(-42+i*15,((i%2)*2-1)*7*(1-i/8));x.stroke()}x.restore();
    }else if(p.k==='pierce'){
      const col=p.hero?'#be2c22':'#59627a',k=ease(clamp(q*3,0,1)),L=p.r+46,al=(1-q*q)*(p.hero?1:.65);
      x.save();x.translate(p.x,p.y-44);x.rotate(p.a);x.globalAlpha=al;
      for(const[w,c]of[[p.heavy?30:18,'#181514'],[p.heavy?20:11,col],[4,'#fffaf0']]){x.fillStyle=c;x.beginPath();x.moveTo(18,0);x.quadraticCurveTo(L*.7*k,-w,L*k+14,0);x.quadraticCurveTo(L*.7*k,w,18,0);x.fill()}
      x.strokeStyle='#181514';x.lineWidth=2.5;for(const s of[-1,1]){x.beginPath();x.moveTo(30,s*16);x.lineTo(30+(L-50)*k,s*(16-6*k));x.stroke()}
      x.restore();
    }else if(p.k==='ultline'){
      const open=ease(clamp(q/.12,0,1)),fade=1-clamp((q-.4)/.6,0,1),dx=p.x1-p.x,dy=p.y1-p.y,L=Math.hypot(dx,dy)+120,an=Math.atan2(dy,dx);
      x.save();x.translate(p.x,p.y-46);x.rotate(an);x.globalAlpha=fade;
      for(const[w,c]of[[34,'#181514'],[18,p.hero?'#be2c22':'#59627a'],[6,'#fffaf0']]){x.fillStyle=c;x.beginPath();x.moveTo(-60,0);x.quadraticCurveTo(L*.45*open,-w,L*open-40,0);x.quadraticCurveTo(L*.45*open,w,-60,0);x.fill()}
      x.restore();
    }else if(p.k==='burst'){
      x.save();x.translate(p.x,p.y);x.globalAlpha=1-q*q;
      for(let j=0;j<(data.lite?7:16);j++){const a=j*.42+p.seed,r0=20+out*70,r1=r0+(1-q)*(50+(j*17)%60);const hw=(1-q)*(2.5+(j%4)*1.2);x.fillStyle=j%3?'#181514':'#be2c22';x.beginPath();x.moveTo(Math.cos(a)*r0-Math.sin(a)*hw,Math.sin(a)*r0+Math.cos(a)*hw);x.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);x.lineTo(Math.cos(a)*r0+Math.sin(a)*hw,Math.sin(a)*r0-Math.cos(a)*hw);x.fill()}
      if(p.rose)for(let j=0;j<(data.lite?10:30);j++){const a=j*2.4,d=out*(60+(j*29)%130);x.fillStyle=j%3?'#e0473a':'#f4b8ae';x.save();x.translate(Math.cos(a)*d,Math.sin(a)*d*.75+q*q*50);x.rotate(a+q*9);x.beginPath();x.ellipse(0,0,8,4,0,0,7);x.fill();x.restore()}
      x.restore();
    }else if(p.k==='hit'){
      x.save();x.translate(p.x,p.y);x.rotate(p.seed);x.fillStyle='#be2c22';x.globalAlpha=1-q*q;
      const n=p.big?18:10;for(let j=0;j<n;j++){const a=j*7.3/n*3+p.seed,d=(10+((j*13)%29))*(.35+out)*(p.big?2:1.1);x.beginPath();x.arc(Math.cos(a)*d,Math.sin(a)*d,(1-q)*(2+(j%4)*1.8),0,7);x.fill()}
      x.strokeStyle='#fffaf0';x.lineCap='round';x.lineWidth=(1-q)*(p.big?9:5);for(const a of[0,1.57]){const l=(p.big?52:28)*(1-q*.5);x.beginPath();x.moveTo(Math.cos(a)*-l,Math.sin(a)*-l);x.lineTo(Math.cos(a)*l,Math.sin(a)*l);x.stroke()}
      x.restore();
    }else if(p.k==='spark'){
      const d=p.v*p.age*(1-q*.4),px=p.x+Math.cos(p.a)*d,py=p.y+Math.sin(p.a)*d+p.age*p.age*220;
      x.save();x.globalAlpha=1-q;x.strokeStyle=p.col||(p.gold?'#c9962f':'#181514');x.lineWidth=(1-q)*4;x.lineCap='round';x.beginPath();x.moveTo(px,py);x.lineTo(px-Math.cos(p.a)*10*(1-q),py-Math.sin(p.a)*10*(1-q));x.stroke();x.restore();
    }else if(p.k==='cut'){
      const k=Math.min(1,q*4),L=p.len;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.globalAlpha=1-q*q;
      for(const[w,c]of[[11,'#181514'],[5,'#fffaf0']]){x.fillStyle=c;x.beginPath();x.moveTo(-L/2,0);x.quadraticCurveTo(0,-w*(1-q),-L/2+L*k,0);x.quadraticCurveTo(0,w*(1-q),-L/2,0);x.fill()}x.restore();
    }else if(p.k==='shard'){
      if(dt>0&&p.py==null){p.px=p.x;p.py=p.y}
      if(p.py!=null&&p.py<p.floor){p.vy+=900*dt;p.px+=p.vx*dt;p.py+=p.vy*dt}
      x.save();x.globalAlpha=1-q*q*q;x.fillStyle=p.seed>4.5?'#be2c22':'#181514';x.translate(p.px??p.x,p.py??p.y);x.rotate(p.seed+p.age*9);x.beginPath();x.moveTo(-p.r,0);x.lineTo(0,-p.r*.6);x.lineTo(p.r*1.4,0);x.lineTo(0,p.r*.5);x.fill();x.restore();
    }else if(p.k==='crack'){
      x.save();x.globalAlpha=(1-q)*.8;x.strokeStyle='#181514';x.lineCap='round';
      for(let j=0;j<7;j++){let an=j*.9+p.seed,px=p.x,py=p.y;x.beginPath();x.moveTo(px,py);for(let k=0;k<4;k++){an+=Math.sin(j*5+k*3)*.6;px+=Math.cos(an)*22*Math.min(1,q*14);py+=Math.sin(an)*14*Math.min(1,q*14);x.lineTo(px,py)}x.lineWidth=3.5*(1-q);x.stroke()}x.restore();
    }else if(p.k==='speed'){
      x.save();x.globalAlpha=(1-q)*.8;x.strokeStyle='#181514';x.lineCap='round';
      for(let j=0;j<10;j++){const an=j*.63+p.seed,a=30+q*60,b=a+30+(j%3)*20;x.lineWidth=3*(1-q);x.beginPath();x.moveTo(p.x+Math.cos(an)*a,p.y-40+Math.sin(an)*a);x.lineTo(p.x+Math.cos(an)*b,p.y-40+Math.sin(an)*b);x.stroke()}x.restore();
    }else if(p.k==='edge'){
      x.save();x.globalAlpha=(1-q*q)*.92;x.fillStyle='#8a1a14';
      for(let j=0;j<22;j++){const left=j%2===0,ex=left?-4:W+4,ey=(j*97)%(VH)-OY,r=26+(j*31)%40;x.beginPath();x.moveTo(ex,ey-r);x.quadraticCurveTo(ex+(left?1:-1)*(r*.5+(j%5)*9),ey,ex,ey+r);x.fill()}x.restore();
    }else if(p.k==='perfect'){
      x.save();x.globalAlpha=1-q*q*q;x.fillStyle='rgba(24,21,20,'+.32*(1-q)+')';x.fillRect(-60,-OY-60,W+120,VH+120);stamp('見切',p.x,p.y-132,78,p.age*9,'#fff3c4','#181514');x.restore();
    }else if(p.k==='ring'){
      x.save();x.globalAlpha=(1-q)*.7;x.strokeStyle='#181514';x.lineWidth=(1-q)*7;if(p.col)x.strokeStyle=p.col;x.beginPath();x.ellipse(p.x,p.y,p.r*(.4+out),p.r*(.4+out)*.8,0,0,7);x.stroke();x.restore();
    }else if(p.k==='num'){
      const c=p.crit,me=p.hero!==false,size=(c?46:27)*(me?1:.72),pop=q<.2?1+Math.sin(q/.2*Math.PI)*(c?.9:.45):1;
      x.save();x.globalAlpha=1-q*q*q;x.translate(p.x+(c?0:Math.sin(p.seed)*8*q),p.y-out*(c?30:54));x.scale(pop,pop);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
      x.font=`900 ${size}px ${SERIF}`;x.lineWidth=c?10:6;x.strokeStyle=c?(me?'#fff3c4':'#dfe4f0'):'#181514';x.strokeText(p.s,0,0);
      if(c){x.lineWidth=4;x.strokeStyle='#181514';x.strokeText(p.s,0,0)}
      x.fillStyle=c?(me?'#e0241a':'#59627a'):(me?'#fffaf0':'#c3cbe0');x.fillText(p.s,0,0);
      if(c&&me){x.font=`900 19px ${SERIF}`;x.lineWidth=5;x.strokeStyle='#181514';x.strokeText('爆！',size*1.15,-size*.55);x.fillStyle='#ffcf3f';x.fillText('爆！',size*1.15,-size*.55)}
      x.restore();
    }else if(p.k==='banner'){
      x.save();x.globalAlpha=1-q*q*q;stamp(p.s,p.x,p.y,p.size,q*7,p.bg,'#fff6da');x.restore();
    }else if(p.k==='pow'){ /* 雙節棍：漫畫式衝擊 */
      x.save();x.translate(p.x,p.y);x.rotate(p.seed);x.globalAlpha=(1-q*q)*p.al;const R=(p.big?100:62)*(.45+out*.65);
      for(const[r,c]of[[1.15,'#181514'],[1,'#ffc12e'],[.55,'#fff6da']]){x.fillStyle=c;x.beginPath();for(let k=0;k<20;k++){const a=k*.314,d=R*r*(k%2?.5:1);x[k?'lineTo':'moveTo'](Math.cos(a)*d,Math.sin(a)*d)}x.closePath();x.fill()}
      x.rotate(-p.seed);x.font=`900 ${26+(p.big?10:0)}px ${SERIF}`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#181514';x.fillText('啪',0,0);
      x.strokeStyle='#e89a1c';x.lineWidth=(1-q)*9;x.beginPath();x.arc(0,0,R*1.5*(.5+out*.6),0,7);x.stroke();x.restore();
    }else if(p.k==='flurry'){ /* 雙短刀：一輪亂斬最後爆開 */
      x.save();x.translate(p.x,p.y);x.globalAlpha=p.al*(q>.75?(1-q)*4:1);
      for(let j=0;j<8;j++){const k=clamp((q-j*.055)*9,0,1);if(k<=0)continue;x.save();x.rotate(p.seed+j*2.4);x.translate(0,((j*17)%34)-17);const L=150;
        for(const[w,c]of[[7,'#181514'],[3.5,j%3?'#ffffff':'#9fe8ff']]){x.fillStyle=c;x.beginPath();x.moveTo(-L/2,0);x.quadraticCurveTo(0,-w,-L/2+L*k,0);x.quadraticCurveTo(0,w,-L/2,0);x.fill()}x.restore()}
      if(q>.55){const e=(q-.55)/.45;x.strokeStyle='#fff';x.lineWidth=(1-e)*10;x.beginPath();x.arc(0,0,20+e*95,0,7);x.stroke()}
      x.restore();
    }else if(p.k==='lance'){ /* 長槍：貫穿全場的金光 */
      const k=ease(clamp(q*4,0,1)),L=560*k,al=(1-q*q)*(p.hero?1:.5);
      x.save();x.translate(p.x,p.y-44);x.rotate(p.a);x.globalAlpha=al;
      for(const[w,c]of[[34,'rgba(255,190,60,.45)'],[17,'#181514'],[12,'#ffb320'],[4,'#fffaf0']]){x.fillStyle=c;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(L*.75,-w,L,0);x.quadraticCurveTo(L*.75,w,0,0);x.fill()}
      x.strokeStyle='#ffb320';for(let j=0;j<4;j++){const d=50+j*62;if(d>L)break;x.lineWidth=4*(1-q);x.beginPath();x.ellipse(d,0,7+q*10,(26+j*6)*(.5+q),0,0,7);x.stroke()}
      x.restore();
    }else if(p.k==='bigarc'){ /* 大太刀：巨大的血紅半月 */
      const dirn=p.kind===2?-1:1,al=(1-q*q)*(p.hero?.82:.4),sweep=ease(clamp(q*3.2,0,1)),R=(p.r+40)*(1+out*.18);
      x.save();x.translate(p.x,p.y-34);x.rotate(p.a-dirn*2.2);x.scale(1,dirn);x.globalAlpha=al;const a1=4.4*sweep;
      for(const[w,c]of[[1.12,'#181514'],[1,'#d8210f'],[.8,'#ff7a2a'],[.66,'#fff0c0']]){x.fillStyle=c;x.beginPath();x.arc(0,0,R*w,0,a1);x.arc(0,0,R*.62,a1,0,true);x.closePath();x.fill()}
      x.globalCompositeOperation='destination-over';x.restore();
    }else if(p.k==='erupt'){ /* 大太刀：地面裂開噴火 */
      x.save();x.translate(p.x,p.y);const fade=1-q*q;x.globalAlpha=fade*p.al;
      for(let j=0;j<6;j++){const an=j*1.05+p.seed;let px=0,py=0;x.beginPath();x.moveTo(0,0);for(let k=1;k<5;k++){px+=Math.cos(an+Math.sin(j*3+k*5)*.6)*24*Math.min(1,q*8);py+=Math.sin(an+Math.sin(j*3+k*5)*.6)*11*Math.min(1,q*8);x.lineTo(px,py)}
        x.strokeStyle='#181514';x.lineWidth=8*(1-q*.6);x.stroke();x.strokeStyle='#ff8a2a';x.lineWidth=3*(1-q);x.stroke()}
      const h=Math.sin(Math.min(1,q*1.5)*Math.PI);
      for(let j=0;j<9;j++){const fx_=(j-4)*17,H_=(125-Math.abs(j-4)*22)*h*(p.big?1.25:1),sw=Math.sin(time*20+j*2)*9;
        for(const[k,c]of[[1,'#c81e0c'],[.66,'#ff7a1e'],[.34,'#ffe27a']]){x.fillStyle=c;x.beginPath();x.moveTo(fx_-14*k,4);x.quadraticCurveTo(fx_-10*k+sw,-H_*k*.5,fx_+sw,-H_*k);x.quadraticCurveTo(fx_+12*k,-H_*k*.4,fx_+14*k,4);x.fill()}}
      x.restore();
    }else if(p.k==='moonslash'){ /* 月影刀：天色一暗，大藍月斬飛出去 */
      if(p.hero){x.fillStyle=`rgba(8,12,44,${.5*Math.sin(Math.min(1,q*1.25)*Math.PI)})`;x.fillRect(-60,-OY-60,W+120,VH+120)}
      const d=20+out*(p.r+170),al=(1-q*q*q)*(p.hero?1:.45),sc=1+out*.7;
      x.save();x.translate(p.x+Math.cos(p.a)*d,p.y-44+Math.sin(p.a)*d);x.rotate(p.a);x.scale(sc,sc);x.globalAlpha=al;
      for(const[k,c]of[[1.3,'rgba(70,150,255,.3)'],[1.12,'rgba(90,175,255,.65)'],[1,'#3f8cff'],[.7,'#bfe0ff'],[.45,'#ffffff']]){x.fillStyle=c;x.beginPath();x.moveTo(-22*k,-92*k);x.quadraticCurveTo(70*k,0,-22*k,92*k);x.quadraticCurveTo(24*k,0,-22*k,-92*k);x.fill()}
      x.restore();
    }else if(p.k==='moonhit'){
      x.save();x.translate(p.x,p.y);x.globalAlpha=(1-q*q)*p.al;const R=(p.big?95:62)*(.6+out*.5);
      x.fillStyle='rgba(120,190,255,.55)';x.beginPath();x.arc(0,0,R,0,7);x.fill();x.strokeStyle='#eaf4ff';x.lineWidth=4;x.beginPath();x.arc(0,0,R*1.15,0,7);x.stroke();
      x.fillStyle='#fff';for(let j=0;j<4;j++){x.save();x.rotate(j*1.57+q);x.beginPath();x.moveTo(-6*(1-q),0);x.lineTo(0,-R*1.8*(1-q*.4));x.lineTo(6*(1-q),0);x.fill();x.restore()}
      for(let j=0;j<10;j++){const a=j*.63+p.seed,d=out*(80+(j*23)%70);x.save();x.translate(Math.cos(a)*d,Math.sin(a)*d);x.rotate(a+q*8);x.fillStyle=j%2?'#7fc0ff':'#eaf4ff';x.beginPath();x.moveTo(-9,0);x.lineTo(0,-4);x.lineTo(9,0);x.lineTo(0,4);x.fill();x.restore()}
      x.restore();
    }else if(p.k==='text'){
      const pop=q<.18?1+Math.sin(q/.18*Math.PI)*.7:1;
      x.save();x.globalAlpha=1-q*q*q;x.translate(p.x,p.y-out*36);x.scale(pop,pop);x.textAlign='center';x.textBaseline='middle';x.font=`900 ${p.k==='text'?32:23}px ${SERIF}`;x.lineWidth=5;x.lineJoin='round';x.strokeStyle='#f6f0e2';
      x.strokeText(p.s,0,0);x.fillStyle=p.grey?'#6c6152':p.hero===false?'#59627a':'#be2c22';x.fillText(p.s,0,0);x.restore();
    }else if(p.k==='slam'){
      x.save();x.globalAlpha=(1-q)*.75;x.fillStyle='#be2c22';x.beginPath();
      if(p.type==='cone'){x.moveTo(p.x,p.y);x.arc(p.x,p.y,p.r,p.a-p.half,p.a+p.half)}else x.arc(p.x,p.y,p.r,0,7);
      x.fill();x.globalAlpha=1-q;x.strokeStyle='#181514';x.lineWidth=3;
      for(let j=0;j<9;j++){const a=p.type==='cone'?p.a-p.half+p.half*2*j/8:j*.7+p.seed;x.beginPath();x.moveTo(p.x+Math.cos(a)*20,p.y+Math.sin(a)*20);x.lineTo(p.x+Math.cos(a+.08)*p.r*.6,p.y+Math.sin(a+.08)*p.r*.6);x.lineTo(p.x+Math.cos(a)*p.r*out,p.y+Math.sin(a)*p.r*out);x.stroke()}
      x.restore();
    }else if(p.k==='poof'||p.k==='dust'){
      x.fillStyle=`rgba(50,52,68,${(1-q)*.5})`;for(let j=0;j<11;j++){const a=j*2.4+p.seed,d=8+out*44;x.beginPath();x.arc(p.x+Math.cos(a)*d,p.y-(p.k==='poof'?34:4)+Math.sin(a)*d*.55,(1-q)*11,0,7);x.fill()}
    }else if(p.k==='rise'){
      x.fillStyle=`rgba(70,78,104,${Math.sin(q*Math.PI)*.8})`;for(let j=0;j<14;j++){const k=(q*1.5+j/14)%1;x.beginPath();x.arc(p.x+Math.sin(j*9+p.seed)*26*(1-k),p.y-k*110,(1-k)*6+1,0,7);x.fill()}
    }else if(p.k==='cleave'){
      const open=ease(clamp(q/.16,0,1)),fade=1-clamp((q-.45)/.55,0,1);
      const cx=p.hit?p.bx:p.x+Math.cos(p.a)*80,cy=(p.hit?p.by:p.y+Math.sin(p.a)*80)-52;
      x.fillStyle=`rgba(12,9,12,${.55*(1-clamp(q/.5,0,1))})`;x.fillRect(-80,-OY-80,W+160,VH+160);
      x.save();x.translate(p.x,p.y-46);x.rotate(p.a);x.globalAlpha=fade;
      for(const[r,w,c]of[[120,46,'#181514'],[132,14,'#be2c22'],[108,9,'#fff6da']]){x.strokeStyle=c;x.lineCap='round';x.lineWidth=w*fade;x.beginPath();x.arc(0,0,r,-1.45,-1.45+2.9*open);x.stroke()}
      x.restore();
      x.save();x.translate(cx,cy);x.rotate(p.a+Math.PI/2-.42);x.globalAlpha=fade;const L=880*open;
      for(const[w,c]of[[64,'#181514'],[30,'#be2c22'],[9,'#fffaf0']]){x.fillStyle=c;x.beginPath();x.moveTo(-440,0);x.quadraticCurveTo(0,-w*fade,-440+L,0);x.quadraticCurveTo(0,w*fade,-440,0);x.fill()}
      x.restore();
      if(p.hit&&q>.12){x.save();x.globalAlpha=fade;stamp('斷',cx+78,cy-58,62,(q-.12)*7,'#be2c22','#fff6da');x.restore()}
    }else if(p.k==='hurt'){const gr=x.createRadialGradient(W/2,H/2,160,W/2,H/2,480);gr.addColorStop(0,'rgba(190,44,34,0)');gr.addColorStop(1,`rgba(190,44,34,${(1-q)*.75})`);x.fillStyle=gr;x.fillRect(-60,-OY-60,W+120,VH+120)}
    else if(p.k==='flash'){x.fillStyle=`rgba(255,250,240,${(1-q)*.45})`;x.fillRect(-60,-OY-60,W+120,VH+120)}
  }
}
function ambient(dt){
  if(data.lite)return;
  while(motes.length<18)motes.push({x:Math.random()*W,y:Math.random()*H,v:18+Math.random()*30,r:2+Math.random()*4,a:Math.random()*7,red:motes.length%3===0});
  for(const m of motes){
    m.y+=m.v*dt;m.x+=(Math.sin(time*1.3+m.a)*18-14)*dt;m.a+=dt*2;
    if(m.y>H+OY+10||m.x<-10){m.y=-OY-10;m.x=Math.random()*(W+80)}
    x.save();x.translate(m.x,m.y);x.rotate(m.a);x.globalAlpha=m.red?.6:.22;x.fillStyle=m.red?'#be2c22':'#181514';x.beginPath();x.ellipse(0,0,m.r*1.5,m.r*.6,0,0,7);x.fill();x.restore();
  }
}
function cover(k=1,dx=0,im=IMG.bg){const sc=Math.max(W/450,VH/800)*k,w=450*sc,h=800*sc;if(im)x.drawImage(im,(W-w)/2+dx,(VH-h)/2,w,h)}
/* 各關場景的動態氣氛（座標跟著背景圖） */
const air=Array.from({length:70},(_,i)=>({x:(i*97)%520,y:(i*211)%1000,k:(i*37)%100/100}));
function scenery(dt){
  const sc=Math.max(W/450,VH/800),ox=(W-450*sc)/2,oy=(VH-800*sc)/2,pt=(px,py)=>[ox+px*sc,oy+py*sc];
  if(data.lite)return;
  x.save();
  if(G.n===1){
    for(let i=0;i<22;i++){const m=air[i];m.y+=(34+m.k*40)*dt;m.x+=(Math.sin(time*1.4+i)*26-16)*dt;if(m.y>VH+20){m.y=-20;m.x=(m.x+233)%520}if(m.x<-30)m.x+=520;
      x.save();x.translate(m.x,m.y);x.rotate(Math.sin(time*2+i)*.9+.5);x.globalAlpha=.55;x.fillStyle=i%3?'#4f7350':'#8a9a52';x.beginPath();x.moveTo(-11-m.k*5,0);x.quadraticCurveTo(0,-5,11+m.k*5,0);x.quadraticCurveTo(0,4,-11-m.k*5,0);x.fill();x.restore()}
    for(let i=0;i<3;i++){x.save();x.translate(...pt(60+i*130,0));x.rotate(.36);const g=x.createLinearGradient(0,0,0,620);g.addColorStop(0,`rgba(255,236,190,${.16+.07*Math.sin(time*.6+i*2)})`);g.addColorStop(1,'rgba(255,236,190,0)');x.fillStyle=g;x.fillRect(-22-i*6,0,44+i*12,620);x.restore()}
  }else if(G.n>2){
    const n=G.n===4?60:G.n===5?26:24;
    for(let i=0;i<n;i++){const m=air[i];
      if(G.n===3){m.y+=(40+m.k*46)*dt;m.x+=(Math.sin(time*1.6+i)*34-22)*dt}else if(G.n===4){m.y+=(60+m.k*90)*dt;m.x-=(50+m.k*60)*dt}else{m.y-=(10+m.k*22)*dt;m.x+=Math.sin(time+i)*10*dt}
      if(m.y>VH+20){m.y=-20;m.x=(m.x+233)%520}if(m.y<-30){m.y=VH+10}if(m.x<-30)m.x+=520;
      x.save();x.translate(m.x,m.y);
      if(G.n===3){x.rotate(time*2+i);x.fillStyle=i%2?'rgba(196,48,32,.8)':'rgba(230,110,40,.8)';x.beginPath();for(let k=0;k<10;k++){const a=k*.628,r=k%2?3:8+m.k*4;x[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}x.fill()}
      else if(G.n===4){x.fillStyle=`rgba(255,255,255,${.5+m.k*.45})`;x.beginPath();x.arc(0,0,1.6+m.k*2.8,0,7);x.fill()}
      else{x.globalCompositeOperation='lighter';x.fillStyle=`rgba(130,190,255,${.25+.3*Math.sin(time*2+i)**2})`;x.beginPath();x.arc(0,0,2+m.k*3,0,7);x.fill()}
      x.restore()}
  }else{
    x.globalCompositeOperation='lighter';
    for(const[tx,n]of[[75,0],[375,9]]){const[px,py]=pt(tx,314),f=1+Math.sin(time*11+n)*.09+Math.sin(time*23+n)*.06;
      const g=x.createRadialGradient(px,py,2,px,py,70*f);g.addColorStop(0,'rgba(255,170,70,.75)');g.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=g;x.beginPath();x.arc(px,py,70*f,0,7);x.fill();
      for(let i=0;i<4;i++){const q=(time*1.7+i/4+n)%1;x.fillStyle=i%2?'rgba(255,200,90,.8)':'rgba(255,110,40,.8)';x.beginPath();x.ellipse(px+Math.sin(time*9+i*2)*5*(1-q),py-q*34,(1-q)*8,(1-q)*13,0,0,7);x.fill()}
      for(let i=0;i<6;i++){const q=(time*.45+i/6+n*.1)%1;x.fillStyle=`rgba(255,160,60,${1-q})`;x.fillRect(px+Math.sin(i*5+time*2)*24*q,py-q*120,2.5,2.5)}}
    x.globalCompositeOperation='source-over';x.strokeStyle='rgba(200,215,245,.32)';x.lineWidth=1.4;x.beginPath();
    for(let i=0;i<70;i++){const m=air[i];m.y+=(640+m.k*260)*dt;m.x-=120*dt;if(m.y>VH+30){m.y=-40;m.x=(m.x+301)%540}if(m.x<-20)m.x+=540;x.moveTo(m.x,m.y);x.lineTo(m.x-4,m.y+22)}
    x.stroke();
  }
  x.restore();
}
function backdrop(dt){
  cover(1.05+Math.sin(time*.13)*.02,Math.sin(time*.17)*6);
  for(let i=0;i<3;i++){const mx=((time*(9+i*5)+i*260)%900)-220,my=250+i*46;const g=x.createRadialGradient(0,0,5,0,0,170);g.addColorStop(0,'rgba(246,240,226,.55)');g.addColorStop(1,'rgba(246,240,226,0)');x.save();x.translate(mx,my);x.scale(1.6,.24);x.fillStyle=g;x.beginPath();x.arc(0,0,170,0,7);x.fill();x.restore()}
}
const SERIF='"Noto Serif TC","Songti TC","Noto Serif CJK TC",serif';
function txt(s,px,py,size,col='#181514',align='center',weight=900){x.font=`${weight} ${size}px ${SERIF}`;x.fillStyle=col;x.textAlign=align;x.textBaseline='middle';x.fillText(s,px,py)}
function stamp(s,px,py,size,q,col='#181514',outline){
  if(q<=0)return;const k=q<1?1+Math.pow(1-q,3)*2.2:1;
  x.save();x.translate(px,py);x.scale(k,k);x.rotate((1-Math.min(1,q))*-.25);x.globalAlpha=Math.min(1,q*2);
  if(outline){x.font=`900 ${size}px ${SERIF}`;x.textAlign='center';x.textBaseline='middle';x.lineWidth=size*.12;x.lineJoin='round';x.strokeStyle=outline;x.strokeText(s,0,0)}
  txt(s,0,0,size,col);x.restore();
}
function band(cy,h,prog,fromLeft,col){
  /* 毛筆橫帶，prog 0→1 掃入 */
  const w=W*1.25*prog;if(w<2)return;x.save();if(!fromLeft){x.translate(W,0);x.scale(-1,1)}
  x.fillStyle=col;x.beginPath();x.moveTo(-20,cy-h/2);
  for(let i=0;i<=12;i++)x.lineTo(w*i/12-20,cy-h/2+((i*37)%11)-5);
  x.lineTo(w+18,cy-h*.12);x.lineTo(w-12,cy+h*.06);x.lineTo(w+30,cy+h*.3);
  for(let i=12;i>=0;i--)x.lineTo(w*i/12-20,cy+h/2+((i*53)%13)-6);
  x.fill();x.restore();
}
function shadow(px,py,r){x.fillStyle='rgba(24,21,20,.18)';x.beginPath();x.ellipse(px,py,r,r*.3,0,0,7);x.fill()}
/* ---------- 模擬 ---------- */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let G=null;
const noInput=()=>({mx:0,my:0,slash:false,ult:false,dash:null});
let input=noInput();

function newLevel(n,d=0){
  G={n,d,D:DIFF[d],L:{...LEVELS[n],hp:Math.round(LEVELS[n].hp*DIFF[d].hp)},recs:[],round:0,mode:'play',hits:0,best:0,freeze:0,ult:0,cine:null};
  startRound();
}
function startRound(){
  const c=CHARS[data.char],maxhp=100+20*data.up.hp;
  clearDecal();trails.clear();slowT=0;const wp=weaponNow();
  G.t=0;G.i=0;G.mode='ready';G.wait=G.round?1:1.9;G.waitT=G.wait;G.buf=null;G.freeze=0;G.snaps=[];G.fx=[];G.dmg=0;
  G.hero={x:225,y:590,face:-Math.PI/2,char:data.char,hp:maxhp,maxhp,cd:0,dcd:0,dash:null,inv:0,act:0,dur:.3,kind:1,combo:0,ct:0,hurt:0,charge:0,boost:false,moving:false,id:'h',w:wp,u:null};G.ultStart=G.ult;G.cine=null;
  G.rec={char:data.char,w:wp,frames:[],lastHit:-1};
  G.clones=G.recs.map((r,i)=>({x:225,y:590,face:-Math.PI/2,char:r.char,w:r.w||'base',alive:true,rec:r,u:null,act:0,dur:.3,kind:1,moving:false,id:'c'+i}));
  G.boss={x:225,y:G.L.y,face:Math.PI/2,hp:G.L.hp,target:G.clones[0]||G.hero,atkT:G.L.first,warn:null,broken:0,k:0,flash:0,moving:false,seal:[0,0],charge:null,poise:0,down:0,flinch:0,rage:false};
  G.combo=0;G.comboT=0;G.tookHit=false;
  input=noInput();
}
function fx(o){G.fx.push(o)}
function strike(a,ev,isHero){
  const b=G.boss,L=G.L;
  a.kind=ev.k||1;a.dur=ev.h?.46:.3;a.act=a.dur;a.face=ev.a;
  if(ev.ult){fx({k:'ult',char:ev.ult,hero:isHero,bx:b.x,by:b.y});return}
  if(ev.uh){
    /* 絕招真正砍到的那一刻 */
    const ud=ev.d*(b.down>0?2:1);
    b.hp=Math.max(0,b.hp-ud);b.flash=.16;b.cutT=.6;G.dmg+=ud;if(G.n===2)b.broken=Math.max(b.broken,2);
    fx({k:'ulthit',char:ev.uh,hero:isHero,d:Math.round(ud*10),bx:b.x,by:b.y});if(isHero)G.freeze=.14;return;
  }
  fx({k:'arc',x:ev.x,y:ev.y,a:ev.a,r:ev.r,heavy:ev.h,hero:isHero,kind:ev.k||1,w:a.w});
  /* 打到哪一點：雙鎖門有左右兩個鎖 */
  const pts=bodies(b),at=pts.reduce((m,c)=>Math.hypot(c.x-ev.x,c.y-ev.y)<Math.hypot(m.x-ev.x,m.y-ev.y)?c:m);
  const reached=Math.hypot(at.x-ev.x,at.y-ev.y)<=ev.r+at.r+4;
  if(ev.h&&isHero){fx({k:'cleave',x:ev.x,y:ev.y,a:ev.a,hit:reached,bx:b.x,by:b.y});G.freeze=.08}
  if(!reached) return;
  if(G.n===2&&b.broken<=0){
    const front=Math.abs(angDiff(Math.atan2(ev.y-b.y,ev.x-b.x),b.face))<1.2;
    if(ev.h){b.broken=Math.max(b.broken,1.2)}
    else if(front){fx({k:'text',x:b.x+(Math.random()*30-15),y:b.y-70,s:'擋',grey:1});return}
  }
  let d=ev.d,both=false;
  if(G.n===3){
    const side=at.x<b.x?0:1;b.seal[side]=SEAL;both=b.seal[1-side]>0;d*=both?2:.7;fx({k:'sealfx'});
  }else if(G.n===4&&b.broken>0)d*=1.5;
  if(b.down>0)d*=2;
  b.hp=Math.max(0,b.hp-d);b.flash=.1;G.dmg+=d;
  if(ev.c)b.flinch=.22;
  if(!(b.down>0)&&b.hp>0){
    b.poise+=d/G.L.hp*(ev.c?3.6:1.4);
    if(b.poise>=1){b.poise=0;b.down=2;b.warn=null;b.charge=null;fx({k:'down',x:b.x,y:b.y})}
  }
  if(both)fx({k:'text',x:b.x,y:b.y-150,s:'共鳴',quiet:true});
  fx({k:'hit',x:at.x+(ev.x-at.x)*.25,y:at.y-48,big:ev.h,w:a.w,hero:isHero,crit:ev.c});
  fx({k:'num',x:at.x+(Math.random()*90-45),y:b.y-104-Math.random()*44,s:Math.round(d*10),hero:isHero,crit:ev.c});
  if(isHero){G.ult=Math.min(100,G.ult+WEAPONS[a.w].gauge);G.freeze=ev.h?.2:ev.c?.09:.04;G.combo++;G.comboT=1.6;G.best=Math.max(G.best,G.combo)}
}
/* 絕招動作：移動位置＋特效。回傳 true 代表這一格剛好砍中 */
function startUltMove(h){
  const b=G.boss,S=ULTSEQ[h.char];
  let dx=b.x-h.x,dy=b.y-h.y;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
  const far=(G.n===3?110:G.L.radius)+74,near=(G.n===3?70:G.L.radius)+30,sign=h.char==='gakuto'?1:-1,d=h.char==='gakuto'?far:near;
  const to={x:clamp(b.x+dx*d*sign,BOUND.x0,BOUND.x1),y:clamp(b.y+dy*d*sign*.8,BOUND.y0,BOUND.y1)};
  const R=G.n===3?100:G.L.radius;h.seq={c:h.char,t:0,from:{x:h.x,y:h.y},to,face:Math.atan2(dy,dx),dur:S.dur};
}
function ultMove(h){
  const q=h.seq,S=ULTSEQ[q.c],was=q.t;q.t+=DT;const t=q.t,at=v=>was<v&&t>=v;
  const move=q.c==='gakuto'?ease(clamp((t-S.dash)/(S.land-S.dash),0,1)):ease(clamp(t/S.dash,0,1));
  h.x=lerp(q.from.x,q.to.x,move);h.y=lerp(q.from.y,q.to.y,move);h.moving=false;h.face=q.face;h.u={c:q.c,t};
  if(q.c==='gakuto'){
    if(at(.02))fx({k:'ring',x:h.x,y:h.y,r:70});
    if(at(S.dash)){fx({k:'ultline',x:q.from.x,y:q.from.y,x1:q.to.x,y1:q.to.y,hero:true});fx({k:'dust',x:h.x,y:h.y})}
    if(at(S.land))fx({k:'dust',x:h.x,y:h.y});
  }else{
    if(at(.02))fx({k:'dust',x:h.x,y:h.y});
    for(let i=0;i<6;i++)if(at(.22+i*.08)){const a=q.face+i*2.2;h.face=a;fx({k:'arc',x:h.x,y:h.y-ultPose('ronin',t,0).hop*.27,a,r:96,heavy:i%3===2,hero:true,kind:i%2+1});fx({k:'whirl'})}
    if(t>.2&&t<.68)h.face=Math.floor(t*14)%2?q.face:q.face+Math.PI;
  }
  if(t>=q.dur){h.seq=null;h.u=null}
  return at(S.hit);
}
function step(){
  if(G.mode==='ready'){G.wait-=DT;if(G.wait<=0){G.mode='play';input=Object.assign(noInput(),{mx:input.mx,my:input.my})}return}
  if(G.mode!=='play'&&G.mode!=='tut') return;
  const tut=G.mode==='tut',h=G.hero,c=CHARS[h.char],W_=WEAPONS[h.w],b=G.boss;
  G.fx=[];
  h.cd-=DT;h.dcd-=DT;h.inv-=DT;h.act-=DT;h.ct-=DT;h.hurt-=DT;G.comboT-=DT;if(G.comboT<=0)G.combo=0;
  /* 玩家 */
  let ev=null,landed=false;
  if(h.seq){input.dash=null;input.slash=input.ult=false;G.buf=null;h.inv=Math.max(h.inv,.25);landed=ultMove(h)}
  if(input.dash&&h.dcd<=0){const l=Math.hypot(input.dash.x,input.dash.y)||1;h.dash={x:input.dash.x/l,y:input.dash.y/l,t:.16};h.inv=.34;h.dcd=1.2-.1*data.up.dash;h.from={x:h.x,y:h.y,t:G.t};sfx('dash');fx({k:'dust',x:h.x,y:h.y})}
  input.dash=null;
  if(h.seq){}
  else if(h.dash){h.x+=h.dash.x*560*DT;h.y+=h.dash.y*560*DT;h.dash.t-=DT;h.moving=true;
    /* 可以穿過敵人：時間到了還卡在身上，就沿原方向滑出去 */
    if(h.dash.t<=0&&(!bodies(b).some(c=>Math.hypot(h.x-c.x,h.y-c.y)<c.r+14)||h.dash.t<-.25))h.dash=null}
  else{
    const m=Math.hypot(input.mx,input.my),k=m>1?1/m:1;
    h.x+=input.mx*k*c.speed*DT;h.y+=input.my*k*c.speed*DT;h.moving=m>.08;
    if(h.moving)h.face=Math.atan2(input.my,input.mx);
  }
  /* 單手模式：靠近就自動砍 */
  if(data.onehand&&!tut&&!h.seq&&!h.dash&&h.cd<=0&&bodies(b).some(q=>dist(q,h)<c.range*W_.range+q.r+24))input.slash=true;
  if(input.slash){G.buf={t:.18};input.slash=false}
  if(G.buf){G.buf.t-=DT;if(G.buf.t<0)G.buf=null}
  const to=Math.atan2(b.y-h.y,b.x-h.x);
  if(input.ult&&G.ult>=100){
    /* 絕招：不管距離，盾也擋不住 */
    G.ult=0;G.buf=null;h.dash=null;h.combo=0;h.charge=0;h.inv=.7;h.cd=ULTSEQ[h.char].dur;h.act=0;
    startUltMove(h);h.u={c:h.char,t:0};
    ev={x:0,y:0,a:to,r:999,d:0,ult:h.char};
  }else if(G.buf&&h.cd<=0){
    const boost=h.boost;h.boost=false;G.buf=null;h.combo=h.ct>0?h.combo%3+1:1;h.ct=c.cd*W_.cd+.45;
    const tp=bodies(b).reduce((m,q)=>dist(q,h)<dist(m,h)?q:m),ta=Math.atan2(tp.y-h.y,tp.x-h.x);
    const d=dist(h,tp),rng=c.range*W_.range,reach=rng+tp.r,near=d<reach+46;
    if(near&&!h.dash&&d>reach-4){h.x+=Math.cos(ta)*(d-reach+10);h.y+=Math.sin(ta)*(d-reach+10)}
    ev={x:0,y:0,a:near?ta:h.face,r:rng,d:c.dmg*W_.dmg*(boost?2:1)*atkMul(),h:boost,k:boost?4:h.combo};sfx(boost?'heavy':'swing');
      ev.c=boost||h.combo===3||Math.random()<.15;if(ev.c)ev.d*=1.6;
    h.cd=c.cd*W_.cd;
  }
  input.ult=false;
  h.x=clamp(h.x,BOUND.x0,BOUND.x1);h.y=clamp(h.y,BOUND.y0,BOUND.y1);
  /* 不能穿過敵人 */
  const push=a=>{for(const c of bodies(b)){const d=dist(a,c),min=c.r+14;if(d<min){const an=d?Math.atan2(a.y-c.y,a.x-c.x):Math.PI/2;a.x=c.x+Math.cos(an)*min;a.y=c.y+Math.sin(an)*min}}};
  if(!h.dash&&!h.seq)push(h);
  if(landed)ev={x:0,y:0,a:h.face,r:999,d:c.dmg*ULT[h.char].mul*atkMul(),uh:h.char};
  if(ev){ev.x=h.x;ev.y=h.y}
  if(!tut)G.rec.frames.push({x:h.x,y:h.y,face:h.face,moving:h.moving,dash:!!h.dash,charge:h.charge,ev,u:h.u&&{...h.u}});
  if(!tut&&ev&&ev.uh)G.rec.lastHit=G.rec.frames.length-1;
  if(ev)strike(h,ev,true);
  if(tut){b.flash-=DT;b.cutT-=DT;b.flinch-=DT;b.hp=G.L.hp;b.poise=b.down=0;tutCheck(ev);return}
  /* 分身 */
  for(const cl of G.clones){
    cl.act-=DT;if(!cl.alive)continue;
    const f=cl.rec.frames[G.i];
    if(!f){cl.moving=false;cl.u=null;continue}
    cl.x=f.x;cl.y=f.y;cl.moving=f.moving;cl.dash=f.dash;cl.charge=f.charge;if(cl.act<=0||f.u)cl.face=f.face;
    if(f.u&&f.u.c==='gakuto'){const S=ULTSEQ.gakuto;if(cl.u&&cl.u.t<S.dash&&f.u.t>=S.dash){const e=cl.rec.frames[Math.min(cl.rec.frames.length-1,G.i+8)];fx({k:'ultline',x:cl.x,y:cl.y,x1:e.x,y1:e.y,hero:false})}}
    if(f.u&&f.u.c==='ronin')for(let i=0;i<6;i++){const at=.22+i*.08;if(cl.u&&cl.u.t<at&&f.u.t>=at)fx({k:'arc',x:cl.x,y:cl.y-ultPose('ronin',f.u.t,0).hop*.27,a:f.face+i*2.2,r:96,heavy:i%3===2,hero:false,kind:i%2+1})}
    cl.u=f.u;
    if(f.pf&&G.n===2){b.broken=Math.max(b.broken,2);fx({k:'text',x:b.x,y:b.y-130,s:'破盾'})}
    if(f.ev)strike(cl,f.ev,false);
  }
  bossStep();
  G.i++;G.t+=DT;
  G.snaps.push(view());
  if(b.hp<=0)return win();
  /* 時間到了但絕招還沒砍下去，等它砍完 */
  const pending=h.seq||G.clones.some(c=>c.alive&&G.i<=c.rec.lastHit);
  if((G.t>=ROUND-1e-6&&!pending)||h.hp<=0)endRound();
}
const SEAL=2.6;
function bodies(b){
  if(G.n===3)return[{x:b.x-72,y:b.y,r:40},{x:b.x+72,y:b.y,r:40},{x:b.x,y:b.y-6,r:40}];
  return[{x:b.x,y:b.y,r:G.L.radius}];
}
/* 一個點有沒有在紅色範圍裡 */
function inWarn(a,w){
  if(w.type==='multi')return w.list.some(o=>inWarn(a,o));
  if(w.type==='rect')return a.x>w.x&&a.x<w.x+w.w&&a.y>w.y&&a.y<w.y+w.h;
  if(w.type==='line'){const dx=Math.cos(w.a),dy=Math.sin(w.a),px=a.x-w.x,py=a.y-w.y,al=px*dx+py*dy;return al>-30&&al<w.len+30&&Math.abs(px*dy-py*dx)<w.wide/2}
  const d=Math.hypot(a.x-w.x,a.y-w.y);return d<w.r&&(w.type!=='cone'||Math.abs(angDiff(Math.atan2(a.y-w.y,a.x-w.x),w.a))<w.half);
}
function bossStep(){
  const b=G.boss,h=G.hero,D_=G.D;
  b.flash-=DT;b.broken-=DT;b.slam-=DT;b.cutT-=DT;b.moving=false;b.seal[0]-=DT;b.seal[1]-=DT;b.flinch-=DT;
  if(!b.rage&&b.hp<G.L.hp*.3&&b.hp>0){b.rage=true;fx({k:'rage',x:b.x,y:b.y})}
  if(b.down>0){b.down-=DT;return}
  const alive=[...G.clones.filter(c=>c.alive),h];
  /* 目標：有明顯更近的人才換 */
  let near=alive.reduce((a,c)=>dist(c,b)<dist(a,b)?c:a,alive[0]);
  if(!alive.includes(b.target)||dist(near,b)<dist(b.target,b)-45)b.target=near;
  const tg=b.target,to=Math.atan2(tg.y-b.y,tg.x-b.x);
  if(b.charge){ /* 衝撞中 */
    const c=b.charge;c.t+=DT;const q=Math.min(1,c.t/.22);
    b.x=lerp(c.x,c.x1,q);b.y=lerp(c.y,c.y1,q);b.moving=true;
    if(q>=1){b.charge=null;b.broken=1.5;fx({k:'dust',x:b.x,y:b.y});fx({k:'text',x:b.x,y:b.y-130,s:'暈眩',quiet:true})}
    return;
  }
  if(b.warn){
    b.warn.t-=DT;
    if(b.warn.t<=0){
      const w=b.warn;b.warn=null;
      const inside=a=>inWarn(a,w);
      if(w.type==='line'){b.charge={x:b.x,y:b.y,x1:clamp(w.x+Math.cos(w.a)*w.len,70,380),y1:clamp(w.y+Math.sin(w.a)*w.len,300,590),t:0};fx({k:'chargefx',x:b.x,y:b.y,x1:b.charge.x1,y1:b.charge.y1})}
      else if(w.type==='multi')for(const o of w.list)fx({k:'slam',...o});
      else if(w.type==='rect')fx({k:'slam',type:'circle',x:w.x+w.w/2,y:w.y+w.h/2,r:w.w*.52});
      else fx({k:'slam',...w});
      sfx('slam');b.slam=.3;
      for(const cl of G.clones)if(cl.alive&&inside(cl)){cl.alive=false;fx({k:'poof',x:cl.x,y:cl.y})}
      if(h.from&&G.t-h.from.t<PERFECT&&(inside(h.from)||inside(h))&&!(h.inv<=0&&inside(h))){
        h.from=null;h.boost=true;h.dcd=0;G.ult=Math.min(100,G.ult+34);
        const rec=G.rec.frames[G.rec.frames.length-1];if(rec)rec.pf=true;
        fx({k:'perfect',x:h.x,y:h.y});fx({k:'text',x:h.x,y:h.y-92,s:'絕招 ＋1',quiet:true});
        if(G.n===2){b.broken=2;fx({k:'text',x:b.x,y:b.y-130,s:'破盾'})}
      }
      if(h.inv<=0&&inside(h)){h.hp=Math.max(0,h.hp-D_.dmg*(1-.06*data.up.def));h.inv=.5;h.hurt=.3;G.tookHit=true;sfx('hurt');G.freeze=.08;G.combo=0;fx({k:'hurt',x:h.x,y:h.y})}
    }
    return;
  }
  if(G.n===2){
    b.face+=clamp(angDiff(to,b.face),-1.5*DT,1.5*DT);
    if(dist(tg,b)>78){b.x+=Math.cos(to)*42*DT;b.y+=Math.sin(to)*42*DT;b.moving=true}
  }else if(G.n===4){
    if(b.broken>0)return;b.face=to;
    if(dist(tg,b)>110){b.x+=Math.cos(to)*30*DT;b.y+=Math.sin(to)*30*DT;b.moving=true}
  }else if(G.n===5){
    b.face=to;
    if(dist(tg,b)>120){b.x+=Math.cos(to)*46*DT;b.y+=Math.sin(to)*46*DT;b.moving=true}
  }
  b.atkT-=DT;
  if(b.atkT>0)return;
  const warn=(o,T)=>({...o,t:T*D_.warn,T:T*D_.warn}),wait=v=>b.atkT=v*D_.rate*(b.rage?.8:1);
  if(G.n===1){
    wait(2.5);b.warn=b.k%2===0?warn({type:'ring',x:b.x,y:b.y,r:114},.95):warn({type:'spot',x:tg.x,y:tg.y,r:54},.9);b.k++;
  }else if(G.n===2){
    if(dist(tg,b)<160){wait(2.5);b.warn=warn({type:'cone',x:b.x,y:b.y,r:128,a:b.face,half:.9},.9)}
  }else if(G.n===3){
    wait(2.3);const k=b.k%3;
    b.warn=k===2?warn({type:'spot',x:tg.x,y:tg.y,r:60},.95):warn({type:'rect',x:k?b.x+4:b.x-184,y:b.y-70,w:180,h:190},1.1);b.k++;
  }else if(G.n===4){
    wait(2.7);
    if(dist(tg,b)<84)b.warn=warn({type:'ring',x:b.x,y:b.y,r:100},.85);
    else b.warn=warn({type:'line',x:b.x,y:b.y,a:to,len:Math.min(330,dist(tg,b)+80),wide:78},.95);
  }else{
    const low=b.hp<G.L.hp/2;wait(low?2:2.5);const k=b.k%3;
    const spot=(px,py,r)=>({type:'spot',x:clamp(px,BOUND.x0,BOUND.x1),y:clamp(py,BOUND.y0,BOUND.y1),r});
    if(k===0)b.warn=warn({type:'multi',list:[spot(tg.x,tg.y,56),spot(2*b.x-tg.x,2*b.y-tg.y,56)]},1);
    else if(k===1)b.warn=warn({type:'ring',x:b.x,y:b.y,r:108},.95);
    else b.warn=warn({type:'multi',list:[spot(tg.x,tg.y,48),spot(450-tg.x,tg.y,48),...(low?[spot(tg.x,850-tg.y,48)]:[])]},1);
    b.k++;
  }
}
function view(){
  const h=G.hero,b=G.boss;
  const act=(a,ghost)=>({x:a.x,y:a.y,face:a.face,char:a.char,id:a.id,ghost,act:a.act,dur:a.dur,kind:a.kind,w:a.w,u:a.u&&{...a.u},dash:!!a.dash,charge:a.charge||0,hurt:ghost?0:a.hurt,moving:a.moving,inv:ghost?0:a.inv});
  return{t:G.t,round:G.round,fx:G.fx,
    a:[...G.clones.filter(c=>c.alive).map(c=>act(c,true)),act(h,false)],
    b:{x:b.x,y:b.y,face:b.face,hp:b.hp,flash:b.flash,broken:b.broken,slam:b.slam||0,cut:b.cutT||0,moving:b.moving,seal:[b.seal[0],b.seal[1]],poise:b.poise,down:b.down,flinch:b.flinch,rage:b.rage,warn:b.warn&&{...b.warn}},
    hp:h.hp,maxhp:h.maxhp,combo:G.combo,dcd:h.dcd};
}
function endRound(){
  G.recs.push(G.rec);
  G.mode='rewind';G.rw=G.snaps.length-1;G.rwT=0;particles.length=0;sfx('rewind');
}
function afterRewind(){
  G.round++;
  if(G.round>=ROUNDS){G.mode='over';return showFail()}
  startRound();
}
function retryRound(){if(G&&(G.mode==='play'||G.mode==='ready')){G.ult=G.ultStart;startRound()}}
function win(){
  const used=G.round+1,stars=used<=2?3:used===3?2:1;
  const k=skey(G.n,G.d),c=data.clears[k]||0,prev=data.stars[k]||0;
  let reward=rewardOf(G.n,G.d);
  const bonus=(G.tookHit?0:Math.round(reward*.1))+(c?Math.round(BASE[G.n]*G.D.mult*.1*Math.max(0,stars-prev)):0);
  const fresh=c?'':unlocks(G.n,G.d);
  reward+=bonus;
  data.ink+=reward;data.stars[k]=Math.max(prev,stars);data.clears[k]=c+1;Store.save(data);
  G.result={used,stars,reward,bonus,clear:c,fresh};
  G.mode='slay';G.slay=0;particles.length=0;slowT=0;shake=0;ptr=null;ui.innerHTML='';sfx('kill');
}


/* ---------- 戰鬥畫面 ---------- */
function drawWarn(w){
  if(w.type==='multi'){for(const o of w.list)drawWarn({...o,t:w.t,T:w.T});return}
  const p=1-w.t/w.T,pulse=.5+.5*Math.sin(p*p*60);
  x.save();x.translate(w.x,w.y);
  if(w.type==='line')x.rotate(w.a);
  const path=(r,k=1)=>{x.beginPath();
    if(w.type==='cone'){x.moveTo(0,0);x.arc(0,0,r,w.a-w.half,w.a+w.half);x.closePath()}
    else if(w.type==='line')x.rect(0,-w.wide/2,w.len*k,w.wide);
    else if(w.type==='rect')x.rect(w.w*(1-k)/2,w.h*(1-k)/2,w.w*k,w.h*k);
    else x.arc(0,0,r,0,7)};
  path(w.r);x.fillStyle=`rgba(190,44,34,${.12+pulse*.08})`;x.fill();x.strokeStyle='rgba(190,44,34,.85)';x.lineWidth=3;x.setLineDash([12,7]);x.lineDashOffset=-time*40;x.stroke();x.setLineDash([]);
  path(w.r*p,p);x.fillStyle='rgba(190,44,34,.3)';x.fill();
  if(w.type==='rect')x.translate(w.w/2,w.h/2);else if(w.type==='line'){x.translate(w.len*.6,0);x.rotate(-w.a)}
  if(p>.55)stamp('危',0,-6,30,(p-.55)*6,'#be2c22','#f6f0e2');
  x.restore();
}
function drawStake(b,wind){
  const s=.36,hit=b.flash>0?Math.sin(b.flash*90)*.06:0,spin=b.warn&&b.warn.type==='ring'?wind*wind*26:b.slam>0?26+(1-b.slam/.3)*6:Math.sin(time*1.2)*.25;
  x.save();x.translate(b.x,b.y);x.scale(s,s);x.rotate(hit+Math.sin(time*2)*.008);
  const sq=1-wind*.06+(b.slam>0?.07*Math.sin(b.slam/.3*Math.PI):0);x.scale(2-sq,sq);
  part('s_post',-108,0);part('s_post',112,0,0,{sx:-1});
  const c=Math.cos(spin),front=Math.sin(spin)>=0;
  const bar=()=>part('s_bar',0,-262,Math.sin(spin)*.06,{sx:Math.abs(c)<.18?.18*Math.sign(c||1):c});
  if(!front)bar();part('s_body',0,0);if(front)bar();
  x.restore();
}
function drawGuard(b,wind){
  const s=.34,w=b.moving?Math.sin(time*7):0,br=Math.sin(time*2.2);
  const fx_=Math.cos(b.face),fy=Math.sin(b.face),back=fy<-.3;
  const slam=b.slam>0?b.slam/.3:0;
  x.save();x.translate(b.x,b.y-(b.moving?Math.abs(Math.cos(time*7))*3:0));x.scale(s,s);
  if(b.flash>0)x.translate(Math.sin(b.flash*120)*12,0);
  const broken=b.broken>0;
  const shield=()=>part('b_shield',broken?150:fx_*70,broken?-70:-190+br*4+wind*30,broken?1.1:fx_*.12,{sx:broken?.8:back?.72:1-Math.abs(fx_)*.3});
  if(back&&!broken)shield();
  part('b_leg',-52,-205,w*.35,{sx:-1});part('b_leg',52,-205,-w*.35);
  x.translate(0,br*4+wind*14-slam*10);x.rotate(broken?-.14:fx_*.05+w*.03);
  const raise=wind*2.5-slam*.5;
  part('b_arm',-88,-326,.18+br*.05+raise);part('b_arm',88,-326,-.18-br*.05-raise,{sx:-1});
  part('b_torso',0,-205,0,{sy:1+br*.012});part('b_head',0,-352+br*5,fx_*.14+(broken?Math.sin(time*9)*.1:0));
  if(!back||broken)shield();
  x.restore();
}
function drawGate(b,wind){
  x.save();x.translate(b.x,b.y+14);x.scale(.46,.46);
  if(b.flash>0)x.translate(Math.sin(b.flash*120)*8,0);
  const open=b.slam>0?Math.sin(b.slam/.3*Math.PI)*16:0;
  part('t_door',-124-open,0);part('t_door',124+open,0,0,{sx:-1});
  part('t_post',-190,0);part('t_post',190,0);
  part('t_lintel',0,-268-wind*10);
  if(!SILMODE)for(const side of[0,1]){
    const lit=b.seal&&b.seal[side]>0,px=(side?1:-1)*156,py=-118;
    x.save();x.translate(px,py);
    if(lit){const g=x.createRadialGradient(0,0,10,0,0,110);g.addColorStop(0,'rgba(255,196,70,.9)');g.addColorStop(1,'rgba(255,160,40,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,110,0,7);x.fill()}
    x.fillStyle=lit?'#ffcf55':'#3a3432';x.beginPath();x.arc(0,0,54,0,7);x.fill();x.lineWidth=10;x.strokeStyle='#181514';x.stroke();
    if(lit){x.lineWidth=8;x.strokeStyle='#be2c22';x.beginPath();x.arc(0,0,70,-1.57,-1.57+6.283*b.seal[side]/SEAL);x.stroke()}
    txt(side?'右':'左',0,3,50,lit?'#181514':'#d8cdb4');x.restore();
  }
  x.restore();
}
function drawBeast(b,wind){
  const run=b.moving?time*16:0,stun=b.broken>0,dir=Math.cos(b.face)<0?-1:1;
  x.save();x.translate(b.x,b.y+6);x.scale(.36*dir,.36);
  if(b.flash>0)x.translate(Math.sin(b.flash*120)*12,0);
  x.translate(-wind*34,wind*14+(stun?16:Math.sin(time*2.4)*4));
  const leg=(px,ph)=>part('q_leg',px,-96,b.moving?Math.sin(run+ph)*.6:Math.sin(wind*20+ph)*wind*.2);
  leg(-116,2);leg(70,0);part('q_body',0,0,stun?.06:-wind*.05);leg(-70,0);leg(112,2);
  part('q_head',132,-78+wind*40+(stun?44:0),stun?.35+Math.sin(time*9)*.08:wind*.12,{sx:.92});
  x.restore();
  if(stun&&!SILMODE)for(let i=0;i<3;i++){const a=time*5+i*2.1;txt('✦',b.x+dir*46+Math.cos(a)*26,b.y-76+Math.sin(a)*8,18,'#f2b632')}
}
function drawMirror(b,wind){
  x.save();x.translate(b.x,b.y-78);
  if(!SILMODE){
    const g=x.createRadialGradient(0,0,20,0,0,104);g.addColorStop(0,'rgba(190,225,255,.75)');g.addColorStop(1,'rgba(90,150,240,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,104,0,7);x.fill();
    x.strokeStyle='#cfe4ff';x.lineWidth=4;x.beginPath();x.arc(0,0,58+wind*8,0,7);x.stroke();
    for(let i=0;i<8;i++){const a=time*.8+i*.785;x.save();x.rotate(a);x.translate(0,-72-wind*14);x.fillStyle=i%2?'#eaf4ff':'#7fb4ff';x.beginPath();x.moveTo(0,-13);x.lineTo(6,0);x.lineTo(0,13);x.lineTo(-6,0);x.fill();x.restore()}
  }
  x.restore();
  const dir=Math.cos(b.face)<-.05?-1:1,atk=b.slam>0?1-b.slam/.3:null;
  const pose=poseFor({t:time,moving:b.moving,atk,kind:4,charge:wind,w:'moon'});
  drawHero('ronin',b.x,b.y+4,.37,dir,pose,{key:'mk',dt:.016,t:time,w:'moon',swinging:atk!=null});
  if(!SILMODE){x.save();x.translate(b.x,b.y-150-pose.hop*.37);x.fillStyle='#f2c34e';x.strokeStyle='#181514';x.lineWidth=2;x.beginPath();x.moveTo(-18,8);x.lineTo(-22,-12);x.lineTo(-9,-2);x.lineTo(0,-18);x.lineTo(9,-2);x.lineTo(22,-12);x.lineTo(18,8);x.closePath();x.fill();x.stroke();x.restore()}
}
const BOSSDRAW={1:drawStake,2:drawGuard,3:drawGate,4:drawBeast,5:drawMirror};
function drawActor(a,dt,t){
  const dir=Math.cos(a.face)<-.05?-1:1,atk=a.act>0?1-a.act/a.dur:null;
  const pose=poseFor({t,moving:a.moving,atk,kind:a.kind,dash:a.dash,hurt:a.hurt,charge:a.charge,w:a.w,u:a.u,seed:a.ghost?a.id.charCodeAt(1):0});
  shadow(a.x,a.y,24-pose.hop*.05);
  if(a.dash)for(let i=3;i>0;i--)if(i<3)drawHero(a.char,a.x-Math.cos(a.face)*i*34,a.y-Math.sin(a.face)*i*34,.27,dir,pose,{ghost:true,alpha:.22*(3-i),key:a.id+'d'+i,dt,t,trail:false,w:a.w});
  const uq=a.u,flying=uq&&(uq.c==='gakuto'?uq.t>.34&&uq.t<.5:uq.t>.2&&uq.t<.82);
  drawHero(a.char,a.x,a.y,.27,dir,pose,{ghost:a.ghost,alpha:a.ghost&&!SILMODE?.7:(a.inv>0&&!uq&&Math.floor(t*20)%2?.5:1),key:a.id,dt,t,w:a.w,swinging:flying||(atk!=null&&atk>.14&&atk<.6)});
  if(!a.ghost&&G.hero.boost&&(G.mode==='play'||G.mode==='tut')){x.save();x.translate(a.x,a.y);x.scale(1,.38);brushArc(0,0,42,time*6,time*6+5,9,'#ffb02e',.95);x.restore()}
}
function drawScene(v,dt,split=0){
  const b=v.b,h=v.a[v.a.length-1];
  if(b.warn)drawWarn(b.warn);
  x.save();x.translate(h.x,h.y);x.scale(1,.34);brushArc(0,0,32,time*2,time*2+5.6,9,'#be2c22',.95);x.restore();
  const wind=b.warn?1-b.warn.t/b.warn.T:0;
  const boss=()=>{
    if(G.n===2&&b.broken<=0){x.save();x.translate(b.x,b.y);x.scale(1,.55);brushArc(0,0,70,b.face-1.15,b.face+1.15,14,'#8a6a3c',.8);x.restore()}
    x.save();
    const bw=G.n===3?150:80;
    if(b.down>0){ /* 倒下：往一邊癱，快起來時抖一下 */
      const k=Math.min(1,(2-b.down)/.18),shk=b.down<.4?Math.sin(time*60)*4:0;
      x.translate(b.x+shk,b.y+14);x.rotate((G.n===3?.12:.5)*k);x.scale(1+.08*k,1-.2*k);x.translate(-b.x,-b.y-14);
    }else if(b.flinch>0){const k=b.flinch/.22;x.translate(b.x,b.y+14);x.rotate(-.13*k);x.scale(1+.07*k,1-.08*k);x.translate(-b.x,-b.y-14-8*k)}
    if(b.rage&&!SILMODE){const g=x.createRadialGradient(b.x,b.y-50,20,b.x,b.y-50,bw+60);g.addColorStop(0,`rgba(230,50,30,${.42+.2*Math.sin(time*9)})`);g.addColorStop(1,'rgba(230,50,30,0)');x.fillStyle=g;x.beginPath();x.arc(b.x,b.y-50,bw+60,0,7);x.fill()}
    BOSSDRAW[G.n](b,wind);
    x.restore();
    if(b.down>0&&!SILMODE){
      for(let i=0;i<4;i++){const a=time*5+i*1.57;txt('★',b.x+Math.cos(a)*44,b.y-130+Math.sin(a)*12,22,'#f2b632')}
      stamp('破！',b.x,b.y+40,34,(2-b.down)*5,'#be2c22','#fff6da');
    }
    if(G.n===2&&b.broken>0)txt('破盾！',b.x,b.y+26,17,'#be2c22');
  };
  if(b.cut>0)split=Math.max(split,Math.sin(Math.min(1,(.6-b.cut)/.6)*Math.PI)*.32);
  const list=[...v.a,{boss:1,y:b.y}].sort((p,q)=>p.y-q.y);
  for(const a of list){
    if(!a.boss){drawActor(a,dt,v.t+(G.mode==='ready'?time:0));continue}
    shadow(b.x,b.y,G.n===3?150:G.n===1?64:60);
    if(!split){boss();continue}
    for(const side of[-1,1]){
      x.save();x.beginPath();
      if(side<0){x.moveTo(-50,-50);x.lineTo(500,-50);x.lineTo(500,b.y-135);x.lineTo(-50,b.y+25)}else{x.moveTo(-50,b.y+25);x.lineTo(500,b.y-135);x.lineTo(500,850);x.lineTo(-50,850)}
      x.clip();x.translate(side*split*30,side*split*(side<0?34:8));x.globalAlpha=1-Math.max(0,split-.6)*2.5;boss();x.restore();
    }
  }
}
function bar(px,py,w,h,f,lag,col){
  x.save();x.translate(px,py);x.transform(1,0,-.35,1,h*.35,0);
  x.fillStyle='#181514';x.fillRect(-3,-3,w+6,h+6);x.fillStyle='#d8cdb4';x.fillRect(0,0,w,h);
  x.fillStyle='#fff6da';x.fillRect(0,0,w*lag,h);x.fillStyle=col;x.fillRect(0,0,w*Math.max(0,f),h);
  x.fillStyle='rgba(255,255,255,.25)';x.fillRect(0,1,w*Math.max(0,f),h*.3);x.restore();
}
let lagB=1,lagH=1,lastSec=99;
function drawHUD(v,dt){
  const night=G.n===2||G.n===5,ink=night?'#f6f0e2':'#181514',fc=night?'14,17,32':'240,232,214';
  const fade=x.createLinearGradient(0,0,0,205+PT);fade.addColorStop(0,`rgba(${fc},.9)`);fade.addColorStop(.7,`rgba(${fc},.68)`);fade.addColorStop(1,`rgba(${fc},0)`);x.fillStyle=fade;x.fillRect(0,0,W,215+PT);
  x.save();x.translate(0,PT);
  const nw=G.L.name.length*19+20;
  x.fillStyle='#be2c22';x.beginPath();x.moveTo(0,20);x.lineTo(nw+14,20);x.lineTo(nw+2,52);x.lineTo(0,52);x.fill();
  txt(G.L.name,11,37,18,'#f6f0e2','left');txt(`第${'一二三四五'[G.n-1]}關${G.d?'・'+G.D.name:''}`,12,70,13,night?'#c9c4b8':'#6c6152','left',700);
  /* 置中大倒數 */
  const left=Math.max(0,ROUND-v.t),sec=Math.ceil(left-.001),urgent=left<=3&&G.mode==='play',frac=left%1||1;
  x.save();x.translate(225,58);const k=urgent?1+Math.max(0,frac-.7)*1.1:1+Math.max(0,frac-.85)*.5;x.scale(k,k);
  x.fillStyle=urgent?'#be2c22':'#181514';x.beginPath();x.arc(0,0,44,0,7);x.fill();
  x.lineWidth=7;x.lineCap='round';x.strokeStyle='rgba(24,21,20,.16)';x.beginPath();x.arc(0,0,52,0,7);x.stroke();
  x.strokeStyle=urgent?'#181514':'#be2c22';x.beginPath();x.arc(0,0,52,-Math.PI/2,-Math.PI/2+Math.PI*2*left/ROUND);x.stroke();
  x.save();x.rotate(-v.t*.63);x.globalAlpha=.35;if(IMG.enso)x.drawImage(IMG.enso,-62,-62,124,124);x.restore();
  txt(String(sec),0,3,58,'#f6f0e2');x.restore();
  const f=v.b.hp/G.L.hp,hf=v.hp/v.maxhp;lagB=Math.max(f,lagB-dt*.35);lagH=Math.max(hf,lagH-dt*.35);
  bar(22,122,404,17,f,lagB,v.b.rage?'#e8481f':'#be2c22');
  x.save();x.font=`900 14px ${SERIF}`;x.textAlign='center';x.textBaseline='middle';x.lineWidth=4;x.lineJoin='round';x.strokeStyle='#181514';
  const hpt=`${Math.ceil(v.b.hp*10).toLocaleString()} / ${(G.L.hp*10).toLocaleString()}`;x.strokeText(hpt,225,131);x.fillStyle='#fffaf0';x.fillText(hpt,225,131);x.restore();
  /* 架勢條：打滿敵人就倒 */
  const po=v.b.down>0?v.b.down/2:v.b.poise;x.fillStyle='rgba(24,21,20,.35)';x.fillRect(60,143,330,5);x.fillStyle=v.b.down>0?'#fff3c4':po>.75?'#ff8a2a':'#e2b25c';x.fillRect(225-165*po,143,330*po,5);
  txt('我',24,162,15,ink);bar(42,155,180,11,hf,lagH,night?'#3f6fb0':'#181514');
  for(let i=0;i<4;i++){
    x.save();x.translate(322+i*30,160);x.rotate(Math.PI/4);const on=i===v.round,s=on?9+Math.sin(time*6):7;
    if(i<=v.round){x.fillStyle=on?'#be2c22':'#59627a';x.fillRect(-s,-s,s*2,s*2)}else{x.strokeStyle=night?'rgba(246,240,226,.6)':'rgba(24,21,20,.45)';x.lineWidth=2;x.strokeRect(-s,-s,s*2,s*2)}x.restore();
  }
  if(v.combo>1){const pop=1+Math.max(0,G.comboT-1.45)*4,hot=v.combo>=8;x.save();x.translate(390,224);x.rotate(-.12);x.scale(pop,pop);stamp(String(v.combo),0,0,hot?66:50,1,hot?'#be2c22':'#181514','#f6f0e2');stamp(hot?'亂舞！':'連斬',0,hot?44:36,18,1,'#be2c22','#f6f0e2');x.restore()}
  x.restore();
}
function drawStick(){
  x.save();x.translate(0,VH-800);
  const g=x.createLinearGradient(0,620,0,H);g.addColorStop(0,'rgba(24,21,20,0)');g.addColorStop(1,'rgba(24,21,20,.55)');x.fillStyle=g;x.fillRect(0,620,W,H-620);
  const one=data.onehand&&G.mode!=='tut',home=(data.lefty!==one)?W-88:88,on=ptr&&ptr.moved>8,bx=on?ptr.ax:home,by=on?ptr.ay-(VH-800):712;
  let dx=on?ptr.x-ptr.ax:0,dy=on?ptr.y-ptr.ay:0;const l=Math.hypot(dx,dy);if(l>42){dx*=42/l;dy*=42/l}
  x.save();x.globalAlpha=on?.95:.7;x.translate(bx,by);
  x.fillStyle='rgba(246,240,226,.35)';x.beginPath();x.arc(0,0,54,0,7);x.fill();brushArc(0,0,54,-1.2,4.6,8,'#181514',.8);
  x.fillStyle='#181514';x.beginPath();x.arc(dx,dy,25,0,7);x.fill();x.strokeStyle='#f6f0e2';x.lineWidth=2;x.beginPath();x.arc(dx,dy,18,0,7);x.stroke();
  x.fillStyle='#181514';for(let i=0;i<4;i++){x.save();x.rotate(i*Math.PI/2);x.beginPath();x.moveTo(0,-72);x.lineTo(7,-62);x.lineTo(-7,-62);x.fill();x.restore()}
  x.restore();txt(one?'拖曳移動・快滑閃避':'移動',one?225:home,784,13,'#f6f0e2','center',700);
  if(G.mode==='tut'&&G.tut.i===0){const k=(time*1.4)%1;x.strokeStyle=`rgba(190,44,34,${1-k})`;x.lineWidth=6;x.beginPath();x.arc(home,712,58+k*34,0,7);x.stroke()}
  x.restore();
}
const SLAY=2.7,PERFECT=.28;
const ULT={gakuto:{name:'一文字',mul:9},ronin:{name:'亂櫻',mul:6}};
function renderBattle(dt){
  renderFight(dt);drawCine(G.snaps.length?G.snaps[G.snaps.length-1]:view(),dt);
}
function renderFight(dt){
  let v;
  if(G.mode==='rewind')v=G.snaps[Math.max(0,Math.floor(G.rw))];
  else if(G.mode==='replay'||G.mode==='done')v=G.snaps[clamp(Math.floor(G.rp),0,G.snaps.length-1)];
  else v=G.snaps.length?G.snaps[G.snaps.length-1]:view();
  const sl=G.mode==='slay'?G.slay:-1,sil=sl>=0&&sl<1.45,full=(c)=>{x.fillStyle=c;x.fillRect(-80,-OY-80,W+160,VH+160)};
  cover(1,0,IMG['bg'+G.n]);if(!sil)scenery(dt);
  x.save();x.translate(0,OY);
  if(shake>.3){x.translate((Math.random()-.5)*shake*data.shake/2,(Math.random()-.5)*shake*data.shake/2);shake*=Math.pow(.0004,dt)}
  let z=1+zoom,zx=v.b.x,zy=v.b.y-60;zoom*=Math.pow(.002,dt);
  if(G.mode==='ready'&&!G.round){const q=1-G.wait/G.waitT;z=1+.35*(1-ease(clamp((q-.45)/.5,0,1)))}
  if(sl>=0)z=sl<1.45?1.16+.1*sl:1.22;
  x.translate(zx,zy);x.scale(z,z);x.translate(-zx,-zy);
  if(sil){
    /* 紅底黑影的終結畫面 */
    full('#be2c22');x.fillStyle='#f6f0e2';x.beginPath();x.arc(v.b.x,v.b.y-60,150+sl*30,0,7);x.fill();
    for(let i=0;i<34;i++){const a=i*.185+((i*7)%5)*.02;x.fillStyle='rgba(24,21,20,.5)';x.beginPath();x.moveTo(v.b.x+Math.cos(a)*(190+(i*37)%90),v.b.y-60+Math.sin(a)*(190+(i*37)%90));x.lineTo(v.b.x+Math.cos(a-.018)*760,v.b.y-60+Math.sin(a-.018)*760);x.lineTo(v.b.x+Math.cos(a+.018)*760,v.b.y-60+Math.sin(a+.018)*760);x.fill()}
  }else{
    if(inked)x.drawImage(decal,0,0,W,800);ambient(dt);
    if(sl>=0){const gr=x.createRadialGradient(v.b.x,v.b.y-60,20,v.b.x,v.b.y-60,520);gr.addColorStop(0,'rgba(24,21,20,0)');gr.addColorStop(1,'rgba(24,21,20,.7)');x.fillStyle=gr;full(gr)}
  }
  SILMODE=sil;
  const vv=sl>=0?{...v,b:{...v.b,warn:null,flash:0},a:v.a.map(a=>({...a,inv:0}))}:v;
  drawScene(vv,dt,sl>=0?ease(clamp((sl-1.5)/.9,0,1)):0);
  SILMODE=false;
  if(sil){
    /* 每道身影各補一刀 */
    const n=Math.max(4,v.a.length*2);
    for(let i=0;i<n;i++){const t0=.18+i*(.82/n),q=(sl-t0)/.09;if(q<0)continue;const a=i*2.3+.4,L=520,k=Math.min(1,q),w=Math.max(3,22-q*3);
      x.save();x.translate(v.b.x+Math.sin(i*5)*26,v.b.y-60+Math.cos(i*3)*40);x.rotate(a);
      for(const[ww,c]of[[w,'#181514'],[w*.45,'#fffaf0']]){x.fillStyle=c;x.beginPath();x.moveTo(-L/2,0);x.quadraticCurveTo(0,-ww,-L/2+L*k,0);x.quadraticCurveTo(0,ww,-L/2,0);x.fill()}x.restore()}
  }
  if(v.b.rage&&G.mode==='play'){const gr=x.createRadialGradient(225,400,230,225,400,540);gr.addColorStop(0,'rgba(190,44,34,0)');gr.addColorStop(1,`rgba(190,44,34,${.3+.12*Math.sin(time*6)})`);x.fillStyle=gr;x.fillRect(-60,-OY-60,W+120,VH+120)}
  drawParticles(dt);
  if(G.mode==='play'&&ROUND-v.t<=3){const left=ROUND-v.t,f=left%1||1;x.save();x.globalAlpha=.16+.3*f;x.translate(225,300);x.scale(1+(1-f)*.25,1+(1-f)*.25);txt(String(Math.ceil(left-.001)),0,0,190,'#be2c22');x.restore();
    const gr=x.createRadialGradient(225,400,190,225,400,520);gr.addColorStop(0,'rgba(190,44,34,0)');gr.addColorStop(1,`rgba(190,44,34,${.45*f})`);x.fillStyle=gr;x.fillRect(-60,-OY-60,W+120,VH+120)}
  x.restore();
  const bars=c=>{const q=Math.min(1,c);band(52,112,q,true,'#181514');band(VH-52,116,q,false,'#181514')};
  if(G.mode==='rewind'){
    x.fillStyle='rgba(72,84,120,.34)';x.fillRect(0,0,W,VH);
    for(let i=0;i<22;i++){x.fillStyle=`rgba(246,240,226,${.18+(i%3)*.1})`;x.fillRect((i*83)%60-30,(i*67+G.rw*11+VH*9)%VH,W+60,1+i%4)}
    x.save();x.translate(225,400+OY);x.rotate(-G.rwT*7);x.globalAlpha=.8;if(IMG.enso)x.drawImage(IMG.enso,-130,-130,260,260);
    x.strokeStyle='#181514';x.lineWidth=7;x.lineCap='round';x.beginPath();x.moveTo(0,0);x.lineTo(0,-96);x.moveTo(0,0);x.lineTo(52,20);x.stroke();x.restore();
    drawHUD(v,dt);stamp('時間倒流',225,250+OY,56,G.rwT*4,'#181514','#f6f0e2');
  }else if(G.mode==='slay'){
    if(sl<.16)x.fillStyle='rgba(255,250,240,'+(1-sl/.16)+')',x.fillRect(0,0,W,VH);
    if(sl>1.45){
      const q=clamp((sl-1.45)/.12,0,1);x.save();x.translate(v.b.x,v.b.y-55+OY);x.rotate(-.34);x.globalAlpha=1-clamp((sl-2.1)/.5,0,1);const L=900*q;x.fillStyle='#181514';x.beginPath();x.moveTo(-450,0);x.quadraticCurveTo(0,-52,-450+L,0);x.quadraticCurveTo(0,46,-450,0);x.fill();x.fillStyle='#be2c22';x.fillRect(-450,-4,L,7);x.restore();
      if(sl<1.66){x.fillStyle=`rgba(255,250,240,${(1.66-sl)*4.5})`;x.fillRect(0,0,W,VH)}
    }
    stamp('斬',225,210+OY,176,(sl-1.72)*5,'#be2c22','#f6f0e2');
  }else if(G.mode==='replay'||G.mode==='done'){
    G.rpT+=dt;bars(G.rpT*3);
    stamp('完美回放',225,56,32,G.rpT*3-.6,'#f6f0e2');txt(`${G.result.used} 道身影・${G.L.name}${G.d?'・'+G.D.name:''}`,225,90,14,'#b9ad97','center',700);
  }else{
    drawHUD(v,dt);drawStick();
    x.save();x.translate(0,OY);
    if(G.mode==='ready'){
      const q=G.waitT-G.wait,out=clamp((G.wait)/.18,0,1);
      x.save();x.globalAlpha=out;
      if(!G.round){
        band(252,116,clamp(q/.22,0,1)*out,true,'#181514');
        stamp(G.L.name,225,252,62,(q-.12)*4,'#f6f0e2');
        stamp(`第${'一二三四五'[G.n-1]}關${G.d?'・'+G.D.name:''}`,225,170,22,(q-.3)*5,'#181514','#f6f0e2');
        stamp('斬！',225,520,96,(q-1.45)*6,'#be2c22','#f6f0e2');
      }else{
        band(248,96,clamp(q/.2,0,1)*out,G.round%2===1,'#be2c22');
        stamp(`第${'一二三四'[G.round]}回`,225,248,58,(q-.1)*4,'#f6f0e2');
      }
      x.restore();
    }
    if((G.mode==='ready'&&G.round)||(G.mode==='play'&&G.t<3)){x.save();x.globalAlpha=G.mode==='play'?clamp(3-G.t,0,1):1;stamp(G.L.tip[G.round],225,G.mode==='ready'?318:232,17,1,'#181514','#f6f0e2');x.restore()}
    x.restore();
  }
}

/* ---------- 絕招演出 ---------- */
function startCine(f){
  G.cine={...f,t:0,dur:f.hero?(data.quickUlt?.8:2.1):.75,name:ULT[f.char].name};particles.length=0;slowT=0;
  sfx(f.hero?'kill':'swing');if(f.hero)sfx('charge');
}
function cineEnd(c){shake=c.hero?8:4;add({k:'flash'})}
function ultImpact(f){
  const y=f.by-50,rose=f.char==='ronin';
  sfx(f.hero?'kill':'cleave');shake=f.hero?24:12;zoom=Math.max(zoom,f.hero?.11:.04);
  add({k:'flash'});add({k:'crack',x:f.bx,y:f.by+4});add({k:'burst',x:f.bx,y,rose});add({k:'num',x:f.bx,y:y-74,s:f.d,hero:f.hero,crit:true});add({k:'ring',x:f.bx,y,r:130});
  if(rose)add({k:'crack',x:f.bx+30,y:f.by+16});
  else add({k:'cut',x:f.bx,y,a:-.3,len:330});
  paint(f.bx,y+50,-.3,true,true);paint(f.bx,y+50,2.6,true,false);
  for(let i=0;i<(f.hero?34:16);i++)add({k:'spark',x:f.bx,y,a:i*.18,v:200+Math.random()*400});
}
function stroke2(L,w,prog,cols){
  /* 一道兩頭尖的刀痕，從左掃到右 */
  const l=L*prog;if(l<4)return;
  cols.forEach((c,i)=>{const ww=w*(1-i*.38);x.fillStyle=c;x.beginPath();x.moveTo(-L/2,0);x.quadraticCurveTo(-L/2+l/2,-ww,-L/2+l,0);x.quadraticCurveTo(-L/2+l/2,ww,-L/2,0);x.fill()});
}
function petals(n,T){if(data.lite)n=n/3;for(let i=0;i<n;i++){const px=((i*73+T*(140+i%5*40))%(W+80))-40,py=((i*131+T*(90+i%7*30))%(VH+60))-30;x.save();x.translate(px,py);x.rotate(T*4+i);x.fillStyle=i%3?'#e0473a':'#f4b8ae';x.beginPath();x.ellipse(0,0,7,3.5,0,0,7);x.fill();x.restore()}}
function drawCine(v,dt){
  const c=G.cine;if(!c)return;const T=c.t,rose=c.char==='ronin',bx=c.bx,by=c.by+OY-50;
  x.save();
  if(!c.hero){ /* 分身的絕招：短版 */
    const q=T/c.dur;x.fillStyle=`rgba(12,14,28,${.55*(1-q*q)})`;x.fillRect(0,0,W,VH);
    x.translate(bx,by);x.rotate(rose?.5:-.12);x.globalAlpha=1-clamp((q-.6)/.4,0,1);stroke2(900,46,ease(clamp(q/.35,0,1)),['#181514','#6f86c4','#eef2ff']);
    x.rotate(rose?-.5:.12);stamp('殘影・'+c.name,0,-120,34,q*5,'#eef2ff','#181514');x.restore();return;
  }
  const big=(px,py,sc,ang)=>{const[w,h]=META[c.char];x.save();x.translate(px,py);x.rotate(ang||0);x.scale(sc,sc);if(IMG[c.char])x.drawImage(IMG[c.char],-w/2,-h*.82,w,h);x.restore()};
  if(T<.85){
    /* 一、定格：黑幕，角色特寫橫切進來 */
    x.fillStyle=`rgba(10,8,12,${clamp(T/.12,0,1)*.93})`;x.fillRect(0,0,W,VH);
    const q=ease(clamp((T-.08)/.22,0,1)),cy=VH*.46;
    x.save();x.beginPath();x.moveTo(-10,cy-70);x.lineTo(W+10,cy-165);x.lineTo(W+10,cy+75);x.lineTo(-10,cy+170);x.closePath();x.clip();
    x.fillStyle='#be2c22';x.fillRect(0,0,W,VH);
    for(let i=0;i<26;i++){const yy=cy-170+i*13.5,xx=((i*97+T*2600)%(W+300))-250;x.fillStyle=i%3?'rgba(24,21,20,.55)':'rgba(255,246,230,.7)';x.fillRect(W-xx,yy,110+i%5*40,2+i%3)}
    const[w,h]=META[c.char],sc=(rose?640:700)/h;if(IMG[c.char])x.drawImage(IMG[c.char],lerp(W+80,115,q)-w*sc*.5+T*30,cy-h*sc*.26,w*sc,h*sc);
    x.restore();
    for(const[ly,c2]of[[-70,'#fff6da'],[170,'#fff6da']]){x.strokeStyle=c2;x.lineWidth=5;x.beginPath();x.moveTo(-10,cy+ly);x.lineTo(W+10,cy+ly-95);x.stroke()}
    stamp('奧義',92,cy-160,30,(T-.3)*7,'#181514','#f6f0e2');
    [...c.name].forEach((ch,i)=>stamp(ch,W-78,cy-150+i*92,86,(T-.36-i*.09)*7,'#f6f0e2','#181514'));
  }else if(T<1.66){
    /* 二、亂斬：紅底黑影 */
    const q=(T-.85)/.81;
    x.fillStyle='#181514';x.fillRect(0,0,W,VH);
    x.fillStyle=rose?'#7c1712':'#be2c22';x.beginPath();x.arc(bx,by,150+q*90,0,7);x.fill();
    SILMODE=true;x.save();x.translate(bx,by+50);x.scale(1.15,1.15);x.translate(-v.b.x,-v.b.y);BOSSDRAW[G.n]({...v.b,warn:null,flash:0,slam:0,moving:false},0);x.restore();SILMODE=false;
    const n=rose?11:6;
    for(let i=0;i<n;i++){const k=(q-i/(n+2))*n;if(k<0)continue;
      x.save();x.translate(bx+Math.sin(i*4.3)*30,by+Math.cos(i*2.7)*40);x.rotate(i*2.35+.3);x.globalAlpha=clamp(1.6-k*.35,0,1);stroke2(620,rose?22:30,clamp(k*1.6,0,1),['#fff6da','#be2c22']);x.restore();
      if(k<1.1){const an=i*2.35+.3,d=lerp(-230,230,k/1.1);big(bx+Math.cos(an)*d,by+Math.sin(an)*d+40,.62,Math.cos(an)*.25)}}
    if(rose)petals(46,T);
  }else{
    /* 三、收刀：一刀橫斷整個畫面 */
    const q=(T-1.66)/(c.dur-1.66);
    x.fillStyle=`rgba(246,240,226,${1-clamp((q-.45)/.55,0,1)})`;x.fillRect(0,0,W,VH);
    x.save();x.translate(225,by);x.rotate(rose?.38:-.16);x.globalAlpha=1-clamp((q-.55)/.45,0,1);stroke2(1150,110,ease(clamp(q/.2,0,1)),['#181514','#be2c22','#fffaf0']);x.restore();
    if(rose)petals(70,T);
    x.globalAlpha=1-clamp((q-.7)/.3,0,1);stamp(c.name,225,by-170,rose?96:88,(q-.12)*5,'#181514','#f6f0e2');
  }
  x.restore();
}

/* ---------- 選單場景與開場 ---------- */
let charTab='char',previewW='base',heroWeapon='base';
let scene='home',acts={t:0,next:1.2,q:null,kind:1,left:0},preview='gakuto';
function flourish(n){acts.left=n||1+(Math.random()*3|0);acts.q=0;acts.kind=1;acts.loud=!!n;swingFx()}
let heroAt=null;
function swingFx(){
  if(!heroAt)return;const[px,py,s]=heroAt,k=acts.kind;
  add({k:{spear:'pierce',nunchaku:'nunring'}[heroWeapon]||'arc',x:px+10,y:py-s*180,a:heroWeapon==='spear'?0:k===2?-.5:k===3?.1:.35,r:s*250,w:heroWeapon,hero:true,kind:k,heavy:k===3,delay:.07});
  if(heroWeapon==='moon')add({k:'wave',x:px+10,y:py-s*180+40,a:0,r:s*250,hero:true,delay:.1});if(acts.loud)sfx('swing');
}
function heroIdle(char,px,py,s,dt,state={}){
  heroAt=[px,py,s];heroWeapon=(scene==='chars'&&charTab==='weapon')?previewW:weaponNow();
  acts.t+=dt;acts.next-=dt;
  if(acts.q!=null){acts.q+=dt/.42;if(acts.q>=(acts.left>1?.72:1)){if(--acts.left>0){acts.kind=acts.kind%3+1;acts.q=0;swingFx()}else{acts.q=null;acts.next=2.4+Math.random()*1.6}}}
  else if(acts.next<=0&&!state.kneel&&!state.raise)flourish();
  const w=(scene==='chars'&&charTab==='weapon')?previewW:weaponNow();
  const pose=poseFor({t:acts.t,atk:acts.q,kind:acts.kind,w,...state});
  shadow(px,py+4,s*120);
  if(acts.q!=null)drawHero(char,px-34*s,py,s,1,poseFor({t:acts.t,atk:Math.max(0,acts.q-.14),kind:acts.kind,w}),{ghost:true,alpha:.3,key:'mg',dt,t:acts.t,trail:false,w});
  drawHero(char,px,py,s,1,pose,{w,key:'menu'+char,dt,t:acts.t,swinging:acts.q!=null&&acts.q>.14&&acts.q<.6});
}
function renderMenu(dt){
  if(scene==='ups')cover(1,0,IMG.dojo);else backdrop(dt);
  x.save();x.translate(0,OY);
  if(scene==='ups'){ambient(dt);heroIdle(data.char,225,578,.45,dt)}
  else if(scene==='home'){
    x.save();x.translate(225,400);x.rotate(time*.12);x.globalAlpha=.2;if(IMG.enso)x.drawImage(IMG.enso,-190,-190,380,380);x.restore();
    ambient(dt);heroIdle(data.char,218,560,.66,dt);
  }else if(scene==='chars'){ambient(dt);const c=CHARS[preview];
    if(c.unlock())heroIdle(preview,215,372,.5,dt);
    else{x.save();x.globalAlpha=.3;x.filter='brightness(0)';const[w,h]=META[preview],k=.55;if(IMG[preview])x.drawImage(IMG[preview],225-w*k/2,372-h*k,w*k,h*k);x.restore();stamp('？',225,270,90,1,'#be2c22','#f6f0e2')}
  }else if(scene==='win'){
    x.save();x.translate(225,250);x.rotate(time*.25);for(let i=0;i<14;i++){x.rotate(Math.PI/7);x.fillStyle='rgba(190,44,34,.12)';x.beginPath();x.moveTo(0,0);x.lineTo(-34,-420);x.lineTo(34,-420);x.fill()}x.restore();
    ambient(dt);heroIdle(data.char,215,336,.34,dt,{raise:true});
  }else if(scene==='lose'){
    x.fillStyle='rgba(24,21,20,.55)';x.fillRect(0,-OY,W,VH);ambient(dt);heroIdle(data.char,215,392,.42,dt,{kneel:true});
  }else ambient(dt);
  drawParticles(dt);x.restore();
}
let intro=null;
function startIntro(long){intro={t:0,long,hit:{}};scene='intro';ui.innerHTML='<div class="screen" id="skip"></div>';
  document.getElementById('skip').onclick=()=>{if(intro&&intro.t>.4)endIntro()}}
function endIntro(){if(!intro||intro.done)return;intro.done=true;go(showHome)}
function once(k,fn){if(!intro.hit[k]){intro.hit[k]=1;fn()}}
function renderIntro(dt){
  intro.t+=dt;const t=intro.t,long=intro.long;
  const T=long?t:t+3.55;   /* 短版直接從揮刀那一刻開始 */
  x.fillStyle='#181514';x.fillRect(0,0,W,VH);
  x.save();x.translate(0,OY);
  if(T<.95){const q=T/.95,y=-20+420*q*q;x.fillStyle='#be2c22';x.beginPath();x.moveTo(225,y-30*q-10);x.quadraticCurveTo(236,y-6,235,y);x.arc(225,y,10,0,Math.PI);x.quadraticCurveTo(214,y-6,225,y-30*q-10);x.fill()}
  if(T>=.95&&long){
    once('drop',()=>{sfx('slam');shake=10;for(let i=0;i<26;i++)add({k:'spark',x:225,y:400,a:i*.24,v:120+Math.random()*260})});
  }
  if(long?T>=.95:true){
    const R=long?ease(clamp((T-.95)/.8,0,1))*560:600;
    x.save();x.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,r=R*(1+((i*29)%7-3)*.025);x[i?'lineTo':'moveTo'](225+Math.cos(a)*r,400+Math.sin(a)*r)}x.clip();
    x.save();if(shake>.3){x.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=Math.pow(.001,dt)}
    x.translate(0,-OY);backdrop(dt);x.translate(0,OY);ambient(dt);
    const run=ease(clamp((T-1.5)/1.3,0,1)),gather=ease(clamp((T-2.9)/.5,0,1));
    const hx=lerp(-90,225,run),moving=run>0&&run<1;
    if(T>1.5){
      const cut=T>=3.6?clamp((T-3.6)/.35,0,.99):null;
      for(let i=2;i>0;i--){const gx=lerp(lerp(-90,225,ease(clamp((T-1.5-i*.22)/1.3,0,1))),hx,gather);if(T<3.6)drawHero('gakuto',gx,590,.6,1,poseFor({t:t-i*.1,moving:run<1,charge:run>=1?gather:0}),{ghost:true,alpha:.45-i*.1,key:'in'+i,dt,t})}
      drawHero(data.char,hx,590,.6,1,poseFor({t,moving,charge:cut==null&&T>2.9?gather:0,atk:cut,kind:4}),{key:'inm',dt,t});
    }
    if(T>=3.6)once('cut',()=>{sfx('kill');shake=16;add({k:'flash'});add({k:'arc',x:240,y:470,a:.3,r:230,hero:true,kind:4,heavy:true});for(let i=0;i<30;i++)add({k:'spark',x:225,y:330,a:i*.21,v:200+Math.random()*300})});
    x.restore();drawParticles(dt);
    if(T>=3.6){
      const q=clamp((T-3.6)/.18,0,1);x.save();x.translate(225,330);x.rotate(-.42);x.fillStyle='#be2c22';const L=760*q;x.beginPath();x.moveTo(-380,0);x.quadraticCurveTo(0,-16,-380+L,0);x.quadraticCurveTo(0,14,-380,0);x.fill();x.restore();
      if(T>3.85){once('a',()=>sfx('stamp'));stamp('殘',152,190,142,(T-3.85)*5,'#181514','#f6f0e2')}
      if(T>4.12){once('b',()=>sfx('stamp'));stamp('影',300,238,142,(T-4.12)*5,'#181514','#f6f0e2')}
      if(T>4.6){x.save();x.globalAlpha=clamp((T-4.6)*3,0,1);txt('與 昨 日 的 自 己 並 肩',225,335,17,'#181514','center',700);x.restore()}
    }
    x.restore();
  }
  x.restore();
  if(long&&t>.5){x.save();x.globalAlpha=.6+Math.sin(t*4)*.2;txt('輕觸略過',225,VH-28,13,T<1.6?'#b9ad97':'#181514','center',700);x.restore()}
  if(T>(long?6.3:5.1))endIntro();
}

/* ---------- 轉場 ---------- */
let wipe=null;
function go(fn){
  if(window.__manual){fn();return}
  if(wipe)return;wipe={t:0,fn,done:false};sfx('dash');
}
function renderWipe(dt){
  o2.setTransform(2,0,0,2,0,0);o2.clearRect(0,0,W,VH);
  if(!wipe)return;wipe.t+=dt;const IN=.24,OUT=.3;
  if(wipe.t>=IN&&!wipe.done){wipe.done=true;wipe.fn()}
  for(let i=0;i<6;i++){
    const left=i%2===0,y=i*VH/6,hh=VH/6+6,d=i*.012;
    let a=0,b=1;
    if(wipe.t<IN)b=ease(clamp((wipe.t-d)/(IN-.07),0,1));else a=ease(clamp((wipe.t-IN-d)/(OUT-.07),0,1));
    const x0=a*(W+60)-30,x1=b*(W+60)-30;if(x1-x0<1)continue;
    o2.save();if(!left){o2.translate(W,0);o2.scale(-1,1)}
    o2.fillStyle=i===2?'#be2c22':'#181514';o2.beginPath();o2.moveTo(a?x0:-40,y);o2.lineTo(x1+24,y);o2.lineTo(x1-6,y+hh*.35);o2.lineTo(x1+18,y+hh*.6);o2.lineTo(x1-14,y+hh);o2.lineTo(a?x0-20:-40,y+hh);o2.fill();o2.restore();
  }
  if(wipe.t>IN+OUT+.05){wipe=null;o2.clearRect(0,0,W,VH)}
}

/* ---------- 主迴圈 ---------- */
let last=0,acc=0;
function render(dt){
  time+=dt;x.setTransform(2,0,0,2,0,0);
  if(scene==='intro')renderIntro(dt);else if(scene==='battle'&&G)renderBattle(dt);else renderMenu(dt);
  buttons();
}
function loop(ts){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(window.__manual)return;
  if(G&&!G.paused&&!wipe)tick(dt);
  render(G&&G.paused?0:dt);renderWipe(dt);
}
function tick(dt){
  if(!G)return;
  if(G.cine){const c=G.cine;c.t+=dt;
    if(!c.a&&c.t>c.dur*.42){c.a=1;sfx('hit')}
    if(!c.b&&c.t>c.dur*.72){c.b=1;sfx('cleave')}
    if(c.t>=c.dur){G.cine=null;cineEnd(c)}return}
  if(G.mode==='slay'){G.slay+=dt;if(G.slay>1.5&&!G.cutFx){G.cutFx=1;shake=24;zoom=.1;for(let i=0;i<30;i++)add({k:'shard',x:G.boss.x,y:G.boss.y-60,vx:(Math.random()-.5)*640,vy:-120-Math.random()*460,r:5+Math.random()*13,floor:G.boss.y+Math.random()*60});paint(G.boss.x,G.boss.y,-.34,true,true);paint(G.boss.x,G.boss.y,2.8,true,false);for(let i=0;i<34;i++)add({k:'spark',x:G.boss.x,y:G.boss.y-55,a:i*.19,v:120+Math.random()*320});add({k:'ring',x:G.boss.x,y:G.boss.y-50,r:140})}
    if(G.slay>SLAY){clearDecal();trails.clear();G.mode='replay';G.rp=-30;G.rpT=0;particles.length=0;showReplayUI()}return}
  if(G.freeze>0){G.freeze-=dt;return}
  if(slowT>0){slowT-=dt;dt*=.3}
  if(ptr&&ptr.moved>8)stickInput();
  acc+=dt;
  while(acc>=DT){
    acc-=DT;
    if(G.mode==='play'||G.mode==='ready'){const n=G.snaps.length,was=G.mode;step();if(G.snaps.length>n)spawn(G.snaps[G.snaps.length-1].fx);
      if(was==='ready'&&G.mode==='play'){lagB=lagH=1}
      if(G.freeze>0||G.cine){acc=0;break}}
    else if(G.mode==='tut'){step();spawn(G.fx);if(G.freeze>0||G.cine){acc=0;break}}
    else if(G.mode==='rewind'){if(G.rwT===0){clearDecal();trails.clear()}G.rwT+=DT;G.rw-=G.rwT<.45?2:11;if(G.rw<=-10&&G.rwT>1.1){afterRewind();if(G&&G.mode==='ready')for(const c of G.clones)add({k:'rise',x:c.x,y:c.y})}}
    else if(G.mode==='replay'){
      const p=Math.floor(G.rp);G.rp+=.7;const q=Math.floor(G.rp);
      if(q!==p&&G.snaps[q]){spawn(G.snaps[q].fx);if(G.cine){acc=0;break}}
      if(G.rp>G.snaps.length+36){showResult()}
    }else break;
  }
}

/* ---------- 操作 ---------- */
let ptr=null,hold=0,holdId=null;
const stage=document.getElementById('stage');
const toLocal=e=>{const r=stage.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
function stickInput(){const dx=ptr.x-ptr.ax,dy=ptr.y-ptr.ay;input.mx=dx/30;input.my=dy/30}
cv.addEventListener('pointerdown',e=>{
  e.preventDefault();
  if(scene==='home'||scene==='chars'||scene==='ups'){if(acts.q==null)flourish(3);return}
  if(!G||ptr)return;
  const p=toLocal(e);ptr={id:e.pointerId,sx:p.x,sy:p.y,ax:p.x,ay:p.y,x:p.x,y:p.y,t:performance.now(),moved:0};
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
});
cv.addEventListener('pointermove',e=>{
  if(!ptr||e.pointerId!==ptr.id)return;
  const p=toLocal(e);ptr.x=p.x;ptr.y=p.y;ptr.moved=Math.max(ptr.moved,Math.hypot(p.x-ptr.sx,p.y-ptr.sy));
  const dx=p.x-ptr.ax,dy=p.y-ptr.ay,l=Math.hypot(dx,dy);
  if(l>44){ptr.ax=p.x-dx/l*44;ptr.ay=p.y-dy/l*44}
});
function up(e){
  if(!ptr||e.pointerId!==ptr.id)return;
  /* 單手模式：快滑往那個方向閃，點一下往剛剛移動的方向閃 */
  if(data.onehand&&e.type==='pointerup'&&G&&!G.paused&&!G.cine&&G.mode==='play'){
    const p=toLocal(e),dx=p.x-ptr.sx,dy=p.y-ptr.sy,l=Math.hypot(dx,dy),ms=performance.now()-ptr.t;
    if(ms<240&&l>30)input.dash={x:dx/l,y:dy/l};
    else if(ms<200&&ptr.moved<12){const h=G.hero;input.dash={x:Math.cos(h.face),y:Math.sin(h.face)}}
  }
  input.mx=input.my=0;ptr=null;
}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function atkDown(){if(!G||G.paused||G.cine)return;input.slash=true;hold=1}
function atkUp(){hold=0}
function ultimate(){if(G&&!G.paused&&!G.cine&&G.ult>=100&&(G.mode==='play'||G.mode==='tut'))input.ult=true}
function dodge(){
  if(!G||G.paused)return;const h=G.hero;
  if(ptr&&ptr.moved>8)stickInput();
  input.dash=Math.hypot(input.mx,input.my)>.2?{x:input.mx,y:input.my}:{x:Math.cos(h.face),y:Math.sin(h.face)};
}
function buttons(){
  ui.classList.toggle('incine',!!(G&&G.cine&&G.cine.hero));
  const a=document.getElementById('atk');if(!a||!G)return;const h=G.hero,d=document.getElementById('dod');
  d.style.setProperty('--cd',clamp(h.dcd/1.2,0,1));d.classList.toggle('wait',h.dcd>0);
  a.classList.toggle('hold',!!hold);a.classList.toggle('full',h.boost);
  const u=document.getElementById('ult');u.style.setProperty('--q',G.ult/100);u.classList.toggle('ready',G.ult>=100);
  a.classList.toggle('near',G.mode==='play'&&dist(h,G.boss)<reachOf(h.char,h.w)+G.L.radius+46);
}
const keys={};
addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();keys[k]=1;
  if(k==='j'||k===' ')atkDown();if(k==='k')dodge();if(k==='l')ultimate();moveKeys()});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=0;if(k==='j'||k===' ')atkUp();moveKeys()});
function moveKeys(){input.mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);input.my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)}
document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden){hold=0;ptr=null;input.mx=input.my=0;if(G&&(G.mode==='play'||G.mode==='ready'))pause()}});

/* ---------- 介面 ---------- */
const ui=document.getElementById('ui');
function screen(html,cls=''){ui.innerHTML=`<div class="screen ${cls}">${html}</div>`;return ui.firstChild}
function on(el,sel,fn){el.querySelectorAll(sel).forEach(b=>b.addEventListener('click',()=>fn(b)))}
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest&&e.target.closest('button');
  if(!b||b.id==='atk'||b.id==='dod'||b.id==='ult')return;sfx('tap');
  const p=toLocal(e),s=document.createElement('i');s.className='splash';s.style.left=p.x+'px';s.style.top=p.y+'px';stage.appendChild(s);setTimeout(()=>s.remove(),500);
},true);
function enter(name){
  ui.classList.remove('learning');
  G=null;ptr=null;hold=0;scene=name;particles.length=0;ribbons.clear();trails.clear();heroAt=null;acts.q=null;acts.next=.7;
  if(['home','levels','ups','chars','road'].includes(name))try{sessionStorage.setItem('zy.screen',name)}catch(e){}
}
const coin='<img class="coin" src="img/ink.png" alt="墨">';
const inkTag=()=>`<button class="inktag">${coin}<b id="inkn">${data.ink}</b><em>＋</em></button>`;
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.inktag'))inkHelp()});
function inkHelp(){
  if(ui.querySelector('.pop'))return;
  const d=document.createElement('div');d.className='pop';
  const g=nextGoal();
  d.innerHTML=`<div class="popcard">${coin}<h3>墨 ${data.ink}</h3><p>打贏關卡拿墨，用來<b>修行</b>和<b>買武器</b>。<br>每一場<b>第一次</b>過拿全額，<br>重打第二次剩 20%，之後 10%。<br>沒被打到多拿 10%。</p>
    ${g?`<p class="hl_">下一筆大的：第 ${g.n} 關・${DIFF[g.d].name}　+${rewardOf(g.n,g.d)}</p>`:''}<button class="btn small red">知道了</button></div>`;
  ui.appendChild(d);d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('.btn'))d.remove()});
}
const starStr=n=>'★★★'.slice(0,n)+'☆☆☆'.slice(0,3-n);
const back='<button class="back">‹ 返回</button>';
const head=(t,s='')=>`<div class="head"><h2>${t}</h2>${s?`<div class="sub">${s}</div>`:''}</div>`;
function showHome(){
  enter('home');
  const g=nextGoal();
  const goal=g?`<button class="goal" data-go="levels"><span>下一步</span><b>過第 ${g.n} 關「${LEVELS[g.n].name}」${g.d?'・'+DIFF[g.d].name:''}</b><small>＋${rewardOf(g.n,g.d)} 墨　解鎖${unlocks(g.n,g.d)}</small></button>`
    :`<button class="goal" data-go="levels"><span>全破</span><b>十五場都過了！</b><small>新世界即將推出</small></button>`;
  const el=screen(`${inkTag()}<button class="gear" aria-label="設定"><i></i><i></i><i></i></button>${goal}
    <div class="title"><span>殘</span><span>影</span></div><div class="tagline">與 昨 日 的 自 己 並 肩</div>
    <div class="nameplate">${CHARS[data.char].name}<small>點角色看揮刀</small></div>
    <button class="hit" aria-label="揮刀"></button>
    <div class="menu"><button class="btn red big" data-go="levels">出 陣</button>
    <div class="row three"><button class="btn ${canUp()?'dot':''}" data-go="ups">修行</button><button class="btn ${canArm()?'dot':''}" data-go="chars">角色</button><button class="btn" data-go="road">路線</button></div></div>`,'home');
  on(el,'[data-go]',b=>go(({levels:showLevels,ups:showUps,chars:showChars,road:showRoad})[b.dataset.go]));
  on(el,'.hit',()=>{if(acts.q==null)flourish(3)});
  on(el,'.gear',g=>{g.classList.add('spin');setTimeout(()=>{g.classList.remove('spin');settings()},260)});
}
function settings(){
  const sw=(k,name,desc)=>`<button class="opt" data-k="${k}"><span><b>${name}</b><small>${desc}</small></span><em class="sw ${data[k]?'on':''}"><i></i></em></button>`;
  const seg=(k,name,list)=>`<div class="opt"><span><b>${name}</b></span><span class="pick">${list.map(([v,t])=>`<button data-set="${k}" data-v="${v}" class="${data[k]===v?'on':''}">${t}</button>`).join('')}</span></div>`;
  const go_=(k,name,desc,mark='▶')=>`<button class="opt" data-k="${k}"><span><b>${name}</b><small>${desc}</small></span><em class="go2">${mark}</em></button>`;
  const d=document.createElement('div');d.className='sheetwrap';
  d.innerHTML=`<div class="sheet full"><h3>設定</h3><div class="setbody">
    <h5>說明</h5>${go_('tut','遊戲教學','一步一步練一次')}${go_('a2hs','加到主畫面','動畫帶你做一次')}${go_('intro','重看開場','播一次長版動畫')}
    <h5>操作</h5>${sw('onehand','單手模式','靠近自動砍，拖曳移動、快滑或點一下閃避')}${sw('lefty','左手模式','按鈕和搖桿左右互換')}${seg('btnSize','按鈕大小',[[.85,'小'],[1,'中'],[1.18,'大']])}${seg('btnAlpha','按鈕透明度',[[1,'不透'],[.75,'半透'],[.5,'很透']])}${go_('layout','自訂按鈕位置','用手指拖到順手的地方','✥')}
    <h5>聲音</h5>${sw('sound','音效','揮刀、打擊和介面聲音')}<div class="opt"><span><b>音量</b></span><input type="range" id="vol" min="0" max="100" step="5" value="${data.vol}"></div>
    <h5>畫面</h5>${seg('shake','畫面震動',[[0,'關'],[1,'弱'],[2,'強']])}${sw('slow','見切慢動作','完美閃避時放慢時間')}${sw('nums','傷害數字','打中時跳出數字')}${sw('lite','精簡特效','手機會卡的話打開')}
    <h5>絕招</h5>${sw('quickUlt','快速絕招','只放特寫，不播完整演出')}
    <h5>進度</h5>${go_('wipe','重新開始','墨、關卡、武器全部清掉','！')}
    </div><button class="btn small red" data-k="x">完 成</button></div>`;
  ui.appendChild(d);
  const close=()=>{d.classList.add('out');setTimeout(()=>{d.remove();if(G)applyLayout()},260)};
  d.addEventListener('click',e=>{if(e.target===d)close()});
  const vol=d.querySelector('#vol');
  vol.addEventListener('input',()=>{data.vol=+vol.value;Store.save(data);if(master)master.gain.value=.8*data.vol/100});
  vol.addEventListener('change',()=>sfx('hit'));
  on(d,'[data-set]',b=>{const k=b.dataset.set;data[k]=+b.dataset.v;Store.save(data);
    b.parentNode.querySelectorAll('button').forEach(o=>o.classList.toggle('on',o===b));
    if(k==='shake'&&data.shake){const s=b.closest('.sheet');s.classList.remove('nope');void s.offsetWidth;s.classList.add('nope')}
    if(G)applyLayout()});
  let armed=0;
  on(d,'[data-k]',b=>{const k=b.dataset.k;
    if(k==='x')return close();
    if(k==='intro')return go(()=>startIntro(true));
    if(k==='tut')return go(()=>play(1,true));
    if(k==='a2hs')return showInstall();
    if(k==='layout'){d.remove();return editLayout()}
    if(k==='wipe'){
      if(Date.now()-armed>4000){armed=Date.now();b.querySelector('b').textContent='再按一次就清掉';b.classList.add('danger');return}
      const keep={sound:data.sound,vol:data.vol,lefty:data.lefty,btnSize:data.btnSize,btnAlpha:data.btnAlpha,pos:data.pos,shake:data.shake,slow:data.slow,lite:data.lite,nums:data.nums,onehand:data.onehand,quickUlt:data.quickUlt,a2hs:true,longIntro:data.longIntro};
      data=Object.assign(Store.blank(),keep);Store.save(data);return go(showHome);
    }
    data[k]=!data[k];Store.save(data);const em=b.querySelector('.sw');em.classList.toggle('on',data[k]);
    em.classList.remove('pop');void em.offsetWidth;em.classList.add('pop');
    if(G)applyLayout();
  });
}

/* ---------- 按鈕位置：x 是離「慣用手那一側」的距離，y 是離底部的距離 ---------- */
const BTN={atk:{x:18,y:30,s:122,name:'斬'},dod:{x:156,y:26,s:78,name:'閃'},ult:{x:42,y:176,s:74,name:'絕'}};
function placeBtn(el,k){
  const p=data.pos[k]||BTN[k],size=BTN[k].s*data.btnSize;
  const px=clamp(p.x,6,W-size-6),py=clamp(p.y,10,430);
  el.style.width=el.style.height=size+'px';el.style.bottom=py+'px';
  el.style.left=data.lefty?px+'px':'auto';el.style.right=data.lefty?'auto':px+'px';
  el.style.setProperty('--bs',data.btnSize);
}
function applyLayout(){
  const oh=data.onehand&&!(G&&G.mode==='tut');ui.classList.toggle('one',oh);ui.classList.toggle('lefty',!!data.lefty);
  const ob=document.getElementById('oneh');if(ob){ob.textContent=oh?'雙手':'單手';ob.classList.toggle('on',oh)}
  for(const k in BTN){const el=document.getElementById(k);if(el){placeBtn(el,k);el.style.opacity=data.btnAlpha}}
}
function editLayout(){
  const d=document.createElement('div');d.className='editor';
  d.innerHTML=`<div class="edhead"><b>拖到順手的位置</b><small>下面三顆按鈕都可以拖</small></div>
    ${Object.entries(BTN).map(([k,v])=>`<div class="edbtn ${k}" data-b="${k}"><b>${v.name}</b></div>`).join('')}
    <div class="edfoot"><button class="btn small" data-e="reset">恢復預設</button><button class="btn small red" data-e="ok">完 成</button></div>`;
  ui.appendChild(d);
  const all=()=>d.querySelectorAll('.edbtn').forEach(el=>placeBtn(el,el.dataset.b));all();
  d.querySelectorAll('.edbtn').forEach(el=>{
    let at=null;const k=el.dataset.b;
    el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);const p=toLocal(e),cur=data.pos[k]||BTN[k];at={px:p.x,py:p.y,x:cur.x,y:cur.y}});
    el.addEventListener('pointermove',e=>{if(!at)return;const p=toLocal(e),size=BTN[k].s*data.btnSize,dx=p.x-at.px;
      data.pos[k]={x:Math.round(clamp(at.x+(data.lefty?dx:-dx),6,W-size-6)),y:Math.round(clamp(at.y-(p.y-at.py)*VH/H,10,430))};placeBtn(el,k)});
    const end=()=>{if(at){at=null;Store.save(data)}};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  });
  on(d,'[data-e]',b=>{if(b.dataset.e==='reset'){data.pos={};Store.save(data);all();return}
    d.remove();if(G)applyLayout()});
}

/* ---------- 加到主畫面 ---------- */
const standalone=()=>!!navigator.standalone||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
function device(){
  const u=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1),android=/Android/.test(u);
  return{ios,android,mobile:ios||android,inApp:/ Line\/|FBAN|FBAV|Instagram|MicroMessenger|; wv\)/.test(u),iosOther:ios&&/CriOS|EdgiOS|FxiOS/.test(u)};
}
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
/* 每一步：[標題, 說明, 假手機畫面] */
function guideSteps(kind){
  const icon='img/icon192.png';
  const page=bar=>`<div class="gpage"><img src="${icon}" alt=""><b>殘影</b></div>${bar}`;
  const sheet=(rows,hot)=>`<div class="gpage dimmed"><img src="${icon}" alt=""></div><div class="gsheet">${rows.map((r,i)=>`<div class="grow_ ${i===hot?'hot':''}"><span>${r[0]}</span><i>${r[1]}</i></div>`).join('')}</div>`;
  const confirm=(word)=>`<div class="gpage dimmed"></div><div class="gdlg"><div class="gtop"><span>取消</span><b>加入主畫面</b><span class="hot">${word}</span></div><div class="gapp"><img src="${icon}" alt=""><b>殘影</b></div></div>`;
  const home=`<div class="ghome">${Array.from({length:11},()=>'<i></i>').join('')}<figure class="land"><img src="${icon}" alt=""><figcaption>殘影</figcaption></figure></div>`;
  const last=['從桌面打開','以後點這個圖示進來，全螢幕、像真的 App',home];
  if(kind==='android')return[
    ['點右上角 ⋮','在 Chrome 的右上角',page('<div class="gbar top"><u>btsai19.github.io</u><em class="hot">⋮</em></div>')],
    ['選「加到主畫面」','有些手機寫「安裝應用程式」',sheet([['新分頁','＋'],['書籤','☆'],['加到主畫面','⊞'],['設定','⚙']],2)],
    ['按「安裝」','名字不用改',confirm('安裝')],last];
  if(kind==='chrome')return[
    ['點網址列的分享','在右上角，方框加箭頭',page('<div class="gbar top"><u>btsai19.github.io</u><em class="hot share"></em></div>')],
    ['往下滑，點「加入主畫面」','清單比較下面',sheet([['拷貝','⧉'],['加入閱讀列表','∞'],['加入主畫面','⊞'],['標示','✎']],2)],
    ['右上角按「加入」','「開啟為網頁 App」保持打開',confirm('加入')],last];
  return[
    ['點下面的 ⋯','舊版 iPhone 直接有分享鈕（方框加箭頭），點它然後跳到第 3 步',page('<div class="gbar"><em>‹</em><u>btsai19.github.io</u><em class="hot">⋯</em></div>')],
    ['點「分享」','在跳出的選單裡',sheet([['分享','<em class="share"></em>'],['加入書籤','☆'],['新分頁','＋']],0)],
    ['往下滑，點「加入主畫面」','沒看到就點「檢視更多」',sheet([['拷貝','⧉'],['加入閱讀列表','∞'],['加入主畫面','⊞'],['標示','✎']],2)],
    ['右上角按「加入」','「開啟為網頁 App」保持打開',confirm('加入')],last];
}
function showInstall(done){
  const dv=device();let kind=dv.android?'android':dv.iosOther?'chrome':'ios',i=0,timer=0;
  const d=document.createElement('div');d.className='guide';ui.appendChild(d);
  const close=()=>{clearInterval(timer);d.remove();data.a2hs=true;Store.save(data);done&&done()};
  const draw=()=>{
    if(!d.isConnected)return clearInterval(timer);
    if(standalone()){d.innerHTML=`<div class="gcard"><h3>已經裝好了</h3><p>你現在就是從主畫面打開的。</p><button class="btn red" data-g="x">好</button></div>`;return bind()}
    if(dv.inApp){d.innerHTML=`<div class="gcard"><h3>先換個瀏覽器</h3><p>LINE、IG 裡面的網頁裝不了。<br>點右上角（或右下角）的選單，<br>選「用 ${dv.ios?'Safari':'Chrome'} 開啟」。</p><button class="btn red" data-g="copy">複製網址</button><button class="btn" data-g="x">之後再說</button></div>`;return bind()}
    const steps=guideSteps(kind),[title,desc,screenHtml]=steps[i],end=i===steps.length-1;
    d.innerHTML=`<div class="ghead"><h3>加到主畫面</h3><div class="pick">${[['ios','iPhone'],['android','Android']].map(([k,t])=>`<button data-os="${k}" class="${(kind==='android')===(k==='android')?'on':''}">${t}</button>`).join('')}</div></div>
      <div class="gphone k${kind} s${i} ${end?'end':''}">${screenHtml}</div>
      <div class="gtext"><span>${i+1}</span><b>${title}</b><small>${desc}</small></div>
      <div class="gdots">${steps.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
      <div class="gfoot">${installEvt&&dv.android&&!end?'<button class="btn red" data-g="auto">一鍵安裝</button>':''}
        <button class="btn small" data-g="prev" ${i?'':'disabled'}>上一步</button><button class="btn small red" data-g="${end?'x':'next'}">${end?'知道了':'下一步'}</button>
        ${end?'':`<button class="later" data-g="x">之後再說</button>`}</div>
      <i class="finger"></i>`;
    bind();
    /* 手指指到要按的地方 */
    const hot=d.querySelector('.hot'),f=d.querySelector('.finger');
    if(hot){setTimeout(()=>{if(!hot.isConnected)return;const r=hot.getBoundingClientRect(),p=toLocal({clientX:r.left+r.width/2,clientY:r.top+r.height/2});f.style.left=p.x+'px';f.style.top=(p.y*VH/H-d.offsetTop)+'px';f.classList.add('go_')},380)}else f.remove();
  };
  const bind=()=>{
    on(d,'[data-os]',b=>{kind=b.dataset.os==='android'?'android':dv.iosOther?'chrome':'ios';i=0;draw()});
    on(d,'[data-g]',b=>{const g=b.dataset.g;
      if(g==='x')return close();
      if(g==='next'){i++;return draw()}
      if(g==='prev'){i--;return draw()}
      if(g==='copy'){const t=location.href;navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>{b.textContent='已複製'},()=>{b.textContent=t});return}
      if(g==='auto'&&installEvt){installEvt.prompt();installEvt=null}
    });
  };
  draw();
}
function showLevels(){
  enter('levels');
  const g=nextGoal();
  const cards=[1,2,3,4,5].map(n=>{
    const open=openStage(n,0),L=LEVELS[n];
    const chips=DIFF.map((D_,d)=>{const o=openStage(n,d),c=data.clears[skey(n,d)]||0,now=g&&g.n===n&&g.d===d&&o;
      return`<button class="chip d${d} ${o?'':'shut'} ${now?'now':''}" data-n="${n}" data-d="${d}"><b>${D_.name}</b>${o?`<i>${starStr(starsOf(n,d))}</i><small>${c?'重打':'首通'} +${rewardOf(n,d)}</small>`:'<i>🔒</i><small>'+(d?'先過'+DIFF[d-1].name:'先過前一關')+'</small>'}</button>`}).join('');
    return`<div class="lv ${open?'':'shut'}" style="background-image:url(img/bg${n}.jpg);animation-delay:${n*.05}s" data-card="${n}">
      <img src="img/boss${n}.png" alt=""><span class="num">${'一二三四五'[n-1]}</span><span class="label"><b>${L.name}</b><small>${open?L.hint:'先過第'+'一二三四'[n-2]+'關'}</small></span><div class="chips">${chips}</div></div>`}).join('');
  const soon=[['第二世界・雪嶺','五個新敵人'],['每日挑戰','每天一場特殊規則'],['雙人並肩','和朋友的分身一起打']].map(([a,b])=>`<div class="soon"><b>${a}</b><small>${b}</small><span>即將推出</span></div>`).join('');
  const el=screen(`${back}${inkTag()}${head('墨之道')}<div class="scroll">${cards}${soon}</div>`,'veil');
  on(el,'.back',()=>go(showHome));
  on(el,'.chip',b=>{if(b.classList.contains('shut')){b.classList.remove('nope');void b.offsetWidth;b.classList.add('nope');return}b.classList.add('pick_');setTimeout(()=>go(()=>play(+b.dataset.n,false,+b.dataset.d)),160)});
  if(g){const c=el.querySelector(`[data-card="${g.n}"]`),sc=el.querySelector('.scroll');sc.scrollTop=Math.max(0,c.offsetTop-sc.offsetTop-60)}
}
function showRoad(){
  enter('road');
  const g=nextGoal(),li=(state,title,desc,extra='')=>`<li class="${state}"><i>${state==='done'?'✓':state==='now'?'▶':state==='later'?'…':'🔒'}</i><span><b>${title}</b><small>${desc}</small></span>${extra}</li>`;
  const stages=DIFF.map((D_,d)=>`<h5>${D_.name}</h5><ul>${[1,2,3,4,5].map(n=>li(starsOf(n,d)?'done':g&&g.n===n&&g.d===d?'now':'lock',`第 ${n} 關・${LEVELS[n].name}`,'解鎖'+unlocks(n,d),`<em>${coin}${rewardOf(n,d)}</em>`)).join('')}</ul>`).join('');
  const arms=Object.entries(WEAPONS).slice(1).map(([k,w])=>li(data.own[k]?'done':data.ink>=w.cost?'now':'lock',w.name,w.tag,`<em>${coin}${w.cost}</em>`)).join('');
  const soon=[['第二世界・雪嶺','新關卡、新敵人'],['新角色：雙燕、狐面、鬼薙','各有自己的絕招'],['新武器：'+SOON_WEAPONS.join('、'),'遠距離與大範圍'],['戰裝與覺醒造型','角色換新外觀'],['每日挑戰與排行榜','和朋友比回合數'],['雲端存檔','換手機不怕不見']].map(([a,b])=>li('later',a,b,'<em class="tagsoon">敬請期待</em>')).join('');
  const el=screen(`${back}${inkTag()}${head('路線圖','可以解鎖的東西都在這')}<div class="scroll road">${stages}<h5>武器</h5><ul>${arms}</ul><h5>之後推出</h5><ul>${soon}</ul></div>`,'veil');
  on(el,'.back',()=>go(showHome));
  const now=el.querySelector('li.now');if(now){const sc=el.querySelector('.scroll');sc.scrollTop=Math.max(0,now.offsetTop-sc.offsetTop-80)}
}
function showUps(bought){
  if(scene!=='ups')enter('ups');
  const icon={atk:'刀',hp:'體',def:'護',dash:'身'};
  const cards=Object.entries(UPS).map(([k,[name,desc,max]],j)=>{
    const lv=data.up[k],cost=costOf(k);
    return`<div class="roll r${j} ${bought?'':'drop'} ${bought===k?'glow':''}" style="animation-delay:${j*.1}s"><span class="medal">${icon[k]}</span><b>${name}</b><small>${desc}</small><div class="pips p${max}">${Array.from({length:max},(_,i)=>`<i class="${i<lv?'on':''} ${bought===k&&i===lv-1?'new':''}"></i>`).join('')}</div>
      <button class="buy ${lv<max&&data.ink>=cost?'can':''}" data-k="${k}">${lv>=max?'圓滿':cost+' 墨'}</button></div>`}).join('');
  const u=data.up;
  const el=screen(`${back}${inkTag()}${head('修行','全角色共用')}${cards}<div class="totals">攻擊 +${u.atk*5}%　血量 +${u.hp} 格<br>受傷 -${u.def*6}%　閃避冷卻 -${(u.dash*.1).toFixed(1)} 秒</div>`,'dojo');
  if(bought)el.style.animation='none';
  on(el,'.back',()=>go(showHome));
  on(el,'.buy',b=>{const k=b.dataset.k,lv=data.up[k],c=costOf(k);
    if(lv>=UPS[k][2]||data.ink<c){b.classList.remove('nope');void b.offsetWidth;b.classList.add('nope');return}
    const r=b.getBoundingClientRect(),p=toLocal({clientX:r.left+r.width/2,clientY:r.top+r.height/2});
    data.ink-=c;data.up[k]++;Store.save(data);sfx('stamp');showUps(k);burst(p.x,p.y,'升');acts.q=null;flourish(3);add({k:'ring',x:225,y:470,r:150});add({k:'flash'});
  });
}
function burst(px,py,word){
  const d=document.createElement('div');d.className='burst';d.style.left=px+'px';d.style.top=py+'px';
  d.innerHTML=`<b>${word}</b>`+Array.from({length:14},(_,i)=>`<i style="--a:${i*26}deg;--d:${50+(i*17)%40}px"></i>`).join('');
  stage.appendChild(d);setTimeout(()=>d.remove(),800);
}
function showChars(){
  enter('chars');preview=data.char;charTab='char';previewW=weaponNow();charPanel(true);
}
const segs=()=>`<div class="segs"><button data-tab="char" class="${charTab==='char'?'on':''}">角色</button><button data-tab="weapon" class="${charTab==='weapon'?'on':''}">武器</button></div>`;
function bindSegs(el){on(el,'[data-tab]',b=>{charTab=b.dataset.tab;preview=data.char;previewW=weaponNow();heroAt=null;particles.length=0;acts.q=null;acts.next=.3;charPanel()})}
function weaponPanel(first){
  const W_=WEAPONS[previewW],c=CHARS[data.char],have=owns(previewW),use=weaponNow()===previewW;
  const tabs=Object.entries(WEAPONS).map(([k,v],i)=>`<button class="tab g${v.tier} ${k===previewW?'sel':''}" data-k="${k}" style="animation-delay:${i*.04}s"><img class="wimg" src="img/p/${v.art||(data.char==='ronin'?'w_katana':'w_bokken')}.png" alt=""><small>${v.name}</small><u>${data.own[k]||!v.cost?'已有':v.cost}</u></button>`).join('')
    +SOON_WEAPONS.map(n=>`<div class="tab later_"><em>？</em><small>${n}</small><u>即將推出</u></div>`).join('');
  const bars=[['威力',c.dmg*W_.dmg/30],['攻速',.23/(c.cd*W_.cd)],['範圍',c.range*W_.range/132],['集氣',W_.gauge/W_.cd/3.6]].map(([n,v])=>`<div class="stat"><span>${n}</span><em><i style="width:${Math.round(Math.min(1,v)*100)}%"></i></em></div>`).join('');
  const el=screen(`${back}${inkTag()}${segs()}<button class="hit short" aria-label="揮刀"></button>
    <div class="info"><h3>${W_.name}</h3><p>${W_.tag}　<span class="rank">${'◆'.repeat(W_.tier)}</span></p>${bars}</div>
    <div class="tabs grid">${tabs}</div>
    <div class="foot"><button class="btn red" id="pick">${use?'裝備中':have?'裝 備':data.ink<W_.cost?'還差 '+(W_.cost-data.ink)+' 墨':W_.cost+' 墨 購買'}</button></div>`,first?'veil':'veil still');
  bindSegs(el);on(el,'.back',()=>go(showHome));
  on(el,'.hit',()=>{if(acts.q==null)flourish(3)});
  on(el,'button.tab',d=>{previewW=d.dataset.k;particles.length=0;trails.clear();acts.q=null;charPanel();flourish(3)});
  on(el,'#pick',b=>{
    if(!owns(previewW)){
      if(data.ink<WEAPONS[previewW].cost){b.classList.remove('nope');void b.offsetWidth;b.classList.add('nope');return}
      data.ink-=WEAPONS[previewW].cost;data.own[previewW]=true;
    }
    data.weapon=previewW;Store.save(data);sfx('stamp');charPanel();flourish(3);burst(225,682,'備');
  });
}
function charPanel(first){
  if(charTab==='weapon')return weaponPanel(first);
  const c=CHARS[preview],open=c.unlock();
  const tabs=Object.entries(CHARS).map(([k,v],i)=>`<button class="tab ${k===preview?'sel':''} ${v.unlock()?'':'lock'}" data-k="${k}" style="animation-delay:${i*.06}s"><img src="img/${k}.png" alt=""><small>${v.unlock()?v.name:'？？'}</small></button>`).join('');
  const bars=open&&c.dmg?[['威力',c.dmg*(preview==='ronin'?1:1)/20],['攻速',.3/c.cd],['速度',c.speed/200],['範圍',c.range/100]].map(([n,v])=>`<div class="stat"><span>${n}</span><em><i style="width:${Math.round(v*100)}%"></i></em></div>`).join(''):'';
  const el=screen(`${back}${segs()}<button class="hit short" aria-label="揮刀"></button>
    <div class="info"><h3>${open?c.name:'？？'}</h3><p>${open?c.tag+'　素衣（戰裝、覺醒之後推出）':c.cond}</p>${bars}</div>
    <div class="tabs">${tabs}</div>
    <div class="foot"><button class="btn red" id="pick">${!open?'未解鎖':data.char===preview?'出陣中':'選 用'}</button>
    <button id="dev">${data.devAll?'關閉':'開啟'}試玩模式（解鎖浪人、第二關和武器）</button></div>`,first?'veil':'veil still');
  bindSegs(el);on(el,'.back',()=>go(showHome));
  on(el,'.hit',()=>{if(open&&acts.q==null)flourish(3)});
  on(el,'.tab',d=>{preview=d.dataset.k;heroAt=null;particles.length=0;add({k:'poof',x:220,y:340});acts.q=null;acts.next=.35;charPanel()});
  on(el,'#pick',b=>{if(!open){b.classList.add('nope');return}data.char=preview;Store.save(data);sfx('stamp');charPanel();flourish(3);burst(225,682,'陣')});
  on(el,'#dev',()=>{data.devAll=!data.devAll;if(!CHARS[data.char].unlock())data.char='gakuto';if(!CHARS[preview].unlock())preview=data.char;Store.save(data);charPanel()});
}
function play(n,tut,d=0){
  if(!CHARS[data.char].unlock())data.char='gakuto';
  enter('battle');acc=0;shake=zoom=0;lagB=lagH=1;newLevel(n,d);
  try{sessionStorage.setItem('zy.screen','levels')}catch(e){}
  battleUI();
  if(n===1&&d===0&&(tut||(!data.tut3&&!window.__manual))){
    tutorial();
    /* 第一次玩：先帶他加到主畫面（主畫面版的進度是分開存的） */
    if(!tut&&!data.a2hs&&device().mobile&&!standalone()){G.paused=true;const g=G;showInstall(()=>{if(G===g)G.paused=false})}
  }
}
function battleUI(){
  ui.classList.remove('learning');
  ui.innerHTML=`<button id="pause" class="round"><i></i><i></i></button>
    <button id="redo">⟲ 重錄</button>
    <button id="oneh"></button>
    <button id="dod" class="act"><b>閃</b></button>
    <button id="atk" class="act"><b>斬</b><small>連點三段</small></button>
    <button id="ult" class="act"><b>絕</b></button>`;
  document.getElementById('ult').addEventListener('pointerdown',e=>{e.preventDefault();ultimate()});
  const a=document.getElementById('atk');
  a.addEventListener('pointerdown',e=>{e.preventDefault();try{a.setPointerCapture(e.pointerId)}catch(_){}atkDown()});
  a.addEventListener('pointerup',atkUp);a.addEventListener('pointercancel',()=>{hold=0});
  document.getElementById('dod').addEventListener('pointerdown',e=>{e.preventDefault();dodge()});
  document.getElementById('redo').onclick=redo;
  document.getElementById('oneh').onclick=()=>{data.onehand=!data.onehand;Store.save(data);hold=0;applyLayout();sfx('tap');add({k:'banner',s:data.onehand?'單手：拖曳移動・快滑閃避':'雙手模式',x:225,y:505,size:19,bg:'#181514'})};
  document.getElementById('pause').onclick=pause;
  applyLayout();
}
function redo(){if(!G||(G.mode!=='play'&&G.mode!=='ready'))return;go(()=>{particles.length=0;retryRound()})}
const LESSON=[['移動','按住左下的圓盤拖曳，走一段'],['斬','連點三下「斬」'],['閃','按「閃」衝出去，可以穿過敵人'],['絕招','絕招條幫你集滿了，按「絕」']];
function tutorial(){
  G.mode='tut';G.tut={i:0,move:0,n:0,px:G.hero.x,py:G.hero.y,done:0};
  const d=document.createElement('div');d.className='tutcard';ui.appendChild(d);
  ui.classList.add('learning');tutCard();
}
function tutCard(){
  const d=ui.querySelector('.tutcard'),i=G.tut.i;if(!d)return;
  const a=document.getElementById('atk'),o=document.getElementById('dod');a.classList.toggle('hl',i===1);o.classList.toggle('hl',i===2);document.getElementById('ult').classList.toggle('hl',i===3);if(i===3)G.ult=100;
  const dots=LESSON.map((_,k)=>`<i class="${k<i?'ok':k===i?'on':''}"></i>`).join('');
  d.className='tutcard'+(i>=LESSON.length?' last':'');
  d.innerHTML=i<LESSON.length?`<div class="dots">${dots}</div><h4>${LESSON[i][0]}</h4><p>${LESSON[i][1]}</p><button class="skip">跳過教學</button>`
    :`<h4>準備好了</h4><p>上一回的你會變成分身一起打。<br>攻擊落下的瞬間閃開＝<b>見切</b>，<br>見切三次就能放絕招。</p><button class="btn red big startbtn">開 始</button>`;
  on(d,'.skip',tutEnd);on(d,'.startbtn',tutEnd);
}
function tutCheck(ev){
  const t=G.tut,h=G.hero;
  if(t.i===0&&!h.dash)t.move+=Math.hypot(h.x-t.px,h.y-t.py);
  t.px=h.x;t.py=h.y;
  if(t.done>0){t.done-=DT;if(t.done<=0){t.i++;t.done=0;tutCard()}return}
  if(t.i===1&&ev&&!ev.ult)t.n++;
  const ok=[t.move>150,t.n>=3,!!h.dash,ev&&ev.ult][t.i];
  if(ok){t.done=.8;sfx('ready');const c=ui.querySelector('.tutcard');if(c)c.classList.add('good')}
}
function tutEnd(){
  if(!G||!G.tut||G.tut.left)return;G.tut.left=true;data.tut3=data.tut2=data.tut=true;Store.save(data);
  go(()=>{ui.classList.remove('learning');play(1)});
}
function pause(){
  if(!G||G.paused||(G.mode!=='play'&&G.mode!=='ready'))return;G.paused=true;hold=0;ptr=null;input.mx=input.my=0;
  const d=document.createElement('div');d.className='screen dim';
  d.innerHTML=`<div class="head"><h2 style="color:#f6f0e2">暫停</h2></div><div class="stack"><button class="btn red" data-a="on">繼 續</button><button class="btn" data-a="redo">重錄這回</button><button class="btn" data-a="restart">重新開始</button><button class="btn" data-a="set">設 定</button><button class="btn" data-a="quit">離 開</button></div>`;
  ui.appendChild(d);
  on(d,'[data-a]',b=>{const a=b.dataset.a,n=G.n,df=G.d;
    if(a==='set')settings();
    else if(a==='on'){d.remove();G.paused=false}else if(a==='redo'){d.remove();G.paused=false;redo()}
    else go(a==='restart'?()=>play(n,false,df):showLevels)});
}
function showReplayUI(){
  ui.innerHTML=`<button class="btn small red" id="skip2">略過</button>`;
  document.getElementById('skip2').onclick=showResult;
}
function showResult(){
  const r=G.result,n=G.n,df=G.d;
  go(()=>{
    enter('win');sfx('win');
    const g=nextGoal();
    const note=r.fresh?`解鎖：${r.fresh}`:r.stars<3?'兩回內過關可得三星':'身影如墨，一氣呵成';
    const why=(r.clear===0?'首次通關　全額':`第 ${r.clear+1} 次通關　${rateOf(r.clear)*100}%`)+(r.bonus?`　獎勵 +${r.bonus}`:'');
    const el=screen(`${inkTag()}<div class="win">勝</div><div class="used">用了 ${r.used} 道身影</div>
      <div class="stamps">${[0,1,2].map(i=>`<span class="stamp ${i<r.stars?'':'off'}" style="animation-delay:${.45+i*.32}s">墨</span>`).join('')}</div>
      <div class="gain">${coin}＋<b id="cnt">0</b></div>
      <div class="note"><span class="why">${why}</span><br>${note}${canArm()?'<br>墨夠買新武器了！':canUp()?'<br>墨夠修行升級了！':''}</div>
      <div class="stack low">${g?`<button class="btn red" id="next">下一場</button>`:''}<button class="btn" id="again">再 戰</button><button class="btn" id="home">回首頁</button></div>`);
    on(el,'#next',()=>go(()=>play(g.n,false,g.d)));on(el,'#again',()=>go(()=>play(n,false,df)));on(el,'#home',()=>go(showHome));
    for(let i=0;i<r.stars;i++)setTimeout(()=>{if(scene==='win'){sfx('stamp');for(let j=0;j<10;j++)add({k:'spark',x:141+i*84,y:420,a:j*.63,v:150,gold:true})}},560+i*320);
    const c=el.querySelector('#cnt'),tag=el.querySelector('#inkn'),from=data.ink-r.reward,t0=performance.now();tag.textContent=from;
    setTimeout(()=>{if(!c.isConnected)return;for(let i=0;i<10;i++){const f=document.createElement('img');f.src='img/ink.png';f.className='fly';f.style.animationDelay=i*.06+'s';f.style.setProperty('--sx',(Math.random()*80-40)+'px');el.appendChild(f);setTimeout(()=>f.remove(),1600)}},900);
    (function count(){const q=clamp((performance.now()-t0-900)/900,0,1);c.textContent=Math.round(r.reward*ease(q));tag.textContent=Math.round(from+r.reward*ease(q));if(q<1&&c.isConnected)requestAnimationFrame(count)})();
  });
}
function showFail(){
  const n=G.n,df=G.d;
  const why={1:'紅圈快滿時先退開<br>分身活著，下一回就多一份傷害',2:'第一回先在正面引他<br>第二回繞到背後打',3:'第一回固定打一邊<br>之後去打另一邊，湊「共鳴」',4:'紅色直線往旁邊閃<br>牠暈的時候全力打',5:'紅圈是成對的<br>站在兩個圈中間外側'}[n];
  go(()=>{
    enter('lose');sfx('lose');
    const el=screen(`<div class="drips">${Array.from({length:9},(_,i)=>`<i style="left:${i*52-6}px;width:${30+(i*13)%34}px;--h:${50+(i*47)%120}px;animation-delay:${(i*.13)%.6}s"></i>`).join('')}</div>
      <div class="lose">時盡</div><div class="note light" style="top:430px">${why}${canUp()?'<br>你的墨夠升級了':''}</div>
      <div class="stack low"><button class="btn red" id="again">再 戰</button><button class="btn" id="ups">去修行</button><button class="btn" id="home">回首頁</button></div>`);
    on(el,'#again',()=>go(()=>play(n,false,df)));on(el,'#ups',()=>go(showUps));on(el,'#home',()=>go(showHome));
  });
}
function fit(){
  VH=Math.round(clamp(W*innerHeight/innerWidth,800,1000));OY=Math.round((VH-800)/2);
  PT=(navigator.standalone||matchMedia('(display-mode: standalone)').matches)?Math.min(44,OY):Math.min(10,OY);
  cv.height=ov.height=VH*2;cv.style.height=ov.style.height=stage.style.height=VH+'px';
  stage.style.setProperty('--oy',OY+'px');stage.style.setProperty('--pt',PT+'px');
  const s=Math.min(innerWidth/W,innerHeight/VH);stage.style.transform=`translate(-50%,-50%) scale(${s})`;
}
addEventListener('resize',fit);fit();

/* ---------- 禁止縮放（iPhone Safari 不理 user-scalable=no，要自己擋） ---------- */
const hard={passive:false,capture:true};
for(const t of ['gesturestart','gesturechange','gestureend','dblclick','contextmenu'])document.addEventListener(t,e=>e.preventDefault(),hard);
/* 雙指、拖曳：只有關卡長卷可以單指捲動 */
document.addEventListener('touchmove',e=>{if(e.touches.length>1||!(e.target.closest&&e.target.closest('.scroll,.setbody')))e.preventDefault()},hard);
/* 長按放大鏡：戰鬥按鈕和畫布 */
document.addEventListener('touchstart',e=>{if(e.target===cv||(e.target.closest&&e.target.closest('#atk,#dod,#ult,.edbtn')))e.preventDefault()},hard);
/* 連點放大：擋掉第二下的預設行為，再自己補一次點擊 */
let lastTap=0;
document.addEventListener('touchend',e=>{
  const now=Date.now(),quick=now-lastTap<400;lastTap=now;
  if(!quick||!e.cancelable)return;
  e.preventDefault();
  const el=e.target.closest&&e.target.closest('button,#skip,.sheetwrap');
  if(el&&el.id!=='atk'&&el.id!=='dod'&&el.id!=='ult')(el.classList.contains('sheetwrap')?e.target:el).click();
},hard);

/* ---------- 啟動：滑掉重開才播開場 ---------- */
function boot(){
  let alive=false,where='home';
  try{alive=!!sessionStorage.getItem('zy.alive');where=sessionStorage.getItem('zy.screen')||'home';sessionStorage.setItem('zy.alive','1')}catch(e){}
  if(alive)({home:showHome,levels:showLevels,ups:showUps,chars:showChars,road:showRoad}[where]||showHome)();
  else{
    const long=Date.now()-data.longIntro>864e5;
    if(long){data.longIntro=Date.now();Store.save(data)}
    startIntro(long);
  }
  requestAnimationFrame(loop);
}
const fonts=document.fonts?Promise.race([Promise.all([document.fonts.load('900 40px "Noto Serif TC"','殘影斬'),document.fonts.load('700 16px "Noto Serif TC"','移動')]),new Promise(r=>setTimeout(r,1500))]).catch(()=>{}):null;
Promise.all([loading,fonts]).then(boot);
window.__zy={inWarn,bodies,showRoad,showLevels,showHome,showResult,settings,showInstall,editLayout,get G(){return G},get data(){return data},input:()=>input,play,tick,render,spawn,showFail,pause};
