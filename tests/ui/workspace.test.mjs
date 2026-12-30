import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { indexedDB } from 'fake-indexeddb';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost:3000'});
for(const key of ['window','document','HTMLElement','HTMLDialogElement','MutationObserver','localStorage','File','Event'])globalThis[key]=key==='localStorage'?dom.window.localStorage:dom.window[key];
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
globalThis.indexedDB=indexedDB;
globalThis.self=dom.window;
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
dom.window.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
dom.window.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
const React=await import('react');
const {render,screen,fireEvent,waitFor,cleanup}=await import('@testing-library/react');
const {default:Workspace}=await import('./router-harness.tsx');
const {readSaved}=await import('../../lib/storage.ts');
const {n5Kanji,n5KanjiDeck}=await import('../../data/n5-kanji.ts');
const {loadState}=await import('../../lib/study.mjs');
const {validateWordExtras}=await import('../../lib/word-schema.mjs');

test('N5 set contains exactly 100 unique kanji with complete readings, Thai glosses and examples',()=>{
  assert.equal(n5Kanji.length,100);assert.equal(new Set(n5Kanji.map(w=>w.k)).size,100);assert.equal(new Set(n5Kanji.map(w=>w.id)).size,100);
  assert.deepEqual(n5KanjiDeck.wordIds,n5Kanji.map(w=>w.id));
  for(const w of n5Kanji){assert.match(w.k,/^\p{Script=Han}$/u);assert.match(w.r,/^[ぁ-ゖー]+$/u);assert.match(w.m,/[ก-๙]/u);assert.ok(w.kanjiReadings.on.length+w.kanjiReadings.kun.length);assert.ok(w.example.ja.includes(w.k));assert.ok(w.example.reading);assert.ok(w.example.translation);assert.ok(w.tags.includes('N5'));assert.equal(w.source,'builtin');validateWordExtras(w);}
  const backup={version:1,words:[],decks:[{id:'deck-copy',name:'My N5',wordIds:n5KanjiDeck.wordIds}],progress:{[n5Kanji[0].id]:{box:1,reviews:1,due:1}},activity:{}};
  assert.equal(loadState(backup,n5KanjiDeck.wordIds).decks[0].wordIds.length,100);
});

test('legacy migration → study → Undo → typing quiz → import → reload persistence',async()=>{
  const cat={id:'user-cat',k:'猫',r:'ねこ',m:'แมว',romaji:'neko',type:'noun',tags:['สัตว์'],source:'user'};
  localStorage.setItem('kotoba-v1',JSON.stringify({version:1,words:[cat],decks:[],progress:{},activity:{'2026-11-13':3}}));
  const view=render(React.createElement(Workspace));
  try {
    await screen.findByText('เลือกรอบเรียน');
    fireEvent.click(screen.getByRole('button',{name:/เรียนคำใหม่ ·/}));
    fireEvent.click(screen.getByRole('button',{name:'พลิกการ์ด'}));
    fireEvent.click(screen.getByRole('button',{name:/จำได้แล้ว/}));
    await waitFor(()=>assert.ok(screen.getAllByText('赤い').length));
    fireEvent.click(screen.getByRole('button',{name:/Undo ผลล่าสุด/}));
    await waitFor(()=>assert.ok(screen.getAllByText('危ない').length));
    fireEvent.click(screen.getByRole('link',{name:'แบบทดสอบ'}));
    fireEvent.click(screen.getByRole('button',{name:'คำที่เพิ่มเอง'}));
    fireEvent.change(screen.getByRole('combobox',{name:'รูปแบบ quiz'}),{target:{value:'typing'}});
    fireEvent.click(screen.getByRole('button',{name:/เริ่มแบบทดสอบ ·/}));
    fireEvent.change(screen.getByRole('textbox',{name:'พิมพ์คำอ่าน'}),{target:{value:'ネコ'}});
    fireEvent.click(screen.getByRole('button',{name:'ตรวจคำตอบ'}));
    assert.ok(screen.getByText('ถูกต้อง!'));
    fireEvent.click(screen.getByRole('button',{name:/บันทึกและไปคำถัดไป/}));
    await screen.findByText('จบรอบแล้ว');
    fireEvent.click(screen.getByRole('link',{name:'คลังคำศัพท์'}));
    const file={name:'animals.json',size:100,text:async()=>JSON.stringify([{k:'猫',r:'ねこ',m:'แมว',type:'noun'},{k:'犬',r:'いぬ',m:'สุนัข',type:'noun'}])};
    fireEvent.change(view.container.querySelector('.vocabulary-import input[type=file]'),{target:{files:[file]}});
    await screen.findByRole('button',{name:'เพิ่ม 1 คำเข้าคลัง'});
    assert.ok(screen.getByText(/ซ้ำ 1 คำ/));
    fireEvent.click(screen.getByRole('button',{name:'เพิ่ม 1 คำเข้าคลัง'}));
    await screen.findByText('เพิ่ม 1 คำแล้ว');
    await waitFor(async()=>{const {data}=await readSaved();assert.equal(data.words.length,2);assert.equal(data.events.length,1);assert.equal(data.events[0].correct,true);assert.equal(data.progress['builtin-001'],undefined);assert.equal(data.activity['2026-11-13'],3);});
    cleanup();render(React.createElement(Workspace));await screen.findByText('เลือกรอบเรียน');
    fireEvent.click(screen.getByRole('link',{name:'สถิติ / ตั้งค่า'}));
    assert.ok(screen.getByText('ประวัติ 7 วัน'));
    const {data}=await readSaved();assert.equal(data.decks[0].name,'animals');assert.equal(data.words.length,2);
  } finally {cleanup();}
});

