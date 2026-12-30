import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDelimited, parseVocabulary, planVocabularyImport } from '../lib/vocabulary-import.mjs';
import { parseBackup } from '../lib/learning.mjs';

test('CSV supports UTF-8 BOM, CRLF, commas, escaped quotes and multiline fields',()=>{
  const text='\uFEFFkanji,reading,meaning\r\n猫,ねこ,"cat, feline"\r\n犬,いぬ,"a ""dog""\npet"';
  const result=parseVocabulary(text,'words.csv');
  assert.equal(result.errors.length,0);assert.equal(result.words[0].m,'cat, feline');
  assert.equal(result.words[1].m,'a "dog"\npet');
  assert.throws(()=>parseDelimited('a,"unclosed',','));
  assert.throws(()=>parseDelimited('a,"closed"bad',','));
});
test('TSV imports aliases, optional romaji, tags and maps JMdict POS labels',()=>{
  const result=parseVocabulary('word\tkana\tmeaning\ttype\ttags\n便利\tべんり\tconvenient\tadj-na\tทั่วไป|adjective','words.tsv');
  assert.equal(result.words[0].type,'な-adj');assert.equal(result.words[0].romaji,'');
  assert.deepEqual(result.words[0].tags,['ทั่วไป','adjective']);
});
test('preview reports bad rows while preserving valid rows',()=>{
  const result=parseVocabulary('kanji,reading,meaning\n猫,ねこ,แมว\n犬,,สุนัข\nextra,columns,are,invalid','words.csv');
  assert.equal(result.total,3);assert.equal(result.words.length,1);assert.equal(result.errors.length,2);
  assert.throws(()=>parseVocabulary('word,meaning\n猫,cat','words.csv'));
});
test('deduplication includes reading and meaning, preserves distinct senses, normalizes Unicode',()=>{
  const w={k:'猫',r:'ねこ',m:'cat'};const different={...w,m:'feline'};
  const result=planVocabularyImport([w,{...w,k:' 猫 '},different,different],[w]);
  assert.equal(result.duplicates,3);assert.deepEqual(result.words,[different]);
  assert.equal(planVocabularyImport([{k:'ｶﾅ',r:'かな',m:'kana'}],[{k:'カナ',r:'かな',m:'kana'}]).duplicates,1);
});
test('JSON arrays import and backup roundtrip allows missing romaji text',()=>{
  const result=parseVocabulary(JSON.stringify([{kanji:'猫',reading:'ねこ',meaning:'แมว',tags:['สัตว์']}]),'words.json');
  const word={...result.words[0],id:'user-1',source:'user'};
  const backup={version:1,words:[word],decks:[],progress:{},activity:{}};
  assert.deepEqual(parseBackup(backup,[]),backup);
  assert.throws(()=>parseVocabulary(JSON.stringify(backup),'backup.json'));
});
test('oversized imports and unsupported types are rejected',()=>{
  assert.throws(()=>parseVocabulary(JSON.stringify(Array(1001).fill({})),'words.json'));
  const result=parseVocabulary(JSON.stringify([{k:'猫',r:'ねこ',m:'cat',type:'invalid'}]),'words.json');
  assert.equal(result.words.length,0);assert.equal(result.errors.length,1);
});
