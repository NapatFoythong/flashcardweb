import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,writeFile,readFile,readdir,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
const run=promisify(execFile);
test('CLI converts a gzipped XML dictionary with UTF-8, common filter and credits',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'kotoba-convert-'));
  try {
    const input=join(dir,'JMdict.gz'),out=join(dir,'output');
    await writeFile(input,gzipSync('<?xml version="1.0"?><JMdict><entry><ent_seq>1</ent_seq><k_ele><keb>猫</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>ねこ</reb></r_ele><sense><pos>&n;</pos><gloss>cat</gloss></sense></entry><entry><ent_seq>2</ent_seq><r_ele><reb>ねずみ</reb></r_ele><sense><pos>&n;</pos><gloss>mouse</gloss></sense></entry></JMdict>'));
    await run(process.execPath,[resolve('scripts/convert-jmdict.mjs'),input,'--out',out,'--common']);
    const words=JSON.parse(await readFile(join(out,'vocabulary-001.json'),'utf8'));
    assert.equal(words.length,1);assert.equal(words[0].k,'猫');assert.equal(words[0].attribution.entryId,'1');assert.ok((await readdir(out)).includes('CREDITS.txt'));
    await assert.rejects(run(process.execPath,[resolve('scripts/convert-jmdict.mjs'),input,'--out',out]));
  }finally {await rm(dir,{recursive:true,force:true});}
});