test('CSV column mapping imports custom headers, settings persist and suspended words are excluded',async()=>{
  const view=render(React.createElement(Workspace));
  try {
    await screen.findByText('เลือกรอบเรียน');
    fireEvent.click(screen.getByRole('link',{name:'คลังคำศัพท์'}));
    const file={name:'custom.csv',size:100,text:async()=> 'Japanese,Kana,Thai\n鳥,とり,นก'};
    fireEvent.change(view.container.querySelector('.vocabulary-import input[type=file]'),{target:{files:[file]}});
    await screen.findByText('จับคู่คอลัมน์');
    fireEvent.change(screen.getByRole('combobox',{name:/^kanji/}),{target:{value:'0'}});
    fireEvent.change(screen.getByRole('combobox',{name:/^reading/}),{target:{value:'1'}});
    fireEvent.change(screen.getByRole('combobox',{name:/^meaning/}),{target:{value:'2'}});
    fireEvent.click(screen.getByRole('button',{name:'ตรวจสอบข้อมูล'}));
    fireEvent.click(await screen.findByRole('button',{name:'เพิ่ม 1 คำเข้าคลัง'}));
    await screen.findByText('เพิ่ม 1 คำแล้ว');
    fireEvent.click(screen.getByRole('button',{name:'พักคำ'}));
    fireEvent.click(screen.getByRole('link',{name:'สถิติ / ตั้งค่า'}));
    fireEvent.change(screen.getByRole('spinbutton',{name:'จำนวนคำต่อรอบ'}),{target:{value:'5'}});
    fireEvent.change(screen.getByRole('spinbutton',{name:'เป้าหมายทบทวนรายวัน'}),{target:{value:'30'}});
    fireEvent.click(screen.getByRole('link',{name:'ทบทวนคำศัพท์'}));
    fireEvent.click(screen.getByRole('button',{name:/เรียนคำใหม่ ·/}));
    await screen.findByText('จบรอบแล้ว');
    await waitFor(async()=>{const {data}=await readSaved();assert.equal(data.settings.sessionSize,5);assert.equal(data.settings.dailyGoal,30);assert.equal(data.suspended.length,1);});
  } finally {cleanup();}
});

