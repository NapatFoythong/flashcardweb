// Adapter for scriptin/jmdict-simplified; retain kana/spelling/sense restrictions.
export const dictionaryCredit={name:'JMdict / EDRDG (via jmdict-simplified)',url:'https://www.edrdg.org/dokuwiki/doku.php?id=wiki_index.php_jmdict-edict_dictionary_project',license:'EDRDG dictionary licence / CC BY-SA; see https://www.edrdg.org/edrdg/licence.html'};
const applies=(list,value)=>!list?.length || list.includes('*') || list.includes(value);
export function mapPOS(pos) {
  return [...new Set(pos.map(p=>p==='adj-i'?'い-adj':p==='adj-na'?'な-adj':p==='n'||p.startsWith('n-')?'noun':p.startsWith('v')?'verb':'other'))];
}
export function convertEntry(entry,{commonOnly=false,language='eng'}={}) {
  if(!entry || !Array.isArray(entry.kana) || !Array.isArray(entry.sense))return [];
  const result=[];let inherited=[];
  const senses=entry.sense.map(s=>{if(s.partOfSpeech?.length)inherited=s.partOfSpeech;return {...s,partOfSpeech:inherited};});
  for(const kana of entry.kana) {
    const spellings=kana.appliesToKanji?.length===0?[{text:kana.text,common:kana.common}]:(entry.kanji?.filter(k=>applies(kana.appliesToKanji,k.text))??[]);
    if(!spellings.length && !entry.kanji?.length)spellings.push({text:kana.text,common:kana.common});
    for(const spelling of spellings) {
      if(commonOnly && !kana.common && !spelling.common)continue;
      const selected=senses.filter(s=>applies(s.appliesToKanji,spelling.text) && applies(s.appliesToKana,kana.text));
      const translated=selected.map(s=>({lang:language,glosses:(s.gloss??[]).filter(g=>g.lang===language).map(g=>g.text),types:mapPOS(s.partOfSpeech??[])})).filter(s=>s.glosses.length);
      if(!translated.length)continue;
      const types=[...new Set(translated.flatMap(s=>s.types))];
      const pos=selected.flatMap(s=>s.partOfSpeech??[]);
      const verbGroup=pos.some(p=>p==='v1'||p==='v1-s')?'ichidan':pos.some(p=>p.startsWith('v5'))?'godan':pos.some(p=>/^v[sk]/.test(p))?'irregular':undefined;
      result.push({k:spelling.text,r:kana.text,romaji:'',m:translated[0].glosses.join('; '),type:types[0]||'other',types,senses:translated,...(verbGroup?{verbGroup}:{}),tags:['JMdict',...(kana.common||spelling.common?['common']:[])],attribution:{...dictionaryCredit,entryId:String(entry.id)}});
    }
  }
  return result;
}
export function convertDictionary(value,options={}) {
  if(!value || !Array.isArray(value.words))throw new Error('ต้องเป็นไฟล์ JMdict ของ jmdict-simplified');
  return value.words.flatMap(e=>convertEntry(e,options));
}
