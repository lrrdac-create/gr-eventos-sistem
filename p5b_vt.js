
/* --- VT · Visita técnica --- */
/* Anotações da visita: o que vai ter no evento, medidas dos espaços, energia, e fotos, vídeos, áudios e documentos
   (cada um com legenda). Tudo vai para a Pasta (ZIP) do evento; não aparece no Resumo. */
const vtNew=()=>({desc:'',spaces:[],power:{},photos:[],videos:[],audios:[],docs:[]});
function vtOf(ev){const v=ev.vt||(ev.vt=vtNew());['spaces','photos','videos','audios','docs'].forEach(k=>{if(!Array.isArray(v[k]))v[k]=[]});if(!v.power)v.power={};return v}
const vtFiles=ev=>{const v=ev.vt;return v?[...(v.photos||[]),...(v.videos||[]),...(v.audios||[]),...(v.docs||[])]:[]};
const MAX_UP=50*1024*1024;
const sizeTxt=n=>!n?'':n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
/* link temporário para tocar vídeo e áudio direto da nuvem, sem baixar o arquivo inteiro antes */
const signedCache={};
async function mediaURL(id){
 if(!id)return '';
 if(Cloud.on&&sb){const c=signedCache[id];if(c&&c.exp>Date.now())return c.url;
  const r=await sb.storage.from('files').createSignedUrl(id,3600);
  if(!r.error&&r.data){signedCache[id]={url:r.data.signedUrl,exp:Date.now()+3300e3};return r.data.signedUrl}}
 return fileURL(id);
}
const VT_KIND={
 photos:{t:'Fotos',one:'foto',accept:'image/*',ph:'O que é esta foto? (ex.: entrada do salão, onde fica o palco)'},
 videos:{t:'Vídeos (com áudio)',one:'vídeo',accept:'video/*',ph:'O que mostra este vídeo?'},
 audios:{t:'Áudios',one:'áudio',accept:'audio/*',ph:'Sobre o que é este áudio?'},
 docs:{t:'Documentos e plantas',one:'documento',accept:'',ph:'O que é este documento? (ex.: planta baixa do térreo)'}
};
const POWER_TYPES=['','110V (monofásico)','220V (monofásico)','110V e 220V','220V trifásico','380V trifásico','Não tem energia no local'];
const POWER_SRC=['','Quadro de energia do local','Gerador','Quadro e gerador'];
let vtRec=null;

