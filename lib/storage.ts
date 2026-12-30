import type { Saved } from './model';
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('kotoba',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('state');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('กรุณาปิดแท็บ Kotoba เก่าก่อน'));
  });
}
export async function readSaved(): Promise<{data: unknown; engine:'IndexedDB'|'localStorage'}> {
  try {
    const db=await openDB();
    const data=await new Promise<unknown>((resolve,reject)=>{const tx=db.transaction('state','readonly');const r=tx.objectStore('state').get('main');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    db.close();return {data:data??JSON.parse(localStorage.getItem('kotoba-v1')||'null'),engine:'IndexedDB'};
  } catch {return {data:JSON.parse(localStorage.getItem('kotoba-v1')||'null'),engine:'localStorage'};}
}
export async function writeSaved(data: Saved,engine: 'IndexedDB'|'localStorage') {
  if(engine==='localStorage'){localStorage.setItem('kotoba-v1',JSON.stringify(data));return;}
  const db=await openDB();
  try {await new Promise<void>((resolve,reject)=>{const tx=db.transaction('state','readwrite');tx.objectStore('state').put(data,'main');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
  finally {db.close();}
}
