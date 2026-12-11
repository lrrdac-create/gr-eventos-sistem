
/* ================= Relatórios por período (Administrador) ================= */
/* Quanto cada fornecedor e cada pessoa da equipe recebeu, e quando cada cliente contratou e pagou.
   Base: lançamentos do Fluxo de Caixa (inclui os do Centro de Custo dos eventos) e orçamentos fechados. */
let repTab='suppliers',repQ='',repOpen=new Set();
const repPer=()=>Object.assign({mode:'year',year:new Date().getFullYear(),from:'',to:''},S.settings.repPeriod||{});
function repRange(){const p=repPer(),t=today(),y=t.slice(0,4),m=t.slice(0,7);
 if(p.mode==='all')return ['',''];
 if(p.mode==='month')return [m+'-01',m+'-31'];
 if(p.mode==='lastmonth'){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return [k+'-01',k+'-31']}
 if(p.mode==='year')return [p.year+'-01-01',p.year+'-12-31'];
 return [p.from||'',p.to||'']}
const inRange=(d,[a,b])=>{d=String(d||'').slice(0,10);if(!a&&!b)return true;if(!d)return false;return (!a||d>=a)&&(!b||d<=b)};
function repLabel(){const p=repPer();if(p.mode==='all')return 'todo o período';if(p.mode==='month')return MES[new Date().getMonth()].toLowerCase()+' de '+new Date().getFullYear();if(p.mode==='lastmonth'){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return MES[d.getMonth()].toLowerCase()+' de '+d.getFullYear()}if(p.mode==='year')return 'o ano de '+p.year;const [a,b]=repRange();return (a?fdate(a):'o início')+' a '+(b?fdate(b):'hoje')}
const PAID=c=>c.type==='entrada'?c.status==='RECEBIDO':c.status==='pago';

