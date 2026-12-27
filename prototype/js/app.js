// Pharos: экраны, управление камерой и игровая логика.
window.P = window.P || {};
(()=>{
const $=id=>document.getElementById(id),t=P.t,S=P.store,B=document.body;
const h=(tag,o={},...ch)=>{const e=document.createElement(tag);for(const k in o){const v=o[k];if(k==='on')for(const n in v)e.addEventListener(n,v[n]);else if(k in e&&k!=='list')e[k]=v;else if(v!=null)e.setAttribute(k,v)}e.append(...ch.flat().filter(x=>x!=null&&x!==false));return e};
const ICON={book:'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10M9 8h5',sky:'M5 18 9 8l7 3 3-6M5 18h.01M9 8h.01M16 11h.01M19 5h.01M16 11l1 8M17 19h.01',pen:'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',x:'M6 6l12 12M18 6 6 18',gear:'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',star:'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z',l:'M15 5l-7 7 7 7',r:'M9 5l7 7-7 7'};
const ic=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',ICON[n]);s.append(p);return s};
const face=m=>`nuni/${['happy','laugh','think','sad','angry'].includes(m)?m:'happy'}.webp`;
const DRAFT='pharos.draft.v1';
let W,demo=null,view='splash',open=null,look=false,lastMem=null,tipI=0;
const mems=()=>demo||S.list;
P.lang=S.settings.lang||((navigator.language||'ru').toLowerCase().startsWith('en')?'en':'ru');

// ---------- Нуни говорит ----------
let sayT;const say=(text,btns=[],pose='happy',ms=9000)=>{const s=$('say');s.querySelector('p').textContent=text;s.querySelector('div').replaceChildren(...btns.map(([n,f])=>h('button',{textContent:n,on:{click:()=>{hush();f&&f()}}})));$('nuniB').firstChild.src=`nuni/${pose}.webp`;s.classList.remove('off');clearTimeout(sayT);if(ms)sayT=setTimeout(hush,ms);if(W)W.nu.hop=.8};
const hush=()=>{clearTimeout(sayT);$('say').classList.add('off')};
const tip=()=>{const L=mems();if(L.length>2&&tipI%3===2){const m=L[Math.floor(Math.random()*L.length)];say(t('recall')(m.text.length>80?m.text.slice(0,78)+'…':m.text),[[t('view'),()=>showMem(m.id)]],'cup',12000)}else say(t('tips')[tipI%t('tips').length],tipI%5===3?[[t('toBottle'),askBottle]]:[],['map','happy','think','pack','laugh'][tipI%5]);tipI++};

// ---------- Задания, серия и достижения ----------
const ACH=[{id:'first',ok:L=>L.length>=1},{id:'three',ok:L=>L.length>=3},{id:'ten',ok:L=>L.length>=10},{id:'places',ok:L=>new Set(L.map(m=>m.env.biome)).size>=5},{id:'moods',ok:L=>new Set(L.map(m=>m.mood)).size>=5},{id:'tags',ok:L=>new Set(L.map(m=>m.tag)).size>=4},{id:'bottle',ok:()=>(S.settings.bottle||0)>=1},{id:'streak',ok:()=>streak()>=3},{id:'play',ok:()=>(S.settings.played||0)>=3}];
const BIOMES=Object.keys(P.T.ru.biomes).filter(k=>k!=='coast');
const dayKey=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const markDay=()=>{const s=new Set(S.settings.days||[]);s.add(dayKey(new Date()));S.set('days',[...s].slice(-60))};
const streak=()=>{const s=new Set(S.settings.days||[]),d=new Date();let n=0;while(s.has(dayKey(d))){n++;d.setDate(d.getDate()-1)}return n};
const dailyBiome=()=>{const d=new Date(),seed=d.getFullYear()*400+d.getMonth()*31+d.getDate(),used=new Set(mems().map(m=>m.env.biome)),free=BIOMES.filter(b=>!used.has(b));return free.length?free[seed%free.length]:null};
const dailyDone=q=>{const t0=new Date().setHours(0,0,0,0);return mems().some(m=>m.at>=t0&&(!q||m.env.biome===q))};
const checkAch=()=>{if(demo)return[];const got=S.settings.ach||[],L=mems(),fresh=ACH.filter(a=>!got.includes(a.id)&&a.ok(L));if(fresh.length)S.set('ach',[...got,...fresh.map(a=>a.id)]);return fresh};
function quests(){view='quests';checkAch();const q=dailyBiome(),done=dailyDone(q),got=S.settings.ach||[],n=streak();
  const row=(ok,a)=>h('div',{className:'row',style:'grid-template-columns:30px 1fr;cursor:default'},h('b',{textContent:ok?'✓':'○',style:'font-size:20px;text-align:center;color:'+(ok?'#2e7d4f':'#8a7f6c')}),h('div',{},h('b',{textContent:t('ach')[a.id][0]}),h('span',{textContent:t('ach')[a.id][1]})));
  sheet([head(t('quests')),h('b',{textContent:t('daily')}),h('p',{className:'q',textContent:!q?t('allDone'):done?t('dailyDone'):t('questFor')(t('biomes')[q])}),!done&&h('button',{className:'main',textContent:t('dailyGo'),on:{click:()=>write()}}),h('p',{className:'note',textContent:t('streak')(n)}),h('button',{className:'main',textContent:t('gamesBtn'),on:{click:games}}),h('div',{className:'acts'},h('button',{textContent:t('journeyBtn'),on:{click:journey}}),h('button',{textContent:t('lettersBtn'),on:{click:letters}}),h('button',{textContent:t('islandBtn'),on:{click:island}}),h('button',{textContent:t('puzTitle'),on:{click:puzzles}})),h('b',{textContent:`${t('achTitle')}: ${got.length}/${ACH.length}`}),...ACH.map(a=>row(got.includes(a.id),a))])}

// ---------- Панель ----------
const sheet=(nodes,short)=>{stopGame();const s=$('sheet');$('body').replaceChildren(h('div',{className:'p'},nodes));s.classList.toggle('short',!!short);s.classList.add('on');s.setAttribute('aria-hidden','false');s.scrollTop=0;B.classList.add('busy');hush();frameView()};
const hideSheet=()=>{stopGame();$('sheet').classList.remove('on');$('sheet').setAttribute('aria-hidden','true');B.classList.remove('busy');frameView()};
const head=(title,close=home)=>h('div',{className:'h'},h('h2',{textContent:title}),h('button',{ariaLabel:t('close'),title:t('close'),on:{click:close}},ic('x')));
const frameView=()=>{if(!W)return;const on=$('sheet').classList.contains('on'),wide=innerWidth>=820;W.shiftT=on&&!wide?Math.min(.3,$('sheet').offsetHeight/innerHeight*.5):innerWidth<innerHeight&&view==='world'?.14:0;W.shiftXT=on&&wide?213/innerWidth:0};
const ambient=()=>{const l=lastMem&&mems().find(m=>m.id===lastMem)||mems()[mems().length-1];return l?l.env:{biome:'coast',time:'sunset',weather:'clear'}};
const applyEnv=(e,clear)=>{W.clear=!!clear;W.setEnv(e);W.setBiome(e.biome);sound.mix(e)};
function home(){W.dim=false;view='world';open=null;look=false;B.classList.remove('look');$('back').hidden=true;$('stars').hidden=true;$('top').hidden=false;hideSheet();cam.mode='follow';applyEnv(ambient());status()}
const status=()=>{const n=mems().length,next=P.world.thresh.findIndex(x=>x>n);W.level=n;W.refresh();W.syncItems(mems());W.syncShips(mems());W.setZones(zonesOf(mems()));$('light').firstElementChild.style.width=Math.min(100,8+n/10*92)+'%';$('lightT').textContent=n&&next<0?t('lightMax'):next>0?`${t('next')(W.thresh[next]-n)} ${t('islets')[next-1]}`:'';$('demoBar').hidden=!demo};

// ---------- Запись ----------
function write(edit,question){
  view='write';let m=edit?{...edit,env:{...edit.env}}:null;let d={};if(!edit)try{d=JSON.parse(localStorage.getItem(DRAFT))||{}}catch(e){}
  if(question)d={text:d.text||'',q:question};
  const st=m?{text:m.text,when:m.when||'',mood:m.mood,man:{...m.env}}:{text:d.text||'',when:d.when||'',mood:d.mood||'happy',man:d.man||{},q:d.q};
  const keep=()=>{if(!edit)try{localStorage.setItem(DRAFT,JSON.stringify(st))}catch(e){}};
  let an=P.analyze(st.text);const ta=h('textarea',{id:'mText',value:st.text,placeholder:t('ph'),maxLength:8000}),wh=h('input',{id:'mWhen',value:st.when,placeholder:t('whenPh'),maxLength:60,autocomplete:'off'}),found=h('p',{className:'found'}),btn=h('button',{className:'main',textContent:t(edit?'saveEdit':'save')});
  const picks={},pick=(g,names,key)=>{const r=h('div',{className:'pick',role:'group',ariaLabel:t(key)},Object.entries(t(names)).map(([k,v])=>h('button',{type:'button',textContent:v,value:k,on:{click:()=>{st.man[g]=st.man[g]===k&&!edit?undefined:k;paint();keep()}}})));picks[g]=r;return h('div',{},h('label',{textContent:t(key)}),r)};
  const env=()=>({biome:st.man.biome||an.biome,time:st.man.time||(st.man.biome?P.DEF[st.man.biome][0]:an.time),weather:st.man.weather||(st.man.biome?P.DEF[st.man.biome][1]:an.weather)});
  const paint=()=>{const e=env();for(const g in picks)for(const b of picks[g].children){const on=b.value===e[g];if(on&&b.getAttribute('aria-pressed')!=='true')picks[g].scrollTo({left:b.offsetLeft-picks[g].offsetLeft-60,behavior:'smooth'});b.setAttribute('aria-pressed',on)}
    found.replaceChildren();if(st.man.biome||st.man.time||st.man.weather)found.append(t('manual'));else if(an.matched)found.append(t('auto')+' ',h('b',{textContent:an.words.join(', ')}));else found.append(t('autoNone'));
    applyEnv(e,true);btn.disabled=!ta.value.trim()};
  let deb;ta.addEventListener('input',()=>{st.text=ta.value;btn.disabled=!ta.value.trim();clearTimeout(deb);deb=setTimeout(()=>{an=P.analyze(st.text);if(view==='write')paint();keep()},450)});wh.addEventListener('input',()=>{st.when=wh.value;keep()});
  const moods=h('div',{className:'moods',role:'group',ariaLabel:t('mood')},Object.entries(t('moods')).map(([k,v])=>h('button',{type:'button',ariaPressed:st.mood===k,on:{click:e=>{st.mood=k;for(const b of moods.children)b.setAttribute('aria-pressed',b===e.currentTarget);keep()}}},h('img',{src:face(k),alt:''}),v)));
  btn.onclick=async()=>{
    const text=ta.value.trim();if(!text)return;btn.disabled=true;clearTimeout(deb);an=P.analyze(text);
    if(S.settings.smart&&P.smart&&!demo&&!edit&&!P.needsCare(text)){btn.textContent=t('thinking');an=await P.analyzeSmart(text,st.mood)}
    const list=mems(),used=new Set(list.map(x=>x.slot));let slot=0;while(used.has(slot))slot++;
    const r={...(m||{id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:Date.now(),slot}),text,when:wh.value.trim(),mood:st.mood,env:env(),tag:an.tag};if(st.q)r.q=st.q;
    const before=list.length;let ok=true;if(demo){const i=demo.findIndex(x=>x.id===r.id);i<0?demo.push(r):demo[i]=r}else ok=await S.save(r);
    if(!ok){btn.disabled=false;btn.textContent=t('saveFail');return}
    if(!edit){try{localStorage.removeItem(DRAFT)}catch(e){}if(st.q){const n=(S.settings.bottle||0)+1;S.set('bottle',n);W.placeBottle(n)}}
    lastMem=r.id;home();const s=W.slots[r.slot%W.slots.length];W.nuniGo(s[0]+1.8,s[1]+1.4);
    const up=W.thresh.indexOf(mems().length);
    if(P.needsCare(text))say(t('care'),[],'sad',0);else say(an.line||t('react')[r.mood]||t('react').happy,[],r.mood,11000);const fresh=newLetters(),got=checkAch();if(!got.length&&fresh.length)setTimeout(()=>{if(view==='world')say(t('letterIn')(t('letters')[fresh[0]].from),[[t('lettersBtn'),letters]],'happy',10000)},5000);if(got.length)setTimeout(()=>{if(view==='world')say(t('gotNew')(t('ach')[got[0].id][0]),[[t('achTitle'),quests]],'laugh',10000)},5000);
    if(!edit&&up>0&&mems().length>before&&!P.needsCare(text))setTimeout(()=>{if(view==='world')say(t('opened')(t('islets')[up-1]),[],'map',14000)},7000)};
  sheet([head(t(edit?'editMem':'newMem'),()=>{home();if(!edit&&ta.value.trim())say(t('confirmDraft'),[],'happy',4000)}),st.q&&h('p',{className:'q',textContent:st.q}),h('div',{},ta),!edit&&!st.q&&h('div',{},h('label',{textContent:t('nudgeLbl')}),h('div',{className:'nudges',role:'group'},t('nudges').map(q=>h('button',{type:'button',textContent:q,on:{click:()=>{st.text=ta.value;keep();write(null,q)}}})))),h('div',{},h('label',{textContent:t('mood')}),moods),h('div',{},found,pick('biome','biomes','place')),pick('time','times','time'),pick('weather','weathers','weather'),h('div',{},h('label',{htmlFor:'mWhen',textContent:t('when')}),wh),btn]);
  ta.setAttribute('aria-label',t('newMem'));cam.mode='scene';paint();if(innerWidth>=820)ta.focus({preventScroll:true})}

// ---------- Просмотр ----------
function showMem(id,sure){
  const L=[...mems()].sort((a,b)=>a.at-b.at),i=L.findIndex(m=>m.id===id);if(i<0)return home();const m=L[i];view='card';W.dim=false;open=lastMem=id;$('stars').hidden=true;$('top').hidden=false;
  const s=W.slots[(m.slot??i)%W.slots.length];if(Math.hypot(s[0],s[1])<70)W.nuniGo(s[0]+1.8,s[1]+1.4);
  const nav=(d,n)=>L.length>1&&h('button',{ariaLabel:d>0?'→':'←',on:{click:()=>showMem(L[(i+d+L.length)%L.length].id)}},ic(n));
  sheet([h('div',{className:'h'},h('div',{className:'who'},h('img',{src:face(m.mood),alt:t('moods')[m.mood]||''}),h('div',{},h('b',{textContent:m.when||t('undated')}),h('span',{textContent:`${t('biomes')[m.env.biome]}, ${t('times')[m.env.time].toLowerCase()}, ${t('weathers')[m.env.weather].toLowerCase()}`}))),h('button',{ariaLabel:t('close'),on:{click:home}},ic('x'))),
    m.q&&h('p',{className:'q',textContent:m.q}),h('p',{className:'mem',textContent:m.text}),...(m.kin||[]).map(kinCard),!sure&&h('button',{className:'text',textContent:t('kinAdd'),on:{click:()=>kinForm(m)}}),
    sure?h('div',{className:'acts'},h('b',{textContent:t('delSure'),style:'width:100%'}),h('button',{className:'bad',textContent:t('yes'),on:{click:async()=>{if(demo)demo=demo.filter(x=>x.id!==id);else await S.remove(id);lastMem=null;home()}}}),h('button',{textContent:t('no'),on:{click:()=>showMem(id)}}))
    :h('div',{className:'acts'},nav(-1,'l'),h('button',{on:{click:()=>{look=true;cam.y0=cam.yaw;hideSheet();B.classList.add('busy','look');$('back').hidden=false;$('back').textContent=t('viewHint')}}},ic('eye'),t('view')),h('button',{textContent:t('edit'),on:{click:()=>write(m)}}),h('button',{className:'bad',textContent:t('del'),on:{click:()=>showMem(id,true)}}),nav(1,'r'))],true);
  look=false;B.classList.remove('look');$('back').hidden=true;cam.mode='scene';applyEnv(m.env,true)}

function book(){view='book';const list=h('div',{}),q=h('input',{id:'find',type:'search',placeholder:t('search'),ariaLabel:t('search')});
  const draw=()=>{const s=q.value.trim().toLowerCase(),L=[...mems()].sort((a,b)=>b.at-a.at).filter(m=>!s||[m.text,m.when,t('biomes')[m.env.biome],t('tags')[m.tag]].join(' ').toLowerCase().includes(s));
    list.replaceChildren(...(L.length?L.map(m=>h('button',{className:'row',on:{click:()=>showMem(m.id)}},h('img',{src:face(m.mood),alt:'',loading:'lazy'}),h('div',{},h('b',{textContent:`${m.when||t('undated')} · ${t('biomes')[m.env.biome]}`}),h('span',{textContent:m.text})))):[h('div',{className:'emp'},h('img',{src:'nuni/map.webp',alt:''}),mems().length?t('nothing'):t('empty'))]))};
  q.oninput=draw;draw();sheet([head(t('book')),mems().length>3&&q,list])}

// ---------- Созвездия ----------
function starsView(){view='sky';hideSheet();hush();B.classList.add('busy');$('back').hidden=false;$('back').textContent=t('back');cam.mode='sky';W.dim=true;W.clear=true;W.setEnv({biome:ambient().biome,time:'night',weather:'clear'});
  const box=$('stars'),w=innerWidth,H=innerHeight,by={};for(const m of[...mems()].sort((a,b)=>a.at-b.at))(by[m.tag]||=[]).push(m);const G=Object.entries(by),n=G.length;box.hidden=false;box.replaceChildren();
  if(!n){box.append(h('p',{textContent:t('skyEmpty'),style:'bottom:45%;font-size:21px'}));return}
  const cols=w>820?Math.min(4,n):Math.min(2,n),rows=Math.ceil(n/cols),top=w<=560?185:135,ch=(H-top-75)/rows,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');box.append(svg);
  G.forEach(([tag,L],g)=>{const r=Math.floor(g/cols),inRow=r===rows-1?n-r*cols:cols,cw=w/inRow,cx=(g%cols+.5)*cw,cy=top+(r+.5)*ch-6,rx=Math.min(cw/2-34,190),ry=Math.min(ch/2-34,120);let s=7+g*13;const rn=()=>(s=s*16807%2147483647)/2147483647;rn();rn();
    const pts=L.map((m,i)=>L.length===1?[cx,cy]:[cx+rx*(-.85+1.7*i/(L.length-1)),cy+ry*((i%2?.62:-.5)*(.5+rn()*.6))+ry*.1]);
    if(pts.length>1){const p=document.createElementNS(svg.namespaceURI,'polyline');p.setAttribute('points',pts.map(q=>q.join()).join(' '));svg.append(p)}
    L.forEach((m,i)=>{const b=h('button',{title:m.text.slice(0,90),ariaLabel:`${m.when||''} ${m.text.slice(0,90)}`,on:{click:()=>showMem(m.id)}},h('i'));b.style.cssText=`left:${pts[i][0]}px;top:${pts[i][1]}px;--s:${8+Math.min(8,m.text.length/40)}px`;box.append(b)});
    const l=h('b',{textContent:t('tags')[tag]});l.style.cssText=`left:${cx}px;top:${Math.max(...pts.map(q=>q[1]))+24}px`;box.append(l)});
  box.append(h('p',{textContent:t('skyHint')}))}

// ---------- Настройки ----------
function settings(){view='settings';const sw=(label,key,note,on,dis,f)=>h('div',{},h('button',{className:'sw',role:'switch',ariaChecked:on,disabled:!!dis,on:{click:()=>{S.set(key,!on);f&&f(!on);settings()}}},label,h('i')),note&&h('p',{className:'note',textContent:note}));
  const exp=h('button',{textContent:t('export'),on:{click:async()=>{const blob=new Blob([JSON.stringify(S.list.map(({u,...m})=>m),null,2)],{type:'application/json'});try{if(P.downloads){await P.downloads.save({filename:'pharos.json',data:blob})}else{const a=h('a',{href:URL.createObjectURL(blob),download:'pharos.json'});a.click()}exp.textContent=t('exported')}catch(e){exp.textContent=t('exportFail')}}}});
  sheet([head(t('settings')),h('div',{},h('label',{textContent:t('language')}),h('div',{className:'seg'},[['ru','Русский'],['en','English']].map(([k,v])=>h('button',{textContent:v,ariaPressed:P.lang===k,on:{click:()=>{setLang(k);settings()}}})))),
    sw(t('sound'),'sound','',!!S.settings.sound,false,v=>sound.set(v)),sw(t('smart'),'smart',P.smart?t('smartNote'):t('smartOff'),!!(S.settings.smart&&P.smart),!P.smart),sw(t('quality'),'hq','',S.settings.hq!==false,false,quality),
    h('div',{},h('p',{className:'note',textContent:t(S.cloud?'savedCloud':'savedLocal')}),S.list.length>0&&h('div',{className:'acts',style:'margin-top:8px'},exp)),h('p',{className:'note',textContent:t('controls')}),h('claude-share')],true)}
const quality=v=>{W.mirrorOn=v;W.pr=v?Math.min(devicePixelRatio||1,1.75):1;resize()};
function setLang(l){P.lang=l;S.set('lang',l);if(demo)demo=P.demo().concat(demo.filter(m=>!m.id.startsWith('demo')));texts()}
function texts(){document.documentElement.lang=P.lang;$('bLang').textContent=P.lang==='ru'?'EN':'RU';$('bLang').ariaLabel=P.lang==='ru'?'Switch to English':'Переключить на русский';$('bSet').replaceChildren(ic('gear'));$('bQuest').replaceChildren(ic('star'));$('bQuest').ariaLabel=t('quests');$('bSet').ariaLabel=t('settings');
  for(const[b,i,k]of[['bBook','book','book'],['bWrite','pen','write'],['bSky','sky','sky']]){$(b).replaceChildren(ic(i),h('span',{textContent:t(k)}));$(b).ariaLabel=t(k)}
  $('tag').textContent=t('tagline');$('loadT').textContent=t('loading');$('goB').textContent=t('start');$('goD').textContent=t('demo');$('goL').textContent=P.lang==='ru'?'English':'Русский';$('demoBar').children[0].textContent=t('demoOn');$('demoBar').children[1].textContent=t('demoOff');if(W)status()}

// ---------- Звук: шум моря, ветра и дождя синтезируется в браузере ----------
const sound={ctx:null,set(v){if(v&&!this.ctx)try{const c=this.ctx=new(window.AudioContext||webkitAudioContext),b=c.createBuffer(1,c.sampleRate*4,c.sampleRate),d=b.getChannelData(0);let p=0;for(let i=0;i<d.length;i++){p=p*.97+(Math.random()*2-1)*.03;d[i]=p*9*Math.min(1,i/4000,(d.length-i)/4000)}
   this.master=c.createGain();this.master.gain.value=0;this.master.connect(c.destination);const ch=(type,f,g,lf,ld)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;const q=c.createBiquadFilter();q.type=type;q.frequency.value=f;const G=c.createGain();G.gain.value=g;s.connect(q).connect(G).connect(this.master);if(lf){const o=c.createOscillator(),og=c.createGain();o.frequency.value=lf;og.gain.value=ld;o.connect(og).connect(G.gain);o.start()}s.start(0,Math.random()*3);return G};ch('lowpass',520,.3,.11,.17);ch('lowpass',900,.12,.073,.09);this.rain=ch('highpass',1400,0)}catch(e){return}
   if(this.ctx){this.ctx.resume();this.master.gain.linearRampToValueAtTime(v?.5:0,this.ctx.currentTime+1.2);W&&this.mix(W.env)}},mix(e){if(this.rain)this.rain.gain.setTargetAtTime(e.weather==='rain'?1.6:0,this.ctx.currentTime,.8)}};

// ---------- Мини-игры ----------
let gameStop=null,alive=false;
const stopGame=()=>{if(gameStop){const f=gameStop;gameStop=null;f()}};
const wait=ms=>new Promise(r=>setTimeout(()=>alive&&r(),ms));
const bests=()=>S.settings.best||{};
const finish=(k,val,better)=>{const b=bests(),old=b[k],nb=old==null||better(val,old);if(nb){b[k]=val;S.set('best',b)}S.set('played',(S.settings.played||0)+1);const got=checkAch();if(got.length)setTimeout(()=>{if(view==='game'||view==='games')say(t('gotNew')(t('ach')[got[0].id][0]),[],'laugh',7000)},600);return nb};
function over(k,val,better,again){const nb=finish(k,val,better),b=bests()[k];
  sheet([head(t('games'),games),h('b',{textContent:nb?t('newBest'):t('result')}),h('p',{className:'q',textContent:`${t('result')}: ${val} · ${t('best')}: ${b}`}),h('button',{className:'main',textContent:t('playAgain'),on:{click:again}}),h('button',{className:'text',textContent:t('games'),on:{click:games}})])}
function fireGame(){view='game';alive=true;let sc=0,left=30;const f=h('div',{className:'field'}),info=h('b',{textContent:''}),upd=()=>{info.textContent=`${t('score')}: ${sc} · ${t('time')}: ${left}`};
  const spawn=()=>{const b=h('button',{className:'spot',on:{click:()=>{if(!alive)return;sc++;b.remove();upd()}}});b.style.left=(6+Math.random()*80)+'%';b.style.top=(6+Math.random()*78)+'%';f.append(b);setTimeout(()=>b.remove(),1100)};
  const iv=setInterval(spawn,520),cd=setInterval(()=>{left--;upd();if(left<=0){stop();over('fire',sc,(a,b)=>a>b,fireGame)}},1000);
  const stop=()=>{alive=false;clearInterval(iv);clearInterval(cd);gameStop=null};
  upd();sheet([head(t('games'),games),info,f]);gameStop=stop}
function pairsGame(){view='game';alive=true;const SY=['★','◆','●','▲','■','✦'],deck=[...SY,...SY].sort(()=>Math.random()-.5);let open=[],found=0,moves=0,lock=false;
  const cards=deck.map((_,i)=>h('button',{className:'card',on:{click:()=>flip(i)}}));
  const info=h('b',{textContent:`${t('moves')}: 0`});
  const flip=i=>{const c=cards[i];if(lock||!alive||open.includes(i)||c.classList.contains('ok'))return;c.classList.add('up');c.textContent=deck[i];open.push(i);if(open.length<2)return;moves++;info.textContent=`${t('moves')}: ${moves}`;const[a,b]=open;open=[];
    if(deck[a]===deck[b]){cards[a].classList.add('ok');cards[b].classList.add('ok');found++;if(found===SY.length){alive=false;over('pairs',moves,(x,y)=>x<y,pairsGame)}}
    else{lock=true;setTimeout(()=>{if(alive)[a,b].forEach(k=>{cards[k].classList.remove('up');cards[k].textContent=''});lock=false},800)}};
  sheet([head(t('games'),games),info,h('div',{className:'grid'},cards)]);gameStop=()=>{alive=false}}
function simonGame(){view='game';alive=true;const CL=['#e8506a','#f6c445','#3fb8a6','#5b8def'];let seq=[],inp=[],busy=true;
  const info=h('b',{textContent:''});
  const light=async i=>{pads[i].classList.add('on');await wait(360);pads[i].classList.remove('on')};
  const round=async()=>{busy=true;info.textContent=t('watch');await wait(600);for(const i of seq){light(i);await wait(560)}if(!alive)return;busy=false;inp=[];info.textContent=`${t('yourTurn')}: ${seq.length}`};
  const press=i=>{if(busy||!alive)return;light(i);inp.push(i);const k=inp.length-1;if(inp[k]!==seq[k]){alive=false;over('simon',seq.length-1,(a,b)=>a>b,simonGame);return}
    if(inp.length===seq.length){busy=true;seq.push(Math.floor(Math.random()*4));setTimeout(()=>alive&&round(),700)}};
  const pads=CL.map((c,i)=>h('button',{className:'pad',style:'background:'+c,on:{click:()=>press(i)}}));
  sheet([head(t('games'),games),info,h('div',{className:'grid2'},pads)]);gameStop=()=>{alive=false};
  seq.push(Math.floor(Math.random()*4));round()}
function games(){view='games';stopGame();const b=bests();
  const card=(k,title,desc,go)=>h('button',{className:'row',style:'grid-template-columns:1fr;cursor:pointer',on:{click:go}},h('b',{textContent:title}),h('span',{textContent:desc+(b[k]!=null?' · '+t('best')+': '+b[k]:'')}));
  sheet([head(t('games'),quests),h('p',{className:'note',textContent:t('gamesHint')}),card('fire',t('gFire'),t('gFireD'),fireGame),card('pairs',t('gPairs'),t('gPairsD'),pairsGame),card('simon',t('gSimon'),t('gSimonD'),simonGame),card('puz',t('gPuz'),t('gPuzD'),puzzles)])}

// ---------- Путешествие в прошлое, письма и подсказки ----------
const RECALL={yes:'jYesR',part:'jPartR',unsure:'jUnsureR',no:'jNoR'};
function journey(){view='journey';const L=mems(),old=L.filter(m=>Date.now()-m.at>7*864e5),pool=old.length?old:L;
  if(!pool.length){home();say(t('jEmpty'),[[t('write'),()=>write()]],'think',0);return}
  const m=[...pool].sort((a,b)=>(a.recall?a.recall.at:0)-(b.recall?b.recall.at:0))[0];
  const answer=async v=>{const rr={...m,recall:{v,at:Date.now()}};if(demo){const i=demo.findIndex(x=>x.id===m.id);if(i>=0)demo[i]=rr}else await S.save(rr);home();say(t(RECALL[v]),[],'happy',9000)};
  sheet([head(t('journeyBtn'),quests),h('b',{textContent:m.when||t('undated')}),h('p',{className:'q',textContent:t('journeyAsk')}),h('p',{className:'mem',textContent:m.text}),
    h('div',{className:'acts'},[['yes','jYes'],['part','jPart'],['unsure','jUnsure'],['no','jNo']].map(([v,k])=>h('button',{textContent:t(k),on:{click:()=>answer(v)}}))),
    h('div',{className:'acts'},h('button',{textContent:t('jEdit'),on:{click:()=>write(m)}}),h('button',{textContent:t('jOpen'),on:{click:()=>showMem(m.id)}}),h('button',{textContent:t('jSkip'),on:{click:journey}})),
    h('p',{className:'note',textContent:t('jNote')})])}
function letters(){view='letters';const n=mems().length;
  sheet([head(t('lettersTitle'),quests),h('p',{className:'note',textContent:t('fiction')}),...t('letters').map(x=>n>=x.need?h('div',{},h('b',{textContent:`${x.from}: ${x.title}`}),h('p',{className:'mem',style:'font-size:18px',textContent:x.text})):h('div',{},h('b',{textContent:'???'}),h('p',{className:'note',textContent:t('lockedN')(x.need)})))])}
function newLetters(){if(demo)return[];const n=mems().length,done=S.settings.notified||[],fresh=[];t('letters').forEach((x,i)=>{if(n>=x.need&&!done.includes(i))fresh.push(i)});if(fresh.length)S.set('notified',[...done,...fresh]);return fresh}

// ---------- Остров, головоломки и семейный архив ----------
const ZK=['lighthouse','harbor','garden','forest','library'];
const zonesOf=L=>{const now=Date.now(),c=k=>L.filter(m=>m.tag===k).length,kin=L.some(m=>m.kin&&m.kin.length),ret=L.filter(m=>m.recall).length;
  return{lighthouse:L.length>=5,harbor:c('friends')>=2,garden:c('family')>=2,forest:L.filter(m=>now-m.at>30*864e5&&!m.recall).length>=2,library:kin||ret>=3}};
function island(){view='island';const z=zonesOf(mems());
  sheet([head(t('islandBtn'),quests),h('p',{className:'note',textContent:t('islandNote')}),...ZK.map(k=>{const[a,b,c]=t('zones')[k];return h('div',{className:'row',style:'grid-template-columns:30px 1fr;cursor:default'},h('b',{textContent:z[k]?'✓':'○',style:'font-size:20px;text-align:center;color:'+(z[k]?'#2e7d4f':'#8a7f6c')}),h('div',{},h('b',{textContent:a}),h('span',{textContent:z[k]?b:c})))})])}
function puzzles(){view='puzzles';if(mems().length<3){sheet([head(t('puzTitle'),games),h('p',{className:'q',textContent:t('puzNeed')})]);return}
  sheet([head(t('puzTitle'),games),h('p',{className:'note',textContent:t('puzHint')}),h('div',{className:'acts'},h('button',{textContent:t('puzOrd'),on:{click:puzOrder}}),h('button',{textContent:t('puzPlace'),on:{click:puzPlace}}))])}
function puzOrder(){view='puzzles';const pick=[...mems()].sort(()=>Math.random()-.5).slice(0,3),seq=[],show=h('div',{className:'acts'}),list=h('div',{});
  const end=()=>{show.replaceChildren();list.replaceChildren(h('b',{textContent:t('puzOrdShow')}),...[...pick].sort((a,b)=>a.at-b.at).map(m=>h('p',{className:'mem',style:'font-size:18px',textContent:`${m.when||t('puzUndated')}: ${m.text.slice(0,80)}`})),h('button',{className:'main',textContent:t('puzNext'),on:{click:puzOrder}}))};
  const draw=()=>show.replaceChildren(...pick.filter(m=>!seq.includes(m)).map(m=>h('button',{textContent:m.text.length>70?m.text.slice(0,68)+'…':m.text,on:{click:()=>{seq.push(m);seq.length<3?draw():end()}}})));
  sheet([head(t('puzOrd'),puzzles),h('p',{className:'q',textContent:t('puzOrdD')}),show,list]);draw()}
function puzPlace(){view='puzzles';const L=mems(),m=L[Math.floor(Math.random()*L.length)],opts=[...new Set([m.env.biome,...BIOMES.filter(b=>b!==m.env.biome).sort(()=>Math.random()-.5).slice(0,3)])].sort(()=>Math.random()-.5),res=h('p',{className:'q'});
  sheet([head(t('puzPlace'),puzzles),h('p',{className:'note',textContent:t('puzPlaceD')}),h('p',{className:'mem',textContent:m.text}),h('div',{className:'acts'},opts.map(b=>h('button',{textContent:t('biomes')[b],on:{click:()=>res.textContent=t('puzPlaceShow')(t('biomes')[m.env.biome])}}))),res,h('button',{className:'text',textContent:t('puzNext'),on:{click:puzPlace}})])}
const kinCard=k=>h('div',{className:'kin'},h('small',{textContent:t('kinBy')(k.name,k.rel)}),k.photo&&h('img',{src:k.photo,alt:''}),k.text&&h('p',{textContent:k.text}));
function kinForm(m){view='kin';const name=h('input',{placeholder:t('kinName'),maxLength:40,ariaLabel:t('kinName')}),rel=h('input',{placeholder:t('kinRel'),maxLength:40,ariaLabel:t('kinRel')}),txt=h('textarea',{placeholder:t('kinText'),maxLength:600,ariaLabel:t('kinText')}),prev=h('img',{alt:'',hidden:true,className:'kinPrev'});
  let photo=null;const file=h('input',{type:'file',accept:'image/*',ariaLabel:t('kinPhoto'),on:{change:()=>{const f=file.files[0];if(!f)return;const u=URL.createObjectURL(f),img=new Image;img.onload=()=>{const k=Math.min(1,640/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.8);URL.revokeObjectURL(u);prev.src=photo;prev.hidden=false};img.src=u}}});
  const save=async()=>{const n=name.value.trim(),tx=txt.value.trim();if(!n||(!tx&&!photo))return;const r={...m,kin:[...(m.kin||[]),{id:'k'+Date.now().toString(36),name:n,rel:rel.value.trim(),text:tx,photo,at:Date.now()}]};if(demo){const i=demo.findIndex(x=>x.id===m.id);if(i>=0)demo[i]=r}else await S.save(r);showMem(m.id)};
  sheet([head(t('kinTitle'),()=>showMem(m.id)),h('p',{className:'note',textContent:t('kinNote')}),name,rel,txt,h('label',{textContent:t('kinPhoto')}),file,prev,h('button',{className:'main',textContent:t('kinSave'),on:{click:save}})])}

// ---------- Камера и касания ----------
const cam={mode:'intro',yaw:-.1,pitch:.1,dist:36,drag:0,y0:0};const cv=$('c'),ptr=new Map;let moved=0,pinch=0;
// ракурсы сцен: точка взгляда x, y, z, поворот, наклон, расстояние
const VIEW={intro:[7,13,-6,-.05,.1,58],all:[0,12,3,-.4,.05,42],beach:[5,8.5,38,-.72,.0,47],sail:[12,11,32,-.36,.04,62],mountain:[2,16,0,-.2,.02,48],city:[0,14,2,.12,.05,44],road:[0,16,4,-.2,.02,44],party:[0,13,5,-.35,.04,42],home:[-2,11,5,-.2,.06,38]};
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);let tgt,pos,ray;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);moved=0;pinch=0});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;moved=99;return}moved+=Math.abs(dx)+Math.abs(dy);if(moved>7){cam.yaw-=dx*.0052;cam.pitch=Math.min(1.25,Math.max(-.06,cam.pitch+dy*.0038));if(!(cam.drag&&W.time-cam.drag<6)&&cam.mode==='scene'&&!look)cam.y0=cam.yaw;cam.drag=W.time}});
const up=e=>{if(!ptr.delete(e.pointerId))return;if(e.type==='pointerup'&&moved<=7)tap(e.clientX,e.clientY)};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
const zoom=k=>cam.dist=Math.min(95,Math.max(9,cam.dist*k));cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0011))},{passive:false});
function askBottle(){const p=W.bottle.position;W.nuniGo(p.x*.965,p.z*.965,()=>{if(view!=='world')return;const L=t('questions'),q=L[(S.settings.bottle||0)%L.length];say(q,[[t('answer'),()=>write(null,q)],[t('later')]],'think',0)})}
function tap(x,y){if(look){showMem(open);return}if(view==='card'){home();return}if(view!=='world')return;
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},W.camera);
  // предметы проверяем по расстоянию от луча: так по ним легко попасть пальцем
  let best=null,bd=1;const test=(o,up,r,f)=>{const c=v3(o.position.x,o.position.y+up,o.position.z),d=ray.ray.distanceToPoint(c),D=c.distanceTo(W.camera.position),R=Math.max(r,D*.028);if(d/R<bd){bd=d/R;best=f}};
  for(const[id,g]of W.items)test(g,1.1,1.5,()=>W.nuniGo(g.position.x+1.8,g.position.z+1.4,()=>view==='world'&&showMem(id)));
  for(const[id,s]of W.ships)test(s.g,.8,2.4,()=>showMem(id));test(W.bottle,0,1.6,askBottle);test(W.nuni,1.2,1.5,tip);
  if(best)return best();
  const hit=ray.intersectObjects([...W.terr,W.water])[0];if(!hit)return;const{x:X,z:Z}=hit.point,far=Math.hypot(X,Z),shut=W.isl.some((I,i)=>!W.islOn[i]&&Math.hypot(X-I[0],Z-I[1])<I[2]*1.3);if(shut||far>Math.max(100,W.reach())){say(t('foggy'),[],'think',6000);return}W.nuniGo(X,Z);hush()}
