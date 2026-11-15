// Public metadata only. No credentials or private-repository access in the browser.
export const CACHE_TTL = 5 * 60 * 1000;
export const RELEASE_SOURCES = {
 windows: { repo: 'aneminence/Chassis-Master-Test-Suite', extension: 'ZIP' },
 android: { repo: 'aneminence/CMTS-Android', extension: 'APK' }
};
export function trustedUrl(value,repo,kind='download') {
 try {const u=new URL(value);return u.protocol==='https:'&&u.hostname==='github.com'&&u.pathname.startsWith(`/${repo}/releases/${kind==='download'?'download/':'tag/'}`)?u.href:null} catch {return null}
}
export function selectRelease(list,platform) {
 const source=RELEASE_SOURCES[platform];if(!source||!Array.isArray(list))return null;
 const releases=list.filter(r=>r&&!r.draft&&r.published_at&&Number.isFinite(Date.parse(r.published_at))).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at));
 for(const release of releases) {
  const notes=trustedUrl(release.html_url,source.repo,'notes');
  if(!notes||typeof release.tag_name!=='string')continue;
  const assets=(Array.isArray(release.assets)?release.assets:[]).filter(a=>a&&a.state==='uploaded'&&typeof a.name==='string'&&a.size>0&&trustedUrl(a.browser_download_url,source.repo));
  const candidates=assets.filter(a=>platform==='windows'?/win(?:dows)?[-_.]?x64.*\.zip$/i.test(a.name):/\.apk$/i.test(a.name));
  // Prefer the portable Windows bundle and a non-debug universal Android APK.
  const score=a=>platform==='windows'?(/portable/i.test(a.name)?0:1):(/debug/i.test(a.name)?10:0)+(/(?:arm64|armeabi|x86)/i.test(a.name)?1:0);
  candidates.sort((a,b)=>score(a)-score(b)||a.name.localeCompare(b.name));
  const asset=candidates[0];if(!asset)continue;
  const checksum=assets.find(a=>a.name.toLowerCase()===`${asset.name}.sha256`.toLowerCase());
  return {tag:release.tag_name,name:asset.name,size:asset.size,publishedAt:release.published_at,url:asset.browser_download_url,notes,checksum:checksum?.browser_download_url||null,prerelease:!!release.prerelease,debug:/debug/i.test(asset.name)};
 }
 return null;
}
export function validCachedRelease(data,platform) {
 const repo=RELEASE_SOURCES[platform]?.repo;
 return !!(repo&&data&&typeof data.tag==='string'&&typeof data.name==='string'&&Number.isFinite(data.size)&&data.size>0&&Number.isFinite(Date.parse(data.publishedAt))&&trustedUrl(data.url,repo)&&trustedUrl(data.notes,repo,'notes')&&(!data.checksum||trustedUrl(data.checksum,repo)));
}
export async function fetchRelease(platform,{fetcher=fetch,signal}={}) {
 const source=RELEASE_SOURCES[platform];if(!source)throw new Error('Unknown platform');
 const response=await fetcher(`https://api.github.com/repos/${source.repo}/releases?per_page=100`,{headers:{Accept:'application/vnd.github+json'},credentials:'omit',cache:'no-cache',signal});
 if(!response.ok)throw new Error(response.status===403||response.status===429?'rate-limit':`http-${response.status}`);
 const selected=selectRelease(await response.json(),platform);
 if(!selected)throw new Error('no-package');
 return selected;
}
export function releaseLabel(data,platform,lang) {
 const zh=lang==='zh';
 if(platform==='android'&&data.debug)return zh?'测试版 · Debug APK':'Test build · Debug APK';
 if(data.prerelease)return zh?`预览版 · ${RELEASE_SOURCES[platform].extension}`:`Preview · ${RELEASE_SOURCES[platform].extension}`;
 return zh?`正式发布 · ${RELEASE_SOURCES[platform].extension}`:`Release · ${RELEASE_SOURCES[platform].extension}`;
}
