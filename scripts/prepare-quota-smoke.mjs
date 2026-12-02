// Pinned official binaries only. No installer scripts, PATH edits, or global updates.
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('../.scratch/quota-smoke-runtime/',import.meta.url));
await mkdir(dir,{recursive:true});
const url = 'https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.22-5241614164164608/windows-x64/cli_windows_x64.exe';
const expected = '635c1024383e3779f3590a0e4462bc9ff1585c2eec4d6090f60ae5652f3a3b72d176449fbb064ec303e8c5df8785f8c7296fa85744ec929af334075b55f9b824';
const response = await fetch(url,{signal:AbortSignal.timeout(60_000),redirect:'error'});
if (!response.ok) throw new Error(`Download HTTP ${response.status}`);
const data = Buffer.from(await response.arrayBuffer());
if (createHash('sha512').update(data).digest('hex') !== expected) throw new Error('SHA512 mismatch; refusing executable');
await writeFile(dir+'agy.exe',data,{flag:'wx'});
console.log('Verified Antigravity CLI 1.5.22 staged locally; no global installation.');
