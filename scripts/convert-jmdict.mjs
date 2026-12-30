import { createReadStream } from 'node:fs';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createGunzip } from 'node:zlib';
import { resolve, join } from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { convertEntry, dictionaryCredit } from '../lib/jmdict.mjs';
import { xmlEntryToSimplified } from '../lib/jmdict-xml.mjs';

const args=process.argv.slice(2), input=args[0];
if(!input){console.error('Usage: node scripts/convert-jmdict.mjs <JMdict.xml|JMdict.gz|simplified.json> --out <new-directory> [--common] [--query text] [--lang eng] [--limit 1000]');process.exit(1);}
const opt=(name,fallback)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1];};
const out=resolve(opt('--out','jmdict-packs')),limit=Number(opt('--limit','1000')),language=opt('--lang','eng'),query=opt('--query','').toLowerCase();
if(!Number.isInteger(limit)||limit<1||limit>10000)throw new Error('--limit must be 1–10000');
await mkdir(out,{recursive:false}); // Refuse to overwrite an existing output directory.
let pack=[],count=0,part=1;
async function flush(){if(!pack.length)return;await writeFile(join(out,`vocabulary-${String(part++).padStart(3,'0')}.json`),JSON.stringify(pack,null,2),'utf8');pack=[];}
async function accept(entry){for(const word of convertEntry(entry,{commonOnly:args.includes('--common'),language})){if(query&&![word.k,word.r,...word.senses.flatMap(s=>s.glosses)].join(' ').toLowerCase().includes(query))continue;pack.push(word);count++;if(pack.length===1000)await flush();if(count>=limit)return true;}return false;}
try {
  if(input.endsWith('.json')){const data=JSON.parse(await readFile(input,'utf8'));if(!Array.isArray(data.words))throw new Error('Expected jmdict-simplified JSON');for(const e of data.words)if(await accept(e))break;}
  else {
    const source=createReadStream(input);const stream=input.endsWith('.gz')?source.pipe(createGunzip()):source;
    source.on('error',e=>stream.destroy(e));
    let buffer='',stopped=false;const decoder=new StringDecoder('utf8');
    outer:for await(const chunk of stream){buffer+=decoder.write(chunk);let end;
      while((end=buffer.indexOf('</entry>'))>=0){const start=buffer.indexOf('<entry>');if(start<0)throw new Error('Invalid JMdict entry');const xml=buffer.slice(start,end+8);buffer=buffer.slice(end+8);if(await accept(xmlEntryToSimplified(xml))){stopped=true;break outer;}}
      if(buffer.length>8*1024*1024)throw new Error('Entry/header too large or invalid XML');
    }
    if(!stopped && buffer.includes('<entry>'))throw new Error('Truncated JMdict XML entry');
    if(!count)throw new Error('No entries matched. Check input, language and query.');
  }
  if(!count)throw new Error('No entries matched. Check input, language and query.');
  await flush();await writeFile(join(out,'CREDITS.txt'),`${dictionaryCredit.name}\n${dictionaryCredit.url}\n${dictionaryCredit.license}\nSource file: ${input}\nGenerated: ${new Date().toISOString()}\nForms/readings retained; filtered by language/common/query.\n`);
  console.log(`Converted ${count} vocabulary forms into ${part-1} packs at ${out}`);
}catch(e){console.error(e.message);process.exitCode=1;}
