import {cp,mkdir,readdir,rm,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import assert from 'node:assert/strict';

export const PUBLIC_FILES=Object.freeze([
  'index.html','lab/index.html','lab/styles.css','lab/app.mjs','lab/view-model.mjs',
  'src/models/hirai-2022.mjs','src/models/komatsu-2015.mjs','src/models/compare-published.mjs',
  'src/models/published-variability.mjs','src/models/synthetic-posterior.mjs',
  'results/synthetic-calibration-v1.json',
]);
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export async function buildResearchSite(out=join(ROOT,'_site')){
  await mkdir(out,{recursive:true});
  // Do not silently overwrite or publish pre-existing files.
  assert.equal((await readdir(out)).length,0,'Output directory must be empty');
  for(const file of PUBLIC_FILES){
    const from=join(ROOT,file),to=join(out,file);
    assert.ok((await stat(from)).isFile(),file);
    await mkdir(dirname(to),{recursive:true});await cp(from,to);
  }
  async function walk(dir,prefix=''){
    const rows=await readdir(dir,{withFileTypes:true}),files=[];
    for(const row of rows){
      const path=prefix+row.name;
      if(row.isDirectory())files.push(...await walk(join(dir,row.name),path+'/'));
      else{assert.ok(row.isFile(),'Unexpected artifact entry');files.push(path);}
    }
    return files;
  }
  assert.deepEqual((await walk(out)).sort(),[...PUBLIC_FILES].sort());
  return [...PUBLIC_FILES];
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
  const files=await buildResearchSite();
  console.log('Research-only artifact:',files.join('\n'));
}
