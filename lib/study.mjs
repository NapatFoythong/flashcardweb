import { dayKey, nextProgress, parseBackup, shuffled } from './learning.mjs';
export const defaults = { dailyGoal:20, newLimit:10, sessionSize:20, showRomaji:true, showReading:true };
export function loadState(value, builtinIds) {
  const base=parseBackup(value,builtinIds);
  const ids=new Set([...builtinIds,...base.words.map(w=>w.id)]);
  const fail=()=>{throw new Error('ข้อมูลการเรียนในไฟล์สำรองไม่ถูกต้อง');};
  const events=value.events ?? [];
  if(!Array.isArray(events) || events.length>200000)fail();
  const eventIds=new Set();
  for(const e of events) {
    if(!e || typeof e.id!=='string' || eventIds.has(e.id) || !ids.has(e.wordId) || !Number.isFinite(e.at) || e.at<0 || !/^\d{4}-\d{2}-\d{2}$/.test(e.day) || typeof e.correct!=='boolean' || typeof e.fresh!=='boolean' || !['study','quiz'].includes(e.mode))fail();
    eventIds.add(e.id);
  }
  for(const k of ['bookmarks','suspended'])if(value[k]!==undefined && (!Array.isArray(value[k]) || !value[k].every(id=>ids.has(id))))fail();
  const settings={...defaults,...value.settings};
  if(!Number.isSafeInteger(settings.dailyGoal) || settings.dailyGoal<1 || !Number.isInteger(settings.newLimit) || settings.newLimit<0 || settings.newLimit>100 || (settings.sessionSize!=='all' && (!Number.isSafeInteger(settings.sessionSize)||settings.sessionSize<1)) || typeof settings.showReading!=='boolean' || typeof settings.showRomaji!=='boolean')fail();
  return {...base,events,bookmarks:value.bookmarks??[],suspended:value.suspended??[],settings};
}
export function startSession(words,state,kind,now=Date.now()) {
  const candidates=words.filter(w=>!state.suspended.includes(w.id) && (kind==='new'?!state.progress[w.id]:kind==='due'?state.progress[w.id] && state.progress[w.id].due<=now:true));
  const requested=state.settings.sessionSize??state.settings.dailyGoal;
  if(requested!=='all' && (!Number.isSafeInteger(requested)||requested<1))throw new Error('จำนวนคำต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
  const limit=requested==='all'?candidates.length:requested;
  return (kind==='due'?candidates.sort((a,b)=>state.progress[a.id].due-state.progress[b.id].due):candidates).slice(0,limit).map(w=>w.id);
}
export function recordReview(state,wordId,correct,mode,id,now=Date.now()) {
  const today=dayKey(new Date(now));const old=state.progress[wordId];
  return {...state, progress:{...state.progress,[wordId]:{...nextProgress(old,correct,now),firstSeenAt:old?.firstSeenAt??now}},activity:{...state.activity,[today]:(state.activity[today]||0)+1},events:[...state.events,{id,wordId,correct,mode,at:now,day:today,fresh:!old}]};
}
export function normalizeAnswer(text) {return text.normalize('NFKC').trim().toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s。、.!?！？，,]/g,'');}
export function readingCorrect(word,answer) {
  const accepted=[word.r,...(word.kanjiReadings?.on??[]),...(word.kanjiReadings?.kun??[])];
  return accepted.some(reading=>normalizeAnswer(reading)===normalizeAnswer(answer));
}
export function meanings(word) {return new Set([word.m,...(word.senses??[]).flatMap(s=>s.glosses)].flatMap(s=>s.split(';')).map(s=>s.trim().toLowerCase()).filter(Boolean));}
export function smartOptions(word,words) {
  const correct=meanings(word),unique=new Map(),types=word.types??[word.type];
  const ranked=shuffled(words).filter(w=>w.id!==word.id).map(w=>({w,score:Number((w.types??[w.type]).some(t=>types.includes(t)))*3+w.tags.filter(t=>word.tags.includes(t)).length})).sort((a,b)=>b.score-a.score);
  for(const {w} of ranked) {if([...meanings(w)].some(m=>correct.has(m)))continue;const key=w.m.trim().toLowerCase();if(!unique.has(key))unique.set(key,w.m);}
  return shuffled([word.m,...[...unique.values()].slice(0,3)]);
}
export function statistics(state,day) {
  const events=state.events.filter(e=>e.day===day),quiz=events.filter(e=>e.mode==='quiz');
  const wrong=new Map();state.events.filter(e=>!e.correct).forEach(e=>wrong.set(e.wordId,(wrong.get(e.wordId)||0)+1));
  return {unique:new Set(events.map(e=>e.wordId)).size,accuracy:quiz.length?Math.round(quiz.filter(e=>e.correct).length/quiz.length*100):null,wrong:[...wrong.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5)};
}
