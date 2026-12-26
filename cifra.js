'use strict';
/* Documenti del gruppo: cifratura e copia sul telefono. Il repository è pubblico, quindi biglietti e codici stanno solo cifrati.
   Dal codice del gruppo si ricavano (PBKDF2) la chiave AES e il ramo segreto del database. Il codice non va mai scritto nel repository. */
window.CIFRA=(()=>{
 const te=new TextEncoder(),td=new TextDecoder(),SALE='big-in-japan/gruppo/2026',GIRI=600000;
 const norma=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 const bello=c=>norma(c).replace(/(.{4})(?=.)/g,'$1-');
 const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
 const da64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
 async function deriva(codice){const k=await crypto.subtle.importKey('raw',te.encode(norma(codice)),'PBKDF2',false,['deriveBits']);
  const b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode(SALE),iterations:GIRI},k,448));
  return{chiave:b64(b.slice(0,32)),ramo:[...b.slice(32)].map(x=>x.toString(16).padStart(2,'0')).join('')}}
 const aes=c=>crypto.subtle.importKey('raw',da64(c),'AES-GCM',false,['encrypt','decrypt']);
 async function cifra(c,byte){const iv=crypto.getRandomValues(new Uint8Array(12)),x=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(c),byte)),o=new Uint8Array(12+x.length);o.set(iv);o.set(x,12);return o}
 async function decifra(c,byte){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:byte.slice(0,12)},await aes(c),byte.slice(12)))}
 const cifraJ=async(c,o)=>b64(await cifra(c,te.encode(JSON.stringify(o))));
 const decifraJ=async(c,s)=>JSON.parse(td.decode(await decifra(c,typeof s==='string'?da64(s):s)));
 /* copia locale dei file (ancora cifrati) */
 let DB;const db=()=>DB||(DB=new Promise((ok,no)=>{const r=indexedDB.open('bij-documenti',1);r.onupgradeneeded=()=>r.result.createObjectStore('file');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
 const op=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const r=f(d.transaction('file',m).objectStore('file'));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})};
 return{norma,bello,b64,da64,deriva,cifra,decifra,cifraJ,decifraJ,
  leggi:k=>op('readonly',s=>s.get(k)),metti:(k,v)=>op('readwrite',s=>s.put(v,k)),togli:k=>op('readwrite',s=>s.delete(k)),chiavi:()=>op('readonly',s=>s.getAllKeys())}})();
