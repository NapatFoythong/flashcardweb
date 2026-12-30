export const wordTypes=['い-adj','な-adj','noun','verb','other'];
export function validateWordExtras(w) {
  const types=t=>Array.isArray(t) && t.length<=20 && t.every(v=>wordTypes.includes(v));
  const str=s=>typeof s==='string' && s.length<=2000;
  if(w.kanjiReadings!==undefined && (!w.kanjiReadings || !['on','kun'].every(key=>Array.isArray(w.kanjiReadings[key]) && w.kanjiReadings[key].length<=50 && w.kanjiReadings[key].every(s=>str(s)&&s.trim()))))throw new Error('คำอ่านคันจิไม่ถูกต้อง');
  if(w.types!==undefined && !types(w.types))throw new Error('ชนิดคำไม่ถูกต้อง');
  if(w.senses!==undefined && (!Array.isArray(w.senses) || w.senses.length>100 || !w.senses.every(s=>s && str(s.lang) && Array.isArray(s.glosses) && s.glosses.length<=100 && s.glosses.every(str) && types(s.types))))throw new Error('รายการความหมายไม่ถูกต้อง');
  if(w.verbGroup!==undefined && !['ichidan','godan','irregular'].includes(w.verbGroup))throw new Error('กลุ่มคำกริยาไม่ถูกต้อง');
  if(w.note!==undefined && !str(w.note))throw new Error('หมายเหตุไม่ถูกต้อง');
  if(w.example!==undefined && (!w.example || !str(w.example.ja) || !str(w.example.translation) || (w.example.reading!==undefined && !str(w.example.reading))))throw new Error('ประโยคตัวอย่างไม่ถูกต้อง');
  if(w.attribution!==undefined && (!w.attribution || !['name','url','license'].every(k=>str(w.attribution[k])) || !/^https?:\/\//.test(w.attribution.url) || (w.attribution.entryId!==undefined && !str(w.attribution.entryId))))throw new Error('เครดิตแหล่งข้อมูลไม่ถูกต้อง');
  return w;
}
