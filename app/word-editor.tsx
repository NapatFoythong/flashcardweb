'use client';
import { useEffect, useRef, useState } from 'react';
import type { Word, WordType } from '../lib/model';
const types:WordType[]=['い-adj','な-adj','noun','verb','other'];
export default function WordEditor({word,onSave,onClose}:{word:Word|null;onSave:(w:Word)=>void;onClose:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [value,setValue]=useState<Word>(word??{id:'',k:'',r:'',m:'',romaji:'',type:'noun',types:['noun'],tags:[],source:'user'});
  const [tags,setTags]=useState(word?.tags.join(', ')??'');
  const [senses,setSenses]=useState(JSON.stringify(word?.senses??[],null,2));
  const [error,setError]=useState('');
  useEffect(()=>{const previous=document.activeElement as HTMLElement;dialog.current?.showModal();return()=>previous?.focus();},[]);
  return <dialog ref={dialog} className="word-dialog" onCancel={onClose}><form onSubmit={e=>{
    e.preventDefault();try {
      const parsed=JSON.parse(senses);if(!Array.isArray(parsed)||!parsed.every(s=>s&&typeof s.lang==='string'&&Array.isArray(s.glosses)&&s.glosses.every((g:unknown)=>typeof g==='string')&&Array.isArray(s.types)&&s.types.every((t:WordType)=>types.includes(t))))throw new Error('รูปแบบความหมายไม่ถูกต้อง');
      onSave({...value,id:word?.id||`user-${crypto.randomUUID()}`,k:value.k.trim(),r:value.r.trim(),m:value.m.trim(),romaji:value.romaji.trim(),types:[...new Set([value.type,...(value.types??[])])],tags:[...new Set(tags.split(/[,|，]/).map(t=>t.trim()).filter(Boolean))],senses:parsed});
    }catch(e){setError(e instanceof Error?e.message:'ตรวจข้อมูลอีกครั้ง');}
  }}><div className="dialog-title"><h2>{word?'แก้ไขคำศัพท์':'เพิ่มคำศัพท์'}</h2><button type="button" onClick={onClose} aria-label="ปิด">×</button></div>
    {(['k','r','m','romaji'] as const).map((key,i)=><label key={key}>{['คำศัพท์','คำอ่านคานะ','ความหมายหลัก','Romaji (เว้นว่างได้)'][i]}<input required={key!=='romaji'} maxLength={2000} value={value[key]} onChange={e=>setValue({...value,[key]:e.target.value})}/></label>)}
    <label>ชนิดคำหลัก<select value={value.type} onChange={e=>setValue({...value,type:e.target.value as WordType})}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
    <fieldset><legend>ชนิดคำทั้งหมด</legend>{types.map(t=><label className="check-label" key={t}><input type="checkbox" checked={(value.types??[value.type]).includes(t)} onChange={e=>setValue({...value,types:e.target.checked?[...(value.types??[value.type]),t]:(value.types??[value.type]).filter(x=>x!==t)})}/>{t}</label>)}</fieldset>
    {(value.type==='verb'||value.types?.includes('verb'))&&<label>กลุ่มคำกริยา<select value={value.verbGroup??''} onChange={e=>setValue({...value,verbGroup:(e.target.value||undefined) as Word['verbGroup']})}><option value="">ยังไม่ระบุ</option><option value="ichidan">Ichidan (กลุ่ม 2)</option><option value="godan">Godan (กลุ่ม 1)</option><option value="irregular">Irregular (กลุ่ม 3)</option></select></label>}
    <label>Tags<input value={tags} maxLength={500} onChange={e=>setTags(e.target.value)}/></label>
    {(['ja','reading','translation'] as const).map((key,i)=><label key={key}>{['ประโยคตัวอย่าง','คำอ่านของประโยค (เว้นว่างได้)','คำแปลประโยค'][i]}<input maxLength={2000} value={value.example?.[key]??''} onChange={e=>setValue({...value,example:{ja:'',translation:'',...value.example,[key]:e.target.value}})}/></label>)}
    <label>หมายเหตุการใช้<textarea maxLength={2000} value={value.note??''} onChange={e=>setValue({...value,note:e.target.value})}/></label>
    <details><summary>แหล่งที่มาและใบอนุญาต</summary>{(['name','url','license'] as const).map((key,i)=><label key={key}>{['ชื่อแหล่งข้อมูล','URL ต้นทาง (https://)','ชื่อใบอนุญาต / เงื่อนไขการใช้'][i]}<input maxLength={2000} type={key==='url'?'url':'text'} value={value.attribution?.[key]??''} onChange={e=>setValue({...value,attribution:{name:'',url:'',license:'',...value.attribution,[key]:e.target.value}})}/></label>)}<button type="button" onClick={()=>setValue({...value,attribution:undefined})}>ล้างเครดิตที่กรอก</button></details>
    <details><summary>แก้ไขหลายความหมาย / ภาษา</summary><p>รูปแบบ: {`[{"lang":"tha","glosses":["ความหมาย"],"types":["noun"]}]`}</p><textarea aria-label="JSON หลายความหมาย" rows={8} value={senses} onChange={e=>setSenses(e.target.value)}/></details>
    {error&&<p role="alert" className="danger">{error}</p>}<button className="primary" type="submit">บันทึกคำศัพท์</button>
  </form></dialog>;
}