/* agrupa por pessoa/empresa (nome normalizado), ligando ao cadastro quando o nome bate */
function repData(){
 const R=repRange(),byName=L=>{const m={};L.forEach(x=>{const k=norm(x.name);if(k)m[k]=x});return m};
 const T=byName(S.team),F=byName(S.suppliers),C=byName(S.clients);
 const groups={},get=(key,name,reg)=>groups[key]||(groups[key]={key,name,reg,items:[],deals:[],paid:0,open:0,dealt:0,last:''});
 S.cash.forEach(c=>{if(!inRange(c.date,R))return;const nm=String(c.company||'').trim(),k=norm(nm);
  if(c.type==='saida'){
   const isT=!!T[k];if(repTab==='team'&&!isT)return;if(repTab==='suppliers'&&isT)return;if(repTab==='clients')return;
   const g=get(k||'—',isT?T[k].name:F[k]?F[k].name:(nm||'(sem nome)'),isT||!!F[k]);g.items.push(c);
  }else{if(repTab!=='clients')return;const g=get(k||'—',C[k]?C[k].name:(nm||'(sem nome)'),!!C[k]);g.items.push(c)}
 });
 if(repTab==='clients')S.budgets.forEach(b=>{if(b.status!=='FECHADO'||!inRange(b.date,R))return;const nm=String(b.client||'').trim(),k=norm(nm);const g=get(k||'—',C[k]?C[k].name:(nm||'(sem nome)'),!!C[k]);g.deals.push(b)});
 const L=Object.values(groups).map(g=>{g.items.sort((a,b)=>String(b.date).localeCompare(String(a.date)));g.deals.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  g.items.forEach(c=>{const v=num(c.value);if(PAID(c))g.paid+=v;else g.open+=v});g.dealt=g.deals.reduce((s,b)=>s+budgetClosed(b),0);
  g.last=[...g.items.map(c=>c.date),...g.deals.map(b=>b.date)].filter(Boolean).sort().pop()||'';return g});
 const q=norm(repQ);return (q?L.filter(g=>norm(g.name).includes(q)):L).sort((a,b)=>(b.paid+b.open+b.dealt)-(a.paid+a.open+a.dealt));
}
VIEWS.relatorios=v=>{
 if(!isAdmin()){go('dashboard');return}
 const isC=repTab==='clients',L=repData(),p=repPer();
 const tot={paid:L.reduce((s,g)=>s+g.paid,0),open:L.reduce((s,g)=>s+g.open,0),dealt:L.reduce((s,g)=>s+g.dealt,0),deals:L.reduce((s,g)=>s+g.deals.length,0)};
 const ys=[...new Set([new Date().getFullYear(),...S.cash.map(c=>+String(c.date).slice(0,4)).filter(y=>y>2000)])].sort((a,b)=>b-a);
 const pv=p.mode==='year'?'y'+p.year:p.mode;
 const lblPaid=isC?'Recebido':'Pago',lblOpen=isC?'A receber':'A pagar',who={suppliers:'fornecedor',team:'pessoa da equipe',clients:'cliente'}[repTab];
 v.innerHTML=`<div class="row"><h1>Relatórios por período</h1><span class="sp"></span><button class="btn" id="rpcsv">${ic('sheet')} Baixar planilha</button><button class="btn" id="rppr">${ic('print')} Imprimir</button></div>
 <div class="tabs" role="tablist">${[['suppliers','Fornecedores: quanto receberam'],['team','Equipe: quanto recebeu'],['clients','Clientes: quando contrataram']].map(t=>`<button role="tab" data-rt="${t[0]}" class="${t[0]===repTab?'on':''}">${t[1]}</button>`).join('')}</div>
 <div class="row" style="align-items:end;gap:8px">
  <label class="f" style="width:210px"><span>Período</span><select id="rpp">${[['month','Este mês'],['lastmonth','Mês passado'],...ys.map(y=>['y'+y,'Ano de '+y]),['all','Todo o período'],['custom','Escolher datas…']].map(o=>`<option value="${o[0]}" ${o[0]===pv?'selected':''}>${o[1]}</option>`).join('')}</select></label>
  ${p.mode==='custom'?`<label class="f" style="width:170px"><span>De</span><input type="date" id="rpf" value="${esc(p.from)}"></label><label class="f" style="width:170px"><span>Até</span><input type="date" id="rpt" value="${esc(p.to)}"></label>`:''}
  <label class="f sp" style="min-width:200px;max-width:340px"><span>Buscar ${who}</span><input id="rpq" type="search" value="${esc(repQ)}" placeholder="Digite o nome"></label></div>
 <div class="grid g3 kp">${(isC?[['Contratos fechados',tot.deals],['Valor contratado',brl(tot.dealt)],['Recebido',brl(tot.paid)],['A receber',brl(tot.open)]]:[['Pago',brl(tot.paid)],['A pagar',brl(tot.open)],['Total',brl(tot.paid+tot.open)],[isC?'Clientes':repTab==='team'?'Pessoas':'Fornecedores',L.length]]).map(k=>`<div class="card kpi"><span class="l">${k[0]}</span><span class="v">${k[1]}</span></div>`).join('')}</div>
 <p class="muted small" style="margin-top:-6px">Mostrando ${repLabel()}. ${isC?'Contratos = orçamentos fechados (pela data do orçamento); recebido e a receber vêm das entradas do Fluxo de Caixa.':'Valores das saídas do Fluxo de Caixa, incluindo as lançadas no Financeiro dos eventos, pela data do pagamento.'} Clique numa linha para ver o detalhe.</p>
 <div class="card scroll">${L.length?`<table class="stack"><thead><tr><th>Nome</th>${isC?'<th class="num">Contratos</th><th class="num">Contratado</th>':''}<th class="num">${lblPaid}</th><th class="num">${lblOpen}</th>${isC?'':'<th class="num">Total</th>'}<th>${isC?'Último contrato/pagamento':'Último lançamento'}</th></tr></thead><tbody>
 ${L.map(g=>`<tr data-g="${esc(g.key)}" style="cursor:pointer"><td><b>${repOpen.has(g.key)?'▾':'▸'} ${esc(g.name)}</b>${g.reg?'':' <span class="tag" title="Nome não encontrado no cadastro">fora do cadastro</span>'}</td>${isC?`<td class="num">${g.deals.length}</td><td class="num">${brl(g.dealt)}</td>`:''}<td class="num" style="color:var(--ok)">${brl(g.paid)}</td><td class="num" style="${g.open?'color:var(--warn)':''}">${brl(g.open)}</td>${isC?'':`<td class="num"><b>${brl(g.paid+g.open)}</b></td>`}<td class="nw">${fdate(g.last)}</td></tr>
 ${repOpen.has(g.key)?`<tr><td colspan="${isC?6:5}" style="background:#FBF6EF;padding:10px 12px">${repDetail(g,isC)}</td></tr>`:''}`).join('')}
 </tbody></table>`:`<div class="empty">Nada encontrado em ${repLabel()}${repQ?' com essa busca':''}.</div>`}</div>`;
 const redo=()=>VIEWS.relatorios(v),setP=o=>{S.settings.repPeriod=Object.assign(repPer(),o);save('settings');redo()};
 $$('[data-rt]',v).forEach(b=>b.onclick=()=>{repTab=b.dataset.rt;repOpen.clear();redo()});
 $('#rpp').onchange=e=>{const x=e.target.value;if(x.startsWith('y'))setP({mode:'year',year:+x.slice(1)});else setP(x==='custom'&&!repPer().from?{mode:x,from:new Date().getFullYear()+'-01-01',to:today()}:{mode:x})};
 if($('#rpf'))$('#rpf').onchange=e=>setP({from:e.target.value});if($('#rpt'))$('#rpt').onchange=e=>setP({to:e.target.value});
 $('#rpq').oninput=e=>{repQ=e.target.value;const c=e.target.selectionStart;redo();const n=$('#rpq');n.focus();n.setSelectionRange(c,c)};
 $$('[data-g]',v).forEach(r=>r.onclick=()=>{const k=r.dataset.g;repOpen.has(k)?repOpen.delete(k):repOpen.add(k);redo()});
 const rows=()=>{const H=isC?['Cliente','Tipo','Data','Descrição','Valor','Status']:['Nome','Data','Descrição','Evento / centro de custo','Valor','Status'];
  const out=[H];L.forEach(g=>{if(isC)g.deals.forEach(b=>out.push([g.name,'Contrato',fdate(b.date),b.name,budgetClosed(b).toFixed(2).replace('.',','),'FECHADO']));g.items.forEach(c=>out.push(isC?[g.name,'Entrada',fdate(c.date),c.desc,num(c.value).toFixed(2).replace('.',','),c.status]:[g.name,fdate(c.date),c.desc,c.cc||'',num(c.value).toFixed(2).replace('.',','),c.status]))});return out};
 $('#rpcsv').onclick=()=>download(`Relatorio_${{suppliers:'Fornecedores',team:'Equipe',clients:'Clientes'}[repTab]}_${repLabel().replace(/[^\wÀ-ú]+/g,'_')}.csv`,csv(rows()));
 $('#rppr').onclick=()=>printHTML('Relatório '+{suppliers:'Fornecedores',team:'Equipe',clients:'Clientes'}[repTab],`<h1>Relatório · ${{suppliers:'Fornecedores',team:'Equipe',clients:'Clientes'}[repTab]}</h1><p class="muted">Período: ${repLabel()}</p>
  <table><thead><tr><th>Nome</th>${isC?'<th class="num">Contratos</th><th class="num">Contratado</th>':''}<th class="num">${lblPaid}</th><th class="num">${lblOpen}</th>${isC?'':'<th class="num">Total</th>'}</tr></thead><tbody>${L.map(g=>`<tr><td>${esc(g.name)}</td>${isC?`<td class="num">${g.deals.length}</td><td class="num">${brl(g.dealt)}</td>`:''}<td class="num">${brl(g.paid)}</td><td class="num">${brl(g.open)}</td>${isC?'':`<td class="num">${brl(g.paid+g.open)}</td>`}</tr>`).join('')}
  <tr><th>Total</th>${isC?`<th class="num">${tot.deals}</th><th class="num">${brl(tot.dealt)}</th>`:''}<th class="num">${brl(tot.paid)}</th><th class="num">${brl(tot.open)}</th>${isC?'':`<th class="num">${brl(tot.paid+tot.open)}</th>`}</tr></tbody></table>`);
};
function repDetail(g,isC){
 const st=c=>`<span class="tag ${PAID(c)?'ok':'warn'}">${esc(c.status)}</span>`;
 const deals=isC&&g.deals.length?`<b>Contratos fechados</b><table style="margin:4px 0 10px"><thead><tr><th>Data</th><th>Evento / serviço</th><th class="num">Valor</th></tr></thead><tbody>${g.deals.map(b=>`<tr><td class="nw">${fdate(b.date)}</td><td>${esc(b.name||'')}</td><td class="num">${brl(budgetClosed(b))}</td></tr>`).join('')}</tbody></table>`:'';
 const items=g.items.length?`${isC?'<b>Entradas</b>':''}<table style="margin-top:4px"><thead><tr><th>Data</th><th>Descrição</th><th>Evento / centro de custo</th><th class="num">Valor</th><th>Status</th></tr></thead><tbody>${g.items.map(c=>`<tr><td class="nw">${fdate(c.date)}</td><td>${esc(c.desc||'')}</td><td>${c.eventId&&getEv(c.eventId)?`<a href="#evento-${esc(c.eventId)}">${esc(getEv(c.eventId).name)}</a>`:esc(c.cc||'')}</td><td class="num">${brl(c.value)}</td><td>${st(c)}</td></tr>`).join('')}</tbody></table>`:(isC?'<p class="muted small">Sem entradas no Fluxo de Caixa neste período.</p>':'');
 return deals+items;
}
