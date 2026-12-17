const DustRace = (() => {
const types = ['car', 'scooter', 'cart', 'trike', 'stroller'];
const top = [12.5, 11.05, 11.2, 10.65, 10.7];
const penaltySeconds = 3;
const accel = [5, 4, 4, 4, 4];
// Sprite lengths and lateral tyre footprints, measured in track-view pixels.
const vehicleWidths = [48,40,32,20,24];
const tyreDepths = [12,8,10,7,9];
const pixelsPerMetre = 5, lanePixelsPerMetre = 7.3;
const startingRowGap = Math.max(...vehicleWidths)/pixelsPerMetre + 0.6;
const ticksPerSecond = 60, dt = 1/ticksPerSecond, finish = 500, halfWidth = 5;


function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function grid(n, seed, kindOffset = 0) {
  const rand = random(seed);
  const slots = Array.from({length:n}, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  const cones=[], puddles=[];
  const sections=[
    {start:25,end:165,cones:7,pools:1},
    {start:170,end:330,cones:12,pools:3},
    {start:335,end:495,cones:18,pools:5}
  ];
  for(const section of sections){
    const length=section.end-section.start;
    for(let i=0;i<section.cones;i++){
      const x=section.start+(i+0.25+rand()*0.5)*length/section.cones;
      cones.push({x,y:(rand()*2-1)*4.5});
    }
    for(let i=0;i<section.pools;i++){
      const x=section.start+(i+0.3+rand()*0.4)*length/section.pools;
      puddles.push({x,y:(rand()*2-1)*3.2,rx:3+rand()*2,ry:1+rand()*0.65});
    }
  }
  const drivers = slots.map((slot, i) => ({
    kind:(i+kindOffset)%types.length, x:-Math.floor(slot/5)*startingRowGap, y:slot%5*2-4,
    phase:rand()*Math.PI*2, pace:0.9+rand()*0.2, fire:4+rand()*5,
    steerSeed:Math.floor(rand()*4294967296), tie:rand()
  }));
  return {drivers, cones, puddles};
}

// The 48 px car extends 4.8 metres on either side of its centre.
const carHalfLength = vehicleWidths[0]/(2*pixelsPerMetre);
function carContact(d, cone) {
  if (d.x + carHalfLength < cone.x || d.oldX - carHalfLength > cone.x) return Infinity;
  const dx = d.x - d.oldX, dy = d.y - d.oldY;
  let enter = dx ? Math.max(0,(cone.x-carHalfLength-d.oldX)/dx) : 0;
  let exit = dx ? Math.min(1,(cone.x+carHalfLength-d.oldX)/dx) : 1;
  if (!dy) return Math.abs(d.y-cone.y)<=1.35 ? enter : Infinity;
  const a=(cone.y-1.35-d.oldY)/dy, b=(cone.y+1.35-d.oldY)/dy;
  enter=Math.max(enter,Math.min(a,b));
  exit=Math.min(exit,Math.max(a,b));
  return enter<=exit ? enter : Infinity;
}
function createRace({drivers, cones, puddles=[]}, disabled = -1, trikeStuns = false, onImpact) {
  const field = drivers.map((d,i) => ({...d, id:i, halfLength:vehicleWidths[d.kind]/(2*pixelsPerMetre), halfDepth:tyreDepths[d.kind]/(2*lanePixelsPerMetre), oldX:d.x, oldY:d.y, skill:i!==disabled, v:0, stun:0,
    draftUsed:false, draftFromRank:0, draftUntil:0, fatigue:0, tiredUntil:0, safe:0, slow:0, boost:0, contacts:0, boosts:0, wobbles:0, railCrashes:0,
    wobbleUntil:0, wobbleSide:0, boostRoll:random(d.steerSeed ^ 0x96b3a71d),
    rescueUntil:0, rescuedPool:null, rescueFrom:0, rescueTo:0, railRecoveryUntil:0, railExitSide:0, stunOnLanding:false, bounceUntil:0, bounceSide:0, luckyBounce:false, cryUntil:0, bumpUntil:0,
    bounceRoll:random(d.steerSeed ^ 0x2d8f45a1),
    obstacleIndex:0, passY:null, target:d.y, rand:random(d.steerSeed), time:Infinity}));
  // A crowded grid needs a longer run-up between full car stalls.
  const carRecoverySeconds = Math.min(6.5, 1.5 + Math.max(0, field.length - 5) * 0.2);
  // Repeated contacts on a full grid can strand a scooter or stroller for most of a lap.
  const crowd = Math.max(0, Math.min(1, (field.length - 10) / 40));
  const stunScale = [1, 1 - 0.37*crowd, 1, 1, 1 - 0.52*crowd];
  const recoverySeconds = [carRecoverySeconds, 1 + 2.5*crowd, 1, 1, 1 + 3.8*crowd];
  const paceScale = [1, 1, 1 + 0.07*crowd, 1 + 0.06*crowd, 1];
  const coneUp = cones.map(() => true);
  function hit(d,t,duration=penaltySeconds) {
    if (d.safe > t) return;
    d.stun = t + duration * stunScale[d.kind];
    d.safe = d.stun + recoverySeconds[d.kind];
    d.v = 0;
    d.wobbleUntil = 0;
    d.boost = 0;
    d.bounceUntil = 0;
  }
  const vehicleContacts = new Set();
  function rebound(d,side,t,vehicleContact=false) {
    if (d.stun>t || d.rescueUntil>t) return;
    d.bounceSide=side;
    d.bounceUntil=t+0.58;
    d.luckyBounce=!d.stunOnLanding && vehicleContact && d.bounceRoll()<0.3;
    d.v=d.luckyBounce ? Math.max(14,d.v+4) : d.v*0.8;
  }
  const draftStart = 200, draftDuration = 12, draftMultiplier = 1.9;
  function hornChance(car,active,t){
    if(car.x<draftStart)return;
    const running=active.slice().sort((a,b)=>b.x-a.x || a.tie-b.tie);
    const firstRank=field.length-running.length+1;
    const chaser=running.find((d,i)=>firstRank+i>Math.ceil(field.length/2) &&
      !d.draftUsed && d.x>=draftStart && d.stun<=t && car.x>d.x &&
      car.x-d.x<=10 && Math.abs(car.y-d.y)<=1.8);
    if(!chaser)return;
    chaser.draftUsed=true;
    chaser.draftUntil=t+draftDuration;
    chaser.draftFromRank=firstRank+running.indexOf(chaser);
  }
  let left = field.length;
  let tick = 0;
  function step() {
    if (!left) return;
    const t = tick*dt;
    const active = field.filter(d => !Number.isFinite(d.time));
    const frontX = active.reduce((front, d) => Math.max(front, d.x), -Infinity);
    // Finished drivers retain their podium places.
    const podiumSlots=Math.max(0,3-(field.length-active.length));
    const podium=podiumSlots ? active.slice().sort((a,b)=>b.x-a.x || a.tie-b.tie).slice(0,podiumSlots) : [];
    for(const d of active){
      if(d.kind!==3 || !d.skill)continue;
      const slot=podium.indexOf(d);
      if(slot<0 || d.x<finish*0.30){
        d.fatigue=0;
      }else if(t>=d.tiredUntil && t>=d.stun){
        const leading=active.length===field.length && slot===0;
        d.fatigue+=dt/(leading ? 1.5 : 5);
        if(d.fatigue>=1-1e-10){
          d.tiredUntil = t + penaltySeconds * (1 - 0.70*crowd);
          d.v *= 0.8*crowd;
          d.fatigue=0;
        }
      }
    }
    // All proximity effects read the same start-of-tick positions.
    for (const d of active) {
      if (d.stunOnLanding && t>=d.bounceUntil) {
        d.stunOnLanding=false;
        hit(d,t);
      }
      if (tick%(2*ticksPerSecond)===0) d.target = (d.rand()*2-1)*4.5;
      if (t < d.stun || t < d.fire) continue;
      if (d.kind===1) d.fire=t+5;
      else d.fire+=9;
      if (d.skill && d.kind===0) {
        d.horn = t+1;
        d.engineLagUntil=t+2;
        d.v*=0.90;
        hornChance(d,active,t);
        for (const other of active) if (other.x>d.x) other.slow = Math.max(other.slow,t+penaltySeconds);
      }
      if (d.skill && d.kind===1) {
        d.boosts++;
        d.boost = t+2;
        if (d.boostRoll()<0.22) {
          d.wobbles++;
          d.wobbleUntil=d.boost;
          d.wobbleSide=d.boostRoll()<0.5 ? -1 : 1;
        }
      }
    }
    const prams = active.filter(d => d.kind===4 && d.skill);
    for (const d of active) {
      d.blocked = !(d.kind===3 && d.skill) && prams.some(p => p.x>d.x && p.x-d.x<5 && Math.abs(p.y-d.y)<1);
      d.oldX=d.x;
      d.oldY=d.y;
    }
    for (const d of active) {
      if (d.rescueUntil) {
        const progress=Math.max(0,Math.min(1,1-(d.rescueUntil-t)/0.65));
        d.y=d.rescueFrom+(d.rescueTo-d.rescueFrom)*progress;
        if(t<d.rescueUntil)continue;
        d.rescueUntil=0;
      }
      if (t < d.stun || t < d.tiredUntil) continue;
      const cart = d.kind===2 && d.skill;
      const catchUp = crowd * Math.max(0, Math.min(1, (frontX - d.x - 8) / 45));
      const baseSpeed = t<d.bounceUntil && d.luckyBounce ? 17 : top[d.kind]*d.pace*paceScale[d.kind]*(t<d.boost ? 1.35 : 1);
      const drafting=t<d.draftUntil;
      const speed=baseSpeed*(drafting ? draftMultiplier : 1)*(1 + 0.15*catchUp);
      const pool=puddles.find(p=>{
        const dx=(d.x-p.x)/p.rx;
        if(Math.abs(dx)>1)return false;
        const dy=(d.y-p.y)/p.ry;
        return dx*dx+dy*dy<=1;
      });
      d.inPuddle=Boolean(pool);
      if(cart && pool && d.rescuedPool!==pool){
        let side=d.y>=pool.y ? 1 : -1;
        const clearance=pool.ry+0.25;
        if(Math.abs(pool.y+side*clearance)>halfWidth-0.3)side=-side;
        d.rescueFrom=d.y;
        d.rescueTo=pool.y+side*clearance;
        d.rescuedPool=pool;
        d.rescueUntil=t+3;
        d.v=0;
        d.bounceUntil=0;
        d.luckyBounce=false;
        continue;
      }
      const limit = Math.min(d.inPuddle ? speed*0.55 : Infinity, speed*(t<d.slow ? 0.5 : 1), d.blocked ? 5 : Infinity,
        t<d.bounceUntil && !d.luckyBounce ? 5 : Infinity,
        t<d.cryUntil ? speed*(0.65 - 0.23*crowd) : Infinity, t<d.bumpUntil ? speed*0.80 : Infinity);
      const recovering=t>=d.bounceUntil && t<d.railRecoveryUntil;
      const acceleration=recovering ? 2 : drafting ? 18 : cart || t<d.boost ? 10 : accel[d.kind];
      d.v = Math.min(limit, d.v+acceleration*(1 + 0.75*catchUp)*(t<d.engineLagUntil ? 0.5 : 1)*dt);
      d.x += d.v*dt;
      // Hold a passing line until the front obstacle is behind us.
      while (d.obstacleIndex < cones.length &&
             (!coneUp[d.obstacleIndex] || cones[d.obstacleIndex].x < d.oldX - (d.kind === 0 ? carHalfLength : 0))) {
        d.obstacleIndex++;
        d.passY = null;
      }
      const ahead = cones[d.obstacleIndex];
      if (ahead && d.passY === null && ahead.x - d.oldX < Math.max(9, d.v * 1.3)) {
        const seconds = (ahead.x - d.oldX) / Math.max(1, d.v);
        const predicted = d.y + Math.max(-1.4 * seconds, Math.min(1.4 * seconds, d.target - d.y));
        if (Math.min(d.y, predicted) < ahead.y + 1.45 && Math.max(d.y, predicted) > ahead.y - 1.45) {
          const margin = 1.8;
          let side = d.y >= ahead.y ? 1 : -1;
          if (Math.abs(ahead.y + side * margin) > halfWidth - 0.4) side = -side;
          d.passY = ahead.y + side * margin;
        }
      }
      const steer = d.passY === null
        ? Math.max(-1.4, Math.min(1.4, d.target - d.y))
        : Math.max(-3.5, Math.min(3.5, (d.passY - d.y) * 3));
      let drift=steer+(cart ? Math.min(1,d.v/5)*(6.8*Math.sin(1.85*t+d.phase)+1.6*Math.sin(4.1*t+d.phase)) : 0);
      if (t<d.wobbleUntil) drift=d.wobbleSide*(3.4+4*Math.sin(14*(d.boost-t)));
      if (t<d.bounceUntil) drift=(4+10*(d.bounceUntil-t))*d.bounceSide;
      if (d.railExitSide) {
        d.bounceSide=d.railExitSide;
        drift=d.railExitSide*Math.max(5,Math.abs(drift));
        if (Math.abs(d.y)<=halfWidth-2.5) d.railExitSide=0;
      }
      d.y += dt*drift;
      if (Math.abs(d.y)>halfWidth) {
        if (cart || t>=d.safe) onImpact?.('rail',d.x,d.y,d,null,-Math.sign(d.y),t);
        if (t<d.wobbleUntil && t>=d.safe) d.railCrashes++;
        d.y = Math.sign(d.y)*(halfWidth-0.3);
        if (cart) {
          d.railExitSide=-Math.sign(d.y);
          rebound(d,d.railExitSide,t);
          d.railRecoveryUntil=d.bounceUntil+2;
        } else hit(d,t);
      }
      if (d.x>=finish) {
        d.time = t+dt*(finish-d.oldX)/(d.x-d.oldX);
        left--;
      }
    }
    // Resolve cone contacts in crossing order; a struck cone leaves the road.
    for (let i=0; i<cones.length; i++) {
      if (!coneUp[i]) continue;
      const cone=cones[i];
      let first, earliest=Infinity;
      for (const d of active) {
        if (d.kind === 0) {
          const at = carContact(d, cone);
          if (at < earliest) { first=d; earliest=at; }
          continue;
        }
        if (d.oldX>=cone.x || d.x<cone.x || Math.abs(d.y-cone.y)>0.65) continue;
        const at=(cone.x-d.oldX)/(d.x-d.oldX);
        if (at<earliest) { first=d; earliest=at; }
      }
      if (first) {
        onImpact?.('cone',cone.x,cone.y,first,null,first.y>=cone.y?1:-1,t);
        coneUp[i]=false;
        if (first.kind===2 && first.skill) rebound(first,first.y>=cone.y?1:-1,t);
        else if (trikeStuns || !(first.skill && first.kind===3)) hit(first,t);
      }
    }
    for (let i=0; i<active.length; i++) {
      const a=active[i];
      for (let j=i+1; j<active.length; j++) {
        const b=active[j];
        if (Number.isFinite(a.time) || Number.isFinite(b.time)) continue;
        const hasCart=(a.kind===2 && a.skill) || (b.kind===2 && b.skill);
        const pair=a.id*field.length+b.id;
        if (Math.abs(a.x-b.x)>a.halfLength+b.halfLength || Math.abs(a.y-b.y)>a.halfDepth+b.halfDepth) {
          vehicleContacts.delete(pair);
          continue;
        }
        if (vehicleContacts.has(pair)) continue;
        vehicleContacts.add(pair);
        const contactX=(Math.max(a.x-a.halfLength,b.x-b.halfLength)+Math.min(a.x+a.halfLength,b.x+b.halfLength))/2;
        const contactY=(Math.max(a.y-a.halfDepth,b.y-b.halfDepth)+Math.min(a.y+a.halfDepth,b.y+b.halfDepth))/2;
        onImpact?.('contact',contactX,contactY,a,b,a.y>b.y?1:-1,t);
        for (const [d,side] of [[a,a.y>b.y ? 1 : -1],[b,b.y>=a.y ? 1 : -1]]) {
          d.contacts++;
          if (d.skill && d.kind===2) {
            const other=d===a?b:a;
            if (other.kind===0 && d.stun<=t) d.stunOnLanding=true;
            rebound(d,side,t,true);
            continue;
          }
          if (d.skill && d.kind===3) {
            if (trikeStuns) hit(d,t);
            else d.cryUntil=t+penaltySeconds;
            continue;
          }
          if (hasCart && d.kind===1) {
            d.boost=0;
            d.wobbleUntil=0;
            hit(d,t,1.5);
            continue;
          }
          if (hasCart) { d.bumpUntil=t+penaltySeconds; continue; }
          hit(d,t);
          d.y=Math.max(-halfWidth,Math.min(halfWidth,d.y+side*0.7));
        }
      }
    }
    tick++;
  }
  // The automatic camera follows an actual climb. Pinned spectators keep their driver.
  const highlightGain = Math.max(1, Math.ceil(field.length / 10));
  let highlightTick = -1, highlight = null;
  function currentHighlight() {
    if (highlightTick === tick) return highlight;
    highlightTick = tick;
    const previous = highlight?.id;
    highlight = null;
    const now = tick * dt;
    if (!field.some(d => d.draftUntil > now && !Number.isFinite(d.time))) return null;
    const running = field.filter(d => !Number.isFinite(d.time)).sort((a, b) => b.x - a.x || a.tie - b.tie);
    for (let i = 0; i < running.length; i++) {
      const d = running[i], rank = field.length - running.length + i + 1;
      if (d.draftUntil <= now || d.draftFromRank - rank < highlightGain) continue;
      if (!highlight || d.id === previous) highlight = {id:d.id, rank, until:d.draftUntil};
      if (d.id === previous) break;
    }
    return highlight;
  }
  const order = () => field.map((_,i)=>i).sort((a,b)=>field[a].time-field[b].time || field[a].tie-field[b].tie);
  return {field, cones, puddles, coneUp, step, order, get highlight(){return currentHighlight();}, get done() {return left===0;}, get time() {return tick*dt;}};
}

// Compare anonymous grids using the same fixed-step physics as the live race.
const searchBudgetMs = 5000;
const rankCheckpoints = [250, 300, 450, 475];

function* raceTier(setup) {
  const trial = createRace(setup);
  const snapshots = [];
  const count = trial.field.length;
  const front = Math.min(5, Math.ceil(count / 4));
  const half = Math.ceil(count / 2);
  const bigGain = Math.ceil(count / 4);

  while (trial.time < 600) {
    for (let tick = 0; tick < ticksPerSecond / 4; tick++) trial.step();
    let leadX = -Infinity, finishers = 0;
    for (const driver of trial.field) {
      leadX = Math.max(leadX, driver.x);
      if (Number.isFinite(driver.time)) finishers++;
    }
    if (snapshots.length < rankCheckpoints.length && leadX >= rankCheckpoints[snapshots.length]) {
      const order = trial.field.slice().sort((a, b) => b.x - a.x || a.tie - b.tie);
      const ranks = [];
      for (let i = 0; i < count; i++) ranks[order[i].id] = i + 1;
      snapshots.push(ranks);
    }
    if (finishers >= 2) {
      const [at250, at300, at450, at475] = snapshots;
      const [first, second] = trial.order();
      const finishGap = trial.field[second].time - trial.field[first].time;
      let tier = finishGap <= 1 ? 3 : 4;
      for (let id = 0; id < count; id++) {
        // Both early samples must place this racer behind, and both late samples ahead.
        const early = Math.min(at250[id], at300[id]);
        const late = Math.max(at450[id], at475[id]);
        if (early > half && late <= front) return 0;
        if (early - late < bigGain) continue;
        if (late <= front) tier = Math.min(tier, 1);
        else if (early > half) tier = Math.min(tier, 2);
      }
      return tier;
    }
    yield;
  }
  return Infinity;
}

function createRaceSearch(count, deadline) {
  const result = {completed: 0, best: null};
  const words = new Uint32Array(2);
  let offset = crypto.getRandomValues(words)[0] % types.length;
  let seed, tieBreak, scoring;

  function runUntil(sliceEnd) {
    const stop = Math.min(sliceEnd, deadline);
    while (performance.now() < stop) {
      if (!scoring) {
        crypto.getRandomValues(words);
        seed = words[0];
        // An independent lottery within each tier works across worker lanes too.
        tieBreak = words[1] / 4294967296;
        scoring = raceTier(grid(count, seed, offset));
      }
      const step = scoring.next();
      if (!step.done) continue;
      // A batch can straddle the deadline. Only compare scores finished in time.
      if (performance.now() >= deadline) return;
      if (Number.isFinite(step.value)) {
        result.completed++;
        const score = step.value + tieBreak;
        if (!result.best || score < result.best.score) {
          result.best = {seed, offset, score};
        }
      }
      offset = (offset + 1) % types.length;
      scoring = null;
    }
  }
  return {result, runUntil};
}

return {grid, createRace, createRaceSearch, raceTier, searchBudgetMs, types, dt, finish, vehicleWidths, pixelsPerMetre, lanePixelsPerMetre};
})();
if (typeof module !== 'undefined') module.exports = DustRace;

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({data}) => {
    // Workers and the page have different performance.now() origins.
    const deadline = data.endTime - performance.timeOrigin;
    const search = DustRace.createRaceSearch(data.count, deadline);
    while (performance.now() < deadline) {
      search.runUntil(performance.now() + 100);
      self.postMessage({result: search.result, done: false});
    }
    self.postMessage({result: search.result, done: true});
  };
}
