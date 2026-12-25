# Records the clips on the CONTROLS pages. Every clip is the real game played with real key presses, taped as numbers (who stood
# where, in which pose), not as video: lessons.js plays them back with the game's own drawings. Run it again after changing a move.
#   python scripts/record-lessons.py [http://localhost:5199/] [only,these,ids]      needs the dev server and playwright
import sys, json, os, time
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5199/'
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sprites', 'retro', 'lessons.json')
G = 'PX+PW'
RUN = "at(q,MX-90,MY);q.vx=1.3;own(q);"
NEAR = "at(q,{x},{y});q.vx=1.3;own(q);at(gk,PX+PW-8,MY);"
HIGH = "const w=home[6];w.kickCD=40;at(w,{wx},{wy});ball.x=w.x;ball.y=w.y;ball.z=0;makePass(w,q,{{x:q.x+{lx},y:q.y+{ly}}},'longpass');"
# id: setup, who is in it (h = ours, a = theirs), keys [from, to, key], frames, what must have happened (S = callouts so far)
SCENES = {
 'pass':   (RUN + "at(m,q.x+95,MY-42);at(a,q.x+80,MY+46);", 'h9 h8 a5', [(0, 200, 'KeyD'), (24, 28, 'KeyE')], 96, "ball.owner===m"),
 'long':   (RUN + "at(m,q.x+230,MY-60);at(a,q.x+85,MY+44);at(b,q.x+140,MY+12);", 'h9 h8 a5 a6', [(0, 200, 'KeyD'), (20, 23, 'KeyE'), (28, 31, 'KeyE')], 140, "S.includes('LONG BALL!')&&ball.owner===m"),
 'bounce': (RUN + "at(m,q.x+190,MY+4);at(a,q.x+118,MY+2);", 'h9 h8 a5', [(0, 200, 'KeyD'), (20, 40, 'KeyE')], 110, "S.includes('BOUNCE PASS!')&&ball.owner===m"),
 'first':  ("at(q,MX,MY+16);q.dir=-1;at(m,q.x+55,q.y-66);const w=home[6];at(w,q.x-100,MY+26);w.kickCD=40;own(w);makePass(w,q,q);at(a,q.x+40,q.y+14);", 'h9 h8 h6 a5', [(0, 200, 'KeyW'), (4, 9, 'KeyE')], 90, "ball.owner===m"),
 'dummy':  ("at(q,MX,MY);q.dir=-1;at(m,q.x+92,q.y+10);const w=home[6];at(w,q.x-95,MY-6);w.kickCD=40;own(w);makePass(w,q,q);at(a,q.x+26,q.y-14);", 'h9 h8 h6 a5', [(5, 9, 'KeyQ')], 84, "S.some(s=>/DUMMY/.test(s))&&ball.owner===m"),
 'power':  (NEAR.format(x=G + '-215', y='MY+34'), 'h9 a0', [(0, 200, 'KeyD'), (22, 38, 'Space')], 116, "score[0]===1&&!S.some(s=>/THUNDER|RANGER|KNUCKLE/.test(s))"),
 'green':  (NEAR.format(x=G + '-270', y='MY+20') + "at(a,q.x+70,q.y+34);", 'h9 a0 a5', [(0, 200, 'KeyD'), (22, 46, 'Space')], 124, "S.some(s=>/THUNDER|RANGER|KNUCKLE/.test(s))&&score[0]===1"),
 'fire':   (NEAR.format(x=G + '-290', y='MY+18') + "at(a,q.x+80,q.y+40);", 'h9 a0 a5', [(0, 200, 'KeyD'), (22, 52, 'Space')], 128, "S.some(s=>/FIREBALL/.test(s))&&score[0]===1"),
 'dink':   (NEAR.format(x=G + '-150', y='MY+10') + "at(gk,PX+PW-46,MY);", 'h9 a0', [(0, 200, 'KeyD'), (16, 19, 'Space'), (24, 27, 'Space')], 112, "S.includes('DINK!')&&score[0]===1"),
 'volley': (f"at(q,{G}-140,MY);q.vx=1.2;at(gk,PX+PW-8,MY);" + HIGH.format(wx=G + '-180', wy='MY-170', lx=24, ly=0), 'h9 h6 a0', [(0, 200, 'KeyD'), (14, 18, 'Space')], 124, "S.some(s=>/VOLLEY/.test(s))&&score[0]===1"),
 'chop':   (RUN + "at(a,q.x+74,MY+2);", 'h9 a5', [(0, 26, 'KeyD'), (22, 200, 'KeyW'), (27, 200, 'KeyD'), (24, 28, 'KeyQ')], 104, "S.includes('CHOP!')&&ball.owner===q"),
 'cut':    (NEAR.format(x=G + '-215', y='MY+46') + "at(a,q.x+66,q.y-2);", 'h9 a0 a5', [(0, 26, 'KeyD'), (22, 60, 'KeyW'), (24, 28, 'KeyQ'), (40, 57, 'Space'), (60, 200, 'KeyD')], 140, "S.includes('CHOP AND SHOOT!')&&score[0]===1"),
 'fake':   (RUN + "at(a,q.x+76,MY+3);", 'h9 a5', [(0, 200, 'KeyD'), (12, 32, 'Space'), (27, 31, 'KeyQ')], 100, "S.includes('CHOP!')&&ball.owner===q"),
 'drag':   (RUN + "at(a,q.x+72,MY+2);", 'h9 a5', [(0, 27, 'KeyD'), (27, 70, 'KeyA'), (70, 200, 'KeyW')], 100, "did('dragback')&&ball.owner===q"),
 'step':   (RUN + "at(a,q.x+78,MY+2);", 'h9 a5', [(0, 27, 'KeyD'), (40, 200, 'KeyD'), (44, 200, 'KeyS')], 100, "did('stepover')&&ball.owner===q"),
 'sprint': (RUN + "at(q,MX-150,MY);own(q);at(a,q.x-24,MY+16);", 'h9 a5', [(0, 200, 'KeyD'), (44, 200, 'ShiftLeft')], 132, "ball.owner===q"),
 'tackle': ("at(a,MX+70,MY);a.dir=-1;a.vx=-1.1;own(a);at(q,MX-50,MY+6);", 'h9 a5', [(0, 200, 'KeyD'), (40, 43, 'KeyC')], 96, "S.includes('TACKLE!')"),
 'switch': ("at(a,MX+50,MY-14);a.dir=-1;a.vx=-1;own(a);at(q,MX+80,MY+48);at(home[4],MX-55,MY-4);at(m,MX+20,MY+60);", 'h9 h4 h8 a5', [(30, 34, 'Tab'), (46, 200, 'KeyD')], 100, "home[4].controlled"),
}
JS = r"""()=>{let vt=performance.now(),cb=null;window.requestAnimationFrame=f=>(cb=f,1);
 const E=c=>window.__t(c), key=(k,d)=>window.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:k,key:k}));
 const step=()=>{vt+=1000/60;const f=cb;cb=null;f&&f(vt)}; window.__step=step;
 const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 E(`window.__one=(cast,held)=>{
   const men=cast.map(c=>(c[0]==='h'?home:away)[c.slice(1)]), q=home[ctrlIdx], pack=n=>String.fromCharCode(...n.map(v=>63+clamp(Math.round(v*2),-28,28)));
   let gd=null; if(ctrl1.kickState==='charging'){const g=shotGuide(q,{dx:held.x,dy:held.y,aimDx:0,aimDy:0,aimActive:false},ctrl1); if(g)gd=[g.sim.onFire?1:g.sim.isCurveShot?2:0,...g.pts.flatMap(p=>[Math.round(p.x),Math.round(p.y)])];}
   const now=[]; for(const c of callouts)if(!window.__seen.has(c)){window.__seen.add(c);const s=c.text.replace(/[^\\x20-\\x7E]/g,'').trim();window.__S.push(s);now.push([c.dur,Math.round(RETRO.lean(c.x,c.y)),Math.round(c.y),s]);}
   return{m:men.map(p=>{const s=p._shot;return[s[1],Math.floor(s[2]),Math.round(s[3]),Math.round(s[4]),(s[5]?1:0)+(s[6]<1?2:0),s[7]||0]}),
     b:[Math.round(ball.shot[0]*2),Math.round(ball.shot[1]*2),Math.round(ball.shot[2]*2),Math.round((ball.shot[3]||0)*10),(ball.shot[4]?1:0)+(ball.shot[5]?2:0),Math.round((ball.shot[6]||0)*20)],
     o:ball.owner?men.indexOf(ball.owner):-1,c:men.indexOf(q),i:[held.x,held.y,held.k],p:ctrl1.kickState==='charging'?Math.round(ctrl1.kickCharge*100):-1,g:gd,n:netShape().map(s=>s?pack(Array.from(s)):0),s:now};}`);
 const BIT={ShiftLeft:1,Space:2,KeyE:4,KeyQ:8,KeyC:16,Tab:32}, ALL=['KeyW','KeyA','KeyS','KeyD',...Object.keys(BIT)];
 const clean=()=>{for(const k of ALL)key(k,0);
   E("cutscene=null;phase='play';timer=100;callouts.length=0;particles.length=0;weatherMode='clear';score[0]=score[1]=0;goalBanner=null;drop=null;slowMo&&0;");};
 window.take=(sc,cast,evs,frames,ok,seed)=>{
   Math.random=rng(seed); window.__seen=new Set();window.__S=[];
   for(const k of ALL)key(k,0);
   E("p1TeamIdx=0;p2TeamIdx=1;gameMode='vsAI';startMatchFromMenu();cutscene=null;"); 
   E("cutscene=null;phase='play';timer=100;halfTimeShown=true;callouts.length=0;weatherMode='clear';score[0]=score[1]=0;goalBanner=null;Object.assign(ctrl1,{chord:false,kickState:'idle',kickCharge:0,passT:99,prevKickHeld:false,swT:999});ball.inGoal=0;ball.netted=false;Object.assign(ball,{vx:0,vy:0,vz:0,z:0,passTo:null,land:null,owner:null});endShot();"
    +"for(const p of [...home,...away])Object.assign(p,{act:null,dive:null,move:null,first:null,take:null,vx:0,vy:0,kickCD:0,seen:0,holdT:0,speechBubble:null,stamina:100,moveCD:0,lastMove:'',missT:0,receivedAt:null});switchTo(9);"
    +"window.__cast="+JSON.stringify(cast)+";window.__park=()=>{[...home,...away].forEach((p,i)=>{const id=(p.team==='home'?'h':'a')+(p.team==='home'?home:away).indexOf(p);if(!window.__cast.includes(id)){p.x=p.team==='home'?PX+20+i*6:PX+PW-20-i*6;p.y=PY+PH-6;p.vx=p.vy=0;p.tackleCD=99;p.dash=null;}})};"
    +"{const q=home[9],m=home[8],a=away[5],b=away[6],gk=away[0],at=(p,x,y)=>{p.x=p._x=x;p.y=p._y=y;p.hx=x;p.hy=y;},own=o=>{ball.owner=o;ball.x=o.x+8*o.dir;ball.y=o.y;prevOwner=o};q.dir=1;q.at={...q.at,sho:9,spd:8};q.fireball="+(window.__fire?"true":"false")+";for(const p of[a,b])p.tackleCD=70;window.__park();"+sc+"}camFX=home[9].x;camFY=MY;");
   const T=[], down=new Set();
   for(let f=0;f<frames;f++){
     for(const[x,y,k]of evs){if(f===x&&!down.has(k)){down.add(k);key(k,1);}if(f===y){down.delete(k);key(k,0);}}
     E("window.__park();if(phase==='play')timer=100;ctrl1.swT=Math.max(ctrl1.swT||0,9)"); step();
     let x=(down.has('KeyD')?1:0)-(down.has('KeyA')?1:0), y=(down.has('KeyS')?1:0)-(down.has('KeyW')?1:0), k=0; for(const b in BIT)if(down.has(b))k|=BIT[b];
     window.__held={x,y,k}; E("window.__f=window.__one(window.__cast,window.__held)"); T.push(window.__f);
   }
   for(const k of ALL)key(k,0); window.__T=T;
   E("{const q=home[9],m=home[8],a=away[5],S=window.__S,did=n=>window.__T.some(f=>f.m[f.c]?.[0].startsWith(n));window.__ok=!!("+ok+")}"); return[window.__ok,window.__S,T];
 };
 // A piece of a real match, everybody in it, for comparing the camera views
 window.match=seed=>{Math.random=rng(seed);window.__seen=new Set();window.__S=[];E("p1TeamIdx=0;p2TeamIdx=1;gameMode='vsAI';startMatchFromMenu();cutscene=null;setCpuMode(true);phase='play'");
   E("window.__cast=[...home.map((_,i)=>'h'+i),...away.map((_,i)=>'a'+i)];home.forEach(p=>p.controlled=false);window.__held={x:0,y:0,k:0};weatherMode='clear'");
   const T=[];let goal=-1; for(let f=0;f<2600&&(goal<0||f<goal+44);f++){E("cutscene=null;weatherMode='clear';if(phase==='kickoff')phase='play'");step();E("window.__f=window.__one(window.__cast,window.__held);window.__g=phase==='goal'&&score[0]");window.__f.c=window.__f.o;T.push(window.__f);if(goal<0&&window.__g)goal=f;}
   E("setCpuMode(false)"); return goal<260?null:T.slice(-300);};
}"""
def squeeze(T, cast, men, every=2):
    """Column by column and as differences: it packs far smaller."""
    calls = [[i // every, *s] for i, f in enumerate(T) for s in f['s']]; keep = T[::every]; anims = []
    def no(a):
        if a not in anims: anims.append(a)
        return anims.index(a)
    diff = lambda v: [v[0]] + [y - x for x, y in zip(v, v[1:])]
    cols = [[diff([no(f['m'][i][0]) if k == 0 else f['m'][i][k] for f in keep]) for k in range(6)] for i in range(len(cast))]
    d = dict(every=every, men=men, anims=anims, m=cols, b=[diff([f['b'][k] for f in keep]) for k in range(6)], o=[f['o'] for f in keep], c=[f['c'] for f in keep],
             i=[f['i'] for f in keep], calls=calls)
    if any(f['p'] >= 0 for f in keep): d['p'] = [f['p'] for f in keep]; d['g'] = [f['g'] or 0 for f in keep]
    if any(any(f['n']) for f in keep): d['n'] = [f['n'][1] or 0 for f in keep]; d['n0'] = [f['n'][0] or 0 for f in keep]
    if not any(d.get('n0', [])): d.pop('n0', None)
    return d
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 960, 'height': 540}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    def fix(rt):
        r = rt.fetch(); t = r.text(); k = 'requestAnimationFrame(loop)'; i = t.rfind(k); rt.fulfill(response=r, body=t if i < 0 else t[:i] + '(window.__t=c=>eval(c),' + k + ')' + t[i + len(k):])
    pg.route(lambda u: 'html-proxy' in u, fix); pg.goto(URL, wait_until='domcontentloaded', timeout=30000); pg.wait_for_function('()=>!!window.__t', timeout=30000); pg.wait_for_timeout(1500)
    pg.evaluate(JS.replace("slowMo&&0;", "")); pg.wait_for_timeout(50)
    done = json.load(open(OUT)) if os.path.exists(OUT) else {}
    who = lambda cast: [[c[0], *pg.evaluate("c=>{window.__t(`window.__w=(()=>{const p=(${JSON.stringify(c)}[0]==='h'?home:away)[${c.slice(1)}];return[p.name,p.role]})()`);return window.__w}", c)] for c in cast]
    for n, (setup, cast, evs, frames, ok) in SCENES.items():
        if ONLY and n not in ONLY: continue
        cast = cast.split(); pg.evaluate("f=>{window.__fire=f}", n == 'fire'); t0 = time.time(); last = None
        for seed in range(1, 41):
            # a slightly different moment on every try: the last press earlier or later
            late = 0 if seed < 4 else (seed // 2) * (1 if seed % 2 else -1) // 2; tap = max((i for i, e in enumerate(evs) if e[1] < 200 and 'Key' + e[2][-1] not in ('KeyW', 'KeyA', 'KeyS', 'KeyD')), default=-1)
            moved = [(x + late, y + late, k) if i == tap else (x, y, k) for i, (x, y, k) in enumerate(evs)]
            good, S, T = pg.evaluate("a=>window.take(...a)", [setup, cast, moved, frames, ok, seed]); last = S
            if good or time.time() - t0 > float(os.environ.get('TRY', 10)): break
        tr = ' '.join(f"{i}:{f['m'][f['c']][0] if f['c']>=0 else '-'}/{f['o']}/{f['p']}" for i, f in enumerate(T) if i % 4 == 0) if os.environ.get('TRACE') else ''
        print(f"{n:8} {'ok' if good else 'NOT RIGHT'} seed {seed} {S} {tr}", flush=True)
        if good: done[n] = squeeze(T, cast, who(cast))
    if not ONLY or 'camera' in ONLY:
        for seed in range(1, 25):
            T = pg.evaluate("s=>window.match(s)", seed)
            if T: cast = ['h%d' % i for i in range(10)] + ['a%d' % i for i in range(10)]; done['camera'] = squeeze(T, cast, who(cast)); print('camera   ok seed', seed); break
        else: print('camera   NOT RIGHT')
    json.dump(done, open(OUT, 'w'), separators=(',', ':')); print(os.path.getsize(OUT) // 1024, 'KB', errs[:3]); b.close()
