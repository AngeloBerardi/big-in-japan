'use strict';
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* con la rete lenta può capitare questo file nuovo con la pagina vecchia, che TEMA non ce l'ha: si resta sul chiaro */
const TEMA=window.TEMA||{app:false,mq:{},scelto:()=>'chiaro',buio:()=>false,applica:()=>false};
const COL=['#e2412b','#2c3e8f','#b07800','#7b45c4','#13808a','#c03a6e','#4f6375','#2b7a3e'];
const TIPI={visita:'Visita',attivita:'Da fare',pasto:'Cibo',evento:'Evento',trasferimento:'Spostamento',treno:'Treno',bus:'Bus',volo:'Volo',hotel:'Alloggio',nota:'Nota'};
const FONTI={piano:'Dal taccuino',mappa:'Dalla mappa condivisa',proposta:'Suggerimento',prenotato:'Prenotato',gruppo:'Aggiunta dal gruppo'};
const FASCE=[['mattina','Mattina','10:00'],['pomeriggio','Pomeriggio','15:00'],['sera','Sera','20:00']];
const PERSONE=['Angelo','Luigi','Valerio','Daniele','Luca','Dario'];
const PCOL={Angelo:'#e2412b',Luigi:'#2c3e8f',Valerio:'#13808a',Daniele:'#7b45c4',Luca:'#b07800',Dario:'#c03a6e'};
const KEY='CT1Zd9gxQiGd1Zmn4GohBkh1';
const APK='https://github.com/AngeloBerardi/big-in-japan/releases/download/android/big-in-japan.apk';
const INAPP=/[?&]app=android/.test(location.search)||(()=>{try{return localStorage.getItem('bij:app')==='1'}catch(e){return false}})();
if(/[?&]app=android/.test(location.search))try{localStorage.setItem('bij:app','1')}catch(e){}
const apkBox=()=>INAPP?'':`<div class="apk"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M12 7v7m-3-3 3 3 3-3M10 18h4"/></svg><div><b>App per Android</b><small>A tutto schermo, con avvisi e biglietti anche senza rete. Si installa una volta, poi si aggiorna da sola.</small></div><a class="btn pri" href="${APK}">Scarica l'APK</a></div>`;
const FBV='12.11.0',FCFG={apiKey:'AIzaSyBhLn7ArFoHOtumCZpMb0LlRb23mOblLGM',authDomain:'la-taverna-dei-giochi.firebaseapp.com',projectId:'la-taverna-dei-giochi',appId:'1:879748781861:web:d67778b6e973f1fc19eccc',databaseURL:'https://la-taverna-dei-giochi-default-rtdb.europe-west1.firebasedatabase.app'};
let IDEE=[],IDX={},RZ={},CM={},CMID=null;
let V,ST,map,ME=null,filter=null,selId=null,IO=null,FB=null,PROP={},propStato='spento',propErr='',watchId=null;
const col=i=>COL[i%COL.length];
const D=iso=>new Date(iso+'T12:00:00');
const fmt=(iso,o)=>D(iso).toLocaleDateString('it-IT',o);
const lungo=iso=>fmt(iso,{weekday:'long',day:'numeric',month:'long'});
const corto=iso=>fmt(iso,{day:'numeric',month:'short'});
const diff=(a,b)=>Math.round((D(b)-D(a))/864e5);
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const soldi=(n,c='JPY')=>new Intl.NumberFormat('it-IT',{style:'currency',currency:c,maximumFractionDigits:0}).format(n);
IO=store.get('bij:nome',null);if(!PERSONE.includes(IO))IO=null;
function adesso(tz){const fz=location.hostname==='localhost'&&localStorage.getItem('bij:ora');if(fz){const[d,o]=fz.split(' ');return{data:d,ora:o}}try{const p=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const g=t=>p.find(x=>x.type===t).value;return{data:`${g('year')}-${g('month')}-${g('day')}`,ora:`${g('hour')}:${g('minute')}`}}catch(e){const d=new Date();return{data:d.toISOString().slice(0,10),ora:d.toTimeString().slice(0,5)}}}
const fusoOra=()=>{const r=adesso('Europe/Rome'),i=V.viaggio.inizio;return r.data<i||(r.data===i&&r.ora<'16:00')?'Europe/Rome':V.viaggio.fuso};
function stato(){const n=adesso(fusoOra()),v=V.viaggio,a=diff(n.data,v.inizio),b=diff(v.fine,n.data);
 if(a>0)return{fase:'prima',txt:a===1?'Si parte domani':`Mancano ${a} giorni`};if(b>0)return{fase:'dopo',txt:'Viaggio concluso'};
 const i=V.giorni.findIndex(g=>g.data===n.data);return{fase:'durante',i,txt:`Oggi è il giorno ${i+1}`}}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>el.classList.remove('on'),2400)}
const avatar=(n,s=26)=>`<span class="av" style="--p:${PCOL[n]||'#666'};width:${s}px;height:${s}px;font-size:${Math.round(s*.45)}px" title="${esc(n)}">${esc((n||'?')[0])}</span>`;
const fasciaDi=o=>!o?'':o<'12:00'?'mattina':o<'18:00'?'pomeriggio':'sera';

/* ---------- foto (Wikipedia) ---------- */
const WK={};
/* la foto deve essere davvero del posto: il titolo della pagina deve contenere una parola distintiva del nome; se no, foto di un luogo noto vicino; se no, riquadro del tipo */
const PGEN=new Set('discoteca disco club locale bar ristorante ristorantino tokyo kyoto osaka nara japan giappone the and del della di da per con sera cena pranzo tour visita tempio santuario shrine temple museo museum parco park market mercato street shop store cafe caffe ramen sushi'.split(' '));
const paroleNome=q=>(q||'').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').split(/[^a-z0-9]+/).filter(w=>w.length>=4&&!PGEN.has(w));
const cercaFoto=(q,stretto)=>{const W=paroleNome(q);if(stretto&&!W.length)return Promise.resolve(null);
 return fetch('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=5&prop=pageimages|info&inprop=url&piprop=thumbnail&pithumbsize=640&gsrsearch='+encodeURIComponent(stretto?W.join(' ')+' Japan':q)).then(r=>r.ok?r.json():null).then(j=>{const P=j&&j.query?Object.values(j.query.pages).sort((a,b)=>a.index-b.index).filter(p=>p.thumbnail).find(p=>!stretto||W.some(w=>paroleNome(p.title).includes(w))):null;return P?{src:P.thumbnail.source,url:P.fullurl||''}:null}).catch(()=>null)};
const fotoVicino=(lat,lng)=>fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch&ggscoord=${lat}|${lng}&ggsradius=400&ggslimit=8&prop=pageimages|info|coordinates&inprop=url&piprop=thumbnail&pithumbsize=640`).then(r=>r.ok?r.json():null).then(j=>{const P=j&&j.query?Object.values(j.query.pages).filter(p=>p.thumbnail&&p.thumbnail.width>p.thumbnail.height&&!/station|line|ward|district|chome|prefecture/i.test(p.title)).sort((a,b)=>(a.coordinates?.[0]?.dist||999)-(b.coordinates?.[0]?.dist||999))[0]:null;return P?{src:P.thumbnail.source,url:P.fullurl||'',vicino:P.title}:null}).catch(()=>null);
function foto(t,alt,geo){if(!t&&!alt)return Promise.resolve(null);const key=(t||'?'+alt)+(geo?'@'+geo:'');if(WK[key])return WK[key];const c=store.get('wk4:'+key,undefined);if(c!==undefined&&(c||Date.now()-(store.get('wk4t:'+key,0))<6048e5))return WK[key]=Promise.resolve(c);
 const sum=t?fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(t.replace(/ /g,'_'))).then(r=>r.ok?r.json():null).then(j=>j&&j.thumbnail?{src:j.thumbnail.source,url:j.content_urls?.desktop?.page||''}:null).catch(()=>null):Promise.resolve(null);
 return WK[key]=sum.then(v=>v||(t?cercaFoto(t.replace(/_/g,' '),true):null)).then(v=>v||(alt?cercaFoto(alt,true):null)).then(v=>v||(geo?fotoVicino(...geo.split(',')):null)).then(v=>{if(v!==null||navigator.onLine){store.set('wk4:'+key,v);if(!v)store.set('wk4t:'+key,Date.now())}return v})}
const big=(src,w)=>src.replace(/\/(\d+)px-/,`/${w}px-`);
function riempiFoto(root=document){if(!root)return;root.querySelectorAll('[data-wiki]:not([data-done])').forEach(el=>{el.dataset.done=1;const w=+el.dataset.w||400;
 foto(el.dataset.wiki,el.dataset.alt,el.dataset.geo).then(v=>{if(!v){if(el.dataset.scene&&window.scena)el.innerHTML=scena(el.dataset.scene,+el.dataset.seed||3);else{el.classList.add('noimg');if(el.dataset.emo)el.innerHTML=`<span class="nemo">${ico(el.dataset.emo,30)}</span>`}return}
  const img=new Image();img.alt=el.dataset.alt||'';img.loading='lazy';img.decoding='async';img.src=big(v.src,w);img.onerror=()=>{img.onerror=null;img.src=v.src};el.prepend(img);
  if(v.vicino){const a=document.createElement('span');a.className='credit';a.textContent='Nei dintorni: '+v.vicino;el.appendChild(a)}
  if(el.dataset.credit!==undefined&&v.url){const a=document.createElement('a');a.className='credit';a.href=v.url;a.target='_blank';a.rel='noopener';a.textContent='Foto: Wikipedia';el.appendChild(a)}})})}
const ph=(t,w,extra='',scene='',seed=3,alt='')=>/^img\//.test(t||'')?`<div class="ph ill" ${extra}><img src="${esc(t)}" alt="${esc(alt)}" loading="lazy" decoding="async"></div>`:`<div class="ph" data-wiki="${esc(t||'')}" data-w="${w}" data-scene="${esc(scene)}" data-seed="${seed}" data-alt="${esc(alt)}" ${extra}></div>`;

/* ---------- stazioni e link ---------- */
function km(a,b,c,d){const x=(d-b)*Math.cos((a+c)/2*Math.PI/180),y=c-a;return Math.hypot(x,y)*111.2}
function vicina(lat,lng){if(!ST||lat==null)return null;let best=null,bd=1e9;for(const s of ST.stazioni){const d=km(lat,lng,s.lat,s.lon);if(d<bd){bd=d;best=s}}return best&&bd<2.5?{s:best,d:bd}:null}
const piedi=d=>Math.max(1,Math.round(d*1000*1.25/80));
const nomeSt=s=>s.n?`${esc(s.n)} <span lang="ja">${esc(s.k)}</span>`:`<span lang="ja">${esc(s.k)}</span>`;
const linee=s=>s.l.slice(0,3).map(i=>esc(ST.linee[i].n)).join(', ');
const ICO_TRENO='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex:none;margin-top:2px"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/></svg>';
function staTxt(e){const v=vicina(e.lat,e.lng);if(!v)return'';return`<div class="sta">${ICO_TRENO}<span><b>${nomeSt(v.s)}</b> · ${v.d<.15?'lì davanti':piedi(v.d)+' min a piedi'}${v.s.l.length?`<br>${linee(v.s)}`:''}</span></div>`}
const q=e=>e.lat!=null?`${e.lat},${e.lng}`:encodeURIComponent((e.luogo||e.titolo||'')+' Japan');
const gmap=e=>e.link&&/^https:\/\//.test(e.link)?e.link:`https://www.google.com/maps/search/?api=1&query=${q(e)}`;
const arrivo=(e,da)=>`https://www.google.com/maps/dir/?api=1${da?`&origin=${q(da)}`:''}&destination=${q(e)}&travelmode=transit`;
function coords(s){if(!s)return null;try{s=decodeURIComponent(s)}catch(e){}const m=s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||s.match(/[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/)||s.match(/^\s*(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)\s*$/);return m?{lat:+m[1],lng:+m[2]}:null}

/* ---------- spostamenti: percorso minimo su treni e metro (dati aperti, tempi stimati) ---------- */
const ESCLUSE=/Narita Express|Scenic|Shinkansen/;
let GR=null;const ROUTE={};
function grafo(){if(GR||!ST)return GR;const S=ST.stazioni,N=[],idx={},adj=[];
 const nodo=(s,l)=>{const k=s+'|'+l;if(idx[k]==null){idx[k]=N.length;N.push({s,l});adj.push([])}return idx[k]};
 const ed=(a,b,w,t)=>{adj[a].push([b,w,t]);adj[b].push([a,w,t])};
 ST.linee.forEach((L,li)=>{if(ESCLUSE.test(L.n))return;const cand=S.map((s,i)=>[s,i]).filter(([s])=>s.l.includes(li));let prev=null;const seq=[];
  L.s.forEach(([a,b])=>{let best=null,bd=.5;for(const[s,i]of cand){const d=km(a,b,s.lat,s.lon);if(d<bd){bd=d;best=i}}if(best==null){prev=null;return}if(best===prev)return;
   if(prev!=null){const d=km(S[prev].lat,S[prev].lon,S[best].lat,S[best].lon);if(d<12)ed(nodo(prev,li),nodo(best,li),d/32*60+.7,'r')}seq.push(best);prev=best});
  L.seq=seq;if(/Yamanote/.test(L.n)&&seq.length>2)ed(nodo(seq[0],li),nodo(seq.at(-1),li),2.5,'r')});
 S.forEach((s,i)=>{const ls=s.l.filter(l=>idx[i+'|'+l]!=null);for(let a=0;a<ls.length;a++)for(let b=a+1;b<ls.length;b++)ed(idx[i+'|'+ls[a]],idx[i+'|'+ls[b]],5,'c')});
 S.forEach((s,i)=>S.forEach((t,j)=>{if(j<=i)return;const d=km(s.lat,s.lon,t.lat,t.lon);if(d<.35)s.l.forEach(la=>t.l.forEach(lb=>{if(idx[i+'|'+la]!=null&&idx[j+'|'+lb]!=null)ed(idx[i+'|'+la],idx[j+'|'+lb],piedi(d)+4,'w')}))}));
 return GR={N,adj,idx}}
const nomeS=i=>{const s=ST.stazioni[i];return s.n||s.k};
function percorso(a,b){const key=`${a.lat},${a.lng}>${b.lat},${b.lng}`;if(ROUTE[key]!==undefined)return ROUTE[key];
 const dir=km(a.lat,a.lng,b.lat,b.lng),camm=piedi(dir);if(dir<.08)return ROUTE[key]=null;
 const G=grafo();let r=null;
 if(G&&dir<40){const S=ST.stazioni,near=p=>S.map((s,i)=>[i,km(p.lat,p.lng,s.lat,s.lon)]).filter(x=>x[1]<1.6).sort((x,y)=>x[1]-y[1]).slice(0,9);
  const da=near(a),aa=near(b),dist=new Float64Array(G.N.length).fill(1e9),prev=new Int32Array(G.N.length).fill(-1),done=new Uint8Array(G.N.length),fine={};
  da.forEach(([i,d])=>ST.stazioni[i].l.forEach(l=>{const n=G.idx[i+'|'+l];if(n!=null&&piedi(d)+3<dist[n]){dist[n]=piedi(d)+3}}));
  aa.forEach(([i,d])=>{fine[i]=piedi(d)});
  for(;;){let u=-1,m=1e9;for(let k=0;k<dist.length;k++)if(!done[k]&&dist[k]<m){m=dist[k];u=k}if(u<0||m>150)break;done[u]=1;for(const[v,w]of G.adj[u])if(m+w<dist[v]){dist[v]=m+w;prev[v]=u}}
  let best=-1,bt=1e9;G.N.forEach((n,k)=>{if(fine[n.s]!=null&&dist[k]+fine[n.s]<bt){bt=dist[k]+fine[n.s];best=k}});
  if(best>=0){const path=[];for(let k=best;k>=0;k=prev[k])path.unshift(k);const tratte=[];
   for(let k=0;k<path.length;k++){const n=G.N[path[k]],t=tratte.at(-1);if(t&&t.l===n.l&&t.ultima!==n.s){t.fermate.push(n.s);t.ultima=n.s}else if(!t||t.l!==n.l)tratte.push({l:n.l,fermate:[n.s],ultima:n.s})}
   const corse=tratte.filter(t=>t.fermate.length>1);
   if(corse.length){const s0=corse[0].fermate[0],sN=corse.at(-1).ultima;
    corse.forEach(t=>{const L=ST.linee[t.l],seq=L.seq||[],ia=seq.indexOf(t.fermate[0]),ib=seq.indexOf(t.ultima);t.verso=/Yamanote/.test(L.n)?'':(ib>ia?nomeS(seq.at(-1)):nomeS(seq[0]));t.min=0;
     for(let k=1;k<t.fermate.length;k++){const p=ST.stazioni[t.fermate[k-1]],q=ST.stazioni[t.fermate[k]];t.min+=km(p.lat,p.lon,q.lat,q.lon)/32*60+.7}t.min=Math.max(1,Math.round(t.min))});
    r={tipo:'treno',tot:Math.round(bt),pa:piedi(km(a.lat,a.lng,ST.stazioni[s0].lat,ST.stazioni[s0].lon)),s0,sN,pb:fine[sN],corse,cambi:corse.length-1}}}}
 if(!r||camm<=Math.max(15,r.tot*.9))r={tipo:'piedi',tot:camm,km:dir,alt:r};else if(r&&camm<=30)r.alt={tipo:'piedi',tot:camm,km:dir};
 if(dir>=40)r={tipo:'lungo',km:dir};
 return ROUTE[key]=r}
/* tariffe a persona (IC card), stime per distanza: Tokyo Metro e taxi da fonti ufficiali 2026, gli altri approssimati */
const OPER=n=>/^Tokyo Metro/.test(n)?'metro':/^Toei/.test(n)?'toei':/^Karasuma|Tozai Line \(Kyoto\)/.test(n)?'kyosub':/^Randen/.test(n)?'randen':/Yurikamome/.test(n)?'yuri':/^(JR|Yamanote|Keihin|Saikyo|Shonan|Ueno|Takasaki|Utsunomiya|Yokosuka|Nambu|Keiyo|Sobu|Biwako|Kosei|Sagano|Nara Line \(JR|Sakurai|Yamatoji)/.test(n)?(/Biwako|Kosei|Sagano|Nara Line \(JR|Sakurai|Yamatoji|JR Kyoto/.test(n)?'jrw':'jr'):'priv';
const scala=(km,t)=>{for(const[l,p]of t)if(km<=l)return p;return t.at(-1)[1]};
const TARIFFA={metro:k=>scala(k,[[6,178],[11,209],[19,252],[27,293],[99,324]]),toei:k=>scala(k,[[4,180],[8,220],[12,280],[16,330],[20,380],[99,430]]),
 jr:k=>scala(k,[[3,150],[6,170],[10,210],[15,240],[20,320],[99,410]]),jrw:k=>scala(k,[[3,150],[6,190],[10,200],[15,240],[99,330]]),
 kyosub:k=>scala(k,[[3,220],[7,260],[11,290],[15,330],[99,360]]),randen:()=>250,yuri:k=>scala(k,[[2,190],[5,250],[9,330],[99,390]]),priv:k=>scala(k,[[3,150],[7,190],[12,240],[20,300],[99,380]])};
const NOME_OP={metro:'Tokyo Metro',toei:'Toei',jr:'JR East',jrw:'JR West',kyosub:'metro di Kyoto',randen:'Randen',yuri:'Yurikamome',priv:'linea privata'};
function costoTreno(r){let tot=0;const parti=[];let cur=null;
 r.corse.forEach(t=>{const op=OPER(ST.linee[t.l].n);let k=0;for(let i=1;i<t.fermate.length;i++){const p=ST.stazioni[t.fermate[i-1]],q2=ST.stazioni[t.fermate[i]];k+=km(p.lat,p.lon,q2.lat,q2.lon)}
  if(cur&&cur.op===op&&op!=='randen')cur.km+=k;else{cur={op,km:k};parti.push(cur)}});
 parti.forEach(p=>{p.y=TARIFFA[p.op](p.km);tot+=p.y});return{tot,parti}}
function taxi(dir,kyoto,ora){const road=dir*1.35,base=kyoto?[.9,255]:[1,232];let y=500+Math.max(0,Math.ceil((road-base[0])*1000/base[1]))*100;const notte=ora&&(ora>='22:00'||ora<'05:00');if(notte)y=Math.round(y*1.2/10)*10;
 const min=road<=5?road/18*60:5/18*60+(road-5)/35*60;return{y,min:Math.round(min+3),notte}}
function legInfo(da,a){const r=percorso(da,a);if(!r)return null;const g=m=>`https://www.google.com/maps/dir/?api=1&origin=${q(da)}&destination=${q(a)}&travelmode=${m}`;
 const P=V.viaggio.persone||6,kyoto=a.lat<35.3&&a.lng<136.5;
 if(r.tipo==='lungo')return{r,lungo:true,g,best:'lungo',min:null};
 const tr=r.tipo==='treno'?r:r.alt&&r.alt.tipo==='treno'?r.alt:null,pd=r.tipo==='piedi'?r:r.alt&&r.alt.tipo==='piedi'?r.alt:null,dir=km(da.lat,da.lng,a.lat,a.lng),tx=taxi(dir,kyoto,a.ora),nTaxi=Math.ceil(P/4);
 const ct=tr?costoTreno(tr):null;
 const opz=[];
 if(pd)opz.push({k:'piedi',ico:ICO_PIEDI,nome:'A piedi',min:pd.tot,pp:0,txt:`${dir<1?Math.round(dir*1000)+' m':dir.toFixed(1)+' km'}`,url:g('walking')});
 if(tr)opz.push({k:'treno',ico:ICO_TRENO,nome:'Treno e metro',min:tr.tot,pp:ct.tot,txt:`${tr.corse.length} ${tr.corse.length===1?'linea':'linee'}${tr.cambi?', '+tr.cambi+(tr.cambi===1?' cambio':' cambi'):''}`,url:g('transit')});
 if(kyoto&&dir>1.2)opz.push({k:'bus',ico:ICO_BUS,nome:'Bus urbano',min:null,pp:230,txt:'tariffa unica, percorso su Google',url:g('transit')});
 if(dir>.6)opz.push({k:'taxi',ico:ICO_TAXI,nome:`Taxi (${nTaxi} auto)`,min:tx.min,pp:Math.ceil(tx.y*nTaxi/P/10)*10,txt:`circa ¥${tx.y.toLocaleString('it-IT')} ad auto${tx.notte?', tariffa notturna':''}`,url:g('driving')});
 const best=pd&&(!tr||pd.min<=15||pd.tot<=tr.tot+5)?'piedi':tr&&tr.tot<=Math.max(tx.min*2,40)?'treno':'taxi';
 const sum=opz.find(o=>o.k===best)||opz[0];
 return{r,g,tr,pd,tx,ct,opz,best,sum,dir,min:sum.min}}
function legHTML(da,a,solo){const L=legInfo(da,a);if(!L)return'';const{r,g}=L,dest=esc(a.luogo||a.titolo);
 if(L.lungo)return`<div class="leg"><span class="li">${ICO_TRENO}</span><span>Trasferimento lungo (${Math.round(r.km)} km): è il treno della giornata. <a href="${g('transit')}" target="_blank" rel="noopener">Orari su Google Maps</a></span></div>`;
 const{tr,ct,opz,best,sum}=L;
 const lin=tr?tr.corse.map(t=>{const L=ST.linee[t.l];return`<span class="lchip" style="--lc:${/^#[0-9a-fA-F]{6}$/.test(L.c)?L.c:'#6b7280'}">${esc(L.n.replace(/^Tokyo Metro |^Toei /,''))}</span>`}).join('<i>›</i>'):'';
 const tab=`<table class="opt"><tbody>${opz.map(o=>`<tr class="${o.k===best?'best':''}"><td>${o.ico}</td><td><b>${o.nome}</b>${o.k===best?' <span class="consig">consigliato</span>':''}<br><small>${esc(o.txt)}</small></td><td class="r">${o.min!=null?'~'+o.min+' min':'—'}</td><td class="r">${o.pp?'~¥'+o.pp.toLocaleString('it-IT')+'<br><small>a testa</small>':'gratis'}</td><td><a href="${o.url}" target="_blank" rel="noopener" aria-label="${o.nome} su Google Maps">Maps</a></td></tr>`).join('')}</tbody></table>`;
 let passi='';if(tr){const p=[`<li>A piedi <b>${tr.pa} min</b> fino alla stazione <b>${esc(nomeS(tr.s0))}</b>.</li>`];
  tr.corse.forEach((t,k)=>{const L=ST.linee[t.l],c=/^#[0-9a-fA-F]{6}$/.test(L.c)?L.c:'#6b7280';if(k>0)p.push(`<li>Cambio a <b>${esc(nomeS(t.fermate[0]))}</b>: seguite i cartelli della <b>${esc(L.n)}</b>.</li>`);
   p.push(`<li><span class="lchip" style="--lc:${c}">${esc(L.n)}</span>${t.verso?` direzione <b>${esc(t.verso)}</b>`:' (linea circolare: controllate il verso sui cartelli)'}: <b>${t.fermate.length-1} ${t.fermate.length===2?'fermata':'fermate'}</b>, circa ${t.min} min, scendete a <b>${esc(nomeS(t.ultima))}</b>.</li>`)});
  p.push(`<li>A piedi <b>${tr.pb} min</b> fino a <b>${dest}</b>.</li>`);
  passi=`<h5>Passaggi in treno e metro${ct.parti.length>1?` · ${ct.parti.map(x=>NOME_OP[x.op]+' ¥'+x.y).join(' + ')}`:''}</h5><ol>${p.join('')}</ol>`}
 if(solo)return passi;
 return`<details class="leg"><summary><span class="li">${sum.ico}</span><span><b>${sum.nome}${sum.min!=null?' · ~'+sum.min+' min':''}</b>${sum.k==='treno'?' · '+lin:''}${sum.pp?` · ~¥${sum.pp.toLocaleString('it-IT')} a testa`:''} <em>${opz.length>1?'confronta '+opz.length+' opzioni':''}</em></span></summary>
 ${tab}${passi}<p class="nb">Tempi e prezzi sono stime: treni sui dati aperti di linee e stazioni, tariffe IC per distanza, taxi a tassametro (4 persone ad auto). Orari reali e ritardi su Google Maps.</p></details>`}
const ICO_BUS='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/><circle cx="8" cy="15" r=".5"/><circle cx="16" cy="15" r=".5"/></svg>';
const ICO_TAXI='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM9 3h6v3H9z"/><circle cx="7.5" cy="16" r="1.5"/><circle cx="16.5" cy="16" r="1.5"/></svg>';
const ICO_PIEDI='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="13" cy="4" r="2"/><path d="m9 21 2-6 3 3v5M8 12l2-4 4 1 3 4M10 8l-2 5"/></svg>';
function hotelPrima(i,ora){for(let k=i;k>=0;k--){const h=tappe(k).filter(e=>e.tipo==='hotel'&&e.lat!=null&&(k<i||(e.ora||'')<=(ora||'99'))).at(-1);if(h)return h}return null}
function legsGiorno(i){const T=tappe(i),out={};let prev=null;const h=hotelPrima(i-1,'99');
 T.forEach((e,k)=>{if(e.lat==null)return;const da=prev||(k===0||!T.slice(0,k).some(x=>x.lat!=null)?(h&&V.giorni[i].zona===V.giorni[i-1]?.zona?h:null):null);if(da&&km(da.lat,da.lng,e.lat,e.lng)>.08)out[e.id]=legHTML(da,e);prev=e});return out}

/* ---------- dati: programma + proposte approvate ---------- */
let PIANO=[];
function prepara(){V.giorni.sort((a,b)=>a.data<b.data?-1:1);V.giorni.forEach((g,i)=>{g.i=i;g.eventi.forEach((e,k)=>{e.id=`e${i}-${k}`;e.d=i;e.rid0=`ev-${g.data.replace(/-/g,'')}-${(e.ora||'0000').replace(':','')}-${slug(e.titolo)}`})})}
function propDi(data){return Object.entries(PROP[data]||{}).map(([id,p])=>{const r=reaz(id,p.voti),x=p.idea&&IDX[p.idea],gg=POSI[id]||(p.lat==null?GEO[id]:null);return{...p,...(gg?{lat:gg.lat,lng:gg.lng,auto:POSI[id]?0:1,corretta:POSI[id]?POSI[id].autore:null}:{}),id,data,d:V.giorni.findIndex(g=>g.data===data),nv:r.su.length,ng:r.giu.length,prop:true,wiki:x?x.wiki:p.wiki}}).sort((a,b)=>(b.nv-b.ng)-(a.nv-a.ng)||a.t-b.t)}
function tappe(i){const t=(tappe.G||grezze()).filter(e=>e.d===i&&!e.nascosto).sort((a,b)=>(a.ora||'').localeCompare(b.ora||''));let n=0;t.forEach(e=>{e.n=e.lat!=null?++n:0});return t}
function ricalcola(){tappe.G=grezze();PIANO=V.giorni.flatMap((g,i)=>tappe(i));tappe.G=null}
const trova=id=>PIANO.find(e=>e.id===id)||Object.values(PROP).flatMap(o=>Object.entries(o)).map(([k,p])=>({...p,id:k})).find(p=>p.id===id);

/* ---------- Firebase: proposte e pollici ---------- */
const NODI=[['spese',v=>SPE=v],['cassa/cambio',v=>{CAMBIO=v&&v.valore?v:null;if(CAMBIO)store.set('bij:cambio',CAMBIO)}],['modifiche',v=>MOD=v],['liste',v=>LST=v],['spunte',v=>SPU=v],['visti',v=>VIS=v],['diario',v=>DIA=v],['posizioni',v=>POSI=v]];
/* senza rete si riparte dall'ultima copia vista: programma, voti, spese e posti restano aggiornati a quel momento */
const copia=(n,v)=>store.set('bij:db:'+n,v);let COPIA=false;
function daCopia(){const g=n=>store.get('bij:db:'+n,null);for(const[n,set]of NODI){const v=g(n);if(v){set(v);COPIA=true}}const p=g('proposte');if(p){PROP=p;COPIA=true}applica();RZ=g('reazioni')||RZ;CM=g('commenti')||CM;DOCD=g('documenti')||DOCD}
async function avviaFB(){if(FB)return;propStato='carica';
 try{const B=`https://www.gstatic.com/firebasejs/${FBV}/`;const[A,Au,Db]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-database.js')]);
  const app=A.initializeApp(FCFG,'viaggio'),auth=Au.getAuth(app);await auth.authStateReady();if(!auth.currentUser)await Au.signInAnonymously(auth);
  const db=Db.getDatabase(app);FB={Db,db,uid:auth.currentUser.uid,ref:p=>Db.ref(db,`viaggi/${KEY}/${p}`)};
  Db.onValue(FB.ref('proposte'),s=>{PROP=s.val()||{};copia('proposte',PROP);applica();propStato='ok';NLOAD.proposte=1;aggiorna();arricchisci()},e=>{propStato='errore';propErr=String(e&&e.code||e);aggiorna()});
  for(const[n,set]of NODI)Db.onValue(FB.ref(n),s=>{const v=s.val()||{};set(v);copia(n,v);NLOAD[n]=1;aggiorna()},()=>{});
  Db.onValue(FB.ref('reazioni'),s=>{const primo=!NLOAD.reazioni;RZ=s.val()||{};copia('reazioni',RZ);NLOAD.reazioni=1;notifCheck();if(primo)aggiorna();aggiornaRbar();if(CMID)commenti(CMID,true)},()=>{});
  Db.onValue(FB.ref('commenti'),s=>{const primo=!NLOAD.commenti;CM=s.val()||{};copia('commenti',CM);NLOAD.commenti=1;notifCheck();if(primo)aggiorna();aggiornaRbar();if(CMID)commenti(CMID,true)},()=>{});
 collegaGruppo();mandaSpese();
 }catch(e){propStato='errore';propErr=String(e&&e.code||e);aggiorna()}}
/* partiti senza rete: ci si collega appena torna */
addEventListener('online',()=>{if(!FB&&V)avviaFB();controllaApk()});
const salva=(p,v)=>FB?FB.Db.set(FB.ref(p),v):Promise.reject({code:'non collegato'});
function aggiorna(){ricalcola();notifCheck();const a=document.activeElement;const typing=a&&a.closest&&a.closest('#view form, #view input, #view textarea');
 if(!typing&&!$('#sheet').classList.contains('on')){const y=$('#side').scrollTop;renderView();$('#side').scrollTop=y}if(map)disegna(false)}

/* ---------- accesso ---------- */
function accesso(){const o=$('#login');o.classList.add('on');
 o.querySelector('.sheet').innerHTML=`<h2>Chi sei?</h2><p class="lead">Scegli il tuo nome: proposte, pollici e approvazioni avranno la tua firma.</p><div class="who">${PERSONE.map(n=>`<button data-io="${n}" aria-pressed="${IO===n}">${avatar(n,46)}<b>${n}</b></button>`).join('')}</div><button class="btn" data-chiudi>Solo guardare</button>`}
$('#login').addEventListener('click',e=>{const b=e.target.closest('[data-io]');if(b){IO=b.dataset.io;store.set('bij:nome',IO);$('#login').classList.remove('on');utente();aggiorna();toast('Ciao '+IO);return}
 if(e.target.closest('[data-chiudi]')||(e.target.id==='login'&&!$('#login .entrata')))$('#login').classList.remove('on')});
function utente(){$('#me').innerHTML=IO?`${avatar(IO,24)}<span>${esc(IO)}</span>`:'Chi sei?';if(V){nBadge();sincroAndroid();pianificaPromemoria()}}
$('#me').addEventListener('click',accesso);

/* ---------- schede (HTML) ---------- */
function tagRow(e){return`<div class="tags">${e.n?`<span class="num" style="--c:${col(e.d)}">${e.n}</span>`:''}${e.tipo&&!e.prop?`<span class="tg">${esc(TIPI[e.tipo]||e.tipo)}</span>`:''}${e.fonte?`<span class="tg ${esc(e.fonte)}">${esc(FONTI[e.fonte]||e.fonte)}</span>`:''}${e.costo?`<span class="tg">${soldi(e.costo,e.valuta||'JPY')}</span>`:e.costoPersona?`<span class="tg">${soldi(e.costoPersona)} a testa</span>`:''}</div>`}
function _likeBtn(p){const io=IO&&p.voti&&p.voti[IO];return`<button class="btn like ${io?'on':''}" data-like="${esc(p.data)}|${esc(p.id)}" aria-pressed="${!!io}" aria-label="Mi piace"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 10v11H3V10h4Zm0 0 4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.1 21H7"/></svg>${p.nv||0}</button>`}
function _likers(p){const chi=Object.keys(p.voti||{});return chi.length?`<div class="likers">${chi.map(n=>avatar(n,20)).join('')}<span>piace a ${chi.map(esc).join(', ')}</span></div>`:''}
function stopCard(e,cls=''){const g=V.giorni[e.d],vv=visti(e),io=IO&&vv.includes(IO);
 return`<div class="stop ${cls} ${vv.length?'fatta':''}" id="s-${e.id}" data-rid="${esc(rid(e))}" data-day="${e.d}" data-ora="${esc(e.ora||'')}"><div class="t">${esc(e.ora||'')}${e.fine?`<small>${esc(e.fine)}</small>`:''}${IO?`<button class="drag" aria-label="Trascina per cambiare ordine" title="Trascina">⋮⋮</button>`:''}${e.mod&&!e.mod.nascosto?`<small class="modt" title="Spostata da ${esc(e.mod.autore||'')}">spostata</small>`:''}</div>
 <div class="card ${selId===e.id?'sel':''}" data-sel="${e.id}" style="--c:${col(e.d)}">${e.wiki?ph(e.wiki,640,'','',e.d+1,e.titolo):''}<div class="bd">${tagRow(e)}
 <h4>${esc(e.titolo)}</h4>${e.idea&&IDX[e.idea]?avvisoApertura(IDX[e.idea],g.data):''}${(b=>b?`<a class="bgl" href="#piano" data-ptab="prenotare">${bollino(b)}</a>`:'')(bigliettoDi(rid(e)))}${e.luogo&&e.luogo!==e.titolo?`<p class="pl">${esc(e.luogo)}</p>`:''}${e.prop?`<p class="by">${avatar(e.autore,20)} ${prenDi(e.id)?'aggiunta da':'proposta di'} ${esc(e.autore)}</p>`:''}${e.note||e.nota?`<p>${esc(e.note||e.nota)}</p>`:''}${codiceTappa(e)}${staTxt(e)}${rbar(rid(e),e.prop?e.voti:null,e.prop?`${e.data}|${e.id}`:null)}
 <div class="acts">${(d=>d?`<button class="btn pri" data-doc="${esc(d.id)}">${ico('biglietto')} ${d.tipo==='treno'?'Biglietto':'Documento'}</button>`:'')(docTappa(e))}${e.lat!=null&&e.lng>120?`<button class="btn ${docTappa(e)?'':'pri'}" data-va="${e.lat},${e.lng}|${esc(e.titolo)}">Come arrivo</button>`:`<a class="btn ${docTappa(e)?'':'pri'}" href="${arrivo(e,ME)}" target="_blank" rel="noopener">Come arrivo</a>`}${e.lat!=null?`<button class="btn" data-taxi="${esc(e.id)}">${ico('taxi')} Al tassista</button>`:''}<button class="btn vis ${io?'on':''}" data-vis="${esc(rid(e))}" aria-pressed="${!!io}">${io?ico('check')+' Ci sono stato':'Ci sono stato'}</button>${vv.length?`<span class="chi">${vv.map(n=>avatar(n,18)).join('')}</span>`:''}<details class="altro"><summary>Altro</summary><div class="acts"><a class="btn" href="${gmap(e)}" target="_blank" rel="noopener">Google Maps</a>${e.sito?`<a class="btn" href="${esc(e.sito)}" target="_blank" rel="noopener">Sito</a>`:''}${e.idea&&IDX[e.idea]?`<button class="btn" data-idea="${esc(e.idea)}">Scheda</button>`:''}${e.lat!=null?`<button class="btn" data-showmap="${e.id}">Mappa</button>`:''}${IO?`<button class="btn" data-mod="${esc(e.id)}">Sposta</button>`:''}</div></details></div></div></div></div>`}
/* aperto quel giorno? */
const GSET=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
const dowDi=d=>new Date(d+'T12:00:00Z').getUTCDay();
function chiusoIl(x,d){const c=x&&x.chiuso;if(!c||!d)return null;const w=dowDi(d);if((c.dow||[]).includes(w))return`chiuso ${w===0?"la":"il"} ${GSET[w]}`;
 for(const[a,b]of c.date||[])if(d>=a&&d<=b)return a===b?`chiuso il ${corto(a)}`:`chiuso dal ${corto(a)} al ${corto(b)}`;return null}
const daVerificare=(x,d)=>!!(x&&x.chiuso&&x.chiuso.verifica&&d>='2026-12-29'&&d<='2027-01-04');
function avvisoApertura(x,d){const c=chiusoIl(x,d);if(c){const alt=x.giorni.filter(g=>g!==d&&!chiusoIl(x,g));return`<div class="achiuso"><b>Attenzione: ${esc(fmt(d,{weekday:'long',day:'numeric',month:'short'}))} è ${esc(c)}.</b>${alt.length?` Va bene ${alt.slice(0,3).map(g=>esc(corto(g))).join(', ')}.`:''}</div>`}
 return daVerificare(x,d)?`<div class="averif">Orari di fine anno da verificare sul sito prima di andarci.</div>`:''}
/* a cosa fa concorrenza una proposta: alternativa dichiarata dalla guida, tappe del programma e altre proposte nella stessa fascia */
const norm=t=>(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
/* durata stimata, in minuti */
function durDa(t){if(!t)return null;t=String(t).toLowerCase();if(/mezza giornata/.test(t))return 240;if(/giornata/.test(t))return 480;if(/serata/.test(t))return 180;if(/notte/.test(t))return 300;
 const parti=t.split(/[–-]/),ore=/\bh\b|or[ae]/.test(t),val=x=>{let m=x.match(/(\d+(?:[.,]\d+)?)\s*h(?:\s*(\d+))?/);if(m)return parseFloat(m[1].replace(',','.'))*60+(+m[2]||0);m=x.match(/(\d+)\s*min/);if(m)return+m[1];m=x.match(/(\d+(?:[.,]\d+)?)/);return m?parseFloat(m[1].replace(',','.'))*(ore?60:1):null};
 const v=parti.map(val).filter(x=>x>0);if(!v.length)return null;return Math.round(v.reduce((a,b)=>a+b,0)/v.length)+(/coda|attesa|controlli/.test(t)?20:0)}
const DUR_CAT={cibo:75,notte:180,visita:90,esperienza:120,shopping:90,evento:120,partita:180,gita:360},DUR_TIPO={pasto:75,visita:90,attivita:120,evento:150};
function durProp(p){const x=p.idea&&IDX[p.idea];if(x){const d=durDa(x.durata);if(d)return d;if(DUR_CAT[x.cat])return DUR_CAT[x.cat]}const T=tipoProp(p);return T&&DUR_CAT[T.cat]||90}
/* alternative: le tappe e le proposte che si sovrappongono davvero nel tempo, stimando durate e tempi morti */
const FINESTRE={mattina:[8*60,12*60],pomeriggio:[12*60,18*60],sera:[18*60,24*60]};
function altDi(p){if(p.ok)return null;const x=p.idea&&IDX[p.idea],fa=p.fascia||fasciaDi(p.ora)||'mattina',T=p.d>=0?tappe(p.d).filter(e=>!e.prop&&!e.partenza):[];
 let guida=null;if(x&&x.alt){const tgt=norm(x.alt.replace(/^alternativa.*?\s(?:a|al|alla|allo|agli|alle|ai)\s+/i,'')).split(/\s+e\s+|,/)[0].trim();guida={txt:x.alt,e:tgt.length>3?T.find(e=>norm(e.titolo).includes(tgt)||tgt.includes(norm(e.titolo))):null}}
 const mm=o=>o&&/^\d\d:\d\d/.test(o)?+o.slice(0,2)*60+ +o.slice(3,5):null,M=15; // margine per spostarsi
 const iv=e=>{const a=mm(e.ora);if(a==null)return null;let b=mm(e.fine);if(b==null||b<=a)b=a+(DUR_TIPO[e.tipo]||90);return[a,b]};
 const fisse=T.filter(e=>!['trasferimento','treno','bus','volo','hotel','nota'].includes(e.tipo)&&(!guida||guida.e!==e)).map(e=>({e,i:iv(e)})).filter(o=>o.i);
 const tocca=(a,b)=>a[0]<b[1]+M&&b[0]<a[1]+M,dp=durProp(p),W=FINESTRE[fa]||FINESTRE.mattina;
 // spazi liberi nella fascia, tolti gli intervalli occupati
 const liberi=occ=>{let g=[W.slice()];occ.forEach(([a,b])=>{g=g.flatMap(([s,t])=>a-M>=t||b+M<=s?[[s,t]]:[[s,Math.max(s,a-M)],[Math.min(t,b+M),t]].filter(([u,v])=>v-u>0))});return g};
 const ci=(gaps,d)=>gaps.some(([a,b])=>b-a>=d);
 const p0=mm(p.ora),pi=p0!=null?[p0,p0+dp]:null;
 const prog=(pi?fisse.filter(o=>tocca(pi,o.i)):ci(liberi(fisse.map(o=>o.i)),dp)?[]:fisse.filter(o=>tocca(W,o.i))).map(o=>o.e);
 const occP=pi?[pi]:[],base=fisse.map(o=>o.i);
 const prop=propDi(p.data).filter(o=>{if(o.id===p.id||o.ok)return false;const fo=o.fascia||fasciaDi(o.ora)||'mattina',o0=mm(o.ora),dO=durProp(o),oi=o0!=null?[o0,o0+dO]:null;
  if(pi&&oi)return tocca(pi,oi);if(fo!==fa)return false;
  if(pi)return!ci(liberi([...base,pi]),dO);       // io ho un orario, l'altra no: ci sta ancora?
  if(oi)return!ci(liberi([...base,oi]),dp);        // l'altra ha un orario, io no
  const g=liberi(base);return!(g.some(([a,b])=>b-a>=dp+dO+M)||g.some(([a,b],k)=>b-a>=dp&&g.some(([c,d],h)=>h!==k&&d-c>=dO)))});
 return guida||prog.length||prop.length?{guida,prog,prop,fa}:null}
function altBox(p,breve){const a=altDi(p);if(!a)return'';const nome=(FASCE.find(f=>f[0]===a.fa)||FASCE[0])[1].toLowerCase(),g=`#g${p.d+1}`;
 const st=e=>`<a href="${g}" data-goto="${esc(e.id)}"><b>${esc(e.ora||'')}</b> ${esc(e.titolo)}</a>`,pr=o=>`<button class="lnk2" data-propsheet="${esc(o.data)}|${esc(o.id)}">${avatar(o.autore,16)} ${esc(o.titolo)}</button>`;
 if(breve){const v=[...(a.guida?[a.guida.e?a.guida.e.titolo:a.guida.txt.replace(/^alternativa.*?\s(?:a|al|alla|allo|agli|alle|ai)\s+/i,'')]:[]),...a.prog.map(e=>e.titolo),...a.prop.map(o=>o.titolo)];
  return`<div class="altb"><b>In alternativa a</b> ${v.slice(0,2).map(esc).join(' · ')}${v.length>2?` e altre ${v.length-2}`:''}</div>`}
 return`<div class="altb"><b>In alternativa a</b><ul>${a.guida?`<li>${a.guida.e?st(a.guida.e):''}<span>${esc(a.guida.txt)}</span></li>`:''}${a.prog.map(e=>`<li>${st(e)}<span>nel programma, ${nome}</span></li>`).join('')}${a.prop.map(o=>`<li>${pr(o)}<span>altra proposta per ${({mattina:'la mattina',pomeriggio:'il pomeriggio',sera:'la sera'})[a.fa]} · ${o.nv} sì</span></li>`).join('')}</ul></div>`}
/* proposte scritte a mano o con un link: le completiamo da soli (posizione, foto, tipo, link utili, giorni vicini) */
let GEO=store.get('bij:geo',{});
async function arricchisci(){if(arricchisci.on)return;arricchisci.on=1;let n=0;
 for(const[g,o]of Object.entries(PROP))for(const[id,p]of Object.entries(o||{})){if(p.lat!=null||GEO[id]!==undefined)continue;
  const c=coordDaLink(p.link)||await trovaPosto([p.titolo,p.luogo].filter(Boolean).join(' '))||(p.luogo?await trovaPosto(p.luogo):null)||await trovaPosto(p.titolo+' Tokyo');
  if(!c&&!navigator.onLine)continue;GEO[id]=c||null;n++;if(c&&FB&&p.uid===FB.uid)salva(`proposte/${g}/${id}/lat`,c.lat).then(()=>salva(`proposte/${g}/${id}/lng`,c.lng)).catch(()=>{})}
 store.set('bij:geo',GEO);arricchisci.on=0;if(n)aggiorna()}
const TIPI_P=[[/disco|club|discoteca|nightclub|dj|rave/i,'notte','Discoteca'],[/bar|pub|izakaya|cocktail|birra|sake/i,'notte','Locale'],[/ramen|sushi|ristorante|tonkatsu|udon|soba|yakiniku|wagyu|cena|pranzo|gyoza|okonomi|tempura|kaiseki/i,'cibo','Mangiare'],[/tempio|santuario|shrine|temple|museo|museum|parco|park|castello|giardino/i,'visita','Da vedere'],[/karaoke|arcade|onsen|spa|tour|lezione|corso|esperienza/i,'esperienza','Esperienza'],[/negozio|shop|mercato|market|mall|store/i,'shopping','Shopping']];
const tipoProp=p=>{const t=[p.titolo,p.luogo,p.nota,p.link].join(' ');const m=TIPI_P.find(([r])=>r.test(t));return m?{cat:m[1],nome:m[2]}:null};
function linkProp(p){const L=[],l=p.link||'';if(l){const k=/instagram/.test(l)?'Instagram':/tiktok/.test(l)?'TikTok':/youtu/.test(l)?'Video':/goo\.gl|google\.[a-z.]+\/maps|maps\.app/.test(l)?'Google Maps (link)':/tabelog/.test(l)?'Tabelog':/tripadvisor/.test(l)?'Tripadvisor':'Sito';L.push([k,l])}
 const q=encodeURIComponent([p.titolo,p.luogo||'Japan'].join(' '));L.push(['Recensioni',`https://www.google.com/maps/search/?api=1&query=${q}`],['Cerca sul web',`https://www.google.com/search?q=${q}`]);if(!/instagram/.test(l))L.push(['Video',`https://www.youtube.com/results?search_query=${q}`]);return L}
function extraProp(p,pieno){const x=p.idea&&IDX[p.idea];if(x)return'';const T=tipoProp(p),G=p.lat!=null?giorniVicini(p).filter(z=>z.g.data!==p.data).slice(0,3):[];
 return`<div class="pextra">${T?`<span class="badge" style="--k:${CATC[T.cat]||'#555'}">${esc(T.nome)}</span>`:''}${p.auto?'<small class="muted"> posizione trovata in automatico</small>':''}${p.lat==null?'<small class="neg"> posizione non trovata: aprite il link per vederla</small>':''}
 <div class="plinks">${linkProp(p).map(([n,u])=>`<a class="chipc" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('')}</div>
 ${pieno?`<p class="muted">Orari e prezzi non sono nella proposta: controllateli dal link prima di andare.</p>`:''}${G.length?`<p class="igg">Vicino anche alle tappe di: ${G.map(z=>`<a href="#g${z.i+1}" style="--c:${col(z.i)}">G${z.i+1} · ${esc(corto(z.g.data))} · ${distTxt(z.d)}</a>`).join('')}</p>`:''}</div>`}
const fotoProp=(p,w,cls)=>{const x=p.idea&&IDX[p.idea];if(x)return ph(x.img||x.wiki,w,cls,'',3,x.titolo);const T=tipoProp(p);return ph(p.wiki||'',w,`${cls} ${p.lat!=null?`data-geo="${p.lat},${p.lng}"`:''} data-emo="${({visita:'torii',esperienza:'scintille',cibo:'cibo',notte:'luna',shopping:'borsa',evento:'fuochi',partita:'pallone',gita:'treno'})[T?T.cat:'']||'pin'}" style="--k:${CATC[T?T.cat:'']||'#7b45c4'}"`,'',3,[p.titolo,p.luogo].filter(Boolean).join(' '))};
function propActs(p,noOra){const mia=FB&&p.uid===FB.uid,f=(FASCE.find(x=>x[0]===p.fascia)||FASCE[0]),x=p.idea&&IDX[p.idea];
 return`<div class="acts">${x?`<button class="btn" data-idea="${esc(x.id)}">Scheda della guida</button>`:''}<a class="btn" href="${esc(gmap(p))}" target="_blank" rel="noopener">Google Maps</a>${p.lat!=null?`<button class="btn" data-showmap="${esc(p.id)}">Mappa</button>`:''}
 ${IO?`<span class="okrow">${noOra?'':`<input type="time" value="${esc(p.ora||f[2])}" aria-label="Orario" data-ora="${esc(p.id)}">`}<button class="btn ok" data-ok="${esc(p.data)}|${esc(p.id)}|1">Metti nel programma</button></span>`:''}${mia?`<button class="btn" data-del="${esc(p.data)}|${esc(p.id)}">Elimina</button>`:''}</div>`}
/* come si incastra nella giornata: tappa prima e dopo, tempi di spostamento, sovrapposizioni */
function incastro(t,data,ora){const i=V.giorni.findIndex(g=>g.data===data);if(i<0||t.lat==null)return'';const tm=minDi(ora);
 const S=sequenza(i).filter(e=>rid(e)!==t.id&&!(e.lat===t.lat&&e.lng===t.lng));if(!S.length)return'';
 const prev=[...S].reverse().find(e=>minDi(e.ora)<=tm),next=S.find(e=>minDi(e.ora)>tm),sov=S.filter(e=>!e.partenza&&Math.abs(minDi(e.ora)-tm)<60);
 const pezzo=(a,b,pre,nome)=>{let L=null;try{L=legInfo(a,b)}catch(e){}if(!L||L.lungo)return'';const o=L.sum;return`<li>${pre} <b>${esc(nome)}</b>: ${esc(o.nome.toLowerCase())}${o.min?`, circa ${o.min} min`:''}</li>`};
 const r=[prev?pezzo(prev,t,'Da',prev.titolo+' ('+prev.ora+')'):'',next?pezzo(t,next,'Poi verso',next.titolo+' ('+next.ora+')'):''].join('');
 return r||sov.length?`<div class="incastro"><small>Nella giornata del ${esc(corto(data))}, verso le ${esc(ora)}</small><ul>${r}</ul>${sov.length?`<p class="sov">Nello stesso orario c'è già: ${sov.map(e=>esc(e.titolo)+' ('+esc(e.ora)+')').join(', ')}.</p>`:''}</div>`:''}
function propCard(p){const x=p.idea&&IDX[p.idea];
 return`<div class="prop" id="p-${esc(p.id)}" style="--p:${PCOL[p.autore]||'#666'}" data-propsheet="${esc(p.data)}|${esc(p.id)}">${fotoProp(p,600,'class="pimg"')}<div class="ph-row">${avatar(p.autore,30)}<div><small>Proposta di ${esc(p.autore)}</small><b>${esc(p.titolo)}</b>${p.luogo?`<small>${esc(p.luogo)}</small>`:''}</div></div>
 ${altBox(p,true)}${x?`<p class="imeta"><span>${esc(x.orari)}</span><span>${esc(x.prezzo)}</span></p>${avvisoApertura(x,p.data)}`:extraProp(p)}${incastro(p,p.data,p.ora||(FASCE.find(f=>f[0]===p.fascia)||FASCE[1])[2])}${quorum(p)}${p.nota?`<p>${esc(p.nota)}</p>`:''}${p.lat!=null?staTxt(p):''}${rbar(p.id,p.voti,`${p.data}|${p.id}`)}
 ${propActs(p)}</div>`}
/* proposta in formato scheda piccola, per le righe a scorrimento */
function propMini(p){const fa=(FASCE.find(f=>f[0]===(p.fascia||fasciaDi(p.ora)))||FASCE[0])[1];
 return`<article class="icard pcard" style="--k:${PCOL[p.autore]||'#666'}" data-propsheet="${esc(p.data)}|${esc(p.id)}">${fotoProp(p,420,'')}<div class="ibd"><p class="pwhen">${esc(fmt(p.data,{weekday:'short',day:'numeric',month:'short'}).replace(/^./,c=>c.toUpperCase()))} · ${esc(p.ora||fa.toLowerCase())}${nuovo(p.id,p)?'<i class="rdot" aria-label="Novità"></i>':''}</p><h4>${esc(p.titolo)}</h4><p class="iz pby">${avatar(p.autore,20)} ${esc(p.autore)}${p.luogo?' · '+esc(p.luogo):''}</p>${rbar(p.id,p.voti,`${p.data}|${p.id}`)}</div></article>`}
/* scheda completa di una proposta, aperta toccandola ovunque */
function apriProp(data,id){const p=propDi(data).find(o=>o.id===id);if(!p){toast('Proposta non trovata');return}segnaVisto(id);const x=p.idea&&IDX[p.idea],s=$('#sheet'),box=s.querySelector('.sheet'),fa=(FASCE.find(f=>f[0]===(p.fascia||fasciaDi(p.ora)))||FASCE[0])[1];
 CMID=p.id;s.classList.add('on');
 box.innerHTML=`<div class="psheet" style="--p:${PCOL[p.autore]||'#666'}"><div class="ph">${fotoProp(p,800,'')}</div>
 <div class="by">${avatar(p.autore,22)} Proposta di ${esc(p.autore)}${p.ok?' · nel programma':''}</div>
 <div class="pquando">Giorno ${p.d+1} · ${esc(fmt(p.data,{weekday:'long',day:'numeric',month:'long'}))}${IO?`<input class="porain" id="pora-in" type="time" aria-label="Orario" value="${esc(p.ora||(FASCE.find(f=>f[0]===p.fascia)||FASCE[0])[2])}" data-poraval="${esc(p.data)}|${esc(p.id)}">`:`${esc(fa.toLowerCase())}${p.ora?' alle '+esc(p.ora):''}`}</div>
 <h2>${esc(p.titolo)}</h2>${p.luogo?`<p class="iz">${esc(p.luogo)}</p>`:''}${altBox(p)}
 ${x?`<dl class="igrid pgrid"><div><dt>Orari</dt><dd>${esc(x.orari)}</dd></div><div><dt>Prezzo</dt><dd>${esc(x.prezzo)}</dd></div>${x.durata?`<div><dt>Durata</dt><dd>${esc(x.durata)}</dd></div>`:''}${x.zona?`<div><dt>Zona</dt><dd>${esc(x.zona)}</dd></div>`:''}</dl>${avvisoApertura(x,p.data)}<p>${esc(x.sintesi)}</p>${x.consiglio?`<div class="itip"><b>Consiglio:</b> ${esc(x.consiglio)}</div>`:''}`:extraProp(p,true)}${incastro(p,p.data,p.ora||(FASCE.find(f=>f[0]===p.fascia)||FASCE[1])[2])}${quorum(p)}${p.lat!=null||!p.idea?`<p class="muted" style="font-size:13px">${p.corretta?`Posizione corretta da ${esc(p.corretta)}. `:''}Il punto sulla mappa è sbagliato? <button class="lnk" data-corr="${esc(p.id)}">Correggilo</button></p>`:''}
 ${p.nota?`<p class="pnota">${esc(p.nota)}</p>`:''}${p.lat!=null?staTxt(p):''}${rbar(p.id,p.voti,`${p.data}|${p.id}`)}${propActs(p,1)}
 <h3 class="isec">Commenti</h3><div class="coml" data-id="${esc(p.id)}">${listaCom(p.id)}</div>${formCom(p.id)}<div class="acts"><a class="btn" href="#g${p.d+1}" data-goto="p-${esc(p.id)}" data-chiudi>Vai al giorno ${p.d+1}</a><button class="btn" data-chiudi>Chiudi</button></div></div>`;
 riempiFoto(box);box.scrollTop=0;s.scrollTop=0}

/* ---------- reazioni (mi piace / non mi piace) e commenti ---------- */
const ICO_SU='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 10v11H3V10h4Zm0 0 4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.1 21H7"/></svg>';
const ICO_GIU=ICO_SU.replace('<svg ','<svg style="transform:rotate(180deg)" ');
const ICO_CM='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12Z"/></svg>';
const slug=t=>(t||'').normalize('NFD').replace(/[^A-Za-z0-9]+/g,'').slice(0,14).toLowerCase();
const rid=e=>e.prop?e.id:e.rid0||`ev-${V.giorni[e.d].data.replace(/-/g,'')}-${(e.ora||'0000').replace(':','')}-${slug(e.titolo)}`;
function reaz(id,legacy){const r={};if(legacy)for(const n of Object.keys(legacy))r[n]=1;Object.assign(r,RZ[id]||{});const su=[],giu=[];for(const[n,v]of Object.entries(r)){if(v===1)su.push(n);else if(v===-1)giu.push(n)}return{su,giu,mio:IO?r[IO]||0:0}}
const ncom=id=>Object.keys(CM[id]||{}).length;
/* novità non ancora viste: commenti di altri o proposta mai aperta */
let VCOM=store.get('bij:vcom',null);if(!VCOM){VCOM={_da:Date.now()};store.set('bij:vcom',VCOM)}
const ultimoCom=id=>Math.max(0,...Object.values(CM[id]||{}).filter(c=>c&&c.autore!==IO).map(c=>+c.t||0));
function nuovo(id,p){const v=VCOM[id]||0;if(ultimoCom(id)>v)return true;return!!(p&&p.autore!==IO&&(+p.t||0)>Math.max(v,VCOM._da-14*864e5))}
function segnaVisto(id){if(!id)return;VCOM[id]=Date.now();store.set('bij:vcom',VCOM);setTimeout(aggiornaRbar,50)}
function rbar(id,legacy,leg){const r=reaz(id,legacy),nc=ncom(id);
 return`<div class="rbar" data-rid="${esc(id)}"${leg?` data-leg="${esc(leg)}"`:''}><button class="rb su ${r.mio===1?'on':''}" data-r="1" aria-pressed="${r.mio===1}" aria-label="Mi piace">${ICO_SU}<b>${r.su.length}</b></button><button class="rb giu ${r.mio===-1?'on':''}" data-r="-1" aria-pressed="${r.mio===-1}" aria-label="Non mi piace">${ICO_GIU}<b>${r.giu.length}</b></button><button class="rb cm" data-cm="${esc(id)}" aria-label="Commenti${ultimoCom(id)>(VCOM[id]||0)?', ci sono novità':''}">${ICO_CM}<b>${nc}</b>${ultimoCom(id)>(VCOM[id]||0)?'<i class="rdot"></i>':''}</button>${r.su.length||r.giu.length?`<span class="chi">${r.su.map(n=>avatar(n,18)).join('')}${r.giu.length?`<span class="no">${r.giu.map(n=>avatar(n,18)).join('')}</span>`:''}</span>`:''}</div>`}
async function reagisci(b){if(!IO){accesso();return}const bar=b.closest('.rbar'),id=bar.dataset.rid,v=+b.dataset.r;let legacy=null,g,pid;
 if(bar.dataset.leg){[g,pid]=bar.dataset.leg.split('|');legacy=PROP[g]?.[pid]?.voti||null}
 const cur=reaz(id,legacy).mio;
 try{await salva(`reazioni/${id}/${IO}`,cur===v?null:v);if(legacy&&legacy[IO])await salva(`proposte/${g}/${pid}/voti/${IO}`,null)}catch(err){toast('Non salvato: '+(err.code||err))}}
const quando=t=>{const d=new Date(t);return d.toLocaleDateString('it-IT',{day:'numeric',month:'short'})+' '+d.toTimeString().slice(0,5)};
function titoloDi(id){const x=IDX[id];if(x)return x.titolo;const p=Object.values(PROP).map(o=>o[id]).find(Boolean);if(p)return p.titolo;const e=PIANO.find(e=>rid(e)===id);return e?e.titolo:'Commenti'}
function listaCom(id){const cs=Object.entries(CM[id]||{}).map(([k,c])=>({...c,k})).sort((a,b)=>a.t-b.t);
 return cs.length?cs.map(c=>`<div class="com" style="--p:${PCOL[c.autore]||'#666'}">${avatar(c.autore,26)}<div><small><b>${esc(c.autore)}</b> · ${esc(quando(c.t))}${c.mod?' · modificato':''}</small><p>${esc(c.testo)}</p>${FB&&c.uid===FB.uid?`<span class="comact"><button class="lnk" data-editcom="${esc(id)}|${esc(c.k)}">Modifica</button><button class="lnk" data-delcom="${esc(id)}|${esc(c.k)}">Elimina</button></span>`:''}</div></div>`).join(''):'<p class="muted">Ancora nessun commento: scrivete il primo.</p>'}
function formCom(id){return IO?`<form class="cform" data-cform="${esc(id)}"><textarea name="testo" maxlength="500" rows="2" placeholder="Scrivi un commento come ${esc(IO)}…" required></textarea><button class="btn pri" type="submit">Invia</button></form>`:`<button class="btn" data-login>Scegli il tuo nome per commentare</button>`}
function commenti(id,refresh){CMID=id;if(!refresh)segnaVisto(id);const s=$('#sheet'),box=s.querySelector('.sheet');
 if(refresh){const l=box.querySelector('.coml');if(l&&l.dataset.id===id){l.innerHTML=listaCom(id);const rb=box.querySelector(`.rbar[data-rid="${CSS.escape(id)}"]`);if(rb){const pe=Object.entries(PROP).map(([g,o])=>o[id]&&[g,o[id]]).find(Boolean);rb.outerHTML=pe?rbar(id,pe[1].voti,pe[0]+'|'+id):rbar(id,null,null)}}return}
 const x=IDX[id];if(x){scheda(x);return}
 const pe=Object.entries(PROP).map(([g,o])=>o[id]&&[g,o[id]]).find(Boolean);s.classList.add('on');box.innerHTML=`<h2>${esc(titoloDi(id))}</h2>${pe?rbar(id,pe[1].voti,pe[0]+'|'+id):rbar(id,null,null)}<div class="coml" data-id="${esc(id)}">${listaCom(id)}</div>${formCom(id)}<div class="acts"><button class="btn" data-chiudi>Chiudi</button></div>`}

/* ---------- suggerimenti (data/idee.json) ---------- */
const CAT={visita:'Da vedere',esperienza:'Esperienza',cibo:'Mangiare',shopping:'Shopping',evento:'Evento',notte:'Notte',gita:'Gita',partita:'Partita della Roma'};
const CATC={visita:'#2c3e8f',esperienza:'#7b45c4',cibo:'#d9480f',shopping:'#c03a6e',evento:'#b07800',notte:'#15171c',gita:'#13808a',partita:'#8e1b1b'};
const PASTO={pranzo:'Pranzo',cena:'Cena',spuntino:'Spuntino'};
const enc=encodeURIComponent;
const scoreIdea=x=>{const r=reaz(x.id);return r.su.length-r.giu.length};
function ideeDi(data,fascia,cibo){const gia=new Set(Object.values(PROP[data]||{}).map(p=>p.idea).filter(Boolean));
 return IDEE.filter(x=>x.giorni.includes(data)&&!chiusoIl(x,data)&&!gia.has(x.id)&&(fascia==null||x.fascia===fascia)&&(cibo==null||(x.cat==='cibo')===cibo)).sort((a,b)=>scoreIdea(b)-scoreIdea(a)||(b.top?1:0)-(a.top?1:0))}
const ilink=x=>({maps:`https://www.google.com/maps/search/?api=1&query=${enc(x.q+(x.lat!=null?'':''))}`,yt:`https://www.youtube.com/results?search_query=${enc(x.q+' #shorts')}`,tt:`https://www.tiktok.com/search?q=${enc(x.q)}`,
 gyg:`https://www.getyourguide.com/s/?q=${enc(x.q)}`,via:`https://www.viator.com/searchResults/all?text=${enc(x.q)}`,ta:`https://www.tripadvisor.com/Search?q=${enc(x.q)}`});
const badge=x=>`<span class="ibadge" style="--k:${CATC[x.cat]||'#555'}">${esc(CAT[x.cat]||x.cat)}${x.pasto?' · '+esc(PASTO[x.pasto]||x.pasto):''}</span>${x.top?'<span class="itop">Consigliata</span>':''}${x.prenota?'<span class="ipren">Da prenotare</span>':''}`;
const desDi=id=>Object.entries(LST).find(([k,v])=>v.lista==='desideri'&&v.idea===id);
const giorniIdea=x=>{const G=V.giorni.map((g,i)=>[g,i]).filter(([g])=>x.giorni.includes(g.data)&&!chiusoIl(x,g.data));return G.length?`<p class="igg">${G.length>4?`${G.length} giorni a ${esc(V.giorni[G[0][1]].citta||'')}: `:''}${G.slice(0,4).map(([g,i])=>`<a href="#g${i+1}" style="--c:${col(i)}">G${i+1} · ${esc(corto(g.data))}</a>`).join('')}${G.length>4?'…':''}</p>`:''};
function ideaMini(x){return`<article class="icard" style="--k:${CATC[x.cat]||'#555'}">${ph(x.img||x.wiki,420,'','',3,x.titolo)}<div class="ibd"><div>${badge(x)}</div><h4>${esc(x.titolo)}</h4><p class="iz">${esc(x.zona)}</p>${giorniIdea(x)}${x.alt?`<p class="ialt">${esc(x.alt)}</p>`:''}
 <p class="imeta"><span>${esc(x.prezzo)}</span>${x.durata?`<span>${esc(x.durata)}</span>`:''}</p><p class="isin">${esc(x.sintesi)}</p>${rbar(x.id)}<div class="acts"><button class="btn pri" data-idea="${esc(x.id)}">Apri la scheda</button>${x.lat!=null?`<button class="btn" data-ideamap="${esc(x.id)}">Mappa</button>`:''}</div></div></article>`}
function rigaIdee(lista,lab,extra=''){return lista.length?`<div class="alt"><div class="alab">${lab} <small>${lista.length}</small>${extra}</div><div class="ascroll">${lista.map(ideaMini).join('')}</div></div>`:''}
function scheda(x,dataSel){CMID=x.id;const s=$('#sheet');s.classList.add('on');const L=ilink(x);let g0=dataSel||(filter!=null&&x.giorni.includes(V.giorni[filter].data)?V.giorni[filter].data:x.giorni[0]);if(!dataSel&&chiusoIl(x,g0))g0=x.giorni.find(d=>!chiusoIl(x,d))||g0;
 const gia=x.giorni.map(d=>Object.values(PROP[d]||{}).find(p=>p.idea===x.id)&&d).filter(Boolean);
 const v=x.lat!=null?vicina(x.lat,x.lng):null;
 s.querySelector('.sheet').innerHTML=`<div class="isheet" style="--k:${CATC[x.cat]||'#555'}">${ph(x.img||x.wiki,900,'data-credit','',3,x.titolo)}<div>${badge(x)}</div><h2>${esc(x.titolo)}</h2><p class="iz">${esc(x.zona)}${v?` · stazione ${nomeSt(v.s)}, ${v.d<.15?'lì davanti':piedi(v.d)+' min a piedi'}`:''}</p>
 <dl class="igrid"><div><dt>Orari</dt><dd>${esc(x.orari)}</dd></div><div><dt>Prezzo</dt><dd>${esc(x.prezzo)}</dd></div>${x.durata?`<div><dt>Durata</dt><dd>${esc(x.durata)}</dd></div>`:''}<div><dt>Giorni adatti</dt><dd>${x.giorni.map(d=>chiusoIl(x,d)?`<s title="${esc(chiusoIl(x,d))}">${esc(corto(d))}</s>`:esc(corto(d))).join(', ')}</dd></div></dl>
 ${x.alt?`<p class="ialt">${esc(x.alt)}</p>`:''}<p>${esc(x.sintesi)}</p>${x.consiglio?`<div class="itip"><b>Consiglio:</b> ${esc(x.consiglio)}</div>`:''}${x.prenota?`<a class="btn pri ipbtn" href="${esc(x.prenota)}" target="_blank" rel="noopener">Prenota sul sito ufficiale</a>`:''}
 <div class="ilinks"><a href="${L.maps}" target="_blank" rel="noopener">Google Maps</a>${x.sito?`<a href="${esc(x.sito)}" target="_blank" rel="noopener">Sito</a>`:''}<a href="${L.yt}" target="_blank" rel="noopener">Video brevi</a><a href="${L.tt}" target="_blank" rel="noopener">TikTok</a><a href="${L.ta}" target="_blank" rel="noopener">Recensioni</a>${x.cat!=='cibo'?`<a href="${L.gyg}" target="_blank" rel="noopener">GetYourGuide</a><a href="${L.via}" target="_blank" rel="noopener">Viator</a>`:''}${x.lat!=null?`<a href="${arrivo(x,ME)}" target="_blank" rel="noopener">Come arrivo</a>`:''}</div>
 ${x.fonti?`<p class="ifonti">Fonti: ${esc(x.fonti)}. Prezzi e orari indicativi, verificati a novembre 2026.</p>`:''}${x.foto?`<p class="ifonti">Foto: <a href="${esc(x.foto.u)}" target="_blank" rel="noopener">${esc(x.foto.a||'Wikimedia Commons')}</a>${x.foto.l?', '+esc(x.foto.l):''}, via Wikimedia Commons.</p>`:''}
 ${rbar(x.id)}
 <div class="iprop">${gia.length?`<p>Già proposta per ${gia.map(d=>esc(corto(d))).join(', ')}: votatela nella giornata.</p>`:''}${IO?`<label>Proponi per<select data-ideagiorno>${x.giorni.map(d=>{const i=V.giorni.findIndex(g=>g.data===d);const c=chiusoIl(x,d);return`<option value="${d}" ${d===g0?'selected':''}>${i+1} · ${esc(corto(d))}${c?' · '+esc(c):''}</option>`}).join('')}</select></label><div class="iavv" data-iavv="${esc(x.id)}">${avvisoApertura(x,g0)}${incastro(x,g0,oraIdea(x))}</div><button class="btn pri" data-propidea="${esc(x.id)}">Proponi nel programma</button>${desDi(x.id)?'<span class="muted">Già nei desideri</span>':`<button class="btn" data-desidea="${esc(x.id)}">Salva nei desideri</button>`}`:''}</div>
 <h3 class="isec">Commenti</h3><div class="coml" data-id="${esc(x.id)}">${listaCom(x.id)}</div>${formCom(x.id)}
 <div class="acts"><button class="btn" data-chiudi>Chiudi</button></div></div>`;riempiFoto(s)}
async function proponiIdea(x,data){if(!IO){accesso();return}if(!FB){toast('Proposte non collegate: riprova tra poco');return}
 const o={autore:IO,uid:FB.uid,t:Date.now(),titolo:x.titolo.slice(0,120),luogo:x.zona.slice(0,120),nota:(x.sintesi+(x.prezzo?' Prezzo: '+x.prezzo+'.':'')).slice(0,600),fascia:x.fascia,idea:x.id,link:ilink(x).maps};
 if(x.lat!=null){o.lat=x.lat;o.lng=x.lng}
 try{await FB.Db.set(FB.Db.push(FB.ref('proposte/'+data)),o);const dz=desDi(x.id);if(dz)salva(`liste/${dz[0]}/fatto`,true).catch(()=>{});toast('Proposta pubblicata: ora si vota');$('#sheet').classList.remove('on');CMID=null}catch(err){toast('Non salvata: '+(err.code||err))}}

/* ---------- programma modificabile: sposta, togli, trascina, ottimizza ---------- */
let MOD={},LST={},SPU={},VIS={},DIA={},POSI={};
const minDi=o=>{const[a,b]=(o||'00:00').split(':').map(Number);return a*60+b};
const oraDi=m=>{m=Math.max(0,Math.min(23*60+55,Math.round(m/5)*5));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const FISSO=e=>e.fonte==='prenotato'||['volo','treno','hotel','bus','trasferimento'].includes(e.tipo);
function conMod(e,j){const m=MOD[rid(e)];if(!m)return{...e,d:j};const d=m.data?V.giorni.findIndex(g=>g.data===m.data):-1;return{...e,ora:m.ora||e.ora,d:d>=0?d:j,orig:j,mod:m,nascosto:!!m.nascosto}}
function grezze(){return V.giorni.flatMap((g,j)=>[...g.eventi.map(e=>conMod(e,j)),...propDi(g.data).filter(p=>p.ok).map(p=>conMod({...p,ora:p.ora||(FASCE.find(f=>f[0]===p.fascia)||FASCE[0])[2],fonte:'gruppo',tipo:'attivita',id:p.id},j))])}
function nascoste(i){return grezze().filter(e=>e.nascosto&&e.orig===i)}
function modifica(e){if(!IO){accesso();return}CMID=null;const s=$('#sheet');s.classList.add('on');const k=rid(e);
 s.querySelector('.sheet').innerHTML=`<form id="mform" data-rid="${esc(k)}" data-ora0="${esc(e.ora||'')}"><h2>Sposta o togli</h2><p class="lead">${esc(e.titolo)}</p>
 <div class="row2b"><label>Giorno<select name="data">${V.giorni.map((g,i)=>`<option value="${g.data}" ${i===e.d?'selected':''}>${i+1} · ${esc(corto(g.data))} · ${esc(g.titolo)}</option>`).join('')}</select></label>
 <label>Ora<input type="time" name="ora" value="${esc(e.ora||'')}" step="300" required></label></div>
 ${FISSO(e)?'<p class="itip">È una prenotazione o uno spostamento già fissato: cambiate l\'orario solo se è cambiato davvero.</p>':''}
 <div class="acts"><button class="btn pri" type="submit">Salva per tutti</button>${e.mod?'<button class="btn" type="button" data-modreset>Torna come prima</button>':''}<button class="btn" type="button" data-modtogli>Togli dal programma</button><button class="btn" type="button" data-chiudi>Annulla</button></div>
 <p class="muted" style="font-size:12.5px">La modifica vale per tutti i viaggiatori. Le tappe tolte restano in fondo alla giornata e si rimettono con un tocco.</p></form>`}
async function salvaMod(k,o){try{await salva('modifiche/'+k,o?{...o,autore:IO,t:Date.now()}:null);toast(o?(o.nascosto?'Tappa tolta dal programma':'Programma aggiornato'):'Tappa rimessa come prima')}catch(err){toast('Non salvato: '+(err.code||err))}}
/* trascinamento dentro la giornata: si prende la maniglia e si lascia tra due tappe */
let DR=null;
function initDrag(){const v=$('#view');
 v.addEventListener('pointerdown',e=>{const h=e.target.closest('.drag');if(!h||!IO)return;const card=h.closest('.stop');if(!card)return;e.preventDefault();
  const list=[...v.querySelectorAll('.stop[data-rid]')].filter(c=>c.dataset.day===card.dataset.day);const t0=card.getBoundingClientRect().top;v.classList.add('dragmode');const t1=card.getBoundingClientRect().top;$('#side').scrollTop+=t1-t0;window.scrollBy(0,t1-t0);
  DR={card,list,y0:card.getBoundingClientRect().top+15,pid:e.pointerId};card.classList.add('dragging');h.setPointerCapture(e.pointerId);
  DR.auto=setInterval(()=>{if(!DR||DR.y==null)return;const g=DR.y<90?-12:DR.y>innerHeight-110?12:0;if(g){$('#side').scrollBy(0,g);window.scrollBy(0,g)}},30)});
 v.addEventListener('pointermove',e=>{if(!DR)return;DR.y=e.clientY;const dy=e.clientY-DR.card.getBoundingClientRect().top+(parseFloat((DR.card.style.transform.match(/-?[\d.]+/)||[0])[0])||0)-15;DR.card.style.transform=`translateY(${dy}px)`;const y=e.clientY;
  DR.list.forEach(c=>c.classList.remove('drop-before','drop-after'));const altri=DR.list.filter(c=>c!==DR.card);let dopo=null;
  for(const c of altri){const r=c.getBoundingClientRect();if(y<r.top+r.height/2){dopo=c;break}}DR.target=dopo;if(dopo)dopo.classList.add('drop-before');else if(altri.length)altri.at(-1).classList.add('drop-after')});
 const fine=async()=>{if(!DR)return;const{card,list,target}=DR;clearInterval(DR.auto);DR=null;v.classList.remove('dragmode');card.style.transform='';card.classList.remove('dragging');list.forEach(c=>c.classList.remove('drop-before','drop-after'));
  const altri=list.filter(c=>c!==card),idx=target?altri.indexOf(target):altri.length,prima=altri[idx-1],dopo=altri[idx];
  const vecchio=list.indexOf(card),nuovo=target?list.indexOf(target)-(list.indexOf(target)>vecchio?1:0):list.length-1;if(nuovo===vecchio)return;
  const a=prima?minDi(prima.dataset.ora):null,b=dopo?minDi(dopo.dataset.ora):null;let m=a!=null&&b!=null?(a+b)/2:a!=null?a+60:b-60;
  if(a!=null&&b!=null&&b-a<10)m=a+5;const ora=oraDi(m);await salvaMod(card.dataset.rid,{ora})};
 v.addEventListener('pointerup',fine);v.addEventListener('pointercancel',fine)}
/* ordine con meno strada: permuta le tappe libere e rimette gli orari nello stesso ordine */
function ottimizza(i){const T=tappe(i),lib=T.filter(e=>e.lat!=null&&!FISSO(e));if(lib.length<3){toast('Servono almeno 3 tappe libere con la posizione');return}
 const idx0=T.indexOf(lib[0]),idxN=T.indexOf(lib.at(-1));let start=null;for(let k=idx0-1;k>=0;k--)if(T[k].lat!=null){start=T[k];break}
 if(!start){const h=hotelPrima(i-1,'99');if(h)start=h}let end=null;for(let k=idxN+1;k<T.length;k++)if(T[k].lat!=null){end=T[k];break}
 const D=(a,b)=>km(a.lat,a.lng,b.lat,b.lng),costo=o=>{let s=0,p=start;o.forEach(e=>{if(p)s+=D(p,e);p=e});if(end)s+=D(p,end);return s};
 let best=lib.slice(),bc=costo(best);const c0=bc;
 if(lib.length<=8){const perm=(arr,l=0)=>{if(l===arr.length){const c=costo(arr);if(c<bc-1e-9){bc=c;best=arr.slice()}return}for(let k=l;k<arr.length;k++){[arr[l],arr[k]]=[arr[k],arr[l]];perm(arr,l+1);[arr[l],arr[k]]=[arr[k],arr[l]]}};perm(lib.slice())}
 if(bc>=c0-.05){toast('L\'ordine attuale è già quello con meno strada');return}
 const ore=lib.map(e=>e.ora).sort(),nuovo=best.map((e,k)=>({e,ora:ore[k]}));CMID=null;const s=$('#sheet');s.classList.add('on');
 s.querySelector('.sheet').innerHTML=`<h2>Ordine con meno strada</h2><p class="lead">Giorno ${i+1}: ${c0.toFixed(1)} km in linea d'aria tra le tappe libere, con questo ordine ${bc.toFixed(1)} km. Gli orari restano gli stessi, cambia chi va prima.</p>
 <ol class="olist">${nuovo.map(x=>`<li><b>${esc(x.ora)}</b> ${esc(x.e.titolo)}${x.e.ora!==x.ora?` <small>(era alle ${esc(x.e.ora)})</small>`:''}</li>`).join('')}</ol>
 <p class="muted" style="font-size:12.5px">Prenotazioni, treni e alberghi non si muovono. Controllate gli orari di apertura prima di applicare.</p>
 <div class="acts"><button class="btn pri" data-ottapplica="${i}">Applica per tutti</button><button class="btn" data-chiudi>Annulla</button></div>`;ottimizza.nuovo=nuovo}

/* ---------- liste condivise ---------- */
let PT=store.get('bij:ptab','tabellone');
/* ---------- tassista, voti, sondaggio, meteo, oggi, senza rete ---------- */
const SOGLIA=4;
function quorum(p){if(p.ok)return'';const r=reaz(p.id,p.voti),hanno=new Set([...r.su,...r.giu]),manca=V.viaggio.viaggiatori.filter(n=>!hanno.has(n)),pronta=r.su.length>=SOGLIA&&!r.giu.length;
 return`<div class="quorum ${pronta?'pronta':''}">${pronta?`<b>Approvata dal gruppo</b> (${r.su.length} sì): si può mettere nel programma.`:`Servono ${SOGLIA} ${ico('su',14)} e nessun ${ico('giu',14)} per entrare nel programma: ${r.su.length}/${SOGLIA}.`}${manca.length?` <span>Manca il voto di ${manca.map(esc).join(', ')}.</span>`:''}</div>`}
function votiBox(){if(!IO)return'';const L=V.giorni.flatMap(g=>propDi(g.data)).filter(p=>!p.ok),mie=L.filter(p=>{const r=reaz(p.id,p.voti);return!r.su.includes(IO)&&!r.giu.includes(IO)}),pronte=L.filter(p=>{const r=reaz(p.id,p.voti);return r.su.length>=SOGLIA&&!r.giu.length});
 if(!mie.length&&!pronte.length)return'';return`<div class="todo">${mie.length?`<a href="#piano" data-ptab="tabellone"><b>${mie.length}</b> ${mie.length===1?'proposta aspetta':'proposte aspettano'} il tuo voto</a>`:''}${pronte.length?`<a href="#g${pronte[0].d+1}"><b>${pronte.length}</b> ${pronte.length===1?'approvata, da mettere':'approvate, da mettere'} nel programma</a>`:''}</div>`}
function sondaggio(g,i){if(!g.decidere)return'';const L=propDi(g.data).filter(p=>!p.ok),ent=g.decidere.entro,gg=diff(adesso(fusoOra()).data,ent);
 return`<div class="sond"><b>Da decidere entro il ${esc(corto(ent))}${gg>=0?` (tra ${gg} ${gg===1?'giorno':'giorni'})`:' (scaduto)'}: ${esc(g.decidere.cosa||'')}</b>${L.length?`<ol>${L.map(p=>{const r=reaz(p.id,p.voti);return`<li><a href="#" data-propsheet="${esc(p.data)}|${esc(p.id)}">${esc(p.titolo)}</a> · ${r.su.length} ${ico('su',14)}${r.giu.length?` ${r.giu.length} ${ico('giu',14)}`:''}</li>`}).join('')}</ol><small>Vince la più votata con almeno ${SOGLIA} ${ico('su',13)}</small>`:`<p>Ancora nessuna proposta: usate «+ Proponi» qui sotto.</p>`}</div>`}
const JAN={};async function nomeJa(e){if(e.ja)return e.ja;const w=e.wiki||(e.idea&&IDX[e.idea]?.wiki);if(!w)return null;if(JAN[w]!==undefined)return JAN[w];const c=store.get('bij:ja:'+w,undefined);if(c!==undefined)return JAN[w]=c;
 try{const j=await(await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=langlinks&lllang=ja&redirects=1&titles=${encodeURIComponent(w)}`)).json();const P=Object.values(j.query.pages)[0],t=P.langlinks&&P.langlinks[0]&&P.langlinks[0]['*'];JAN[w]=t?{nome:t}:null;store.set('bij:ja:'+w,JAN[w]);return JAN[w]}catch(e){return null}}
async function tassista(e){const s=$('#sheet'),box=s.querySelector('.sheet');s.classList.add('on');
 const dis=ja=>{box.innerHTML=`<div class="taxi"><p class="muted">Mostrate questo schermo al tassista</p><div class="tj">${ja?esc(ja.nome):esc(e.luogo||e.titolo)}</div>${ja&&ja.indirizzo?`<div class="ta">${esc(ja.indirizzo)}</div>`:''}<div class="tp">ここへ行ってください。</div><p class="muted">«Mi porti qui, per favore.» ${ja?'':'Nome giapponese non trovato: mostrate anche la mappa.'}</p><p><b>${esc(e.titolo)}</b>${e.indirizzo?`<br><small>${esc(e.indirizzo)}</small>`:''}</p><div class="acts"><a class="btn pri" href="${gmap(e)}" target="_blank" rel="noopener">Mostra sulla mappa</a><button class="btn" data-chiudi>Chiudi</button></div></div>`};
 dis(e.ja||null);if(!e.ja){const ja=await nomeJa(e);if(ja&&s.classList.contains('on'))dis(ja)}}
let METEO=store.get('bij:meteo',null);
const CITTA={Tokyo:[35.69,139.70],Kyoto:[35.01,135.77],Terme:[35.02,135.51]};
async function caricaMeteo(){if(METEO&&Date.now()-METEO.t<3*36e5)return;const out={t:Date.now()};let ok=0;
 for(const[c,[la,lo]]of Object.entries(CITTA))try{const j=await(await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=16`)).json();out[c]={};j.daily.time.forEach((d,k)=>out[c][d]=[j.daily.weathercode[k],Math.round(j.daily.temperature_2m_max[k]),Math.round(j.daily.temperature_2m_min[k]),j.daily.precipitation_probability_max[k]]);ok++}catch(e){}
 if(!ok)return;METEO=out;store.set('bij:meteo',METEO);aggiorna()}
const WICO=c=>ico(c<=1?'sole':c<=2?'sole_nuvola':c<=3?'nuvola':c<=48?'nebbia':c<=67?'pioggia':c<=77?'neve':c<=82?'pioggia':'temporale',16);
function meteoRiga(g){const z=g.zona==='Terme'?'Terme':g.zona==='Kyoto'?'Kyoto':'Tokyo',m=METEO&&METEO[z]&&METEO[z][g.data];if(!m)return'';const[c,mx,mn,pp]=m;
 return`<div class="meteo">${WICO(c)} <b>${mx}°</b> / ${mn}° · pioggia ${pp??'?'}%${pp>=60?' · <b>portate l\'ombrello</b>':''}</div>`}
const docOggi=g=>{const L=GRU?docs().filter(d=>d.data===g.data&&mio(d)&&(!d.fisso||d.per.includes(IO))):[];return L.length?`<div class="odoc">${L.map(d=>`<button data-doc="${esc(d.id)}">${ico(DTIPI[d.tipo]?.[1]||'foglio',18)}<span>${esc(d.titolo)}${d.fisso?`<small>Carrozza ${esc(d.carrozza)}, posto ${esc(d.posto)}</small>`:''}</span><em>Apri</em></button>`).join('')}</div>`:''};
function oggiCard(){const st=stato();if(st.fase!=='durante'||st.i<0)return'';const now=adesso(fusoOra()),T=tappe(st.i).filter(e=>/^\d\d:\d\d$/.test(e.ora||'')),nx=T.find(e=>e.ora>=now.ora),pr=[...T].reverse().find(e=>e.ora<now.ora),g=V.giorni[st.i];
 const tra=nx?minDi(nx.ora)-minDi(now.ora):0,B=biglietti().filter(o=>o.data===g.data&&o.stato==='fare');
 return`<div class="oggi"><small>Oggi · giorno ${st.i+1}, ${esc(corto(g.data))} · ore ${esc(now.ora)}</small>${meteoRiga(g)}${nx?`<h3>Prossima: ${esc(nx.titolo)}</h3><p>alle ${esc(nx.ora)}${tra>0?` · tra ${tra>=60?Math.floor(tra/60)+' h '+(tra%60)+' min':tra+' min'}`:''}</p>${pr&&pr.lat!=null&&nx.lat!=null?legHTML(pr,nx):''}<div class="acts">${nx.lat!=null&&nx.lng>120?`<button class="btn pri" data-va="${nx.lat},${nx.lng}|${esc(nx.titolo)}">Come arrivo</button>`:`<a class="btn pri" href="${arrivo(nx,ME)}" target="_blank" rel="noopener">Come arrivo</a>`}${nx.lat!=null?`<button class="btn" data-taxi="${esc(nx.id)}">${ico('taxi')} Al tassista</button>`:''}<a class="btn" href="#g${st.i+1}">La giornata</a></div>`:`<h3>Giornata finita</h3><p>${/volo/i.test(g.pernotto||'')?'La notte è in volo.':g.pernotto?'Si dorme a '+esc(g.pernotto)+'.':'Buon rientro.'}</p>`}${docOggi(g)}${B.length?`<div class="alert"><b>Da prenotare oggi:</b> ${B.map(o=>esc(o.testo)).join(', ')}</div>`:''}</div>`}
function tileXY(lat,lng,z){const n=2**z,x=Math.floor((lng+180)/360*n),r=lat*Math.PI/180,y=Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n);return[x,y]}
async function scaricaViaggio(btn){const out=$('#offst'),U=new Set(['index.html','app.js','spese.js','scontrini.js','cifra.js','scene.js','data/viaggio.json','data/idee.json','data/stazioni.json']);
 IDEE.forEach(x=>x.img&&U.add(x.img));out.textContent='Preparo l\'elenco…';btn.disabled=true;
 const W=[...new Set([...IDEE.filter(x=>!x.img).map(x=>x.wiki),...V.giorni.flatMap(g=>g.eventi.map(e=>e.wiki)),...V.giorni.map(g=>g.cover)].filter(Boolean))];
 for(const w of W){const v=await foto(w);if(v){U.add(big(v.src,420));U.add(big(v.src,600));U.add(big(v.src,1200))}}
 for(const k of new Set([stilePer(false),stilePer(true)]))(await scortaStile(k)).forEach(u=>U.add(u));
 let tpl=null;try{const S=map&&map.getStyle().sources,id=S&&Object.keys(S).find(k=>S[k].type==='vector');tpl=id&&map.getSource(id).tiles&&map.getSource(id).tiles[0]}catch(e){}
 if(tpl){const P=V.giorni.flatMap((g,i)=>tappe(i)).filter(e=>e.lat!=null);for(const e of P)for(let z=12;z<=15;z++){const[x,y]=tileXY(e.lat,e.lng,z),r=z>=15?1:0;for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++)U.add(tpl.replace('{z}',z).replace('{x}',x+dx).replace('{y}',y+dy))}
  for(const[la,lo]of Object.values(CITTA))for(let z=8;z<=11;z++){const[x,y]=tileXY(la,lo,z);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)U.add(tpl.replace('{z}',z).replace('{x}',x+dx).replace('{y}',y+dy))}}
 const L=[...U];let ko=0;
 for(let a=0;a<L.length;a+=6){await Promise.all(L.slice(a,a+6).map(u=>fetch(u).then(r=>{if(!r.ok)ko++}).catch(()=>{ko++})));out.textContent=`Scaricati ${Math.min(L.length,a+6)} di ${L.length}…`}
 store.set('bij:offline',Date.now());out.textContent=`Pronto: ${L.length-ko} file salvati sul telefono${tpl?'':' (aprite prima la Mappa una volta, così si salvano anche le mappe)'}.`;btn.disabled=false}
const LISTE=[['tabellone','Tabellone'],['idee','Suggerimenti'],['posti','Posti segnalati'],['desideri','Desideri'],['prenotare','Biglietti'],['prima','Prima di partire'],['valigia','Valigia']];
const GRUPPI=[['Programma',['tabellone']],['Idee',['idee','posti','desideri']],['Biglietti',['prenotare']],['Liste',['prima','valigia']]];
const voci=l=>Object.entries(LST).filter(([k,v])=>v.lista===l).map(([k,v])=>({...v,k})).sort((a,b)=>(a.fatto?1:0)-(b.fatto?1:0)||(a.t-b.t));
const chiSel=(k,chi)=>`<select class="chi-sel" data-chi="${esc(k)}" aria-label="Chi se ne occupa"><option value="">Chi?</option>${V.viaggio.viaggiatori.map(n=>`<option ${n===chi?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
function rigaCheck({k,testo,nota,link,fatto,chi,autore,man,extra=''}){return`<li class="lv ${fatto?'ok':''}"><label class="lchk"><input type="checkbox" data-${man?'lfatto':'sfatto'}="${esc(k)}" ${fatto?'checked':''}><span><b>${esc(testo)}</b>${nota?`<small>${esc(nota)}</small>`:''}</span></label>
 <div class="lrow">${chiSel((man?'L|':'S|')+k,chi)}${link?`<a class="btn sm pri" href="${esc(link)}" target="_blank" rel="noopener">${/^tel:/.test(link)?'Chiama':'Prenota sul sito'}</a>`:''}${extra}${man&&autore?`<span class="lby">${avatar(autore,18)}</span><button class="lnk" data-ldel="${esc(k)}">Togli</button>`:''}</div></li>`}
function formLista(l,ph){return IO?`<form class="lform" data-lform="${l}"><input name="testo" maxlength="160" placeholder="${esc(ph)}" required><input name="link" type="url" placeholder="Link (facoltativo)"><button class="btn pri" type="submit">Aggiungi</button></form>`:'<button class="btn" data-login>Scegli il tuo nome per aggiungere</button>'}
/* biglietti e prenotazioni: lista che si aggiorna da sola dal programma, dalle proposte e dai desideri */
const piuGiorni=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
function biglietti(){const out=[],visti=new Set(),di=d=>V.giorni.findIndex(g=>g.data===d);
 (V.daPrenotare||[]).forEach(x=>{let r=null,ora='';if(x.data&&x.tappa){const i=di(x.data),e=i>=0&&tappe(i).find(e=>e.titolo.includes(x.tappa));if(e){r=rid(e);ora=e.ora||''}}
  out.push({k:'pr-'+x.id,testo:x.testo,nota:x.nota,link:x.link,data:x.data||null,ora,entro:x.entro||null,prezzo:x.prezzo||'',rid:r,fonte:'programma'})});
 V.giorni.forEach(g=>Object.entries(PROP[g.data]||{}).forEach(([id,p])=>{const x=p.idea&&IDX[p.idea];if(!x||!x.prenota||visti.has(x.id+g.data))return;visti.add(x.id+g.data);
  out.push({k:'pp-'+id,testo:x.titolo,nota:x.consiglio||'',link:x.prenota,data:g.data,ora:p.ora||'',entro:piuGiorni(g.data,-7),prezzo:x.prezzo||'',rid:id,fonte:p.ok?'programma':'proposta',autore:p.autore})}));
 Object.entries(LST).filter(([k,v])=>v.lista==='desideri'&&v.idea&&IDX[v.idea]?.prenota).forEach(([k,v])=>{const x=IDX[v.idea];out.push({k:'pd-'+k,testo:x.titolo,nota:'Nei desideri di '+v.autore+'. '+(x.consiglio||''),link:x.prenota,data:null,entro:null,prezzo:x.prezzo||'',fonte:'desiderio'})});
 return out.map(o=>{const S=SPU[o.k]||{};return{...o,stato:S.stato||(S.fatto?'fatto':'fare'),chi:S.chi||'',codice:S.codice||''}})}
const daPrenotare=biglietti;
const BST={fare:'Da fare',fatto:'Prenotato',pagato:'Pagato',no:'Non serve'};
function urgenza(o){if(o.stato!=='fare'||o.fonte!=='programma')return 9999;if(!o.entro)return 999;return diff(adesso(fusoOra()).data,o.entro)}
function bigliettoDi(r){return r&&biglietti().find(o=>o.rid===r&&o.fonte==='programma')}
const bollino=o=>o?`<span class="bgb ${o.stato}">${o.stato==='fare'?'da prenotare':o.stato==='no'?'non serve':BST[o.stato].charAt(0).toUpperCase()+BST[o.stato].slice(1).toLowerCase()}</span>`:'';
function rigaBiglietto(o){const g=o.data?di0(o.data):-1,u=urgenza(o),scad=o.stato==='fare'&&o.fonte==='programma'?(o.entro?(u<0?`<b class="neg">scaduta da ${-u} gg</b>`:u<=7?`<b class="neg">entro ${esc(corto(o.entro))} · tra ${u} gg</b>`:`entro ${esc(corto(o.entro))}`):'il prima possibile'):'';
 return`<li class="lv bg st-${o.stato}" id="b-${esc(o.k)}"><div class="bgh"><b>${esc(o.testo)}</b>${o.fonte!=='programma'?`<span class="bgf">${o.fonte==='proposta'?'proposta di '+esc(o.autore||''):'desiderio'} · da valutare</span>`:''}</div>
 <small class="bgm">${g>=0?`<a href="#g${g+1}" class="gc" style="--c:${col(g)}">G${g+1} · ${esc(corto(o.data))}${o.ora?', '+esc(o.ora):''}</a>`:''}${o.prezzo?`<span>${esc(o.prezzo)}</span>`:''}${scad?`<span>${scad}</span>`:''}</small>${o.nota?`<small>${esc(o.nota)}</small>`:''}
 <div class="seg3" role="group" aria-label="Stato">${['fare','fatto','pagato'].map(k=>`<button data-bst="${esc(o.k)}|${k}" aria-pressed="${o.stato===k}">${BST[k]}</button>`).join('')}</div>
 ${o.stato==='fatto'||o.stato==='pagato'?`<input class="bcod" data-bcod="${esc(o.k)}" value="${esc(o.codice)}" maxlength="300" placeholder="Codice o link della conferma">`:''}
 <div class="lrow">${chiSel('S|'+o.k,o.chi)}${o.link?`<a class="btn sm pri" href="${esc(o.link)}" target="_blank" rel="noopener">${/^tel:/.test(o.link)?'Chiama':'Prenota sul sito'}</a>`:''}<button class="lnk" data-bst="${esc(o.k)}|${o.stato==='no'?'fare':'no'}">${o.stato==='no'?'Rimetti':'Non serve'}</button></div></li>`}
const di0=d=>V.giorni.findIndex(g=>g.data===d);
function vBiglietti(){const B=biglietti(),M=voci('prenotare'),solo=store.get('bij:bmie',false)&&IO;
 const L=B.filter(o=>!solo||o.chi===IO),aperte=L.filter(o=>o.stato==='fare'&&o.fonte==='programma'),urg=aperte.filter(o=>urgenza(o)<=7);
 const ord=(a,b)=>urgenza(a)-urgenza(b)||(a.data||'9').localeCompare(b.data||'9');
 const A=L.filter(o=>o.stato==='fare'&&o.fonte==='programma').sort(ord),V2=L.filter(o=>o.stato==='fare'&&o.fonte!=='programma'),F=L.filter(o=>o.stato==='fatto'||o.stato==='pagato').sort(ord),N=L.filter(o=>o.stato==='no');
 return`<p class="lead">Si aggiorna da sola: quando il gruppo mette nel programma qualcosa che va prenotato, il biglietto compare qui; se lo togliete, sparisce. Per ognuno: entro quando, chi se ne occupa, e lo stato da fare → prenotato → pagato.</p>
 <div class="cassa-top"><div class="${aperte.length?'neg':'pos'}"><small>Da prenotare</small><b>${aperte.length}</b></div><div class="${urg.length?'neg':''}"><small>In scadenza (7 giorni)</small><b>${urg.length}</b></div></div>
 ${IO?`<label class="lchk" style="margin:4px 0 8px"><input type="checkbox" data-bmie ${solo?'checked':''}> <span>Solo quelli di ${esc(IO)}</span></label>`:''}
 <ul class="lvlist">${A.map(rigaBiglietto).join('')}</ul>
 ${V2.length?`<h3 class="sec">Da valutare</h3><p class="muted">Suggerimenti proposti o nei desideri che richiedono un biglietto: diventano "da fare" quando entrano nel programma.</p><ul class="lvlist">${V2.map(rigaBiglietto).join('')}</ul>`:''}
 <h3 class="sec">Aggiunti a mano</h3><ul class="lvlist">${M.map(v=>rigaCheck({...v,man:true})).join('')}</ul>${formLista('prenotare','Altra cosa da prenotare')}
 ${F.length?`<details class="tolte" open><summary>${F.length} già prenotati o pagati</summary><ul class="lvlist">${F.map(rigaBiglietto).join('')}</ul></details>`:''}
 ${N.length?`<details class="tolte"><summary>${N.length} segnati "non serve"</summary><ul class="lvlist">${N.map(rigaBiglietto).join('')}</ul></details>`:''}`}
/* posti segnalati: ristoranti e locali senza giorno; l'app dice quando ci stanno bene */
function giorniVicini(v){if(v.lat==null)return[];return V.giorni.map((g,i)=>{if(g.zona==='Roma')return null;const T=tappe(i).filter(e=>e.lat!=null);if(!T.length)return null;
 const d=Math.min(...T.map(e=>km(v.lat,v.lng,e.lat,e.lng)));return{i,g,d}}).filter(x=>x&&x.d<=2.5).sort((a,b)=>a.d-b.d)}
const distTxt=d=>d<1?Math.round(d*10)*100+' m':d.toFixed(1).replace('.',',')+' km';
function vPosti(){const L=voci('posti');
 return`<p class="lead">Ristoranti e locali consigliati da amici, video o recensioni, senza ancora un giorno. Incollate il link e due righe: l'app trova il posto e vi dice in quali giornate siete lì vicino. Da qui si propone con un tocco.</p>
 ${IO?`<form class="pform" data-pform><input name="testo" maxlength="160" placeholder="Nome del posto (es. Uobei Shibuya)" required><input name="dove" maxlength="80" placeholder="Zona o città (es. Shibuya, Tokyo)"><input name="link" type="url" placeholder="Link Google Maps, Instagram o TikTok (facoltativo)"><textarea name="nota" maxlength="600" rows="2" placeholder="Perché: cosa si mangia, quanto si spende, chi lo consiglia"></textarea><button class="btn pri" type="submit">Segnala il posto</button></form>`:'<button class="btn" data-login>Scegli il tuo nome per segnalare un posto</button>'}
 <ul class="lvlist">${L.map(v=>{const G=giorniVicini(v),best=G[0]?G[0].g.data:V.giorni[1].data;
  return`<li class="lv posto ${v.fatto?'ok':''}"><div class="bgh"><b>${esc(v.testo)}</b><span class="lby">${avatar(v.autore,18)} ${esc(v.autore)}</span></div>${v.nota?`<small>${esc(v.nota)}</small>`:''}
  ${v.lat==null?`<small class="neg">Posizione non trovata: <button class="lnk" data-pfix="${esc(v.k)}">cerca con un altro nome</button></small>`:G.length?`<div class="igg">${G.slice(0,4).map(x=>`<a href="#g${x.i+1}" style="--c:${col(x.i)}">G${x.i+1} · ${esc(corto(x.g.data))} · ${distTxt(x.d)}</a>`).join('')}</div>`:'<small>Lontano dalle tappe in programma: va messo in una giornata apposta.</small>'}
  ${v.fatto?`<small>${ico('check',14)} Già proposto</small>`:''}
  <div class="lrow">${v.link?`<a class="btn sm" href="${esc(v.link)}" target="_blank" rel="noopener">Apri il link</a>`:''}${v.lat!=null?`<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}" target="_blank" rel="noopener">Mappa</a>`:''}
  ${IO?`<select data-pgiorno="${esc(v.k)}" aria-label="Giorno">${V.giorni.map((g,i)=>g.zona==='Roma'?'':`<option value="${g.data}" ${g.data===best?'selected':''}>G${i+1} · ${esc(corto(g.data))}</option>`).join('')}</select><select data-pfascia="${esc(v.k)}" aria-label="Momento">${FASCE.map(([k,n])=>`<option value="${k}" ${k==='sera'?'selected':''}>${n}</option>`).join('')}</select><button class="btn sm pri" data-pprop="${esc(v.k)}">Proponi</button>`:''}
  ${FB&&v.uid===FB.uid?`<button class="lnk" data-ldel="${esc(v.k)}">Togli</button>`:''}</div></li>`}).join('')||'<li class="muted">Ancora nessun posto: segnalate il primo.</li>'}</ul>`}
function coordDaLink(l){const m=(l||'').match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||(l||'').match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);return m?{lat:+m[1],lng:+m[2]}:null}
async function trovaPosto(q){q=(q||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/\b(discoteca|ristorante|locale|bar di|club di)\b/ig,'').trim();try{const r=await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5&lat=35.68&lon=139.76`);const j=await r.json();const f=j.features.find(f=>(f.properties.country||'').match(/Japan|日本|Giappone/))||null;return f?{lat:f.geometry.coordinates[1],lng:f.geometry.coordinates[0]}:null}catch(e){return null}}
async function proponiPosto(k,data,fascia){const v=LST[k];if(!v||!IO||!FB)return;const o={autore:IO,uid:FB.uid,t:Date.now(),titolo:v.testo.slice(0,120),luogo:v.testo.slice(0,120),nota:((v.nota||'')+` (segnalato da ${v.autore})`).slice(0,600),fascia};
 if(v.link)o.link=v.link;if(v.lat!=null){o.lat=v.lat;o.lng=v.lng}
 try{await FB.Db.set(FB.Db.push(FB.ref('proposte/'+data)),o);await salva(`liste/${k}/fatto`,true);toast('Proposta pubblicata per il '+corto(data))}catch(err){toast('Non salvata: '+(err.code||err))}}
let IF=store.get('bij:if',{cat:'',g:'',n:24});
function vCatalogo(){const L=IDEE.filter(x=>(!IF.cat||x.cat===IF.cat)&&(IF.g===''||x.giorni.includes(V.giorni[+IF.g]?.data))).sort((a,b)=>scoreIdea(b)-scoreIdea(a)||(b.top?1:0)-(a.top?1:0));
 const cats=[...new Set(IDEE.map(x=>x.cat))];
 return`<p class="lead">Tutti i ${IDEE.length} suggerimenti presi da guide, recensioni e tour, ognuno con la sua scheda. Sotto ogni scheda trovate i giorni in cui ci sta bene: toccate il giorno per vederlo nel programma, o aprite la scheda per proporlo al gruppo.</p>
 <div class="ifilt"><select data-if="g" aria-label="Giorno"><option value="">Tutti i giorni</option>${V.giorni.map((g,i)=>`<option value="${i}" ${String(IF.g)===String(i)?'selected':''}>G${i+1} · ${esc(corto(g.data))} · ${esc(g.citta||'')}</option>`).join('')}</select></div>
 <div class="cats" role="group" aria-label="Tipo">${[['','Tutti'],...cats.map(c=>[c,CAT[c]||c])].map(([k,n])=>`<button class="chipc" data-ifcat="${k}" aria-pressed="${IF.cat===k}">${esc(n)}</button>`).join('')}</div>
 <p class="muted">${L.length} ${L.length===1?'suggerimento':'suggerimenti'}</p><div class="igrid">${L.slice(0,IF.n).map(ideaMini).join('')}</div>${L.length>IF.n?`<button class="btn big" data-ifpiu>Mostra altri ${Math.min(24,L.length-IF.n)}</button>`:''}`}
function vListe(){const nB=biglietti().filter(o=>o.stato==='fare'&&o.fonte==='programma').length,G=GRUPPI.find(([,ks])=>ks.includes(PT))||GRUPPI[0],nome=k=>(LISTE.find(x=>x[0]===k)||[,k])[1];
 const tabs=`<div class="ptabs" role="tablist">${GRUPPI.map(([n,ks])=>`<button role="tab" aria-selected="${G[0]===n}" data-ptab="${ks.includes(PT)?PT:ks[0]}">${n}${n==='Biglietti'&&nB?` <small class="bgn">${nB}</small>`:''}${n==='Idee'&&voci('desideri').length?` <small>${voci('desideri').length}</small>`:''}</button>`).join('')}</div>${G[1].length>1?`<div class="psub" role="tablist">${G[1].map(k=>`<button role="tab" aria-selected="${PT===k}" data-ptab="${k}">${nome(k)}</button>`).join('')}</div>`:''}`;
 if(PT==='idee')return tabs+vCatalogo();
 if(PT==='posti')return tabs+vPosti();
 if(PT==='desideri'){const L=voci('desideri');return tabs+`<p class="lead">Cose da fare "prima o poi", senza ancora un giorno. Votatele e, quando c'è posto, mettetele in una giornata.</p>${formLista('desideri','Es. vedere una partita di baseball, provare il fugu…')}
  <ul class="lvlist">${L.length?L.map(v=>{const x=v.idea&&IDX[v.idea];return`<li class="lv des ${v.fatto?'ok':''}" style="--p:${PCOL[v.autore]||'#666'}">${x?ph(x.img||x.wiki,300,'class="lph"','',3,x.titolo):''}<div class="ldes"><b>${esc(v.testo)}</b>${v.nota?`<small>${esc(v.nota)}</small>`:''}<span class="lby">${avatar(v.autore,18)} ${esc(v.autore)}${v.fatto?' · già messo in un giorno':''}</span>${rbar(v.k)}
   <div class="acts">${x?`<button class="btn sm" data-idea="${esc(x.id)}">Scheda</button>`:''}${v.link?`<a class="btn sm" href="${esc(v.link)}" target="_blank" rel="noopener">Link</a>`:''}<button class="btn sm pri" data-lgiorno="${esc(v.k)}">Mettilo in un giorno</button><button class="lnk" data-ldel="${esc(v.k)}">Togli</button></div></div></li>`}).join(''):'<li class="muted">Ancora vuota. Dalle schede dei suggerimenti c\'è il tasto «Salva nei desideri».</li>'}</ul>`}
 if(PT==='prenotare')return tabs+vBiglietti();
 if(PT==='prima'){const M=voci('prima');return tabs+`<p class="lead">Le cose da sistemare prima del 26 dicembre: le spunte sono condivise.</p><ul class="lvlist">${V.prepartenza.map((t,i)=>rigaCheck({k:'pre-'+i,testo:t,fatto:!!SPU['pre-'+i]?.fatto,chi:SPU['pre-'+i]?.chi||''})).join('')}${M.map(v=>rigaCheck({...v,man:true})).join('')}</ul>${formLista('prima','Altra cosa da fare prima di partire')}`}
 if(PT==='valigia'){const M=voci('valigia');return tabs+`<p class="lead">La valigia è personale: queste spunte restano su questo telefono. In fondo, le cose che serve portare per tutto il gruppo.</p>${V.bagaglio.map((b,j)=>`<h3 class="isec">${esc(b.gruppo)}</h3>${lista('bag'+j,b.voci)}`).join('')}
  <h3 class="isec">Per tutto il gruppo</h3><ul class="lvlist">${M.map(v=>rigaCheck({...v,man:true})).join('')||'<li class="muted">Es. una ciabatta multipresa, un mazzo di carte, il cavo HDMI.</li>'}</ul>${formLista('valigia','Cosa porta qualcuno per tutti')}`}
 return tabs}

/* ---------- diario e tappe visitate ---------- */
const visti=e=>Object.keys(VIS[rid(e)]||{});
const fotoDiretta=u=>/\.(jpe?g|png|webp|gif)(\?|$)/i.test(u)||/googleusercontent\.com\//.test(u);
function diarioGiorno(g,i){const P=Object.entries(DIA).map(([k,v])=>({...v,k})).filter(v=>v.data===g.data).sort((a,b)=>a.t-b.t),A=V.viaggio.album;
 return`<h2 class="sec" id="diario">Diario del giorno</h2><div class="diario">${A?`<a class="album" href="${esc(A)}" target="_blank" rel="noopener"><span class="aic">${ico('foto',20)}</span><span><b>Album condiviso su Google Foto</b><small>Caricate lì le foto: qui scrivete com'è andata e collegate le più belle</small></span></a>`:''}
 ${P.map(v=>{const e=v.rid&&PIANO.find(x=>rid(x)===v.rid);return`<article class="dpost" style="--p:${PCOL[v.autore]||'#666'}">${avatar(v.autore,28)}<div><small><b>${esc(v.autore)}</b> · ${esc(quando(v.t))}${e?` · ${esc(e.titolo)}`:''}</small><p>${esc(v.testo)}</p>${v.foto?(fotoDiretta(v.foto)?`<a href="${esc(v.foto)}" target="_blank" rel="noopener"><img class="dimg" src="${esc(v.foto)}" alt="Foto di ${esc(v.autore)}" loading="lazy"></a>`:`<a class="btn sm" href="${esc(v.foto)}" target="_blank" rel="noopener">Apri la foto</a>`):''}${FB&&v.uid===FB.uid?`<button class="lnk" data-ddel="${esc(v.k)}">Elimina</button>`:''}</div></article>`}).join('')}
 ${IO?`<form class="dform" data-dform="${g.data}"><textarea name="testo" maxlength="1000" rows="2" placeholder="Com'è andata oggi, ${esc(IO)}?" required></textarea><div class="row2b"><label>Tappa<select name="rid"><option value="">Tutta la giornata</option>${PIANO.filter(e=>e.d===i).map(e=>`<option value="${esc(rid(e))}">${esc(e.ora||'')} ${esc(e.titolo)}</option>`).join('')}</select></label><label>Link a una foto<input name="foto" type="url" placeholder="Condividi da Google Foto e incolla"></label></div><button class="btn pri" type="submit">Pubblica nel diario</button></form>`:'<button class="btn" data-login>Scegli il tuo nome per scrivere nel diario</button>'}</div>`}

/* ---------- cassa comune (i conti sono in spese.js) ---------- */
let SPE={},CAMBIO=null,ST_T=store.get('bij:sptab','spese'),VVIS=store.get('bij:vvis','EUR');
/* icone a linea, un solo set (stile lucide, tratto 1.5) */
const IP={cibo:'<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 21V3c-2 1-3 3.5-3 7h3"/>',
 treno:'<rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M9 20l-2 2M15 20l2 2M9 16v1M15 16v1"/>',
 letto:'<path d="M3 19V6M3 12h18v7M21 19v-4a3 3 0 0 0-3-3h-8v7"/><circle cx="7" cy="9" r="2"/>',
 biglietto:'<path d="M3 8a2 2 0 0 0 0 4v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4a2 2 0 0 1 0-4V5a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M14 4v13" stroke-dasharray="2 2"/>',
 borsa:'<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
 punto:'<circle cx="12" cy="12" r="3"/>',
 torii:'<path d="M3 5c5 1 13 1 18 0M5 9h14M7 6v15M17 6v15M12 9V6"/>',
 stella:'<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6-4.5-4.1 6-.7z"/>',
 calendario:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 luna:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 pallone:'<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10zM12 7V3M16 10l4-1M14.5 14.5l2 4M9.5 14.5l-2 4M8 10 4 9"/>',
 scambio:'<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
 foto:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 check:'<path d="m5 12 5 5 9-10"/>',
 su:'<path d="M7 10v11M7 10l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 17.7 21H7"/>'};
Object.assign(IP,{giu:'<g transform="rotate(180 12 12)">'+IP.su+'</g>',
 taxi:'<path d="M5 17h14v-5l-2-5H7l-2 5z"/><path d="M5 12h14M9 4h6v3M7.5 20v-3M16.5 20v-3"/><circle cx="8" cy="14.5" r=".6"/><circle cx="16" cy="14.5" r=".6"/>',
 sole:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 nuvola:'<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 11a3.5 3.5 0 0 0 1 7z"/>',
 sole_nuvola:'<path d="M8 3v1.5M3.5 8H5M4.8 4.8l1 1M12.5 6.5A4 4 0 0 0 5 9"/><path d="M9 20h8a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8 14a3 3 0 0 0 1 6z"/>',
 nebbia:'<path d="M4 9h16M3 13h18M5 17h14M8 21h8"/>',
 pioggia:'<path d="M7 15h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 8a3.5 3.5 0 0 0 1 7z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
 neve:'<path d="M7 14h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 7a3.5 3.5 0 0 0 1 7z"/><path d="M8 18h.01M12 20h.01M16 18h.01M10 22h.01M14 22h.01"/>',
 temporale:'<path d="M7 14h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 7a3.5 3.5 0 0 0 1 7z"/><path d="m12 14-2 4h4l-2 4"/>',
 scintille:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
 fuochi:'<path d="M12 12V3M12 12l6-6M12 12l9 0M12 12l6 6M12 12l-6 6M12 12H3M12 12 6 6M12 12v9"/><circle cx="12" cy="12" r="1.5"/>',
 pin:'<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
 testo:'<path d="M4 20 9.5 4h1L16 20M6.5 14h7M17 20l2.5-7 2.5 7M18 18h3"/>'});
const ico=(k,s=16)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k]||IP.punto}</svg>`;
const CATS=[['cibo',ico('cibo'),'Cibo'],['trasporti',ico('treno'),'Trasporti'],['alloggio',ico('letto'),'Alloggio'],['attivita',ico('biglietto'),'Attività'],['shopping',ico('borsa'),'Shopping'],['altro',ico('punto'),'Altro']];
const catDi=k=>CATS.find(c=>c[0]===k)||CATS[5];
const cambioOra=()=>CAMBIO&&CAMBIO.valore||store.get('bij:cambio',null)?.valore||160;
/* ---- importi e valute: i conti restano in euro e yen; un'altra valuta si salva in euro, con l'originale in fondo alla nota (§{"v":"USD","i":45,"c":1.08}) ---- */
const VLT=SCONTRINI.VALUTE;
const nfm=(n,d)=>new Intl.NumberFormat('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'}).format(n);
const eur=n=>`${nfm(n,2)} €`;
const yen=n=>`${Math.round(n)<0?'-':''}¥${nfm(Math.abs(Math.round(n)),0)}`;
const denaro=(n,v)=>v==='EUR'?eur(n):v==='JPY'?yen(n):`${nfm(n,VLT[v]?VLT[v][2]:2)} ${VLT[v]?VLT[v][0]:v}`;
const vis=e=>VVIS==='EUR'?eur(e):yen(e*cambioOra());
const doppio=e=>VVIS==='EUR'?`${eur(e)} <small>${yen(e*cambioOra())}</small>`:`${yen(e*cambioOra())} <small>${eur(e)}</small>`;
let TASSI=store.get('bij:tassi',null);
const tasso=v=>v==='EUR'?1:v==='JPY'?cambioOra():(TASSI&&TASSI.r&&TASSI.r[v])||0;
const valuteOk=()=>Object.keys(VLT).filter(v=>tasso(v)>0);
const dividiNota=n=>{const i=String(n||'').lastIndexOf('§');if(i<0)return[n||'',{}];try{return[n.slice(0,i).trim(),JSON.parse(n.slice(i+1))||{}]}catch(e){return[n,{}]}};
/* spese salvate senza rete: restano sul telefono e partono da sole appena torna */
let CODA=store.get('bij:coda-spese',{}),CFOTO=store.get('bij:coda-foto',[]);
const speseV=()=>{const o={...SPE};for(const[k,v]of Object.entries(CODA)){if(v===null)delete o[k];else o[k]=v}return o};
const speseL=()=>Object.entries(speseV()).filter(([,v])=>v&&v.importo>0&&v.per).map(([k,v])=>{const[testo,m]=dividiNota(v.nota);return{...v,k,testo,ov:m.v||v.valuta,oi:m.v?m.i:v.importo,oc:m.c,foto:!!m.f,attesa:!!CODA[k]}}).sort((a,b)=>(b.data||'').localeCompare(a.data||'')||b.t-a.t);
async function mandaSpese(){if(!FB||mandaSpese.on)return;mandaSpese.on=true;try{for(const[k,v]of Object.entries(CODA)){try{await salva('spese/'+k,v&&{...v,uid:v.uid||FB.uid});if(CODA[k]===v){delete CODA[k];store.set('bij:coda-spese',CODA)}}catch(e){if(/permission/i.test(e.code||e))toast('Una spesa non è stata accettata: aprila e controllala')}}
  if(GRU)for(const k of[...CFOTO]){try{const s=await CIFRA.leggi('sp-'+k);if(s)await FB.Db.set(refG(`file/sp-${k}/0`),s);CFOTO=CFOTO.filter(x=>x!==k);store.set('bij:coda-foto',CFOTO)}catch(e){break}}}finally{mandaSpese.on=false;aggiorna()}}
function mettiSpesa(k,o){CODA[k]=o;store.set('bij:coda-spese',CODA);if(location.hash==='#spese')renderView();mandaSpese()}
const nuovaK=()=>'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

async function aggiornaCambio(forza){const c=CAMBIO||store.get('bij:cambio',null),man=c&&/^scritto/.test(c.fonte||'');if(!forza&&TASSI&&Date.now()-TASSI.t<432e5&&(man||(c&&Date.now()-c.t<864e5)))return;
 for(const u of['https://api.frankfurter.dev/v1/latest?base=EUR','https://api.frankfurter.app/latest?from=EUR','https://open.er-api.com/v6/latest/EUR']){try{const r=await fetch(u);if(!r.ok)continue;const j=await r.json(),v=j.rates&&j.rates.JPY;if(!v)continue;
  TASSI={t:Date.now(),r:Object.fromEntries(Object.keys(VLT).filter(x=>j.rates[x]).map(x=>[x,j.rates[x]]))};store.set('bij:tassi',TASSI);
  if(!man||forza){const o={valore:Math.round(v*100)/100,t:Date.now(),fonte:u.includes('frankfurter')?'BCE '+(j.date||''):'cambio di oggi'};store.set('bij:cambio',o);if(FB&&IO){o.autore=IO;salva('cassa/cambio',o).catch(()=>{})}else CAMBIO=o}
  if(location.hash==='#spese')renderView();if($('[data-conv]'))formCambio();if(forza)toast('Cambio aggiornato');return}catch(e){}}
 if(forza)toast('Cambio non raggiungibile: potete scriverlo a mano')}
/* convertitore: si scrive una cifra e si vede in tutte le valute; da qui si corregge anche il cambio del gruppo */
function formCambio(){const s=$('#sheet'),c=CAMBIO||store.get('bij:cambio',null)||{},f0=$('[data-conv]'),v0=f0?f0.imp.value:'1.000',m0=f0?f0.val.value:'JPY';CMID=null;s.classList.add('on');
 s.querySelector('.sheet').innerHTML=`<form data-conv data-f2><h2>Quanto fa?</h2><div class="simpo"><select name="val" aria-label="Valuta">${valuteOk().map(v=>`<option value="${v}" ${v===m0?'selected':''}>${VLT[v][0]} ${VLT[v][1]}</option>`).join('')}</select><input name="imp" inputmode="decimal" autocomplete="off" value="${esc(v0)}" aria-label="Cifra"></div><div class="convr"></div>
 <h3 class="isec">Cambio del gruppo</h3><p class="muted">Vale per le spese nuove in yen. ${esc((c.fonte||'Valore indicativo').replace(/(\d{4}-\d\d-\d\d)/,x=>'del '+corto(x)))}.</p><div class="cman"><label>1 € in yen<input name="man" inputmode="decimal" value="${nfm(cambioOra(),2)}"></label><button class="btn" type="submit">Usa questo</button><button class="btn" type="button" data-cambio="agg">Prendi quello di oggi</button></div><button class="btn" type="button" data-chiudi>Chiudi</button></form>`;converti()}
function converti(){const f=$('[data-conv]');if(!f)return;const v=f.val.value,n=SCONTRINI.numero(f.imp.value,v)||0,e=n/(tasso(v)||1);f.querySelector('.convr').innerHTML=['EUR','JPY',...valuteOk().filter(x=>x==='USD'||x==='GBP')].filter(x=>x!==v).map(x=>`<div><span>${VLT[x][1]}</span><b>${denaro(e*tasso(x),x)}</b></div>`).join('')}

const tastoFoto=(cl,t)=>`<label class="${cl}"><input type="file" data-spfoto multiple accept="image/*,application/pdf">${t}</label>`;
function vSpese(){const P=V.viaggio.viaggiatori,L=speseL(),cb=cambioOra(),R=CASSA.saldi(L,P,cb),T=CASSA.pareggia(R.saldo),io=IO&&R.saldo[IO]!=null?R.saldo[IO]:null,oggi=adesso(fusoOra()).data,att=L.filter(s=>s.attesa).length;
 const st=io>0.009?['pos','Devi ricevere']:io<-0.009?['neg','Devi dare']:['','Sei in pari'];
 const testa=`<div class="sptesta"><h1 class="disp">Spese</h1><span class="vvis" role="group" aria-label="Mostra i conti in"><button aria-pressed="${VVIS==='EUR'}" data-vvis="EUR">€</button><button aria-pressed="${VVIS==='JPY'}" data-vvis="JPY">¥</button></span></div>
  <div class="spio ${st[0]}">${io!=null?`<span>${st[1]}</span>${st[0]?`<b>${doppio(Math.abs(io))}</b>`:''}`:''}<p>Il gruppo ha speso ${vis(R.totale)}${R.giorno[oggi]?`, oggi ${vis(R.giorno[oggi])}`:''}</p></div>
  <div class="spazioni"><button class="btn pri" data-spesa="nuova">${ico('piu',20)} Aggiungi</button>${tastoFoto('btn',`${ico('foto',20)} Da foto o screenshot`)}</div>
  <button class="spcambio" data-cambio="apri">1 € = ${nfm(cb,2)} ¥<span>Converti</span></button>${att?`<p class="attesa">${att===1?'Una spesa aspetta':att+' spese aspettano'} la rete: ${att===1?'parte':'partono'} da sola</p>`.replace(att===1?'§':'partono da sola',att===1?'§':'partono da sole'):''}`;
 const tabs=`<div class="ptabs" role="tablist">${[['spese','Elenco'],['saldi','Chi deve a chi'],['riepilogo','Riepilogo']].map(([k,n])=>`<button role="tab" aria-selected="${ST_T===k}" data-sptab="${k}">${n}${k==='saldi'&&T.length?` <small>${T.length}</small>`:''}</button>`).join('')}</div>`;
 let corpo='';
 if(ST_T==='spese'){const F=store.get('bij:spfil','tutte'),LF=L.filter(s=>F==='tutte'||!IO||(F==='mie'?s.paga===IO||s.per[IO]!=null:s.paga===IO)),G={};LF.forEach(s=>(G[s.data||'']=G[s.data||'']||[]).push(s));
  corpo=L.length?`${L.length>5?`<div class="spfil"><input type="search" data-spcerca placeholder="Cerca" aria-label="Cerca tra le spese"><span class="seg">${[['tutte','Tutte'],['mie','Mie'],['pagate','Pagate da me']].map(([k,n])=>`<button data-spfil="${k}" aria-pressed="${F===k}">${n}</button>`).join('')}</span></div>`:''}
  ${Object.entries(G).map(([d,ss])=>{const tg=ss.filter(s=>s.modo!=='rimborso').reduce((a,s)=>a+CASSA.inEuro(s,cb),0);return`<section class="spg"><h3 class="isec"><span>${d?esc(d===oggi?'Oggi':fmt(d,{weekday:'long',day:'numeric',month:'long'})):'Senza data'}</span><small>${tg?vis(tg):''}</small></h3>${ss.map(s=>{const e=CASSA.inEuro(s,cb),q=CASSA.quote(s),f=e/s.importo,mia=IO&&q[IO]!=null?q[IO]*f:0,c=catDi(s.cat),Q=Object.keys(q),rb=s.modo==='rimborso';
   return`<button class="spesa ${rb?'rimb':''}" data-spesa="${esc(s.k)}" data-cerca="${esc((s.titolo+' '+s.paga+' '+c[2]+' '+s.testo+' '+s.oi).toLowerCase())}"><span class="sic">${rb?ico('scambio',18):c[1]}</span><span class="stx"><b>${esc(rb?`${s.paga} ha dato a ${Q[0]}`:s.titolo)}</b><small>${rb?'Rimborso':`${esc(s.paga)} per ${Q.length===P.length?'tutti':Q.length===1&&Q[0]===s.paga?'sé':Q.map(esc).join(', ')}`}${s.foto?` ${ico('foto',13)}`:''}${s.attesa?', in attesa di rete':''}</small></span>
    <span class="simp"><b>${denaro(s.oi,s.ov)}</b>${!rb&&IO?(s.paga===IO?(e-mia>0.009?`<small class="pos">ricevi ${vis(e-mia)}</small>`:'<small>solo tua</small>'):mia?`<small class="neg">la tua parte ${vis(mia)}</small>`:'<small>non ti riguarda</small>'):''}</span></button>`}).join('')}</section>`}).join('')||'<p class="muted">Nessuna spesa con questo filtro.</p>'}`:`<div class="spvuoto"><p>Chi paga segna la spesa, o carica lo screenshot della banca: importo, valuta e nome si compilano da soli. I conti tra voi si aggiornano subito, anche tra euro e yen.</p></div>`}
 else if(ST_T==='saldi'){const mx=Math.max(1,...P.map(p=>Math.abs(R.saldo[p]||0))),TT=[...T].sort((a,b)=>(b.da===IO||b.a===IO)-(a.da===IO||a.a===IO));
  corpo=`${TT.length?`<h3 class="isec"><span>${TT.length===1?'Basta un passaggio':`Bastano ${TT.length} passaggi`}</span></h3>${TT.map(t=>`<div class="tras ${t.da===IO||t.a===IO?'io':''}"><div class="tchi">${avatar(t.da,34)}<i aria-hidden="true"></i>${avatar(t.a,34)}</div><div class="ttx"><span>${t.da===IO?'Tu devi dare a <b>'+esc(t.a)+'</b>':t.a===IO?'<b>'+esc(t.da)+'</b> deve dare a te':`<b>${esc(t.da)}</b> a <b>${esc(t.a)}</b>`}</span><b class="tam">${doppio(t.eur)}</b></div>${IO?`<button class="btn" data-salda="${esc(t.da)}|${esc(t.a)}|${t.eur}">Salda</button>`:''}</div>`).join('')}<button class="btn" data-spcondividi>${ico('condividi')} Manda i conti in chat</button>`:'<p class="muted">Siete tutti in pari.</p>'}
  <h3 class="isec"><span>Saldi</span></h3><div class="saldi">${P.map(p=>{const v=R.saldo[p]||0;return`<div class="sal"><span>${avatar(p,24)} ${esc(p)}</span><span class="bar"><i class="${v>=0?'pos':'neg'}" style="width:${Math.abs(v)/mx*50}%;${v>=0?'left:50%':'right:50%'}"></i></span><b class="${v>0.009?'pos':v<-0.009?'neg':''}">${v>0.009?'+':''}${vis(v)}</b></div>`}).join('')}</div><p class="muted">Con il più deve ricevere, con il meno deve dare. Ogni spesa tiene il cambio di quando è stata segnata.</p>`}
 else{const mx=Math.max(1,...Object.values(R.cat)),mg=Math.max(1,...Object.values(R.giorno)),mia=IO?R.quota[IO]||0:0;
  corpo=`${IO?`<div class="duecol"><div><span>La tua parte</span><b>${vis(mia)}</b></div><div><span>Hai pagato</span><b>${vis(R.pagato[IO]||0)}</b></div></div>`:''}
  <h3 class="isec"><span>Per categoria</span></h3><div class="ribar">${CATS.filter(c=>R.cat[c[0]]).sort((a,b)=>R.cat[b[0]]-R.cat[a[0]]).map(c=>`<div><span>${c[1]} ${c[2]}</span><span class="bar"><i style="width:${R.cat[c[0]]/mx*100}%"></i></span><b>${vis(R.cat[c[0]])}</b></div>`).join('')||'<p class="muted">Ancora nulla.</p>'}</div>
  <h3 class="isec"><span>Per giorno</span></h3><div class="ribar">${Object.entries(R.giorno).sort().map(([d,v])=>`<div><span>${esc(corto(d))}</span><span class="bar"><i style="width:${v/mg*100}%"></i></span><b>${vis(v)}</b></div>`).join('')||'<p class="muted">Ancora nulla.</p>'}</div>
  <h3 class="isec"><span>Per persona</span></h3><table class="sptab"><thead><tr><th></th><th>Ha pagato</th><th>La sua parte</th></tr></thead><tbody>${P.map(p=>`<tr><td>${avatar(p,22)} ${esc(p)}</td><td>${vis(R.pagato[p]||0)}</td><td>${vis(R.quota[p]||0)}</td></tr>`).join('')}</tbody></table>
  <button class="btn" data-csv>Esporta per Excel</button>`}
 return`<div class="pad spese">${testa}${tabs}${corpo}</div>`}

/* ---- modulo: importo per primo, tutto il resto già compilato ---- */
let FFOTO=null,FVOCI=[];
const SUGG=['Konbini','Ristorante','Izakaya','Taxi','Metro','Ricarica Suica','Ingresso','Souvenir'];
const sei=(tipo,nome,on,sotto)=>`<div class="sei">${PERSONE.map(n=>`<label><input type="${tipo}" name="${tipo==='radio'?nome:nome+n}" value="${n}" ${on(n)?'checked':''}><span>${avatar(n,42)}<b>${n}</b>${sotto?`<small data-pq="${n}"></small>`:''}</span></label>`).join('')}</div>`;
function formSpesa(k,pre){if(!IO){accesso();return}CMID=null;const s0=k?speseL().find(x=>x.k===k):null,p=pre||{},oggi=adesso(fusoOra()).data;if(k&&!s0)return;
 const s=s0?{...s0}:{titolo:p.titolo||'',ov:p.valuta||store.get('bij:ultval','JPY'),oi:p.totale||'',paga:p.paga||IO,per:Object.fromEntries(PERSONE.map(n=>[n,1])),modo:'uguale',data:p.data||oggi,cat:p.cat||'cibo',testo:''};
 const rb=s.modo==='rimborso'||p.rimborso,a=p.a||(s.modo==='rimborso'?Object.keys(s.per)[0]:PERSONE.find(n=>n!==s.paga)),scala=s0&&s0.oc?s0.oc:1;FFOTO=p.foto||null;FVOCI=(p.voci||[]).map(v=>({nome:v.nome,importo:v.importo,chi:new Set(PERSONE)}));
 const eu=p.euro||0,dec=v=>VLT[v]?VLT[v][2]:2,num=(n,v)=>n===''||n==null?'':nfm(n,n%1?2:dec(v)&&n%1?2:0);
 const sh=$('#sheet');sh.classList.add('on');const letto=pre&&pre.letto;
 sh.querySelector('.sheet').innerHTML=`<form id="sform" data-k="${esc(k||'')}" data-f2 data-cb="${s0&&s0.ov==='JPY'&&s0.cambio||''}" data-oc="${s0&&s0.oc?s0.ov+'|'+s0.oc:''}" class="${rb?'rimbo':''}" novalidate>
 <div class="sfh"><h2 data-t="${s0?'Modifica':letto?'Controlla e aggiungi':'Nuova spesa'}"></h2><span class="seg"><label><input type="radio" name="tipo" value="spesa" ${rb?'':'checked'}><span>Spesa</span></label><label><input type="radio" name="tipo" value="rimborso" ${rb?'checked':''}><span>Rimborso</span></label></span></div>
 ${letto?`<div class="sletto">${FFOTO?`<img src="${URL.createObjectURL(FFOTO)}" alt="Immagine caricata">`:''}<p>${s.oi?'Letto dall\'immagine: controlla importo e nome.':'Non trovo un importo nell\'immagine: scrivilo tu.'}</p></div>`:''}
 <div class="simpo"><select name="valuta" aria-label="Valuta">${[...new Set([s.ov,...valuteOk()])].map(v=>`<option value="${v}" ${v===s.ov?'selected':''}>${VLT[v]?VLT[v][0]:v}</option>`).join('')}</select><input name="importo" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Importo" value="${num(s.oi,s.ov)}"></div>
 <div class="sconv"><span class="scv"></span><button type="button" class="lnk2" data-euro ${eu?'hidden':''}>Addebito esatto in euro</button><label ${eu?'':'hidden'}>Addebito <input name="euro" inputmode="decimal" autocomplete="off" value="${eu?nfm(eu,2):''}"> €</label></div>
 ${letto&&p.altri&&p.altri.length?`<div class="sug"><small>Importo sbagliato?</small>${p.altri.map(x=>`<button type="button" class="chipb" data-altro="${x}">${denaro(x,s.ov)}</button>`).join('')}</div>`:''}
 <div class="ssp"><label>Cosa<input name="titolo" maxlength="120" autocomplete="off" value="${esc(s.titolo)}" placeholder="es. Cena a Pontocho"></label>${!s0&&!s.titolo?`<div class="sug">${SUGG.map(x=>`<button type="button" class="chipb" data-sugg="${x}">${x}</button>`).join('')}</div>`:''}
 <div class="cats riga" role="group" aria-label="Categoria">${CATS.map(c=>`<label><input type="radio" name="cat" value="${c[0]}" ${c[0]===(s.cat||'altro')?'checked':''}><span>${c[1]} ${c[2]}</span></label>`).join('')}</div></div>
 <div class="slab"><b class="lsp">Ha pagato</b><b class="lrb">Ha dato i soldi</b></div>${sei('radio','paga',n=>n===s.paga)}
 <div class="srb"><div class="slab"><b>A</b></div>${sei('radio','a',n=>n===a)}</div>
 <div class="ssp"><div class="slab"><b>Divisa tra</b><button type="button" class="lnk2" data-tutti>Tutti</button></div>${sei('checkbox','p_',n=>rb||(s.per[n]!=null&&(s.per[n]>0||s.modo==='uguale')),true)}
 <span class="seg smodo">${[['uguale','Uguali'],['importi','Importi'],['quote','Quote'],['voci','Voci']].map(([m,n])=>`<label><input type="radio" name="modo" value="${m}" ${(s.modo===m||(rb&&m==='uguale'))?'checked':''}><span>${n}</span></label>`).join('')}</span>
 <div class="pers">${PERSONE.map(n=>`<label class="per" data-r="${n}"><span>${avatar(n,24)} ${n}</span><input class="pv" name="v_${n}" inputmode="decimal" autocomplete="off" value="${s.modo==='importi'||s.modo==='quote'?(s.per[n]!=null?num(s.modo==='importi'?CASSA.r2(s.per[n]*scala):s.per[n],s.modo==='quote'?'EUR':s.ov):''):''}"></label>`).join('')}</div><div class="fvoci"></div><p class="sprev" role="status"></p></div>
 <details class="saltro" ${s.testo||(p.data&&p.data!==oggi)?'open':''}><summary>${esc(s.data===oggi?'Oggi':fmt(s.data||oggi,{weekday:'short',day:'numeric',month:'short'}))}, nota${s0&&s0.foto?', scontrino':' e foto'}</summary><label>Giorno<input name="data" type="date" value="${esc(s.data||oggi)}"></label><label>Nota<input name="nota" maxlength="180" value="${esc(s.testo)}"></label>${GRU?(s0&&s0.foto?'':`<label class="btn">${ico('foto')} <span class="fal">${FFOTO?'Cambia la foto allegata':'Allega lo scontrino'}</span><input type="file" data-spallega accept="image/*"></label>`):''}</details>
 ${s0&&s0.foto?`<button type="button" class="btn" data-scontrino="${esc(k)}">${ico('foto')} Vedi lo scontrino</button>`:''}
 <div class="sfoot"><p class="sdop" role="alert" hidden></p><button class="btn pri" type="submit">${s0?'Salva':'Aggiungi'}</button><button class="btn" type="button" data-chiudi>Annulla</button>${s0?'<button class="btn" type="button" data-spdel>Elimina</button>':''}</div></form>`;
 if(FVOCI.length||s.modo==='voci')disegnaVoci();anteprima();sh.scrollTop=0;if(!s0&&!s.oi)setTimeout(()=>{const f=$('#sform');f&&f.importo.focus()},80)}
function disegnaVoci(){const b=$('#sform .fvoci');if(!b)return;b.innerHTML=FVOCI.map((v,i)=>`<div class="voce" data-voce="${i}"><input data-vn value="${esc(v.nome)}" placeholder="Voce" aria-label="Voce"><input data-vi inputmode="decimal" value="${v.importo?nfm(v.importo,v.importo%1?2:0):''}" placeholder="0" aria-label="Importo"><button type="button" class="vx" data-vx aria-label="Togli">×</button><div>${PERSONE.map(n=>`<button type="button" data-vc="${n}" aria-pressed="${v.chi.has(n)}" aria-label="${n}">${avatar(n,30)}</button>`).join('')}</div></div>`).join('')+`<button type="button" class="btn" data-vpiu>${ico('piu')} Aggiungi una voce</button>`}
/* quote da somma di voci: la differenza con il totale (tasse, servizio, coperto) si spalma in proporzione */
function daVoci(tot,v){const per={},d=VLT[v]?VLT[v][2]:2,r=x=>+x.toFixed(d);let som=0;FVOCI.forEach(x=>{const c=[...x.chi];if(!(x.importo>0)||!c.length)return;som+=x.importo;c.forEach(n=>per[n]=(per[n]||0)+x.importo/c.length)});if(!som)return{per:{},som};
 const N=Object.keys(per);let res=tot;N.forEach(n=>{per[n]=r(per[n]/som*tot);res-=per[n]});res=+res.toFixed(2);if(res)per[N[0]]=+(per[N[0]]+res).toFixed(2);return{per,som}}
function leggiForm(f){const v=f.valuta.value,imp=SCONTRINI.numero(f.importo.value,v)||0,rb=f.tipo.value==='rimborso';let modo=rb?'rimborso':f.modo.value,per={},som=0;const n1=(n,q)=>SCONTRINI.numero(f['v_'+n].value,q?'EUR':v);
 if(rb)per[f.a.value]=1;else if(modo==='voci'){const x=daVoci(imp,v);per=x.per;som=x.som}else PERSONE.forEach(n=>{if(modo==='uguale'){if(f['p_'+n].checked)per[n]=1}else{const x=n1(n,modo==='quote');if(x>0)per[n]=x}});
 const euro=v==='EUR'?imp:SCONTRINI.numero(f.euro.value,'EUR')||0;return{v,imp,modo,per,som,euro,rb}}
function anteprima(){const f=$('#sform');if(!f)return;const x=leggiForm(f),{v,imp,modo,per}=x;f.classList.toggle('rimbo',x.rb);const h2=f.querySelector('h2');h2.textContent=x.rb&&!f.dataset.k?'Rimborso':h2.dataset.t;
 const oc=(f.dataset.oc||'').split('|'),t=v==='JPY'&&+f.dataset.cb||(oc[0]===v&&+oc[1])||tasso(v)||1,cb=cambioOra(),e=v==='EUR'?imp:x.euro||imp/t;f.querySelector('.scv').textContent=!imp?'':v==='EUR'?'circa '+yen(imp*cb):x.euro?`1 € = ${nfm(imp/x.euro,2)} ${VLT[v][0]}`:'circa '+eur(e);f.querySelector('.sconv').classList.toggle('noe',v==='EUR');
 const q=modo==='voci'||modo==='importi'?per:CASSA.quote({importo:imp,modo,per});f.querySelectorAll('[data-pq]').forEach(s=>s.textContent=q[s.dataset.pq]&&imp?denaro(q[s.dataset.pq],v):'');
 f.querySelector('.pers').hidden=modo!=='importi'&&modo!=='quote';f.querySelector('.fvoci').hidden=modo!=='voci';f.querySelector('.ssp .sei').parentElement.classList.toggle('fissa',modo!=='uguale');
 if(modo!=='uguale'&&!x.rb)PERSONE.forEach(n=>f['p_'+n].checked=!!q[n]);f.querySelectorAll('.pv').forEach(i=>i.placeholder=modo==='quote'?'0':'0');
 const n=Object.keys(per).length;let m='';if(x.rb)m='';else if(!n)m=modo==='voci'?'Scrivi le voci e tocca chi le ha prese.':modo==='uguale'?'Tocca chi partecipa.':'Scrivi quanto tocca a ciascuno.';
 else if(modo==='importi'){const d=CASSA.r2(imp-Object.values(per).reduce((a,b)=>a+b,0));m=Math.abs(d)<0.01?'Gli importi tornano.':d>0?`Mancano ${denaro(d,v)}.`:`${denaro(-d,v)} di troppo.`}
 else if(modo==='voci'&&imp){const d=CASSA.r2(imp-x.som);m=Math.abs(d)<0.01?'Le voci tornano con il totale.':d>0?`${denaro(d,v)} non assegnati: si dividono in proporzione.`:`Le voci superano il totale di ${denaro(-d,v)}: si riducono in proporzione.`}
 else if(imp&&modo==='uguale')m=n===1?'':`${denaro(imp/n,v)} a testa`;
 f.querySelector('.sprev').textContent=m;const b=f.querySelector('[type=submit]');b.textContent=f.dataset.k?'Salva':f.dataset.sure?'Aggiungi lo stesso':(x.rb?'Registra':'Aggiungi')+(imp?' '+denaro(imp,v):'')}
/* da valori scritti alla spesa salvata */
function componi({v,imp,modo,per,euro,titolo,cat,paga,data,testo,foto},old){const o={titolo:(titolo||'Spesa').slice(0,120),paga,per,modo,data,cat,autore:IO,t:old?old.t:Date.now()},m={};if(old&&old.uid)o.uid=old.uid;else if(FB)o.uid=FB.uid;
 if(v==='EUR'||v==='JPY'){o.importo=imp;o.valuta=v;o.cambio=v==='JPY'?(euro>0?imp/euro:old&&old.valuta==='JPY'&&old.cambio||cambioOra()):old&&old.cambio||cambioOra()}
 else{const c=euro>0?imp/euro:old&&old.ov===v&&old.oc||tasso(v);o.importo=CASSA.r2(imp/c);o.valuta='EUR';o.cambio=cambioOra();Object.assign(m,{v,i:imp,c:+c.toFixed(6)});
  if(modo==='importi'){const N=Object.keys(per);let r=o.importo;o.per={};N.forEach(n=>{o.per[n]=CASSA.r2(per[n]/c);r-=o.per[n]});o.per[N[0]]=CASSA.r2(o.per[N[0]]+r)}}
 o.cambio=+Math.min(999,Math.max(0.01,o.cambio)).toFixed(4);if(foto)m.f=1;const n=(testo||'').replace(/§/g,'').slice(0,180)+(Object.keys(m).length?'§'+JSON.stringify(m):'');if(n)o.nota=n;return o}
async function tieniFoto(k,b){try{const y=await riduci(b,1500,.62),s=CIFRA.b64(await CIFRA.cifra(GRU.chiave,new Uint8Array(await y.arrayBuffer())));if(s.length>1390000)return false;await CIFRA.metti('sp-'+k,s);CFOTO.push(k);store.set('bij:coda-foto',CFOTO);return true}catch(e){return false}}
async function riduci(f,max,q){const b=await createImageBitmap(f),k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',q))}
async function salvaSpesa(f){if(!IO)return;const x=leggiForm(f),k=f.dataset.k,old=k?speseL().find(s=>s.k===k):null;if(!(x.imp>0)){toast('Scrivi l\'importo');f.importo.focus();return}
 if(x.rb&&f.a.value===f.paga.value){toast('Chi dà e chi riceve devono essere due persone diverse');return}
 if(!Object.keys(x.per).length){toast('Scegli almeno una persona');return}let modo=x.modo;
 if(modo==='importi'&&Math.abs(Object.values(x.per).reduce((a,b)=>a+b,0)-x.imp)>=0.01){toast('Gli importi delle persone non tornano con il totale');return}if(modo==='voci')modo='importi';
 if(x.v==='JPY'&&x.euro&&(x.imp/x.euro<60||x.imp/x.euro>400)&&!f.dataset.sure){f.dataset.sure=1;const d=f.querySelector('.sdop');d.hidden=false;d.textContent=`${denaro(x.imp,'JPY')} per ${eur(x.euro)} è un cambio strano: controlla le due cifre.`;anteprima();return}
 const data=f.data.value||adesso(fusoOra()).data,tit=f.titolo.value.trim(),dop=!x.rb&&!k&&!f.dataset.sure&&SCONTRINI.doppione({importo:x.imp,valuta:x.v,data},speseL());
 if(dop){f.dataset.sure=1;const d=f.querySelector('.sdop');d.hidden=false;d.textContent=`Sembra già segnata: «${dop.titolo}», ${denaro(dop.oi,dop.ov)}, pagata da ${dop.paga}.`;anteprima();return}
 const b=f.querySelector('[type=submit]');b.disabled=true;const id=k||nuovaK();let foto=!!(old&&old.foto);if(FFOTO&&GRU)foto=await tieniFoto(id,FFOTO)||foto;
 mettiSpesa(id,componi({...x,modo,titolo:x.rb?'Rimborso':tit||catDi(f.cat.value)[2],cat:x.rb?'altro':f.cat.value,paga:f.paga.value,data,testo:f.nota.value.trim(),foto},old));store.set('bij:ultval',x.v);FFOTO=null;
 $('#sheet').classList.remove('on');toast(k?'Spesa aggiornata':x.rb?'Rimborso registrato':FB?'Spesa aggiunta':'Salvata: parte appena torna la rete');if(location.hash!=='#spese')location.hash='#spese'}

/* ---- foto e screenshot ---- */
async function testoPdf(f){const P=await import('./vendor/pdfjs/pdf.min.mjs');P.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.min.mjs';const d=await P.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise,out=[];for(let n=1;n<=Math.min(3,d.numPages);n++){const R={};(await(await d.getPage(n)).getTextContent()).items.forEach(i=>{const y=Math.round(i.transform[5]/4);(R[y]=R[y]||[]).push([i.transform[4],i.str])});out.push(...Object.keys(R).sort((a,b)=>b-a).map(y=>R[y].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ')))}return out.join('\n')}
let LEGGO=0;async function leggiFoto(F){if(!F.length)return;if(!IO){accesso();return}const giro=++LEGGO,s=$('#sheet'),oggi=adesso(fusoOra()).data,D=[];CMID=null;s.classList.add('on');
 s.querySelector('.sheet').innerHTML=`<div class="lettura"><h2>Leggo ${F.length===1?'l\'immagine':F.length+' immagini'}…</h2><div class="limg">${F.slice(0,4).map(f=>/^image/.test(f.type)?`<img src="${URL.createObjectURL(f)}" alt="">`:ico('foglio',40)).join('')}</div><div class="lbar"><i></i></div><p class="muted">Tutto avviene sul telefono.</p><button class="btn" data-chiudi>Annulla</button></div>`;
 const avanza=(i,p)=>{const b=s.querySelector('.lbar i');if(b)b.style.width=Math.round((i+p)/F.length*100)+'%'};avanza(0,.05);let rotto=0;
 for(let i=0;i<F.length;i++){try{const t=F[i].type==='application/pdf'?await testoPdf(F[i]):await SCONTRINI.leggi(F[i],p=>avanza(i,.1+p*.9)),r=SCONTRINI.capisci(t,{oggi});if(giro!==LEGGO||!s.classList.contains('on'))return;
   if(r.tipo==='elenco')r.movimenti.forEach(m=>D.push({titolo:m.titolo,totale:m.importo,valuta:m.valuta,euro:m.euro,data:m.data,cat:m.cat,entrata:m.entrata,foto:null}));else D.push({...r,foto:/^image/.test(F[i].type)?F[i]:null})}catch(e){rotto++;D.push({titolo:'',totale:0,valuta:'JPY',foto:/^image/.test(F[i].type)?F[i]:null})}avanza(i+1,0)}
 if(rotto===F.length&&!navigator.onLine){toast('La prima lettura ha bisogno della rete');}
 if(D.length===1)formSpesa(null,{...D[0],letto:true});else formElenco(D)}
let DRAFT=[];function formElenco(D){DRAFT=D;const L=speseL(),oggi=adesso(fusoOra()).data,s=$('#sheet');s.classList.add('on');D.forEach(d=>{d.data=d.data||oggi;d.dop=d.totale&&SCONTRINI.doppione({importo:d.totale,valuta:d.valuta,data:d.data},L)});
 s.querySelector('.sheet').innerHTML=`<form data-spelenco data-f2 novalidate><h2>${D.length} spese trovate</h2><p class="lead">Togli quelle che non riguardano il gruppo.</p>
 ${D.map((d,i)=>`<div class="mov"><label class="mck"><input type="checkbox" name="m${i}" ${d.dop||d.entrata||!d.totale?'':'checked'} aria-label="Aggiungi"></label><input name="t${i}" value="${esc(d.titolo||'')}" placeholder="Cosa" aria-label="Cosa"><span class="mim"><input name="i${i}" inputmode="decimal" value="${d.totale?nfm(d.totale,d.totale%1?2:0):''}" aria-label="Importo">${esc(VLT[d.valuta][0])}</span><small>${esc(d.data===oggi?'Oggi':corto(d.data))}${d.euro?', '+eur(d.euro):''}${d.dop?`, <b>già segnata da ${esc(d.dop.autore)}</b>`:''}${d.entrata?', entrata':''}</small></div>`).join('')}
 <div class="slab"><b>Ha pagato</b></div>${sei('radio','paga',n=>n===IO)}<div class="slab"><b>Divise tra</b></div>${sei('checkbox','p_',()=>true)}
 <div class="sfoot"><button class="btn pri" type="submit">Aggiungi</button><button class="btn" type="button" data-chiudi>Annulla</button></div></form>`;contaElenco();s.scrollTop=0}
function contaElenco(){const f=$('[data-spelenco]');if(!f)return;const n=DRAFT.filter((d,i)=>f['m'+i].checked).length,b=f.querySelector('[type=submit]');b.textContent=n===1?'Aggiungi 1 spesa':`Aggiungi ${n} spese`;b.disabled=!n}
async function salvaElenco(f){const per={};PERSONE.forEach(n=>{if(f['p_'+n].checked)per[n]=1});if(!Object.keys(per).length){toast('Scegli almeno una persona');return}let n=0;f.querySelector('[type=submit]').disabled=true;
 for(let i=0;i<DRAFT.length;i++){if(!f['m'+i].checked)continue;const d=DRAFT[i],imp=SCONTRINI.numero(f['i'+i].value,d.valuta);if(!(imp>0))continue;const id=nuovaK()+i,foto=d.foto&&GRU?await tieniFoto(id,d.foto):false,tit=f['t'+i].value.trim();
  CODA[id]=componi({v:d.valuta,imp,modo:'uguale',per:{...per},euro:d.euro&&imp===d.totale?d.euro:0,titolo:tit||catDi(d.cat)[2],cat:d.cat||SCONTRINI.categoria(tit)||'altro',paga:f.paga.value,data:d.data,testo:'',foto});n++}
 store.set('bij:coda-spese',CODA);mandaSpese();$('#sheet').classList.remove('on');toast(n===1?'Spesa aggiunta':`${n} spese aggiunte`);if(location.hash!=='#spese')location.hash='#spese';else renderView()}
async function apriScontrino(k){const s=speseL().find(x=>x.k===k),o=ovB();if(!s)return;BIGL='sp:'+k;o.classList.add('on');o.innerHTML=`<div class="btesta"><button class="bx" data-bchiudi aria-label="Chiudi">×</button><b>${esc(s.titolo)}, ${denaro(s.oi,s.ov)}</b></div><div class="bfile"><p class="muted">Apro lo scontrino…</p></div>`;
 try{const u=await CIFRA.decifra(GRU.chiave,CIFRA.da64(await prendi('sp-'+k,{parti:1})));if(BIGL!=='sp:'+k)return;const i=new Image();i.alt='Scontrino';i.src=URL.createObjectURL(new Blob([u],{type:'image/jpeg'}));const b=o.querySelector('.bfile');b.innerHTML='';b.append(i)}catch(e){const b=o.querySelector('.bfile');if(b)b.innerHTML=`<p class="muted">${GRU?`La foto è ancora sul telefono di ${esc(s.autore)}: riprova più tardi.`:'Prima scrivi la password del gruppo.'}</p>`}}
/* arrivato da «Condividi» di un'altra app */
function menuCondiviso(F){DFILE=F;const s=$('#sheet');CMID=null;s.classList.add('on');s.querySelector('.sheet').innerHTML=`<h2>Che cos'è?</h2><div class="pmenu"><button class="pvoce" data-comespesa><span class="dic">${ico('borsa',22)}</span><span><b>Una spesa</b><small>Leggo importo, valuta e nome</small></span></button><button class="pvoce" data-comedoc><span class="dic">${ico('biglietto',22)}</span><span><b>Un documento</b><small>Biglietto, carta d'imbarco, conferma</small></span></button></div><button class="btn" data-chiudi>Annulla</button>`}
function testoConti(){const P=V.viaggio.viaggiatori,R=CASSA.saldi(speseL(),P,cambioOra()),T=CASSA.pareggia(R.saldo);return`Conti del Giappone al ${corto(adesso(fusoOra()).data)}\nSpesi in tutto: ${eur(R.totale)}\n\n${T.map(t=>`${t.da} deve dare a ${t.a} ${eur(t.eur)} (${yen(t.eur*cambioOra())})`).join('\n')||'Siamo tutti in pari'}`}
function csvSpese(){const P=V.viaggio.viaggiatori,cb=cambioOra(),righe=[['Data','Cosa','Categoria','Importo','Valuta','Euro','Pagato da','Nota',...P.map(p=>'Parte '+p+' (€)')]],n=x=>String(x).replace('.',',');
 speseL().reverse().forEach(s=>{const e=CASSA.inEuro(s,cb),q=CASSA.quote(s),f=e/s.importo;righe.push([s.data||'',s.titolo,s.modo==='rimborso'?'Rimborso':catDi(s.cat)[2],n(s.oi),s.ov,n(e.toFixed(2)),s.paga,s.testo,...P.map(p=>q[p]?n((q[p]*f).toFixed(2)):'')])});
 const csv='\ufeff'+righe.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(';')).join('\n'),an=ANDR();if(an&&an.condividiFile){an.condividiFile(CIFRA.b64(new TextEncoder().encode(csv)),'big-in-japan-spese.csv','text/csv');return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='big-in-japan-spese.csv';a.click()}
document.addEventListener('click',e=>{const t=e.target,q=s=>t.closest(s),f=$('#sform');let x;
 if(q('[data-spfil]')){store.set('bij:spfil',q('[data-spfil]').dataset.spfil);renderView();return}
 if(q('[data-spcondividi]')){const m=testoConti(),a=ANDR();if(a&&a.condividiTesto)a.condividiTesto(m);else if(navigator.share)navigator.share({text:m}).catch(()=>{});else navigator.clipboard.writeText(m).then(()=>toast('Conti copiati'));return}
 if(q('[data-comespesa]')){leggiFoto(DFILE);return}if(q('[data-comedoc]')){formDoc(DFILE);return}
 if(x=q('[data-scontrino]')){apriScontrino(x.dataset.scontrino);return}
 if(!f)return;
 if(q('[data-euro]')){q('[data-euro]').hidden=true;const l=f.euro.closest('label');l.hidden=false;f.euro.focus();return}
 if(x=q('[data-altro]')){f.importo.value=nfm(+x.dataset.altro,+x.dataset.altro%1?2:0);f.euro.value='';anteprima();return}
 if(x=q('[data-sugg]')){f.titolo.value=x.dataset.sugg;f.cat.value=SCONTRINI.categoria(x.dataset.sugg)||'altro';anteprima();return}
 if(q('[data-tutti]')){f.modo.value='uguale';PERSONE.forEach(n=>f['p_'+n].checked=true);anteprima();return}
 if(q('[data-vpiu]')){FVOCI.push({nome:'',importo:0,chi:new Set(PERSONE)});disegnaVoci();const v=f.querySelectorAll('.voce');v[v.length-1].querySelector('input').focus();anteprima();return}
 if(x=q('.voce')){const v=FVOCI[+x.dataset.voce],c=q('[data-vc]');if(q('[data-vx]')){FVOCI.splice(+x.dataset.voce,1);disegnaVoci();anteprima()}else if(c&&v){const n=c.dataset.vc;if(v.chi.size===PERSONE.length)v.chi=new Set([n]);else v.chi.has(n)?v.chi.delete(n):v.chi.add(n);x.querySelectorAll('[data-vc]').forEach(b=>b.setAttribute('aria-pressed',v.chi.has(b.dataset.vc)));anteprima()}return}
 if(x=q('[data-spdel]')){if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Elimina per tutti?';return}const k=f.dataset.k;$('#sheet').classList.remove('on');mettiSpesa(k,null);if(GRU&&FB)FB.Db.set(refG(`file/sp-${k}/0`),null).catch(()=>{});toast('Spesa eliminata')}});
document.addEventListener('input',e=>{const t=e.target,f=$('#sform');if(t.closest('[data-conv]')){converti();return}
 if(t.matches('[data-spcerca]')){const z=t.value.trim().toLowerCase();document.querySelectorAll('.spg').forEach(g=>{let n=0;g.querySelectorAll('.spesa').forEach(r=>{const ok=!z||r.dataset.cerca.includes(z);r.hidden=!ok;n+=ok});g.hidden=!n});return}
 if(!f||!f.contains(t))return;const v=t.closest('.voce');if(v){const o=FVOCI[+v.dataset.voce];if(t.matches('[data-vn]'))o.nome=t.value;if(t.matches('[data-vi]'))o.importo=SCONTRINI.numero(t.value,f.valuta.value)||0}
 if(t.name==='titolo'){const c=SCONTRINI.categoria(t.value);if(c&&!f.dataset.catman)f.cat.value=c}if(t.name==='cat')f.dataset.catman=1;
 if(t.name&&t.name.startsWith('p_')&&f.modo.value!=='uguale')f.modo.value='uguale';
 if(['importo','valuta','data'].includes(t.name)&&f.dataset.sure){delete f.dataset.sure;f.querySelector('.sdop').hidden=true}
 if(t.name==='modo'&&t.value==='voci'&&!FVOCI.length){FVOCI.push({nome:'',importo:0,chi:new Set(PERSONE)});disegnaVoci()}else if(t.name==='modo'&&t.value==='voci')disegnaVoci();
 if(t.name==='valuta')f.euro.value='';anteprima()});
document.addEventListener('change',e=>{const t=e.target;if(t.matches('[data-spfoto]')){const F=[...t.files];t.value='';leggiFoto(F)}
 if(t.matches('[data-spallega]')&&t.files[0]){FFOTO=t.files[0];t.closest('label').querySelector('.fal').textContent='Foto allegata: cambiala'}if(t.closest('[data-spelenco]'))contaElenco()});
document.addEventListener('submit',e=>{const f=e.target;if(f.matches('[data-spelenco]')){e.preventDefault();salvaElenco(f)}
 if(f.matches('[data-conv]')){e.preventDefault();const n=SCONTRINI.numero(f.man.value,'EUR');if(!(n>50&&n<400)){toast('Scrivi quanti yen vale un euro, per esempio 183,20');return}const o={valore:n,t:Date.now(),fonte:'scritto da '+(IO||'')};store.set('bij:cambio',o);if(FB&&IO)salva('cassa/cambio',{...o,autore:IO}).catch(()=>toast('Non salvato'));else CAMBIO=o;$('#sheet').classList.remove('on');toast('Cambio del gruppo aggiornato');renderView()}},true);
document.addEventListener('paste',e=>{if(location.hash!=='#spese')return;const F=[...(e.clipboardData&&e.clipboardData.files||[])].filter(f=>/^image/.test(f.type));if(F.length){e.preventDefault();leggiFoto(F)}});
addEventListener('online',()=>setTimeout(mandaSpese,1500));

/* ---------- documenti: biglietti e file del gruppo, cifrati (cifra.js) ---------- */
let GRU=store.get('bij:gruppo',null),DOCF=[],DOCD={},RIC={},RISP={},QUI=new Set(),SBL=false,DFILE=[];
const DTIPI={treno:['Treno','treno'],volo:['Volo','aereo'],hotel:['Alloggio','letto'],biglietto:['Ingresso','biglietto'],assicurazione:['Assicurazione','scudo'],altro:['Altro','foglio']};
Object.assign(IP,{aereo:'<path d="M10.5 13.5 3 11l1.5-1.5 7 .5 4.5-4.5a2 2 0 0 1 3 3L14.500 13l.5 7-1.500 1.500-2.500-7.500L7 17.500V20l-1.500 1.500-1-3.500-3.500-1L2.500 15.500H5z"/>',scudo:'<path d="M12 3l7 3v5c0 5-3 8.500-7 10-4-1.500-7-5-7-10V6z"/><path d="m9 12 2 2 4-4"/>',foglio:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',piu:'<path d="M12 5v14M5 12h14"/>',matita:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',condividi:'<path d="M12 15V4M8 7l4-4 4 4M5 13v7h14v-7"/>',lucchetto:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.5"/>',fumetto:'<path d="M4 5h16v11H11l-5 4v-4H4z"/>',orologio:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'});
const refG=p=>FB.Db.ref(FB.db,`viaggi/${GRU.ramo}/${p}`);
const LINKG=c=>`https://angeloberardi.github.io/big-in-japan/#gruppo=${CIFRA.norma(c)}`;
const diChi=d=>(SPU['doc-'+d.id]||{}).chi||d.chi;
const docs=()=>[...DOCF.map(d=>({...d,fisso:true,per:[diChi(d)]})),...Object.entries(DOCD).map(([id,d])=>({...d,id,per:Object.keys(d.per||{})}))].sort((a,b)=>(a.data||'9').localeCompare(b.data||'9')||(a.parte||'').localeCompare(b.parte||'')||(a.t||0)-(b.t||0));
const mio=d=>!d.per.length||!IO||d.per.includes(IO);
const EVTIPO={treno:['treno'],volo:['volo'],hotel:['hotel'],bus:['treno'],evento:['biglietto'],attivita:['biglietto'],visita:['biglietto']};
/* il documento giusto per una tappa: stesso giorno e stesso tipo, prima il mio */
function docTappa(e){if(!GRU||e.prop)return null;const g=V.giorni[e.orig??e.d],T=EVTIPO[e.tipo]||[],L=docs().filter(d=>d.data===g.data&&T.includes(d.tipo)&&(!d.parte||d.parte===e.ora||d.parte===(e.mod?null:e.ora))&&mio(d));return L[0]||null}
async function sblocca(codice){if(SBL)return;const c=CIFRA.norma((String(codice).match(/gruppo[=/]([A-Za-z0-9-]+)/)||[0,codice])[1]);if(c.length<4){toast('Scrivi la password del gruppo');return}
 if(!crypto.subtle){toast('Aprite il sito da https per entrare');return}
 const bt=$('#login [data-gform] [type=submit]');if(bt){bt.disabled=true;bt.textContent='Un momento…'}SBL=true;aggiorna();const fine=t=>{SBL=false;if(bt){bt.disabled=false;bt.textContent='Entra'}aggiorna();toast(t)};
 try{const k=await CIFRA.deriva(c),byte=async u=>{const r=await fetch(u);if(!r.ok)throw{rete:1};return new Uint8Array(await r.arrayBuffer())},D=await byte('data/documenti.bin');let m=null,L=null;
  if(c.length===12)try{L=await CIFRA.decifraJ(k.chiave,D);m={...k,codice:c}}catch(e){}
  if(!m){const I=await byte('data/ingresso.bin');try{m=await CIFRA.decifraJ(k.chiave,I)}catch(e){fine('Password sbagliata: riprova');return}L=await CIFRA.decifraJ(m.chiave,D)}
  GRU=m;store.set('bij:gruppo',GRU);DOCF=L;collegaGruppo();sincroAndroid();toast('Benvenuto')}catch(e){fine('Serve la rete per entrare la prima volta');return}
 SBL=false;$('#login').classList.remove('on');renderView();if(!IO)setTimeout(accesso,150)}
async function caricaFissi(){if(!GRU)return;try{const r=await fetch('data/documenti.bin');DOCF=await CIFRA.decifraJ(GRU.chiave,new Uint8Array(await r.arrayBuffer()));aggiorna()}catch(e){}
 try{QUI=new Set(await CIFRA.chiavi())}catch(e){}}
function collegaGruppo(){if(!GRU||!FB||collegaGruppo.on)return;collegaGruppo.on=true;
 const su=(n,f)=>FB.Db.onValue(refG(n),x=>{f(x.val()||{});applica();NLOAD[n]=1;aggiorna()},()=>{});
 su('documenti',v=>{DOCD=v;store.set('bij:db:documenti',v);NLOAD.documenti=1;setTimeout(scaricaDoc,50)});su('spunte',v=>{PREN=v;store.set('bij:db:pren',v)});su('commenti/avvisi',v=>{AVV=v;store.set('bij:db:avvisi',v)});su('commenti/app',v=>{RIC=v});mandaCoda()}
/* ogni file si scarica da solo e resta sul telefono, così c'è anche senza rete */
let SCA=false;async function scaricaDoc(){if(SCA||!GRU)return;SCA=true;try{QUI=new Set(await CIFRA.chiavi());let n=0;for(const[id,d]of Object.entries(DOCD))if(d.parti>0&&!QUI.has(id)){try{await prendi(id,d);n++}catch(e){}}
  for(const k of QUI)if(!DOCD[k]&&NLOAD.documenti&&!k.startsWith('sp-')){await CIFRA.togli(k);QUI.delete(k)}if(n)aggiorna()}catch(e){}SCA=false}
async function prendi(id,d){let s=null;try{s=await CIFRA.leggi(id)}catch(e){}if(s)return s;if(!FB)throw Error('rete');
 const P=[];for(let n=0;n<d.parti;n++){const v=(await FB.Db.get(refG(`file/${id}/${n}`))).val();if(typeof v!=='string')throw Error('incompleto');P.push(v)}
 s=P.join('');try{await CIFRA.metti(id,s);QUI.add(id)}catch(e){}return s}
const contenuto=async d=>CIFRA.decifra(GRU.chiave,CIFRA.da64(await prendi(d.id,d)));

/* aspetto: il treno è un biglietto giapponese, il resto una riga semplice */
const chiSono=d=>d.per.length?`<span class="dchi">${d.per.map(n=>avatar(n,22)).join('')}</span>`:'<span class="dchi">per tutti</span>';
function cartaTreno(L,tutti){const d=L.find(x=>x.per.includes(IO))||L[0];
 return`<div class="kippu"><button class="ktop" data-doc="${esc(d.id)}"><span class="kd">${esc(fmt(d.data,{weekday:'long',day:'numeric',month:'long'}))}</span>
 <span class="kst"><span><b lang="ja">${esc(d.daJa)}</b><small>${esc(d.da)}</small></span><i aria-hidden="true"></i><span><b lang="ja">${esc(d.aJa)}</b><small>${esc(d.a)}</small></span></span>
 <span class="kora"><span><b>${esc(d.parte)}</b> parte</span><span><b>${esc(d.arriva)}</b> arriva</span><span>${esc(d.treno)}</span></span>
 ${tutti?'':`<span class="kposto">Carrozza <b>${esc(d.carrozza)}</b> Posto <b>${esc(d.posto)}</b><em>Mostra il QR</em></span>`}</button>
 ${tutti?`<div class="kper">${L.map(x=>`<button data-doc="${esc(x.id)}">${avatar(x.per[0],24)}<span>${esc(x.per[0])}</span><b>${esc(x.posto)}</b></button>`).join('')}</div>`:''}</div>`}
const rigaDoc=d=>`<button class="driga" data-doc="${esc(d.id)}"><span class="dic">${ico(DTIPI[d.tipo]?.[1]||'foglio',20)}</span><span class="dtx"><b>${esc(d.titolo)}</b><small>${[d.data?corto(d.data):'',(DTIPI[d.tipo]||DTIPI.altro)[0],inCoda(d.id)?'per ora solo su questo telefono':d.parti>0&&!QUI.has(d.id)?'da scaricare':''].filter(Boolean).map(esc).join(', ')}</small></span>${chiSono(d)}</button>`;
function elencoDoc(L,tutti){const T={},out=[];L.forEach(d=>{if(d.fisso){const k=d.data+d.treno;if(!T[k]){T[k]=[];out.push(['t',T[k]])}T[k].push(d)}else out.push(['d',d])});return out.map(([t,x])=>t==='t'?cartaTreno(x,tutti):rigaDoc(x)).join('')}
function boxCodice(){return SBL?'<div class="box"><h3>Un momento…</h3><p>Apro i biglietti.</p></div>':`<form class="box gform" data-gform data-f2><h3>Password del gruppo</h3><p>Si scrive una volta sola, poi biglietti e prenotazioni restano su questo telefono anche senza rete.</p><input name="codice" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="200" placeholder="Password" aria-label="Password del gruppo" required><button class="btn pri big" type="submit">Entra</button></form>`}
/* arrivati dal link con il browser di un telefono Android: un solo tasto, che porta nell'app */
let DALINK=false;const vEntra=()=>`<div class="pad entra"><h1 class="disp">I tuoi biglietti</h1><p>Aprili nell'app: restano sul telefono anche senza rete.</p><a class="btn pri big" href="biginjapan://gruppo/${esc(GRU.codice)}">Apri nell'app</a><a class="btn big" href="${APK}">Non ho ancora l'app: scaricala</a><p class="muted">Dopo averla installata, torna qui e tocca «Apri nell'app».</p><button class="btn" data-resta>Continua nel browser</button></div>`;
function vDocumenti(){const testa='<h1 class="disp" style="font-size:28px;margin:4px 0 12px">Biglietti e prenotazioni</h1>';if(!GRU)return`<div class="pad">${testa}${boxCodice()}</div>`;if(DALINK)return vEntra();
 const tutti=!IO||store.get('bij:dtutti',false),oggi=adesso(fusoOra()).data,L=docs().filter(d=>tutti||mio(d)),att=L.filter(d=>!d.data||d.data>=oggi),pas=L.filter(d=>d.data&&d.data<oggi);
 return`<div class="pad">${testa}
 <div class="ptabs" role="tablist"><button role="tab" aria-selected="${!tutti}" data-dtutti="0">I miei</button><button role="tab" aria-selected="${tutti}" data-dtutti="1">Di tutti</button></div>
 <div class="duebtn"><button class="btn pri" data-pren>${ico('piu')} Prenotazione</button><button class="btn" data-docnuovo>${ico('foglio')} Foto o PDF</button></div>
 ${att.length?elencoDoc(att,tutti):'<p class="muted">Qui compaiono carte d\'imbarco, conferme e biglietti. Aggiungi il primo.</p>'}
 ${(()=>{const P=prenotazioni().filter(x=>x.g.data>=oggi);return P.length?`<h2 class="sec">Prenotazioni</h2>${P.map(rigaPren).join('')}`:''})()}
 ${pas.length?`<details class="tolte"><summary>Già usati (${pas.length})</summary>${elencoDoc(pas,tutti)}</details>`:''}
 <div class="box" style="margin-top:24px"><h3>Fai entrare gli altri</h3><p>Manda il link nella chat del gruppo: basta toccarlo e i biglietti si aprono. Chi ha il link li vede tutti, quindi solo a voi sei.</p><button class="btn pri" data-invita>${ico('condividi')} Condividi il link</button></div></div>`}

/* schermo pieno: biglietto con QR oppure file */
const ovB=()=>$('#bigl');let BIGL=null,WL=null;
function luce1(on){const a=ANDR();try{a&&a.luminosita&&a.luminosita(on)}catch(e){}if(on&&navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{if(!BIGL)w.release();else WL=w}).catch(()=>{});if(!on&&WL){WL.release().catch(()=>{});WL=null}}
function chiudiB(){BIGL=null;luce1(false);ovB().innerHTML=''}
function apriDoc(id){const d=docs().find(x=>x.id===id),o=ovB();if(!d){toast('Documento non trovato');return}BIGL=id;o.classList.add('on');
 const testa=t=>`<div class="btesta"><button class="bx" data-bchiudi aria-label="Chiudi">×</button><b>${esc(t)}</b></div>`;
 if(d.fisso){luce1(true);const L=docs().filter(x=>x.fisso&&x.data===d.data);
  o.innerHTML=`${testa(d.titolo)}<div class="bpers" role="group" aria-label="Biglietto di">${L.map(x=>`<button data-doc="${esc(x.id)}" aria-pressed="${x.id===id}">${avatar(x.per[0],30)}<small>${esc(x.per[0])}</small></button>`).join('')}</div>
  <div class="bqr"><img src="${d.qr}" alt="QR del biglietto di ${esc(d.per[0])}"></div>
  <div class="bposto"><span>Carrozza<b>${esc(d.carrozza)}</b></span><span>Posto<b>${esc(d.posto)}</b></span><span>Parte<b>${esc(d.parte)}</b></span></div>
  <p class="bnota">${esc(d.treno)}, ${esc(lungo(d.data))}. Appoggia il QR al lettore dei tornelli dello shinkansen, all'ingresso e all'uscita. È anche il tuo biglietto a bordo.</p>
  <p class="bcod">${esc(d.codice)}<br><small>Prenotazione ${esc(d.prenotazione)}</small></p>
  <div class="acts"><button class="btn" data-borig>Biglietto originale</button>${IO?`<button class="btn" data-bposto>Cambia posto</button>`:''}<button class="btn" data-bcond>${ico('condividi')} Condividi</button></div>`;return}
 o.innerHTML=`${testa(d.titolo)}<p class="bnota">${[d.data?lungo(d.data):'',d.per.length?'di '+d.per.join(', '):'per tutti','aggiunto da '+d.autore].filter(Boolean).map(esc).join(', ')}</p><div class="bseg"></div><div class="bfile">${d.parti>0?'<p class="muted">Apro il documento…</p>':''}</div>
 <div class="acts">${d.parti>0?`<button class="btn" data-bcond>${ico('condividi')} Condividi</button><button class="btn" data-bapri>Apri con un'altra app</button>`:''}${IO?`<button class="btn" data-bdel>Elimina per tutti</button>`:''}</div>`;
 if(d.cif)CIFRA.decifraJ(GRU.chiave,d.cif).then(x=>{const b=o.querySelector('.bseg');if(BIGL===id&&b&&x.nota)b.innerHTML=`<p class="bnote">${esc(x.nota)}</p>`}).catch(()=>{});
 if(d.parti>0)mostraFile(d,o.querySelector('.bfile')).catch(()=>{if(BIGL===id)o.querySelector('.bfile').innerHTML='<p class="muted">Questo documento non è ancora sul telefono: riapritelo quando c\'è rete.</p>'})}
async function mostraFile(d,box){const u=await contenuto(d);if(BIGL!==d.id)return;
 if(/^image\//.test(d.mime)){luce1(true);const i=new Image();i.alt=d.titolo;i.src=URL.createObjectURL(new Blob([u],{type:d.mime}));box.innerHTML='';box.append(i);return}
 if(d.mime==='application/pdf'){const P=await import('./vendor/pdfjs/pdf.min.mjs');P.GlobalWorkerOptions.workerSrc='vendor/pdfjs/pdf.worker.min.mjs';
  const pdf=await P.getDocument({data:u.slice(),isEvalSupported:false}).promise;if(BIGL!==d.id)return;box.innerHTML='';luce1(true);
  for(let n=1;n<=Math.min(pdf.numPages,20);n++){const pg=await pdf.getPage(n),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(1600,Math.max(900,box.clientWidth*Math.min(devicePixelRatio||1,3)))/v0.width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;if(BIGL!==d.id)return;box.append(c);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise}return}
 box.innerHTML='<p class="muted">Questo tipo di file si apre con un\'altra app.</p>'}
const estensione=m=>({'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[m]||'bin');
async function fileDi(d){if(d.fisso){const[h,b]=d.orig.split(',');return{b64:b,mime:'image/webp',nome:`shinkansen-${d.data}-${d.posto}.webp`}}return{b64:CIFRA.b64(await contenuto(d)),mime:d.mime,nome:`${slug(d.titolo)||'documento'}.${estensione(d.mime)}`}}
async function fuori(d,modo){try{const f=await fileDi(d),a=ANDR();if(a&&a.condividiFile){if(!(modo==='apri'?a.apriFile(f.b64,f.nome,f.mime):a.condividiFile(f.b64,f.nome,f.mime)))toast('Nessuna app sul telefono apre questo file');return}
  const F=new File([CIFRA.da64(f.b64)],f.nome,{type:f.mime});if(modo!=='apri'&&navigator.canShare&&navigator.canShare({files:[F]})){await navigator.share({files:[F],title:d.titolo});return}
  const l=document.createElement('a');l.href=URL.createObjectURL(F);if(modo==='apri')l.target='_blank';else l.download=f.nome;l.click()}catch(e){if(e.name!=='AbortError')toast('Non riuscito: serve la rete per scaricarlo')}}
function cambiaPosto(d){const L=docs().filter(x=>x.fisso&&x.data===d.data),s=$('#sheet');CMID=null;s.classList.add('on');
 s.querySelector('.sheet').innerHTML=`<h2>Di chi è il posto ${esc(d.posto)}?</h2><p class="lead">Scegliendo un nome, i due posti si scambiano per tutti.</p><div class="who">${L.map(x=>`<button data-scambia="${esc(d.id)}|${esc(x.id)}" aria-pressed="${x.id===d.id}">${avatar(x.per[0],46)}<b>${esc(x.per[0])}</b><small>${esc(x.posto)}</small></button>`).join('')}</div><button class="btn" data-chiudi>Annulla</button>`}
async function scambia(a,b){if(a===b)return;const A=docs().find(x=>x.id===a),B=docs().find(x=>x.id===b),u=chi=>({chi,autore:IO,t:Date.now()});
 try{await FB.Db.update(FB.ref('spunte'),{['doc-'+a]:u(B.per[0]),['doc-'+b]:u(A.per[0])});toast(`Posto ${A.posto} a ${B.per[0]}, ${B.posto} a ${A.per[0]}`)}catch(e){toast('Non salvato: riprova con la rete')}}

/* aggiungere un documento */
function formDoc(F){if(!GRU){entrata();return}if(!IO){accesso();return}DFILE=F||[];CMID=null;const s=$('#sheet'),oggi=adesso(fusoOra()).data;s.classList.add('on');
 s.querySelector('.sheet').innerHTML=`<form data-docform data-f2><h2>Aggiungi un documento</h2><p class="lead">Carta d'imbarco, biglietto o conferma. Lo vede tutto il gruppo, cifrato.</p>
 <label class="dfile"><input type="file" name="file" multiple accept="image/*,application/pdf">${ico('foglio',22)}<span class="dfn">Scegli un file o scatta una foto</span></label>
 <label>Cosa<input name="titolo" maxlength="120" required placeholder="es. Carta d'imbarco AZ 0792"></label>
 <div class="cats" role="group" aria-label="Tipo">${Object.entries(DTIPI).map(([k,[n,i]],j)=>`<label><input type="radio" name="tipo" value="${k}" ${k==='volo'?'checked':''}><span>${ico(i)} ${n}</span></label>`).join('')}</div>
 <label>Giorno<select name="data"><option value="">Senza un giorno</option>${V.giorni.map((g,i)=>`<option value="${g.data}" ${g.data===oggi?'selected':''}>${i+1} · ${esc(corto(g.data))} · ${esc(g.titolo)}</option>`).join('')}</select></label>
 <label>Di chi è <small>nessun nome: è di tutti</small></label><div class="dper">${PERSONE.map(n=>`<label><input type="checkbox" name="per" value="${n}" ${n===IO?'checked':''}><span>${avatar(n,30)}${n}</span></label>`).join('')}</div>
 <label>Codice o note <small>(facoltativo)</small><textarea name="nota" maxlength="1500" rows="2" placeholder="es. codice di prenotazione, gate, posto"></textarea></label>
 <div class="acts"><button class="btn pri" type="submit">Aggiungi per tutti</button><button class="btn" type="button" data-chiudi>Annulla</button></div></form>`;nomiFile()}
function nomiFile(){const f=$('[data-docform]');if(!f)return;f.querySelector('.dfn').textContent=DFILE.length?DFILE.map(x=>x.name).join(', '):'Scegli un file o scatta una foto';f.querySelector('.dfile').classList.toggle('ok',!!DFILE.length);
 if(DFILE.length&&!f.titolo.value){const n=DFILE[0].name.replace(/\.[a-z0-9]+$/i,'').replace(/[_-]+/g,' ').trim();if(n&&!/^(img|image|screenshot|foto|\d)/i.test(n))f.titolo.value=n.slice(0,120);
  if(/board|imbarco|pass|az ?\d/i.test(n))f.tipo.value='volo';else if(/hotel|booking/i.test(n))f.tipo.value='hotel'}}
/* le foto grandi si riducono, abbastanza da lasciare leggibili i QR */
async function comprimi(f){if(!/^image\//.test(f.type)||(f.size<1.5e6&&/jpeg|png|webp/.test(f.type)))return f;try{const b=await createImageBitmap(f),k=Math.min(1,2400/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);const o=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));return o||f}catch(e){return f}}
async function salvaDoc(f){const b=f.querySelector('[type=submit]'),nota=f.nota.value.trim(),per={};f.querySelectorAll('[name=per]:checked').forEach(i=>per[i.value]=true);
 if(!DFILE.length&&!nota){toast('Scegli un file oppure scrivi un codice');return}const pr=Object.keys(per).length&&Object.keys(per).length<PERSONE.length?per:null,t=f.titolo.value.trim(),meta={tipo:f.tipo.value,...(f.data.value?{data:f.data.value}:{})};b.disabled=true;b.textContent='Preparo…';let n=0;
 try{for(const x of DFILE){n++;if(!await accodaFile(x,{...meta,titolo:t+(DFILE.length>1?` (${n} di ${DFILE.length})`:'')},nota,pr)){b.disabled=false;b.textContent='Aggiungi per tutti';return}}
  if(!DFILE.length){const o={...meta,titolo:t,parti:0,autore:IO,t:Date.now(),cif:await CIFRA.cifraJ(GRU.chiave,{nota})};if(pr)o.per=pr;scrivi('g','documenti/'+nuovaK(),o)}
  DFILE=[];$('#sheet').classList.remove('on');toast('Documento salvato');if(location.hash!=='#documenti')location.hash='#documenti';else renderView()}catch(e){toast('Non riesco a leggere questo file');b.disabled=false;b.textContent='Aggiungi per tutti'}}
async function eliminaDoc(id){const d=DOCD[id];if(!d)return;if(inCoda(id)){CODAG=CODAG.filter(x=>x.p!=='documenti/'+id);store.set('bij:coda-gen',CODAG);delete DOCD[id];CIFRA.togli(id).catch(()=>{});ovB().classList.remove('on');chiudiB();renderView();toast('Documento eliminato');return}try{const u={['documenti/'+id]:null};for(let n=0;n<(d.parti||0);n++)u[`file/${id}/${n}`]=null;for(const[k]of Object.entries(u).reverse())await FB.Db.set(refG(k),null);CIFRA.togli(id).catch(()=>{});ovB().classList.remove('on');chiudiB();toast('Documento eliminato')}catch(e){toast('Non eliminato: riprova con la rete')}}

/* aggiungere qualsiasi cosa, da ogni pagina */
function menuPiu(){if(!IO){accesso();return}const s=$('#sheet'),g=filter!=null?V.giorni[filter].data:'';CMID=null;s.classList.add('on');
 const v=(a,i,t)=>`<button ${a}><span>${ico(i,24)}</span>${t}</button>`;
 s.querySelector('.sheet').innerHTML=`<h2>Cosa aggiungi?</h2><div class="pgrid">${v('data-spesa="nuova"','borsa','Spesa')}<label><input type="file" data-spfoto multiple accept="image/*,application/pdf"><span>${ico('foto',24)}</span>Spesa da foto</label>${v(`data-pren="${g}"`,'biglietto','Prenotazione')}${v('data-avviso','fumetto','Avviso al gruppo')}${v(`data-tappa="${g}"`,'calendario','Tappa')}${v(`data-nuova="${g}|"`,'su','Proposta da votare')}${v('data-docnuovo','foglio','Foto o PDF')}<a href="#piano" data-ptab="posti" data-chiudi><span>${ico('stella',24)}</span>Posto da segnalare</a>${v(`data-vaidiario="${g}"`,'matita','Pagina di diario')}${v('data-richiesta','scintille','Problema o idea')}</div><button class="btn big" data-chiudi>Annulla</button>`}
/* richieste per l'app: Claude le legge ogni giorno, le risposte arrivano con data/risposte.json */
function formRichiesta(){if(!GRU){entrata();return}const s=$('#sheet');CMID=null;s.classList.add('on');s.querySelector('.sheet').innerHTML=`<form data-ricform data-f2><h2>Problema o idea</h2><p class="lead">Le segnalazioni si leggono una volta al giorno. Se si può fare, la modifica arriva a tutti da sola.</p><label>Cosa succede, o cosa vorresti<textarea name="testo" maxlength="500" rows="4" required placeholder="es. vorrei vedere i konbini vicino all'hotel"></textarea></label><div class="acts"><button class="btn pri" type="submit">Invia</button><button class="btn" type="button" data-chiudi>Annulla</button></div></form>`;setTimeout(()=>s.querySelector('textarea').focus(),50)}
const RST={fatta:'Fatta',lavoro:'In lavorazione',no:'Non si può',domanda:'Serve un chiarimento'};
function boxRichieste(){const L=Object.entries(RIC).map(([k,v])=>({...v,k,r:RISP[k]})).sort((a,b)=>b.t-a.t);
 return`<h2 class="sec">Migliora l'app</h2><p class="muted" style="margin-top:-4px">Chiunque può chiedere una modifica. Quando è pronta arriva a tutti, senza reinstallare.</p>${L.length?`<ul class="lvlist">${L.slice(0,12).map(v=>`<li class="lv ric"><span>${avatar(v.autore,24)}</span><div><p>${esc(v.testo)}</p>${v.r?`<small><b>${esc(RST[v.r.stato]||'')}</b>${v.r.testo?'. '+esc(v.r.testo):''}</small>`:'<small>In attesa</small>'}</div></li>`).join('')}</ul>`:''}<button class="btn" data-richiesta>${ico('scintille')} Segnala un problema o un'idea</button>`}

/* app Android: il sito si aggiorna da solo; qui si controlla solo il contenitore */
let AGG=null;const VERS=()=>{const a=ANDR();try{return a&&a.versione?a.versione():0}catch(e){return 0}};
async function controllaApk(){if(!INAPP)return;if(VERS()<9){AGG='vecchia';aggiorna();return}if(Date.now()-store.get('bij:apkt',0)<6*36e5&&!store.get('bij:apkn',0))return;
 try{const j=await(await fetch('https://api.github.com/repos/AngeloBerardi/big-in-japan/releases/tags/android')).json(),n=+((j.body||'').match(/versione:\s*(\d+)/i)||[])[1]||0;store.set('bij:apkt',Date.now());store.set('bij:apkn',n>VERS()?n:0);AGG=n>VERS()?'nuova':null;if(AGG)aggiorna()}catch(e){}}
const boxAgg=()=>!AGG?'':`<div class="box agg"><h3>${AGG==='vecchia'?'Installa l\'ultima versione dell\'app':'Aggiornamento dell\'app'}</h3><p>${AGG==='vecchia'?'È l\'ultima da installare a mano, poi si aggiorna da sola. Scaricala, installala ed entra con la password del gruppo, poi disinstalla questa.':'Basta un tocco. L\'app si chiude da sola: riaprila dopo qualche secondo.'}</p>${AGG==='vecchia'?`<a class="btn pri" href="${APK}">Scarica</a>`:'<button class="btn pri" data-aggapp>Aggiorna</button>'}</div>`;
addEventListener('bij-aggiorna',e=>{toast(e.detail==='errore'?'Aggiornamento non riuscito: riprova con una rete migliore':'Pronto: conferma l\'installazione');const b=$('[data-aggapp]');if(b){b.disabled=false;b.textContent='Aggiorna'}});
/* «Condividi» da un'altra app Android */
function arrivati(){const a=ANDR();if(!a||!a.condivisi)return;let L=[];try{L=JSON.parse(a.condivisi()||'[]')}catch(e){}if(!L.length)return;
 if(L.some(x=>x.troppo))toast('Un file supera 12 MB e non è stato preso');const F=L.filter(x=>x.b64).map(x=>new File([CIFRA.da64(x.b64)],x.nome,{type:x.mime}));if(F.length){menuCondiviso(F);return}
 const t=L.find(x=>x.testo);if(t){const u=(t.testo.match(/https:\/\/\S+/)||[])[0]||'',n=t.testo.replace(u,'').trim().split('\n')[0].slice(0,120);apriForm(null,null,{nome:n});setTimeout(()=>{const f=$('#pform');if(f&&u)f.link.value=u},60)}}
addEventListener('bij-condivisi',arrivati);
document.addEventListener('click',async e=>{const t=e.target,q=s=>t.closest(s);let x;
 if(q('#piu')){menuPiu();return}
 if(x=q('[data-doc]')){apriDoc(x.dataset.doc);return}
 if(q('[data-docnuovo]')){formDoc();return}
 if(x=q('[data-tappa]')){apriForm(x.dataset.tappa||null,null,null,true);return}
 if(x=q('[data-vaidiario]')){$('#sheet').classList.remove('on');const st=stato(),i=x.dataset.vaidiario?V.giorni.findIndex(g=>g.data===x.dataset.vaidiario):st.fase==='durante'?st.i:0;setTimeout(()=>{location.hash='#g'+(i+1);setTimeout(()=>{const f=$('[data-dform] textarea');if(f){f.scrollIntoView({block:'center'});f.focus()}},250)},60);return}
 if(q('[data-resta]')){DALINK=false;renderView();return}
 if(q('[data-richiesta]')){formRichiesta();return}
 if(x=q('[data-dtutti]')){store.set('bij:dtutti',x.dataset.dtutti==='1');renderView();return}
 if(q('[data-invita]')){const m=`I nostri biglietti per il Giappone. Tocca il link e sei dentro:\n${LINKG(GRU.codice)}`,a=ANDR();if(a&&a.condividiTesto)a.condividiTesto(m);else if(navigator.share)navigator.share({text:m}).catch(()=>{});else navigator.clipboard.writeText(m).then(()=>toast('Link copiato'));return}
 if(q('[data-aggapp]')){const b=q('[data-aggapp]');b.disabled=true;b.textContent='Scarico…';try{ANDR().aggiornaApp(APK)}catch(e){}return}
 if(q('[data-bchiudi]')){ovB().classList.remove('on');chiudiB();return}
 if(BIGL&&q('#bigl')){const d=docs().find(y=>y.id===BIGL);if(!d)return;
  if(q('[data-borig]')){const b=ovB().querySelector('.bqr'),o=b.classList.toggle('orig');b.innerHTML=`<img src="${o?d.orig:d.qr}" alt="Biglietto">`;q('[data-borig]').textContent=o?'Solo il QR':'Biglietto originale';ovB().scrollTop=0;return}
  if(q('[data-bposto]')){ovB().classList.remove('on');chiudiB();setTimeout(()=>cambiaPosto(d),60);return}
  if(q('[data-bcond]')){fuori(d);return}if(q('[data-bapri]')){fuori(d,'apri');return}
  if(x=q('[data-bdel]')){if(x.dataset.sure)eliminaDoc(d.id);else{x.dataset.sure=1;x.textContent='Conferma: elimina per tutti';setTimeout(()=>{x.dataset.sure='';x.textContent='Elimina per tutti'},3500)}return}
  if(t.closest('.bfile')){t.closest('.bfile').classList.toggle('zoom')}}
 if(x=q('[data-scambia]')){const[a,b]=x.dataset.scambia.split('|');$('#sheet').classList.remove('on');scambia(a,b)}});
document.addEventListener('submit',async e=>{const f=e.target;if(f.matches('[data-gform]')){e.preventDefault();sblocca(f.codice.value);return}
 if(f.matches('[data-docform]')){e.preventDefault();salvaDoc(f);return}
 if(f.matches('[data-ricform]')){e.preventDefault();const tx=f.testo.value.trim(),b=f.querySelector('[type=submit]');if(!tx)return;b.disabled=true;
  scrivi('g','commenti/app/'+nuovaK(),{testo:tx.slice(0,500),autore:IO,t:Date.now()});$('#sheet').classList.remove('on');toast(FB?'Segnalazione inviata':'Parte appena torna la rete')}},true);
document.addEventListener('change',e=>{if(e.target.matches('[data-docform] [name=file]')){DFILE=[...e.target.files];nomiFile()}});

/* ---------- compagno di viaggio: password, scritture che resistono senza rete, prenotazioni, avvisi, percorsi ---------- */
/* Il ramo segreto del gruppo usa gli stessi nodi del database: spunte (codici delle prenotazioni), commenti/avvisi, commenti/app (richieste). */
let PREN=store.get('bij:db:pren',{}),AVV=store.get('bij:db:avvisi',{}),CODAG=store.get('bij:coda-gen',[]),SOLOQUI=false;
const refK=(b,p)=>b==='g'?refG(p):FB.ref(p);
function applica(){for(const{b,p,v}of CODAG){const[n,a,c]=p.split('/');if(b==='k'&&n==='proposte'){(PROP[a]=PROP[a]||{})[c]=v}else if(b==='g'){const o=n==='documenti'?DOCD:n==='spunte'?PREN:a==='avvisi'?AVV:RIC,k=n==='commenti'?c:a;if(v===null)delete o[k];else o[k]=v}}}
const inCoda=id=>CODAG.some(x=>x.p.split('/').pop()===id);
function scrivi(b,p,v,file){CODAG.push({b,p,v,file:file||0});store.set('bij:coda-gen',CODAG);applica();aggiorna();return mandaCoda()}
async function mandaCoda(){if(!FB||mandaCoda.on)return;mandaCoda.on=true;try{for(const x of[...CODAG]){if(x.b==='g'&&!GRU)continue;
   try{if(x.file){const s=await CIFRA.leggi(x.file),Z=1200000;for(let n=0;n<x.v.parti;n++)await FB.Db.set(refG(`file/${x.file}/${n}`),s.slice(n*Z,(n+1)*Z))}
    await FB.Db.set(refK(x.b,x.p),x.v&&{...x.v,...(x.p.startsWith('spunte')?{}:{uid:x.v.uid||FB.uid})});CODAG=CODAG.filter(y=>y!==x);store.set('bij:coda-gen',CODAG)}
   catch(e){if(/permission/i.test(e.code||e)){if(/^documenti/.test(x.p)){SOLOQUI=true;continue}CODAG=CODAG.filter(y=>y!==x);store.set('bij:coda-gen',CODAG);toast('Una modifica non è stata accettata')}else break}}}finally{mandaCoda.on=false}}
addEventListener('online',()=>setTimeout(mandaCoda,1500));

/* password: una volta sola per telefono */
function entrata(){const o=$('#login');o.classList.add('on');o.querySelector('.sheet').innerHTML=`<form data-gform data-f2 class="entrata"><h2>Big in Japan</h2><p class="lead">Scrivi la password del gruppo. La chiedo solo questa volta.</p><input name="codice" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="200" placeholder="Password" aria-label="Password del gruppo" required><button class="btn pri big" type="submit">Entra</button><button class="btn big" type="button" data-senza>Entra senza password</button><p class="muted">Senza password non vedi biglietti, codici e avvisi.</p></form>`;setTimeout(()=>{const i=o.querySelector('input');i&&i.focus()},80)}
const primoIngresso=()=>{if(!GRU&&!store.get('bij:senza',false))entrata();else if(!IO)accesso()};

/* prenotazioni: tappa già approvata + codice nel ramo segreto + spesa, se si scrive il costo */
const PTIPI={cibo:['Ristorante','cibo'],attivita:['Attività','biglietto'],treno:['Treno','treno'],volo:['Volo','aereo'],hotel:['Alloggio','letto'],altro:['Altro','foglio']};
const prenDi=id=>{const p=PREN[id];if(!p||p.stato==='no')return null;let m={};try{m=JSON.parse(p.codice||'{}')}catch(e){m={c:p.codice}}return{...p,cod:m.c||'',tipo:PTIPI[m.t]?m.t:'altro',link:/^https:\/\//.test(m.l||'')?m.l:''}};
const rigaCodice=c=>c?`<button class="pcod" data-copia="${esc(c)}"><span>Codice</span><b>${esc(c)}</b><em>Copia</em></button>`:'';
const codiceTappa=e=>{const p=e.prop&&prenDi(e.id);return p?`<div class="pren1"><span class="bgb pagato">Prenotato</span>${rigaCodice(p.cod)}${p.link?`<a class="lnk2" href="${esc(p.link)}" target="_blank" rel="noopener">Conferma</a>`:''}</div>`:''};
function prenotazioni(){return V.giorni.flatMap((g,i)=>tappe(i).map(e=>{const p=e.prop&&prenDi(e.id);if(!p&&e.fonte!=='prenotato')return null;if(!p&&/check-out/i.test(e.titolo))return null;return{e,g,i,cod:p?p.cod:'',tipo:p?p.tipo:({treno:'treno',volo:'volo',hotel:'hotel',bus:'treno'}[e.tipo]||'attivita')}}).filter(Boolean))}
const rigaPren=x=>`<div class="driga dpren"><span class="dic">${ico(PTIPI[x.tipo][1],20)}</span><a class="dtx" href="#g${x.i+1}" data-goto="${esc(x.e.id)}"><b>${esc(x.e.titolo)}</b><small>${esc(fmt(x.g.data,{weekday:'short',day:'numeric',month:'short'}))}${x.e.ora?', '+esc(x.e.ora):''}${inCoda(x.e.id)?', in attesa di rete':''}</small></a>${x.cod?`<button class="btn sm" data-copia="${esc(x.cod)}">${esc(x.cod.length>12?'Copia codice':x.cod)}</button>`:''}</div>`;
function formPren(data){if(!IO){accesso();return}if(!GRU){entrata();return}NUOVA={lat:null,lng:null};FFOTO=null;CMID=null;const s=$('#sheet'),oggi=adesso(fusoOra()).data,d0=data||(filter!=null?V.giorni[filter].data:oggi);s.classList.add('on');
 s.querySelector('.sheet').innerHTML=`<form data-prform data-f2 novalidate><h2>Nuova prenotazione</h2><p class="lead">Entra nel programma di tutti. Il codice lo vedete solo voi.</p>
 <div class="cats riga" role="group" aria-label="Tipo">${Object.entries(PTIPI).map(([k,[n,i]],j)=>`<label><input type="radio" name="tipo" value="${k}" ${j?'':'checked'}><span>${ico(i)} ${n}</span></label>`).join('')}</div>
 <label>Cosa<input name="titolo" maxlength="120" autocomplete="off" placeholder="es. Cena da Gonpachi"></label>
 <div class="row2b"><label>Giorno<select name="data">${V.giorni.map((g,i)=>`<option value="${g.data}" ${g.data===d0?'selected':''}>${esc(fmt(g.data,{weekday:'short',day:'numeric',month:'short'}))}</option>`).join('')}</select></label><label>Ora<input type="time" name="ora"></label></div>
 <label>Dove<input name="luogo" maxlength="120" autocomplete="off" placeholder="Cerca un luogo o incolla un link di Maps"></label><div class="sugg" id="sugg"></div><div class="posok" id="posok"></div>
 <label>Codice di prenotazione<input name="cod" maxlength="60" autocomplete="off" autocapitalize="characters" placeholder="facoltativo"></label>
 <details class="saltro"><summary>Costo, conferma e nota</summary><label>Costo totale</label><div class="simpo"><select name="val" aria-label="Valuta">${valuteOk().map(v=>`<option value="${v}" ${v===store.get('bij:ultval','JPY')?'selected':''}>${VLT[v][0]}</option>`).join('')}</select><input name="imp" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Costo"></div>
 <div class="slab"><b>Ha pagato</b></div>${sei('radio','paga',n=>n===IO)}<p class="muted">Con un costo nasce anche la spesa, divisa tra tutti: la correggete in Spese.</p>
 <label>Link della conferma<input name="link" maxlength="200" inputmode="url" placeholder="https://"></label><label>Nota<input name="nota" maxlength="600"></label>
 <label class="btn">${ico('foto')} <span class="fal">Allega foto o PDF</span><input type="file" data-prfile accept="image/*,application/pdf"></label></details>
 <div class="sfoot"><button class="btn pri" type="submit">Aggiungi per tutti</button><button class="btn" type="button" data-chiudi>Annulla</button></div></form>`;s.scrollTop=0}
async function salvaPren(f){const t=f.titolo.value.trim();if(!t){toast('Scrivi cosa avete prenotato');f.titolo.focus();return}const b=f.querySelector('[type=submit]');b.disabled=true;
 const id=nuovaK(),d=f.data.value,ora=f.ora.value,v=f.val.value,imp=SCONTRINI.numero(f.imp.value,v)||0,link=f.link.value.trim(),tipo=f.tipo.value,cat={cibo:'cibo',attivita:'attivita',treno:'trasporti',volo:'trasporti',hotel:'alloggio'}[tipo]||'altro',ok=/^https:\/\//.test(link);
 const o={autore:IO,t:Date.now(),titolo:t.slice(0,120),ok:true,fascia:fasciaDi(ora||'12:00')};if(ora)o.ora=ora;for(const k of['luogo','nota'])if(f[k].value.trim())o[k]=f[k].value.trim();if(NUOVA.lat!=null){o.lat=+NUOVA.lat.toFixed(6);o.lng=+NUOVA.lng.toFixed(6)}
 let m=JSON.stringify({t:tipo,c:f.cod.value.trim(),...(ok?{l:link}:{})});if(m.length>300)m=JSON.stringify({t:tipo,c:f.cod.value.trim()});
 if(FFOTO)await accodaFile(FFOTO,{titolo:t,tipo:{treno:'treno',volo:'volo',hotel:'hotel'}[tipo]||'biglietto',data:d},'');
 scrivi('k',`proposte/${d}/${id}`,o);scrivi('g','spunte/'+id,{stato:imp>0?'pagato':'fatto',codice:m,autore:IO,t:Date.now()});
 if(imp>0)mettiSpesa(nuovaK(),componi({v,imp,modo:'uguale',per:Object.fromEntries(PERSONE.map(n=>[n,1])),euro:0,titolo:t,cat,paga:f.paga.value,data:d<adesso(fusoOra()).data?d:adesso(fusoOra()).data,testo:'Prenotazione'}));
 $('#sheet').classList.remove('on');toast(imp>0?'Prenotazione e spesa aggiunte':'Prenotazione aggiunta al programma');const h='#g'+(V.giorni.findIndex(g=>g.data===d)+1);if(location.hash===h)renderView();else location.hash=h}
/* file cifrato: prima sul telefono, poi a tutti */
async function accodaFile(x,meta,nota,per){const y=await comprimi(x);if(y.size>10e6){toast('Il file supera 10 MB: fai uno screenshot');return false}const id=nuovaK(),s=CIFRA.b64(await CIFRA.cifra(GRU.chiave,new Uint8Array(await y.arrayBuffer())));await CIFRA.metti(id,s);QUI.add(id);
 const o={...meta,titolo:meta.titolo.slice(0,120),mime:(y.type||'application/octet-stream').toLowerCase(),dim:y.size,parti:Math.ceil(s.length/1200000),autore:IO,t:Date.now()};if(per)o.per=per;if(nota)o.cif=await CIFRA.cifraJ(GRU.chiave,{nota});scrivi('g','documenti/'+id,o,id);return true}

/* avvisi al gruppo: in cima alla pagina di tutti per 12 ore */
const FRASI=['Ci vediamo qui','Sono in ritardo','Aspettatemi','Il locale è chiuso','C\'è molta fila','Cambio di programma'];
const avvisiVivi=()=>Object.entries(AVV).map(([k,v])=>({...v,k})).filter(a=>a.testo&&Date.now()-a.t<432e5&&!store.get('bij:avvno',[]).includes(a.k)).sort((a,b)=>b.t-a.t).map(a=>{const m=a.testo.match(/\n@(-?\d+\.\d+),(-?\d+\.\d+)$/);return{...a,testo:m?a.testo.slice(0,m.index):a.testo,pos:m?{lat:+m[1],lng:+m[2]}:null}});
const faTempo=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'adesso':m<60?m+' min fa':Math.floor(m/60)+(Math.floor(m/60)===1?' ora fa':' ore fa')};
const boxAvvisi=()=>avvisiVivi().slice(0,4).map(a=>`<div class="avv">${avatar(a.autore,34)}<div><p>${esc(a.testo)}</p><small>${esc(a.autore)}, ${faTempo(a.t)}${inCoda(a.k)?', in attesa di rete':''}</small>${a.pos?`<button class="btn sm" data-va="${a.pos.lat},${a.pos.lng}|${esc('Posizione di '+a.autore)}">Raggiungi</button>`:''}</div><button class="vx" data-avvno="${esc(a.k)}" aria-label="Nascondi">×</button></div>`).join('');
function formAvviso(){if(!IO){accesso();return}if(!GRU){entrata();return}CMID=null;const s=$('#sheet');s.classList.add('on');s.querySelector('.sheet').innerHTML=`<form data-avform data-f2 novalidate><h2>Avvisa il gruppo</h2><p class="lead">Compare in cima all'app di tutti, con una notifica.</p><div class="sug">${FRASI.map(x=>`<button type="button" class="chipb" data-frase="${esc(x)}">${esc(x)}</button>`).join('')}</div><label>Messaggio<textarea name="testo" maxlength="400" rows="3" placeholder="es. Ci vediamo alle 19 alla statua di Hachiko"></textarea></label><label class="lchk"><input type="checkbox" name="pos"> <span>Allega la mia posizione</span></label><div class="sfoot"><button class="btn pri" type="submit">Invia a tutti</button><button class="btn" type="button" data-chiudi>Annulla</button></div></form>`}
async function inviaAvviso(f){let t=f.testo.value.trim();if(!t){toast('Scrivi il messaggio');return}const b=f.querySelector('[type=submit]');b.disabled=true;if(f.pos.checked){b.textContent='Prendo la posizione…';const p=await dovSono();if(p)t+=`\n@${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;else toast('Posizione non disponibile: invio solo il messaggio')}
 scrivi('g','commenti/avvisi/'+nuovaK(),{autore:IO,testo:t.slice(0,500),t:Date.now()});$('#sheet').classList.remove('on');toast(FB?'Avviso inviato':'Parte appena torna la rete');if(location.hash!=='#home')location.hash='#home';else renderView()}

/* percorsi: da dove sei a dove vuoi, con treni, taxi e passi calcolati sul telefono */
const dovSono=()=>new Promise(r=>{if(ME)return r(ME);if(!navigator.geolocation)return r(null);navigator.geolocation.getCurrentPosition(p=>r({lat:p.coords.latitude,lng:p.coords.longitude}),()=>r(null),{enableHighAccuracy:true,timeout:9000,maximumAge:60000})});
const FISSI=[{titolo:'Stazione di Shinjuku',lat:35.6896,lng:139.7006,ja:{nome:'新宿駅'}},{titolo:'Stazione di Tokyo',lat:35.6812,lng:139.7671,ja:{nome:'東京駅'}},{titolo:'Stazione di Kyoto',lat:34.9858,lng:135.7588,ja:{nome:'京都駅'}},{titolo:'Aeroporto di Haneda, Terminal 3',lat:35.5446,lng:139.7686,ja:{nome:'羽田空港 第3ターミナル'}}];
let PDA=null,PDEST=[],PVA=null;
function mete(){const st=stato(),now=adesso(fusoOra()),out=[],ag=(e,sub,i)=>{if(e&&e.lat!=null&&!out.some(x=>km(x.lat,x.lng,e.lat,e.lng)<.05))out.push({...e,sub,i})};
 if(st.fase==='durante'&&st.i>=0){const T=tappe(st.i).filter(e=>e.lat!=null),nx=T.find(e=>(e.ora||'')>=now.ora);if(nx)ag(nx,`Prossima tappa, alle ${nx.ora}`,'orologio');const h=hotelPrima(st.i,'99');if(h)ag({...h,titolo:h.titolo.replace(/^check-(in|out)\s*/i,'')},'Il vostro alloggio','letto');T.filter(e=>(e.ora||'')>=now.ora).forEach(e=>ag(e,`Oggi alle ${e.ora}`,'calendario'))}
 else V.giorni.slice(0,3).forEach((g,i)=>tappe(i).filter(e=>e.lat!=null&&e.lng>120).slice(0,3).forEach(e=>ag(e,corto(g.data),'calendario')));
 Object.values(LST).filter(v=>v.lista==='posti'&&v.lat!=null).slice(0,6).forEach(v=>ag({...v,titolo:v.testo},'Segnalato da '+v.autore,'stella'));FISSI.forEach(e=>ag(e,'',e.titolo.startsWith('Aero')?'aereo':'treno'));return out}
const rigaMeta=(x,i)=>`<button class="pvoce" data-meta="${i}"><span class="dic">${ico(x.i||'pin',20)}</span><span><b>${esc(x.titolo)}</b>${x.sub?`<small>${esc(x.sub)}</small>`:''}</span></button>`;
function formPercorso(){CMID=null;PDEST=mete();PVA=null;const s=$('#sheet');s.classList.add('on');s.querySelector('.sheet').innerHTML=`<div class="perc"><h2>Dove andiamo?</h2><input type="search" data-metacerca placeholder="Cerca un posto, una tappa, una stazione" aria-label="Cerca" autocomplete="off"><div class="pmenu" data-mete>${PDEST.map(rigaMeta).join('')}</div><button class="btn" data-chiudi>Annulla</button></div>`;s.scrollTop=0;dovSono().then(p=>{if(p)PDA=p})}
function cercaMeta(z){const box=$('[data-mete]');if(!box)return;const q0=z.trim().toLowerCase();if(!q0){PDEST=mete();box.innerHTML=PDEST.map(rigaMeta).join('');return}
 const ha=t=>(t||'').toLowerCase().includes(q0),L=[...PIANO.filter(e=>e.lat!=null&&(ha(e.titolo)||ha(e.luogo))).map(e=>({...e,sub:corto(V.giorni[e.d].data),i:'calendario'})),...IDEE.filter(x=>x.lat!=null&&ha(x.titolo)).map(x=>({titolo:x.titolo,lat:x.lat,lng:x.lng,sub:'Suggerimento',i:'stella'})),...(ST?ST.stazioni.filter(s=>ha(s.n)||(s.k||'').includes(z.trim())).slice(0,4).map(s=>({titolo:'Stazione '+(s.n||s.k),lat:s.lat,lng:s.lon,sub:s.k,ja:{nome:s.k+'駅'},i:'treno'})):[])].slice(0,8);
 const mostra=()=>{box.innerHTML=PDEST.map(rigaMeta).join('')||'<p class="muted">Nessun risultato.</p>'};PDEST=L;mostra();cercaLuoghi(z,r=>{if(!$('[data-mete]')||$('[data-metacerca]').value!==z)return;PDEST=[...L,...r.map(x=>({titolo:x.nome,luogo:x.nome,lat:x.lat,lng:x.lng,sub:x.dove,i:'pin'}))];mostra()})}
async function portami(x){PVA=x;const s=$('#sheet'),box=s.querySelector('.sheet');CMID=null;s.classList.add('on');box.innerHTML=`<div class="perc"><h2>${esc(x.titolo)}</h2><p class="muted">Cerco la tua posizione…</p></div>`;s.scrollTop=0;
 const p=await dovSono();if(PVA!==x||!s.classList.contains('on'))return;const st=stato(),h=st.i>=0?hotelPrima(st.i,'99'):null;let da=p,nome='dalla tua posizione';
 if(!p||km(p.lat,p.lng,x.lat,x.lng)>600){da=h||V.giorni.flatMap((g,i)=>tappe(i)).find(e=>e.tipo==='hotel'&&e.lat!=null);nome='da '+(da?da.titolo.replace(/^check-(in|out)\s*/i,''):'')}
 const ora=adesso(fusoOra()).ora,L=da&&legInfo(da,{...x,ora}),arr=m=>{const t=(minDi(ora)+m)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')},g=m=>`https://www.google.com/maps/dir/?api=1${p&&da===p?'':`&origin=${q(da)}`}&destination=${x.lat},${x.lng}&travelmode=${m}`;
 let c='';if(!L)c='<p>Sei già arrivato.</p>';else if(L.lungo)c=`<p>È un trasferimento lungo, circa ${Math.round(L.r.km)} km: orari e treni su Google Maps.</p><a class="btn pri big" href="${g('transit')}" target="_blank" rel="noopener">Apri Google Maps</a>`;
 else{const O=[...L.opz].sort((a,b)=>(b.k===L.best)-(a.k===L.best)),M={piedi:'walking',treno:'transit',bus:'transit',taxi:'driving'};c=`<div class="popz">${O.map((o,i)=>`<a class="popt ${i?'':'top'}" href="${g(M[o.k])}" target="_blank" rel="noopener"><span class="dic">${o.ico}</span><span><b>${esc(o.nome)}</b><small>${esc(o.txt)}${o.pp?`, circa ¥${o.pp.toLocaleString('it-IT')} a testa`:''}</small></span><span class="pmin">${o.min!=null?`<b>${o.min} min</b><small>arrivi ${arr(o.min)}</small>`:'<b>Vedi</b>'}</span></a>`).join('')}</div>${L.tr?`<div class="leg passi">${legHTML(da,{...x,ora},true)}</div>`:''}<p class="muted">Tempi stimati. Toccando un'opzione si apre Google Maps con gli orari veri.</p>`}
 box.innerHTML=`<div class="perc"><h2>${esc(x.titolo)}</h2><p class="lead">${esc(nome.charAt(0).toUpperCase()+nome.slice(1))}</p>${c}<div class="acts"><button class="btn" data-tassista>${ico('taxi')} Mostra al tassista</button><button class="btn" data-percorso>Altra meta</button><button class="btn" data-chiudi>Chiudi</button></div></div>`}

/* azioni di tutti i giorni */
const rapide=()=>`<nav class="rapide" aria-label="Azioni rapide">${[['data-percorso','pin','Percorso'],['data-spesa="nuova"','borsa','Spesa'],['data-pren','biglietto','Prenota'],['data-avviso','fumetto','Avviso']].map(([a,i,t])=>`<button ${a}><span>${ico(i,24)}</span>${t}</button>`).join('')}</nav>`;
document.addEventListener('click',e=>{const t=e.target,q1=s=>t.closest(s);let x;
 if(q1('[data-percorso]')){formPercorso();return}if(q1('[data-pren]')){formPren(q1('[data-pren]').dataset.pren);return}if(q1('[data-avviso]')){formAvviso();return}
 if(x=q1('[data-meta]')){portami(PDEST[+x.dataset.meta]);return}
 if(x=q1('[data-va]')){const[c,n]=x.dataset.va.split('|'),[a,b]=c.split(',');portami({titolo:n,lat:+a,lng:+b});return}
 if(q1('[data-tassista]')&&PVA){tassista(PVA);return}
 if(x=q1('[data-frase]')){const f=x.closest('form');f.testo.value=x.dataset.frase+' ';f.testo.focus();if(x.dataset.frase==='Ci vediamo qui')f.pos.checked=true;return}
 if(x=q1('[data-avvno]')){const L=store.get('bij:avvno',[]);L.push(x.dataset.avvno);store.set('bij:avvno',L.slice(-60));if(AVV[x.dataset.avvno]?.autore===IO){const k=x.dataset.avvno;delete AVV[k];if(FB)FB.Db.set(refG('commenti/avvisi/'+k),null).catch(()=>{})}renderView();return}
 if(x=q1('[data-copia]')){const c=x.dataset.copia;(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(()=>toast('Codice copiato')).catch(()=>toast(c));return}
 if(q1('[data-senza]')){store.set('bij:senza',true);$('#login').classList.remove('on');if(!IO)accesso()}});
document.addEventListener('input',e=>{if(e.target.matches('[data-metacerca]'))cercaMeta(e.target.value)});
document.addEventListener('change',e=>{if(e.target.matches('[data-prfile]')&&e.target.files[0]){FFOTO=e.target.files[0];e.target.closest('label').querySelector('.fal').textContent='Allegato: '+FFOTO.name.slice(0,28)}});
document.addEventListener('submit',e=>{if(e.target.matches('[data-prform]')){e.preventDefault();salvaPren(e.target)}if(e.target.matches('[data-avform]')){e.preventDefault();inviaAvviso(e.target)}},true);

/* ---------- viste ---------- */
function prossimoDoc(st){if(st.fase!=='durante')return'';if(!GRU)return`<a class="driga" href="#documenti"><span class="dic">${ico('lucchetto',20)}</span><span class="dtx"><b>Biglietti dello shinkansen</b><small>Scrivi la password del gruppo per vederli</small></span></a>`;
 const oggi=V.giorni[st.i]?.data||'',L=docs().filter(d=>d.data>oggi&&mio(d)),d=L[0];return d?`<div class="sech"><h2 class="sec">Prossimo documento</h2><a href="#documenti">Tutti</a></div>${elencoDoc([d],false)}`:''}
function vHome(){const v=V.viaggio,s=stato(),n=diff(v.inizio,v.fine)+1,tutte=V.giorni.flatMap(g=>propDi(g.data)),aperte=tutte.filter(p=>!p.ok);
 const FO=Object.fromEntries(FASCE.map((f,i)=>[f[0],i])),attive=aperte.slice().sort((a,b)=>b.nv-a.nv||a.ng-b.ng||a.d-b.d||(FO[a.fascia||fasciaDi(a.ora)]??0)-(FO[b.fascia||fasciaDi(b.ora)]??0)||a.t-b.t);
 return`<div class="hero ${s.fase==='durante'?'bassa':''}">${ph(v.hero,1200,'data-credit style="position:absolute;inset:0;height:auto"','hero',3,'Monte Fuji')}<div class="sh"></div><div class="tx"><h1>${esc(v.titolo)}</h1><p>${esc(v.sottotitolo)}</p><span class="pill">${esc(s.txt)}</span></div></div>
 <div class="pad">${boxAgg()}${boxAvvisi()}${rapide()}${s.fase==='durante'?'':`<div class="stats"><a href="#g1"><b>${n}</b><span>giorni, ${corto(v.inizio)} – ${corto(v.fine)}</span></a><a href="#piano" data-ptab="tabellone"><b>${PIANO.length}</b><span>tappe in programma</span></a><a href="#piano" data-ptab="tabellone"><b>${aperte.length}</b><span>proposte da votare</span></a><a href="#piano" data-ptab="idee"><b>${IDEE.length}</b><span>suggerimenti con schede</span></a>${(()=>{const a=biglietti().filter(o=>o.stato==='fare'&&o.fonte==='programma'),u=a.filter(o=>urgenza(o)<=7).length;return`<a href="#piano" data-ptab="prenotare" class="${a.length?'warn':''}"><b>${a.length}</b><span>biglietti da prenotare${u?`, ${u} in scadenza`:''}</span></a>`})()}</div>`}
 ${oggiCard()}${prossimoDoc(s)}${/Android/i.test(navigator.userAgent)&&!store.get('bij:apkno',false)?apkBox().replace('</div>',`<button class="lnk" data-apkno>Non mi serve</button></div>`):''}${votiBox()}<div class="acts" style="margin-bottom:6px">${s.fase==='durante'&&s.i>=0?`<a class="btn pri" href="#g${s.i+1}">Vai a oggi</a>`:''}<a class="btn pri" href="#piano">Pianifica insieme</a><button class="btn" data-nuova="">+ Proponi qualcosa</button></div>
 ${attive.length?`<div class="sech"><h2 class="sec">Proposte <small>${attive.length}</small></h2><a href="#piano" data-ptab="tabellone">Vedi tutte</a></div><div class="alt"><div class="ascroll pscroll">${attive.map(propMini).join('')}</div></div>`:''}
 ${(()=>{const oggi=s.fase==='durante'&&s.i>=0?V.giorni[s.i].data:null,base=oggi?IDEE.filter(x=>x.giorni.includes(oggi)):IDEE,top=base.slice().sort((a,b)=>scoreIdea(b)-scoreIdea(a)||(b.top?1:0)-(a.top?1:0)).slice(0,8);
  return`<h2 class="sec">Suggerimenti</h2><p class="muted" style="margin-top:-4px">${oggi?'Le 8 idee migliori per oggi.':'Le 8 migliori tra le '+IDEE.length+' raccolte da guide e recensioni; sotto ognuna, i giorni in cui ci sta.'} <a href="#piano" data-ptab="idee">Vedi tutti i ${IDEE.length} →</a></p>`+rigaIdee(top,oggi?'Per oggi':IDEE.some(x=>reaz(x.id).su.length)?'I più votati':'I più consigliati')})()}
 <h2 class="sec">Giorno per giorno</h2><div class="days">${V.giorni.map((g,i)=>{const np=propDi(g.data).filter(p=>!p.ok).length;return`<a class="dc ${s.fase==='durante'&&s.i===i?'today':''}" href="#g${i+1}" style="--c:${col(i)}">${ph(g.cover,300,'',g.scena,i+1,g.titolo).replace('</div>',`<span class="n">${i+1}</span></div>`)}<div><small>${esc(fmt(g.data,{weekday:'short',day:'numeric',month:'short'}))} · ${esc(g.citta||'')}</small><strong>${esc(g.titolo)}</strong><em>${tappe(i).length} tappe${np?` · <b class="np">${np} da votare</b>`:''}</em></div></a>`}).join('')}</div>
 <p class="foot">Foto da Wikipedia e Wikimedia Commons. Mappe © OpenStreetMap, OpenFreeMap, OpenMapTiles, Esri, GSI Japan, OpenTopoMap, CyclOSM.</p></div>`}
function vGiorno(i){const g=V.giorni[i],now=adesso(fusoOra()),live=now.data===g.data,T=tappe(i),P=propDi(g.data).filter(p=>!p.ok);let next=false;
 const LEGS=legsGiorno(i);
 const blocchi=FASCE.map(([k,nome])=>{const ts=T.filter(e=>fasciaDi(e.ora)===k),ps=P.filter(p=>(p.fascia||'mattina')===k||(!p.fascia&&k==='mattina'));
  const stops=ts.map(e=>{let c='';if(live&&!next&&(e.fine&&/^\d\d:\d\d$/.test(e.fine)?e.fine:e.ora)>=now.ora){c='next';next=true}return(LEGS[e.id]||'')+stopCard(e,c)}).join('');
  return`<div class="slot">${nome}</div>${stops}${ps.length?`<div class="pgroup"><div class="plab">Proposte per ${nome.toLowerCase()} · votate e mettete nel programma</div>${ps.map(propCard).join('')}</div>`:''}${rigaIdee(ideeDi(g.data,k,false),'Alternative per '+nome.toLowerCase()+' · da guide, recensioni e tour')}<button class="add" data-nuova="${g.data}|${k}">+ Proponi per ${nome.toLowerCase()}</button>`}).join('');
 const cibo=ideeDi(g.data,null,true),pr=cibo.filter(x=>x.pasto!=='cena'),ce=cibo.filter(x=>x.pasto==='cena');
 const mangiare=cibo.length?`<h2 class="sec" id="mangiare">Dove mangiare</h2><p class="muted" style="margin-top:-4px">Posti vicini alle tappe del giorno, con prezzi indicativi. Proponeteli per metterli nel programma.</p>${rigaIdee(pr,'Pranzo e spuntini')}${rigaIdee(ce,'Cena')}`:'';
 return`<div style="--c:${col(i)}"><div class="cover">${ph(g.cover,1200,'data-credit style="position:absolute;inset:0;height:auto"',g.scena,i+1,g.titolo)}<div class="sh"></div><div class="tx"><small>Giorno ${i+1} · ${esc(lungo(g.data))}</small><h1>${esc(g.titolo)}</h1></div></div>
 <nav class="daynav" aria-label="Giornate">${V.giorni.map((x,k)=>`<a href="#g${k+1}" style="--c:${col(k)}" ${k===i?'aria-current="page"':''}>${k+1} · ${esc(corto(x.data))}${propDi(x.data).some(p=>!p.ok)?' •':''}</a>`).join('')}</nav>
 <div class="pad">${meteoRiga(g)}<p class="lead">${esc(g.riassunto||'')}</p>${sondaggio(g,i)}${(()=>{const n=ideeDi(g.data).length,c=ideeDi(g.data,null,true).length;return n?`<div class="daytools"><span>${n-c} alternative e ${c} posti dove mangiare per questo giorno</span><a href="#mappa" data-giornomappa="${i}">Percorso sulla mappa</a>${IO?`<button class="lnk2" data-ottimizza="${i}">Ordine con meno strada</button>`:''}<a href="#diario" data-goto="diario">Diario</a>${['2027-01-03','2027-01-08'].includes(g.data)?`<button class="lnk2" data-fujiday="${i}">Il Fuji dal finestrino, in 3D</button>`:''}${c?'<a href="#mangiare" data-goto="mangiare">Dove mangiare</a>':''}</div>`:''})()}${(g.avvisi||[]).map(a=>`<div class="alert"><b>Da sapere:</b> ${esc(a)}</div>`).join('')}
 ${propStato==='errore'?`<div class="alert"><span title="${esc(propErr)}">${COPIA?'Senza rete: vedi l\'ultima copia salvata sul telefono':'Proposte e voti non raggiungibili in questo momento: si vede solo il programma'}</span></div>`:''}
 ${blocchi}${(()=>{const N=nascoste(i);return N.length?`<details class="tolte"><summary>${N.length} ${N.length===1?'tappa tolta':'tappe tolte'} dal programma</summary>${N.map(e=>`<div class="tolta"><span><b>${esc(e.ora||'')}</b> ${esc(e.titolo)} <small>da ${esc(e.mod.autore||'')}</small></span><button class="btn sm" data-rimetti="${esc(rid(e))}">Rimetti</button></div>`).join('')}</details>`:''})()}${mangiare}${diarioGiorno(g,i)}${g.pernotto?`<div class="sleep">Si dorme a <b>${esc(g.pernotto)}</b></div>`:''}
 <div class="acts" style="margin-top:16px">${i>0?`<a class="btn" href="#g${i}">← Giorno ${i}</a>`:''}${i<V.giorni.length-1?`<a class="btn" href="#g${i+2}">Giorno ${i+2} →</a>`:''}<a class="btn" href="#piano">Vista d'insieme</a></div></div></div>`}
function vPiano(){if(PT!=='tabellone')return`<div class="pad"><h1 class="disp" style="font-size:30px;margin:4px 0 4px">Pianifica insieme</h1>${vListe()}</div>`;return`<div class="pad"><h1 class="disp" style="font-size:30px;margin:4px 0 4px">Pianifica insieme</h1>${vListe()}<p class="lead">Tutte le giornate come nel taccuino: ${TEMA.buio()?'in bianco':'in nero'} il programma, a colori le proposte con i loro pollici. Tocca per aprire, + per proporre.</p>
 ${V.giorni.map((g,i)=>{const T=tappe(i),P=propDi(g.data).filter(p=>!p.ok);return`<div class="pday" style="--c:${col(i)}"><a class="pdh" href="#g${i+1}"><span class="n">${i+1}</span><b>${esc(fmt(g.data,{weekday:'short',day:'numeric',month:'short'}))}</b><small>${esc(g.titolo)}</small></a>
 <div class="pcols">${FASCE.map(([k,nome])=>`<div class="pcell"><span>${nome}</span>${T.filter(e=>fasciaDi(e.ora)===k).map(e=>`<a class="pi ${e.fonte==='gruppo'?'grp':''}" href="#g${i+1}" data-goto="${e.id}"><b>${esc(e.ora||'')}</b> ${esc(e.titolo)}</a>`).join('')}${P.filter(p=>(p.fascia||'mattina')===k).map(p=>`<a class="pi pp${altDi(p)?' palt':''}" style="--p:${PCOL[p.autore]}" href="#g${i+1}" data-propsheet="${esc(p.data)}|${esc(p.id)}">${avatar(p.autore,18)} ${esc(p.titolo)} <em>${ico('su',12)} ${p.nv}</em></a>`).join('')}${(()=>{const n=ideeDi(g.data,k).length;return n?`<a class="pi idn" href="#g${i+1}">${n} ${n===1?'alternativa':'alternative'}</a>`:''})()}<button class="padd" data-nuova="${g.data}|${k}" aria-label="Proponi per ${nome.toLowerCase()} del ${esc(corto(g.data))}">+</button></div>`).join('')}</div></div>`}).join('')}</div>`}
function lista(key,voci){const ck=store.get('bij:'+key,{});return`<ul class="checks">${voci.map((t,i)=>`<li><label><input type="checkbox" data-k="${key}" data-i="${i}" ${ck[i]?'checked':''}><span>${esc(t)}</span></label></li>`).join('')}</ul>`}
/* carattere dell'app: scelto da ciascuno, resta su questo telefono */
const FONTI_V=[['viaggio','Viaggio','Morbido, da taccuino','"Zen Maru Gothic"','Nunito'],['classico','Classico','Pulito e compatto','"Zen Kaku Gothic New"','Inter'],['stazione','Stazione','Come i cartelli della metro','"Barlow Semi Condensed"','Barlow'],['diario','Diario','Elegante, da leggere con calma','"Shippori Mincho"','Literata']];
function vFonti(){const cur=document.documentElement.dataset.font||'viaggio';
 if(!$('#fontprev')){const l=document.createElement('link');l.id='fontprev';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500&family=Nunito&family=Zen+Kaku+Gothic+New:wght@500&family=Inter&family=Barlow+Semi+Condensed:wght@500&family=Barlow&family=Shippori+Mincho:wght@500&family=Literata&display=swap&text='+encodeURIComponent([...new Set(FONTI_V.map(f=>f[1]+f[2]).join(''))].join(''));document.head.appendChild(l)}
 return`<h2 class="sec">Carattere</h2><div class="fonti">${FONTI_V.map(([k,n,d,ft,fb])=>`<button data-font="${k}" aria-pressed="${k===cur}"><b style="font-family:${ft},system-ui">${n}</b><small style="font-family:${fb},system-ui">${d}</small></button>`).join('')}</div>`}
function scegliFont(k){const F=window.CARATTERI;if(!F||!F[k])return;store.set('bij:font',k);document.documentElement.dataset.font=k;const l=$('#fontlink');if(l)l.href='https://fonts.googleapis.com/css2?family='+F[k]+'&display=swap';$$('[data-font]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.font===k))}
/* tema: chi lo cambia lo cambia solo sul suo telefono; le regole sono in cima a index.html (TEMA) */
const TEMI=[['chiaro','Chiaro','Come la carta'],['scuro','Scuro','Per la sera'],['auto','Automatico',TEMA.app?'Scuro dalle 17 alle 7':'Come il telefono']];
function vTema(){const cur=TEMA.scelto();return`<h2 class="sec" id="tema">Tema</h2><div class="fonti temi">${TEMI.map(([k,n,d])=>`<button data-tema-k="${k}" aria-pressed="${k===cur}"><i></i><b>${n}</b><small>${d}</small></button>`).join('')}</div>`}
function scegliTema(k){if(!TEMI.some(t=>t[0]===k))return;store.set('bij:tema',k);$$('[data-tema-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.temaK===k));aggiornaTema();if(k!=='chiaro')scortaStile(stilePer(true))}
function aggiornaTema(){if(TEMA.applica())temaMappa()}
function vInfo(){const inf=V.info,per=V.viaggio.persone||1,tot={};V.giorni.forEach(g=>g.eventi.forEach(e=>{const c=e.valuta||'JPY';tot[c]=(tot[c]||0)+(e.costo||0)+(e.costoPersona||0)*per}));
 const pren=V.giorni.flatMap(g=>g.eventi).filter(e=>e.fonte==='prenotato'&&(e.costo||e.tipo==='volo'));
 return`<div class="pad">${boxAgg()}${apkBox()}<div class="offline"><h3>Senza rete in Giappone</h3><p>Salva sul telefono foto, mappe delle zone delle tappe e programma, così l'app funziona anche in metro o senza dati.${store.get('bij:offline',0)?` Ultimo salvataggio: ${new Date(store.get('bij:offline',0)).toLocaleDateString('it-IT')}.`:''}</p><button class="btn pri" data-offline>Prepara per il viaggio</button> <span id="offst" class="muted"></span></div><h2 class="sec" style="margin-top:4px">Prenotazioni</h2>${pren.map(e=>`<div class="box" style="--c:${col(e.d)}"><small class="gc" style="font-weight:700">Giorno ${e.d+1} · ${esc(corto(V.giorni[e.d].data))}${e.ora?' · '+esc(e.ora):''}</small><h3>${esc(e.titolo)}</h3><p style="margin:0 0 6px;color:var(--muted);font-size:14px">${esc(e.note||'')}</p><div class="acts">${e.costo?`<span class="tg">${soldi(e.costo,e.valuta||'JPY')}</span>`:''}<a class="btn" href="${gmap(e)}" target="_blank" rel="noopener">Google Maps</a><a class="btn" href="#g${e.d+1}">Giorno ${e.d+1}</a></div></div>`).join('')}
 <div class="box"><h3>Spese inserite</h3><p style="margin:0">${Object.entries(tot).filter(x=>x[1]).map(([c,v])=>`<b class="disp" style="font-size:24px">${soldi(v,c)}</b>`).join(' + ')}</p><p style="margin:6px 0 0;color:var(--muted);font-size:13px">${esc(V.viaggio.notaCosti)}</p></div>
 <h2 class="sec">Da sapere</h2><div class="box"><dl class="kv">${inf.pratiche.map(p=>`<dt>${esc(p.voce)}</dt><dd>${esc(p.valore)}</dd>`).join('')}</dl></div>
 <h2 class="sec">Contatti utili</h2><div class="box"><dl class="kv">${inf.contatti.map(c=>`<dt>${esc(c.nome)}<br><small>${esc(c.ruolo||'')}</small></dt><dd><a href="tel:${esc(c.tel.replace(/\s/g,''))}">${esc(c.tel)}</a>${c.email?`<br><small>${esc(c.email)}</small>`:''}</dd>`).join('')}</dl></div>
 <h2 class="sec">Liste e diario</h2><div class="acts"><a class="btn" href="#piano" data-ptab="prima">Prima di partire</a><a class="btn" href="#piano" data-ptab="prenotare">Da prenotare</a><a class="btn" href="#piano" data-ptab="valigia">Valigia</a>${V.viaggio.album?`<a class="btn pri" href="${esc(V.viaggio.album)}" target="_blank" rel="noopener">Album Google Foto</a>`:''}</div>
 ${boxRichieste()}
 ${vTema()}
 ${vFonti()}
 <h2 class="sec">Link</h2><div class="acts"><a class="btn" href="${esc(V.mymap)}" target="_blank" rel="noopener">Mappa Big In Japan</a></div><p class="foot">${esc(inf.note)} Le spunte della valigia restano su questo telefono.${VERS()?` Versione dell'app ${VERS()}.`:''}</p></div>`}

/* ---------- form proposta (foglio) ---------- */
let NUOVA={};
function apriForm(data,fascia,pos,diretta){NUOVA={lat:pos?.lat??null,lng:pos?.lng??null};if(!IO){accesso();return}
 const s=$('#sheet');s.classList.add('on');const gi=data?V.giorni.findIndex(g=>g.data===data):(filter??0);
 s.querySelector('.sheet').innerHTML=`<form id="pform"><h2>${diretta?'Aggiungi una tappa':'Proponi qualcosa'}</h2><p class="lead">${diretta?'Entra subito nel programma di tutti.':`${avatar(IO,22)} a nome di ${esc(IO)}`}</p>
 <div class="row2b"><label>Giorno<select name="data">${V.giorni.map((g,i)=>`<option value="${g.data}" ${i===gi?'selected':''}>${i+1} · ${esc(corto(g.data))} · ${esc(g.titolo)}</option>`).join('')}</select></label>
 ${diretta?'<label>Ora<input type="time" name="ora" step="300" required><input type="hidden" name="fascia" value=""></label>':`<label>Quando<select name="fascia">${FASCE.map(([k,n])=>`<option value="${k}" ${k===(fascia||'mattina')?'selected':''}>${n}</option>`).join('')}</select></label>`}</div>
 <label>Cosa<input name="titolo" maxlength="120" required placeholder="es. Ramen da Ichiran" value="${esc(pos?.nome||'')}"></label>
 <label>Dove <small>cerca il posto, oppure incolla un link di Google Maps</small><input name="luogo" maxlength="120" autocomplete="off" placeholder="Cerca un luogo…" value="${esc(pos?.luogo||'')}"></label><div class="sugg" id="sugg"></div>
 <div class="posok" id="posok">${NUOVA.lat!=null?'Posizione impostata sulla mappa':'Nessuna posizione: verrà usata la ricerca di Google'}</div>
 <label>Link Google Maps <small>(facoltativo)</small><input name="link" maxlength="600" placeholder="https://maps.app.goo.gl/…"></label>
 <label>Perché <small>prezzo, orari, consigli</small><textarea name="nota" maxlength="600"></textarea></label>
 <div class="acts"><button class="btn pri" type="submit">${diretta?'Aggiungi al programma':'Pubblica la proposta'}</button><button class="btn" type="button" data-chiudi>Annulla</button></div></form>`;
 setTimeout(()=>s.querySelector('[name=titolo]').focus(),50)}
function cercaLuoghi(qs,cb){clearTimeout(cercaLuoghi.t);if(qs.length<3){cb([]);return}cercaLuoghi.t=setTimeout(()=>{const c=map?map.getCenter():{lat:35.68,lng:139.76};
 fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(qs)}&limit=6&lat=${c.lat}&lon=${c.lng}`).then(r=>r.json()).then(j=>cb(j.features.map(f=>({nome:f.properties.name||qs,dove:[f.properties.district,f.properties.city,f.properties.country].filter(Boolean).join(', '),lat:f.geometry.coordinates[1],lng:f.geometry.coordinates[0]})))).catch(()=>cb([]))},350)}
$('#sheet').addEventListener('input',e=>{const f=e.target.form;if(!f)return;
 if(e.target.name==='luogo'){const v=e.target.value,c=coords(v);if(c){NUOVA.lat=c.lat;NUOVA.lng=c.lng;$('#posok').textContent='Posizione presa dal link';return}
  cercaLuoghi(v,r=>{$('#sugg').innerHTML=r.map((x,i)=>`<button type="button" data-sg="${i}"><b>${esc(x.nome)}</b><small>${esc(x.dove)}</small></button>`).join('');cercaLuoghi.r=r})}
 if(e.target.name==='link'){const c=coords(e.target.value);if(c){NUOVA.lat=c.lat;NUOVA.lng=c.lng;$('#posok').textContent='Posizione presa dal link'}}});
$('#sheet').addEventListener('click',e=>{const sg=e.target.closest('[data-sg]');if(sg){const x=cercaLuoghi.r[+sg.dataset.sg],f=$('#pform')||$('[data-prform]');NUOVA.lat=x.lat;NUOVA.lng=x.lng;f.luogo.value=x.nome+(x.dove?', '+x.dove.split(',')[0]:'');if(!f.titolo.value)f.titolo.value=x.nome;$('#sugg').innerHTML='';$('#posok').textContent='Posizione: '+x.nome}
 if(e.target.closest('[data-chiudi]')||e.target.id==='sheet'){$('#sheet').classList.remove('on');CMID=null;aggiorna()}});
$('#sheet').addEventListener('submit',async e=>{const ef=e.target.closest('[data-eform]');if(ef){e.preventDefault();const[id,k]=ef.dataset.eform.split('|'),tx=ef.testo.value.trim();if(!tx)return;if(!FB){toast('Non collegato: riprova tra poco');return}
  const b=ef.querySelector('[type=submit]');b.disabled=true;try{await FB.Db.update(FB.ref(`commenti/${id}/${k}`),{testo:tx.slice(0,500),mod:Date.now()});commenti(id,true)}catch(err){toast('Modifica non salvata: '+(err.code||err));b.disabled=false}return}
 const cf=e.target.closest('[data-cform]');if(cf){e.preventDefault();const id=cf.dataset.cform,tx=cf.testo.value.trim();if(!tx||!IO)return;if(!FB){toast('Non collegato: riprova tra poco');return}
  const b=cf.querySelector('button');b.disabled=true;try{await FB.Db.set(FB.Db.push(FB.ref('commenti/'+id)),{autore:IO,uid:FB.uid,t:Date.now(),testo:tx.slice(0,500)});cf.testo.value=''}catch(err){toast('Commento non salvato: '+(err.code||err))}b.disabled=false;return}});
$('#sheet').addEventListener('submit',async e=>{const sf=e.target.closest('#sform');if(!sf)return;e.preventDefault();await salvaSpesa(sf)});
/* orario di una proposta: lo può cambiare chiunque del gruppo, dalla sua scheda */
async function salvaOraProp(g,id,ora){if(!IO){accesso();return}if(!/^\d\d:\d\d$/.test(ora))return;
 try{await salva(`proposte/${g}/${id}/ora`,ora);salva(`proposte/${g}/${id}/fascia`,fasciaDi(ora)).catch(()=>{})}catch(err){toast('Orario non salvato, riprova')}}
$('#sheet').addEventListener('change',e=>{if(e.target.matches('[data-poraval]')){const[g,id]=e.target.dataset.poraval.split('|');salvaOraProp(g,id,e.target.value);return}if(e.target.matches('[data-ideagiorno]')){const b=$('[data-iavv]');if(b){const x=IDX[b.dataset.iavv];b.innerHTML=avvisoApertura(x,e.target.value)+incastro(x,e.target.value,oraIdea(x))}}if(e.target.closest('#sform'))anteprima()});
$('#sheet').addEventListener('click',async e=>{});
$('#sheet').addEventListener('submit',async e=>{const mf=e.target.closest('#mform');if(!mf)return;e.preventDefault();const o={ora:mf.ora.value};const k=mf.dataset.rid,e0=PIANO.concat(grezze()).find(x=>rid(x)===k);
 if(e0&&V.giorni[e0.orig??e0.d]&&mf.data.value!==V.giorni[e0.orig??e0.d].data)o.data=mf.data.value;else if(MOD[k]&&MOD[k].data)o.data=mf.data.value;$('#sheet').classList.remove('on');await salvaMod(k,o)});
$('#sheet').addEventListener('submit',async e=>{if(e.target.closest('[data-cform]')||e.target.closest('[data-eform]')||e.target.closest('#mform')||e.target.closest('#sform')||e.target.dataset.f2!=null)return;e.preventDefault();const f=e.target,o={autore:IO,uid:FB?.uid,t:Date.now(),titolo:f.titolo.value.trim()};if(!o.titolo)return;if(!FB){toast('Proposte non collegate: riprova tra poco');return}
 for(const k of['luogo','nota','fascia']){const v=f[k].value.trim();if(v)o[k]=v.slice(0,k==='nota'?600:120)}
 if(f.elements.ora){o.ora=f.elements.ora.value;o.fascia=fasciaDi(o.ora);o.ok=true}
 const lk=f.link.value.trim();if(/^https:\/\//.test(lk))o.link=lk;if(NUOVA.lat!=null){o.lat=+NUOVA.lat.toFixed(6);o.lng=+NUOVA.lng.toFixed(6)}
 const b=f.querySelector('[type=submit]');b.disabled=true;
 try{await FB.Db.set(FB.Db.push(FB.ref('proposte/'+f.data.value)),o);if(f.dataset.lst)salva(`liste/${f.dataset.lst}/fatto`,true).catch(()=>{});$('#sheet').classList.remove('on');toast(o.ok?'Tappa aggiunta al programma':'Proposta pubblicata');const i=V.giorni.findIndex(g=>g.data===f.data.value);if(location.hash!=='#mappa')location.hash='#g'+(i+1)}catch(err){toast('Non salvata: '+(err.code||err));b.disabled=false}});

/* ---------- mappa: MapLibre + OpenFreeMap e altre basi senza chiave ---------- */
const OFM='https://tiles.openfreemap.org/styles/',GLYPHS='https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const raster=(tiles,attr,over,max=19)=>({version:8,glyphs:GLYPHS,sources:{r:{type:'raster',tiles,tileSize:256,attribution:attr,maxzoom:max},...(over?{o:{type:'raster',tiles:[over],tileSize:256}}:{})},layers:[{id:'r',type:'raster',source:'r'},...(over?[{id:'o',type:'raster',source:'o'}]:[])]});
const T12=u=>u.replace('{z}','12').replace('{x}','3637').replace('{y}','1612');
const STILI=[
 {k:'liberty',n:'Mappa',s:OFM+'liberty',v:1,sw:'linear-gradient(135deg,#f2efe9 40%,#a6d1ea 40% 55%,#cfe8c4 55%)'},
 {k:'bright',n:'Colorata',s:OFM+'bright',v:1,sw:'linear-gradient(135deg,#f8f4f0 40%,#9ccde6 40% 55%,#fbd37c 55%)'},
 {k:'positron',n:'Chiara',s:OFM+'positron',v:1,sw:'linear-gradient(135deg,#fafafa 50%,#d4dadc 50%)'},
 {k:'dark',n:'Notte',s:OFM+'dark',v:1,sw:'linear-gradient(135deg,#2b2b2b 50%,#0e0e0e 50%)'},
 {k:'fiord',n:'Fiordo',s:OFM+'fiord',v:1,sw:'linear-gradient(135deg,#45516e 50%,#38435c 50%)'},
 {k:'sat',n:'Satellite',s:raster(['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],'Immagini © Esri','https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'),t:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/12/1612/3637'},
 {k:'gsifoto',n:'Foto aeree Giappone',s:raster(['https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg'],'Foto © GSI Japan',null,18),t:T12('https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg')},
 {k:'osm',n:'OSM classica',s:raster(['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],'© OpenStreetMap'),t:T12('https://tile.openstreetmap.org/{z}/{x}/{y}.png')},
 {k:'gsi',n:'GSI (giapponese)',s:raster(['https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png'],'© GSI Japan',null,18),t:T12('https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png')},
 {k:'gsipale',n:'GSI chiara',s:raster(['https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png'],'© GSI Japan',null,18),t:T12('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png')},
 {k:'topo',n:'Topografica',s:raster(['https://a.tile.opentopomap.org/{z}/{x}/{y}.png','https://b.tile.opentopomap.org/{z}/{x}/{y}.png'],'© OpenStreetMap, SRTM · © OpenTopoMap',null,17),t:T12('https://a.tile.opentopomap.org/{z}/{x}/{y}.png')},
 {k:'esri',n:'Strade Esri',s:raster(['https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'],'© Esri'),t:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/12/1612/3637'},
 {k:'cyclosm',n:'CyclOSM',s:raster(['https://a.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png','https://b.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png'],'© OpenStreetMap · CyclOSM'),t:T12('https://a.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png')}];
let MODO=store.get('bij:modo','giornata'),PS=store.get('bij:ps',1),ALT=-1,KBQUI=false;
/* col tema scuro la mappa diventa «Notte», a meno che si sia scelto altro: le due scelte (chiaro e scuro) si ricordano a parte */
const stilePer=buio=>{const s=store.get('bij:stile','liberty');return buio?store.get('bij:stile-notte',['liberty','bright','positron'].includes(s)?'dark':s):s};
let stile=stilePer(TEMA.buio()),OPZ=store.get('bij:opz',{linee:true,stazioni:true,latino:true,tutto:false});
const stileObj=()=>STILI.find(s=>s.k===stile)||STILI[0];
const mappaScura=()=>stile==='dark'||stile==='fiord';
/* scarica lo stile e le sue icone, così la mappa scura si apre anche senza rete */
async function scortaStile(k){const s=STILI.find(x=>x.k===k);if(!s||!s.v)return[];try{const j=await(await fetch(s.s)).json(),I=(typeof j.sprite==='string'?[j.sprite]:(j.sprite||[]).map(x=>x.url)).flatMap(u=>['.json','.png','@2x.json','@2x.png'].map(e=>u+e));await Promise.all(I.map(u=>fetch(u).catch(()=>{})));return[s.s,...I]}catch(e){return[]}}
/* cambio di tema a mappa aperta: se lo stile nuovo non si raggiunge (senza rete) resta quello di prima */
async function temaMappa(){const k=stilePer(TEMA.buio());if(k===stile)return;const s=STILI.find(x=>x.k===k);if(!map||!s){stile=k;return}
 try{if(s.v){const r=await fetch(s.s);if(!r.ok)throw r.status}}catch(e){return}if(k!==stilePer(TEMA.buio()))return;stile=k;map.setStyle(stileObj().s,{diff:false});pannello()}
/* la «Notte» di OpenFreeMap ha strade e nomi quasi neri: qui si leggono, coi toni caldi dell'app */
function schiarisciNotte(){map.getStyle().layers.forEach(l=>{const p=(a,b)=>{try{map.setPaintProperty(l.id,a,b)}catch(e){}},f=l['source-layer'];
 if(l.type==='background')p('background-color','#171410');
 else if(l.type==='fill'&&f==='water')p('fill-color','#14232f');
 else if(l.type==='fill'&&f==='building')p('fill-color','#221e18');
 else if(l.type==='line'&&f==='transportation'&&!/casing|dash/.test(l.id))p('line-color',/motorway|major/.test(l.id)?'#554c40':/rail/.test(l.id)?'#3d3830':'#373129');
 else if(l.type==='symbol'&&l.layout&&l.layout['text-field']){p('text-color',/water/.test(f||l.id)?'#86a9c2':/highway|road/.test(l.id)?'#aba192':'#e0d8cb');p('text-halo-color','#171410');p('text-halo-width',1.2)}})}
let LINEE=null,STAZ=null;
function geo(){if(!ST||LINEE)return;LINEE={type:'FeatureCollection',features:ST.linee.map(l=>({type:'Feature',properties:{c:/^#[0-9a-fA-F]{6}$/.test(l.c)?l.c:'#8a93a6',n:l.n},geometry:{type:'LineString',coordinates:l.s.map(([a,b])=>[b,a])}}))};
 STAZ={type:'FeatureCollection',features:ST.stazioni.map(s=>({type:'Feature',properties:{n:s.n||s.k,k:s.k,l:s.l.slice(0,4).map(i=>ST.linee[i].n).join(', ')},geometry:{type:'Point',coordinates:[s.lon,s.lat]}}))}}
function initMap(){geo();let pronto=false;map=new maplibregl.Map({container:'map',style:stileObj().s,center:[139.74,35.68],zoom:11.5,attributionControl:{compact:true},maxPitch:70});
 const mob0=innerWidth<=860;map.addControl(new maplibregl.NavigationControl({visualizePitch:true,showZoom:!mob0}),'top-right');if(!mob0)map.addControl(new maplibregl.ScaleControl({unit:'metric'}),'bottom-left');
 map.on('zoom',()=>$('#mapwrap').classList.toggle('zlo',map.getZoom()<15));map.on('zoomend',()=>disegnaIdee());
 map.on('click','rotta-hit',e=>tratto(e.features[0],e.lngLat));map.on('mouseenter','rotta-hit',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','rotta-hit',()=>map.getCanvas().style.cursor='');
 map.on('style.load',()=>{pronto=true;livelli()});
 map.on('error',()=>{if(!pronto&&TEMA.buio()&&stile!=='liberty'&&stileObj().v){stile='liberty';map.setStyle(stileObj().s,{diff:false});pannello()}});// stile scuro mai scaricato e niente rete: meglio la mappa chiara che nessuna mappa
 map.on('click','staz-pt',e=>{const f=e.features[0];new maplibregl.Popup({offset:10,maxWidth:'280px'}).setLngLat(f.geometry.coordinates).setHTML(`<div class="bd st-pop"><b>${esc(f.properties.n)}</b> <span lang="ja">${esc(f.properties.k)}</span><p>${esc(f.properties.l)}</p><div class="acts"><a class="btn pri" href="${arrivo({lat:f.geometry.coordinates[1],lng:f.geometry.coordinates[0]},ME)}" target="_blank" rel="noopener">Come arrivo</a></div></div>`).addTo(map)});
 map.on('mouseenter','staz-pt',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','staz-pt',()=>map.getCanvas().style.cursor='');
 map.on('contextmenu',e=>quiPopup(e.lngLat));
 ['ov-poi','ov-kb'].forEach(l=>{map.on('click',l,e=>{ovPopup(e.features[0])});map.on('mouseenter',l,()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave',l,()=>map.getCanvas().style.cursor='')});
 map.on('moveend',()=>{clearTimeout(ovT);ovT=setTimeout(ovAggiorna,700)});
 map.on('click',e=>{if(CORR){const id=CORR;CORR=null;$('#mapwrap').classList.remove('picking');salva('posizioni/'+id,{lat:+e.lngLat.lat.toFixed(6),lng:+e.lngLat.lng.toFixed(6),autore:IO,t:Date.now()}).then(()=>{toast('Posizione corretta per tutti');GEO[id]=undefined;aggiorna();disegna(false)}).catch(err=>toast('Non salvata: '+(err.code||err)));return}if(map.queryRenderedFeatures(e.point,{layers:['staz-pt','ov-poi','ov-kb','rotta-hit'].filter(l=>map.getLayer(l))}).length)return;setAlt(-1);if(scegli){scegli=false;$('#mapwrap').classList.remove('picking');quiPopup(e.lngLat)}else{$('#lpanel').classList.remove('on');$('#blayers').classList.remove('on')}});
 pannello();initTline();setModo(MODO,true);disegna(true);if(TRE){$('#b3d').classList.add('on');map.once('load',()=>map.easeTo({pitch:50,bearing:-17,duration:0}))}}
initDrag();
let scegli=false,CORR=null;
function quiPopup(ll){const g=filter??0;new maplibregl.Popup({offset:6,maxWidth:'280px'}).setLngLat(ll).setHTML(`<div class="bd"><b>Questo punto</b><p>${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}</p>${vicinaTxt(ll)}<div class="acts"><button class="btn pri" data-qui="${ll.lat},${ll.lng}">Proponi qui</button><a class="btn" href="https://www.google.com/maps/search/?api=1&query=${ll.lat},${ll.lng}" target="_blank" rel="noopener">Google Maps</a></div></div>`).addTo(map)}
const vicinaTxt=ll=>{const v=vicina(ll.lat,ll.lng);return v?`<div class="sta">${ICO_TRENO}<span><b>${nomeSt(v.s)}</b> · ${piedi(v.d)} min a piedi</span></div>`:''};
/* edifici 3D: se lo stile vettoriale non li ha già, li aggiungiamo noi; visibili solo in Vista 3D */
function edifici3d(){if(!map||!stileObj().v)return;const L=map.getStyle().layers,src=Object.keys(map.getStyle().sources).find(k=>map.getStyle().sources[k].type==='vector');if(!src)return;
 const suoi=L.filter(l=>l.type==='fill-extrusion'&&l['source-layer']==='building').map(l=>l.id);
 if(!suoi.length&&!map.getLayer('edifici-3d')){const scuro=mappaScura();map.addLayer({id:'edifici-3d',type:'fill-extrusion',source:src,'source-layer':'building',minzoom:14,
  paint:{'fill-extrusion-color':scuro?'#3a3d47':'#e4dfd6','fill-extrusion-height':['coalesce',['get','render_height'],['get','height'],10],'fill-extrusion-base':['coalesce',['get','render_min_height'],['get','min_height'],0],'fill-extrusion-opacity':.85}},(L.find(l=>l.type==='symbol')||{}).id)}
 if(map.getLayer('edifici-3d'))map.setLayoutProperty('edifici-3d','visibility',TRE?'visible':'none')}
function livelli(){const vt=!!stileObj().v,N=mappaScura(),alone=N?'#171410':'#fff',testo=N?'#f3ede3':'#15171c';if(stile==='dark')schiarisciNotte();
 if(vt)map.getStyle().layers.forEach(l=>{if(l['source-layer']==='poi')try{map.setLayerZoomRange(l.id,Math.max(l.minzoom||0,16.5),24)}catch(e){}});
 if(vt&&OPZ.latino)map.getStyle().layers.forEach(l=>{if(l.type==='symbol'&&l.layout&&l.layout['text-field'])try{map.setLayoutProperty(l.id,'text-field',['coalesce',['get','name:it'],['get','name:latin'],['get','name_en'],['get','name']])}catch(e){}});
 if(LINEE){if(!map.getSource('linee'))map.addSource('linee',{type:'geojson',data:LINEE});if(!map.getSource('staz'))map.addSource('staz',{type:'geojson',data:STAZ});
  if(!map.getLayer('linee'))map.addLayer({id:'linee',type:'line',source:'linee',layout:{'line-join':'round','line-cap':'round',visibility:OPZ.linee?'visible':'none'},paint:{'line-color':['get','c'],'line-width':lineeW(),'line-opacity':MODO==='esplora'?.8:.45}});
  if(!map.getLayer('staz-pt'))map.addLayer({id:'staz-pt',type:'circle',source:'staz',minzoom:MODO==='esplora'?12:14,layout:{visibility:OPZ.stazioni?'visible':'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],12,2.5,16,6],'circle-color':'#fff','circle-stroke-color':'#15171c','circle-stroke-width':1.6}});
  if(!map.getLayer('staz-lb'))map.addLayer({id:'staz-lb',type:'symbol',source:'staz',minzoom:MODO==='esplora'?13.5:15,layout:{visibility:OPZ.stazioni?'visible':'none','text-field':['get','n'],'text-font':['Noto Sans Bold'],'text-size':12,'text-offset':[0,1.1],'text-anchor':'top','text-optional':true},paint:{'text-color':testo,'text-halo-color':alone,'text-halo-width':1.6}})}
 const primoTesto=(map.getStyle().layers.find(l=>l.type==='symbol')||{}).id;
 if(!map.getSource('dem'))map.addSource('dem',DEM);
 if(!map.getLayer('rilievo'))map.addLayer({id:'rilievo',type:'hillshade',source:'dem',layout:{visibility:'none'},paint:{'hillshade-exaggeration':.35,'hillshade-shadow-color':'#3d3a52'}},primoTesto);
 if(!map.getSource('mondo'))map.addSource('mondo',{type:'geojson',data:{type:'Feature',geometry:{type:'Polygon',coordinates:[[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]]]}}});
 if(!map.getLayer('notte'))map.addLayer({id:'notte',type:'fill',source:'mondo',paint:{'fill-color':'#0b1638','fill-opacity':0}},primoTesto);
 if(!map.getSource('prova')){map.addSource('prova',{type:'geojson',data:{type:'FeatureCollection',features:[]}});map.addLayer({id:'prova',type:'line',source:'prova',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','c'],'line-width':['get','w'],'line-dasharray':[1.2,1.4]}})}
 if(!map.getSource('hl'))map.addSource('hl',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 if(!map.getLayer('hl-3d'))map.addLayer({id:'hl-3d',type:'fill-extrusion',source:'hl',paint:{'fill-extrusion-color':['get','c'],'fill-extrusion-height':['get','h'],'fill-extrusion-base':['get','m'],'fill-extrusion-opacity':.88}},primoTesto);
 terreno(!!FJ);try{edifici3d()}catch(e){}if(CIELO)cielo(CIELO.data,CIELO.m,CIELO.lat,CIELO.lng);
 if(!map.getSource('rotta'))map.addSource('rotta',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 if(!map.getLayer('rotta-alt'))map.addLayer({id:'rotta-alt',type:'line',source:'rotta',filter:fAlt(),layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#7c8494','line-width':3,'line-dasharray':[1.2,1.6],'line-opacity':.85}});
 if(!map.getLayer('rotta-case'))map.addLayer({id:'rotta-case',type:'line',source:'rotta',filter:['==',['get','best'],1],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':alone,'line-width':8,'line-opacity':.9}});
 if(!map.getLayer('rotta'))map.addLayer({id:'rotta',type:'line',source:'rotta',filter:['==',['get','best'],1],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':VERDE,'line-width':5}});
 if(!map.getLayer('rotta-lb'))map.addLayer({id:'rotta-lb',type:'symbol',source:'rotta',minzoom:12.5,filter:fLab(),layout:{'symbol-placement':'line-center','text-field':['get','lab'],'text-font':['Noto Sans Bold'],'text-size':11.5,'text-allow-overlap':false},paint:{'text-color':['case',['==',['get','best'],1],N?'#7fe0a6':'#0b6b35',N?'#c9c0b3':'#4b5260'],'text-halo-color':alone,'text-halo-width':2}});
 if(!map.getLayer('rotta-hit'))map.addLayer({id:'rotta-hit',type:'line',source:'rotta',filter:['==',['get','best'],1],layout:{'line-cap':'round'},paint:{'line-color':'#000','line-width':24,'line-opacity':0}});
 if(!map.getSource('ov'))map.addSource('ov',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 if(!map.getLayer('ov-poi'))map.addLayer({id:'ov-poi',type:'circle',source:'ov',filter:['==',['get','k'],'poi'],minzoom:13,paint:{'circle-radius':['interpolate',['linear'],['zoom'],13,3.5,17,7],'circle-color':'#7b45c4','circle-stroke-color':'#fff','circle-stroke-width':1.6}});
 if(!map.getLayer('ov-poi-lb'))map.addLayer({id:'ov-poi-lb',type:'symbol',source:'ov',filter:['==',['get','k'],'poi'],minzoom:15.3,layout:{'text-field':['get','n'],'text-font':['Noto Sans Regular'],'text-size':11.5,'text-offset':[0,1],'text-anchor':'top','text-optional':true,'text-max-width':9},paint:{'text-color':N?'#d3b8ff':'#5a2d99','text-halo-color':alone,'text-halo-width':1.5}});
 if(!map.getLayer('ov-kb'))map.addLayer({id:'ov-kb',type:'circle',source:'ov',filter:['==',['get','k'],'kb'],minzoom:13,paint:{'circle-radius':['interpolate',['linear'],['zoom'],13,3,17,7.5],'circle-color':['get','c'],'circle-stroke-color':'#fff','circle-stroke-width':1.6}});
 if(!map.getLayer('ov-kb-lb'))map.addLayer({id:'ov-kb-lb',type:'symbol',source:'ov',filter:['==',['get','k'],'kb'],minzoom:16.2,layout:{'text-field':['get','n'],'text-font':['Noto Sans Bold'],'text-size':10.5,'text-offset':[0,1],'text-anchor':'top','text-optional':true},paint:{'text-color':N?testo:['get','c'],'text-halo-color':alone,'text-halo-width':1.5}});
 rotta();ovDisegna()}
function pannello(){$('#lgrid').innerHTML=STILI.map(s=>`<button data-st="${s.k}" aria-pressed="${s.k===stile}"><i style="background:${s.t?`url('${s.t}') center/cover`:s.sw}"></i>${esc(s.n)}</button>`).join('');
 $('#lopz').innerHTML=[['percorsi','Percorsi del giorno (verde il consigliato)'],['idee','Suggerimenti e ristoranti'],['konbini','Konbini (da vicino)'],['poi','Altri punti d\'interesse (da vicino)'],['linee','Linee di treni e metro'],['stazioni','Stazioni (da vicino)'],['latino','Nomi in caratteri latini'],['tutto','Tutte le tappe del viaggio']].map(([k,n])=>`<label><input type="checkbox" data-opz="${k}" ${OPZ[k]!==false&&(OPZ[k]||!['tutto','linee','stazioni','latino'].includes(k))?'checked':''}> ${n}</label>`).join('')+`<div class="legenda"><span><i style="background:${VERDE}"></i>consigliato</span><span><i class="tr"></i>alternativa</span><span><i style="background:#f58220"></i>7-Eleven</span><span><i style="background:#0a8a3c"></i>FamilyMart</span><span><i style="background:#1b6ec2"></i>Lawson</span><span><i style="background:#7b45c4"></i>punto d'interesse</span></div>`}
const lineeW=()=>MODO==='esplora'?['interpolate',['linear'],['zoom'],9,1.2,13,3,16,5]:['interpolate',['linear'],['zoom'],9,.6,13,1.4,16,2.6];
const fAlt=()=>['all',['==',['get','best'],0],['==',['get','i'],ALT]],fLab=()=>['any',['==',['get','best'],1],['==',['get','i'],ALT]];
function setAlt(i){if(i===ALT)return;ALT=i;if(map&&map.getLayer('rotta-alt')){map.setFilter('rotta-alt',fAlt());map.setFilter('rotta-lb',fLab())}}
function tratto(f,ll){const P=f.properties;setAlt(P.i);
 new maplibregl.Popup({offset:6,maxWidth:'280px'}).setLngLat(ll).setHTML(`<div class="bd"><small>Tratto ${P.i+1}</small><b style="display:block">${esc(P.da)} → ${esc(P.a)}</b><p><span style="color:${VERDE};font-weight:700">Consigliato:</span> ${esc(P.lab)}</p>${P.alab?`<p><b>Alternativa</b> (tratteggiata): ${esc(P.alab)}</p>`:''}<div class="acts"><a class="btn pri" href="https://www.google.com/maps/dir/?api=1&origin=${P.o}&destination=${P.d}&travelmode=${P.k==='piedi'?'walking':'transit'}" target="_blank" rel="noopener">Indicazioni</a></div></div>`).addTo(map)}
function setModo(m,init){MODO=m==='esplora'?'esplora':'giornata';store.set('bij:modo',MODO);const es=MODO==='esplora';
 $$('.modo [data-modo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modo===MODO)));$('#mapwrap').classList.toggle('esplora',es);
 if(init||!map)return;if(map.getLayer('linee')){map.setPaintProperty('linee','line-width',lineeW());map.setPaintProperty('linee','line-opacity',es?.8:.45)}
 if(map.getLayer('staz-pt'))map.setLayerZoomRange('staz-pt',es?12:14,24);if(map.getLayer('staz-lb'))map.setLayerZoomRange('staz-lb',es?13.5:15,24);
 disegnaIdee();ovDisegna();if(es){ovAvv=false;ovAggiorna()}}
$$('.modo [data-modo]').forEach(b=>b.addEventListener('click',()=>{setModo(b.dataset.modo);toast(MODO==='esplora'?'Esplora: suggerimenti, konbini e punti d\'interesse':'Giornata: solo le tappe e il percorso')}));
/* pannello in basso: 0 chiuso, 1 a metà, 2 aperto */
function panelState(n,salva=true){PS=Math.max(0,Math.min(2,n));if(salva)store.set('bij:ps',PS);const p=$('#mpanel');p.classList.remove('s0','s1','s2');p.classList.add('s'+PS);misuraPanel()}
function misuraPanel(){requestAnimationFrame(()=>{const p=$('#mpanel');$('#mapwrap').style.setProperty('--ph',innerWidth<=860&&p?p.offsetHeight+'px':'0px')})}
(()=>{let y0=null,mosso=false;const zone=['.mhandle','.tinfo'].map(q=>$(q));
 zone.forEach(z=>{z.addEventListener('pointerdown',e=>{y0=e.clientY;mosso=false});
  z.addEventListener('pointerup',e=>{if(y0==null)return;const dy=e.clientY-y0;y0=null;if(Math.abs(dy)>28){mosso=true;panelState(PS+(dy<0?1:-1))}});
  z.addEventListener('click',()=>{if(mosso){mosso=false;return}panelState(PS===2?0:PS+1)})})})();
$('#carousel').addEventListener('click',e=>{if(PS!==2||e.target.closest('a,button'))return;const c=e.target.closest('.cc');if(!c)return;panelState(1);seleziona(c.dataset.sel,true)});
addEventListener('resize',misuraPanel);
$('#bcerca').addEventListener('click',()=>{$('#msearchbox').hidden=false;$('.mtop').classList.add('cerca');$('#bcerca').setAttribute('aria-expanded','true');$('#bcerca').hidden=true;$('#msearch').focus()});
$('#bcercax').addEventListener('click',()=>{$('#msearchbox').hidden=true;$('.mtop').classList.remove('cerca');$('#msearch').value='';$('#mres').innerHTML='';$('#bcerca').hidden=false;$('#bcerca').setAttribute('aria-expanded','false');$('#bcerca').focus()});
if(document.fullscreenEnabled)$('#bfull').hidden=false;
$('#bfull').addEventListener('click',()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})});
document.addEventListener('fullscreenchange',()=>{$('#bfull').classList.toggle('on',!!document.fullscreenElement);setTimeout(()=>{map&&map.resize();misuraPanel()},200)});
$('#lpanel').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;stile=b.dataset.st;store.set(TEMA.buio()?'bij:stile-notte':'bij:stile',stile);map.setStyle(stileObj().s,{diff:false});pannello()});
$('#lpanel').addEventListener('change',e=>{const k=e.target.dataset.opz;if(!k)return;OPZ[k]=e.target.checked;store.set('bij:opz',OPZ);
 if(k==='linee'&&map.getLayer('linee'))map.setLayoutProperty('linee','visibility',OPZ.linee?'visible':'none');
 if(k==='stazioni')['staz-pt','staz-lb'].forEach(l=>map.getLayer(l)&&map.setLayoutProperty(l,'visibility',OPZ.stazioni?'visible':'none'));
 if(k==='latino')map.setStyle(stileObj().s,{diff:false});if(k==='tutto')disegna(true);if(k==='percorsi'){rotta();tline()}if(k==='idee')disegnaIdee();if(k==='konbini'||k==='poi'){ovDisegna();ovAggiorna()}});
$('#blayers').addEventListener('click',()=>{const on=$('#lpanel').classList.toggle('on');$('#blayers').classList.toggle('on',on);$('#blayers').setAttribute('aria-expanded',String(on))});
$('#b3d').addEventListener('click',()=>{TRE=!TRE;store.set('bij:3d',TRE);try{edifici3d()}catch(e){}map.easeTo({pitch:TRE?50:0,bearing:TRE?-17:0,...(TRE&&map.getZoom()<15.5?{zoom:15.5}:{}),duration:900});if(TRE&&!stileObj().v)toast('Gli edifici 3D si vedono con le mappe Mappa, Colorata, Chiara, Notte e Fiordo');$('#b3d').classList.toggle('on',TRE)});
$('#bfit').addEventListener('click',()=>inquadra());
$('#bqui').addEventListener('click',()=>{if(!IO){accesso();return}scegli=!scegli;$('#mapwrap').classList.toggle('picking',scegli);toast(scegli?'Tocca il punto della mappa da proporre':'Annullato');$('#lpanel').classList.remove('on');$('#blayers').classList.remove('on')});

let MK=[];
function evMappa(){if(filter==null||OPZ.tutto)return V.giorni.flatMap((g,i)=>g.zona==='Roma'?[]:tappe(i)).filter(e=>e.lat!=null);return tappe(filter).filter(e=>e.lat!=null)}
function propMappa(){const gs=filter==null||OPZ.tutto?V.giorni:[V.giorni[filter]];return gs.flatMap(g=>propDi(g.data)).filter(p=>!p.ok&&p.lat!=null)}
function pinEl(e,label,cls){const el=document.createElement('button');el.className='pinw'+(!e.partenza&&!cls.includes('prop')&&visti(e).length?' vis':'');el.setAttribute('aria-label',e.titolo);el.innerHTML=`<div class="pin ${cls}" style="--c:${cls.includes('prop')?PCOL[e.autore]:col(e.d)}"><span>${esc(label)}</span></div>`;return el}
function popHTML(e){const g=V.giorni[e.d];return`<div class="pop" style="--c:${col(e.d)}">${e.wiki?ph(e.wiki,560,'','',e.d+1,e.titolo):''}<div class="bd"><small>Giorno ${e.d+1} · ${esc(corto(g.data))}${e.ora?' · '+esc(e.ora):''}</small><h4>${esc(e.titolo)}</h4>${bollino(bigliettoDi(rid(e)))}${e.prop?`<p class="by">${avatar(e.autore,18)} ${e.ok?'approvata, ':''}proposta di ${esc(e.autore)}</p>`:''}${(e.note||e.nota)?`<p>${esc((e.note||e.nota).slice(0,160))}</p>`:''}${staTxt(e)}${rbar(rid(e),e.prop?e.voti:null,e.prop?`${e.data}|${e.id}`:null)}
 <div class="acts"><a class="btn pri" href="${arrivo(e,ME)}" target="_blank" rel="noopener">Come arrivo</a><a class="btn" href="${esc(gmap(e))}" target="_blank" rel="noopener">Google Maps</a><a class="btn" href="#g${e.d+1}">Giorno ${e.d+1}</a></div></div></div>`}
function disegna(fit){if(!map)return;MK.forEach(m=>m.remove());MK=[];const giorno=filter!=null&&!OPZ.tutto,evs=evMappa(),ps=propMappa();
 evs.forEach(e=>{const el=pinEl(e,giorno?e.n:e.d+1,(e.tipo==='hotel'?'hotel ':'')+(e.fonte==='gruppo'?'grp ':'')+(e.id===selId?'sel':''));
  const pop=new maplibregl.Popup({offset:30,maxWidth:'290px'}).setHTML(popHTML(e));pop.on('open',()=>{riempiFoto(pop.getElement());seleziona(e.id,false)});
  const m=new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([e.lng,e.lat]).setPopup(pop).addTo(map);m._id=e.id;MK.push(m)});
 if(giorno){const h=sequenza(filter)[0];if(h&&h.partenza){const el=pinEl({...h,partenza:true},'H','hotel');el.setAttribute('aria-label','Partenza: '+h.titolo);const m=new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([h.lng,h.lat]).setPopup(new maplibregl.Popup({offset:30,maxWidth:'260px'}).setHTML(`<div class="bd"><small>Si parte da</small><b style="display:block">${esc(h.titolo)}</b></div>`)).addTo(map);m._id='h-'+h.id;MK.push(m)}}
 ps.forEach(p=>{const el=pinEl(p,(p.autore||'?')[0],'prop');el.setAttribute('aria-label',`Proposta di ${p.autore}: ${p.titolo}`);el.title=`Proposta di ${p.autore} · ${p.nv} voti`;el.insertAdjacentHTML('beforeend',`<i class="ptag">proposta${p.nv?' · '+p.nv+' sì':''}</i>`);const pop=new maplibregl.Popup({offset:22,maxWidth:'300px'}).setHTML(`<div class="pop"><div class="bd">${propCard(p)}</div></div>`);
  const m=new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([p.lng,p.lat]).setPopup(pop).addTo(map);m._id=p.id;MK.push(m)});
 rotta();disegnaIdee();carosello(evs,ps);tline();if(fit)inquadra(evs.concat(ps))}
function inquadra(pts=evMappa().concat(propMappa())){if(!map||!pts.length)return;if(filter==null&&!OPZ.tutto){const tk=pts.filter(e=>V.giorni[e.d]?.zona==='Tokyo');if(tk.length)pts=tk}
 const b=new maplibregl.LngLatBounds();pts.forEach(e=>b.extend([e.lng,e.lat]));const ph=($('#mpanel')||{}).offsetHeight||0;map.fitBounds(b,{padding:{top:80,left:innerWidth>860?40:36,right:70,bottom:ph+30},maxZoom:16,duration:700})}
function seleziona(id,vola=true){selId=id;MK.forEach(m=>{const p=m.getElement().querySelector('.pin');p&&p.classList.toggle('sel',m._id===id)});
 $$('.card.sel,.cc.sel').forEach(x=>x.classList.remove('sel'));$$(`[data-sel="${id}"]`).forEach(x=>x.classList.add('sel'));
 const cc=$(`.cc[data-sel="${id}"]`);if(cc&&!carScroll){if(PS===2)cc.scrollIntoView({block:'nearest',behavior:'smooth'});else cc.parentNode.scrollTo({left:cc.offsetLeft-12,behavior:'smooth'})}
 if(filter!=null&&!OPZ.tutto&&map){try{setAlt((TL||giornata(filter)).legs.findIndex(l=>l.B.id===id))}catch(e){}}
 const m=MK.find(x=>x._id===id);if(vola&&m)map.flyTo({center:m.getLngLat(),zoom:Math.max(map.getZoom(),15.5),duration:700});const e=PIANO.find(x=>x.id===id);if(e&&vola)evidenzia(e)}
const apriPin=id=>{const m=MK.find(x=>x._id===id);if(m&&!m.getPopup().isOpen())m.togglePopup()};
let carScroll=false,carT;
function carosello(evs,ps){const c=$('#carousel');c.innerHTML=evs.concat(ps).map(e=>`<div class="cc" data-sel="${esc(e.id)}" style="--c:${e.prop&&!e.ok?PCOL[e.autore]:col(e.d)}">${ph(e.wiki,240,'','',e.d+1,e.titolo)}<div><small>${e.prop&&!e.ok?'Proposta di '+esc(e.autore):(filter!=null&&!OPZ.tutto?e.n+' · ':'G'+(e.d+1)+' · ')+esc(e.ora||'')}</small><b>${esc(e.titolo)}</b><div class="acts"><a class="btn pri" href="${arrivo(e,ME)}" target="_blank" rel="noopener">Come arrivo</a><button class="btn" data-pop="${esc(e.id)}">Dettagli</button></div></div></div>`).join('');riempiFoto(c)}
$('#carousel').addEventListener('scroll',()=>{if(PS!==1)return;carScroll=true;clearTimeout(carT);carT=setTimeout(()=>{const c=$('#carousel'),mid=c.scrollLeft+c.clientWidth/2;let best=null,bd=1e9;c.querySelectorAll('.cc').forEach(x=>{const d=Math.abs(x.offsetLeft+x.clientWidth/2-mid);if(d<bd){bd=d;best=x}});if(best)seleziona(best.dataset.sel,true);carScroll=false},160)});

/* ---------- 1. percorsi veri a piedi e in auto (Valhalla su OpenStreetMap), salvati sul telefono ---------- */
const VAL=['https://valhalla1.openstreetmap.de/route'];
let RT=store.get('bij:rt',{}),rtCoda=[],rtVia=false,rtT=null;
function dec6(s){const c=[];let i=0,lat=0,lng=0;while(i<s.length){let b,sh=0,r=0;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32);lat+=r&1?~(r>>1):r>>1;sh=0;r=0;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32);lng+=r&1?~(r>>1):r>>1;c.push([lng/1e6,lat/1e6])}return c}
const rtKey=(a,b,m)=>m+':'+[a.lat,a.lng,b.lat,b.lng].map(x=>(+x).toFixed(4)).join(',');
function vero(a,b,m){if(km(a.lat,a.lng,b.lat,b.lng)<.05)return null;const k=rtKey(a,b,m),v=RT[k];if(v){if(v==='x')return null;const j=v.lastIndexOf('|'),c=dec6(v.slice(0,j)),d=km(a.lat,a.lng,b.lat,b.lng),lim=Math.max(3,d*2.5);
  if(!c.length||c.some(p=>km(p[1],p[0],a.lat,a.lng)>lim&&km(p[1],p[0],b.lat,b.lng)>lim)){RT[k]='x';return null}return{c,min:Math.round(+v.slice(j+1)/60)}}
 if(!rtCoda.some(q=>q.k===k)&&rtCoda.length<40)rtCoda.push({k,a,b,m});rtVai();return null}
async function rtVai(){if(rtVia||!navigator.onLine)return;rtVia=true;let nuovi=0;
 while(rtCoda.length){const q=rtCoda.shift();const body={locations:[{lat:q.a.lat,lon:q.a.lng},{lat:q.b.lat,lon:q.b.lng}],costing:q.m==='piedi'?'pedestrian':'auto',units:'kilometers'};
  try{const r=await fetch(VAL[0]+'?json='+enc(JSON.stringify(body)));if(r.status===400){RT[q.k]='x';continue}if(!r.ok)throw r.status;const j=await r.json(),L=j.trip&&j.trip.legs&&j.trip.legs[0];
   if(L){RT[q.k]=L.shape+'|'+Math.round(j.trip.summary.time);nuovi++}}catch(e){rtCoda.length=0;break}
  await new Promise(r=>setTimeout(r,250))}
 rtVia=false;if(nuovi){const ks=Object.keys(RT);if(ks.length>400)ks.slice(0,ks.length-400).forEach(k=>delete RT[k]);store.set('bij:rt',RT);clearTimeout(rtT);rtT=setTimeout(()=>{rotta();if(TL&&!tPlay)tline()},150)}}

/* ---------- 2. evidenzia l'edificio della tappa (solo mappe vettoriali con edifici 3D) ---------- */
let HL=null;
function strBuild(){return map.getStyle().layers.filter(l=>l['source-layer']==='building').map(l=>l.id)}
function evidenzia(e){if(!map||!map.getSource('hl'))return;e=null;/* edifici colorati tolti: il 3D resta quello della mappa */if(!e||e.lat==null){map.getSource('hl').setData({type:'FeatureCollection',features:[]});HL=null;return}HL=e;
 const go=()=>{if(HL!==e)return;const L=strBuild();if(!L.length)return;const pt=map.project([e.lng,e.lat]);let f=map.queryRenderedFeatures([[pt.x-6,pt.y-6],[pt.x+6,pt.y+6]],{layers:L});
  if(!f.length)f=map.queryRenderedFeatures([[pt.x-26,pt.y-26],[pt.x+26,pt.y+26]],{layers:L});const b=f.find(x=>/Polygon/.test(x.geometry.type));
  map.getSource('hl').setData({type:'FeatureCollection',features:b?[{type:'Feature',properties:{h:(b.properties.render_height||b.properties.height||12)+1.5,m:b.properties.render_min_height||0,c:col(e.d??0)},geometry:b.geometry}]:[]})};
 if(map.loaded()&&!map.isMoving())go();map.once('idle',go)}

/* ---------- 3. sole, cielo e notte all'ora dello slider ---------- */
const SOL=(()=>{const rad=Math.PI/180,e=rad*23.4397;
 const pos=(date,lat,lng)=>{const d=date.valueOf()/864e5-.5+2440588-2451545,M=rad*(357.5291+.98560028*d),C=rad*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M)),L=M+C+rad*102.9372+Math.PI;
  const dec=Math.asin(Math.sin(e)*Math.sin(L)),ra=Math.atan2(Math.sin(L)*Math.cos(e),Math.cos(L)),H=rad*(280.16+360.9856235*d)-rad*-lng-ra,phi=rad*lat;
  return{alt:Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H))/rad,az:(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))/rad+180)%360}};
 const quando=(data,m,lat,lng)=>new Date(`${data}T${hm(m)}:00+09:00`);
 const orari=(data,lat,lng)=>{let alba=null,tram=null,prev=null;for(let m=240;m<=1260;m+=2){const a=pos(quando(data,m),lat,lng).alt;if(prev!=null){if(prev<-.833&&a>=-.833)alba=m;if(prev>=-.833&&a<-.833)tram=m}prev=a}return{alba,tram}};
 return{pos,quando,orari}})();
const mixc=(a,b,f)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*Math.max(0,Math.min(1,f))).toString(16).padStart(2,'0')).join('')};
const FASI=[[-12,'#0a1330','#1d2550','#3a4a7a',.55],[-4,'#28366a','#c97a62','#ffb38a',.32],[2,'#6e8fc8','#ffc58f','#ffcf9e',.08],[12,'#8cc4f5','#e9f3fc','#fff5e6',0],[90,'#7fbdf3','#e6f2fc','#ffffff',0]];
function luce(alt){let k=0;while(k<FASI.length-1&&alt>FASI[k+1][0])k++;const A=FASI[k],B=FASI[Math.min(k+1,FASI.length-1)],f=B===A?0:(alt-A[0])/(B[0]-A[0]);
 return{sky:mixc(A[1],B[1],f),hor:mixc(A[2],B[2],f),luce:mixc(A[3],B[3],f),notte:A[4]+(B[4]-A[4])*Math.max(0,Math.min(1,f))}}
let CIELO=null;
function cielo(data,m,lat,lng){if(!map||!map.getLayer('notte'))return;if(data==null){CIELO=null;try{map.setSky({});map.setLight({anchor:'viewport',position:[1.15,210,30],color:'#ffffff',intensity:.5})}catch(e){}if(map.getLayer('notte'))map.setPaintProperty('notte','fill-opacity',0);return}
 const s=SOL.pos(SOL.quando(data,m),lat,lng),c=luce(s.alt);CIELO={data,m,lat,lng,alt:s.alt};
 try{map.setSky({'sky-color':c.sky,'horizon-color':c.hor,'fog-color':c.hor,'sky-horizon-blend':.6,'horizon-fog-blend':.5,'fog-ground-blend':.6,'atmosphere-blend':.8});
  map.setLight({anchor:'map',position:[1.5,s.az,Math.max(5,Math.min(88,90-Math.max(s.alt,2)))],color:c.luce,intensity:s.alt>0?.55:.25})}catch(e){}
 if(map.getLayer('notte'))map.setPaintProperty('notte','fill-opacity',Math.min(c.notte,.38))}

/* ---------- 4. rilievo 3D e il Fuji dal finestrino ---------- */
const DEM={type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,maxzoom:14,attribution:'Rilievo © Mapzen, AWS Terrain Tiles'};
let TRE=store.get('bij:3d',false);
function terreno(on){if(!map||!map.getSource('dem'))return;try{map.setTerrain(on?{source:'dem',exaggeration:1.35}:null)}catch(e){}if(map.getLayer('rilievo'))map.setLayoutProperty('rilievo','visibility',on?'visible':'none')}
const FUJI=[138.7274,35.3606];
const TOKAIDO=[['Tokyo',139.7671,35.6812],['Shinagawa',139.7387,35.6285],['',139.66,35.56],['Shin-Yokohama',139.6176,35.5075],['',139.36,35.33],['Odawara',139.1554,35.2564],['Atami',139.0779,35.1037],['Mishima',138.9110,35.1263],['',138.80,35.135],['Shin-Fuji',138.6633,35.1424],['',138.53,35.07],['Shizuoka',138.3890,34.9716],['Kakegawa',138.0146,34.7693],['Hamamatsu',137.7350,34.7039],['Toyohashi',137.3817,34.7629],['',137.09,34.95],['Nagoya',136.8815,35.1709],['Gifu-Hashima',136.6857,35.3155],['Maibara',136.2900,35.3146],['',136.02,35.07],['Kyoto',135.7588,34.9858]];
const brg=(a,b)=>{const r=Math.PI/180,y=Math.sin((b[0]-a[0])*r)*Math.cos(b[1]*r),x=Math.cos(a[1]*r)*Math.sin(b[1]*r)-Math.sin(a[1]*r)*Math.cos(b[1]*r)*Math.cos((b[0]-a[0])*r);return(Math.atan2(y,x)/r+360)%360};
const angd=(a,b)=>((b-a+540)%360)-180;
let FJ=null;
function fujiScena(verso){if(!map)return;if(FJ){fujiStop();return}stopPlay();
 const andata=verso!=='ritorno',P=andata?TOKAIDO:TOKAIDO.slice().reverse(),C=P.map(p=>[p[1],p[2]]),{s:tot,d}=lungh(C);
 const g=V.giorni.find(g=>g.data===(andata?'2027-01-03':'2027-01-08')),sh=g&&g.eventi.find(e=>e.tipo==='treno'&&/Shinkansen/.test(e.titolo)),dep=minDi(sh?sh.ora:(andata?'10:30':'11:00')),durata=135,data=g?g.data:'2027-01-03';
 const kFuji=P.findIndex(p=>p[0]==='Shin-Fuji'),dFuji=d[kFuji],lato=andata?'a destra (posti dal lato D-E)':'a sinistra (posti dal lato A)',tFuji=hm(dep+durata*dFuji/tot);
 const hud=document.createElement('div');hud.id='fujihud';hud.innerHTML=`<div class="fh1"><b>Shinkansen ${andata?'Tokyo → Kyoto':'Kyoto → Tokyo'}</b><span class="fclock"></span></div><div class="fh2"></div><div class="fbar"><i></i></div><div class="acts"><button class="btn sm" data-fj="pausa">Pausa</button><button class="btn sm" data-fj="esci">Chiudi</button></div>`;
 $('#mapwrap').appendChild(hud);document.body.classList.add('fujimode');
 terreno(true);const el=document.createElement('div');el.className='treno';el.innerHTML=ico('treno',18);const mk=new maplibregl.Marker({element:el}).setLngLat(C[0]).addTo(map);
 const fe=document.createElement('div');fe.className='fujilab';fe.innerHTML='<b>Monte Fuji</b><small>3.776 m</small>';const fm=new maplibregl.Marker({element:fe,anchor:'bottom'}).setLngLat(FUJI).addTo(map);
 FJ={fm,mk,hud,P,C,tot,d,dep,durata,data,dFuji,lato,tFuji,f:0,pausa:false,last:0,brg:brg(C[0],C[1]),andata};
 hud.addEventListener('click',e=>{const b=e.target.closest('[data-fj]');if(!b)return;if(b.dataset.fj==='esci')fujiStop();else{FJ.pausa=!FJ.pausa;b.textContent=FJ.pausa?'Riprendi':'Pausa'}});
 map.jumpTo({center:C[0],zoom:12,pitch:70,bearing:FJ.brg});const DUR=matchMedia('(prefers-reduced-motion:reduce)').matches?90000:50000;
 const passo=ts=>{if(!FJ)return;if(!FJ.last)FJ.last=ts;const dt=ts-FJ.last;if(dt<33){FJ.raf=requestAnimationFrame(passo);return}FJ.last=ts;
  if(!FJ.pausa){const x=FJ.f*tot,vicino=Math.abs(x-dFuji)<45;FJ.f=Math.min(1,FJ.f+dt/DUR*(vicino?.45:1))}
  const x=FJ.f*tot,p=lungoLinea(C,FJ.f),avanti=lungoLinea(C,Math.min(1,FJ.f+.004)),dir=brg(p,avanti),m=dep+durata*FJ.f,dfj=x-dFuji,vede=dfj>-75&&dfj<55;
  const verso=vede?brg(p,FUJI):(dir+(andata?62:-62)+360)%360;FJ.brg=(FJ.brg+angd(FJ.brg,verso)*.06+360)%360;
  mk.setLngLat(p);map.jumpTo({center:p,bearing:FJ.brg,pitch:vede?74:68,zoom:vede?11.2:12.2});
  const k=FJ.d.findIndex(v=>v>x),prox=P.slice(Math.max(1,k)).find(q=>q[0]);
  hud.querySelector('.fclock').textContent=hm(m);hud.querySelector('.fbar i').style.width=(FJ.f*100)+'%';
  hud.querySelector('.fh2').innerHTML=vede?`<b class="fnow">Il Fuji è ${esc(lato)}</b><small>Verso le ${tFuji}, quando il treno attraversa il fiume Fuji vicino a Shin-Fuji. Orario indicativo.</small>`:`<span>Prossima: <b>${esc(prox?prox[0]:'arrivo')}</b></span><small>${dfj<0?`Il Fuji compare tra circa ${Math.max(1,Math.round(-dfj/tot*durata))} min, ${esc(lato)}`:'Il Fuji è alle spalle'}</small>`;
  if(CIELO!==null||true)cielo(data,m,p[1],p[0]);
  if(FJ.f>=1){hud.querySelector('.fh2').innerHTML=`<b>Arrivo a ${andata?'Kyoto':'Tokyo'} verso le ${hm(dep+durata)}</b><small>Il Fuji si vede ${esc(lato)} verso le ${tFuji}, se il cielo è limpido.</small>`;return}
  FJ.raf=requestAnimationFrame(passo)};
 FJ.raf=requestAnimationFrame(passo)}
function fujiStop(){if(!FJ)return;cancelAnimationFrame(FJ.raf);FJ.mk.remove();FJ.fm.remove();FJ.hud.remove();FJ=null;document.body.classList.remove('fujimode');terreno(false);cielo(null);map.easeTo({pitch:TRE?50:0,bearing:TRE?-17:0,duration:600});if(TL)tline()}

/* ---------- percorsi del giorno sulla mappa: verde il consigliato, grigio le alternative ---------- */
const VERDE='#12a150';
function sequenza(i){const T=tappe(i).filter(e=>e.lat!=null&&/^\d\d:\d\d$/.test(e.ora||'')),h=hotelPrima(i-1,'99');
 const seq=(h&&V.giorni[i].zona===V.giorni[i-1]?.zona&&T.length&&km(h.lat,h.lng,T[0].lat,T[0].lng)>.08?[{...h,partenza:true}]:[]).concat(T);return seq}
function geomLeg(da,a,L){const S=ST?ST.stazioni:[],dritta=[[da.lng,da.lat],[a.lng,a.lat]];let tg=null;
 if(L&&L.tr){const st=[];L.tr.corse.forEach(t=>t.fermate.forEach(k=>{const p=[S[k].lon,S[k].lat],u=st.at(-1);if(!u||u[0]!==p[0]||u[1]!==p[1])st.push(p)}));
  if(st.length){const s0={lng:st[0][0],lat:st[0][1]},s1={lng:st.at(-1)[0],lat:st.at(-1)[1]},w1=vero(da,s0,'piedi'),w2=vero(s1,a,'piedi');tg=[...(w1?w1.c:[[da.lng,da.lat]]),...st,...(w2?w2.c:[[a.lng,a.lat]])]}}
 const strada=m=>{const v=vero(da,a,m);return v?v.c:dritta};
 if(!L||L.lungo)return{best:dritta,alt:null};const k=L.best;
 const best=k==='treno'&&tg?tg:k==='piedi'?strada('piedi'):(k==='taxi'||k==='bus')?strada('auto'):dritta;
 const alt=k==='treno'?(L.tx?strada('auto'):strada('piedi')):tg;return{best,alt}}
function giornata(i){const seq=sequenza(i),legs=[],min=t=>{const[a,b]=t.split(':').map(Number);return a*60+b};
 seq.forEach((e,k)=>{e.t=e.partenza?null:min(e.ora)});
 for(let k=1;k<seq.length;k++){const A=seq[k-1],B=seq[k];if(km(A.lat,A.lng,B.lat,B.lng)<=.08)continue;const L=legInfo(A,B);const G=geomLeg(A,B,L);
  let dur=L&&!L.lungo&&L.min?L.min:L&&L.lungo?Math.max(30,(B.t-(A.fine&&/^\d\d:\d\d$/.test(A.fine)?min(A.fine):A.t||B.t-60))):15;
  const fa=A.fine&&/^\d\d:\d\d$/.test(A.fine)&&!(L&&L.lungo)?min(A.fine):null;let arr=B.t,dep=arr-dur;
  if(fa!=null&&fa>=(A.t??0)&&fa+dur<=B.t){dep=fa;arr=fa+dur}if(A.t!=null&&dep<A.t){dep=A.t;arr=Math.max(arr,dep+1)}if(A.partenza)A.t=dep;B.arrivo=arr;legs.push({A,B,L,G,dep,arr})}
 const t0=seq.length?(seq[0].t??0):0,t1=seq.length?Math.max(...seq.map(e=>e.t??0))+45:60;return{seq,legs,t0,t1}}
function lungh(c){let s=0;const d=[0];for(let k=1;k<c.length;k++){s+=km(c[k-1][1],c[k-1][0],c[k][1],c[k][0]);d.push(s)}return{s,d}}
function lungoLinea(c,f){const{s,d}=lungh(c),x=s*f;for(let k=1;k<c.length;k++)if(d[k]>=x){const u=(x-d[k-1])/((d[k]-d[k-1])||1);return[c[k-1][0]+(c[k][0]-c[k-1][0])*u,c[k-1][1]+(c[k][1]-c[k-1][1])*u]}return c.at(-1)}
const NOMEK={piedi:'a piedi',treno:'in treno e metro',taxi:'in taxi',bus:'in bus',lungo:'in treno'};
function featLegs(){if(filter==null||OPZ.tutto||OPZ.percorsi===false)return[];const F=[];
 giornata(filter).legs.forEach((l,i)=>{const L=l.L,lab=L&&!L.lungo?`${L.sum.nome}${L.min?' ~'+L.min+' min':''}${L.sum.pp?' · ¥'+L.sum.pp:''}`:'treno';
  const vp=L&&L.best==='piedi'?vero(l.A,l.B,'piedi'):null,lab2=vp?`a piedi ~${Math.max(1,vp.min)} min`:lab;const alab=l.G.alt?(L.best==='treno'?'taxi o a piedi':'treno e metro'):'';F.push({type:'Feature',properties:{best:1,i,lab:lab2,alab,k:L?L.best:'piedi',da:l.A.titolo,a:l.B.titolo,o:`${l.A.lat},${l.A.lng}`,d:`${l.B.lat},${l.B.lng}`},geometry:{type:'LineString',coordinates:l.G.best}});
  if(l.G.alt)F.push({type:'Feature',properties:{best:0,i,lab:alab,k:'alt'},geometry:{type:'LineString',coordinates:l.G.alt}})});return F}
function rotta(){if(!map||!map.getSource('rotta'))return;map.getSource('rotta').setData({type:'FeatureCollection',features:featLegs()})}

/* ---------- slider della giornata ---------- */
let TL=null,tDot=null,tPlay=null;
const hm=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function tline(){const box=$('#mpanel');if(!box)return;const on=document.body.classList.contains('mapmode')||innerWidth>860;
 const G=map&&on&&filter!=null&&!OPZ.tutto?giornata(filter):null;
 if(!G||G.seq.length<2){box.classList.remove('tl');if(tDot){tDot.remove();tDot=null}stopPlay();TL=null;evidenzia(null);if(!FJ)cielo(null);
  const n=evMappa().length;box.querySelector('.tora').textContent=filter==null||OPZ.tutto?'Tutto il viaggio':`Giorno ${filter+1}`;box.querySelector('.tsun').textContent='';box.querySelector('.tnow').textContent=`${n} tappe sulla mappa`;box.querySelector('.tlab').textContent='';box.querySelector('.tfuji').hidden=true;misuraPanel();return}
 TL=G;box.classList.add('tl');
 const sp=G.t1-G.t0||1,r=box.querySelector('input');r.min=G.t0;r.max=G.t1;r.step=5;if(!(+r.value>=G.t0&&+r.value<=G.t1))r.value=G.t0;
 box.querySelector('.tticks').innerHTML=G.seq.filter(e=>e.t!=null).map((e,k)=>`<span style="left:${(e.t-G.t0)/sp*100}%;--c:${e.partenza?'#15171c':col(e.d)}" title="${esc(e.ora+' '+e.titolo)}">${e.partenza?'H':e.n||k}</span>`).join('');
 box.querySelector('.tfuji').hidden=!['2027-01-03','2027-01-08'].includes(V.giorni[filter].data);posTL(+r.value,false);misuraPanel()}
function posTL(t,segui){if(!TL)return;const G=TL;let p=null,txt='',sub='';
 const l=G.legs.find(l=>t>=l.dep&&t<l.arr);
 if(l){const f=(t-l.dep)/((l.arr-l.dep)||1),c=l.G.best;p=lungoLinea(c,f);const k=l.L?l.L.best:'piedi';
  if(k==='treno'&&l.L.tr){const tr=l.L.tr,S=ST.stazioni;let acc=tr.pa,corsa=null;for(const c2 of tr.corse){if((t-l.dep)>=acc&&(t-l.dep)<acc+c2.min){corsa=c2;break}acc+=c2.min+5}
   txt=corsa?`In treno: ${ST.linee[corsa.l].n} verso ${corsa.verso||nomeS(corsa.ultima)}`:'A piedi verso la stazione o tra un treno e l\'altro';}
  else txt=`${NOMEK[k]||'in viaggio'} verso ${l.B.titolo}`.replace(/^./,c=>c.toUpperCase());
  sub=`arrivo verso le ${hm(l.arr)} a ${l.B.titolo}`}
 else{let e=G.seq[0];for(const x of G.seq){const ta=x.arrivo!=null?Math.min(x.arrivo,x.t??x.arrivo):x.t;if(ta!=null&&ta<=t)e=x}p=[e.lng,e.lat];txt=e.partenza?`Partenza da ${e.titolo}`:`${e.titolo}`;
  const nx=G.legs.find(l=>l.dep>t);sub=e.partenza?'':e.arrivo!=null&&e.t!=null&&t<e.t?`arrivati, la tappa inizia alle ${e.ora}`:nx?`fino alle ${hm(nx.dep)} circa, poi ${(nx.L&&nx.L.sum?nx.L.sum.nome:'spostamento').toLowerCase()}`:'ultima tappa del giorno';if(!e.partenza&&e.id&&selId!==e.id)seleziona(e.id,false)}
 const box=$('#mpanel');box.querySelector('.tora').textContent=hm(t);box.querySelector('.tnow').textContent=txt;box.querySelector('.tlab').textContent=sub;
 if(!tDot){const el=document.createElement('div');el.className='tdot';el.title='Dove siete a quest\'ora';tDot=new maplibregl.Marker({element:el}).setLngLat(p).addTo(map)}else tDot.setLngLat(p);
 tDot.getElement().style.setProperty('--c',col(filter));tDot.getElement().dataset.ora=hm(t);const prev=TL.pos;TL.pos=p;
 const g=V.giorni[filter],ss=SOL.orari(g.data,p[1],p[0]);box.querySelector('.tsun').textContent=ss.alba?`Alba ${hm(ss.alba)} · tramonto ${hm(ss.tram)}`:'';if(tPlay)cielo(g.data,t,p[1],p[0]);else if(CIELO&&!FJ)cielo(null);
 const ferma=!l?G.seq.filter(x=>x.t!=null||x.partenza).reduce((a,x)=>{const ta=x.arrivo!=null?Math.min(x.arrivo,x.t??x.arrivo):x.t;return ta!=null&&ta<=t?x:a},G.seq[0]):null;
 if(ferma&&ferma.id&&TL.ferma!==ferma.id){TL.ferma=ferma.id;evidenzia(ferma);if(tPlay&&!ferma.partenza){TL.hold=16;setTimeout(()=>{if(tPlay)apriPin(ferma.id)},350)}}else if(!ferma&&TL.ferma){TL.ferma=null;if(tPlay)$$('.maplibregl-popup').forEach(x=>x.remove())}
 if(segui){const mov=prev&&km(prev[1],prev[0],p[1],p[0])>.005;if(mov)TL.brg=(TL.brg??map.getBearing())+angd(TL.brg??map.getBearing(),brg(prev,p))*.35;
  const z=l?(l.L&&l.L.best==='treno'?14.2:16.2):16.6;map.easeTo({center:p,duration:tPlay?260:500,zoom:z,pitch:62,bearing:TL.brg??map.getBearing()})}}
let PSprima=null;
function stopPlay(){if(tPlay){clearInterval(tPlay);tPlay=null;const b=$('#mpanel .tplay');if(b){b.classList.remove('on');b.setAttribute('aria-label','Riproduci la giornata')}if(!FJ)cielo(null);if(PSprima!=null){panelState(PSprima,false);PSprima=null}}}
function initTline(){const box=$('#mpanel'),r=box.querySelector('input');panelState(PS,false);
 r.addEventListener('input',()=>{stopPlay();posTL(+r.value,false)});
 box.querySelector('.tplay').addEventListener('click',()=>{if(tPlay){stopPlay();return}if(+r.value>=+r.max)r.value=r.min;const b=box.querySelector('.tplay');b.classList.add('on');b.setAttribute('aria-label','Pausa');
  if(PS>0){PSprima=PS;panelState(0,false)}
  tPlay=setInterval(()=>{if(TL&&TL.hold>0){TL.hold--;return}const v=Math.min(+r.max,+r.value+5);r.value=v;posTL(v,true);if(v>=+r.max)stopPlay()},matchMedia('(prefers-reduced-motion:reduce)').matches?400:90)});
 box.querySelector('.tticks').addEventListener('click',e=>{const s=e.target.closest('span');if(!s)return;const G=TL,k=[...s.parentNode.children].indexOf(s),x=G.seq.filter(e=>e.t!=null)[k];if(x){r.value=x.t;posTL(x.t,true)}});
 box.querySelector('.tfuji').addEventListener('click',()=>fujiScena(V.giorni[filter].data==='2027-01-08'?'ritorno':'andata'));
 box.querySelector('.tkb').addEventListener('click',()=>{if(TL&&TL.pos)konbiniVicini({lng:TL.pos[0],lat:TL.pos[1]})})}

/* ---------- suggerimenti sulla mappa ---------- */
const EMO={visita:'torii',esperienza:'stella',cibo:'cibo',shopping:'borsa',evento:'calendario',notte:'luna',gita:'treno',partita:'pallone'};
let IMK=[];
function ideeMappa(){if(OPZ.idee===false)return[];const d=filter!=null&&!OPZ.tutto?V.giorni[filter].data:null;return IDEE.filter(x=>x.lat!=null&&(!d||x.giorni.includes(d)&&!chiusoIl(x,d)))}
function disegnaIdee(){if(!map)return;const L=ideeMappa(),z=map.getZoom(),es=MODO==='esplora',grp=es&&z<14.5,chiave=L.map(x=>x.id).join()+'|'+MODO+'|'+(grp?Math.floor(z*2):'n');
 if(chiave===disegnaIdee.k){IMK.forEach(m=>{const p=m.getPopup&&m.getPopup(),el=p&&p.getElement(),rb=el&&el.querySelector('.rbar');if(rb)rb.outerHTML=rbar(m._id)});return}
 disegnaIdee.k=chiave;IMK.forEach(m=>m.remove());IMK=[];$('#mapwrap').classList.toggle('zlo',z<15);
 let G=L.map(x=>[x]);
 if(grp){G=[];L.forEach(x=>{const p=map.project([x.lng,x.lat]),g=G.find(g=>Math.hypot(g.p.x-p.x,g.p.y-p.y)<44);if(g)g.push(x);else{const n=[x];n.p=p;G.push(n)}})}
 G.forEach(g=>{if(g.length>1){const el=document.createElement('button');el.className='icl';const lng=g.reduce((a,x)=>a+x.lng,0)/g.length,lat=g.reduce((a,x)=>a+x.lat,0)/g.length;
   el.innerHTML=`${ico(EMO[g[0].cat],14)}<span>${g.length}</span>`;el.setAttribute('aria-label',`${g.length} suggerimenti qui: avvicina`);
   el.addEventListener('click',ev=>{ev.stopPropagation();map.easeTo({center:[lng,lat],zoom:Math.min(17,z+2),duration:500})});
   const m=new maplibregl.Marker({element:el}).setLngLat([lng,lat]).addTo(map);m._id='grp';IMK.push(m);return}
  const x=g[0],el=document.createElement('button');el.className='ipin'+(es?'':' mini');el.style.setProperty('--k',CATC[x.cat]||'#555');el.setAttribute('aria-label',x.titolo);el.innerHTML=ico(EMO[x.cat],14);
  const pop=new maplibregl.Popup({offset:14,maxWidth:'300px'}).setHTML(`<div class="pop ipop" style="--k:${CATC[x.cat]}">${ph(x.img||x.wiki,560,'','',3,x.titolo)}<div class="bd"><div>${badge(x)}</div><h4>${esc(x.titolo)}</h4><p class="imeta"><span>${esc(x.orari)}</span><span>${esc(x.prezzo)}</span></p><p>${esc(x.sintesi.slice(0,170))}${x.sintesi.length>170?'…':''}</p>${rbar(x.id)}<div class="acts"><button class="btn pri" data-idea="${esc(x.id)}">Scheda</button><a class="btn" href="${arrivo(x,ME)}" target="_blank" rel="noopener">Come arrivo</a></div></div></div>`);
  pop.on('open',()=>{const el=pop.getElement();riempiFoto(el);const rb=el.querySelector('.rbar');if(rb)rb.outerHTML=rbar(x.id)});
  const m=new maplibregl.Marker({element:el}).setLngLat([x.lng,x.lat]).setPopup(pop).addTo(map);m._id=x.id;IMK.push(m)})}
/* "Mappa" su una proposta o un suggerimento: giorno e ora giusti, come arrivarci dalla tappa prima e come proseguire */
const oraIdea=x=>x.pasto==='pranzo'?'12:30':x.pasto==='cena'?'19:30':(FASCE.find(f=>f[0]===x.fascia)||FASCE[1])[2];
function giornoMigliore(x){const ok=x.giorni.filter(d=>!chiusoIl(x,d));if(!ok.length)return x.giorni[0];const cur=filter!=null&&V.giorni[filter]?.data;if(ok.includes(cur))return cur;
 const dist=d=>{const i=V.giorni.findIndex(g=>g.data===d),T=i<0?[]:tappe(i).filter(e=>e.lat!=null);return T.length?Math.min(...T.map(e=>km(x.lat,x.lng,e.lat,e.lng))):99};return ok.slice().sort((a,b)=>dist(a)-dist(b))[0]}
function vaiInMappa(t){if(t.lat==null)return;$('#sheet').classList.remove('on');const i=V.giorni.findIndex(g=>g.data===t.data);if(i<0)return;
 const go=()=>{if(!map)return;filter=i;selId=null;KBQUI=false;setAlt(-1);chips();disegna(false);
  const tm=minDi(t.ora),S=sequenza(i).filter(e=>rid(e)!==t.id&&!(e.lat===t.lat&&e.lng===t.lng)),prev=[...S].reverse().find(e=>minDi(e.ora)<=tm)||S[0],next=S.find(e=>minDi(e.ora)>tm);
  const linea=(a,b)=>{try{const G=geomLeg(a,b,legInfo(a,b));return G&&G.best||[[a.lng,a.lat],[b.lng,b.lat]]}catch(e){return[[a.lng,a.lat],[b.lng,b.lat]]}};
  const F=[];if(prev)F.push({type:'Feature',properties:{c:'#7b45c4',w:5},geometry:{type:'LineString',coordinates:linea(prev,t)}});if(next)F.push({type:'Feature',properties:{c:'#9aa0ab',w:3},geometry:{type:'LineString',coordinates:linea(t,next)}});
  const src=map.getSource('prova');if(src)src.setData({type:'FeatureCollection',features:F});
  const riga=(a,b,pre)=>{const L=legInfo(a,b);if(!L)return'';if(L.lungo)return`<p>${pre}: trasferimento lungo</p>`;const o=L.sum;return`<p class="pv"><b>${pre} ${esc(a===t?b.titolo:a.titolo)}</b>${a===t?'':` (${esc(a.ora)})`}<br>${o.ico||''} ${esc(o.nome)}${o.min?` · circa ${o.min} min`:''}${o.pp?` · ¥${o.pp} a testa`:''} <a href="${o.url}" target="_blank" rel="noopener">Percorso</a></p>`};
  const html=`<div class="bd"><small>${t.kind==='prop'?'Proposta':'Suggerimento'} · G${i+1} ${esc(corto(t.data))}, verso le ${esc(t.ora)}</small><b style="display:block">${esc(t.titolo)}</b>${prev?riga(prev,t,'Da'):''}${next?riga(t,next,'Poi verso'):''}${t.avviso||''}</div>`;
  const B=new maplibregl.LngLatBounds([t.lng,t.lat],[t.lng,t.lat]);[prev,next].forEach(e=>e&&km(e.lat,e.lng,t.lat,t.lng)<15&&B.extend([e.lng,e.lat]));
  const ph=($('#mpanel')||{}).offsetHeight||0;map.fitBounds(B,{padding:{top:90,left:40,right:70,bottom:ph+40},maxZoom:16,duration:700});
  setTimeout(()=>{const r=$('#mpanel input');if(TL&&r){const v=Math.max(TL.t0,Math.min(TL.t1,tm));r.value=v;posTL(v,false)}if(vaiInMappa.pop)vaiInMappa.pop.remove();vaiInMappa.pop=new maplibregl.Popup({offset:18,maxWidth:'290px'}).setLngLat([t.lng,t.lat]).setHTML(html).addTo(map)},750)};
 if(innerWidth<=860&&location.hash!=='#mappa'){location.hash='#mappa';setTimeout(go,250)}else go()}
function mostraIdea(id){const x=IDX[id];if(!x||x.lat==null)return;const d=giornoMigliore(x);vaiInMappa({id,kind:'idea',titolo:x.titolo,lat:x.lat,lng:x.lng,data:d,ora:oraIdea(x),avviso:avvisoApertura(x,d)})}
function mostraIdeaPin(id){const x=IDX[id];if(!x||x.lat==null)return;$('#sheet').classList.remove('on');
 const vai=()=>{if(OPZ.idee===false){OPZ.idee=true;store.set('bij:opz',OPZ);pannello()}if(!x.giorni.includes(V.giorni[filter??0]?.data)){filter=V.giorni.findIndex(g=>g.data===x.giorni[0]);chips();disegna(false)}else disegnaIdee();
  map.flyTo({center:[x.lng,x.lat],zoom:16,duration:700});setTimeout(()=>{const m=IMK.find(k=>k._id===id);if(m&&!m.getPopup().isOpen())m.togglePopup()},780)};
 if(innerWidth<=860&&location.hash!=='#mappa'){location.hash='#mappa';setTimeout(vai,200)}else vai()}

/* ---------- konbini e punti d'interesse da OpenStreetMap (Overpass) ---------- */
const OVP=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const OVC={},OVF=new Map();let ovT=null,ovAvv=false;
function ovQuery(q){let p=Promise.reject();OVP.forEach(u=>{p=p.catch(()=>fetch(u,{method:'POST',body:'data='+enc(q),headers:{'Content-Type':'application/x-www-form-urlencoded'}}).then(r=>{if(!r.ok)throw r.status;return r.json()}))});return p}
const KBC=n=>/seven|セブン/i.test(n)?'#f58220':/family|ファミリー/i.test(n)?'#0a8a3c':/lawson|ローソン/i.test(n)?'#1b6ec2':/ministop|ミニストップ/i.test(n)?'#e5a800':'#6b7280';
const KBN=t=>t['brand:en']||t['name:en']||t.brand||t.name||'Konbini';
const POIK=t=>t.tourism==='viewpoint'?'Punto panoramico':t.tourism==='museum'?'Museo':t.tourism==='gallery'?'Galleria':t.tourism==='theme_park'?'Parco a tema':t.amenity==='place_of_worship'?(t.religion==='shinto'?'Santuario':t.religion==='buddhist'?'Tempio':'Luogo di culto'):t.historic?'Luogo storico':'Attrazione';
function ovElem(el){const t=el.tags||{},lat=el.lat??el.center?.lat,lng=el.lon??el.center?.lon;if(lat==null)return null;
 if(t.shop==='convenience'){const n=KBN(t);return{type:'Feature',id:el.id,properties:{k:'kb',n,c:KBC(n+' '+(t.name||''))},geometry:{type:'Point',coordinates:[lng,lat]}}}
 const n=t['name:it']||t['name:en']||t['name:latin']||t.name;if(!n)return null;
 return{type:'Feature',id:el.id,properties:{k:'poi',n,ja:t.name&&t.name!==n?t.name:'',tipo:POIK(t),wp:t.wikipedia||'',sito:t.website||''},geometry:{type:'Point',coordinates:[lng,lat]}}}
function ovAggiorna(){if(!map||!map.getSource('ov')||MODO!=='esplora')return;const on=OPZ.konbini!==false||OPZ.poi!==false;if(!on)return;
 if(map.getZoom()<14){if(!ovAvv&&document.body.classList.contains('mapmode')){ovAvv=true;toast('Avvicinate la mappa per vedere konbini e punti d\'interesse')}return}
 const b=map.getBounds(),c=.02,cells=[];for(let y=Math.floor(b.getSouth()/c);y<=Math.floor(b.getNorth()/c);y++)for(let x=Math.floor(b.getWest()/c);x<=Math.floor(b.getEast()/c);x++)cells.push([y,x]);
 cells.filter(([y,x])=>!OVC[y+'|'+x]).slice(0,6).forEach(([y,x])=>{const k=y+'|'+x,S=(y*c).toFixed(3),W=(x*c).toFixed(3),N=((y+1)*c).toFixed(3),E=((x+1)*c).toFixed(3),bb=`(${S},${W},${N},${E})`;
  OVC[k]=ovQuery(`[out:json][timeout:25];(node["shop"="convenience"]${bb};nwr["tourism"~"^(attraction|viewpoint|museum|gallery|theme_park)$"]${bb};nwr["amenity"="place_of_worship"]["wikipedia"]${bb};nwr["historic"]["wikipedia"]${bb};);out center tags 500;`)
   .then(j=>{j.elements.forEach(el=>{const f=ovElem(el);if(f)OVF.set(el.type+el.id,f)});ovDisegna()}).catch(()=>{delete OVC[k]})})}
function ovDisegna(){if(!map||!map.getSource('ov'))return;map.getSource('ov').setData({type:'FeatureCollection',features:[...OVF.values()].filter(f=>f.properties.k==='kb'?(MODO==='esplora'||KBQUI)&&OPZ.konbini!==false:MODO==='esplora'&&OPZ.poi!==false)})}
function konbiniVicini(p){KBQUI=true;if(OPZ.konbini===false){OPZ.konbini=true;store.set('bij:opz',OPZ);pannello()}ovDisegna();
 const near=()=>[...OVF.values()].filter(f=>f.properties.k==='kb').map(f=>({f,d:km(p.lat,p.lng,f.geometry.coordinates[1],f.geometry.coordinates[0])})).filter(x=>x.d<.8).sort((a,b)=>a.d-b.d);
 const mostra=()=>{const n=near();if(!n.length){toast('Nessun konbini trovato entro 800 m');return}const x=n[0],[lng,lat]=x.f.geometry.coordinates;
  const b=new maplibregl.LngLatBounds([p.lng,p.lat],[p.lng,p.lat]);n.slice(0,4).forEach(y=>b.extend(y.f.geometry.coordinates));map.fitBounds(b,{padding:{top:80,bottom:(($('#mpanel')||{}).offsetHeight||0)+40,left:60,right:80},maxZoom:17.5,duration:600});
  new maplibregl.Popup({offset:8,maxWidth:'260px'}).setLngLat([lng,lat]).setHTML(`<div class="bd"><b>${esc(x.f.properties.n)}</b><p>Il konbini più vicino: ${Math.round(x.d*1000)} m, circa ${piedi(x.d)} min a piedi.${n.length>1?` Altri ${n.length-1} entro 800 m.`:''}</p><div class="acts"><a class="btn pri" href="https://www.google.com/maps/dir/?api=1&origin=${p.lat},${p.lng}&destination=${lat},${lng}&travelmode=walking" target="_blank" rel="noopener">Portami lì</a></div></div>`).addTo(map)};
 if(near().length){mostra();return}
 const S=p.lat-.007,N=p.lat+.007,W=p.lng-.009,E=p.lng+.009;toast('Cerco i konbini qui intorno…');
 ovQuery(`[out:json][timeout:20];node["shop"="convenience"](${S},${W},${N},${E});out tags 200;`).then(j=>{j.elements.forEach(el=>{const f=ovElem(el);if(f)OVF.set(el.type+el.id,f)});ovDisegna();mostra()}).catch(()=>toast('Servizio konbini non raggiungibile: riprovate tra poco'))}
function ovPopup(f){const P=f.properties,[lng,lat]=f.geometry.coordinates,wp=P.wp&&P.wp.split(':'),wurl=wp&&wp.length>1?`https://${wp[0]}.wikipedia.org/wiki/${enc(wp.slice(1).join(':'))}`:'';
 const pop=new maplibregl.Popup({offset:8,maxWidth:'280px'}).setLngLat([lng,lat]).setHTML(P.k==='kb'?`<div class="bd"><b>${esc(P.n)}</b><p>Konbini · aperto di solito 24 ore: bancomat, snack, caffè, bagni.</p><div class="acts"><a class="btn pri" href="${arrivo({lat,lng},ME)}" target="_blank" rel="noopener">Come arrivo</a></div></div>`
  :`<div class="pop">${wp&&wp[0]==='en'?ph(wp.slice(1).join(':'),560):''}<div class="bd"><small>${esc(P.tipo)}</small><h4>${esc(P.n)}</h4>${P.ja?`<p lang="ja">${esc(P.ja)}</p>`:''}${vicinaTxt({lat,lng})}<div class="acts"><a class="btn pri" href="https://www.google.com/maps/search/?api=1&query=${enc(P.n)}%20${lat},${lng}" target="_blank" rel="noopener">Google Maps</a>${wurl?`<a class="btn" href="${wurl}" target="_blank" rel="noopener">Wikipedia</a>`:''}<button class="btn" data-qui="${lat},${lng}" data-nome="${esc(P.n)}">Proponi</button></div></div></div>`).addTo(map);
 pop.on('open',()=>riempiFoto(pop.getElement()));riempiFoto(pop.getElement())}

/* ---------- ricerca sulla mappa ---------- */
$('#msearch').addEventListener('input',e=>cercaLuoghi(e.target.value,r=>{cercaLuoghi.m=r;$('#mres').innerHTML=r.map((x,i)=>`<button data-mr="${i}"><b>${esc(x.nome)}</b><small>${esc(x.dove)}</small></button>`).join('')}));
$('#mres').addEventListener('click',e=>{const b=e.target.closest('[data-mr]');if(!b)return;const x=cercaLuoghi.m[+b.dataset.mr];$('#mres').innerHTML='';$('#msearch').value=x.nome;
 map.flyTo({center:[x.lng,x.lat],zoom:16});new maplibregl.Popup({offset:6,maxWidth:'280px'}).setLngLat([x.lng,x.lat]).setHTML(`<div class="bd"><b>${esc(x.nome)}</b><p>${esc(x.dove)}</p>${vicinaTxt(x)}<div class="acts"><button class="btn pri" data-qui="${x.lat},${x.lng}" data-nome="${esc(x.nome)}">Proponi</button><a class="btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.nome)}%20${x.lat},${x.lng}" target="_blank" rel="noopener">Google Maps</a><a class="btn" href="${arrivo(x,ME)}" target="_blank" rel="noopener">Come arrivo</a></div></div>`).addTo(map)});

/* ---------- posizione ---------- */
let meMk=null;
$('#bloc').addEventListener('click',()=>{if(watchId!=null){navigator.geolocation.clearWatch(watchId);watchId=null;$('#bloc').classList.remove('on');return}
 if(!navigator.geolocation){vicino(null,'Questo browser non dà la posizione.');return}$('#bloc').classList.add('on');vicino(null,'Cerco la vostra posizione…');let primo=true;
 watchId=navigator.geolocation.watchPosition(p=>{ME={lat:p.coords.latitude,lng:p.coords.longitude};if(!meMk){const el=document.createElement('div');el.className='me';meMk=new maplibregl.Marker({element:el}).setLngLat([ME.lng,ME.lat]).addTo(map)}else meMk.setLngLat([ME.lng,ME.lat]);
  if(primo){map.flyTo({center:[ME.lng,ME.lat],zoom:16});primo=false}vicino(ME)},()=>{$('#bloc').classList.remove('on');watchId=null;vicino(null,'Posizione non disponibile: consentitela al browser per questo sito.')},{enableHighAccuracy:true,maximumAge:15000})});
function vicino(pos,msg){const n=$('#near');n.classList.add('on');if(!pos){n.innerHTML=`<button class="x" aria-label="Chiudi">×</button>${esc(msg)}`;return}
 const v=vicina(pos.lat,pos.lng),s=stato(),now=adesso(fusoOra()),pool=s.fase==='durante'&&s.i>=0?tappe(s.i).filter(e=>e.lat!=null&&(e.ora||'')>=now.ora):evMappa();
 const nx=pool.length?(s.fase==='durante'?pool[0]:pool.slice().sort((a,b)=>km(pos.lat,pos.lng,a.lat,a.lng)-km(pos.lat,pos.lng,b.lat,b.lng))[0]):null;
 n.innerHTML=`<button class="x" aria-label="Chiudi">×</button>${v?`<div>Stazione più vicina: <b>${nomeSt(v.s)}</b>, ${piedi(v.d)} min a piedi${v.s.l.length?' · '+linee(v.s):''}. <a href="${arrivo({lat:v.s.lat,lng:v.s.lon},pos)}" target="_blank" rel="noopener">Portami lì</a></div>`:'<div>Nessuna stazione qui vicino.</div>'}${nx?`<div style="margin-top:6px">${s.fase==='durante'?'Prossima tappa':'Tappa più vicina'}: <b>${esc(nx.titolo)}</b> (${km(pos.lat,pos.lng,nx.lat,nx.lng).toFixed(1)} km). <a href="${arrivo(nx,pos)}" target="_blank" rel="noopener">Come arrivarci</a></div>`:''}`}
$('#near').addEventListener('click',e=>{if(e.target.closest('.x'))$('#near').classList.remove('on')});

/* ---------- chips, routing, azioni ---------- */
function chips(){const n=V.giorni.length;
 $('#chips').innerHTML=`<button class="dn" data-dn="-1" aria-label="Giorno precedente" ${filter==null?'disabled':''}>‹</button><select id="dsel" aria-label="Giornata sulla mappa"><option value="">Tutto</option>${V.giorni.map((g,i)=>`<option value="${i}">G${i+1} · ${esc(corto(g.data))}</option>`).join('')}</select><button class="dn" data-dn="1" aria-label="Giorno successivo" ${filter===n-1?'disabled':''}>›</button>`;
 $('#dsel').value=filter==null?'':String(filter)}
function vaiGiorno(f){try{map&&map.getSource('prova')&&map.getSource('prova').setData({type:'FeatureCollection',features:[]})}catch(e){}KBQUI=false;setAlt(-1);if(document.body.classList.contains('mapmode')||innerWidth>860&&location.hash==='#mappa'){filter=f;selId=null;chips();disegna(true)}else location.hash=f==null?'#home':'#g'+(f+1)}
$('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-dn]');if(!b)return;const n=V.giorni.length;let f=filter==null?(+b.dataset.dn>0?0:null):filter+(+b.dataset.dn);if(f!=null&&f<0)f=null;if(f!=null&&f>=n)f=n-1;vaiGiorno(f)});
$('#chips').addEventListener('change',e=>{if(e.target.id!=='dsel')return;vaiGiorno(e.target.value===''?null:+e.target.value)});
function renderView(){const h=location.hash.slice(1)||'home',m=h.match(/^g(\d+)$/);let html;
 if(m){const i=Math.min(Math.max(+m[1]-1,0),V.giorni.length-1);filter=i;html=vGiorno(i)}else if(h==='info')html=vInfo();else if(h==='spese'){html=vSpese();aggiornaCambio(false)}else if(h==='piano'){html=vPiano()}else if(h==='documenti')html=vDocumenti();else{if(h!=='mappa')filter=null;html=vHome()}
 const SQ='#view .ascroll,#view .ptabs,#view .daynav,#view .cats',side=$('#side'),keep=renderView.h===h?{y:side.scrollTop,x:$$(SQ).map(e=>e.scrollLeft),d:$$('#view details').map(d=>d.open)}:null;
 $('#view').innerHTML=html;riempiFoto($('#view'));
 if(keep){$$(SQ).forEach((e,i)=>{if(keep.x[i])e.scrollLeft=keep.x[i]});$$('#view details').forEach((d,i)=>{if(keep.d[i]!=null)d.open=keep.d[i]});side.scrollTop=keep.y}
 renderView.h=h}
/* pollici e commenti: si aggiornano al loro posto, senza ridisegnare e riordinare la pagina */
function statProp(p){const n=ncom(p.id),nv=reaz(p.id,p.voti).su.length,nw=nuovo(p.id,p);return`<span>${ico('su',14)} ${nv}</span><span class="${n?'cmon':''}">${ICO_CM} ${n}</span>${nw?'<i class="rdot" aria-label="Novità"></i>':''}`}
function aggiornaRbar(){document.querySelectorAll('[data-nv]').forEach(e=>{const p=PROP[e.dataset.nvl]?.[e.dataset.nv];if(p)e.innerHTML=statProp({...p,id:e.dataset.nv})});
document.querySelectorAll('.rbar[data-rid]').forEach(b=>{const id=b.dataset.rid,leg=b.dataset.leg;let legacy=null;if(leg){const j=leg.indexOf('|');legacy=PROP[leg.slice(0,j)]?.[leg.slice(j+1)]?.voti||null}
 const t=document.createElement('div');t.innerHTML=rbar(id,legacy,leg||null);const n=t.firstElementChild;if(n&&n.outerHTML!==b.outerHTML)b.replaceWith(n)})}
function route(){const mg=location.hash.match(/^#gruppo=([A-Za-z0-9-]+)/);if(mg){history.replaceState(history.state,'','#documenti');DALINK=/Android/i.test(navigator.userAgent)&&!INAPP;if(GRU&&GRU.codice===CIFRA.norma(mg[1]))toast('I biglietti sono già su questo telefono');else sblocca(mg[1])}daNotifica();const h=location.hash.slice(1)||'home';document.body.classList.toggle('mapmode',h==='mappa');document.body.classList.toggle('spmode',h==='spese');
 $$('.top a.tab').forEach(a=>a.toggleAttribute('aria-current',a.hash.slice(1)===(h.match(/^g\d+$/)?'home':h)));
 $$('#bnav a').forEach(a=>a.toggleAttribute('aria-current',a.hash.slice(1)===(h.match(/^g\d+$/)?'home':h)));
 if(h==='mappa'){chips();if(map){map.resize();disegna(!route.fit);route.fit=true}return}
 tline();
 selId=null;renderView();$('#side').scrollTop=0;chips();if(map){map.resize();disegna(true)}}
document.addEventListener('click',async e=>{const t=e.target;
 const nu=t.closest('[data-nuova]');if(nu){const[d,f]=nu.dataset.nuova.split('|');apriForm(d||null,f||null);return}
 const qu=t.closest('[data-qui]');if(qu){const[la,ln]=qu.dataset.qui.split(',').map(Number);$$('.maplibregl-popup').forEach(p=>p.remove());apriForm(filter!=null?V.giorni[filter].data:null,null,{lat:la,lng:ln,nome:qu.dataset.nome||'',luogo:qu.dataset.nome||''});return}
 const rb=t.closest('.rbar [data-r]');if(rb){reagisci(rb);return}
 const sp=t.closest('[data-spesa]');if(sp){formSpesa(sp.dataset.spesa==='nuova'?null:sp.dataset.spesa);return}
 const stb=t.closest('[data-sptab]');if(stb){ST_T=stb.dataset.sptab;store.set('bij:sptab',ST_T);renderView();return}
 const vv=t.closest('[data-vvis]');if(vv){VVIS=vv.dataset.vvis;store.set('bij:vvis',VVIS);renderView();return}
 const cbt=t.closest('[data-cambio]');if(cbt){if(cbt.dataset.cambio==='agg')aggiornaCambio(true);else{formCambio();aggiornaCambio(false)}return}
 const sd=t.closest('[data-salda]');if(sd){if(!IO){accesso();return}const[da,a,e]=sd.dataset.salda.split('|');formSpesa(null,{rimborso:true,paga:da,a,totale:+e,valuta:'EUR'});return}
 if(t.closest('[data-csv]')){csvSpese();return}
 const bs=t.closest('[data-bst]');if(bs){if(!IO){accesso();return}const j=bs.dataset.bst.lastIndexOf('|'),k=bs.dataset.bst.slice(0,j),st=bs.dataset.bst.slice(j+1);
  try{await salva('spunte/'+k,{...(SPU[k]||{}),stato:st,fatto:st==='fatto'||st==='pagato',chi:(SPU[k]||{}).chi||(st!=='no'?IO:''),autore:IO,t:Date.now()});
   if(st==='pagato'&&!(SPU[k]||{}).spesa){const o=biglietti().find(x=>x.k===k);formSpesa(null,o?{titolo:o.testo,data:o.data,cat:SCONTRINI.categoria(o.testo)||'attivita'}:null);toast('Inserisci l\'importo pagato')}}catch(err){toast('Non salvato: '+(err.code||err))}return}
 const tx=t.closest('[data-taxi]');if(tx){const id=tx.dataset.taxi,e=V.giorni.flatMap((g,i)=>tappe(i)).find(x=>x.id===id||rid(x)===id);if(e)tassista(e);return}
 if(t.closest('[data-apkno]')){store.set('bij:apkno',true);renderView();return}
 const of=t.closest('[data-offline]');if(of){scaricaViaggio(of);return}
 const co=t.closest('[data-corr]');if(co){if(!IO){accesso();return}CORR=co.dataset.corr;$('#sheet').classList.remove('on');const go=()=>{$('#mapwrap').classList.add('picking');toast('Tocca il punto giusto sulla mappa')};if(innerWidth<=860&&location.hash!=='#mappa'){location.hash='#mappa';setTimeout(go,300)}else go();return}
 const ppr=t.closest('[data-pprop]');if(ppr){const k=ppr.dataset.pprop,d=$(`[data-pgiorno="${k}"]`).value,fa=$(`[data-pfascia="${k}"]`).value;proponiPosto(k,d,fa);return}
 const pf=t.closest('[data-pfix]');if(pf){const k=pf.dataset.pfix,q=prompt('Nome del posto e zona, come su Google Maps',LST[k]?.testo||'');if(!q)return;const c=await trovaPosto(q);if(!c){toast('Non trovato: provate con la zona, es. "Uobei Shibuya"');return}try{await salva(`liste/${k}/lat`,c.lat);await salva(`liste/${k}/lng`,c.lng);toast('Posizione trovata')}catch(err){toast('Non salvato')}return}
 const ic=t.closest('[data-ifcat]');if(ic){IF.cat=ic.dataset.ifcat;IF.n=24;store.set('bij:if',IF);renderView();return}
 if(t.closest('[data-ifpiu]')){IF.n+=24;store.set('bij:if',IF);const y=$('#side').scrollTop;renderView();$('#side').scrollTop=y;return}
 const pt=t.closest('[data-ptab]');if(pt){PT=pt.dataset.ptab;store.set('bij:ptab',PT);if(location.hash!=='#piano'){if(pt.tagName==='A')return;location.hash='#piano'}else{e.preventDefault();renderView()}return}
 const md=t.closest('[data-mod]');if(md){const x=PIANO.find(y=>y.id===md.dataset.mod);if(x)modifica(x);return}
 if(t.closest('[data-modreset]')){const f=$('#mform');$('#sheet').classList.remove('on');await salvaMod(f.dataset.rid,null);return}
 if(t.closest('[data-modtogli]')){const f=$('#mform');$('#sheet').classList.remove('on');await salvaMod(f.dataset.rid,{nascosto:true});return}
 const rm=t.closest('[data-rimetti]');if(rm){await salvaMod(rm.dataset.rimetti,null);return}
 const ot=t.closest('[data-ottimizza]');if(ot){ottimizza(+ot.dataset.ottimizza);return}
 const oa=t.closest('[data-ottapplica]');if(oa){const L=ottimizza.nuovo||[];$('#sheet').classList.remove('on');for(const x of L)if(x.e.ora!==x.ora){const k=rid(x.e),m=MOD[k];await salvaMod(k,{...(m&&m.data?{data:m.data}:{}),ora:x.ora})}return}
 const vs=t.closest('[data-vis]');if(vs){if(!IO){accesso();return}const k=vs.dataset.vis,on=VIS[k]?.[IO];try{await salva(`visti/${k}/${IO}`,on?null:Date.now())}catch(err){toast('Non salvato')}return}
 const di=t.closest('[data-desidea]');if(di){const x=IDX[di.dataset.desidea];if(!x||!IO||!FB)return;const o={lista:'desideri',testo:x.titolo,nota:x.sintesi.slice(0,300),idea:x.id,autore:IO,uid:FB.uid,t:Date.now(),fatto:false};if(x.lat!=null){o.lat=x.lat;o.lng=x.lng}
  try{await FB.Db.set(FB.Db.push(FB.ref('liste')),o);toast('Salvato nei desideri');di.outerHTML='<span class="muted">Già nei desideri</span>'}catch(err){toast('Non salvato: '+(err.code||err))}return}
 const ld=t.closest('[data-ldel]');if(ld){try{await salva('liste/'+ld.dataset.ldel,null)}catch(err){toast('Non tolto')}return}
 const dd=t.closest('[data-ddel]');if(dd){try{await salva('diario/'+dd.dataset.ddel,null)}catch(err){toast('Non eliminato')}return}
 const lg=t.closest('[data-lgiorno]');if(lg){const v=LST[lg.dataset.lgiorno];if(!v)return;if(v.idea&&IDX[v.idea]){scheda(IDX[v.idea]);return}apriForm(null,'mattina',v.lat!=null?{lat:v.lat,lng:v.lng}:null);setTimeout(()=>{const f=$('#pform');if(f){f.titolo&&(f.titolo.value=v.testo);if(f.nota&&v.nota)f.nota.value=v.nota;if(f.link&&v.link)f.link.value=v.link;f.dataset.lst=lg.dataset.lgiorno}},50);return}
 const cm=t.closest('[data-cm]');if(cm){const id=cm.dataset.cm;if(IDX[id])scheda(IDX[id]);else commenti(id);return}
 const ia=t.closest('[data-idea]');if(ia){const x=IDX[ia.dataset.idea];if(x)scheda(x);return}
 const pi=t.closest('[data-propidea]');if(pi){const x=IDX[pi.dataset.propidea],d=$('[data-ideagiorno]')?.value||x.giorni[0];if(x&&chiusoIl(x,d)){toast(`${corto(d)}: ${chiusoIl(x,d)}. Scegliete un altro giorno.`);return}if(x)proponiIdea(x,d);return}
 const im=t.closest('[data-ideamap]');if(im){mostraIdea(im.dataset.ideamap);return}
 const ec=t.closest('[data-editcom]');if(ec){const[id,k]=ec.dataset.editcom.split('|'),c=(CM[id]||{})[k];if(!c)return;const box=ec.closest('.com>div');
  box.innerHTML=`<small><b>${esc(c.autore)}</b> · modifica</small><form class="cform eform" data-eform="${esc(id)}|${esc(k)}"><textarea name="testo" maxlength="500" rows="3" required>${esc(c.testo)}</textarea><span class="comact"><button class="btn pri sm" type="submit">Salva</button><button class="btn sm" type="button" data-annullacom>Annulla</button></span></form>`;
  const ta=box.querySelector('textarea');ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);return}
 if(t.closest('[data-annullacom]')){commenti(CMID,true);return}
 const dc=t.closest('[data-delcom]');if(dc){const[id,k]=dc.dataset.delcom.split('|');try{await salva(`commenti/${id}/${k}`,null)}catch(err){toast('Non eliminato')}return}
 if(t.closest('[data-login]')){$('#sheet').classList.remove('on');CMID=null;accesso();return}
 const fd=t.closest('[data-fujiday]');if(fd){filter=+fd.dataset.fujiday;location.hash='#mappa';setTimeout(()=>{chips();disegna(false);fujiScena(V.giorni[filter].data==='2027-01-08'?'ritorno':'andata')},450);return}
 const gm=t.closest('[data-giornomappa]');if(gm){e.preventDefault();filter=+gm.dataset.giornomappa;location.hash='#mappa';setTimeout(()=>{chips();disegna(true);tline()},120);return}
 const l=t.closest('[data-like]');if(l){if(!IO){accesso();return}const[g,id]=l.dataset.like.split('|'),on=!!(PROP[g]?.[id]?.voti?.[IO]);try{await salva(`proposte/${g}/${id}/voti/${IO}`,on?null:true)}catch(err){toast('Voto non salvato: '+(err.code||err))}return}
 const ok=t.closest('[data-ok]');if(ok){const[g,id,v]=ok.dataset.ok.split('|');const row=ok.closest('.okrow'),ora=row&&ok.closest('#sheet')?($('#pora-in')?.value||''):(row?.querySelector('[data-ora]')||$(`[data-ora="${id}"]`))?.value;try{if(v==='1'&&ora)await salva(`proposte/${g}/${id}/ora`,ora);await salva(`proposte/${g}/${id}/ok`,v==='1');toast(v==='1'?'Messa nel programma':'Tolta dal programma')}catch(err){toast('Non salvato: '+(err.code||err))}return}
 const d=t.closest('[data-del]');if(d){if(d.dataset.sure){const[g,id]=d.dataset.del.split('|');try{await salva(`proposte/${g}/${id}`,null);toast('Proposta eliminata')}catch(err){toast('Non eliminata')}}else{d.dataset.sure=1;d.textContent='Conferma';setTimeout(()=>{d.dataset.sure='';d.textContent='Elimina'},3000)}return}
 const sm=t.closest('[data-showmap]');if(sm){const id=sm.dataset.showmap,pp=Object.entries(PROP).map(([g,o])=>o[id]&&{...o[id],data:g}).find(Boolean);if(pp&&pp.lat!=null){const x=pp.idea&&IDX[pp.idea];vaiInMappa({id,kind:'prop',titolo:pp.titolo,lat:pp.lat,lng:pp.lng,data:pp.data,ora:pp.ora||(FASCE.find(f=>f[0]===pp.fascia)||FASCE[1])[2],avviso:x?avvisoApertura(x,pp.data):''});return}if(innerWidth<=860){location.hash='#mappa';setTimeout(()=>{seleziona(id);setTimeout(()=>apriPin(id),750)},150)}else{seleziona(id);setTimeout(()=>apriPin(id),750)}return}
 const pp=t.closest('[data-pop]');if(pp){apriPin(pp.dataset.pop);return}
 const psh=t.closest('[data-propsheet]');if(psh&&(psh.matches('a,button')||!t.closest('a,button,input,select,textarea,label,.rbar,.altb'))){e.preventDefault();apriProp(...psh.dataset.propsheet.split('|'));return}
 const go=t.closest('[data-goto]');if(go){if(go.getAttribute('href')==='#mangiare')e.preventDefault();setTimeout(()=>{const el=document.getElementById(go.dataset.goto)||document.getElementById('s-'+go.dataset.goto);if(el)el.scrollIntoView({behavior:'smooth',block:'center'})},80)}
 const c=t.closest('#view .card[data-sel]');if(c&&!t.closest('a,button')&&innerWidth>860){seleziona(c.dataset.sel);setTimeout(()=>apriPin(c.dataset.sel),750)}
 if(t.closest('.maplibregl-popup a[href^="#g"]'))$$('.maplibregl-popup').forEach(p=>p.remove())});
$('#view').addEventListener('submit',async e=>{const f=e.target;
 if(f.dataset.pform!=null){e.preventDefault();if(!IO||!FB)return;const b=f.querySelector('button');b.disabled=true;const testo=f.testo.value.trim().slice(0,160),link=f.link.value.trim();
  if(link&&!/^https:\/\//.test(link)){toast('Il link deve iniziare con https://');b.disabled=false;return}
  const o={lista:'posti',testo,autore:IO,uid:FB.uid,t:Date.now(),fatto:false};if(f.nota.value.trim())o.nota=f.nota.value.trim().slice(0,600);if(link)o.link=link.slice(0,600);
  const c=coordDaLink(link)||await trovaPosto(testo+' '+(f.dove.value.trim()||'Japan'))||await trovaPosto(testo);if(c){o.lat=c.lat;o.lng=c.lng}
  try{await FB.Db.set(FB.Db.push(FB.ref('liste')),o);toast(c?'Posto segnalato':'Segnalato, ma la posizione non si trova: provate un altro nome')}catch(err){toast('Non salvato: '+(err.code||err))}b.disabled=false;return}
 if(f.dataset.lform){e.preventDefault();if(!IO||!FB)return;const o={lista:f.dataset.lform,testo:f.testo.value.trim().slice(0,160),autore:IO,uid:FB.uid,t:Date.now(),fatto:false};const l=f.link.value.trim();if(l){if(!/^https:\/\//.test(l)){toast('Il link deve iniziare con https://');return}o.link=l.slice(0,600)}
  try{await FB.Db.set(FB.Db.push(FB.ref('liste')),o);f.reset()}catch(err){toast('Non salvato: '+(err.code||err))}return}
 if(f.dataset.dform){e.preventDefault();if(!IO||!FB)return;const o={autore:IO,uid:FB.uid,t:Date.now(),data:f.dataset.dform,testo:f.testo.value.trim().slice(0,1000)};const ft=f.foto.value.trim();if(ft){if(!/^https:\/\//.test(ft)){toast('Il link della foto deve iniziare con https://');return}o.foto=ft.slice(0,600)}if(f.rid.value)o.rid=f.rid.value;
  try{await FB.Db.set(FB.Db.push(FB.ref('diario')),o);f.reset();toast('Pubblicato nel diario')}catch(err){toast('Non pubblicato: '+(err.code||err))}return}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-font]');if(b)scegliFont(b.dataset.font);const k=e.target.closest('[data-tema-k]');if(k)scegliTema(k.dataset.temaK)});
/* automatico: si ricontrolla ogni minuto, quando si riapre l'app e quando il telefono cambia tema */
setInterval(aggiornaTema,6e4);document.addEventListener('visibilitychange',()=>{if(!document.hidden)aggiornaTema()});if(TEMA.mq.addEventListener)TEMA.mq.addEventListener('change',aggiornaTema);
$('#view').addEventListener('change',async e=>{const i=e.target;
 if(i.dataset.bcod!=null){const k=i.dataset.bcod;try{await salva('spunte/'+k,{...(SPU[k]||{}),codice:i.value.slice(0,300),autore:IO||'Ospite',t:Date.now()});toast('Codice salvato')}catch(err){toast('Non salvato')}return}
 if(i.dataset.bmie!=null){store.set('bij:bmie',i.checked);renderView();return}
 if(i.dataset.if==='g'){IF.g=i.value;IF.n=24;store.set('bij:if',IF);renderView();return}
 if(i.dataset.chi!=null){if(!IO){accesso();return}const[tp,k]=[i.dataset.chi.slice(0,1),i.dataset.chi.slice(2)];try{if(tp==='L')await salva(`liste/${k}/chi`,i.value);else await salva('spunte/'+k,{...(SPU[k]||{}),chi:i.value,autore:IO,t:Date.now()})}catch(err){toast('Non salvato')}return}
 if(i.dataset.lfatto!=null){if(!IO){accesso();i.checked=!i.checked;return}try{await salva(`liste/${i.dataset.lfatto}/fatto`,i.checked)}catch(err){toast('Non salvato')}return}
 if(i.dataset.sfatto!=null){if(!IO){accesso();i.checked=!i.checked;return}const k=i.dataset.sfatto;try{await salva('spunte/'+k,{...(SPU[k]||{}),fatto:i.checked,autore:IO,t:Date.now()})}catch(err){toast('Non salvato')}return}
 if(!i.dataset.k)return;const ck=store.get('bij:'+i.dataset.k,{});ck[i.dataset.i]=i.checked;store.set('bij:'+i.dataset.k,ck)});
/* tasto indietro del telefono: chiude la finestra aperta (schede, notifiche, accesso, menu Vista) invece di uscire */
(()=>{const OV=['#sheet','#login','#lpanel','#bigl'],chiudi=sel=>{const o=$(sel);if(!o||!o.classList.contains('on'))return;o.classList.remove('on');
  if(sel==='#sheet'){CMID=null;aggiorna()}if(sel==='#lpanel')$('#blayers').classList.remove('on');if(sel==='#bigl')chiudiB()};
 let mio=0,daBack=false;
 const obs=new MutationObserver(()=>{const n=OV.filter(q=>$(q)&&$(q).classList.contains('on')).length;
  if(n>mio){history.pushState({ov:Date.now()},'',location.href)}
  else if(n<mio&&!daBack&&history.state&&history.state.ov)history.back();
  mio=n;daBack=false});
 OV.forEach(q=>{const o=$(q);if(o)obs.observe(o,{attributes:true,attributeFilter:['class']})});
 addEventListener('popstate',()=>{const aperto=[...OV].reverse().find(q=>$(q)&&$(q).classList.contains('on'));if(aperto){daBack=true;chiudi(aperto)}});
})();
if(location.hostname==='localhost')window.T={get map(){return map},get ALT(){return ALT},get PS(){return PS},get CIELO(){return CIELO},get filter(){return filter},seleziona,tappe,aggiorna,aggiornaRbar,propDi,altDi,durProp,setProp(o){PROP=o;aggiorna()},docs,sblocca,speseL,scrivi,portami,get AVV(){return AVV},get PREN(){return PREN},controllaApk,get GRU(){return GRU},setFB(o){FB=o;collegaGruppo.on=false;collegaGruppo()},setDoc(o){DOCD=o;aggiorna()}};
addEventListener('hashchange',route);addEventListener('resize',()=>map&&map.resize());
addEventListener('keydown',e=>{if(e.key==='Escape'){$('#sheet').classList.remove('on');CMID=null;$('#login').classList.remove('on')}});

Promise.all([fetch('data/viaggio.json',{cache:'no-cache'}).then(r=>r.json()),fetch('data/stazioni.json').then(r=>r.json()).catch(()=>null),fetch('data/idee.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>({idee:[]}))]).then(([v,s,id])=>{V=v;ST=s;IDEE=id.idee||[];IDEE.forEach(x=>IDX[x.id]=x);prepara();daCopia();ricalcola();document.title=V.viaggio.titolo;utente();
 try{initMap()}catch(e){$('#map').innerHTML='<p style="padding:20px">La mappa non si è avviata su questo browser.</p>'}
 if(!location.hash){const st=stato();if(st.fase==='durante'&&st.i>=0)history.replaceState(null,'','#home')}route();caricaFissi();avviaFB();controllaApk();arrivati();fetch('data/risposte.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{RISP=j;aggiorna()}).catch(()=>{});caricaMeteo();nBadge();sincroAndroid();pianificaPromemoria();if(!SBL)setTimeout(primoIngresso,500)})
 .catch(()=>{$('#view').innerHTML='<div class="pad">Il programma non si è caricato. Controllate la connessione e ricaricate.</div>'});
if('serviceWorker' in navigator&&location.protocol==='https:'){const hadSW=!!navigator.serviceWorker.controller;
 let ric=false,pronta=false;const occupato=()=>!!document.querySelector('#sheet.on,#bigl.on,#login.on')||!!(document.activeElement||{}).closest?.('form');
 /* versione nuova: arriva da sola. Se stai scrivendo o mostrando un biglietto, aspetta che tu abbia finito */
 const ricarica=()=>{if(pronta&&!ric&&!occupato()){ric=true;location.reload()}};
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const cerca=()=>r.update().catch(()=>{});cerca();setInterval(cerca,18e5);document.addEventListener('visibilitychange',()=>{if(document.hidden)ricarica();else cerca()});addEventListener('online',cerca)}).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadSW||pronta)return;pronta=true;ricarica();setInterval(ricarica,4000)})}
/* ---------- notifiche: attività del gruppo, promemoria del programma, impostazioni ----------
   Nessun dato nuovo nel database: le novità si ricavano da ciò che arriva (proposte, commenti, voti, programma, spese, diario)
   e ogni telefono ricorda in localStorage cosa ha già visto. Sul telefono: Notification API nel browser, ponte BIJAndroid nell'app. */
const NPREF0={proposte:true,commenti:'tutti',voti:true,programma:true,spese:true,diario:true,documenti:true,avvisi:true,promemoria:15,mattino:true,silenzio:true};
const npref=()=>({...NPREF0,...store.get('bij:npref',{})});
const NCAT={proposte:['Proposte','stella'],commenti:['Commenti','fumetto'],voti:['Mi piace','su'],programma:['Programma','calendario'],spese:['Spese','borsa'],diario:['Diario','foto'],documenti:['Documenti','biglietto'],avvisi:['Avvisi','fumetto'],promemoria:['Promemoria','orologio']};
IP.fumetto='<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12Z"/>';IP.orologio='<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
IP.campana='<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>';IP.ingranaggio='<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3.2 14H3a2 2 0 0 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.2V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>';
const NLOAD={};const ANDR=()=>typeof BIJAndroid!=='undefined'?BIJAndroid:null;
const NPRONTA={proposte:['proposte'],programma:['proposte','modifiche'],commenti:['commenti','proposte'],voti:['reazioni','proposte','commenti'],spese:['spese'],diario:['diario'],documenti:['documenti'],avvisi:['commenti/avvisi']};
function vaiDi(id){const x=IDX[id];if(x)return'i/'+x.id;for(const[g,o]of Object.entries(PROP))if(o&&o[id])return`p/${g}/${id}`;const e=grezze().find(e=>rid(e)===id);return e?'g'+(e.d+1):'home'}
function fatti(){if(!IO)return[];const out=[],mie=new Set(),dis=new Set(),gi=g=>V.giorni.findIndex(x=>x.data===g);
 for(const[g,o]of Object.entries(PROP))for(const[id,p]of Object.entries(o||{}))if(p&&p.autore===IO)mie.add(id);
 for(const[id,o]of Object.entries(CM))for(const c of Object.values(o||{}))if(c&&c.autore===IO)dis.add(id);
 for(const[g,o]of Object.entries(PROP))for(const[id,p]of Object.entries(o||{})){if(!p)continue;const d=gi(g);
  if(p.autore!==IO)out.push({k:'p:'+id,cat:'proposte',t:p.t,chi:p.autore,txt:`${p.autore} ha proposto «${p.titolo}»`,sub:`Giorno ${d+1}, ${corto(g)}`,go:`p/${g}/${id}`});
  if(p.ok)out.push({k:'ok:'+id,cat:'programma',chi:p.autore,txt:`«${p.titolo}» è nel programma`,sub:`Giorno ${d+1}${p.ora?' alle '+p.ora:''}`,go:'g'+(d+1)});
  for(const n of Object.keys(p.voti||{}))if(n!==IO&&mie.has(id))out.push({k:`v:${id}:${n}`,cat:'voti',chi:n,txt:`A ${n} piace «${p.titolo}»`,sub:'La tua proposta',go:`p/${g}/${id}`})}
 for(const[id,o]of Object.entries(CM))for(const[k,c]of Object.entries(o||{}))if(c&&c.autore!==IO)out.push({k:`c:${id}:${k}`,cat:'commenti',t:c.t,chi:c.autore,mio:mie.has(id)||dis.has(id),txt:`${c.autore} ha commentato «${titoloDi(id)}»`,sub:String(c.testo||'').slice(0,100),go:vaiDi(id)});
 for(const[id,o]of Object.entries(RZ))if(mie.has(id))for(const[n,v]of Object.entries(o||{}))if(n!==IO&&v===1)out.push({k:`v:${id}:${n}`,cat:'voti',chi:n,txt:`A ${n} piace «${titoloDi(id)}»`,sub:'La tua proposta',go:vaiDi(id)});
 const G=grezze();for(const[k,m]of Object.entries(MOD))if(m&&m.autore&&m.autore!==IO){const e=G.find(e=>rid(e)===k),d=e?e.d:-1;
  out.push({k:`m:${k}:${m.t}`,cat:'programma',t:m.t,chi:m.autore,txt:`${m.autore} ha ${m.nascosto?'tolto':'cambiato'} «${e?e.titolo:'una tappa'}»`,sub:m.nascosto?'Tolta dal programma':`${m.data?corto(m.data)+' ':''}${m.ora?'alle '+m.ora:''}`.trim(),go:d>=0?'g'+(d+1):'home'})}
 for(const[k,s]of Object.entries(SPE))if(s&&s.autore!==IO){const q=CASSA.quote(s)[IO];if(!(q>0)&&s.paga!==IO)continue;const v=x=>s.valuta==='EUR'?eur(x):yen(x);
  out.push({k:`s:${k}:${s.importo}:${s.valuta}:${q||0}`,cat:'spese',t:s.t,chi:s.autore,txt:`${s.autore} ha ${s.modo==='rimborso'?'registrato un rimborso':'aggiunto «'+s.titolo+'»'}`,sub:q>0?`La tua parte: ${v(q)}`:`Pagato da te: ${v(s.importo)}`,go:'spese'})}
 for(const[k,d]of Object.entries(DIA))if(d&&d.autore!==IO){const i=gi(d.data);out.push({k:'d:'+k,cat:'diario',t:d.t,chi:d.autore,txt:`${d.autore} ha scritto nel diario`,sub:String(d.testo||'').slice(0,100),go:i>=0?'g'+(i+1):'home'})}
 for(const[k,a]of Object.entries(AVV))if(a&&a.testo&&a.autore!==IO&&Date.now()-a.t<864e5)out.push({k:'av:'+k,cat:'avvisi',t:a.t,chi:a.autore,txt:`${a.autore}: ${a.testo.split('\n@')[0]}`,sub:'Avviso al gruppo',go:'home'});
 for(const[k,d]of Object.entries(DOCD))if(d&&d.autore!==IO&&(!d.per||d.per[IO]))out.push({k:'doc:'+k,cat:'documenti',t:d.t,chi:d.autore,txt:`${d.autore} ha aggiunto «${d.titolo}»`,sub:d.data?corto(d.data):'Nei documenti',go:'documenti'});
 return out}
function vuole(f,P=npref()){return f.cat==='commenti'?P.commenti==='tutti'||(P.commenti==='miei'&&f.mio):f.cat==='promemoria'?true:!!P[f.cat]}
const notte=()=>{const h=new Date().getHours();return h>=23||h<8};
let NT=0;function notifCheck(){clearTimeout(NT);NT=setTimeout(notifCheck0,700)}
function notifCheck0(){if(!IO||!V)return;const N=store.get('bij:notif',{known:{},feed:[],letto:0,seed:{}}),P=npref(),nuovi=[],pronta=c=>(NPRONTA[c]||[]).every(n=>NLOAD[n]);
 if(N.io!==IO){N.known={};N.feed=[];N.seed={};N.io=IO}
 for(const f of fatti()){if(!pronta(f.cat)||N.known[f.k])continue;N.known[f.k]=Date.now();
  if(!N.seed[f.cat]){if(f.t&&Date.now()-f.t<5*864e5)N.feed.push({...f,letto:1})}else{const x={...f,t:f.t||Date.now()};N.feed.push(x);if(vuole(x,P))nuovi.push(x)}}
 for(const c of Object.keys(NPRONTA))if(pronta(c))N.seed[c]=1;
 N.feed.sort((a,b)=>b.t-a.t);N.feed=N.feed.slice(0,150);store.set('bij:notif',N);nBadge();
 if(nuovi.length){const zitto=P.silenzio&&notte();
  if(document.hidden&&!zitto)nuovi.slice(0,4).forEach(f=>sistema(f.txt,f.sub||'',f.go,f.k));
  else if(!document.hidden)toast(nuovi.length===1?nuovi[0].txt:`${nuovi.length} novità: apri la campanella`);
  const a=ANDR();if(a)try{a.visto(Math.max(...nuovi.map(f=>f.t)))}catch(e){}}
 if($('#sheet.on .nsheet'))apriNotifiche(true)}
function nonLette(){const N=store.get('bij:notif',null),P=npref();return N?N.feed.filter(f=>!f.letto&&f.t>(N.letto||0)&&vuole(f,P)).length:0}
function nBadge(){const n=nonLette(),b=$('#bell');if(!b)return;const s=b.querySelector('.nbad');s.hidden=!n;s.textContent=n>9?'9+':n;b.setAttribute('aria-label',n?`Notifiche, ${n} da leggere`:'Notifiche')}
/* notifiche di sistema: app Android con il ponte, altrimenti il service worker del browser */
function sisStato(){const a=ANDR();if(a)try{return a.stato()}catch(e){return'default'}return'Notification'in window?Notification.permission:'nd'}
async function sisAttiva(){const a=ANDR();if(a){try{a.permesso()}catch(e){}setTimeout(()=>{sincroAndroid();apriNotifiche(true,'imp')},2500);return}
 if(!('Notification'in window)){toast('Questo browser non mostra notifiche');return}const r=await Notification.requestPermission();if(r==='granted'){sistema('Notifiche attive','Ti avviso qui delle novità del viaggio','home','prova')}apriNotifiche(true,'imp')}
function sistema(t,b,go,tag){const a=ANDR();if(a){try{a.notifica(t,b,go||'home')}catch(e){}return}
 if(!('Notification'in window)||Notification.permission!=='granted')return;const o={body:b,tag:tag||go,icon:'icon.svg',badge:'icon.svg',data:{url:location.pathname+'#n='+encodeURIComponent(go||'home')}};
 (navigator.serviceWorker?navigator.serviceWorker.ready.then(r=>r.showNotification(t,o)):Promise.reject()).catch(()=>{try{new Notification(t,o)}catch(e){}})}
/* promemoria del programma: ore locali della giornata (fuso del giorno) */
function tsDi(data,ora,tz){const[y,mo,d]=data.split('-').map(Number),[h,mi]=ora.split(':').map(Number),w=Date.UTC(y,mo-1,d,h,mi);let t=w;
 for(let k=0;k<2;k++){const p=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)),g=x=>+p.find(z=>z.type===x).value;t-=Date.UTC(g('year'),g('month')-1,g('day'),g('hour'),g('minute'))-w}return t}
function promemoria(){const P=npref(),now=Date.now(),out=[];if(!V)return out;
 V.giorni.forEach((g,i)=>{const tz=g.fuso||V.viaggio.fuso,T=tappe(i).filter(e=>e.ora&&/^\d\d:\d\d$/.test(e.ora)&&e.tipo!=='nota');
  if(P.mattino&&T.length){const t=tsDi(g.data,'08:00',tz),p=T.find(e=>e.ora>='08:00')||T[0];out.push({id:'m-'+g.data,t,titolo:`Giorno ${i+1}: ${g.titolo}`,testo:`${T.length} ${T.length===1?'tappa':'tappe'}, si comincia alle ${p.ora} con ${p.titolo}`,go:'g'+(i+1)})}
  if(P.promemoria>0)T.forEach(e=>{const t=tsDi(g.data,e.ora,tz)-P.promemoria*6e4,v=e.lat!=null?vicina(e.lat,e.lng):null;
   out.push({id:'r-'+rid(e),t,titolo:`Tra ${P.promemoria} min: ${e.titolo}`,testo:[`Alle ${e.ora}`,e.luogo,v?'Stazione '+nomeSt(v.s):''].filter(Boolean).join(' · '),go:'g'+(i+1)})})});
 return out.filter(x=>x.t>now).sort((a,b)=>a.t-b.t)}
let PRT=0;function pianificaPromemoria(){clearTimeout(PRT);const L=promemoria(),a=ANDR();
 if(a){try{a.programma(JSON.stringify(L.slice(0,60)))}catch(e){}return}
 const x=L[0];if(!x||x.t-Date.now()>6*36e5)return;PRT=setTimeout(()=>{sistema(x.titolo,x.testo,x.go,x.id);if(!document.hidden)toast(x.titolo);pianificaPromemoria()},Math.max(0,x.t-Date.now()))}
function sincroAndroid(){const a=ANDR();if(!a||!IO)return;try{a.config(JSON.stringify({nome:IO,key:KEY,apiKey:FCFG.apiKey,db:FCFG.databaseURL,pref:npref(),altri:GRU?[{ramo:GRU.ramo,nodo:'commenti/avvisi',titolo:'{autore} avvisa il gruppo',testo:'{titolo}',go:'home',pref:'avvisi'},{ramo:GRU.ramo,nodo:'documenti',titolo:'{autore} ha aggiunto «{titolo}»',testo:'Nei documenti del gruppo',go:'documenti',pref:'documenti'}]:[]}))}catch(e){}pianificaPromemoria()}
/* centro notifiche e impostazioni */
function apriNotifiche(refresh,tab){const s=$('#sheet'),box=s.querySelector('.sheet'),cur=box.querySelector('.nsheet');if(refresh&&!cur)return;
 tab=tab||(cur&&cur.dataset.tab)||'att';CMID=null;s.classList.add('on');const N=store.get('bij:notif',{feed:[],letto:0}),P=npref(),st=sisStato();
 const F=N.feed.filter(f=>vuole(f,P)),oggi=new Date().toDateString(),fr=(a,b)=>a.filter(f=>(new Date(f.t).toDateString()===oggi)===b);
 const voce=f=>`<button class="nv${!f.letto&&f.t>(N.letto||0)?' nuova':''}" data-ngo="${esc(f.go)}">${f.chi?avatar(f.chi,32):`<span class="nic">${ico(NCAT[f.cat][1],18)}</span>`}<span><b>${esc(f.txt)}</b>${f.sub?`<small>${esc(f.sub)}</small>`:''}<em>${ico(NCAT[f.cat][1],12)} ${esc(NCAT[f.cat][0])} · ${esc(quando(f.t))}</em></span></button>`;
 const sez=(lab,l)=>l.length?`<h3 class="isec">${lab}</h3><div class="nlist">${l.map(voce).join('')}</div>`:'';
 const sw=(k,lab,sub)=>`<label class="nsw"><span><b>${lab}</b>${sub?`<small>${sub}</small>`:''}</span><input type="checkbox" data-npref="${k}" ${P[k]?'checked':''}></label>`;
 const sel=(k,lab,opz,sub)=>`<label class="nsw"><span><b>${lab}</b>${sub?`<small>${sub}</small>`:''}</span><select data-npref="${k}">${opz.map(([v,t])=>`<option value="${v}" ${String(P[k])===String(v)?'selected':''}>${t}</option>`).join('')}</select></label>`;
 const stato=ANDR()?{granted:'Attive in questa app, anche ad app chiusa (controllo ogni 15 minuti circa).',denied:'Bloccate: attivale da Impostazioni di Android → App → Big in Japan → Notifiche.'}[st]||'Non ancora attive.'
  :{granted:'Attive in questo browser, quando il sito è aperto o in una scheda in secondo piano.',denied:'Bloccate dal browser: riattivale dalle impostazioni del sito (lucchetto vicino all\'indirizzo).',nd:'Questo browser non mostra notifiche: usa l\'app Android.'}[st]||'Non ancora attive.';
 box.innerHTML=`<div class="nsheet" data-tab="${tab}"><div class="nhead"><h2>Notifiche</h2><div class="seg"><button data-ntab="att" aria-pressed="${tab==='att'}">Attività</button><button data-ntab="imp" aria-pressed="${tab==='imp'}">${ico('ingranaggio',14)} Impostazioni</button></div></div>
 ${!IO?`<p class="muted">Scegli prima chi sei, così so quali novità riguardano te.</p><div class="acts"><button class="btn pri" data-chiudi data-accedi>Chi sei?</button></div>`:tab==='att'?
 `${st!=='granted'&&st!=='nd'?`<div class="nbanner"><span>${ico('campana',18)}</span><span><b>Avvisi sul telefono</b><small>Ricevi le novità e i promemoria anche quando il sito non è aperto davanti a te.</small></span><button class="btn pri sm" data-nattiva>Attiva</button></div>`:''}
  ${F.length?sez('Oggi',fr(F,true))+sez('Prima',fr(F,false)):`<p class="muted nvuoto">Ancora nessuna novità. Qui compaiono proposte, commenti, voti alle tue proposte, cambi al programma, spese che ti riguardano e pagine del diario.</p>`}
  <div class="acts">${nonLette()?`<button class="btn" data-nletto>Segna tutte come lette</button>`:''}<button class="btn" data-chiudi>Chiudi</button></div>`:
 `<div class="nstato"><b>Sul telefono</b><small>${esc(stato)}</small>${st!=='granted'&&st!=='denied'&&st!=='nd'?`<button class="btn pri sm" data-nattiva>Attiva le notifiche</button>`:''}${st==='granted'?`<button class="btn sm" data-nprova>Manda una prova</button>`:''}</div>
  <h3 class="isec">Attività del gruppo</h3><div class="nset">${sw('proposte','Nuove proposte')}${sel('commenti','Commenti',[['tutti','Tutti'],['miei','Solo dove ci sei tu'],['no','Nessuno']],'«Dove ci sei tu»: sulle tue proposte e nelle discussioni in cui hai scritto')}
  ${sw('voti','Mi piace alle tue proposte')}${sw('programma','Cambi al programma','Proposte messe nel programma, tappe spostate o tolte')}${sw('spese','Spese che ti riguardano','Quando qualcuno aggiunge una spesa con la tua parte')}${sw('diario','Nuove pagine del diario')}${sw('avvisi','Avvisi del gruppo','Ritrovi, ritardi, cambi di programma')}${sw('documenti','Nuovi documenti','Biglietti e conferme tuoi o di tutti')}</div>
  <h3 class="isec">Promemoria del programma</h3><div class="nset">${sel('promemoria','Prima di ogni tappa',[[0,'Mai'],[10,'10 minuti prima'],[15,'15 minuti prima'],[30,'30 minuti prima'],[60,'Un\'ora prima']])}${sw('mattino','Riepilogo della giornata','Alle 8 del mattino, ora locale')}</div>
  <h3 class="isec">Silenzio</h3><div class="nset">${sw('silenzio','Di notte, dalle 23 alle 8','Le novità del gruppo restano qui senza suonare; i promemoria arrivano comunque')}</div>
  <p class="muted nnota">${ANDR()?'Le impostazioni valgono per questo telefono.':'Le impostazioni valgono per questo browser. Con l\'app Android gli avvisi arrivano anche ad app chiusa.'}</p>
  <div class="acts"><button class="btn" data-chiudi>Chiudi</button></div>`}</div>`;
 if(!refresh){box.scrollTop=0;if(IO&&tab==='att'){const M=store.get('bij:notif',null);if(M){M.letto=Date.now();store.set('bij:notif',M);nBadge()}}}}
function segnaLette(){const N=store.get('bij:notif',null);if(!N)return;N.letto=Date.now();N.feed.forEach(f=>f.letto=1);store.set('bij:notif',N);nBadge()}
function vaiA(go){if(!go)return;const m=go.match(/^p\/([^/]+)\/(.+)$/),i=go.match(/^i\/(.+)$/);
 if(m){apriProp(m[1],m[2]);return}if(i){const x=IDX[i[1]];if(x)scheda(x);return}$('#sheet').classList.remove('on');location.hash='#'+go}
document.addEventListener('click',e=>{const t=e.target;
 if(t.closest('#bell')){apriNotifiche(false,'att');return}
 if(t.closest('[data-accedi]')){accesso();return}
 const tb=t.closest('[data-ntab]');if(tb){apriNotifiche(true,tb.dataset.ntab);return}
 const g=t.closest('[data-ngo]');if(g){const N=store.get('bij:notif',null);if(N){N.feed.forEach(f=>{if(f.go===g.dataset.ngo)f.letto=1});store.set('bij:notif',N);nBadge()}vaiA(g.dataset.ngo);return}
 if(t.closest('[data-nletto]')){segnaLette();apriNotifiche(true);return}
 if(t.closest('[data-nattiva]')){sisAttiva();return}
 if(t.closest('[data-nprova]')){sistema('Prova da Big in Japan','Le notifiche funzionano','home','prova');return}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.npref;if(!k)return;const P=store.get('bij:npref',{});
 P[k]=e.target.type==='checkbox'?e.target.checked:(k==='promemoria'?+e.target.value:e.target.value);store.set('bij:npref',P);nBadge();sincroAndroid();pianificaPromemoria()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){notifCheck();pianificaPromemoria()}});
/* l'app Android apre il sito con #n=<destinazione> quando si tocca una notifica */
function daNotifica(){const m=location.hash.match(/^#n=(.+)$/);if(!m)return false;const go=decodeURIComponent(m[1]);history.replaceState(null,'',location.pathname+location.search+'#home');
 const prova=(k=0)=>{if(/^p\//.test(go)&&propStato!=='ok'&&k<20){setTimeout(()=>prova(k+1),500);return}vaiA(go)};prova();return true}

}
