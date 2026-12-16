(function(){
'use strict';
const allowed=new Set(['P','STRONG','B','EM','I','U','UL','OL','LI','H3','H4','BLOCKQUOTE','CITE','A','TABLE','THEAD','TBODY','TR','TH','TD','DIV','SPAN','BR','HR']);
function clean(html){
 const doc=new DOMParser().parseFromString('<div>'+String(html||'')+'</div>','text/html');
 const root=doc.body.firstElementChild;
 function copy(node){
  if(node.nodeType===3)return document.createTextNode(node.nodeValue);
  if(node.nodeType!==1)return document.createDocumentFragment();
  const tag=node.tagName;
  if(!allowed.has(tag)){const f=document.createDocumentFragment();node.childNodes.forEach(n=>f.append(copy(n)));return f;}
  const el=document.createElement(tag.toLowerCase());
  for(const a of [...node.attributes]){
   if(a.name==='class'&&/^(bio-table-wrap|bio-table|bio-link|external-list)$/.test(a.value))el.setAttribute('class',a.value);
   if(a.name==='id'&&/^[a-z0-9][a-z0-9_-]*$/i.test(a.value))el.setAttribute('id',a.value);
   if(a.name==='colspan'||a.name==='rowspan')el.setAttribute(a.name,a.value);
   if(a.name==='href'&&/^(https?:\/\/|mailto:|tel:|#|\.?\.?\/)/i.test(a.value))el.setAttribute('href',a.value);
   if(a.name==='target'&&a.value==='_blank')el.setAttribute('target','_blank');
  }
  if(el.tagName==='A'&&el.target==='_blank')el.setAttribute('rel','noopener noreferrer');
  node.childNodes.forEach(n=>el.append(copy(n)));
  return el;
 }
 const out=document.createElement('div');root.childNodes.forEach(n=>out.append(copy(n)));return out.innerHTML;
}
function slug(s){return String(s||'section').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'section';}
function makeSection(id,title,iconHtml,bodyHtml){
 const sec=document.createElement('section');sec.className='wiki-chapter';sec.id=id;
 const icon=document.createElement('div');icon.className='chapter-icon';icon.innerHTML=iconHtml||'';
 const body=document.createElement('div');body.className='chapter-body';
 const h=document.createElement('h2');h.textContent=title||'Untitled section';body.append(h);
 const content=document.createElement('div');content.className='bio-managed-content';content.innerHTML=clean(bodyHtml);
 content.querySelectorAll('h3,h4').forEach((el,i)=>{if(!el.id)el.id=id+'-'+slug(el.textContent)+'-'+(i+1);});
 body.append(content);sec.append(icon,body);return sec;
}
function render(data){
 const article=document.querySelector('.wiki-article'),toc=document.querySelector('.wiki-toc .toc-list'),inf=document.querySelector('.wiki-infobox');
 if(!article||!toc||!inf)throw Error('Biography page layout could not be found.');
 const oldIntro=article.querySelector('.wiki-intro');
 const intro=document.createElement('div');intro.id='overview';intro.className='wiki-intro';
 const small=document.createElement('small');small.textContent=data.intro.eyebrow||'BIOGRAPHY';
 const h1=document.createElement('h1');h1.append(document.createTextNode(data.intro.title||'Biography'));const dot=document.createElement('span');dot.textContent='.';h1.append(dot);
 const deck=document.createElement('p');deck.className='wiki-deck';deck.textContent=data.intro.deck||'';
 const introBody=document.createElement('div');introBody.className='bio-intro-content';introBody.innerHTML=clean(data.intro.bodyHtml);
 intro.append(small,h1,deck,introBody);
 article.replaceChildren(intro);
 const tocItems=[{id:'overview',title:'Overview',sub:[]}];
 (data.sections||[]).forEach(s=>{
  const sec=makeSection(s.id,s.title,s.iconHtml,s.bodyHtml);article.append(sec);
  const subs=[...sec.querySelectorAll('.chapter-body h3,.chapter-body h4')].map(x=>({id:x.id,title:x.textContent}));
  tocItems.push({id:s.id,title:s.title,sub:subs});
 });
 const ref=data.references||{};
 const refSec=makeSection('references',ref.title||'References',ref.iconHtml,ref.noteHtml);
 const refBody=refSec.querySelector('.bio-managed-content');
 if((ref.items||[]).length){
  const list=document.createElement('ol');list.className='bio-reference-list';
  ref.items.forEach((r,i)=>{
   const li=document.createElement('li');li.id='reference-'+(i+1);
   const title=String(r.title||'Untitled reference');
   if(/^https?:\/\//i.test(r.url||'')){
    const a=document.createElement('a');a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='"'+title+'"';li.append(a);
    const ext=document.createElement('span');ext.className='ref-external';ext.setAttribute('aria-hidden','true');ext.textContent=' ↗';li.append(ext);
   }else li.append(document.createTextNode(title));
   if(r.publisher){const pub=document.createElement('cite');pub.textContent=r.publisher;li.append(document.createTextNode('. '),pub);}
   if(r.note)li.append(document.createTextNode('. '+r.note));
   list.append(li);
  });
  refBody.append(list);
 }
 article.append(refSec);
 const linkData=data.links||{};const ul=document.createElement('ul');ul.className='external-list';
 (linkData.items||[]).forEach(l=>{const li=document.createElement('li');const a=document.createElement('a');a.href=l.url||'#';a.textContent=(l.label||'External link')+' ↗';a.target='_blank';a.rel='noopener noreferrer';li.append(a);ul.append(li);});
 article.append(makeSection('links',linkData.title||'External links',linkData.iconHtml,ul.outerHTML));
 toc.replaceChildren();
 tocItems.push({id:'references',title:ref.title||'References and source notes',sub:[]},{id:'links',title:linkData.title||'External links',sub:[]});
 tocItems.forEach((item,i)=>{
  const a=document.createElement('a');a.className='toc-link'+(i===0?' active':'');a.href='#'+item.id;
  const num=document.createElement('span');num.textContent=String(i+1).padStart(2,'0');a.append(num,document.createTextNode(' '+item.title));toc.append(a);
  if(item.sub.length){const sub=document.createElement('div');sub.className='toc-sub';sub.hidden=true;item.sub.forEach(x=>{const sa=document.createElement('a');sa.href='#'+x.id;sa.textContent=x.title;sub.append(sa);});toc.append(sub);a.addEventListener('click',()=>{sub.hidden=!sub.hidden;});}
  a.addEventListener('click',()=>{toc.querySelectorAll('.toc-link').forEach(x=>x.classList.remove('active'));a.classList.add('active');});
 });
 const name=data.profile?.name||'Seth Kikora Doson';inf.querySelector('.wiki-panel-heading').textContent=name;
 const image=inf.querySelector('.wiki-portrait img');if(image){image.src=data.profile.portrait||'seth-portrait.webp';image.alt=data.profile.portraitAlt||name;}
 const cap=inf.querySelector('figcaption');if(cap)cap.textContent=data.profile.caption||'Professional portrait';
 const dl=inf.querySelector('dl');dl.replaceChildren();
 (data.profile.facts||[]).forEach(f=>{
  const row=document.createElement('div');row.className='fact-row';const dt=document.createElement('dt');const label=document.createElement('span');label.textContent=f.label||'';dt.append(label);
  const dd=document.createElement('dd');if(f.url){const a=document.createElement('a');a.href=f.url;a.textContent=f.value||f.url;dd.append(a);}else dd.textContent=f.value||'';
  row.append(dt,dd);dl.append(row);
 });
}
const style=document.createElement('style');style.textContent='#references .chapter-body{min-width:0}#references .bio-managed-content{font-size:.88em;line-height:1.55;container-type:inline-size}#references .bio-reference-list{columns:2 240px;column-gap:28px;padding-left:25px;margin:12px 0 0}#references .bio-reference-list li{break-inside:avoid;padding:0 0 7px;margin:0;overflow-wrap:anywhere}#references .bio-reference-list a{color:#23568c;text-decoration:none}#references .bio-reference-list a:hover,#references .bio-reference-list a:focus-visible{text-decoration:underline}#references .bio-reference-list cite{font-size:inherit;font-style:italic}#references .ref-external{color:#23568c;font-size:.85em}#references h2{border-bottom:1px solid #d9cbb9;padding-bottom:8px}.wiki-toc .toc-link span{font-size:11px;letter-spacing:.08em;min-width:20px;color:#8b2a1f}.bio-managed-content h3,.bio-managed-content h4{scroll-margin-top:100px}';document.head.append(style);
fetch('biography-data.json?v=1',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Biography data unavailable');return r.json();}).then(render).catch(e=>console.warn('Using the saved biography page while the editable biography data is unavailable.',e));
})();