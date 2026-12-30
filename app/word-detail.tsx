'use client';
import { useEffect, useState } from 'react';
import type { Word } from '../lib/model';

export function Speak({text}:{text:string}) {
  const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
  const [supported,setSupported]=useState(false);
  const [message,setMessage]=useState('');
  useEffect(()=>{
    if(!('speechSynthesis' in window))return;
    setSupported(true);
    const update=()=>setVoices(window.speechSynthesis.getVoices().filter(v=>v.lang.startsWith('ja')));
    update();window.speechSynthesis.addEventListener('voiceschanged',update);
    return ()=>{window.speechSynthesis.removeEventListener('voiceschanged',update);window.speechSynthesis.cancel();};
  },[]);
  return <span className="speech"><button disabled={!supported||!voices.length} onClick={()=>{
    window.speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(text);speech.lang='ja-JP';speech.voice=voices[0];speech.rate=.85;
    speech.onerror=()=>setMessage('เล่นเสียงไม่ได้ กรุณาลองอีกครั้ง');setMessage('');window.speechSynthesis.speak(speech);
  }}>◖ ฟังเสียงอ่าน</button><small role="status">{message||(!supported?'เบราว์เซอร์นี้ไม่รองรับเสียงอ่าน':!voices.length?'เครื่องนี้ยังไม่มีเสียงภาษาญี่ปุ่น':'เสียงสังเคราะห์จากอุปกรณ์')}</small></span>;
}
export default function WordDetail({word,reading,romaji}:{word:Word;reading:boolean;romaji:boolean}) {
  return <div className="word-detail">
    {reading&&<p lang="ja" className="detail-reading">{word.r}</p>}{romaji&&word.romaji&&<p className="romaji">{word.romaji}</p>}
    <p className="detail-meaning">{word.m}</p>
    <p className="word-type">{(word.types??[word.type]).join(' / ')} {word.verbGroup&&` · ${word.verbGroup}`}</p>
    {word.kanjiReadings&&reading&&<dl className="kanji-readings"><div><dt>音読み · องโยมิ</dt><dd lang="ja">{word.kanjiReadings.on.join(' / ')||'—'}</dd></div><div><dt>訓読み · คุนโยมิ</dt><dd lang="ja">{word.kanjiReadings.kun.join(' / ')||'—'}</dd></div></dl>}
    <Speak text={word.r}/>
    {word.example&&<div className="example"><p lang="ja">{reading&&word.example.reading?<ruby>{word.example.ja}<rt>{word.example.reading}</rt></ruby>:word.example.ja}</p><p>{word.example.translation}</p><Speak text={word.example.ja}/></div>}
    {word.note&&<p className="usage-note">{word.note}</p>}
    {word.senses&&<details><summary>ความหมายทั้งหมด ({word.senses.length})</summary><ol>{word.senses.map((s,i)=><li key={i}><small>{s.lang} · {s.types.join(', ')}</small><p>{s.glosses.join('; ')}</p></li>)}</ol></details>}
    {word.attribution&&<p className="credit">แหล่งข้อมูล: <a href={word.attribution.url} target="_blank" rel="noreferrer">{word.attribution.name}</a> · {word.attribution.license} {word.attribution.entryId&&`#${word.attribution.entryId}`}</p>}
  </div>;
}
