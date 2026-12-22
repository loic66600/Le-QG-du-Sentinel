import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, stat, rename, rm, copyFile } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
const dir = new URL('../public/models/', import.meta.url);
const filename = 'qwen2.5-0.5b-instruct-q4-k-m-9217f5d.gguf';
const source = 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf';
const sha = '74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db';
const size = 491400032;
await mkdir(dir,{recursive:true});
const path = new URL(filename,dir); const temporary = new URL(filename+'.part',dir);
async function valid(file) {
  try {if ((await stat(file)).size !== size) return false; const h=createHash('sha256'); for await(const c of createReadStream(file)) h.update(c); return h.digest('hex')===sha;} catch {return false;}
}
if (!await valid(path)) {
  await rm(temporary,{force:true});
  try {
    if (process.env.QG_MODEL_FILE) { await copyFile(process.env.QG_MODEL_FILE,temporary); }
    else {
      const response=await fetch(source,{signal:AbortSignal.timeout(600000),redirect:'follow'});
      if(!response.ok || !response.body)throw new Error(`Model download failed (${response.status})`);
      await pipeline(Readable.fromWeb(response.body),createWriteStream(temporary));
    }
    if(!await valid(temporary))throw new Error('Embedded model checksum or size mismatch');
    await rename(temporary,path);
  } finally {await rm(temporary,{force:true});}
}
console.log(`Embedded Qwen 0.5B: ${size} bytes, pinned SHA-256 verified`);