TAB.vt=async(t,ev,redraw)=>{
 const V=vtOf(ev);
 const urls={};await Promise.all(['photos','videos','audios'].flatMap(k=>V[k].map(async f=>urls[f.fileId]=await mediaURL(f.fileId))));
 const P=V.power;
 const area=s=>{const w=num(s.width),l=num(s.length);return w&&l?(w*l).toLocaleString('pt-BR',{maximumFractionDigits:2})+' m²':''};
 const media=k=>{const K=VT_KIND[k],L=V[k];
  const item=f=>{const u=urls[f.fileId]||'';
   const frame='width:100%;aspect-ratio:16/9;object-fit:contain;background:#1C1713;display:block';
   const view=k==='photos'?`<a href="${u}" target="_blank" rel="noopener" title="Abrir a foto inteira"><img src="${u}" alt="${esc(f.caption||'Foto da visita')}" loading="lazy" style="${frame}"></a>`
    :k==='videos'?`<video src="${u}" controls preload="metadata" playsinline style="${frame}"></video>`
    :k==='audios'?`<audio src="${u}" controls preload="none" style="width:100%"></audio>`
    :`<div class="row" style="gap:8px;padding:12px;flex-wrap:nowrap">${ic('file')}<b style="overflow-wrap:anywhere">${esc(f.name)}</b></div>`;
   return `<figure data-k="${k}" data-id="${f.fileId}" style="margin:0;background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden">${view}
    <figcaption style="padding:8px;display:grid;gap:6px"><textarea data-cap rows="2" placeholder="${esc(K.ph)}" aria-label="Legenda" style="min-height:58px;font-size:14px;padding:6px 8px">${esc(f.caption||'')}</textarea>
    <div class="row" style="gap:4px;flex-wrap:nowrap"><span class="muted small sp" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${k==='docs'?'':esc(f.name||'')} ${sizeTxt(f.size)}</span><button class="ib" data-dl aria-label="Baixar">${ic('dl')}</button><button class="ib" data-rm aria-label="Excluir ${K.one}">${ic('trash')}</button></div></figcaption></figure>`};
  return `<section class="card grid" style="gap:10px"><div class="row"><h3>${K.t} <span class="tag">${L.length}</span></h3><span class="sp"></span>
   ${k==='audios'?`<button class="btn sm" type="button" id="vtrec">${ic('chat')} Gravar áudio agora</button>`:''}
   <label class="btn sm pri" style="cursor:pointer">${ic('upload')} ${k==='photos'?'Tirar ou enviar fotos':k==='videos'?'Gravar ou enviar vídeo':k==='audios'?'Enviar áudio':'Enviar documentos'}<input type="file" data-up="${k}" ${K.accept?`accept="${K.accept}"`:''} multiple style="display:none"></label></div>
   <p class="small" data-st="${k}" style="margin:0;color:var(--or2);font-weight:700" role="status"></p>
   ${L.length?`<div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(${k==='videos'?'280px':k==='audios'||k==='docs'?'260px':'200px'},1fr))">${L.map(item).join('')}</div>`:`<p class="muted small" style="margin:0">Nenhum${k==='photos'?'a foto':' '+K.one} ainda.${k==='videos'?' Limite de 50 MB por vídeo (cerca de 1 minuto em 1080p).':''}</p>`}
  </section>`};
 t.innerHTML=`<div class="grid" style="gap:14px">
 <p class="muted small" style="margin:0">Tudo desta aba vai para a <b>Pasta</b> do evento (pasta "13 Visita Técnica"). Não aparece no Resumo. Salva sozinho ao sair de cada campo.</p>
 <section class="card grid"><h3>O que vai ter no evento</h3>
  <textarea id="vtdesc" style="min-height:160px" placeholder="Ex.: palco 8x4 no fundo do salão, 300 cadeiras em auditório, 2 telões laterais, coffee break na varanda…">${esc(V.desc||'')}</textarea></section>
 <section class="card grid"><div class="row"><h3>Medidas dos espaços</h3><span class="sp"></span><button class="btn sm pri" type="button" id="vtsp">${ic('plus')} Adicionar espaço</button></div>
  ${V.spaces.length?`<div class="scroll"><table class="stack"><thead><tr><th>Espaço</th><th>Altura (m)</th><th>Largura (m)</th><th>Comprimento (m)</th><th>Área</th><th>Observação</th><th></th></tr></thead><tbody>
  ${V.spaces.map(s=>`<tr data-sp="${s.id}"><td><input data-f="name" value="${esc(s.name||'')}" placeholder="Ex.: Salão principal" style="min-height:38px;padding:6px 8px;min-width:150px"></td>${['height','width','length'].map(f=>`<td><input data-f="${f}" value="${esc(s[f]||'')}" inputmode="decimal" placeholder="0,00" style="min-height:38px;padding:6px 8px;width:96px"></td>`).join('')}<td class="nw" data-area>${area(s)}</td><td><input data-f="notes" value="${esc(s.notes||'')}" placeholder="Pé-direito, pilares, portas…" style="min-height:38px;padding:6px 8px;min-width:160px"></td><td class="num"><button class="ib" data-sprm aria-label="Excluir espaço">${ic('trash')}</button></td></tr>`).join('')}
  </tbody></table></div>`:'<p class="muted small" style="margin:0">Nenhum espaço medido ainda. Adicione cada ambiente (salão, palco, foyer, área externa…).</p>'}</section>
 <section class="card grid"><h3>Energia</h3>
  <div class="grid g2">${sel('Qual é a energia','ptype',POWER_TYPES.map(x=>[x,x||'Escolha']),P.type||'')}${sel('De onde vem','psrc',POWER_SRC.map(x=>[x,x||'Escolha']),P.source||'')}</div>
  <div class="grid g2">${fld('Distância até o quadro ou gerador (m)','pdist',P.distance||'','text','inputmode="decimal" placeholder="Ex.: 35"')}${fld('Potência disponível','pkva',P.power||'','text','placeholder="Ex.: 30 kVA, disjuntor de 63 A"')}</div>
  ${txa('Observações da energia','pnotes',P.notes||'')}</section>
 ${media('photos')}${media('videos')}${media('audios')}${media('docs')}
 <div class="card row" style="position:sticky;bottom:10px;z-index:5;box-shadow:0 6px 22px rgba(0,0,0,.14);border:1px solid var(--line)"><span class="muted small sp" id="vtsaved">${V.savedAt?'Última vez salva: '+new Date(V.savedAt).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'Os campos já salvam sozinhos; use o botão para garantir.'}</span><button class="btn pri" type="button" id="vtsave">${ic('check')} Salvar VT</button></div></div>`;
 /* Salvar tudo de uma vez (pega o que estiver digitado, mesmo sem sair do campo) */
 $('#vtsave').onclick=()=>{
  V.desc=$('#vtdesc').value;
  Object.entries({ptype:'type',psrc:'source',pdist:'distance',pkva:'power',pnotes:'notes'}).forEach(([n,k])=>{P[k]=t.querySelector(`[name=${n}]`).value});
  $$('[data-sp]',t).forEach(tr=>{const s=V.spaces.find(x=>x.id===tr.dataset.sp);if(s)$$('[data-f]',tr).forEach(i=>s[i.dataset.f]=i.value.trim())});
  $$('[data-cap]',t).forEach(i=>{const fg=i.closest('figure'),x=V[fg.dataset.k].find(y=>y.fileId===fg.dataset.id);if(x)x.caption=i.value.trim()});
  V.savedAt=Date.now();saveEv();
  $('#vtsaved').textContent='Salvo agora: '+new Date(V.savedAt).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  toast('Visita técnica salva.')};
 /* textos */
 $('#vtdesc').onchange=e=>{V.desc=e.target.value;saveEv()};
 const pmap={ptype:'type',psrc:'source',pdist:'distance',pkva:'power',pnotes:'notes'};
 Object.entries(pmap).forEach(([n,k])=>{const el=t.querySelector(`[name=${n}]`);el.onchange=()=>{P[k]=el.value;saveEv()}});
 /* espaços */
 $('#vtsp').onclick=()=>{V.spaces.push({id:uid(),name:'',height:'',width:'',length:'',notes:''});saveEv();redraw();setTimeout(()=>{const r=t.querySelectorAll('[data-sp] [data-f=name]');r.length&&r[r.length-1].focus()},30)};
 $$('[data-sp]',t).forEach(tr=>{const s=V.spaces.find(x=>x.id===tr.dataset.sp);
  $$('[data-f]',tr).forEach(i=>{i.onchange=()=>{s[i.dataset.f]=i.value.trim();saveEv();tr.querySelector('[data-area]').textContent=area(s)}});
  tr.querySelector('[data-sprm]').onclick=async()=>{if(!await ask(`Excluir o espaço "${s.name||'sem nome'}"?`,{ok:'Excluir'}))return;V.spaces=V.spaces.filter(x=>x!==s);saveEv();redraw()}});
 /* legendas, baixar e excluir */
 const fOf=el=>{const fg=el.closest('figure');return {k:fg.dataset.k,f:V[fg.dataset.k].find(x=>x.fileId===fg.dataset.id)}};
 $$('[data-cap]',t).forEach(i=>i.onchange=()=>{fOf(i).f.caption=i.value.trim();saveEv()});
 $$('[data-dl]',t).forEach(b=>b.onclick=async()=>{const {f}=fOf(b);b.disabled=true;const bl=await Store.getFile(f.fileId);b.disabled=false;if(bl)download(f.name||'arquivo',bl);else toast('Não foi possível baixar.')});
 $$('[data-rm]',t).forEach(b=>b.onclick=async()=>{const {k,f}=fOf(b);if(!await ask(`Excluir ${VT_KIND[k].one==='foto'?'esta foto':'este '+VT_KIND[k].one}${f.caption?` ("${f.caption.slice(0,40)}")`:''}?`,{ok:'Excluir'}))return;await Store.delFile(f.fileId);V[k]=V[k].filter(x=>x!==f);saveEv();redraw()});
 /* envio */
 const upload=async(k,files)=>{const st=t.querySelector(`[data-st="${k}"]`),big=[],fail=[];let n=0;
  for(const [i,f0] of files.entries()){st.textContent=`Enviando ${i+1} de ${files.length}: ${f0.name||VT_KIND[k].one}…`;
   let f=f0,name=f0.name||('audio_'+Date.now()+'.webm');
   if(k==='photos'&&f0.size>600*1024){try{f=await prepPhoto(f0,2000);name=name.replace(/\.\w+$/,'')+'.jpg'}catch(e){f=f0}}
   if(f.size>MAX_UP){big.push(`${name} (${sizeTxt(f.size)})`);continue}
   const id=await Store.putFile(f,name);if(!id){fail.push(name);continue}
   V[k].push({fileId:id,name,type:f.type||f0.type||'',size:f.size,caption:'',at:Date.now()});n++;saveEv()}
  redraw();const st2=t.querySelector(`[data-st="${k}"]`);
  const msg=[n?`${n} enviado(s).`:'',big.length?`Grande demais (limite de 50 MB por arquivo): ${big.join(', ')}.${k==='videos'?' Grave vídeos mais curtos ou em qualidade menor (no iPhone: Ajustes › Câmera › Gravar Vídeo › 720p).':''}`:'',fail.length?`Não enviados${Cloud.lastErr?' ('+Cloud.lastErr+')':''}: ${fail.join(', ')}.`:''].filter(Boolean).join(' ');
  if(st2){st2.textContent=msg;st2.style.color=big.length||fail.length?'var(--bad)':'var(--ok)'}};
 $$('[data-up]',t).forEach(inp=>inp.onchange=()=>{const fs=[...inp.files];inp.value='';if(fs.length)upload(inp.dataset.up,fs)});
 /* gravar áudio pelo microfone */
 const rb=$('#vtrec');
 if(rb){if(!(navigator.mediaDevices&&window.MediaRecorder))rb.style.display='none';
  rb.onclick=async()=>{
   if(vtRec){vtRec.stop();return}
   let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){toast('Sem acesso ao microfone. Libere o microfone para este site no navegador.');return}
   const mime=['audio/webm','audio/mp4','audio/ogg'].find(x=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(x))||'';
   const rec=new MediaRecorder(stream,mime?{mimeType:mime}:{}),chunks=[],t0=Date.now();vtRec=rec;
   const tick=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);rb.innerHTML=`⏹ Parar e salvar · ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`},500);
   rb.classList.add('pri');rb.innerHTML='⏹ Parar e salvar · 0:00';
   rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
   rec.onstop=async()=>{clearInterval(tick);stream.getTracks().forEach(x=>x.stop());vtRec=null;
    const type=rec.mimeType||mime||'audio/webm',ext=/mp4/.test(type)?'m4a':/ogg/.test(type)?'ogg':'webm';
    const d=new Date(),blob=new Blob(chunks,{type});
    if(!blob.size){toast('Nada foi gravado.');redraw();return}
    const name=`Audio VT ${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}h${String(d.getMinutes()).padStart(2,'0')}.${ext}`;
    upload('audios',[new File([blob],name,{type})])};
   rec.start(1000)}}
};

/* Pasta (ZIP): "13 Visita Técnica" */
async function vtZip(folder,ev,addFile,uniq,safe){
 const V=ev.vt;if(!V)return;
 const has=V.desc||V.spaces.length||Object.values(V.power||{}).some(Boolean)||vtFiles(ev).length;
 if(!has){folder.file('LEIA.txt','Visita técnica ainda não preenchida.');return}
 const P=V.power||{},area=s=>{const w=num(s.width),l=num(s.length);return w&&l?(w*l).toLocaleString('pt-BR',{maximumFractionDigits:2})+' m²':''};
 folder.file('visita_tecnica.txt',[`VISITA TÉCNICA · ${ev.name}`,'','O QUE VAI TER NO EVENTO',V.desc||'—','','MEDIDAS DOS ESPAÇOS',
  ...(V.spaces.length?V.spaces.map(s=>`- ${s.name||'(sem nome)'}: altura ${s.height||'—'} m · largura ${s.width||'—'} m · comprimento ${s.length||'—'} m${area(s)?' · área '+area(s):''}${s.notes?' · '+s.notes:''}`):['—']),
  '','ENERGIA',`Energia: ${P.type||'—'}`,`De onde vem: ${P.source||'—'}`,`Distância até o quadro ou gerador: ${P.distance?P.distance+' m':'—'}`,`Potência disponível: ${P.power||'—'}`,`Observações: ${P.notes||'—'}`].join('\r\n'));
 if(V.spaces.length)folder.file('medidas.csv',csv([['Espaço','Altura (m)','Largura (m)','Comprimento (m)','Área (m²)','Observação'],...V.spaces.map(s=>[s.name,s.height,s.width,s.length,area(s).replace(' m²',''),s.notes])]));
 const sub={photos:'Fotos',videos:'Vídeos',audios:'Áudios',docs:'Documentos e plantas'};
 for(const k of Object.keys(sub)){const L=V[k]||[];if(!L.length)continue;const fo=folder.folder(sub[k]),u=uniq(),names=[];
  for(const [i,f] of L.entries()){const ext=(String(f.name||'').match(/\.\w+$/)||[''])[0];
   const nm=u(String(i+1).padStart(2,'0')+' - '+(f.caption?safe(f.caption).slice(0,60)+ext:safe(f.name||'arquivo')));names.push(`${nm}: ${f.caption||''}`);await addFile(fo,nm,f.fileId)}
  fo.file('legendas.txt',names.join('\r\n'))}
}
