import {validRepository,mergeReleases,filterProjects,formatSize} from './catalogue-core.mjs?v=20261122-counts3';
const $=s=>document.querySelector(s);
const state={projects:[],platform:'all',query:'',sort:'featured'};
const number=n=>new Intl.NumberFormat('en').format(n);
function el(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
function icon(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');const use=document.createElementNS(svg.namespaceURI,'use');use.setAttribute('href',`#i-${name}`);svg.append(use);return svg;}
function external(a,url){a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function videoLink(p){const hasVideo=Boolean(p.video);const link=external(el('a','project-video'),p.video||'https://www.youtube.com/@RetroLabConversion');link.setAttribute('aria-label',hasVideo?`Watch ${p.name} on YouTube`:'Visit Retro Lab Conversion on YouTube');link.append(icon('play'),document.createTextNode(hasVideo?'Watch on YouTube':'Visit YouTube channel'));return link;}
function cover(p){const frame=el('div',p.image?'project-cover standalone-cover':`project-cover crop-${p.crop}`);const img=el('img');img.src=p.image||'assets/projects-source.png';img.alt=p.imageAlt||`${p.name} on ${p.platform} — ${p.image?'game screenshot':'channel thumbnail'}`;img.loading='lazy';if(!p.image){img.width=1305;img.height=639;}frame.append(img,el('span','cover-shade'));return frame;}
function badge(p){return el('span',`platform-badge${p.platform==='Super Nintendo'?' snes':''}`,(p.platformLabel||p.platform).toUpperCase());}
function versionNotes(p){
  if(!p.versions?.length)return null;
  const notes=el('div','release-notes');notes.setAttribute('aria-label','ROM version history');
  const dates=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  for(const version of p.versions){const entry=el('div','release-note');entry.append(el('strong','',`ROM ${version.label} · v${version.build}`));const date=el('time','',dates.format(new Date(`${version.date}T00:00:00Z`)));date.dateTime=version.date;entry.append(date,el('p','',version.note));notes.append(entry);}
  return notes;
}
function openDialog(d){d.showModal();document.body.classList.add('dialog-open');}
function details(p){
  if(p.page){location.assign(p.page);return;}
  const wrap=$('#dialog-content');wrap.replaceChildren();const art=el('div','dialog-art');art.append(cover(p));
  const inner=el('div','dialog-content-inner');inner.append(badge(p));const title=el('h2','',p.name);title.id='dialog-title';inner.append(title,el('p','dialog-description',p.description),videoLink(p));
  const dl=el('dl','detail-grid');for(const [label,value] of [['ORIGIN',p.origin],['TARGET',p.platform],['BUILD',p.release?.tag||'Not published yet']]){const part=el('div');part.append(el('dt','',label),el('dd','',value));dl.append(part);}inner.append(dl);
  if(p.assets.length){const list=el('div','asset-list');for(const a of p.assets){const row=el('div','asset-row');const link=external(el('a','button button-primary'),a.url);link.append(icon('download'),document.createTextNode(`Download ${a.name}`));row.append(link,el('p','asset-meta',`${formatSize(a.size)} · ${number(a.downloads)} downloads · ${p.release.tag}`));list.append(row);}inner.append(list);}else{const status=el('div','dialog-status');status.append(el('strong','','Coming soon'),el('p','','This project is part of the lab. Its download will appear here when the build is made available.'));inner.append(status);}
  if(p.assets.length&&p.countDownloadHistory)inner.append(el('p','asset-meta',`${number(p.downloads)} total downloads. Counts include previous builds.`));
  const notes=versionNotes(p);if(notes)inner.append(notes);
  wrap.append(art,inner);openDialog($('#project-dialog'));
}
function card(p){
  const article=el('article','project-card');const imageButton=el('button','cover-button');imageButton.type='button';imageButton.setAttribute('aria-label',`View ${p.name} details`);imageButton.append(cover(p));imageButton.onclick=()=>details(p);
  const body=el('div','project-body');const top=el('div','card-topline');top.append(badge(p),el('span','project-kind',p.kind));const heading=el('h3');const title=el('button','',p.name);title.type='button';title.onclick=()=>details(p);heading.append(title);body.append(top,heading,el('p','project-subtitle',p.subtitle),el('p','project-description',p.description),videoLink(p));
  const notes=versionNotes(p);if(notes)body.append(notes);
  const actions=el('div','card-actions');if(p.page){const download=el('a','button button-primary','Choose a download');download.href=p.page;actions.append(download);}else if(p.assets.length===1){const download=external(el('a','button button-primary'),p.assets[0].url);download.append(icon('download'),document.createTextNode(`Download${p.versions?.length?` ${p.versions[0].label}`:''} · ${formatSize(p.assets[0].size)}`));actions.append(download);}else if(p.assets.length>1){const download=el('button','button button-primary');download.append(icon('download'),document.createTextNode('Choose a download'));download.onclick=()=>details(p);actions.append(download);}else{const unavailable=el('button','button button-unavailable');unavailable.type='button';unavailable.disabled=true;unavailable.append(icon('download'),document.createTextNode('Coming soon'));actions.append(unavailable);}
  const more=el('button','card-details','Details');more.type='button';more.setAttribute('aria-label',`Details for ${p.name}`);more.onclick=()=>details(p);actions.append(more);body.append(actions);const counter=el('p','download-counter');counter.append(icon('download'));if(p.assets.length){counter.append(el('strong','',number(p.downloads)),document.createTextNode(' downloads'));}else{counter.append(document.createTextNode(p.page?'— downloads':'— downloads · coming soon'));}body.append(counter);article.append(imageButton,body);return article;
}
function render(){const projects=filterProjects(state.projects,state);$('#project-grid').replaceChildren(...projects.map(card));$('#empty-state').hidden=projects.length>0;$('#results-count').textContent=`${projects.length} ${projects.length===1?'project':'projects'}${state.platform==='all'?'':` · ${state.platform}`}`;}
function notice(message){$('#catalog-notice').textContent=message;$('#catalog-notice').hidden=false;}
async function getReleases(config){
  const {owner,repository}=config.github;const key=`rlc-releases:${owner}/${repository}`;let cache=null;try{cache=JSON.parse(sessionStorage.getItem(key));}catch{}

  try{const releases=[];for(let page=1;page<=5;page++){const response=await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/releases?per_page=100&page=${page}`,{cache:'no-cache',headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw new Error(String(response.status));const batch=await response.json();if(!Array.isArray(batch))throw new Error('Invalid releases');releases.push(...batch);if(batch.length<100)break;}try{sessionStorage.setItem(key,JSON.stringify({time:Date.now(),releases}));}catch{}return releases;}catch(error){if(Array.isArray(cache?.releases)){notice('Showing previously loaded builds. Download counts may be out of date.');return cache.releases;}throw error;}
}
async function start(){
  try{const response=await fetch('catalogue.json',{cache:'no-cache'});if(!response.ok)throw new Error();const projects=await response.json();state.projects=mergeReleases(projects,[],{});render();
    try{const cfg=await fetch('config.json');if(!cfg.ok)throw new Error();const config=await cfg.json();if(validRepository(config)){const releases=await getReleases(config);state.projects=mergeReleases(projects,releases,config);render();}}catch{notice('Live downloads are temporarily unavailable. Project details and channel links are still available.');}
  }catch{notice('The project catalogue could not be loaded. Please refresh the page, or visit the YouTube channel.');$('#results-count').textContent='Catalogue unavailable';}
}
for(const button of document.querySelectorAll('.filter'))button.onclick=()=>{state.platform=button.dataset.platform;for(const b of document.querySelectorAll('.filter')){const active=b===button;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}render();};
$('#search').addEventListener('input',e=>{state.query=e.target.value;render();});$('#sort').addEventListener('change',e=>{state.sort=e.target.value;render();});$('#reset-filters').onclick=()=>{$('#search').value='';state.query='';$('.filter[data-platform="all"]').click();$('#search').focus();};
for(const id of ['project','privacy']){const dialog=$(`#${id}-dialog`);$(`#${id==='project'?'dialog':id}-close`).onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});dialog.addEventListener('close',()=>document.body.classList.remove('dialog-open'));}
$('#privacy-button').onclick=()=>openDialog($('#privacy-dialog'));
$('#menu-toggle').onclick=()=>{const expanded=$('#menu-toggle').getAttribute('aria-expanded')==='true';$('#menu-toggle').setAttribute('aria-expanded',String(!expanded));$('#menu-toggle').setAttribute('aria-label',expanded?'Open navigation':'Close navigation');$('#navigation').classList.toggle('open',!expanded);};
for(const a of document.querySelectorAll('nav a'))a.addEventListener('click',()=>{$('#navigation').classList.remove('open');$('#menu-toggle').setAttribute('aria-expanded','false');$('#menu-toggle').setAttribute('aria-label','Open navigation');});
start();