test('N5 builtin deck opens 100 characters and starts study without changing personal decks',async()=>{
  render(React.createElement(Workspace));
  try {
    await screen.findByText('เลือกรอบเรียน');
    fireEvent.click(screen.getByRole('button',{name:'N5 คันจิ 100 ตัว'}));
    assert.ok(screen.getByText(/100 คำ$/));
    fireEvent.click(screen.getByRole('button',{name:/ฝึกอิสระ ·/}));
    fireEvent.click(screen.getByRole('button',{name:'พลิกการ์ด'}));
    assert.ok(screen.getByText('音読み · องโยมิ'));assert.ok(screen.getByText('訓読み · คุนโยมิ'));assert.ok(screen.getByText('イチ / イツ'));
    fireEvent.click(screen.getByRole('link',{name:'คลังคำศัพท์'}));
    assert.equal(screen.queryByRole('button',{name:'ลบ deck'}),null);
    assert.ok(screen.getByText(/ไม่ใช่รายการข้อสอบทางการ/));
  }finally{cleanup();}
});

test('session size accepts custom numbers, rejects invalid input and persists all for N5',async()=>{
  render(React.createElement(Workspace));
  try {
    await screen.findByText('เลือกรอบเรียน');
    fireEvent.click(screen.getByRole('button',{name:'N5 คันจิ 100 ตัว'}));
    fireEvent.change(screen.getByRole('spinbutton',{name:'จำนวนคำต่อรอบ'}),{target:{value:''}});
    assert.equal(screen.getByRole('button',{name:/ฝึกอิสระ ·/}).disabled,true);
    fireEvent.change(screen.getByRole('spinbutton',{name:'จำนวนคำต่อรอบ'}),{target:{value:'0'}});
    assert.equal(screen.getByRole('button',{name:/เรียนคำใหม่ ·/}).disabled,true);
    fireEvent.change(screen.getByRole('spinbutton',{name:'จำนวนคำต่อรอบ'}),{target:{value:'7'}});
    fireEvent.click(screen.getByRole('button',{name:'เรียนคำใหม่ · 7 คำ'}));
    assert.ok(screen.getByText('1 / 7'));
    fireEvent.click(screen.getByRole('link',{name:'แบบทดสอบ'}));
    fireEvent.change(screen.getByRole('spinbutton',{name:'จำนวนคำต่อรอบ'}),{target:{value:'1000'}});
    fireEvent.click(screen.getByRole('button',{name:'เริ่มแบบทดสอบ · 1000 คำ'}));
    assert.ok(screen.getByText('1 / 100'));
    fireEvent.click(screen.getByRole('link',{name:'ทบทวนคำศัพท์'}));
    fireEvent.click(screen.getByRole('button',{name:'ทั้งหมด',exact:true}));
    fireEvent.click(screen.getByRole('button',{name:'ฝึกอิสระ · ทั้งหมด'}));
    assert.ok(screen.getByText('1 / 100'));
    await waitFor(async()=>{const {data}=await readSaved();assert.equal(data.settings.sessionSize,'all');});
    cleanup();render(React.createElement(Workspace));await screen.findByText('เลือกรอบเรียน');
    assert.equal(screen.getByRole('button',{name:'ทั้งหมด',exact:true}).getAttribute('aria-pressed'),'true');
  }finally{cleanup();}
});

