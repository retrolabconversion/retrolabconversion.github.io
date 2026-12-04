import {mergeReleases,formatSize} from './catalogue-core.mjs?v=20261122-counts3';
const config={github:{owner:'retrolabconversion',repository:'rlc-releases'}};
const project={id:'mega-wipe-32x',downloadsEnabled:true,countDownloadHistory:true};
const number=n=>new Intl.NumberFormat('en').format(n);
try {
 const releases=[];
 for(let page=1;page<=5;page++){
  const response=await fetch('https://api.github.com/repos/retrolabconversion/rlc-releases/releases?per_page=100&page='+page,{cache:'no-cache',headers:{Accept:'application/vnd.github+json'},credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error(String(response.status));
  const batch=await response.json();if(!Array.isArray(batch))throw Error('Invalid release information');
  releases.push(...batch);if(batch.length<100)break;
 }
 const game=mergeReleases([project],releases,config)[0];
 for(const link of document.querySelectorAll('[data-asset]')){
  const asset=game.assets.find(a=>a.name===link.dataset.asset);if(!asset)continue;
  link.href=asset.url;
  const meta=link.nextElementSibling;meta.replaceChildren(document.createTextNode('ZIP · '+formatSize(asset.size)+' '));
  const count=document.createElement('span');count.textContent=number(asset.downloads)+' downloads';meta.append(count);
 }
} catch { document.querySelector('.download-note').textContent='Each ZIP includes its own setup instructions. Live download counts are temporarily unavailable; download links remain available.'; }
