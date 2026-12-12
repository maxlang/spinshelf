// Explicit online replay of a fixed gallery sample. Keep the photos in
// memory for decoding. A changed image is a new input and needs review.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {batch} from './fit-toes.mjs';

if(process.argv.length!==3)throw Error('Usage: node tools/toe-pilot.mjs empty-output-directory');
const records=JSON.parse(readFileSync(new URL('./toe-pilot.json',import.meta.url)));
await batch(records,resolve(process.argv[2]),({url,sha256})=>{
  if(!url.startsWith('https://embed.widencdn.net/img/redwing/'))throw Error('Unexpected photo source');
  const bytes=execFileSync('curl',['-q','-fsS','--max-time','25','--retry','1',url],{maxBuffer:8*1024*1024});
  if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Source photo changed');
  return bytes;
});
