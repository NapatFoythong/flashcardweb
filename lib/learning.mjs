import { validateWordExtras } from './word-schema.mjs';
export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function quizOptions(word, words) {
  const unique = new Map();
  words.forEach(w => { if (w.m.trim() !== word.m.trim()) unique.set(w.m.trim(), w.m); });
  return shuffled([word.m, ...shuffled([...unique.values()]).slice(0, 3)]);
}
export function nextProgress(previous, remembered, now = Date.now()) {
  const box = remembered ? Math.min((previous?.box || 0) + 1, 5) : 0;
  const delay = [60000, 86400000, 259200000, 604800000, 1209600000, 2592000000][box];
  return { box, due: now + delay, reviews: (previous?.reviews || 0) + 1 };
}
export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function streak(activity, now = new Date()) {
  const date = new Date(now);
  if (!activity[dayKey(date)]) date.setDate(date.getDate()-1);
  let count = 0;
  while (activity[dayKey(date)]) { count++; date.setDate(date.getDate()-1); }
  return count;
}
export function parseBackup(value, builtinIds) {
  const fail = () => { throw new Error('ไฟล์สำรองไม่ถูกต้อง กรุณาใช้ JSON ที่ Export จากแอปนี้'); };
  if (!value || value.version !== 1 || !Array.isArray(value.words) || !Array.isArray(value.decks) || !value.progress || !value.activity) fail();
  const ids = new Set(builtinIds);
  if (value.words.length > 10000 || value.decks.length > 1000) fail();
  for (const w of value.words) {
    if (!w || !['id','k','r','m'].every(k=>typeof w[k]==='string' && w[k].trim().length > 0 && w[k].length <= 2000) || typeof w.romaji!=='string' || w.romaji.length>2000 || ids.has(w.id) || w.source !== 'user' || !['い-adj','な-adj','noun','verb','other'].includes(w.type) || !Array.isArray(w.tags) || !w.tags.every(t=>typeof t==='string' && t.length<=100)) fail();
    validateWordExtras(w);
    ids.add(w.id);
  }
  const decks = new Set();
  for (const d of value.decks) {
    if (!d || typeof d.id !== 'string' || !d.id.startsWith('deck-') || decks.has(d.id) || typeof d.name !== 'string' || !d.name.trim() || !Array.isArray(d.wordIds) || !d.wordIds.every(id=>ids.has(id))) fail();
    decks.add(d.id);
  }
  if (Array.isArray(value.progress) || Array.isArray(value.activity) || typeof value.progress !== 'object' || typeof value.activity !== 'object') fail();
  for (const [id,p] of Object.entries(value.progress)) {
    if (!ids.has(id) || !p || !Number.isInteger(p.box) || p.box<0 || p.box>5 || !Number.isFinite(p.due) || p.due<0 || !Number.isInteger(p.reviews) || p.reviews<0) fail();
    if(p.firstSeenAt!==undefined && (!Number.isFinite(p.firstSeenAt) || p.firstSeenAt<0))fail();
  }
  for (const [day,count] of Object.entries(value.activity)) if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(count) || count<0) fail();
  return { version:1, words:value.words, decks:value.decks, progress:value.progress, activity:value.activity };
}
