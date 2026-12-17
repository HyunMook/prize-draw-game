'use strict';
const maxEntrants=50;
const el=id=>document.getElementById(id);
const vehicles=[
  ['낡은 자동차','경적을 울려 앞선 탈것을 3초간 50% 감속시킵니다. 경적 직후 자기 속도도 10% 줄고 2초간 가속이 둔해집니다. 충돌 후 다시 속도를 붙이는 동안에는 연속 스턴을 버팁니다.','#f5bd96'],
  ['스쿠터','첫 급발진 뒤 5초마다 2초간 1.35배 급발진! 가끔 핸들이 털립니다. 카트에 닿으면 급발진이 끊기고 1.5초간 멈춥니다.','#b5d8bc'],
  ['쇼핑카트','속도가 붙으면 좌우로 크게 휘청입니다. 웅덩이에 빠지면 3초 동안 카트를 꺼냅니다. 가드레일에 박으면 트랙 안쪽으로 튕기고 착지 후 2초간 재가속이 둔해집니다. 콘이나 탈것에 닿으면 튕기고, 상대 탈것은 3초간 느려집니다. 가끔 앞으로 튀지만, 자동차에 닿으면 옆으로 튕겨 착지 후 3초간 멈춥니다.','#b9d7e1'],
  ['세발자전거','콘을 밀고 지나가며 유모차 뒤에서도 속도를 유지합니다. 다른 탈것에 부딪히면 3초간 울면서 천천히 페달을 밟습니다. 150m 이후 1위에서는 1.5초, 2·3위에서는 5초면 지쳐 3초간 멈춥니다. 상위권 안에서는 피로가 이어지고 4위 아래로 내려가면 회복합니다.','#f3d58b'],
  ['유모차','천천히 굴러갑니다. 바로 뒤에 붙은 탈것도 함께 느려집니다.','#d9c7dc']
];
vehicles.forEach(([name,desc,color],i)=>{
  const card=document.createElement('article');
  card.className='card';
  card.innerHTML='<div class="swatch"><span class="cardnum"></span><canvas width="50" height="30" aria-hidden="true"></canvas></div><div class="cardtext"><strong></strong><p></p></div>';
  card.querySelector('.swatch').style.backgroundColor=color;
  card.querySelector('.cardnum').textContent='0'+(i+1);
  card.querySelector('strong').textContent=name;
  card.querySelector('p').textContent=desc;
  DesertArt.sprite(card.querySelector('canvas').getContext('2d'),i,25,26,DesertArt.widths[i]*0.59);
  el('cards').append(card);
});
function roster() {
  const entries=el('names').value.split(/[\r\n\t]+/).map(s=>s.trim()).filter(Boolean);
  const totals=new Map(),seen=new Map();
  for(const s of entries) totals.set(s,(totals.get(s)||0)+1);
  return entries.map((s,i)=>{
    seen.set(s,(seen.get(s)||0)+1);
    return {name:s,label:totals.get(s)>1?s+' ('+seen.get(s)+')':s,id:i+1};
  });
}
function updateCounts() {
  const entries=roster(), picker=el('follow'), previous=picker.value;
  picker.replaceChildren(new Option('선두 자동 관전',''), ...entries.slice(0,maxEntrants).map(p=>new Option(p.label,String(p.id))));
  picker.value=entries.some(p=>String(p.id)===previous)?previous:'';
  const n=entries.length, old=Number(el('places').value)||1;
  el('total').textContent=n+' / '+maxEntrants+'명';
  el('places').replaceChildren();
  for(let i=1;i<=Math.max(1,Math.min(maxEntrants,n));i++) el('places').add(new Option(i+'명',i));
  el('places').value=Math.min(old,Math.max(1,Math.min(n,maxEntrants)));
  el('msg').textContent=n>maxEntrants?'최대 '+maxEntrants+'명까지 함께 달릴 수 있어요.':'';
}
el('names').oninput=updateCounts;
const sampleNames='김민수 이서연 박지우 정하늘 최도윤 강유나 한지호 오수빈 윤서진 임현우 송다은 문준호 백소율 권태민 신예린 조하람 홍시우 차나연 유성빈 안다솜 남도현 이채원 진서우 배은재 장민준 황가람 전하진 양수아 서정민 고하윤 신지안 한도경 박시온 김가온 강은별 임태경 정유림 조해솔 나서율 이준서 서다빈 오지민 장수현 신하진 도예준 류시원 남보라 전서빈 송하랑 최연우'.split(' ');
const sampleButtons=document.querySelectorAll('[data-sample]');
for(const button of sampleButtons){
  button.onclick=()=>{
    el('names').value=sampleNames.slice(0,Number(button.dataset.sample)).join('\n');
    updateCounts();
  };
}
let audio=null,loud=false;
el('sound').onclick=async()=>{
  try {
    if(!audio)audio=new AudioContext();
    if(audio.state==='suspended')await audio.resume();
    loud=!loud;el('sound').setAttribute('aria-pressed',String(loud));
    el('sound').textContent='♪　사운드 '+(loud?'ON':'OFF');beep(440);
  }catch{el('msg').textContent='이 브라우저에서는 소리를 재생할 수 없어요.';}
};
function beep(freq){
  if(!loud)return;
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.type='triangle';osc.frequency.value=freq;gain.gain.setValueAtTime(.055,audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.15);osc.connect(gain);gain.connect(audio.destination);
  osc.start();osc.stop(audio.currentTime+.16);
}
const canvas=el('track'), ctx=canvas.getContext('2d');
const viewWidth=490,viewHeight=200;
function resizeTrack(){
  const box=canvas.getBoundingClientRect(),ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.max(viewWidth,Math.round(box.width*ratio));
  canvas.height=Math.max(viewHeight,Math.round(box.height*ratio));
  ctx.setTransform(canvas.width/viewWidth,0,0,canvas.height/viewHeight,0,0);
  ctx.imageSmoothingEnabled=false;
  render();
}
let race=null, people=[], winners=[], places=1, serial=0, live=false, carry=0, prev=0, count=0, lastCount=0;
let impacts=[],reactions=[],nextHud=0,lastSound=-1;
function impact(type,x,y,a,b,side,t){
  const cart=a.kind===2||b?.kind===2;
  const flavor=type==='contact'&&cart?'bounce':type;
  impacts.push({type:flavor,x,y,side,t,phase:a.phase});
  if(impacts.length>48)impacts.shift();
  for(const [driver,direction] of [[a,side],[b,-side]]){
    if(!driver)continue;
    if(driver.kind===3 && type!=='rail')continue;
    reactions[driver.id]={t,side:direction,bounce:driver.kind===2};
  }
}
function drawCone(x,y){
  ctx.fillStyle='#494451';ctx.fillRect(x-4,y,14,2);
  ctx.fillStyle='#342e42';ctx.fillRect(x-6,y-2,12,3);
  ctx.fillStyle='#f6a04a';ctx.fillRect(x-5,y-3,10,2);
  ctx.fillStyle='#f47d47';ctx.fillRect(x-2,y-6,5,5);ctx.fillRect(x-1,y-9,2,6);
  ctx.fillStyle='#fff3ce';ctx.fillRect(x-2,y-5,5,2);ctx.fillRect(x-1,y-9,1,3);
}
function drawImpacts(sx,sy,clock){
  impacts=impacts.filter(e=>clock-e.t<.75);
  for(const e of impacts){
    const age=Math.max(0,clock-e.t),x=sx(e.x),y=sy(e.y)-4;
    if(x < -40 || x > viewWidth+40)continue;
    if(age<.08 && clock-lastSound>.13){beep(e.type==='rail'?92:e.type==='bounce'?215:145);lastSound=clock;}
    ctx.save();ctx.translate(x,y);
    ctx.globalAlpha=Math.max(0,1-age/.75);
    if(age<.19){
      const radius=5+Math.sin(age/.19*Math.PI)*7;
      ctx.beginPath();
      for(let i=0;i<16;i++){
        const angle=i*Math.PI/8+e.phase, r=i%2?radius*.36:radius;
        const a=r*Math.cos(angle),b=r*Math.sin(angle);
        if(i===0)ctx.moveTo(a,b);else ctx.lineTo(a,b);
      }
      ctx.closePath();ctx.fillStyle='#fff4ab';ctx.fill();
      ctx.strokeStyle='#d56c32';ctx.lineWidth=1;ctx.stroke();
    }
    for(let i=0;i<7;i++){
      const a=e.phase+i*2.4, speed=18+(i%3)*10;
      const dx=Math.cos(a)*speed*age,dy=(Math.sin(a)*13-24)*age+36*age*age;
      ctx.fillStyle=i%3===0?'#fff8d1':e.type==='rail'?'#ffbe50':'#dab295';
      ctx.fillRect(dx,dy,2+i%2,1.5+i%2);
    }
    if(e.type==='cone'){
      ctx.translate(age*28,-Math.sin(age/.75*Math.PI)*22+age*e.side*6);
      ctx.rotate(e.side*age*9);drawCone(0,0);
    }
    ctx.restore();
  }
}
// Finished drivers keep their places in the results but leave the camera queue.
function cameraLeader(field) {
  let leader = null;
  for (const driver of field) {
    if (!Number.isFinite(driver.time) && (!leader || driver.x > leader.x)) leader = driver;
  }
  return leader;
}
function positionOrder(){
  return race.field.map((d,i)=>i).sort((a,b)=>race.field[a].time-race.field[b].time || race.field[b].x-race.field[a].x || race.field[a].tie-race.field[b].tie);
}
function line(x,label){
  for(let j=0;j<20;j++)for(let i=0;i<2;i++){
    ctx.fillStyle=(i+j)%2?'#353341':'#fff0cc';ctx.fillRect(x+i*3,100+j*4,3,4);
  }
  ctx.fillStyle='#363341';ctx.fillRect(x-8,88,32,9);ctx.fillStyle='#ffdf9d';ctx.font='bold 7px monospace';ctx.fillText(label,x-5,95);
}
let cameraX=-17, cameraVelocity=0;
function followCamera(target, elapsed){
  // Critically damped tracking in wall-clock seconds, independent of race speed.
  const seconds=Math.min(elapsed,0.05);
  const offset=cameraX-target;
  const slope=cameraVelocity+9*offset;
  const decay=Math.exp(-9*seconds);
  cameraX=target+(offset+slope*seconds)*decay;
  cameraVelocity=(cameraVelocity-9*slope*seconds)*decay;
  return cameraX;
}
function watchedDriver(){
  const id=Number(el('follow').value);
  const index=people.findIndex(p=>p.id===id);
  const featured=race.highlight && race.field[race.highlight.id];
  return race.field[index] || (featured && !Number.isFinite(featured.time) ? featured : cameraLeader(race.field));
}
function drawNames(labels,w){
  const boxes=[];
  labels.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||a.id-b.id);
  for(const tag of labels){
    if(tag.x<0 || tag.x>w)continue;
    const size=tag.pinned?18:14;
    ctx.font='bold '+size+'px sans-serif';
    const text=tag.name+(tag.effect?' '+tag.effect:'');
    const width=Math.min(w-8,ctx.measureText(text).width+10),height=size+5;
    const left=Math.max(4,Math.min(w-width-4,tag.x-width/2));
    let y=Math.max(3,tag.y-height);
    while(boxes.some(b=>left<b.right+2 && left+width>b.left-2 && y<b.bottom+2 && y+height>b.y-2)) y-=height+2;
    if(y<3)continue;
    boxes.push({left,right:left+width,y,bottom:y+height});
    ctx.strokeStyle=tag.pinned?'#ffd54c':'#ddd5c3';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(tag.x,tag.y);ctx.lineTo(tag.x,y+height);ctx.stroke();
    ctx.fillStyle=tag.pinned?'#ffe477':'#272736';ctx.fillRect(left,y,width,height);
    ctx.fillStyle=tag.pinned?'#211e27':'#fffaf0';ctx.textAlign='center';
    ctx.fillText(text,left+width/2,y+size,width-8);
  }
  ctx.textAlign='left';
}
function render(elapsed=0){
  const w=viewWidth;
  const blend=live?Math.min(1,carry/DustRace.dt):1;
  const clock=race?Math.max(0,race.time-DustRace.dt+blend*DustRace.dt):0;
  const visibleField=race?race.field.map((d,i)=>{
    const fraction=clock>=d.time?1:blend;
    return {d,i,x:d.oldX+(d.x-d.oldX)*fraction,y:d.oldY+(d.y-d.oldY)*fraction};
  }):null;
  const leader=race && watchedDriver();
  const lead=race ? (leader ? visibleField[leader.id].x : DustRace.finish) : 0;
  const target=race ? lead-17-Math.min(38,lead*0.28) : -17;
  const cam=followCamera(target,elapsed);
  DesertArt.landscape(ctx,w,200,cam);
  const sx=x=>(x-cam)*DustRace.pixelsPerMetre;
  const sy=y=>141+y*DustRace.lanePixelsPerMetre;
  if(sx(0)>-40)line(sx(0),'START');
  if(sx(500)<w)line(sx(500),'FINISH');
  const pools=race ? race.puddles : [{x:39,y:-0.8,rx:4.2,ry:1.3}];
  for(const p of pools){
    const x=sx(p.x), y=sy(p.y), rx=p.rx*DustRace.pixelsPerMetre, ry=p.ry*DustRace.lanePixelsPerMetre;
    if(x+rx<0 || x-rx>w)continue;
    ctx.fillStyle='#244d62';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#519db0';ctx.beginPath();ctx.ellipse(x,y-ry*.08,rx*.88,ry*.72,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#c2eff0';ctx.fillRect(x-rx*.55,y-ry*.28,rx*.63,1.5);ctx.fillRect(x+rx*.2,y+ry*.27,rx*.38,1);
  }
  const cones=race?race.cones:[{x:44,y:2.7},{x:69,y:-2.5}];
  cones.forEach((p,i)=>{
    const x=sx(p.x),y=sy(p.y);
    if((race&&!race.coneUp[i])||x<0||x>w)return;
    drawCone(x,y);
  });
  const field=visibleField||[0,1,2,3,4].map((kind,i)=>({d:{kind},i,x:[13,31,48,23,55][i],y:[1,-2.4,.3,4,3.8][i]}));
  const labels=[];
  field.sort((a,b)=>a.y-b.y).forEach(({d,i,x:worldX,y:worldY})=>{
    const x=sx(worldX),y=sy(worldY);
    if(x < -42||x>w+42)return;
    const halfWidth = DesertArt.widths[d.kind] / 2;
    if (live && d.v > 2 && !Number.isFinite(d.time)) {
      const speed = Math.min(1.6, d.v / 12);
      ctx.save();
      ctx.fillStyle = '#efd8ad';
      for (let puff = 0; puff < 3; puff++) {
        const age = (clock * 2.8 + i * 0.37 + puff / 3) % 1;
        ctx.globalAlpha = (1 - age) * 0.65;
        ctx.fillRect(x - halfWidth - age * 27 * speed, y - 2 - age * (3 + puff), 2 + speed * 6, 2);
      }
      ctx.restore();
    }
    ctx.fillStyle='#565561';ctx.fillRect(x-halfWidth,y-1,halfWidth*2,3);
    const reaction=reactions[i],age=reaction?clock-reaction.t:1;
    const kick=reaction && age>=0 && age<(reaction.bounce ? .58 : .46)?Math.sin(Math.PI*age/(reaction.bounce ? .58 : .46)):0;
    const hop=kick*(reaction?.bounce?8:3.5);
    const shake=d.wobbleUntil>clock ? .19*Math.sin(22*clock) : 0;
    const cartLean=d.kind===2 && live ? 0.23*Math.tanh((d.y-d.oldY)/DustRace.dt/4) : 0;
    const draftLift=d.draftUntil>clock && d.kind===2 ? -0.16 : 0;
    const rescueTilt=d.rescueUntil>clock ? 0.14*Math.sin(clock*9) : 0;
    const tilt=rescueTilt+draftLift+cartLean+kick*(reaction?.side||0)*.29+shake;
    ctx.save();ctx.translate(x,y-hop);ctx.rotate(tilt);
    const height=DesertArt.sprite(ctx,d.kind,0,0,DesertArt.widths[d.kind],worldX*1.5+(d.draftUntil>clock && d.tiredUntil<=clock && d.kind===3 ? clock*18 : 0));ctx.restore();
    if(!race)return;
    if(d.inPuddle && d.v>0 && !Number.isFinite(d.time)){
      ctx.fillStyle='#bcefff';
      for(let splash=0;splash<5;splash++){
        const age=(clock*4+splash/5)%1;
        ctx.fillRect(x-halfWidth*.55-age*12,y-2-Math.sin(age*Math.PI)*(4+splash),2.5,2);
      }
    }
    if(d.draftUntil>clock && !d.stunOnLanding && d.stun<=clock){
      ctx.fillStyle='#ffe393';
      for(let j=0;j<3;j++){
        const trail=(clock*28+j*5)%14;
        ctx.fillRect(x-halfWidth-trail-9,y-3-j*3,8+j*2,1.4);
      }
    }
    if(d.stun>clock){
      ctx.fillStyle='#ffdf76';
      for(let j=0;j<3;j++){
        const angle=clock*7+j*2*Math.PI/3;
        const starX=x+Math.cos(angle)*9,starY=y-hop-height-3+Math.sin(angle)*2;
        ctx.fillRect(starX-1.7,starY-.5,3.4,1);ctx.fillRect(starX-.5,starY-1.6,1,3.2);
      }
    }
    if (d.cryUntil>clock) {
      ctx.fillStyle='#91e5ff';
      for(let drop=0;drop<2;drop++){
        const fall=(clock*3+drop*0.5)%1;
        ctx.fillRect(x-2-fall*5,y-hop-height*0.75+fall*6,2,3);
      }
    }
    const label=people[i].label;
    const effect=d.rescueUntil>clock?'카트 꺼내는 중!':d.tiredUntil>clock?'헉헉!':d.cryUntil>clock?(d.stun>clock?'엉엉! ✦':'엉엉!'):d.stun>race.time?'✦':d.wobbleUntil>race.time?'핸들 털림!':d.bumpUntil>race.time?'감속':d.bounceUntil>race.time?(d.luckyBounce?'앞으로!':'튕김!'):d.draftUntil>race.time?'꽁무니 찬스!':d.horn>race.time?'빵!':d.engineLagUntil>race.time?'푸드득!':d.boost>race.time?'급발진':d.inPuddle?'첨벙!':d.blocked?'감속':'';
    labels.push({id:i,x,y:y-hop-height-3,name:label,effect,pinned:people[i].id===Number(el('follow').value)});
  });
  if(race){drawImpacts(sx,sy,clock);drawNames(labels,w);}
}
let pendingFrame=0;
function showRanking(order){
  el('ranking').replaceChildren(...order.map((i,j)=>{
    const li=document.createElement('li');
    li.textContent=people[i].label+' · '+vehicles[race.field[i].kind][0]+' · '+race.field[i].time.toFixed(2)+'초';
    if(j<places){li.className='winner';li.textContent+='　★ 당첨';}return li;
  }));
}
function lock(locked) {
  for(const button of sampleButtons) button.disabled=locked;
  for(const id of ['names','places','start'])el(id).disabled=locked;
}
async function selectCloseRace(count, deadline, onProgress) {
  const local = DustRace.createRaceSearch(count, deadline);
  const workers = [];
  const engineScript = document.querySelector('script[data-race-engine]');
  let blobUrl;
  try {
    if (typeof Worker === 'function' && engineScript) {
      if (!engineScript.src) {
        blobUrl = URL.createObjectURL(new Blob([engineScript.textContent], {type:'text/javascript'}));
      }
      const workerCount = Math.min(3, (navigator.hardwareConcurrency || 2) - 1);
      for (let i = 0; i < workerCount; i++) {
        let worker;
        try {
          worker = new Worker(engineScript.src || blobUrl);
        } catch {
          break; // Some browsers disallow workers for local files.
        }
        const lane = {worker, result:{completed:0, best:null}};
        workers.push(lane);
        lane.finished = new Promise(resolve => {
          worker.onmessage = ({data}) => {
            lane.result = data.result;
            if (data.done) resolve();
          };
          worker.onerror = resolve;
        });
        worker.postMessage({count, endTime:performance.timeOrigin + deadline});
      }
    }

    let nextUpdate = 0;
    while (performance.now() < deadline) {
      local.runUntil(performance.now() + 10);
      const now = performance.now();
      if (now >= nextUpdate) {
        const completed = workers.reduce((sum, lane) => sum + lane.result.completed, local.result.completed);
        onProgress(completed, Math.max(0, deadline - now));
        nextUpdate = now + 100;
      }
      if (now < deadline) await new Promise(resolve => setTimeout(resolve, 0));
    }
    // Collect the final messages already in flight. An unresponsive worker can't hold up the start.
    if (workers.length) {
      await Promise.race([
        Promise.all(workers.map(lane => lane.finished)),
        new Promise(resolve => setTimeout(resolve, 100))
      ]);
    }
    let {completed, best} = local.result;
    for (const {result} of workers) {
      completed += result.completed;
      if (result.best && (!best || result.best.score < best.score)) best = result.best;
    }
    const setup = best ? DustRace.grid(count, best.seed, best.offset) : null;
    return {completed, setup};
  } finally {
    for (const {worker} of workers) worker.terminate();
    if (blobUrl) URL.revokeObjectURL(blobUrl);
  }
}
let preparing = false;
el('start').onclick=async()=>{
  if(preparing || (live && !winners.length))return;
  const names=roster();
  if(names.length<2||names.length>maxEntrants){el('msg').textContent='참가자를 2~'+maxEntrants+'명 입력해 주세요.';el('names').focus();return;}
  const deadline=performance.now()+DustRace.searchBudgetMs;
  preparing=true;
  cancelAnimationFrame(pendingFrame);
  live=false;race=null;winners=[];impacts=[];reactions=[];nextHud=0;lastSound=-1;
  lock(true);
  el('results').hidden=true;el('nextRace').hidden=true;
  el('state').textContent='경기 준비 중';el('start').textContent='접전 고르는 중…';
  el('news').textContent='후보 경기를 시뮬레이션하고 있습니다.';
  el('msg').textContent='';el('countdown').textContent='';
  el('timer').textContent='00:00.0';el('distance').textContent='0';el('fill').style.width='0';
  cameraX=-17;cameraVelocity=0;render();
  try {
    const {setup, completed}=await selectCloseRace(names.length,deadline,(scored,remaining)=>{
      el('news').textContent='접전 고르는 중 · '+scored+'판 비교 완료 · 남은 시간 '+(remaining/1000).toFixed(1)+'초';
    });
    if (!setup) {
      lock(false);el('state').textContent='출발 대기';el('start').textContent='▶ 레이스 시작';
      el('news').textContent='출발선이 준비됐습니다.';
      el('msg').textContent='5초 안에 끝난 후보 경기가 없어요. 화면을 열어 둔 채 다시 시작해 주세요.';
      return;
    }
    el('msg').textContent='5초 동안 '+completed+'판을 비교해 고른 경기예요.';
    // Assign names only after selection, independently of the drivers and their results.
    const words=crypto.getRandomValues(new Uint32Array(names.length));
    for(let i=names.length-1;i>0;i--){
      const j=Math.floor(words[i]/4294967296*(i+1));
      [names[i],names[j]]=[names[j],names[i]];
    }
    race=DustRace.createRace(setup,-1,false,impact);people=names;places=Number(el('places').value);
    serial++;el('serial').textContent=String(serial).padStart(2,'0');
    el('start').textContent='레이스 진행 중';el('state').textContent='출발 준비';
    el('news').textContent=names.length+'명의 레이서가 출발선에 섰습니다.';
    live=true;carry=0;prev=performance.now();count=3;lastCount=0;pendingFrame=requestAnimationFrame(frame);
  } catch(error) {
    console.error(error);
    lock(false);el('state').textContent='출발 대기';el('start').textContent='▶ 레이스 시작';
    el('news').textContent='출발선이 준비됐습니다.';el('msg').textContent='경기를 준비하지 못했어요. 다시 시작해 주세요.';
  } finally {
    preparing=false;
  }
};
function frame(now){
  const elapsed=Math.min(.25,(now-prev)/1000);prev=now;
  if(count>0){
    count=Math.max(0,count-elapsed*2);const digit=Math.ceil(count);
    if(digit!==lastCount){lastCount=digit;el('countdown').textContent=digit||'';beep(digit?370:700);}
  }else{
    carry+=elapsed * 2.5;
    while(carry>=DustRace.dt&&!race.done){
      race.step();carry-=DustRace.dt;
    }
    if(!winners.length && race.field.filter(d=>Number.isFinite(d.time)).length>=places){
      const winningIds=race.order().slice(0,places);
      winners=winningIds.map(i=>people[i].label);
      showRanking(winningIds);
      el('results').hidden=false;
      el('nextRace').hidden=false;
      el('start').disabled=false;
      el('start').textContent='다시 레이스';
    }
    if(race.time>=nextHud || race.done){
    nextHud=race.time+.1;
    const leader=watchedDriver();
    const order=positionOrder();
    const place=leader?order.indexOf(leader.id)+1:0;
    if(leader) el('state').textContent=place+'위 '+(Number.isFinite(leader.time)?'완주':'관전')+' · '+people[leader.id].label;
    const rank=order.slice(0,3);
    const dist=leader ? Math.max(0,Math.floor(leader.x)) : DustRace.finish;
    el('distance').textContent=dist;el('fill').style.width=dist/5+'%';
    const t=race.time;el('timer').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(1).padStart(4,'0');
    el('news').textContent=race.highlight ? race.highlight.rank+'위 '+people[race.highlight.id].label+' · 꽁무니 찬스!' : rank.map((i,j)=>(j+1)+'위 '+people[i].label).join('　·　');
    }
  }
  render(elapsed);
  if(!race.done){pendingFrame=requestAnimationFrame(frame);return;}
  live=false;lock(false);el('start').textContent='▶ 다시 레이스';el('state').textContent='완주';beep(880);
  const order=race.order();winners=order.slice(0,places).map(i=>people[i].label);
  showRanking(order);
  el('news').textContent='🏆 '+winners.join(', ')+' 당첨!';el('results').hidden=false;
};
el('nextRace').onclick=()=>el('start').click();
el('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(winners.join('\n'));el('msg').textContent='당첨자 명단을 복사했습니다.';}
  catch{el('msg').textContent='복사를 사용할 수 없어 당첨자 목록을 선택했습니다.';const range=document.createRange();range.setStartBefore(el('ranking').firstChild);range.setEndAfter(el('ranking').children[winners.length-1]);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);}
};
updateCounts();resizeTrack();
new ResizeObserver(resizeTrack).observe(canvas);
