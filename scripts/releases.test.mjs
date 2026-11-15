import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectRelease,releaseLabel,fetchRelease,validCachedRelease} from '../src/lib/releases.js';
const repo='aneminence/Chassis-Master-Test-Suite';
const asset=(name='CMTS-win-x64-portable.zip')=>({name,state:'uploaded',size:1024000,browser_download_url:`https://github.com/${repo}/releases/download/v1.0.0/${name}`});
const release=(tag,date,extras={})=>({tag_name:tag,published_at:date,draft:false,prerelease:false,html_url:`https://github.com/${repo}/releases/tag/${tag}`,assets:[asset()],...extras});
test('selects newest published installable release, including prereleases, not draft or source archives',()=>{
 const list=[release('v2','2026-01-02',{prerelease:true}),release('v1','2026-01-01'),release('v4','2026-01-04',{draft:true}),release('v3','2026-01-03',{assets:[asset('source.zip')]})];
 assert.equal(selectRelease(list,'windows').tag,'v2');
});
test('selects portable x64 package and only its matching SHA256 attachment',()=>{
 const a=asset();const checksum=asset(`${a.name}.sha256`);
 const result=selectRelease([release('v1','2026-01-01',{assets:[asset('CMTS-win-arm64.zip'),asset('CMTS-win-x64.zip'),a,checksum]})],'windows');
 assert.equal(result.name,a.name);assert.equal(result.checksum,checksum.browser_download_url);
});
test('does not trust arbitrary domains or malformed metadata',()=>{
 assert.equal(selectRelease([{...release('v1','2026-01-01'),assets:[{...asset(),browser_download_url:'https://evil.example/download.zip'}]}],'windows'),null);
 assert.equal(selectRelease({message:'rate limit'},'windows'),null);
 assert.equal(validCachedRelease({tag:'v1',url:'javascript:alert(1)'},'windows'),false);
});
test('Android debug assets retain test labels even for a non-prerelease',()=>{
 const p='aneminence/CMTS-Android';const r={...release('v1','2026-01-01'),html_url:`https://github.com/${p}/releases/tag/v1`,assets:[{...asset('CMTS-Android-debug.apk'),browser_download_url:`https://github.com/${p}/releases/download/v1/CMTS-Android-debug.apk`}]};
 const selected=selectRelease([r],'android');assert.equal(selected.debug,true);assert.match(releaseLabel(selected,'android','en'),/Test build/);
});
test('prefers non-debug APK when a release provides both',()=>{
 const p='aneminence/CMTS-Android';const make=name=>({...asset(name),browser_download_url:`https://github.com/${p}/releases/download/v1/${name}`});
 const r={...release('v1','2026-01-01'),html_url:`https://github.com/${p}/releases/tag/v1`,assets:[make('CMTS-debug.apk'),make('CMTS-release.apk')]};
 assert.equal(selectRelease([r],'android').name,'CMTS-release.apk');
});
test('reports rate limiting and missing installable assets instead of returning false success',async()=>{
 await assert.rejects(fetchRelease('windows',{fetcher:async()=>({ok:false,status:403})}),/rate-limit/);
 await assert.rejects(fetchRelease('windows',{fetcher:async()=>({ok:true,json:async()=>[]})}),/no-package/);
});
