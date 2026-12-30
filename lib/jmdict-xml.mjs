import { XMLParser, XMLValidator } from 'fast-xml-parser';
const list=x=>x===undefined?[]:Array.isArray(x)?x:[x];
const parser=new XMLParser({ignoreAttributes:false,attributeNamePrefix:'@_',parseTagValue:false,processEntities:true,trimValues:true});
// Strip non-XML named entities to their POS/misc code without loading external DTDs.
export function xmlEntryToSimplified(xml) {
  const safe=xml.replace(/&([a-zA-Z][\w-]*);/g,(full,name)=>['amp','lt','gt','quot','apos'].includes(name)?full:name);
  if(XMLValidator.validate(safe)!==true)throw new Error('JMdict XML entry ไม่ถูกต้อง');
  const e=parser.parse(safe).entry;
  return {id:e.ent_seq,kanji:list(e.k_ele).map(k=>({text:k.keb,common:!!k.ke_pri})),kana:list(e.r_ele).map(r=>({text:r.reb,common:!!r.re_pri,appliesToKanji:r.re_nokanji!==undefined?[]:r.re_restr?list(r.re_restr):['*']})),sense:list(e.sense).map(s=>({partOfSpeech:list(s.pos),appliesToKanji:s.stagk?list(s.stagk):['*'],appliesToKana:s.stagr?list(s.stagr):['*'],gloss:list(s.gloss).map(g=>typeof g==='string'?{text:g,lang:'eng'}:{text:g['#text'],lang:g['@_xml:lang']||'eng'})}))};
}
