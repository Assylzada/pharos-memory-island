// Pharos: хранение дневника. Сначала браузер (быстро, без сети), затем личный раздел
// базы данных аккаунта, если страница открыта в Claude. Записи с меткой u ждут отправки.
window.P = window.P || {};
(()=>{
const KEY='pharos.memories.v1',SET='pharos.settings.v1',GONE='pharos.deleted.v1';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
let col=null;
const S=P.store={cloud:false,list:get(KEY,[]),settings:get(SET,{}),onchange(){},
  set(k,v){S.settings[k]=v;put(SET,S.settings)},
  async save(m){
    const i=S.list.findIndex(x=>x.id===m.id),r={...m,u:1};i<0?S.list.push(r):S.list[i]=r;
    const local=put(KEY,S.list);
    return await push(r)||local;
  },
  async remove(id){S.list=S.list.filter(x=>x.id!==id);put(KEY,S.list);const g=get(GONE,[]);g.push(id);put(GONE,g);await sweep()},
};
async function push(r){if(!col)return false;try{const{u,...d}=r;await col.doc(r.id).set(d);delete r.u;put(KEY,S.list);return true}catch(e){return false}}
async function sweep(){if(!col)return;const left=[];for(const id of get(GONE,[])){try{await col.doc(id).delete()}catch(e){left.push(id)}}put(GONE,left)}
P.connect=async()=>{
  if(!window.claude||!claude.use)return;
  claude.use('sample').then(s=>{P.smart=s;S.onchange()}).catch(()=>{});
  claude.use('downloads').then(d=>{P.downloads=d}).catch(()=>{});
  try{
    const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
    const id=await user.id();if(!id)return;
    col=db.collection('data/users/'+id);
    await sweep();
    const snap=await col.get();
    const gone=new Set(get(GONE,[])),by=new Map(snap.docs.map(d=>[d.id,{...d.data(),id:d.id}]));
    const cached=snap.metadata&&snap.metadata.fromCache;
    for(const m of S.list)if(m.u||cached)by.set(m.id,m);
    S.list=[...by.values()].filter(m=>!gone.has(m.id)&&typeof m.text==='string'&&m.env).sort((a,b)=>a.at-b.at);
    put(KEY,S.list);S.cloud=true;S.onchange();
    for(const m of S.list)if(m.u)await push(m);
  }catch(e){col=null}
};
})();
