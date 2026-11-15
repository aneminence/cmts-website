import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages } from '../src/data/site.js';
import { basePath } from '../src/lib/paths.js';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const files=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);e.isDirectory()?walk(p):/\.(html|css)$/.test(e.name)&&files.push(p)}}
walk(root);
const failures=[];let count=0;
function check(url,file){
 if(!url.startsWith('/')&&!url.startsWith('#'))return;
 if(url.startsWith('//'))return;
 count++;const [local,hash]=url.split('#');
 if(local&&!local.startsWith(basePath)){failures.push(`Outside site base: ${path.relative(root,file)} -> ${url}`);return}
 const relative=local.slice(basePath.length).split('?')[0];
 let target=local?path.join(root,decodeURIComponent(relative)):file;
 if(local.endsWith('/'))target=path.join(target,'index.html');
 if(!fs.existsSync(target)){failures.push(`${path.relative(root,file)} -> ${url}`);return}
 if(hash&&target.endsWith('.html')){const dest=fs.readFileSync(target,'utf8');if(!dest.includes(`id="${hash}"`))failures.push(`Missing anchor: ${url}`)}
}
for(const file of files){
 const source=fs.readFileSync(file,'utf8');
 for(const m of source.matchAll(/(?:href|src|data-image)="([^"<>]+)"/g))check(m[1],file);
 for(const m of source.matchAll(/url\(["']?([^\s'"()]+)["']?\)/g))check(m[1],file);
}
for(const lang of ['zh','en'])for(const p of pages){if(!fs.existsSync(path.join(root,lang,p.slug,'index.html')))failures.push(`Missing page ${lang}/${p.slug}`)}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1}else console.log(`PASS: ${files.filter(f=>f.endsWith('.html')).length} HTML documents; ${pages.length*2} bilingual content pages; ${count} local references; base ${basePath}; no missing targets.`);