const keys=new Set;addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName)){return}if(e.key==='Escape'&&view!=='splash')home();keys.add(e.code)});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function moveCam(dt){const N=W.nuni.position,T=v3(),C=v3();
  if(view==='world'&&keys.size){const k=(a,b)=>keys.has(a)||keys.has(b)?1:0,f=k('KeyW','ArrowUp')-k('KeyS','ArrowDown'),s=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft');if(f||s){const a=cam.yaw,X=N.x+(-Math.sin(a)*f+Math.cos(a)*s)*5,Z=N.z+(-Math.cos(a)*f-Math.sin(a)*s)*5;if(Math.hypot(X,Z)<Math.max(100,W.reach()))W.nuniGo(X,Z)}}
  if(cam.mode==='follow'){const near=1-Math.min(1,Math.max(0,(Math.hypot(N.x,N.z)-45)/60)),k=(innerWidth<innerHeight?.13:.3)*near*Math.min(1,cam.dist/34);T.set(N.x+(W.lh.x-N.x)*k,N.y+1.6+cam.dist*.135,N.z+(W.lh.z-N.z)*k);const d=cam.dist,p=cam.pitch,y=cam.yaw;C.set(T.x+Math.sin(y)*Math.cos(p)*d,T.y+Math.sin(p)*d,T.z+Math.cos(y)*Math.cos(p)*d)}
  else if(cam.mode==='sky'){C.set(N.x,N.y+5,N.z+12);T.set(N.x-3,N.y+26,N.z-14)}
  else{const intro=cam.mode==='intro',V=VIEW[intro?'intro':W.env.biome]||VIEW.all,tall=innerWidth<innerHeight?1.18:1,still=matchMedia('(prefers-reduced-motion:reduce)').matches,free=look||(cam.drag&&W.time-cam.drag<6);
    const y=V[3]+(free?cam.yaw-cam.y0:0)+(still?0:Math.sin(W.time*.07)*.16),p=free?Math.max(.03,cam.pitch):V[4],d=V[5]*tall;T.set(V[0],V[1],V[2]);C.set(T.x+Math.sin(y)*Math.cos(p)*d,T.y+Math.sin(p)*d,T.z+Math.cos(y)*Math.cos(p)*d)}
  const g=Math.max(0,W.height(C.x,C.z));C.y=Math.max(C.y,g+1.7);const k=cam.snap?1:1-Math.exp(-dt*(W.time-cam.drag<.4?14:2.6));cam.snap=0;pos.lerp(C,k);tgt.lerp(T,k);pos.y=Math.max(pos.y,Math.max(0,W.height(pos.x,pos.z))+1.2);W.camera.position.copy(pos);W.camera.lookAt(tgt);
  W.shiftX=(W.shiftX||0)+((W.shiftXT||0)-(W.shiftX||0))*Math.min(1,dt*6);W.nu.face=Math.atan2(pos.x-N.x,pos.z-N.z)-.35}
const resize=()=>{W.camera.fov=innerWidth<innerHeight?58:46;W.resize(innerWidth,innerHeight);frameView();if(view==='sky')starsView()};

// ---------- Запуск ----------
async function start(){texts();$('goL').onclick=()=>setLang(P.lang==='ru'?'en':'ru');const bar=$('load').firstElementChild,next=()=>new Promise(r=>setTimeout(r,30));
  if(!window.THREE){$('loadT').textContent=t('nogl');return}
  try{bar.style.width='30%';await next();W=P.buildWorld(cv);bar.style.width='65%';await next();P.buildProps(W);P.buildShips(W);bar.style.width='88%';await next()}catch(e){console.error(e);$('loadT').textContent=t('nogl');$('load').hidden=true;return}
  tgt=v3(7,13,-6);pos=v3(0,14,50);ray=new THREE.Raycaster;cam.snap=1;W.placeBottle(S.settings.bottle||0);quality(S.settings.hq!==false);addEventListener('resize',resize);
  const first=ambient();W.setEnv(first,true);W.setBiome(first.biome);W.level=8;W.clear=W.showAll=true;W.refresh();W.syncItems(mems());
  let last=performance.now(),slow=0,frames=0;const loop=now=>{const dt=Math.min(.05,(now-last)/1000),raw=now-last;last=now;if(!P.paused&&!document.hidden){moveCam(dt);W.step(dt);W.render();
    // если кадры идут медленно, снижаем чёткость, затем отключаем отражения
    if(++frames>40&&raw<500){slow=slow*.96+raw*.04;if(slow>34&&frames%70===0){if(W.pr>1){W.pr=Math.max(1,W.pr*.8);W.resize(innerWidth,innerHeight)}else if(W.mirrorOn)W.mirrorOn=false;slow=20}}}requestAnimationFrame(loop)};
  moveCam(.016);W.step(.016);W.render();requestAnimationFrame(loop);bar.style.width='100%';$('splash').classList.add('ready');$('load').hidden=$('loadT').hidden=true;$('go').hidden=false;
  const enter=()=>{W.showAll=false;markDay();$('splash').classList.add('gone');setTimeout(()=>$('splash').hidden=true,700);$('nuni').hidden=$('dock').hidden=false;if(S.settings.sound)sound.set(true);home();setTimeout(()=>{if(view==='world')mems().length?say(t('again')(mems().length),[],'happy'):say(t('hello'),[[t('write'),()=>write()]],'happy',0)},900)};
  $('goB').onclick=enter;$('goD').onclick=()=>{demo=P.demo();lastMem=demo[0].id;enter()};$('demoBar').children[1].onclick=()=>{demo=null;lastMem=null;home();say(S.list.length?t('again')(S.list.length):t('hello'),[],'happy')};
  $('bWrite').onclick=()=>write();$('bBook').onclick=book;$('bSky').onclick=starsView;$('bQuest').onclick=quests;$('bSet').onclick=settings;$('bLang').onclick=()=>{setLang(P.lang==='ru'?'en':'ru');hush();if(view==='sky')starsView();else if(view==='card')showMem(open);else if(view==='book')book();else if(view==='settings')settings();else if(view==='quests')quests();else if(view==='letters')letters();else if(view==='island')island();else if(view==='journey')journey();else if(view==='write')write()};$('nuniB').onclick=tip;$('back').onclick=()=>look?showMem(open):home();
  S.onchange=()=>{if(demo)return;status();if(view==='splash'||view==='world'){applyEnv(ambient(),view==='splash');}else if(view==='book')book();else if(view==='settings')settings()};P.connect();P.tick=d=>{moveCam(d);W.step(d)};P.app={home,write,showMem,starsView,book,settings,cam,W}}
start();
})();
