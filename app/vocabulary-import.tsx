'use client';

import { useMemo, useRef, useState } from 'react';
import type { Word } from '../lib/model';
import { parseVocabulary, planVocabularyImport } from '../lib/vocabulary-import.mjs';
import { parseDelimited } from '../lib/vocabulary-import.mjs';
import { convertDictionary } from '../lib/jmdict.mjs';

export type ImportedWord = Omit<Word, 'id' | 'source'>;
type Preview = { filename: string; words: ImportedWord[]; errors: string[]; total: number };

export default function VocabularyImport({ existing, capacity, onImport }: { existing: Word[]; capacity: number; onImport: (words: ImportedWord[], name: string) => boolean | void }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [rows,setRows]=useState<string[][]>([]);
  const [mapping,setMapping]=useState<Record<string,string>>({});
  const [filename,setFilename]=useState('');
  const [query,setQuery]=useState('');
  const [chosen,setChosen]=useState<number[]>([]);
  const [isDictionary,setIsDictionary]=useState(false);
  const visible=useMemo(()=>preview?.words.map((w,i)=>({w,i})).filter(({w})=>[w.k,w.r,w.m].join(' ').toLowerCase().includes(query.toLowerCase()))??[],[preview,query]);
  const incoming=preview?(isDictionary?preview.words.filter((_,i)=>chosen.includes(i)):preview.words):[];
  const plan = preview ? planVocabularyImport(incoming, existing) : null;

  async function readFile(file?: File) {
    if (!file) return;
    setError(''); setPreview(null); setBusy(true);setRows([]);setChosen([]);setQuery('');setIsDictionary(false);setFilename(file.name);
    try {
      if (!/\.(csv|tsv|json)$/i.test(file.name)) throw new Error('รองรับไฟล์ .csv, .tsv และ .json');
      if (file.size > 100 * 1024 * 1024) throw new Error('ไฟล์ต้องมีขนาดไม่เกิน 100 MB ใช้สคริปต์ convert-jmdict สำหรับไฟล์ขนาดใหญ่');
      const text = await file.text();
      if (text.includes('\uFFFD')) throw new Error('อ่านภาษาในไฟล์ไม่ได้ กรุณาบันทึกเป็น UTF-8');
      if(file.name.toLowerCase().endsWith('.json')) {
        const value=JSON.parse(text);
        if(value && !Array.isArray(value) && Array.isArray(value.words) && value.words[0]?.kana) {
          const converted=convertDictionary(value) as ImportedWord[];
          setPreview({filename:file.name,words:converted,errors:[],total:converted.length});setIsDictionary(true);
        } else {const result=parseVocabulary(text,file.name);setPreview({...result,filename:file.name} as Preview);}
      } else {
        const parsed=parseDelimited(text,file.name.toLowerCase().endsWith('.tsv')?'\t':',');
        if(!parsed.length)throw new Error('ไฟล์ว่าง');setRows(parsed);setMapping(Object.fromEntries(['kanji','reading','meaning','romaji','type','tags'].map(key=>[key,String(parsed[0].findIndex(h=>({kanji:['kanji','word','k','คำศัพท์'],reading:['reading','kana','r','คำอ่าน'],meaning:['meaning','m','ความหมาย'],romaji:['romaji'],type:['type'],tags:['tags','tag']}[key]??[]).includes(h.trim().toLowerCase())))])));
      }
      setName(file.name.replace(/\.[^.]+$/, '').slice(0,80));
    } catch (e) { setError(e instanceof Error ? e.message : 'อ่านไฟล์ไม่สำเร็จ'); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  }

  return <section className="vocabulary-import" aria-label="นำเข้าคลังคำศัพท์">
    <div className="import-toolbar"><div><h2>นำเข้าคลังคำศัพท์</h2><p>เพิ่มคำจาก CSV / TSV / JSON พร้อมตรวจคำซ้ำก่อนบันทึก</p></div><button disabled={busy} onClick={() => input.current?.click()}>{busy ? 'กำลังอ่านไฟล์…' : 'เลือกไฟล์คำศัพท์'}</button></div>
    <input hidden ref={input} type="file" accept=".csv,.tsv,.json" onChange={e => void readFile(e.target.files?.[0])} />
    <p className="import-help">CSV/TSV จับคู่คอลัมน์ได้ · JSON array หรือ JMdict-simplified (eng) เลือกนำเข้าครั้งละไม่เกิน 1,000 คำ · <a href="/vocabulary-template.csv" download>ดาวน์โหลดตัวอย่าง</a></p>
    <details><summary>ดาวน์โหลดพจนานุกรมญี่ปุ่น</summary><p>ดาวน์โหลด <a href="https://github.com/scriptin/jmdict-simplified/releases" target="_blank" rel="noreferrer">JMdict-simplified</a> รุ่น eng แล้วแตกไฟล์ .zip/.tgz ก่อนเลือก JSON ที่นี่ หากไฟล์เกิน 100 MB ใช้ตัวแปลงตาม README เพื่อแบ่งชุด</p><p>ข้อมูลคงเครดิต EDRDG และใบอนุญาตเดิม ไม่มีการแปลไทยอัตโนมัติ</p></details>
    {!!rows.length&&!preview&&<div className="column-mapping"><h3>จับคู่คอลัมน์</h3><p>แถวแรกใช้เป็นหัวตาราง</p>{['kanji','reading','meaning','romaji','type','tags'].map(key=><label key={key}>{key}{['kanji','reading','meaning'].includes(key)?' *':''}<select value={mapping[key]??'-1'} onChange={e=>setMapping({...mapping,[key]:e.target.value})}><option value="-1">ไม่เลือก</option>{rows[0].map((header,i)=><option key={i} value={i}>{header||`คอลัมน์ ${i+1}`}</option>)}</select></label>)}<button onClick={()=>{try {if(['kanji','reading','meaning'].some(k=>Number(mapping[k])<0))throw new Error('เลือกคอลัมน์คำศัพท์ คำอ่าน และความหมายก่อน');const records=rows.slice(1).filter(row=>row.some(x=>x.trim())).map(row=>Object.fromEntries(Object.entries(mapping).map(([k,v])=>[k,Number(v)<0?'':row[Number(v)]??''])));const parsed=parseVocabulary(JSON.stringify(records),'mapped.json');setPreview({...parsed,filename} as Preview);setError('');}catch(e){setError((e as Error).message);}}}>ตรวจสอบข้อมูล</button></div>}
    {error && <p role="alert" className="danger">{error}</p>}
    {preview && plan && <div className="import-preview">
      <h3>ตรวจสอบ: {preview.filename}</h3>
      {isDictionary&&<><label>ค้นหาคำในพจนานุกรม<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="คำญี่ปุ่น / คำอ่าน / English"/></label><p>เลือกแล้ว {chosen.length} คำ · พบ {visible.length} คำ</p><button onClick={()=>setChosen(visible.slice(0,1000).map(x=>x.i))}>เลือก {Math.min(visible.length,1000)} คำแรกที่ค้นพบ</button><button onClick={()=>setChosen([])}>ล้างการเลือก</button><div className="dictionary-results">{visible.slice(0,100).map(({w,i})=><label key={i}><input type="checkbox" checked={chosen.includes(i)} onChange={e=>setChosen(s=>e.target.checked?[...s,i]:s.filter(x=>x!==i))}/><span lang="ja">{w.k}（{w.r}）</span> {w.m}</label>)}</div><small>แสดงผล 100 คำแรก ลองค้นให้เจาะจงขึ้น</small></>}
      <p role="status">ทั้งหมด {preview.total} รายการ · เพิ่มได้ {plan.words.length} คำ · ซ้ำ {plan.duplicates} คำ · ผิดรูปแบบ {preview.errors.length} รายการ</p>
      <p>คำซ้ำตรวจจากคำศัพท์ + คำอ่าน + ความหมาย โดยจะข้ามและเก็บข้อมูลเดิมไว้</p>
      {preview.errors.length > 0 && <details><summary>ดูรายการที่นำเข้าไม่ได้</summary><ul>{preview.errors.slice(0,20).map((message,i) => <li key={i}>{message}</li>)}</ul>{preview.errors.length>20&&<p>แสดง 20 รายการแรก</p>}</details>}
      <div className="table-scroll"><table><caption>ตัวอย่างคำที่จะเพิ่ม (สูงสุด 5 คำ)</caption><thead><tr><th>คำศัพท์</th><th>คำอ่าน</th><th>ความหมาย</th></tr></thead><tbody>{(plan.words as ImportedWord[]).slice(0,5).map((w,i) => <tr key={i}><td lang="ja">{w.k}</td><td lang="ja">{w.r}</td><td>{w.m}</td></tr>)}</tbody></table></div>
      <label className="import-deck-name">ชื่อ deck สำหรับคำใหม่ (เว้นว่างได้)<input maxLength={80} value={name} onChange={e=>setName(e.target.value)} /></label>
      {plan.words.length>capacity && <p role="alert" className="danger">พื้นที่คลังเหลือ {capacity} คำ กรุณาแบ่งไฟล์หรือลบคำที่ไม่ใช้ก่อน (สูงสุด 10,000 คำส่วนตัว)</p>}
      <div className="import-actions"><button className="primary" disabled={!plan.words.length || plan.words.length>capacity || plan.words.length>1000} onClick={()=>{if(onImport(plan.words as ImportedWord[],name.trim())!==false){setPreview(null);setRows([]);}}}>เพิ่ม {plan.words.length} คำเข้าคลัง</button><button onClick={()=>{setPreview(null);setRows([]);}}>ยกเลิก</button></div>
    </div>}
  </section>;
}
