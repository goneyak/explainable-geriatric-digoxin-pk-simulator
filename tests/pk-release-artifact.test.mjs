import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildResearchSite,PUBLIC_FILES} from '../scripts/build-research-site.mjs';
test('artifact allowlist contains only research interface, model dependencies and archived results',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'pk-research-'));
  try{
    const files=await buildResearchSite(dir);
    assert.deepEqual(files,PUBLIC_FILES);
    assert.equal(files.length,11);
    assert.ok(files.every(f=>!/^version_|^\.github\/|^tests\/|^scripts\//.test(f)));
    assert.match(await readFile(join(dir,'index.html'),'utf8'),/href="\.\/lab\/index\.html"/);
    assert.match(await readFile(join(dir,'lab/index.html'),'utf8'),/Not for patient care/);
  }finally{await rm(dir,{recursive:true,force:true});}
});
test('artifact build fails on nonempty output rather than publishing stale files',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'pk-research-'));
  try{
    await writeFile(join(dir,'legacy.html'),'stale');
    await assert.rejects(()=>buildResearchSite(dir),/Output directory must be empty/);
  }finally{await rm(dir,{recursive:true,force:true});}
});
