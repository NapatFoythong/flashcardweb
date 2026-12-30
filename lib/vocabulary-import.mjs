import { validateWordExtras } from './word-schema.mjs';
// Vocabulary imports merge into the collection; backups use parseBackup instead.
export function parseDelimited(text, delimiter) {
  const rows = []; let row = [], field = '', quoted = false, closed = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i=0;i<input.length;i++) {
    const c = input[i];
    if (quoted) {
      if(c==='"' && input[i+1]==='"') { field+='"'; i++; }
      else if(c==='"') { quoted=false; closed=true; }
      else field+=c;
    } else if(c==='"' && !field && !closed) quoted=true;
    else if(c===delimiter) {row.push(field);field='';closed=false;}
    else if(c==='\n' || c==='\r') {
      if(c==='\r' && input[i+1]==='\n')i++;
      row.push(field); if(row.some(v=>v.trim()))rows.push(row);
      row=[];field='';closed=false;
    } else {
      if(c==='"' || (closed && c.trim())) throw new Error('เครื่องหมายคำพูดใน CSV/TSV ไม่ถูกต้อง');
      if(!closed)field+=c;
    }
  }
  if(quoted)throw new Error('เครื่องหมายคำพูดใน CSV/TSV ปิดไม่ครบ');
  row.push(field);if(row.some(v=>v.trim()))rows.push(row);
  return rows;
}
const aliases = { k:['k','kanji','word','คำศัพท์'], r:['r','reading','kana','คำอ่าน'], m:['m','meaning','ความหมาย'], romaji:['romaji'], type:['type','ชนิดคำ'], tags:['tags','tag'] };
const types = { 'い-adj':'い-adj','な-adj':'な-adj',noun:'noun',other:'other','adj-i':'い-adj','adj-na':'な-adj',n:'noun',verb:'verb' };
export function parseVocabulary(text, filename) {
  let records;
  if(filename.toLowerCase().endsWith('.json')) {
    const value = JSON.parse(text.replace(/^\uFEFF/,''));
    if(!Array.isArray(value)) throw new Error('JSON คลังคำต้องเป็น array ของคำศัพท์ ส่วนไฟล์สำรองให้ใช้ Import JSON ที่แถบด้านข้าง');
    records=value;
  } else {
    const rows=parseDelimited(text,filename.toLowerCase().endsWith('.tsv')?'\t':',');
    if(!rows.length)throw new Error('ไม่พบข้อมูลในไฟล์');
    const headers=rows[0].map(v=>v.trim().toLowerCase());
    if(new Set(headers).size!==headers.length)throw new Error('ชื่อคอลัมน์ซ้ำกัน');
    const fields=Object.fromEntries(Object.entries(aliases).map(([key,names])=>[key,headers.findIndex(h=>names.includes(h))]));
    if(['k','r','m'].some(k=>fields[k]<0))throw new Error('ต้องมีหัวคอลัมน์ kanji, reading, meaning (ดาวน์โหลดไฟล์ตัวอย่างได้)');
    records=rows.slice(1).map((row,index)=>{
      if(row.length!==headers.length)return {_error:`แถว ${index+2}: จำนวนคอลัมน์ไม่ตรงกับหัวตาราง`};
      return Object.fromEntries(Object.entries(fields).map(([key,i])=>[key,i<0?'':row[i]]));
    });
  }
  if(!records.length)throw new Error('ไม่พบคำศัพท์ในไฟล์');
  if(records.length>1000)throw new Error('นำเข้าได้ครั้งละไม่เกิน 1,000 คำ กรุณาแบ่งไฟล์ก่อน');
  const words=[],errors=[];
  records.forEach((record,index)=>{
    try {
      if(!record || typeof record!=='object' || Array.isArray(record))throw new Error('ข้อมูลต้องเป็น object');
      if(record._error)throw new Error(record._error);
      const get=key=>record[key] ?? aliases[key].map(a=>record[a]).find(v=>v!==undefined) ?? '';
      const k=get('k'), r=get('r'), m=get('m'), romaji=get('romaji');
      if(![k,r,m].every(v=>typeof v==='string' && v.trim() && v.length<=2000))throw new Error('ต้องมีคำศัพท์ คำอ่าน และความหมาย (ไม่เกินช่องละ 2,000 ตัวอักษร)');
      if(typeof romaji!=='string' || romaji.length>2000)throw new Error('romaji ไม่ถูกต้อง');
      const rawType=get('type');
      if(rawType && (typeof rawType!=='string' || !Object.hasOwn(types,rawType)))throw new Error('type ต้องเป็น い-adj, な-adj, noun, verb หรือ other');
      const rawTags=get('tags');
      const tags=Array.isArray(rawTags)?rawTags:typeof rawTags==='string'?rawTags.split(/[|,，]/):null;
      if(!tags || !tags.every(t=>typeof t==='string' && t.length<=100) || tags.length>30)throw new Error('tags ไม่ถูกต้อง (ไม่เกิน 30 tag, tag ละ 100 ตัวอักษร)');
      validateWordExtras(record);
      words.push({...Object.fromEntries(['types','senses','kanjiReadings','verbGroup','example','note','attribution'].filter(key=>record[key]!==undefined).map(key=>[key,record[key]])),k:k.trim(),r:r.trim(),m:m.trim(),romaji:romaji.trim(),type:rawType?types[rawType]:'other',tags:[...new Set(tags.map(t=>t.trim()).filter(Boolean))]});
    } catch(e) { errors.push(`รายการ ${index+1}: ${e.message}`); }
  });
  return {words,errors,total:records.length};
}
export function planVocabularyImport(incoming, existing) {
  // Keep homographs with different readings/senses; skip exact vocabulary duplicates.
  const key=w=>JSON.stringify([w.k,w.r,w.m].map(s=>s.normalize('NFKC').trim()));
  const known=new Set(existing.map(key));const words=[];let duplicates=0;
  incoming.forEach(w=>{const id=key(w);if(known.has(id))duplicates++;else {known.add(id);words.push(w);}});
  return {words,duplicates};
}