test('remembered and unsure buttons work before flipping, Undo restores results, reveal remains optional',async()=>{
  const view=render(React.createElement(Workspace));
  try {
    await screen.findByText('เลือกรอบเรียน');
    const {data:initial}=await readSaved();const initialEvents=initial.events.length;
    fireEvent.click(screen.getByRole('button',{name:'N5 คันจิ 100 ตัว'}));
    fireEvent.change(screen.getByRole('spinbutton',{name:'จำนวนคำต่อรอบ'}),{target:{value:'3'}});
    fireEvent.click(screen.getByRole('button',{name:'ฝึกอิสระ · 3 คำ'}));
    assert.equal(screen.getByRole('button',{name:'พลิกการ์ด'}).getAttribute('aria-pressed'),'false');
    assert.equal(screen.getByRole('button',{name:/จำได้แล้ว/}).disabled,false);
    assert.equal(screen.getByRole('button',{name:/ยังไม่แม่น/}).disabled,false);
    fireEvent.click(screen.getByRole('button',{name:/จำได้แล้ว/}));
    assert.ok(screen.getByText('2 / 3'));
    fireEvent.click(screen.getByRole('button',{name:/ยังไม่แม่น/}));
    assert.ok(screen.getByText('3 / 3'));
    await waitFor(async()=>{const {data}=await readSaved();assert.equal(data.events.length,initialEvents+2);assert.equal(data.events.at(-2).correct,true);assert.equal(data.events.at(-1).correct,false);assert.equal(data.progress[data.events.at(-1).wordId].box,0);});
    fireEvent.click(screen.getByRole('button',{name:/Undo ผลล่าสุด/}));
    assert.ok(screen.getByText('2 / 3'));
    fireEvent.click(screen.getByRole('button',{name:'แสดงคำตอบ'}));
    assert.equal(screen.getByRole('button',{name:'พลิกการ์ด'}).getAttribute('aria-pressed'),'true');
    const rating=view.container.querySelector('.study-rating'),detail=view.container.querySelector('.word-detail');
    assert.ok(rating.compareDocumentPosition(detail)&dom.window.Node.DOCUMENT_POSITION_FOLLOWING);
    fireEvent.click(screen.getByRole('button',{name:'กลับไปดูคำศัพท์'}));
    assert.equal(screen.getByRole('button',{name:/จำได้แล้ว/}).disabled,false);
    fireEvent.click(screen.getByRole('button',{name:/จำได้แล้ว/}));
    assert.ok(screen.getByText('3 / 3'));
    await waitFor(async()=>{const {data}=await readSaved();assert.equal(data.events.length,initialEvents+2);assert.equal(data.events.at(-1).correct,true);});
  }finally{cleanup();}
});

test('direct /test route, real menu hrefs, history navigation and quiz recording preserve shared state',async()=>{
  render(React.createElement(Workspace,{initialPath:'/test'}));
  try {
    await screen.findByText('ตั้งค่าแบบทดสอบ');
    assert.equal(window.location.pathname,'/test');
    for(const [name,href] of [['ทบทวนคำศัพท์','/study'],['แบบทดสอบ','/test'],['คลังคำศัพท์','/library'],['สถิติ / ตั้งค่า','/stats']])assert.equal(screen.getByRole('link',{name}).getAttribute('href'),href);
    assert.equal(screen.getByRole('link',{name:'แบบทดสอบ'}).getAttribute('aria-current'),'page');
    fireEvent.click(screen.getByRole('button',{name:'N5 คันจิ 100 ตัว'}));
    fireEvent.change(screen.getByRole('spinbutton',{name:'จำนวนคำต่อรอบ'}),{target:{value:'3'}});
    const {data:before}=await readSaved();
    fireEvent.click(screen.getByRole('button',{name:'เริ่มแบบทดสอบ · 3 คำ'}));
    const correct=screen.getAllByRole('button').find(b=>b.textContent?.replace(/^\d+/,'').trim()==='หนึ่ง');
    assert.ok(correct);fireEvent.click(correct);
    fireEvent.click(screen.getByRole('button',{name:'บันทึกและไปคำถัดไป →'}));
    assert.ok(screen.getByText('2 / 3'));
    await waitFor(async()=>{const {data}=await readSaved();assert.equal(data.events.length,before.events.length+1);assert.equal(data.events.at(-1).mode,'quiz');});
    fireEvent.click(screen.getByRole('link',{name:'คลังคำศัพท์'}));
    assert.equal(window.location.pathname,'/library');
    assert.ok(screen.getByText(/N5 คันจิ 100 ตัว · 100 คำ/));
    fireEvent.click(screen.getByRole('button',{name:'ทดสอบย้อนกลับ'}));
    await screen.findByText('ตั้งค่าแบบทดสอบ');
    assert.equal(window.location.pathname,'/test');
    assert.equal(screen.getByRole('spinbutton',{name:'จำนวนคำต่อรอบ'}).value,'3');
    fireEvent.click(screen.getByRole('button',{name:'ทดสอบไปข้างหน้า'}));
    assert.equal(window.location.pathname,'/library');
    assert.equal(screen.getByRole('link',{name:'คลังคำศัพท์'}).getAttribute('aria-current'),'page');
  }finally{cleanup();}
});
