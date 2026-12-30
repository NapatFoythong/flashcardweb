import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { quizOptions, nextProgress, streak, parseBackup, shuffled } from '../lib/learning.mjs';
const words = JSON.parse(readFileSync(new URL('../data/words.json',import.meta.url)));
test('migration preserves 60 original words with unique IDs and correct adjective exceptions',()=>{
  assert.equal(words.filter(w=>w.id.startsWith('builtin-')).length,60);
  assert.equal(new Set(words.map(w=>w.id)).size,words.length);
  assert.equal(words.find(w=>w.k==='便利').type,'な-adj');
  assert.equal(words.find(w=>w.k==='綺麗').type,'な-adj');
  assert.ok(words.find(w=>w.k==='辛い').tags.includes('อาหาร'));
});
test('quiz produces four unique meanings even for homophones or duplicate meanings',()=>{
  for(const word of words){const options=quizOptions(word,words);assert.equal(options.length,4);assert.equal(new Set(options).size,4);assert.ok(options.includes(word.m));}
});
test('Leitner moves remembered words forward and resets forgotten words',()=>{
  assert.deepEqual(nextProgress(undefined,true,1000),{box:1,due:86401000,reviews:1});
  assert.deepEqual(nextProgress({box:4,reviews:8},false,1000),{box:0,due:61000,reviews:9});
  assert.equal(nextProgress({box:5,reviews:8},true,1000).box,5);
});
test('streak works across month boundaries and allows a session later today',()=>{
  const days={'2026-10-31':3,'2026-11-01':1};
  assert.equal(streak(days,new Date(2026,10,2,12)),2);
  assert.equal(streak(days,new Date(2026,10,3,12)),0);
});
test('backup rejects invalid data, builtin collisions and dangling deck references',()=>{
  const state={version:1,words:[],decks:[],progress:{},activity:{}};
  assert.deepEqual(parseBackup(state,words.map(w=>w.id)),state);
  assert.throws(()=>parseBackup({...state,words:[{...words[0],source:'user'}]},words.map(w=>w.id)));
  assert.throws(()=>parseBackup({...state,decks:[{id:'deck-a',name:'Test',wordIds:['missing']}]},[]));
  assert.throws(()=>parseBackup({...state,progress:{a:{box:9,due:0,reviews:0}}},['a']));
  assert.throws(()=>parseBackup({...state,activity:{'2026-11-14':-1}},[]));
});
test('shuffle preserves all IDs and leaves input unchanged',()=>{
  const ids=words.map(w=>w.id);const snapshot=[...ids];assert.deepEqual(shuffled(ids).sort(),[...ids].sort());assert.deepEqual(ids,snapshot);
});
