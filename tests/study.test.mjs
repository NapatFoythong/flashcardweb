import test from 'node:test';
import assert from 'node:assert/strict';
import { loadState, defaults, startSession, recordReview, readingCorrect, smartOptions, statistics } from '../lib/study.mjs';
import { dayKey } from '../lib/learning.mjs';
import { convertEntry } from '../lib/jmdict.mjs';
import { xmlEntryToSimplified } from '../lib/jmdict-xml.mjs';
const base=()=>({version:1,words:[],decks:[],progress:{},activity:{},events:[],bookmarks:[],suspended:[],settings:{...defaults,newLimit:2,sessionSize:2}});
const words=['a','b','c','d'].map(id=>({id,k:id,r:id,m:id,type:'noun',tags:[]}));
const now=new Date(2026,10,14,12).getTime();
test('legacy backup migrates settings and preserves historical activity',()=>{
  const old={version:1,words:[],decks:[],progress:{a:{box:1,due:0,reviews:1}},activity:{'2026-11-13':12}};
  const migrated=loadState(old,['a']);assert.deepEqual(migrated.settings,defaults);assert.equal(migrated.activity['2026-11-13'],12);assert.deepEqual(migrated.events,[]);
  assert.throws(()=>loadState({...old,events:[{wordId:'missing'}]},['a']));
});
test('new and due sessions respect chosen size while excluding ineligible words',()=>{
  const initial=base();assert.deepEqual(startSession(words,initial,'new',now),['a','b']);
  const reviewed=recordReview(initial,'a',true,'study','event1',now);
  assert.deepEqual(startSession(words.slice(1),reviewed,'new',now),['b','c']);
  assert.deepEqual(startSession(words,reviewed,'due',now),[]);
  const later=now+86400001;assert.deepEqual(startSession(words,reviewed,'due',later),['a']);
  assert.deepEqual(startSession(words,{...reviewed,suspended:['a']},'due',later),[]);
});
test('custom counts and all work independently of daily goals and old new-word caps',()=>{
  const s=base();s.settings.newLimit=0;s.settings.dailyGoal=1;s.settings.sessionSize=3;
  assert.deepEqual(startSession(words,s,'new',now),['a','b','c']);
  s.settings.sessionSize='all';s.suspended=['b'];assert.deepEqual(startSession(words,s,'practice',now),['a','c','d']);
  s.settings.sessionSize=999;assert.deepEqual(startSession(words,s,'practice',now),['a','c','d']);
  for(const value of [0,-1,1.5,NaN,Infinity]){s.settings.sessionSize=value;assert.throws(()=>startSession(words,s,'new',now));assert.throws(()=>loadState(s,words.map(w=>w.id)));}
  s.settings.sessionSize='all';s.settings.dailyGoal=1500;assert.equal(loadState(s,words.map(w=>w.id)).settings.sessionSize,'all');
});
test('recording uses one event, unique count differs from reviews, wrong ranking and accuracy',()=>{
  let s=recordReview(base(),'a',false,'quiz','e1',now);s=recordReview(s,'a',true,'quiz','e2',now+1);
  const stats=statistics(s,dayKey(new Date(now)));assert.equal(stats.unique,1);assert.equal(stats.accuracy,50);assert.deepEqual(stats.wrong,[['a',1]]);assert.equal(s.progress.a.firstSeenAt,now);assert.equal(s.activity[dayKey(new Date(now))],2);
});
test('typing accepts normalized kana but not romaji',()=>{
  const w={k:'猫',r:'ねこ'};assert.ok(readingCorrect(w,' ネコ '));assert.ok(readingCorrect(w,'ﾈｺ'));assert.ok(!readingCorrect(w,'neko'));
  assert.ok(!readingCorrect(w,'猫'));
});
test('kanji quiz accepts listed on/kun readings including okurigana',()=>{
  const word={k:'食',r:'しょく',kanjiReadings:{on:['ショク'],kun:['た.べる','く.う']}};
  assert.ok(readingCorrect(word,'しょく'));assert.ok(readingCorrect(word,'タベル'));assert.ok(readingCorrect(word,'くう'));assert.ok(!readingCorrect(word,'た'));assert.ok(!readingCorrect(word,'食'));
});
test('smart distractors prefer related POS/tags and exclude overlapping senses',()=>{
  const word={id:'a',m:'hot',type:'い-adj',tags:['food'],senses:[{glosses:['warm']}]};
  const pool=[{id:'b',m:'warm',type:'い-adj',tags:['food']},...['spicy','sweet','bitter'].map((m,i)=>({id:'f'+i,m,type:'い-adj',tags:['food']})),{id:'n',m:'dog',type:'noun',tags:[]}];
  const options=smartOptions(word,pool);assert.equal(options.length,4);assert.ok(!options.includes('warm'));assert.ok(!options.includes('dog'));
});
test('JMdict adapter keeps spelling/reading/sense restrictions and POS inheritance',()=>{
  const entry={id:'1',kanji:[{text:'甲',common:true},{text:'乙',common:false}],kana:[{text:'こう',appliesToKanji:['甲']},{text:'おつ',appliesToKanji:['乙']}],sense:[{partOfSpeech:['n'],appliesToKanji:['甲'],appliesToKana:['*'],gloss:[{lang:'eng',text:'first'}]},{partOfSpeech:[],appliesToKanji:['乙'],appliesToKana:['おつ'],gloss:[{lang:'eng',text:'second'}]}]};
  const converted=convertEntry(entry);assert.equal(converted.length,2);assert.equal(converted[0].r,'こう');assert.equal(converted[1].m,'second');assert.equal(converted[1].type,'noun');assert.equal(convertEntry(entry,{commonOnly:true}).length,1);assert.equal(converted[0].attribution.entryId,'1');
});
test('JMdict XML recognizes entities, language, no-kanji and verb groups',()=>{
  const xml='<entry><ent_seq>123</ent_seq><k_ele><keb>食べる</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>たべる</reb><re_restr>食べる</re_restr></r_ele><sense><pos>&v1;</pos><gloss>eat &amp; dine</gloss><gloss xml:lang="ger">essen</gloss></sense></entry>';
  const e=xmlEntryToSimplified(xml),converted=convertEntry(e);assert.equal(converted[0].verbGroup,'ichidan');assert.equal(converted[0].m,'eat & dine');assert.equal(convertEntry(e,{language:'ger'})[0].m,'essen');
  assert.throws(()=>xmlEntryToSimplified('<entry><bad></entry>'));
});
test('extended word metadata survives backup validation and rejects invalid URLs',()=>{
  const w={id:'u',k:'猫',r:'ねこ',m:'cat',romaji:'',type:'noun',types:['noun'],senses:[{lang:'eng',glosses:['cat'],types:['noun']}],tags:[],source:'user',attribution:{name:'source',url:'https://example.com',license:'test'}};
  const s={...base(),words:[w]};assert.deepEqual(loadState(s,[]).words[0],w);
  assert.throws(()=>loadState({...s,words:[{...w,attribution:{...w.attribution,url:'javascript:alert(1)'}}]},[]));
});
