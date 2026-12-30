'use client';
import { useEffect, useState } from 'react';
export default function SessionCount({value,onChange,onValidityChange}:{value:number|'all';onChange:(value:number|'all')=>void;onValidityChange?:(valid:boolean)=>void}) {
  const [raw,setRaw]=useState(value==='all'?'':String(value));
  const [error,setError]=useState(false);
  useEffect(()=>{setRaw(value==='all'?'':String(value));setError(false);onValidityChange?.(true);},[value,onValidityChange]);
  function edit(text:string) {
    setRaw(text);const n=Number(text),valid=text.trim()!==''&&Number.isSafeInteger(n)&&n>=1;
    setError(!valid);onValidityChange?.(valid);if(valid)onChange(n);
  }
  return <div className="session-count"><label>จำนวนคำต่อรอบ<input type="number" min="1" step="1" inputMode="numeric" value={raw} placeholder={value==='all'?'ทั้งหมด':'เช่น 7, 35, 100'} aria-invalid={error} onChange={e=>edit(e.target.value)}/></label><button type="button" aria-pressed={value==='all'} className={value==='all'?'primary':''} onClick={()=>{setRaw('');setError(false);onValidityChange?.(true);onChange('all');}}>ทั้งหมด</button>{error&&<small role="alert">กรอกจำนวนเต็มตั้งแต่ 1 ขึ้นไป หรือเลือก “ทั้งหมด”</small>}</div>;
}
