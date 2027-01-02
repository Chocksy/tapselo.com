import{r as p}from"./validate.DTKHC8TJ.js";import{b as c,r as v,a as h,s as St}from"./page.Bhpwstfy.js";import{e as n,f as u}from"./offers-render.cbyykx6F.js";import{z as At,s as w}from"./browser.gElJkcYv.js";const M=5e4;function K(t){let e=p(t.opening_balance),a=0,i=0,r=-1;const s=t.entries.map((d,m)=>(a=p(a+(d.receipt??0)),i=p(i+(d.payment??0)),e=p(e+(d.receipt??0)-(d.payment??0)),e<0&&r<0&&(r=m),e)),l=[],o=e>M;return o&&l.push(`Soldul final (${c(e)} lei) depășește plafonul de casă de ${c(M)} lei. Depune diferența la bancă în cel mult două zile lucrătoare.`),r>=0&&l.push(`Soldul devine negativ după înregistrarea ${r+1}. Casa nu poate avea sold negativ; verifică sumele.`),{balances:s,total_receipts:a,total_payments:i,closing_balance:e,over_limit:o,negative_at:r,warnings:l}}function Ct(t,e,a={}){const i=K(t),r=t.entries.map((l,o)=>`<tr>
<td class="ctr">${o+1}</td>
<td>${n(l.doc)}</td>
<td class="ctr">${n(l.annexes??"")}</td>
<td>${n(l.description)}</td>
<td class="num">${l.receipt?n(c(l.receipt)):""}</td>
<td class="num">${l.payment?n(c(l.payment)):""}</td>
<td class="num">${n(c(i.balances[o]))}</td>
</tr>`).join(`
`),s=`<h1 class="doc-title">Registrul de casă</h1>
<div class="doc-meta">
<span><b>Unitatea:</b> ${n(t.company)}</span>
<span><b>Contul:</b> 5311 Casa în lei</span>
<span><b>Data:</b> ${n(u(t.date)??t.date)}</span>
<span><b>Valori în lei</b></span>
</div>
<table class="doc">
<thead><tr><th>Nr. crt.</th><th>Nr. act casă</th><th>Nr. anexe</th><th>Explicații</th><th>Încasări</th><th>Plăți</th><th>Sold</th></tr></thead>
<tbody>
<tr><td></td><td></td><td></td><td><b>Report/Sold ziua precedentă</b></td><td></td><td></td><td class="num"><b>${c(t.opening_balance)}</b></td></tr>
${r}
</tbody>
<tfoot>
<tr><td colspan="4">TOTAL</td><td class="num">${c(i.total_receipts)}</td><td class="num">${c(i.total_payments)}</td><td></td></tr>
<tr><td colspan="4">Sold final</td><td></td><td></td><td class="num">${c(i.closing_balance)}</td></tr>
</tfoot>
</table>
${i.warnings.map(l=>`<p class="warn">${n(l)}</p>`).join(`
`)}
<div class="signs">
<div>Casier<span>Nume, prenume, semnătura</span></div>
<div>Compartiment financiar-contabil<span>Nume, prenume, semnătura</span></div>
</div>`;return v({kind:"cashbook",title:`Registrul de casă ${u(t.date)??t.date}`,expiresAt:e.expires_at,body:s,local:a.local})}const ga={transfer:"Fără factură",gratuit:"Fără factură",prelucrare:"Pentru prelucrare la terți"},Pt={A4:14,A5:6};function Z(t){return t.unit_price===void 0||t.unit_price===null?null:p(t.quantity*t.unit_price)}function Dt(t){let e=0;for(const a of t){const i=Z(a);if(i===null)return null;e+=i}return t.length?p(e):null}const It=`
.aviz .parties{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin:0 0 4mm;font-size:9pt}
.aviz .party p{margin:0 0 1mm}
.aviz .party .who{font-size:10pt}
.aviz .title-box{margin:0 auto 3mm;padding:2mm 6mm;border:1px solid #000;width:max-content;min-width:70mm;font-size:9.5pt}
.aviz .title-box p{margin:1mm 0}
.aviz .mention{margin:0 0 3mm;text-align:center;font-size:10pt;font-weight:700}
.aviz table.lines td{height:6mm}
.aviz table.lines .crt{width:8%}
.aviz table.lines .um{width:8%}
.aviz table.lines th.idx{font-weight:400;background:#fff}
.aviz table.foot{margin-top:0;border-top:0}
.aviz table.foot td{vertical-align:top;font-size:8.5pt}
.aviz table.foot .sig{width:26%}
.aviz table.foot .exp{width:40%;line-height:1.6}
.aviz table.foot .exp p{margin:0}
.aviz table.foot .tot{font-weight:700;text-align:center;vertical-align:middle;width:12%}
.aviz table.foot .num.tot{width:22%;text-align:right}
.aviz table.foot .recv{height:24mm}
.aviz .dots{display:inline-block;min-width:18mm;border-bottom:1px dotted #000;height:1em;vertical-align:bottom}
.aviz .dots.l{min-width:34mm}
.aviz .party .dots{min-width:40mm}
.sheet.a5{max-width:148mm;padding:8mm}
.sheet.a5 h1.doc-title{font-size:12pt}
.sheet.a5 .aviz .parties{font-size:7.5pt;gap:4mm}
.sheet.a5 .aviz .party .who{font-size:8pt}
.sheet.a5 .aviz table.doc{font-size:7.5pt}
.sheet.a5 .aviz table.foot td{font-size:7pt}
.sheet.a5 .aviz table.lines td{height:5mm}
.sheet.a5 .aviz .title-box{font-size:8pt;min-width:56mm}
.sheet.a5 .aviz .party .dots{min-width:22mm}
.sheet.a5 .aviz .dots{min-width:10mm}
.sheet.a5 .aviz .dots.l{min-width:22mm}
.sheet.a5 .aviz .mention{font-size:8.5pt;margin-bottom:2mm}
.sheet.a5 .aviz .note{font-size:7pt;margin-top:2mm}
.sheet.a5 .aviz table.foot .exp{line-height:1.45}
.sheet.a5 .aviz table.foot .recv{height:16mm}
.sheet.a5 .aviz .parties p{margin-bottom:.6mm}
`;function y(t,e,a=""){const i=(t??"").trim();return e||!i?`<span class="dots${a?` ${a}`:""}"></span>`:n(i)}function U(t,e,a){const i=!a&&e.share_capital?.trim()?`<p>Capital social: ${n(e.share_capital.trim())}</p>`:"";return`<div class="party">
<p class="who"><b>${t}:</b> ${y(e.name,a)}</p>
<p class="muted">(denumirea, forma juridică)</p>
<p>Nr. de înmatriculare în Registrul comerțului/anul: ${y(e.trade_register,a)}</p>
<p>Cod de identificare fiscală: ${y(e.tax_id,a)}</p>
${i}<p>Sediul (localitatea, str., nr.): ${y(e.address,a)}</p>
<p>Județul: ${y(e.county,a)}</p>
</div>`}function Nt(t,e,a){return`<table class="doc lines">
<thead>
<tr><th class="crt">Nr. crt.</th><th>Specificația (produse, ambalaje etc.)</th><th class="um">U/M</th><th>Cantitatea livrată</th><th>Prețul unitar (fără TVA) - lei -</th><th>Valoarea - lei -</th></tr>
<tr><th class="idx">0</th><th class="idx">1</th><th class="idx">2</th><th class="idx">3</th><th class="idx">4</th><th class="idx">5</th></tr>
</thead>
<tbody>
${e?Array.from({length:a},()=>"<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>").join(`
`):t.lines.map((r,s)=>{const l=Z(r);return`<tr>
<td class="ctr">${s+1}</td>
<td>${n(r.name)}</td>
<td class="ctr">${n(r.unit)}</td>
<td class="num">${n(h(r.quantity))}</td>
<td class="num">${r.unit_price===void 0||r.unit_price===null?"":n(c(r.unit_price))}</td>
<td class="num">${l===null?"":n(c(l))}</td>
</tr>`}).join(`
`)}
</tbody>
</table>`}function Et(t,e){const a=e?null:Dt(t.lines),i=e||!t.dispatch_date?"":u(t.dispatch_date)??t.dispatch_date;return`<table class="doc foot">
<tbody>
<tr>
<td class="sig" rowspan="2"><b>Semnătura reprezentant furnizor</b></td>
<td class="exp" rowspan="2">
<p><b>Date privind expediția</b></p>
<p>Numele delegatului: ${y(t.delegate_name,e,"l")}</p>
<p>Cartea de identitate seria ${y(t.delegate_id_series,e)} nr. ${y(t.delegate_id_number,e)}</p>
<p>eliberat/ă ${y(t.delegate_id_issuer,e,"l")}</p>
<p>Mijlocul de transport ${y(t.vehicle,e)} nr. ${y(t.vehicle_number,e)}</p>
<p>Expedierea s-a efectuat în prezența noastră la data de ${y(i,e)} ora ${y(t.dispatch_time,e)}</p>
<p>Semnăturile <span class="dots l"></span></p>
</td>
<td class="tot">TOTAL</td>
<td class="num tot">${a===null?"":n(c(a))}</td>
</tr>
<tr><td class="recv" colspan="2"><b>Semnătura de primire</b></td></tr>
</tbody>
</table>`}function Rt(t,e,a={}){const i=a.pageSize??"A4",r=a.blank??!1,s=r||!t.date?"":u(t.date)??t.date,l=r?'<p class="mention">Mențiune: <span class="dots l"></span></p>':t.mention?.trim()?`<p class="mention">${n(t.mention.trim())}</p>`:"",o=!r&&t.lines.length>0&&t.lines.every(m=>m.unit_price===void 0||m.unit_price===null)?'<p class="note muted">Prețul unitar și valoarea nu sunt înscrise pe aviz; se regăsesc în alt document justificativ.</p>':"",d=`<div class="aviz">
<div class="parties">
${U("Furnizor",t.supplier,r)}
${U("Cumpărător",t.buyer,r)}
</div>
<h1 class="doc-title">Aviz de însoțire a mărfii</h1>
<div class="title-box">
<p><b>Nr.</b> ${y(t.doc_number,r)}</p>
<p><b>Data</b> (ziua, luna, anul) ${y(s,r)}</p>
</div>
${l}
${Nt(t,r,Pt[i])}
${Et(t,r)}
${o}
<p class="note muted">Cod formular 14-3-6A (OMFP nr. 2.634/2015, Anexa nr. 3)</p>
</div>`;return v({kind:"aviz",title:r?"Aviz de însoțire a mărfii (model necompletat)":`Aviz de însoțire a mărfii nr. ${t.doc_number}`,expiresAt:e.expires_at,body:d,css:It,margin:i==="A5"?"8mm":"10mm",pageSize:i,sheetClass:i==="A5"?"a5":void 0,local:a.local})}const J=["","una","două","trei","patru","cinci","șase","șapte","opt","nouă"],Tt=["zece","unsprezece","doisprezece","treisprezece","paisprezece","cincisprezece","șaisprezece","șaptesprezece","optsprezece","nouăsprezece"],V=["","zece","douăzeci","treizeci","patruzeci","cincizeci","șaizeci","șaptezeci","optzeci","nouăzeci"];function Q(t,e){if(t===0)return"";const a=J;if(t<10)return a[t];if(t<20)return Tt[t-10];const i=Math.floor(t/10),r=t%10;return r?`${V[i]} și ${a[r]}`:V[i]}function q(t,e){if(t===0)return"";const a=Math.floor(t/100),i=t%100;let r="";a===1?r="o sută":a>1&&(r=`${J[a]} sute`);const s=Q(i);if(!r)return s;if(!s)return r;const l=i>0&&i<20?" și ":" ";return`${r}${l}${s}`}function Y(t){if(!Number.isFinite(t)||t<0||!Number.isInteger(t))throw new RangeError("integerInRomanianWords expects a non-negative integer");if(t===0)return"zero";const e=[];let a=t;const i=Math.floor(a/1e6);a%=1e6,i&&(i===1?e.push("un milion"):e.push(`${Y(i)} milioane`));const r=Math.floor(a/1e3);a%=1e3,r&&(r===1?e.push("o mie"):e.push(`${q(r)} mii`));const s=q(a);return s&&e.push(s),e.join(" ")}function Lt(t){return t===1?"un leu":"lei"}function Ot(t){if(t===0)return"";const e=Q(t);return t===1?"un ban":`${e} bani`}function jt(t){if(!Number.isFinite(t))throw new RangeError("amount must be finite");const e=Math.round(t*100)/100;if(e<0)throw new RangeError("amount must be non-negative");const a=Math.floor(e),i=Math.round((e-a)*100),r=a===0?"zero":Y(a),s=a===1?"un leu":`${r} ${Lt(a)}`.trim(),l=Ot(i);return l?a===0?l:`${s} și ${l}`:s}function H(){return`
.cash-order .dir-row{text-align:center;font-size:11pt}
.cash-order .lbl,.cashier .lbl{width:28%;font-weight:700;background:#f8fafc}
.cash-order-back{margin-top:8mm;break-before:page}
.back-title{font-size:11pt;margin:0 0 3mm;text-align:center}
table.cashier{margin-top:8mm}
.sig-line{min-height:10mm}
.sheet.a5{max-width:148mm;padding:8mm}
.sheet.a5 h1.doc-title{font-size:12pt}
.sheet.a5 table.doc{font-size:8pt}
`}const Ft=`
.blank .doc-meta{justify-content:flex-start}
.blank-line{display:inline-block;min-width:60mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.blank-line.s{min-width:22mm}
.blank-line.m{min-width:40mm}
.blank .cash-order td,.blank .cashier td,.blank .back td{height:9mm}
.blank .cash-order td.tall{height:16mm}
.blank .cash-order .dir-row{height:auto;padding:2mm}
.blank .dir-row .dir-sub{display:block;margin-top:2mm;font-weight:400}
.blank .unit{white-space:nowrap}
.blank .cash-order .lbl{width:22%}
.blank .cash-order td.words{width:36%}
.blank table.signs-table{margin-top:5mm}
.blank table.signs-table th{width:auto}
.blank table.signs-table td{height:16mm}
.blank table.signs-table .side{width:16%;font-weight:700;background:#f8fafc;text-align:center}
.blank .back .lbl{width:28%;font-weight:700;background:#f8fafc}
.blank .cash-order-back{break-before:auto;margin-top:6mm}
.sheet.a5.blank .cash-order-back{break-before:page}
.sheet.a5.blank .cash-order td,.sheet.a5.blank .cashier td,.sheet.a5.blank .back td{height:7mm}
.sheet.a5.blank .cash-order td.tall,.sheet.a5.blank table.signs-table td{height:11mm}
.sheet.a5.blank .back-title{font-size:9.5pt}
`;function Bt(){return`<h1 class="doc-title">Dispoziție de plată/încasare către casierie</h1>
<p class="doc-code">Cod formular 14-4-4 (OMFP nr. 2.634/2015, Anexa nr. 3)</p>
<div class="doc-meta">
<span><b>Entitatea:</b> <span class="blank-line"></span></span>
</div>
<table class="doc cash-order">
<tbody>
<tr><td colspan="4" class="dir-row"><b>DISPOZIȚIE DE*) <span class="blank-line m"></span> CĂTRE CASIERIE</b><span class="dir-sub">nr. <span class="blank-line s"></span> din <span class="blank-line m"></span></span></td></tr>
<tr>
<td class="lbl">Numele și prenumele</td>
<td colspan="3"></td>
</tr>
<tr>
<td class="lbl">Funcția (calitatea)</td>
<td colspan="3"></td>
</tr>
<tr>
<td class="lbl">Suma (în cifre)</td>
<td class="num unit">lei</td>
<td class="lbl">Suma (în litere)</td>
<td></td>
</tr>
<tr>
<td class="lbl">Scopul încasării/plății</td>
<td colspan="3" class="tall"></td>
</tr>
</tbody>
</table>
<table class="doc signs-table">
<tbody>
<tr><th class="side" rowspan="2">Semnătura</th><th>Conducătorul entității</th><th>Compartiment financiar-contabil</th></tr>
<tr><td></td><td></td></tr>
</tbody>
</table>
<p class="note">*) Se va înscrie „ÎNCASARE” sau „PLATĂ”, după caz.</p>
<section class="cash-order-back">
<h2 class="back-title">Date suplimentare privind beneficiarul sumei</h2>
<p class="note muted">Se completează numai pentru plăți.</p>
<table class="doc back">
<tbody>
<tr><td class="lbl">Actul de identitate</td><td colspan="3"></td></tr>
<tr><td class="lbl">Seria</td><td></td><td class="lbl">nr.</td><td></td></tr>
<tr><td class="lbl">Am primit suma de</td><td class="num unit" colspan="3">lei (în cifre)</td></tr>
<tr><td class="lbl">Data</td><td colspan="3"></td></tr>
<tr><td class="lbl">Semnătura</td><td class="sig-line" colspan="3"></td></tr>
</tbody>
</table>
</section>
<table class="doc cashier">
<tbody>
<tr><td colspan="2" class="ctr"><b>CASIER</b></td></tr>
<tr>
<td class="lbl">Plătit/încasat suma de</td>
<td class="num unit">lei (în cifre)</td>
</tr>
<tr>
<td class="lbl">Data</td>
<td></td>
</tr>
<tr>
<td class="lbl">Semnătura</td>
<td class="sig-line"></td>
</tr>
</tbody>
</table>`}function Mt(t){return t.direction==="incasare"?"ÎNCASARE":"PLATĂ"}function Ut(t,e,a={}){const i=a.pageSize??"A4";if(a.blank)return v({kind:"cash_order",title:"Dispoziție de plată/încasare (model necompletat)",expiresAt:e.expires_at,body:Bt(),css:H()+Ft,margin:i==="A5"?"8mm":"10mm",pageSize:i,sheetClass:i==="A5"?"a5 blank":"blank",local:a.local});const r=Mt(t),s=t.amount_words?.trim()||jt(t.amount),l=u(t.date)??t.date,o=t.direction==="plata"?`<section class="cash-order-back">
<h2 class="back-title">Date suplimentare privind beneficiarul sumei</h2>
<p class="note muted">Se completează numai pentru plăți (Anexa nr. 3 la OMFP nr. 2.634/2015, model 14-4-4).</p>
<table class="doc back">
<tbody>
<tr><td class="lbl">Actul de identitate</td><td colspan="3">${n(t.beneficiary_id_type??"")}</td></tr>
<tr><td class="lbl">Seria</td><td>${n(t.beneficiary_id_series??"")}</td><td class="lbl">nr.</td><td>${n(t.beneficiary_id_number??"")}</td></tr>
<tr><td class="lbl">Am primit suma de</td><td class="num" colspan="3">${n(c(t.amount))} lei (în cifre)</td></tr>
<tr><td class="lbl">Data</td><td colspan="3">${n(t.beneficiary_date?u(t.beneficiary_date)??t.beneficiary_date:"")}</td></tr>
<tr><td class="lbl">Semnătura beneficiarului</td><td class="sig-line" colspan="3"></td></tr>
</tbody>
</table>
</section>`:"",d=`<h1 class="doc-title">Dispoziție de ${n(r)} către casierie</h1>
<p class="doc-code">Cod formular 14-4-4 (OMFP nr. 2.634/2015)</p>
<div class="doc-meta">
<span><b>Entitatea:</b> ${n(t.company)}</span>
${t.company_tax_id?`<span><b>Cod de identificare fiscală:</b> ${n(t.company_tax_id)}</span>`:""}
<span><b>Nr.:</b> ${n(t.doc_number)}</span>
<span><b>Data:</b> ${n(l)}</span>
</div>
<table class="doc cash-order">
<tbody>
<tr><td colspan="4" class="dir-row"><b>DISPOZIȚIE DE ${n(r)} CĂTRE CASIERIE</b></td></tr>
<tr>
<td class="lbl">Numele și prenumele</td>
<td colspan="3">${n(t.person_name)}</td>
</tr>
<tr>
<td class="lbl">Funcția (calitatea)</td>
<td colspan="3">${n(t.person_role??"")}</td>
</tr>
<tr>
<td class="lbl">Suma (în cifre)</td>
<td class="num">${n(c(t.amount))} lei</td>
<td class="lbl">Suma (în litere)</td>
<td>${n(s)}</td>
</tr>
<tr>
<td class="lbl">Scopul ${t.direction==="incasare"?"încasării":"plății"}</td>
<td colspan="3">${n(t.purpose)}</td>
</tr>
</tbody>
</table>
<div class="signs cash-order-signs">
<div>Conducătorul entității<span>Nume, prenume, semnătura</span></div>
<div>Compartiment financiar-contabil<span>Nume, prenume, semnătura</span></div>
</div>
<table class="doc cashier">
<tbody>
<tr><td colspan="2" class="ctr"><b>CASIER</b></td></tr>
<tr>
<td class="lbl">Plătit/încasat suma de</td>
<td class="num">${n(c(t.amount))} lei (în cifre)</td>
</tr>
<tr>
<td class="lbl">Data</td>
<td></td>
</tr>
<tr>
<td class="lbl">Semnătura</td>
<td class="sig-line"></td>
</tr>
</tbody>
</table>
${o}`,m=H();return v({kind:"cash_order",title:`Dispoziție de ${r.toLowerCase()} nr. ${t.doc_number}`,expiresAt:e.expires_at,body:d,css:m,margin:i==="A5"?"8mm":"10mm",pageSize:i,sheetClass:i==="A5"?"a5":void 0,local:a.local})}function tt(t){return t.quantity_received??t.quantity}function et(t,e){const a=tt(t),i=p(a*t.unit_cost),r=p(i*t.vat_rate/100),s=p(i+r);let l=null;if(t.sale_price!==void 0&&t.sale_price!==null?l=p(t.sale_price):e!=null&&(l=p(t.unit_cost*(1+e/100)*(1+t.vat_rate/100))),l===null)return{cost_value:i,cost_vat:r,cost_total:s,sale_price:l,sale_value:null,sale_vat:null,markup_value:null,markup_percent:null};const o=p(a*l),d=p(o/(1+t.vat_rate/100)),m=p(o-d),_=p(d-i),b=i>0?p(_/i*100):null;return{cost_value:i,cost_vat:r,cost_total:s,sale_price:l,sale_value:o,sale_vat:m,markup_value:_,markup_percent:b}}function Vt(t){const e={cost_value:0,cost_vat:0,cost_total:0,sale_value:0,sale_vat:0,markup_value:0,complete_sale:!0,vat_groups:[]},a=new Map;for(const i of t.lines){const r=et(i,t.markup_percent);e.cost_value+=r.cost_value,e.cost_vat+=r.cost_vat,e.cost_total+=r.cost_total,r.sale_value===null?e.complete_sale=!1:(e.sale_value+=r.sale_value,e.sale_vat+=r.sale_vat??0,e.markup_value+=r.markup_value??0);const s=a.get(i.vat_rate)??{rate:i.vat_rate,base:0,vat:0,total:0};s.base+=r.cost_value,s.vat+=r.cost_vat,s.total+=r.cost_total,a.set(i.vat_rate,s)}for(const i of["cost_value","cost_vat","cost_total","sale_value","sale_vat","markup_value"])e[i]=p(e[i]);return e.vat_groups=[...a.values()].sort((i,r)=>i.rate-r.rate).map(i=>({rate:i.rate,base:p(i.base),vat:p(i.vat),total:p(i.total)})),e}const D="—",N=t=>t===null?D:c(t),qt=`
.parties{display:flex;gap:6mm;margin:0 0 4mm}
.party{flex:1;border:1px solid #94a3b8;padding:2mm 3mm;font-size:9pt}
.party .lbl{font-size:7.5pt;font-weight:700;color:#475569;letter-spacing:.05em}
.party .nm{font-size:10.5pt;font-weight:700}
.party .tax{font-size:8.5pt;color:#334155}
.vat-sum{width:60%;margin-top:4mm;margin-left:auto}
`,at="______________",G=t=>t?n(t):at;function Ht(t,e,a={}){const i=Vt(t),r=[],s=t.lines.map((m,_)=>{const b=et(m,t.markup_percent),x=tt(m);if(x!==m.quantity){const A=Math.round((x-m.quantity)*1e3)/1e3;r.push(`linia ${_+1} (${n(m.name)}): ${n(h(m.quantity))} ${n(m.unit)} pe document, ${n(h(x))} ${n(m.unit)} recepționate (${A>0?"+":""}${n(h(A))})`)}return`<tr>
<td class="ctr">${_+1}</td>
<td>${n(m.name)}</td>
<td class="ctr">${n(m.unit)}</td>
<td class="num">${n(h(m.quantity))}</td>
<td class="num">${n(h(x))}</td>
<td class="num">${n(c(m.unit_cost))}</td>
<td class="num">${n(c(b.cost_value))}</td>
<td class="ctr">${n(String(m.vat_rate))}%</td>
<td class="num">${n(c(b.cost_vat))}</td>
<td class="num">${n(b.markup_percent===null?D:`${c(b.markup_percent)}%`)}</td>
<td class="num">${n(N(b.markup_value))}</td>
<td class="num">${n(N(b.sale_vat))}</td>
<td class="num">${n(N(b.sale_price))}</td>
<td class="num">${n(N(b.sale_value))}</td>
</tr>`}).join(`
`),l=i.vat_groups.map(m=>`<tr><td>TVA ${n(String(m.rate))}%</td><td class="num">${c(m.base)}</td><td class="num">${c(m.vat)}</td><td class="num">${c(m.total)}</td></tr>`).join(`
`),o=m=>m?`<div class="tax">CIF: ${n(m)}</div>`:"",d=`<h1 class="doc-title">Notă de recepție și constatare de diferențe (NIR)</h1>
<div class="parties">
<div class="party"><div class="lbl">UNITATEA (CUMPĂRĂTOR)</div><div class="nm">${n(t.company)}</div>${o(t.company_tax_id)}</div>
<div class="party"><div class="lbl">FURNIZOR</div><div class="nm">${n(t.supplier)}</div>${o(t.supplier_tax_id)}</div>
</div>
<div class="doc-meta">
<span><b>NIR nr.:</b> ${G(t.nir_number)}</span>
<span><b>Data NIR:</b> ${t.nir_date?n(u(t.nir_date)??t.nir_date):at}</span>
<span><b>Gestiunea:</b> ${G(t.management)}</span>
<span><b>Factura / avizul nr.:</b> ${n(t.invoice_number)}</span>
<span><b>Data facturii:</b> ${n(u(t.invoice_date)??t.invoice_date)}</span>
${t.markup_percent!==void 0?`<span><b>Adaos comercial:</b> ${n(c(t.markup_percent))}%</span>`:""}
<span><b>Valori în lei</b></span>
</div>
<table class="doc">
<thead>
<tr><th rowspan="2">Nr. crt.</th><th rowspan="2">Denumirea bunurilor</th><th rowspan="2">UM</th><th colspan="2">Cantitate</th>
<th colspan="4">Preț de achiziție</th><th colspan="2">Adaos comercial</th><th rowspan="2">TVA neexigibilă</th><th colspan="2">Preț de vânzare (cu TVA)</th></tr>
<tr><th>Conform documentelor</th><th>Recepționată</th><th>Preț unitar fără TVA</th><th>Valoare fără TVA</th><th>TVA %</th><th>Valoare TVA</th><th>%</th><th>Valoare</th><th>Preț unitar</th><th>Valoare</th></tr>
</thead>
<tbody>
${s}
</tbody>
<tfoot>
<tr><td colspan="6">TOTAL</td><td class="num">${c(i.cost_value)}</td><td></td><td class="num">${c(i.cost_vat)}</td><td></td>
<td class="num">${i.sale_value?c(i.markup_value):D}</td><td class="num">${i.sale_value?c(i.sale_vat):D}</td><td></td><td class="num">${i.sale_value?c(i.sale_value):D}</td></tr>
</tfoot>
</table>
<table class="doc vat-sum">
<thead><tr><th>Cota TVA</th><th>Baza (achiziție)</th><th>TVA</th><th>Total cu TVA</th></tr></thead>
<tbody>
${l}
</tbody>
<tfoot><tr><td>TOTAL</td><td class="num">${c(i.cost_value)}</td><td class="num">${c(i.cost_vat)}</td><td class="num">${c(i.cost_total)}</td></tr></tfoot>
</table>
${r.length?`<p class="warn">Diferențe la recepție: ${r.join("; ")}.</p>`:""}
${i.complete_sale?"":'<p class="note muted">Liniile fără preț de vânzare (nici preț dat, nici adaos) au valorile de vânzare goale.</p>'}
<div class="signs">
<div>Comisia de recepție<span>Nume, prenume, semnătura</span></div>
<div>Primit în gestiune (gestionar)<span>Nume, prenume, semnătura</span></div>
<div>Data primirii în gestiune<span>&nbsp;</span></div>
</div>`;return v({kind:"nir",title:`NIR ${t.nir_number??t.invoice_number}`,expiresAt:e.expires_at,body:d,css:qt,landscape:!0,local:a.local})}const Gt={pret_gresit:"preț greșit",cantitate:"cantitate greșită",produs:"produs greșit",altul:"alt motiv"};function Wt(){return`
.pv h2.doc-section{margin:0 0 3mm;font-size:12pt;text-align:center;text-transform:uppercase}
.pv .lead{font-size:9.5pt;margin:0 0 4mm}
.pv .block{margin:0 0 3mm;font-size:10pt;text-align:justify}
.pv .meta table{width:100%;border-collapse:collapse;font-size:9pt;margin:0 0 4mm}
.pv .meta td{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top}
.pv .meta .lbl{width:32%;font-weight:700;background:#f8fafc}
.pv .checklist{margin-top:6mm;padding:3mm;border:1px solid #000;font-size:9.5pt}
.pv .checklist li{margin:1.5mm 0}
.pv-page{break-before:page;margin-top:8mm}
.pv-blank .blank-line{display:inline-block;min-width:50mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.pv-blank .blank-line.s{min-width:18mm}
.pv-blank .blank-line.m{min-width:32mm}
.pv-blank td{height:9mm}
`}function it(t){const e=Gt[t.motiv];return t.motiv==="altul"&&t.motiv_detail?.trim()?t.motiv_detail.trim():t.motiv!=="altul"&&t.motiv_detail?.trim()?`${e}: ${t.motiv_detail.trim()}`:e}function Xt(){return`<div class="pv pv-blank">
<h1 class="doc-title">Proces verbal / dosar corectare bon fiscal</h1>
<p class="doc-code">Practică de piață pentru dosarul art. 36, HG nr. 479/2003 — nu este un formular impus de lege</p>
<section>
<h2 class="doc-section">Sesizare scrisă (art. 36 lit. a))</h2>
<p class="block">Subsemnatul(a) <span class="blank-line m"></span>, având funcția de <span class="blank-line m"></span>, sesizez corectarea/anularea operațiunii înregistrate greșit, astfel:</p>
<table class="doc meta">
<tbody>
<tr><td class="lbl">Unitatea</td><td></td></tr>
<tr><td class="lbl">CUI</td><td></td></tr>
<tr><td class="lbl">Punct de lucru</td><td></td></tr>
<tr><td class="lbl">AMEF (model / serie)</td><td></td></tr>
<tr><td class="lbl">Bon fiscal nr.</td><td></td></tr>
<tr><td class="lbl">Data / ora:minut emiterii</td><td></td></tr>
<tr><td class="lbl">Valoare bon</td><td></td></tr>
<tr><td class="lbl">Produs(e) înregistrate greșit</td><td></td></tr>
<tr><td class="lbl">Motivul corectării/anulării</td><td></td></tr>
</tbody>
</table>
<p class="block">Semnătura: <span class="blank-line m"></span> &nbsp; Data: <span class="blank-line s"></span></p>
</section>
<section class="pv-page">
<h2 class="doc-section">Decizie scrisă de aprobare (art. 36 lit. b))</h2>
<p class="block">Aprob corectarea/anularea operațiunii greșit efectuate, conform sesizării de mai sus.</p>
<p class="block">Semnătura: <span class="blank-line m"></span> &nbsp; Funcția: <span class="blank-line m"></span> &nbsp; Data: <span class="blank-line s"></span></p>
</section>
<section class="pv-page">
<h2 class="doc-section">Checklist dosar (art. 36 lit. c) și d))</h2>
<ul class="checklist">
<li>☐ Copie de pe nota/notele de recepție și constatare de diferențe de la ultima inventariere, cu prețul cu amănuntul al produsului/produselor greșit înregistrate</li>
<li>☐ Nota de contabilitate care reflectă operațiunea efectuată</li>
</ul>
</section>
</div>`}function Kt(t){const e=u(t.receipt_date)??t.receipt_date,a=u(t.sesizare_date)??t.sesizare_date,i=u(t.decizie_date)??t.decizie_date,r=t.receipt_amount!=null&&!Number.isNaN(t.receipt_amount)?`${n(c(t.receipt_amount))} lei`:"—",s=[t.amef_model,t.amef_series].filter(Boolean).join(" / ")||"—",l=t.correct_receipt_number?.trim()?`<tr><td class="lbl">Bon corect emis ulterior (opțional)</td><td>${n(t.correct_receipt_number.trim())}</td></tr>`:"",o=`<ul class="checklist">
<li>${t.checklist_nir_attached?"☑":"☐"} Copie de pe nota/notele de recepție și constatare de diferențe de la ultima inventariere, cu prețul cu amănuntul al produsului/produselor greșit înregistrate (art. 36 lit. c))</li>
<li>${t.checklist_nota_contabila?"☑":"☐"} Nota de contabilitate care reflectă operațiunea efectuată (art. 36 lit. d))</li>
</ul>`;return`<div class="pv">
<h1 class="doc-title">Proces verbal / dosar corectare bon fiscal</h1>
<p class="doc-code">Practică de piață pentru dosarul prevăzut la art. 36 din HG nr. 479/2003 — denumirea „proces verbal” nu apare în textul legii</p>
<p class="lead"><b>${n(t.company)}</b>${t.company_tax_id?` — CUI ${n(t.company_tax_id)}`:""}${t.workplace?` — ${n(t.workplace)}`:""}</p>

<section>
<h2 class="doc-section">Sesizare scrisă (art. 36 lit. a))</h2>
<p class="block">Subsemnatul(a) <b>${n(t.sesizare_name)}</b>, având funcția de <b>${n(t.sesizare_role)}</b>, sesizez corectarea sau anularea înregistrării operațiunii efectuate greșit, cu motivația și datele bonului fiscal de corectat, astfel:</p>
<table class="doc meta">
<tbody>
<tr><td class="lbl">AMEF (model / serie)</td><td>${n(s)}</td></tr>
<tr><td class="lbl">Bon fiscal nr.</td><td>${n(t.receipt_number)}</td></tr>
<tr><td class="lbl">Data emiterii</td><td>${n(e)}</td></tr>
<tr><td class="lbl">Ora și minutul emiterii</td><td>${n(t.receipt_time)}</td></tr>
<tr><td class="lbl">Valoare bon</td><td>${r}</td></tr>
<tr><td class="lbl">Produs(e) înregistrate greșit</td><td>${n(t.products_wrong)}</td></tr>
<tr><td class="lbl">Motivul corectării/anulării</td><td>${n(it(t))}</td></tr>
${l}
</tbody>
</table>
<p class="block">Semnătura: _________________________ &nbsp; Data: ${n(a)}</p>
</section>

<section class="pv-page">
<h2 class="doc-section">Decizie scrisă de aprobare (art. 36 lit. b))</h2>
<p class="block">Subsemnatul(a) <b>${n(t.decizie_name)}</b>, în calitate de <b>${n(t.decizie_role)}</b>, aprob corectarea/anularea operațiunii greșit efectuate, conform sesizării de mai sus.</p>
<p class="block">Semnătura: _________________________ &nbsp; Data: ${n(i)}</p>
</section>

<section class="pv-page">
<h2 class="doc-section">Checklist piese dosar</h2>
<p class="block muted">Completați și păstrați în dosar, alături de sesizare și decizie:</p>
${o}
</section>
</div>`}function $a(t){const e=u(t.receipt_date)??t.receipt_date,a=u(t.sesizare_date)??t.sesizare_date,i=u(t.decizie_date)??t.decizie_date,r=t.receipt_amount!=null&&!Number.isNaN(t.receipt_amount)?`${c(t.receipt_amount)} lei`:"—",s=[t.amef_model,t.amef_series].filter(Boolean).join(" / ")||"—",l=["PROCES VERBAL / DOSAR CORECTARE BON FISCAL","Practică de piață pentru dosarul art. 36, HG nr. 479/2003","",t.company+(t.company_tax_id?` — CUI ${t.company_tax_id}`:"")+(t.workplace?` — ${t.workplace}`:""),"","SESIZARE SCRISĂ (art. 36 lit. a))",`Subsemnatul(a) ${t.sesizare_name}, funcția ${t.sesizare_role}, sesizez corectarea/anularea bonului fiscal nr. ${t.receipt_number} din ${e}, ora ${t.receipt_time}, valoare ${r}.`,`AMEF: ${s}. Produse greșit înregistrate: ${t.products_wrong}. Motiv: ${it(t)}.`];return t.correct_receipt_number?.trim()&&l.push(`Bon corect emis ulterior (opțional): ${t.correct_receipt_number.trim()}`),l.push("",`Semnătură: _________________   Data: ${a}`,"","DECIZIE SCRISĂ DE APROBARE (art. 36 lit. b))"),l.push(`${t.decizie_name}, ${t.decizie_role}, aprob corectarea/anularea operațiunii greșit efectuate.`,`Semnătură: _________________   Data: ${i}`,"","CHECKLIST DOSAR",`${t.checklist_nir_attached?"[x]":"[ ]"} Copie NIR de la ultima inventariere (art. 36 lit. c))`,`${t.checklist_nota_contabila?"[x]":"[ ]"} Notă contabilă (art. 36 lit. d))`),l}function Zt(t,e,a={}){const i=a.blank?Xt():Kt(t),r=a.blank?"Proces verbal anulare bon fiscal (model necompletat)":`Proces verbal anulare bon ${t.receipt_number}`;return v({kind:"pv_anulare_bon",title:r,expiresAt:e.expires_at,body:i,css:Wt(),margin:"12mm",pageSize:"A4",sheetClass:a.blank?"blank":void 0,local:a.local})}function nt(){return`
.invan h2.doc-section{margin:4mm 0 2mm;font-size:11pt;text-transform:uppercase}
.invan .lead{font-size:9.5pt;margin:0 0 4mm;text-align:justify}
.invan .meta table{width:100%;border-collapse:collapse;font-size:9pt;margin:0 0 4mm}
.invan .meta td{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top}
.invan .meta .lbl{width:32%;font-weight:700;background:#f8fafc}
.invan .block{margin:5mm 0 0;font-size:9.5pt}
.invan .declaration{margin-top:8mm;padding:3mm;border:1px solid #000;font-size:9.5pt}
.invan .signs{display:flex;flex-wrap:wrap;gap:6mm;margin-top:8mm;font-size:9pt}
.invan .signs>div{flex:1 1 40%;min-width:70mm}
.invan .signs span{display:block;margin-top:12mm;border-top:1px solid #000;padding-top:1mm;font-size:8pt;color:#475569}
.invan-blank .blank-line{display:inline-block;min-width:45mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.invan-blank .blank-line.s{min-width:18mm}
.invan-blank .blank-line.m{min-width:32mm}
.invan-blank td{height:8mm}
.invan .page-break{break-before:page;page-break-before:always;margin-top:6mm}
`}function E(t,e){if(e)return"";const a=t.company?.trim();if(!a)return"";const i=t.company_tax_id?.trim()?` — CUI ${n(t.company_tax_id.trim())}`:"";return`<p class="lead"><b>${n(a)}</b>${i}</p>`}function W(t,e,a){const i=`<thead><tr>
<th scope="col">Nr.</th>
<th scope="col">Produs / material</th>
<th scope="col">U/M</th>
<th scope="col">Cantitate faptică</th>
<th scope="col">Preț</th>
<th scope="col">Observații</th>
</tr></thead>`,r=e?Array.from({length:a},(s,l)=>`<tr><td class="ctr">${l+1}</td><td></td><td></td><td></td><td></td><td></td></tr>`).join(""):t.map((s,l)=>{const o=s.unit_price!=null?n(c(s.unit_price)):"—",d=s.observations?.trim()?n(s.observations.trim()):"—";return`<tr>
<td class="ctr">${l+1}</td>
<td>${n(s.name)}</td>
<td class="ctr">${n(s.unit)}</td>
<td class="num">${n(h(s.quantity))}</td>
<td class="num">${o}</td>
<td>${d}</td>
</tr>`}).join("");return`<table class="doc">${i}<tbody>${r}</tbody></table>`}function I(t,e,a,i){const r=a?Array.from({length:3},()=>`<div>
<p><b>Nume:</b> <span class="blank-line m"></span></p>
<p><b>Funcție:</b> <span class="blank-line s"></span></p>
<span>Semnătură</span>
</div>`).join(""):e.filter(l=>l.name.trim()).map(l=>{const o=l.role?.trim()?`<p><b>Funcție:</b> ${n(l.role.trim())}</p>`:"";return`<div>
<p><b>${n(l.name.trim())}</b></p>
${o}
<span>Semnătură</span>
</div>`}).join(""),s=i?`<p class="note muted">${n(i)}</p>`:"";return`<h2 class="doc-section">${t}</h2><div class="signs">${r||'<div><span class="blank-line m"></span><span>Semnătură</span></div>'}</div>${s}`}function Jt(t,e,a){const i=e?"":u(t.date)??t.date,r=t.list_number?.trim();if(e)return`<div class="inv-an invan invan-blank">
<h1 class="doc-title">Listă de inventariere</h1>
<p class="doc-code">Model necompletat — completare în prezența comisiei de inventariere.</p>
${E(t,!0)}
<table class="doc meta"><tbody>
<tr><td class="lbl">Gestiune</td><td></td></tr>
<tr><td class="lbl">Data inventarierii</td><td></td></tr>
<tr><td class="lbl">Nr. listă (opțional)</td><td></td></tr>
</tbody></table>
${W(t.lines,!0,a)}
${I("Semnături comisie de inventariere",t.commission,!0)}
${I("Gestionar",[{name:t.manager_name,role:t.manager_role}],!0,"Gestionar")}
<div class="page-break declaration">
<h2 class="doc-section">Declarația gestionarului</h2>
<p>Subsemnatul(a) <span class="blank-line m"></span>, gestionar, declar că toate bunurile din gestiunea de mai sus au fost inventariate în prezența mea.</p>
<p><b>Obiecții (dacă există):</b> <span class="blank-line" style="min-width:100mm"></span></p>
<p class="muted">Data: <span class="blank-line s"></span> Semnătura: <span class="blank-line m"></span></p>
</div>
</div>`;const s=t.manager_declaration?.trim()||`Subsemnatul(a) ${t.manager_name}, în calitate de gestionar, declar că toate bunurile din gestiunea ${t.gestiune} au fost inventariate în prezența mea.`,l=t.manager_objections?.trim()?`<p><b>Obiecții:</b> ${n(t.manager_objections.trim())}</p>`:"<p><b>Obiecții:</b> nu am obiecții.</p>",o=t.manager_role?.trim()?`, ${n(t.manager_role.trim())}`:"";return`<div class="inv-an invan">
<h1 class="doc-title">Listă de inventariere</h1>
${E(t,!1)}
<table class="doc meta"><tbody>
<tr><td class="lbl">Gestiune</td><td>${n(t.gestiune)}</td></tr>
<tr><td class="lbl">Data inventarierii</td><td>${n(i)}</td></tr>
${r?`<tr><td class="lbl">Nr. listă</td><td>${n(r)}</td></tr>`:""}
</tbody></table>
${W(t.lines,!1,0)}
${I("Semnături comisie de inventariere",t.commission,!1)}
<div class="signs">
<div>
<p><b>Gestionar:</b> ${n(t.manager_name)}${o}</p>
<span>Semnătură gestionar</span>
</div>
</div>
<div class="declaration">
<h2 class="doc-section">Declarația gestionarului</h2>
<p>${n(s)}</p>
${l}
<p class="muted">Data: ${n(i)}</p>
</div>
</div>`}function k(t,e,a){return a?`<tr><td class="lbl">${t}</td><td></td></tr>`:`<tr><td class="lbl">${t}</td><td>${n(e)}</td></tr>`}function z(t,e,a){if(a)return`<h2 class="doc-section">${t}</h2><p class="block"><span class="blank-line" style="min-width:150mm;display:block;min-height:12mm"></span></p>`;const i=e.trim()||"—";return`<h2 class="doc-section">${t}</h2><p class="block">${n(i).replace(/\n/g,"<br/>")}</p>`}function Qt(t,e){const a=e?"":u(t.doc_date)??t.doc_date,i=e?"":u(t.decision_date)??t.decision_date,r=e?"":u(t.start_date)??t.start_date,s=e?"":u(t.end_date)??t.end_date,l=e?"":t.commission_members.filter(o=>o.name.trim()).map(o=>o.role?.trim()?`${o.name.trim()} (${o.role.trim()})`:o.name.trim()).join("; ")||"—";return e?`<div class="inv-an invan invan-blank">
<h1 class="doc-title">Proces-verbal privind rezultatele inventarierii</h1>
<p class="doc-code">Model necompletat — conform procedurii interne și Normelor OMFP nr. 2.861/2009.</p>
${E(t,!0)}
<table class="doc meta"><tbody>
${k("Data întocmirii","",!0)}
${k("Membri comisie","",!0)}
${k("Nr. decizie numire comisie","",!0)}
${k("Data decizie","",!0)}
${k("Gestiune","",!0)}
${k("Data începerii inventarierii","",!0)}
${k("Data terminării inventarierii","",!0)}
</tbody></table>
${z("Rezultate — plusuri","",!0)}
${z("Rezultate — lipsuri","",!0)}
${z("Concluzii","",!0)}
${z("Cauze, persoane vinovate și măsuri propuse","",!0)}
${z("Stocuri depreciate / fără mișcare / greu vandabile","",!0)}
${z("Propuneri de scoatere din funcțiune","",!0)}
${z("Constatări privind păstrarea și depozitarea","",!0)}
${I("Semnături comisie",t.commission_members,!0)}
</div>`:`<div class="inv-an invan">
<h1 class="doc-title">Proces-verbal privind rezultatele inventarierii</h1>
${E(t,!1)}
<table class="doc meta"><tbody>
${k("Data întocmirii",a,!1)}
${k("Membri comisie",l,!1)}
${k("Nr. decizie numire comisie",t.decision_number,!1)}
${k("Data decizie",i,!1)}
${k("Gestiune",t.gestiune,!1)}
${k("Data începerii inventarierii",r,!1)}
${k("Data terminării inventarierii",s,!1)}
</tbody></table>
${z("Rezultate — plusuri",t.plus_results,!1)}
${z("Rezultate — lipsuri",t.minus_results,!1)}
${z("Concluzii",t.conclusions,!1)}
${z("Cauze, persoane vinovate și măsuri propuse",t.causes_and_measures,!1)}
${z("Stocuri depreciate / fără mișcare / greu vandabile",t.depreciated_stock,!1)}
${z("Propuneri de scoatere din funcțiune",t.decommission_proposals,!1)}
${z("Constatări privind păstrarea și depozitarea",t.storage_findings,!1)}
${I("Semnături comisie de inventariere",t.commission_members,!1)}
</div>`}function ya(t){const e=u(t.date)??t.date,a=["LISTĂ DE INVENTARIERE",t.company?.trim()?t.company+(t.company_tax_id?` — CUI ${t.company_tax_id}`:""):"",`Gestiune: ${t.gestiune}`,`Data: ${e}`,t.list_number?.trim()?`Nr. listă: ${t.list_number}`:"","","PRODUSE"];return t.lines.forEach((i,r)=>{const s=i.unit_price!=null?` — preț ${c(i.unit_price)} lei`:"",l=i.observations?.trim()?` — obs.: ${i.observations.trim()}`:"";a.push(`${r+1}. ${i.name} — ${h(i.quantity)} ${i.unit}${s}${l}`)}),a.push("","COMISIE"),t.commission.forEach(i=>a.push(`${i.name}${i.role?`, ${i.role}`:""} — semnătură: ________`)),a.push("",`Gestionar: ${t.manager_name}${t.manager_role?`, ${t.manager_role}`:""}`),a.push("","DECLARAȚIA GESTIONARULUI",t.manager_declaration?.trim()||`Declar că toate bunurile din gestiunea ${t.gestiune} au fost inventariate în prezența mea.`,t.manager_objections?.trim()?`Obiecții: ${t.manager_objections.trim()}`:"Obiecții: nu am obiecții."),a}function ka(t){const e=u(t.doc_date)??t.doc_date;return["PROCES-VERBAL PRIVIND REZULTATELE INVENTARIERII",t.company?.trim()?t.company+(t.company_tax_id?` — CUI ${t.company_tax_id}`:""):"",`Data întocmirii: ${e}`,`Decizie nr. ${t.decision_number} din ${u(t.decision_date)??t.decision_date}`,`Gestiune: ${t.gestiune}`,`Perioada: ${u(t.start_date)??t.start_date} — ${u(t.end_date)??t.end_date}`,"","Membri comisie:",...t.commission_members.map(i=>`— ${i.name}${i.role?`, ${i.role}`:""}`),"",`Plusuri: ${t.plus_results.trim()||"—"}`,`Lipsuri: ${t.minus_results.trim()||"—"}`,`Concluzii: ${t.conclusions.trim()||"—"}`,`Cauze și măsuri: ${t.causes_and_measures.trim()||"—"}`,`Stocuri depreciate: ${t.depreciated_stock.trim()||"—"}`,`Scoatere din funcțiune: ${t.decommission_proposals.trim()||"—"}`,`Păstrare/depozitare: ${t.storage_findings.trim()||"—"}`]}function Yt(t,e,a={}){const i=a.blankRows??12;return v({kind:"inventar_anual_lista",title:a.blank?"Listă de inventariere (model necompletat)":`Listă de inventariere — ${t.gestiune}`,expiresAt:e.expires_at,body:Jt(t,!!a.blank,i),css:nt(),margin:"12mm",pageSize:"A4",sheetClass:a.blank?"blank":void 0,local:a.local,printLabel:"Printați / Salvați PDF"})}function te(t,e,a={}){return v({kind:"inventar_anual_pv",title:a.blank?"Proces-verbal inventariere (model necompletat)":"Proces-verbal privind rezultatele inventarierii",expiresAt:e.expires_at,body:Qt(t,!!a.blank),css:nt(),margin:"12mm",pageSize:"A4",sheetClass:a.blank?"blank":void 0,local:a.local,printLabel:"Printați / Salvați PDF"})}const rt={ridicare_marfa:"să ridice marfa / coletul de la furnizor sau curier, să semneze pentru primire și să ia orice documente de transport aferente, în numele și pe seama împuternicitorului",ridicare_documente:"să ridice documentele indicate de împuternicitor de la instituția sau persoana desemnată și să le predea împuternicitorului",depunere_documente:"să depună documentele indicate de împuternicitor la instituția desemnată și să obțină, dacă este cazul, confirmarea de primire",reprezentare:"să mă reprezinte la instituția indicată în detaliu, în limitele descrise în prezenta împuternicire",alt_scop:""};function ee(){return`
.im h2.doc-section{margin:5mm 0 2mm;font-size:11pt;text-transform:uppercase}
.im .lead{font-size:10pt;margin:0 0 4mm;text-align:justify;line-height:1.45}
.im .meta{margin:0 0 4mm;font-size:9.5pt}
.im .signs{margin-top:12mm}
.im-blank .blank-line{display:inline-block;min-width:40mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.im-blank .blank-line.s{min-width:14mm}
.im-blank .blank-line.m{min-width:28mm}
.im-blank .blank-line.l{min-width:55mm}
.im .doc-code{margin:0 0 3mm;text-align:center;font-size:8pt;color:#475569}
`}function O(t,e,a="m"){const i=t?.trim();return e||!i?`<span class="blank-line ${a}"></span>`:n(i)}function R(t,e,a,i){return i&&!t?.trim()&&!e?.trim()&&!a?.trim()?'act de identitate seria <span class="blank-line s"></span> nr. <span class="blank-line s"></span>, eliberat de <span class="blank-line m"></span>':!t?.trim()&&!e?.trim()&&!a?.trim()&&!i?"":`act de identitate seria ${O(t,i,"s")} nr. ${O(e,i,"s")}, eliberat de ${O(a,i,"m")}`}function st(t,e){const a=rt[t.purpose],i=t.purpose_detail?.trim();return t.purpose==="alt_scop"?e?'să: <span class="blank-line l"></span>':i?n(i):"—":e?n(a):i?`${n(a)}; detalii: ${n(i)}`:n(a)}function lt(t,e){if(t.grantor_kind==="pj")return e?'Subsemnată <span class="blank-line l"></span>, CUI <span class="blank-line s"></span>, reprezentată prin <span class="blank-line m"></span>, în calitate de <span class="blank-line m"></span>,':`${[t.grantor_company?.trim()?`Subsemnată ${n(t.grantor_company.trim())}`:"Subsemnată —",t.grantor_cui?.trim()?`CUI ${n(t.grantor_cui.trim())}`:"",t.grantor_rep_name?.trim()?`reprezentată prin ${n(t.grantor_rep_name.trim())}`:"",t.grantor_rep_role?.trim()?`în calitate de ${n(t.grantor_rep_role.trim())}`:""].filter(Boolean).join(", ")},`;if(e)return`Subsemnatul/Subsemnata <span class="blank-line l"></span>, ${R(void 0,void 0,void 0,!0)},`;const a=R(t.grantor_id_series,t.grantor_id_number,t.grantor_id_issuer,!1),i=a?`, ${a}`:"";return`Subsemnatul/Subsemnata ${n(t.grantor_name)}${i},`}function ae(t){return`<div class="im im-blank">
<h1 class="doc-title">Împuternicire</h1>
<p class="doc-code">Model necompletat — împuternicire simplă. Unele instituții cer formă notarială; verificați cerința la destinație.</p>
<p class="lead">${lt(t,!0)}</p>
<p class="lead">împuternicesc pe <span class="blank-line l"></span>, ${R(void 0,void 0,void 0,!0)},</p>
<p class="lead"><b>Obiectul împuternicirii:</b> ${st(t,!0)}</p>
<p class="meta"><b>Valabilitate:</b> <span class="blank-line m"></span></p>
<p class="meta"><b>Locul și data:</b> <span class="blank-line m"></span>, data <span class="blank-line s"></span></p>
<p class="meta"><b>Observații:</b> <span class="blank-line l"></span></p>
<div class="signs signs">
<div><b>Împuternicitor</b><span>Semnătură</span>${t.grantor_kind==="pj"?"<span>Ștampilă (dacă folosiți)</span>":""}</div>
<div><b>Împuternicit</b><span>Semnătură</span></div>
</div>
</div>`}function ie(t){const e=u(t.date)??t.date,a=R(t.agent_id_series,t.agent_id_number,t.agent_id_issuer,!1),i=a?`, ${a}`:"",r=t.validity?.trim()?`<p class="meta"><b>Valabilitate:</b> ${n(t.validity.trim())}</p>`:"",s=t.observations?.trim()?`<p class="meta"><b>Observații:</b> ${n(t.observations.trim())}</p>`:"",l=t.grantor_kind==="pj"?"<span>Ștampilă (dacă instituția o solicită)</span>":"";return`<div class="im">
<h1 class="doc-title">Împuternicire</h1>
<p class="doc-code">Împuternicire simplă — verificați cerințele instituției destinatare</p>
<p class="lead">${lt(t,!1)}</p>
<p class="lead">împuternicesc pe <b>${n(t.agent_name)}</b>${i},</p>
<p class="lead"><b>Obiectul împuternicirii:</b> ${st(t,!1)}.</p>
${r}
<p class="meta"><b>Locul și data:</b> ${n(t.place)}, data ${n(e)}</p>
${s}
<div class="signs signs">
<div><b>Împuternicitor</b><span>Semnătură</span>${l}</div>
<div><b>Împuternicit</b><span>Semnătură</span></div>
</div>
</div>`}function za(t){const e=u(t.date)??t.date,a=["ÎMPUTERNICIRE",""];if(t.grantor_kind==="pj")a.push(t.grantor_company?.trim()??"—",t.grantor_cui?.trim()?`CUI ${t.grantor_cui.trim()}`:"",t.grantor_rep_name?.trim()?`Reprezentant: ${t.grantor_rep_name.trim()}`:"",t.grantor_rep_role?.trim()?`Funcție: ${t.grantor_rep_role.trim()}`:"");else{a.push(t.grantor_name);const r=[t.grantor_id_series,t.grantor_id_number,t.grantor_id_issuer].filter(s=>s?.trim()).join(" ");r&&a.push(`Act identitate: ${r}`)}a.push("",`Împuternicesc pe: ${t.agent_name}`);const i=[t.agent_id_series,t.agent_id_number,t.agent_id_issuer].filter(r=>r?.trim()).join(" ");return i&&a.push(`Act identitate împuternicit: ${i}`),a.push("","Obiectul împuternicirii:"),t.purpose==="alt_scop"?a.push(t.purpose_detail?.trim()||"—"):(a.push(rt[t.purpose]),t.purpose_detail?.trim()&&a.push(`Detalii: ${t.purpose_detail.trim()}`)),t.validity?.trim()&&a.push("",`Valabilitate: ${t.validity.trim()}`),a.push("",`Loc și data: ${t.place}, ${e}`),t.observations?.trim()&&a.push("",`Observații: ${t.observations.trim()}`),a.push("","Împuternicitor: Semnătură _________________"),t.grantor_kind==="pj"&&a.push("Ștampilă (dacă folosiți)"),a.push("","Împuternicit: Semnătură _________________"),a.filter(r=>r!==void 0)}function ne(t,e,a={}){const i=a.blank?ae(t):ie(t),r=a.blank?"Împuternicire (model necompletat)":"Împuternicire";return v({kind:"model_imputernicire",title:r,expiresAt:e.expires_at,body:i,css:ee(),margin:"14mm",pageSize:"A4",sheetClass:a.blank?"blank":void 0,local:a.local,printLabel:"Printați / Salvați PDF"})}const j={marfa:"Mărfuri / bunuri",gestiune:"Predare gestiune (schimbare gestionar)",echipament:"Echipament / casă de marcat",inventar:"Obiecte de inventar",documente:"Documente",alte:"Alte bunuri"},F={marfa:"prin prezentul proces-verbal se consemnează predarea-primirea mărfurilor/bunurilor enumerate mai jos, în vederea evidenței interne și a continuității gestiunii.",gestiune:"prin prezentul proces-verbal se consemnează predarea-primirea gestiunii magazinului/punctului de lucru, inclusiv responsabilitățile de inventar și de casă, între persoanele menționate.",echipament:"prin prezentul proces-verbal se consemnează predarea-primirea echipamentului (inclusiv casa de marcat fiscală și accesoriile), cu starea la momentul predării.",inventar:"prin prezentul proces-verbal se consemnează predarea-primirea obiectelor de inventar, cu cantități și starea acestora.",documente:"prin prezentul proces-verbal se consemnează predarea-primirea documentelor enumerate (contracte, registre, foi de parcurs etc.).",alte:"prin prezentul proces-verbal se consemnează predarea-primirea bunurilor enumerate mai jos, conform procedurii interne a unității."};function B(t){return t.unit_value==null||Number.isNaN(t.unit_value)?null:p(t.quantity*t.unit_value)}function ot(t){let e=!1,a=0;for(const i of t){const r=B(i);if(r==null)return null;e=!0,a+=r}return e?p(a):null}function re(){return`
.pvpp h2.doc-section{margin:4mm 0 2mm;font-size:11pt;text-transform:uppercase}
.pvpp .lead{font-size:9.5pt;margin:0 0 4mm;text-align:justify}
.pvpp .meta table{width:100%;border-collapse:collapse;font-size:9pt;margin:0 0 4mm}
.pvpp .meta td{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top}
.pvpp .meta .lbl{width:28%;font-weight:700;background:#f8fafc}
.pvpp .parties{display:flex;gap:6mm;margin:0 0 4mm;font-size:9.5pt}
.pvpp .parties>div{flex:1;border:1px solid #000;padding:2mm 3mm}
.pvpp .parties h3{margin:0 0 2mm;font-size:10pt;text-transform:uppercase}
.pvpp .obs{margin:4mm 0 0;font-size:9.5pt}
.pvpp-blank .blank-line{display:inline-block;min-width:45mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.pvpp-blank .blank-line.s{min-width:18mm}
.pvpp-blank .blank-line.m{min-width:32mm}
.pvpp-blank td{height:8mm}
.pvpp .doc-code{margin:0 0 3mm;text-align:center;font-size:8pt;color:#475569}
`}function dt(t,e,a){const i=t.show_values,r=`<thead><tr>
<th scope="col">Nr. crt.</th>
<th scope="col">Denumire</th>
<th scope="col">U/M</th>
<th scope="col">Cantitate</th>
${i?'<th scope="col">Preț/valoare unitară</th><th scope="col">Valoare</th>':""}
<th scope="col">Stare</th>
</tr></thead>`,s=e?Array.from({length:a},(d,m)=>`<tr>
<td class="ctr">${m+1}</td>
<td></td><td></td><td></td>
${i?"<td></td><td></td>":""}
<td></td>
</tr>`).join(""):t.lines.map((d,m)=>{const _=B(d);return`<tr>
<td class="ctr">${m+1}</td>
<td>${n(d.name)}</td>
<td class="ctr">${n(d.unit)}</td>
<td class="num">${n(h(d.quantity))}</td>
${i?`<td class="num">${d.unit_value!=null?n(c(d.unit_value)):"—"}</td>
<td class="num">${_!=null?n(c(_)):"—"}</td>`:""}
<td>${n(d.condition??"—")}</td>
</tr>`}).join(""),l=!e&&i?ot(t.lines):null,o=l!=null?`<tfoot><tr>
<td colspan="5" class="ctr"><b>Total valoare</b></td>
<td class="num"><b>${n(c(l))} lei</b></td>
<td></td>
</tr></tfoot>`:"";return`<table class="doc">${r}<tbody>${s}</tbody>${o}</table>`}function T(t,e,a){if(a)return`<div>
<h3>${t}</h3>
<p><b>Nume:</b> <span class="blank-line m"></span></p>
<p><b>Funcție:</b> <span class="blank-line m"></span></p>
<p><b>CUI (opțional):</b> <span class="blank-line s"></span></p>
<p class="muted">Semnătură: <span class="blank-line m"></span></p>
</div>`;const i=e.tax_id?.trim()?`<p><b>CUI:</b> ${n(e.tax_id.trim())}</p>`:"",r=e.role?.trim()?`<p><b>Funcție:</b> ${n(e.role.trim())}</p>`:"";return`<div>
<h3>${t}</h3>
<p><b>Nume:</b> ${n(e.name)}</p>
${r}
${i}
<p class="muted">Semnătură: _________________________</p>
</div>`}function se(t){const e=j[t.preset];return`<div class="pvpp pvpp-blank">
<h1 class="doc-title">Proces-verbal de predare-primire</h1>
<p class="doc-code">Model necompletat — ${n(e)}. Nu este un formular impus de lege; completați procedura internă a firmei.</p>
<table class="doc meta"><tbody>
<tr><td class="lbl">Nr. proces-verbal</td><td></td></tr>
<tr><td class="lbl">Data</td><td></td></tr>
<tr><td class="lbl">Locul (localitate / punct de lucru)</td><td></td></tr>
<tr><td class="lbl">Unitate (opțional)</td><td></td></tr>
</tbody></table>
<p class="lead">${n(F[t.preset])}</p>
<h2 class="doc-section">Părți</h2>
<div class="parties">
${T("Predător",t.predator,!0)}
${T("Primitor",t.primitor,!0)}
</div>
<h2 class="doc-section">Situația predată-primită</h2>
${dt(t,!0,8)}
<p class="obs"><b>Observații:</b> <span class="blank-line" style="min-width:120mm"></span></p>
</div>`}function le(t){const e=u(t.date)??t.date,a=t.subject?.trim()||j[t.preset],i=t.company?.trim()?`<p class="lead"><b>${n(t.company.trim())}</b>${t.company_tax_id?.trim()?` — CUI ${n(t.company_tax_id.trim())}`:""}</p>`:"",r=t.observations?.trim()?`<p class="obs"><b>Observații:</b> ${n(t.observations.trim())}</p>`:"";return`<div class="pvpp">
<h1 class="doc-title">Proces-verbal de predare-primire</h1>
<p class="doc-code">${n(a)} — document de evidență internă</p>
${i}
<table class="doc meta"><tbody>
<tr><td class="lbl">Nr. proces-verbal</td><td>${n(t.doc_number)}</td></tr>
<tr><td class="lbl">Data</td><td>${n(e)}</td></tr>
<tr><td class="lbl">Locul</td><td>${n(t.place)}</td></tr>
</tbody></table>
<p class="lead">Subsemnații, ${n(F[t.preset])}</p>
<h2 class="doc-section">Părți</h2>
<div class="parties">
${T("Predător",t.predator,!1)}
${T("Primitor",t.primitor,!1)}
</div>
<h2 class="doc-section">Situația predată-primită</h2>
${dt(t,!1,0)}
${r}
<p class="note muted">Am luat la cunoștință conținutul procesului-verbal și confirmăm predarea-primirea prin semnăturile de mai sus.</p>
</div>`}function xa(t){const e=u(t.date)??t.date,i=["PROCES-VERBAL DE PREDARE-PRIMIRE",t.subject?.trim()||j[t.preset],"",t.company?.trim()?t.company+(t.company_tax_id?` — CUI ${t.company_tax_id}`:""):"",`Nr.: ${t.doc_number}   Data: ${e}   Loc: ${t.place}`,"",F[t.preset],"","PREDĂTOR",`${t.predator.name}${t.predator.role?`, ${t.predator.role}`:""}${t.predator.tax_id?`, CUI ${t.predator.tax_id}`:""}`,"Semnătură: _________________","","PRIMITOR",`${t.primitor.name}${t.primitor.role?`, ${t.primitor.role}`:""}${t.primitor.tax_id?`, CUI ${t.primitor.tax_id}`:""}`,"Semnătură: _________________","","LISTA PREDATĂ-PRIMITĂ"];t.lines.forEach((s,l)=>{const o=B(s),d=[`${l+1}.`,s.name,`${h(s.quantity)} ${s.unit}`,s.condition?`stare: ${s.condition}`:""];t.show_values&&s.unit_value!=null&&d.push(`val. unitară ${c(s.unit_value)} lei`),t.show_values&&o!=null&&d.push(`valoare ${c(o)} lei`),i.push(d.filter(Boolean).join(" — "))});const r=t.show_values?ot(t.lines):null;return r!=null&&i.push("",`Total valoare: ${c(r)} lei`),t.observations?.trim()&&i.push("",`Observații: ${t.observations.trim()}`),i}function oe(t,e,a={}){const i=a.blank?se(t):le(t),r=a.blank?"Proces-verbal predare-primire (model necompletat)":`Proces-verbal predare-primire nr. ${t.doc_number}`;return v({kind:"pv_predare_primire",title:r,expiresAt:e.expires_at,body:i,css:re(),margin:"12mm",pageSize:"A4",sheetClass:a.blank?"blank":void 0,local:a.local,printLabel:"Printați / Salvați PDF"})}const de={ridicare_marfa:"Ridicare marfă de la furnizor",depunere_numerar:"Depunere numerar la bancă",curs:"Curs / instruire",intalnire_furnizor:"Întâlnire cu furnizor",altul:"Alt scop (completați mai jos)"};function ct(t){if(t.scop_preset==="altul")return t.scop_detail?.trim()||"—";const e=de[t.scop_preset],a=t.scop_detail?.trim();return a?`${e} — ${a}`:e}function mt(t,e){const a=[];return t.destination_country?.trim()&&a.push(t.destination_country.trim()),t.destination_city.trim()&&a.push(t.destination_city.trim()),t.destination_detail?.trim()&&a.push(t.destination_detail.trim()),a.join(", ")}function ce(){return`
.odd h2.doc-section{margin:4mm 0 2mm;font-size:11pt;text-transform:uppercase}
.odd p,.odd td{font-size:9.5pt}
.odd .meta table{width:100%;border-collapse:collapse;margin:0 0 4mm}
.odd .meta td{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top}
.odd .meta .lbl{width:32%;font-weight:700;background:#f8fafc}
.odd .lead{margin:0 0 4mm;text-align:justify;line-height:1.45}
.odd .visa{margin-top:6mm;border:1px solid #000;padding:3mm;min-height:22mm}
.odd .sign-row{display:flex;gap:8mm;margin-top:6mm}
.odd .sign-row>div{flex:1;border-top:1px solid #000;padding-top:2mm;min-height:14mm;font-size:9pt}
.odd-blank .blank-line{display:inline-block;min-width:40mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.odd-blank .blank-line.s{min-width:22mm}
.odd-blank .blank-line.l{min-width:85mm}
`}function me(){return`<div class="odd odd-blank">
<h1 class="doc-title">Ordin de deplasare (delegație)</h1>
<p class="doc-code muted">Model necompletat — completați de mână sau folosiți generatorul online. Nu este un formular cu cod unic impus pentru toate situațiile.</p>
<table class="doc meta"><tbody>
<tr><td class="lbl">Unitatea (denumire)</td><td></td></tr>
<tr><td class="lbl">CUI (opțional)</td><td></td></tr>
<tr><td class="lbl">Nr. ordin / Data</td><td></td></tr>
<tr><td class="lbl">Salariat (nume, funcție)</td><td></td></tr>
<tr><td class="lbl">Țară / oraș / destinație</td><td></td></tr>
<tr><td class="lbl">Scopul deplasării</td><td></td></tr>
<tr><td class="lbl">Perioada (plecare — sosire)</td><td></td></tr>
<tr><td class="lbl">Mijloc de transport</td><td></td></tr>
<tr><td class="lbl">Diurnă / mențiuni (opțional)</td><td></td></tr>
<tr><td class="lbl">Observații</td><td></td></tr>
</tbody></table>
<p class="lead">Subsemnatul/a reprezentant al unității, deleg pe salariatul menționat să se deplaseze la destinația indicată, în scopul arătat și în perioada menționată.</p>
<div class="sign-row">
<div><b>Aprobare conducere</b><br/>Nume, funcție, semnătură, ștampilă</div>
<div><b>Salariat delegat</b><br/>Semnătură pe plecare</div>
</div>
<div class="visa">
<b>Viza la destinație</b> (completată la locul deplasării, dacă folosiți acest spațiu): semnătură / ștampilă, dată
</div>
</div>`}function ue(t){const e=u(t.date)??t.date,a=u(t.departure_date)??t.departure_date,i=u(t.return_date)??t.return_date,r=mt(t),s=ct(t),l=t.company.trim()?`<p class="lead"><b>${n(t.company.trim())}</b>${t.company_tax_id?.trim()?` — CUI ${n(t.company_tax_id.trim())}`:""}</p>`:"",o=t.per_diem_note?.trim()?`<tr><td class="lbl">Diurnă / mențiuni</td><td>${n(t.per_diem_note.trim())}</td></tr>`:"",d=t.observations?.trim()?`<p class="lead"><b>Observații:</b> ${n(t.observations.trim())}</p>`:"",m=t.approver_name?.trim()||t.approver_role?.trim()?`${n(t.approver_name?.trim()??"")}${t.approver_role?.trim()?`, ${n(t.approver_role.trim())}`:""}`:"_________________________";return`<div class="odd">
<h1 class="doc-title">Ordin de deplasare (delegație)</h1>
<p class="doc-code muted">Nr. ${n(t.doc_number)} din ${n(e)}</p>
${l}
<table class="doc meta"><tbody>
<tr><td class="lbl">Salariat delegat</td><td>${n(t.employee_name)}${t.employee_role.trim()?`, ${n(t.employee_role.trim())}`:""}</td></tr>
<tr><td class="lbl">Destinația</td><td>${n(r||"—")}</td></tr>
<tr><td class="lbl">Scopul deplasării</td><td>${n(s)}</td></tr>
<tr><td class="lbl">Perioada</td><td>plecare ${n(a)} — sosire ${n(i)}</td></tr>
<tr><td class="lbl">Mijloc de transport</td><td>${n(t.transport.trim()||"—")}</td></tr>
${o}
</tbody></table>
<p class="lead">Se deleagă persoana menționată să se deplaseze la destinația indicată, în scopul arătat și în perioada de mai sus, în interesul unității.</p>
${d}
<div class="sign-row">
<div><b>Aprobare conducere</b><br/>${m}<br/>Semnătură și ștampilă: _________________________</div>
<div><b>Salariat delegat</b><br/>${n(t.employee_name)}<br/>Semnătură (plecare): _________________________</div>
</div>
<div class="visa">
<b>Viza la destinație</b> (de completat la destinație, dacă este cazul):<br/>
Semnătură / ștampilă: _________________________ &nbsp;&nbsp; Data: _______________
</div>
</div>`}function wa(t){const e=u(t.date)??t.date,a=u(t.departure_date)??t.departure_date,i=u(t.return_date)??t.return_date,r=mt(t),s=["ORDIN DE DEPLASARE (DELEGAȚIE)","",t.company.trim()?t.company+(t.company_tax_id?.trim()?` — CUI ${t.company_tax_id.trim()}`:""):"",`Nr.: ${t.doc_number}   Data: ${e}`,"",`Salariat: ${t.employee_name}${t.employee_role.trim()?`, ${t.employee_role.trim()}`:""}`,`Destinația: ${r||"—"}`,`Scop: ${ct(t)}`,`Perioada: ${a} — ${i}`,`Mijloc de transport: ${t.transport.trim()||"—"}`];return t.per_diem_note?.trim()&&s.push(`Diurnă / mențiuni: ${t.per_diem_note.trim()}`),t.observations?.trim()&&s.push(`Observații: ${t.observations.trim()}`),s.push("","Aprobare conducere: _________________________","Salariat (plecare): _________________________","","Viza la destinație: _________________________   Data: _______________"),s}function pe(t,e,a={}){const i=a.blank?me():ue(t),r=a.blank?"Ordin de deplasare (model necompletat)":`Ordin de deplasare nr. ${t.doc_number}`;return v({kind:"ordin_de_deplasare",title:r,expiresAt:e.expires_at,body:i,css:ce(),margin:"12mm",pageSize:"A4",sheetClass:a.blank?"blank":void 0,local:a.local,printLabel:"Printați / Salvați PDF"})}function be(t){return p(t.quantity*t.unit_price)}function _e(t){const e=t.lines.map(be),a=p(e.reduce((o,d)=>o+d,0)),r=new Set(t.lines.map(o=>o.unit.trim().toLowerCase())).size===1?Number(t.lines.reduce((o,d)=>o+d.quantity,0).toFixed(3)):null,s=t.withholding_percent??0,l=s>0?p(a*s/100):0;return{line_values:e,quantity:r,total:a,withholding:l,net_payable:p(a-l)}}const he=`
.doc-code{margin:0 0 4mm;text-align:center;font-size:8pt;color:#475569}
.slip-head{margin:0 0 4mm;font-size:9.5pt;line-height:1.6}
.slip-head p{margin:0}
.slip-title{margin:4mm 0 1mm}
.slip-no{text-align:center;margin:0 0 4mm;font-size:10pt}
.seller{margin:0 0 4mm}
.seller .lbl{width:30%;font-weight:700;background:#f8fafc}
.seller-cap{font-size:9pt;font-weight:700;margin:0 0 1mm}
table.slip td{height:7mm}
table.slip .x{text-align:center}
table.pay{margin-top:3mm;width:60%;margin-left:auto}
table.pay .lbl{font-weight:700;background:#f8fafc}
.slip-signs{display:flex;justify-content:space-between;gap:8mm;margin-top:10mm;font-size:9.5pt}
.slip-signs div{flex:1}
.slip-signs span{display:block;margin-top:10mm;border-top:1px solid #000;padding-top:1mm;font-size:8pt;color:#475569}
.blank-line{display:inline-block;min-width:70mm;border-bottom:1px dotted #000;height:1.1em;vertical-align:bottom}
.blank-line.s{min-width:20mm}
.blank-line.m{min-width:32mm}
.sheet.a5{max-width:148mm;padding:8mm}
.sheet.a5 h1.doc-title{font-size:12pt}
.sheet.a5 table.doc{font-size:7.5pt}
.sheet.a5 .slip-head{font-size:8.5pt}
.sheet.a5 .blank-line{min-width:45mm}
.sheet.a5 table.slip td{height:6mm}
.sheet.a5 table.pay{width:100%}
.sheet.a5 .slip-head,.sheet.a5 .slip-no,.sheet.a5 .doc-code,.sheet.a5 .seller{margin-bottom:2mm}
.sheet.a5 .slip-head{line-height:1.4}
.sheet.a5 .note{font-size:7pt}
.sheet.a5 .slip-signs{margin-top:5mm;gap:4mm;font-size:8pt}
.sheet.a5 .slip-signs span{margin-top:7mm}
`,fe="Rubrică suplimentară: modelul 14-4-13 nu are câmpuri pentru vânzător; pct. 2 din Anexa nr. 1 la OMFP nr. 2.634/2015 cere menționarea părților operațiunii, când este cazul.";function P(t,e,a,i=""){const r=a?`<span class="blank-line${i?` ${i}`:""}"></span>`:n(e??"");return`<p><b>${t}</b> ${r}</p>`}function ve(t,e){return`<div class="slip-head">
${P("Entitatea:",t.company,e)}
${e||t.company_tax_id?P("Codul de identificare fiscală:",t.company_tax_id,e):""}
${e||t.company_trade_register?P("Numărul de înmatriculare în Registrul comerțului/anul:",t.company_trade_register,e,"m"):""}
${e||t.company_address?P("Sediul (localitatea, str., număr):",t.company_address,e):""}
${e||t.company_county?P("Județul:",t.company_county,e,"m"):""}
</div>`}function ge(t,e){const a=s=>e?"":n(s??""),i=e?'Seria <span class="blank-line s"></span> nr. <span class="blank-line m"></span>':n([t.seller_id_type,t.seller_id_series&&`seria ${t.seller_id_series}`,t.seller_id_number&&`nr. ${t.seller_id_number}`].filter(Boolean).join(" "));return`<section class="seller">
<p class="seller-cap">Vânzător (persoană fizică)</p>
<table class="doc"><tbody>${[`<tr><td class="lbl">Numele și prenumele</td><td>${a(t.seller_name)}</td></tr>`,e||t.seller_address?`<tr><td class="lbl">Domiciliul</td><td>${a(t.seller_address)}</td></tr>`:"",e||t.seller_id_type||t.seller_id_series||t.seller_id_number?`<tr><td class="lbl">Actul de identitate</td><td>${i}</td></tr>`:"",e||t.seller_cnp?`<tr><td class="lbl">CNP</td><td>${a(t.seller_cnp)}</td></tr>`:""].join("")}</tbody></table>
<p class="note muted">${n(fe)}</p>
</section>`}function $e(t,e,a){const i="<thead><tr><th>Produsul</th><th>Cod</th><th>U/M</th><th>Cantitate</th><th>Preț unitar de achiziție</th><th>Valoarea achiziției</th></tr></thead>",r=e?t.lines.map((l,o)=>`<tr>
<td>${n(l.name)}</td>
<td>${n(l.code??"")}</td>
<td class="ctr">${n(l.unit)}</td>
<td class="num">${n(h(l.quantity))}</td>
<td class="num">${n(c(l.unit_price))}</td>
<td class="num">${n(c(e.line_values[o]))}</td>
</tr>`).join(`
`):Array.from({length:a},()=>"<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>").join(`
`),s=e?`<tfoot><tr><td>TOTAL</td><td class="x">X</td><td class="x">X</td><td class="num">${e.quantity===null?"":n(h(e.quantity))}</td><td></td><td class="num">${n(c(e.total))}</td></tr></tfoot>`:'<tfoot><tr><td>TOTAL</td><td class="x">X</td><td class="x">X</td><td></td><td></td><td></td></tr></tfoot>';return`<table class="doc slip">${i}<tbody>${r}</tbody>${s}</table>`}function ye(t,e){return t.withholding_percent&&t.withholding_percent>0?`<table class="doc pay"><tbody>
<tr><td class="lbl">Valoarea achiziției</td><td class="num">${n(c(e.total))} lei</td></tr>
<tr><td class="lbl">Impozit pe venit reținut la sursă (${n(h(t.withholding_percent,2))}%)</td><td class="num">${n(c(e.withholding))} lei</td></tr>
<tr><td class="lbl">Suma de plată vânzătorului</td><td class="num">${n(c(e.net_payable))} lei</td></tr>
</tbody></table>
<p class="note muted">Rubrică suplimentară, completată de cumpărător: impozitul reținut la sursă, unde Codul fiscal îl prevede.</p>`:""}function ke(t,e){const a=i=>e||!i?"":`${n(i)}, `;return`<div class="slip-signs">
<div>Semnătura achizitorului<span>${a(t.buyer_name)}semnătura</span></div>
<div>Semnătura gestionarului<span>${a(t.storekeeper_name)}semnătura</span></div>
<div>Vânzător (persoană fizică)<span>${a(e?"":t.seller_name)}semnătura</span></div>
</div>`}function ze(t,e,a={}){const i=a.pageSize??"A4",r=!!a.blank,s=r?null:_e(t),l=r?'nr. <span class="blank-line s"></span> data <span class="blank-line m"></span>':`nr. ${n(t.doc_number)} data ${n(u(t.date)??t.date)}`,o=`${ve(t,r)}
<h1 class="doc-title slip-title">Borderou de achiziție</h1>
<p class="slip-no">${l}</p>
<p class="doc-code">Cod formular 14-4-13 (OMFP nr. 2.634/2015, Anexa nr. 3)</p>
${ge(t,r)}
${$e(t,s,a.blankRows??(i==="A5"?7:14))}
${s?ye(t,s):""}
${ke(t,r)}`;return v({kind:"purchase_slip",title:r?"Borderou de achiziție (model necompletat)":`Borderou de achiziție nr. ${t.doc_number}`,expiresAt:e.expires_at,body:o,css:he,margin:i==="A5"?"8mm":"10mm",pageSize:i,sheetClass:[i==="A5"?"a5":"",r?"blank":""].filter(Boolean).join(" ")||void 0,local:a.local})}const Sa={company:"",warehouse:"",product:"",unit:"",opening_stock:0,rows:[]};function xe(t){let e=p(t.opening_stock);return{rows:t.rows.map(i=>{const r=i.entries_in??0,s=i.entries_out??0;return e=p(e+r-s),{stock:e}}),closing_stock:e}}function we(t,e,a={}){const i=a.blank??!1,r=i?{rows:[],closing_stock:0}:xe(t),s=i?Array.from({length:12},()=>'<tr style="height:7mm"><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>').join(`
`):t.rows.map((d,m)=>{const _=r.rows[m]?.stock??0,b=d.entries_in,x=d.entries_out;return`<tr>
<td>${n(u(d.date)??d.date)}</td>
<td>${n(d.doc_number)}</td>
<td>${n(d.doc_type)}</td>
<td class="num">${b!==void 0&&b!==0?n(h(b)):""}</td>
<td class="num">${x!==void 0&&x!==0?n(h(x)):""}</td>
<td class="num">${n(h(_))}</td>
<td></td>
<td>${n(d.control_signature??"")}</td>
</tr>`}).join(`
`),l=t.unit_price!==void 0&&t.unit_price!==null&&!i?c(t.unit_price):"",o=`<h1 class="doc-title">Fișă de magazie</h1>
<p class="doc-code">Cod formular 14-3-8 (OMFP nr. 2.634/2015)</p>
<div class="doc-meta">
<span><b>Unitatea:</b> ${i?"":n(t.company)}</span>
<span><b>Magazia:</b> ${i?"":n(t.warehouse)}</span>
</div>
<div class="doc-meta">
<span><b>Materialul (produsul):</b> ${i?"":n(t.product)}</span>
${t.product_code||i?`<span><b>Cod:</b> ${i?"":n(t.product_code??"")}</span>`:""}
<span><b>U/M:</b> ${i?"":n(t.unit)}</span>
<span><b>Preț unitar:</b> ${l?`${n(l)} lei`:""}</span>
</div>
<table class="doc">
<thead>
<tr>
<th rowspan="2">Data</th>
<th colspan="2">Document</th>
<th rowspan="2">Intrări</th>
<th rowspan="2">Ieșiri</th>
<th rowspan="2">Stoc</th>
<th colspan="2">Data și semnătura de control</th>
</tr>
<tr>
<th>Număr</th>
<th>Fel</th>
<th colspan="2"></th>
</tr>
</thead>
<tbody>
${i?s:`<tr>
<td></td><td></td><td><b>Stoc inițial</b></td>
<td class="num"></td><td class="num"></td><td class="num"><b>${n(h(t.opening_stock))}</b></td><td colspan="2"></td>
</tr>
${s}`}
</tbody>
</table>
${i?"":`<p class="doc-foot"><b>Stoc final:</b> ${n(h(r.closing_stock))} ${n(t.unit)}</p>`}
<div class="signs">
<div>Gestionar<span>Nume, prenume, semnătura</span></div>
<div>Compartiment financiar-contabil<span>Nume, prenume, semnătura</span></div>
</div>`;return v({kind:"warehouse_card",title:`Fișă de magazie${i?" (model gol)":""}`,expiresAt:e.expires_at,body:o,local:a.local})}const Se=[{id:"gluten",label:"Cereale care conțin gluten"},{id:"crustacee",label:"Crustacee și produse derivate"},{id:"oua",label:"Ouă și produse derivate"},{id:"peste",label:"Pește și produse derivate"},{id:"arahide",label:"Arahide și produse derivate"},{id:"soia",label:"Soia și produse derivate"},{id:"lapte",label:"Lapte și produse derivate (inclusiv lactoză)"},{id:"nuci",label:"Fructe cu coajă lemnoasă"},{id:"telina",label:"Țelină și produse derivate"},{id:"mustar",label:"Muștar și produse derivate"},{id:"susan",label:"Semințe de susan și produse derivate"},{id:"sulfiti",label:"Dioxid de sulf și sulfiți (>10 mg/kg sau mg/l)"},{id:"lupin",label:"Lupin și produse derivate"},{id:"moluste",label:"Moluște și produse derivate"}],Ae=`
.fcd{max-width:180mm;margin:0 auto;font-size:10.5pt;line-height:1.45}
.fcd h1.doc-title{font-size:13pt;margin-bottom:4mm}
.fcd .voluntary{margin:0 0 4mm;padding:2mm 3mm;border:1px solid #64748b;background:#f8fafc;font-size:9pt;color:#334155}
.fcd p{margin:0 0 2.5mm}
.fcd .block{margin:3mm 0}
.fcd .label{font-weight:700}
.fcd ul{margin:1mm 0 2mm;padding-left:5mm}
.fcd .sign{margin-top:8mm}
.fcd .sign-line{margin-top:14mm;border-top:1px solid #000;width:70mm;padding-top:1mm;font-size:9pt;color:#475569}
`;function ut(t){const e=new Set(t);return Se.filter(a=>e.has(a.id)).map(a=>a.label)}function pt(t){const e=t.shelf_life_date?u(t.shelf_life_date)??t.shelf_life_date:"………………";return t.shelf_life_kind==="dlc"?`Data limită de consum: ${e}`:`Data durabilității minimă: ${e}`}function g(t,e){const a=(e??"").trim();return`<p><span class="label">${n(t)}:</span> ${a?n(a):"………………"}</p>`}function Aa(t){const e=ut(t.allergen_ids),a=["DECLARAȚIE DE CONFORMITATE (document voluntar)","",`Producător: ${t.producer_name.trim()}`];t.producer_tax_id?.trim()&&a.push(`CUI: ${t.producer_tax_id.trim()}`),t.producer_address?.trim()&&a.push(`Sediu / punct de lucru: ${t.producer_address.trim()}`),t.producer_sanitary_auth?.trim()&&a.push(`Nr. înregistrare / autorizare sanitar-veterinară: ${t.producer_sanitary_auth.trim()}`),a.push("",`Produs: ${t.product_name.trim()}`),t.product_code?.trim()&&a.push(`Cod intern: ${t.product_code.trim()}`),t.batch_lot?.trim()&&a.push(`Lot: ${t.batch_lot.trim()}`),t.manufacture_date?.trim()&&a.push(`Data fabricației: ${u(t.manufacture_date)??t.manufacture_date}`),a.push("","Ingrediente:",t.ingredients.trim()),a.push("",e.length?`Alergeni (conform Reg. (UE) 1169/2011, anexa II): ${e.join("; ")}`:"Alergeni (anexa II): nu sunt declarați în produs."),a.push(pt(t)),t.storage_conditions?.trim()&&a.push(`Condiții de păstrare: ${t.storage_conditions.trim()}`),t.quantity_packaging?.trim()&&a.push(`Cantitate / ambalare: ${t.quantity_packaging.trim()}`),a.push("",`Document tehnic normativ de referință: ${t.reference_document.trim()}`),a.push("","Declar pe propria răspundere că produsul descris mai sus este conform cu documentul tehnic normativ indicat."),t.buyer_name?.trim()&&a.push("",`Destinatar (cumpărător): ${t.buyer_name.trim()}`);const i=[t.place?.trim(),t.declaration_date?u(t.declaration_date)??t.declaration_date:""].filter(Boolean).join(", ");return i&&a.push("",i),(t.signatory_name?.trim()||t.signatory_role?.trim())&&a.push("",`${t.signatory_name?.trim()??""}${t.signatory_role?.trim()?`, ${t.signatory_role.trim()}`:""}`),a.push("","Semnătură: ________________________________"),a}function Ce(t,e,a={}){const i=ut(t.allergen_ids),r=i.length?`<ul>${i.map(l=>`<li>${n(l)}</li>`).join("")}</ul>`:'<p class="muted">Nu sunt declarați alergeni pentru acest produs.</p>',s=`<div class="fcd">
<p class="voluntary">Document voluntar — nu este o declarație CE și nu înlocuiește etichetarea obligatorie.</p>
<h1 class="doc-title">Declarație de conformitate</h1>
<div class="block">
${g("Producător",t.producer_name)}
${g("Cod de identificare fiscală",t.producer_tax_id)}
${g("Sediu / punct de lucru",t.producer_address)}
${g("Nr. înregistrare / autorizare sanitar-veterinară",t.producer_sanitary_auth)}
</div>
<div class="block">
${g("Produs",t.product_name)}
${g("Cod intern",t.product_code)}
${g("Lot",t.batch_lot)}
${g("Data fabricației",t.manufacture_date?u(t.manufacture_date)??t.manufacture_date:void 0)}
</div>
<div class="block">
<p class="label">Ingrediente:</p>
<p>${n(t.ingredients.trim())}</p>
</div>
<div class="block">
<p class="label">Alergeni (Reg. (UE) 1169/2011, anexa II):</p>
${r}
</div>
<div class="block">
<p>${n(pt(t))}</p>
${g("Condiții de păstrare",t.storage_conditions)}
${g("Cantitate / ambalare",t.quantity_packaging)}
</div>
<div class="block">
${g("Document tehnic normativ de referință",t.reference_document)}
</div>
<p>Subsemnatul/a, reprezentant al producătorului, declar pe propria răspundere că produsul descris este conform cu documentul tehnic normativ indicat.</p>
${t.buyer_name?.trim()?g("Cumpărător (destinatar)",t.buyer_name):""}
${g("Loc",t.place)}
${g("Data",t.declaration_date?u(t.declaration_date)??t.declaration_date:void 0)}
<div class="sign">
${g("Nume",t.signatory_name)}
${g("Funcție",t.signatory_role)}
<p class="sign-line">Semnătură</p>
</div>
</div>`;return v({kind:"food_conformity",title:`Declarație de conformitate — ${t.product_name.trim()}`,expiresAt:e.expires_at,body:s,css:Ae,local:a.local})}const Pe=["Ianuarie","Februarie","Martie","Aprilie","Mai","Iunie","Iulie","August","Septembrie","Octombrie","Noiembrie","Decembrie"];function De(t,e){return new Date(e,t,0).getDate()}const X={frigider:"Frigider",congelator:"Congelator",vitrina:"Vitrină",altul:"Altul"};function bt(t,e){return`${Pe[t-1]??String(t)} ${e}`}function Ie(t,e,a){if(a)return"";const i=[];return t!==void 0&&Number.isFinite(t)&&i.push(`min ${t} °C`),e!==void 0&&Number.isFinite(e)&&i.push(`max ${e} °C`),n(i.join(" / ")||"—")}function Ne(t,e,a={}){const i=a.blank??!1,r=a.landscape??!1,s=De(t.month,t.year),l=(t.appliances.length?t.appliances:[{name:"",kind:"frigider",days:[]}]).map(d=>{const m=i?"":n(d.name||X[d.kind]||"Aparat"),_=i?"":n(X[d.kind]??d.kind),b=Ie(d.temp_min,d.temp_max,i);return`<div class="appliance-block">
<p class="appliance-title"><b>${m}</b> ${_?`<span class="muted">(${_})</span>`:""} — ${b}</p>
<table class="doc">
<thead>
<tr>
<th rowspan="2">Ziua</th>
<th colspan="2">Dimineața</th>
<th colspan="2">Seara</th>
<th rowspan="2">Observații / acțiuni</th>
</tr>
<tr>
<th>Temp. °C</th>
<th>Parafă</th>
<th>Temp. °C</th>
<th>Parafă</th>
</tr>
</thead>
<tbody>
${Array.from({length:s},(x,A)=>{const gt=A+1,$t=i?[]:d.days?.length?d.days:t.days,C=i?null:$t[A],yt=i?"":n(C?.morning_temp??""),kt=i?"":n(C?.morning_initials??""),zt=i?"":n(C?.evening_temp??""),xt=i?"":n(C?.evening_initials??""),wt=i?"":n(C?.notes??"");return`<tr>
<td class="ctr">${gt}</td>
<td class="ctr">${yt}</td>
<td class="ctr">${kt}</td>
<td class="ctr">${zt}</td>
<td class="ctr">${xt}</td>
<td>${wt}</td>
</tr>`}).join(`
`)}
</tbody>
</table>
</div>`}).join(`
`),o=`<h1 class="doc-title">Grafic de temperatură frigider și congelator</h1>
<p class="muted ctr">Model lunar de lucru — nu este un formular numit în lege</p>
<div class="doc-meta">
<span><b>Firmă:</b> ${i?"":n(t.company)}</span>
<span><b>CUI:</b> ${i?"":n(t.company_tax_id??"")}</span>
</div>
<div class="doc-meta">
<span><b>Punct de lucru:</b> ${i?"":n(t.location??"")}</span>
<span><b>Luna:</b> ${i?"":n(bt(t.month,t.year))}</span>
</div>
${l}
<div class="signs">
<div><b>Responsabil:</b> ${i?"":n(t.responsible_name??"")}<br/><b>Funcție:</b> ${i?"":n(t.responsible_role??"")}<span>Semnătură</span></div>
</div>`;return v({kind:"fridge_temp_log",title:`Grafic temperatură${i?" (model gol)":""}`,expiresAt:e.expires_at,body:o,local:a.local,landscape:r,css:".appliance-block{margin-top:5mm;break-inside:avoid}.appliance-title{margin:0 0 2mm;font-size:9.5pt}"})}function Ee(t,e,a={}){const i=a.blank??!1,r=t.zones.map(d=>d.name).filter(Boolean),s=i?Array.from({length:20},()=>"<tr><td></td><td></td><td></td><td></td><td></td></tr>").join(`
`):t.rows.map(d=>{const m=d.done?"✓":"";return`<tr>
<td>${n(d.date??"")}</td>
<td>${n(d.zone??"")}</td>
<td class="ctr">${m}</td>
<td class="ctr">${n(d.initials??"")}</td>
<td>${n(d.notes??"")}</td>
</tr>`}).join(`
`),l=i?"":n(r.join("; ")),o=`<h1 class="doc-title">Grafic de curățenie și dezinfecție</h1>
<p class="muted ctr">Model lunar opțional — nu este un formular numit în lege</p>
<div class="doc-meta">
<span><b>Firmă:</b> ${i?"":n(t.company)}</span>
<span><b>Punct de lucru:</b> ${i?"":n(t.location??"")}</span>
<span><b>Luna:</b> ${i?"":n(bt(t.month,t.year))}</span>
</div>
<p class="note"><b>Zone / echipamente:</b> ${l}</p>
<table class="doc">
<thead>
<tr>
<th>Data</th>
<th>Zonă / echipament</th>
<th>Bifat</th>
<th>Parafă</th>
<th>Observații</th>
</tr>
</thead>
<tbody>
${s}
</tbody>
</table>
<div class="signs">
<div><b>Responsabil:</b> ${i?"":n(t.responsible_name??"")}<br/><b>Funcție:</b> ${i?"":n(t.responsible_role??"")}<span>Semnătură</span></div>
</div>`;return v({kind:"fridge_cleaning_log",title:`Grafic curățenie${i?" (model gol)":""}`,expiresAt:e.expires_at,body:o,local:a.local})}function _t(t){const e=t.qty_generated;if(e===void 0||!Number.isFinite(e))return;const a=t.qty_valorificat??0,i=t.qty_eliminat??0,r=e-a-i;return Number.isFinite(r)?r:void 0}function Ca(t,e){if(t.qty_generated===void 0)return;const a=_t(t);if(a!==void 0&&a<0)throw new Error(`${e}: cantitatea rămasă în stoc nu poate fi negativă.`);const i=[t.qty_generated,t.qty_valorificat,t.qty_eliminat,t.qty_predat];for(const r of i)if(r!==void 0&&r<0)throw new Error(`${e}: cantitățile nu pot fi negative.`)}const L=["Ianuarie","Februarie","Martie","Aprilie","Mai","Iunie","Iulie","August","Septembrie","Octombrie","Noiembrie","Decembrie"],Re=`
.doc-title-main{font-size:13pt;text-align:center;letter-spacing:0.02em;margin:0 0 4mm}
.doc-subtitle{font-size:11pt;text-align:center;font-weight:700;margin:0 0 3mm}
.cap-title{font-size:8.5pt;font-weight:700;margin:1.5mm 0 0.75mm;text-transform:uppercase}
table.doc-evidenta{font-size:6.5pt}
table.doc-evidenta th,table.doc-evidenta td{padding:0.5mm 0.45mm;border:1px solid #000;vertical-align:middle}
table.doc-evidenta th{font-weight:600;text-align:center}
table.doc-evidenta thead{break-inside:avoid;break-after:avoid}
table.doc-evidenta td.num{text-align:right;white-space:nowrap}
.waste-block{margin-bottom:3mm}
.waste-block+.waste-block{break-before:page}
.waste-block-head{break-inside:avoid;break-after:avoid}
.doc-print-made{display:none;font-size:7pt;text-align:center;color:#64748b;margin-top:3mm;break-inside:avoid;break-before:avoid}
.doc-print-made a{color:#0f172a;font-weight:700;text-decoration:none}
@media print{
main.sheet>.g-footer{display:none!important}
.doc-print-made{display:block}
}
.meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:1mm 4mm;font-size:8.5pt;margin-bottom:2mm}
.meta-grid b{font-weight:600}
.note-leg{font-size:6pt;line-height:1.25;margin-top:1mm}
`;function S(t,e){return e||t===void 0||!Number.isFinite(t)||t===0?"":n(h(t))}function Te(t,e,a){const i=t.month;return L.map((r,s)=>{const l=s+1,o=!a&&l===i,d=o?e.qty_generated:void 0,m=o?e.qty_valorificat:void 0,_=o?e.qty_eliminat:void 0;let b=o?_t(e):void 0;return o&&b!==void 0&&b<0&&(b=void 0),`<tr>
<td class="ctr">${l}</td>
<td>${n(r)}</td>
<td class="num">${S(d,a)}</td>
<td class="num">${S(m,a)}</td>
<td class="num">${S(_,a)}</td>
<td class="num">${S(b,a)}</td>
</tr>`}).join(`
`)}function Le(t,e,a){const i=t.month;return L.map((r,s)=>{const l=s+1,o=!a&&l===i;return`<tr>
<td class="ctr">${l}</td>
<td>${n(r)}</td>
<td class="num">${S(o?e.qty_valorificat:void 0,a)}</td>
<td>${o?n(e.valorificare_operation??""):""}</td>
<td>${o?n([e.valorificare_agent,e.valorificare_contract].filter(Boolean).join(" — ")):""}</td>
</tr>`}).join(`
`)}function Oe(t,e,a){const i=t.month;return L.map((r,s)=>{const l=s+1,o=!a&&l===i;return`<tr>
<td class="ctr">${l}</td>
<td>${n(r)}</td>
<td class="num">${S(o?e.qty_eliminat:void 0,a)}</td>
<td>${o?n(e.eliminare_operation??""):""}</td>
<td>${o?n([e.eliminare_agent,e.eliminare_contract].filter(Boolean).join(" — ")):""}</td>
</tr>`}).join(`
`)}function je(t,e,a,i=""){const r=a?"":n(e.code),s=a?"":n(e.name),l=a?"":n(e.physical_state??""),o=a?"":n(e.unit??""),d=a?"":n(t.company),m=a?"":n(String(t.year)),_=a?"":n(t.company_tax_id??""),b=a?"":n(t.location??"");return`<div class="waste-block">
<div class="waste-block-head">
<h2 class="doc-subtitle">EVIDENȚA GESTIUNII DEȘEURILOR</h2>
<div class="meta-grid">
<div><b>Agentul economic:</b> ${d}</div>
<div><b>Anul:</b> ${m}</div>
<div><b>CUI:</b> ${_}</div>
<div><b>Punct de lucru:</b> ${b}</div>
<div><b>Tipul de deșeu:</b> ${s}</div>
<div><b>Cod deșeu</b> (lista deșeurilor, art. 7 OUG nr. 92/2021 și Decizia 2000/532/CE): ${r}</div>
<div><b>Starea fizică:</b> ${l}</div>
<div><b>Unitatea de măsură:</b> ${o}</div>
</div>
</div>
<p class="cap-title">Capitolul 1 — Generarea deșeurilor</p>
<table class="doc doc-evidenta">
<thead>
<tr>
<th rowspan="2">Nr.</th>
<th rowspan="2">Luna</th>
<th colspan="4">Cantitatea de deșeuri</th>
</tr>
<tr>
<th>Generate</th>
<th>din care: valorificată</th>
<th>eliminată final</th>
<th>rămasă în stoc</th>
</tr>
</thead>
<tbody>
${Te(t,e,a)}
<tr>
<td></td>
<td><b>TOTAL AN</b></td>
<td class="num"></td>
<td class="num"></td>
<td class="num"></td>
<td class="num"></td>
</tr>
</tbody>
</table>
<p class="cap-title">Capitolul 3 — Valorificarea deșeurilor</p>
<table class="doc doc-evidenta">
<thead>
<tr>
<th>Nr.</th>
<th>Luna</th>
<th>Cantitatea de deșeu valorificată</th>
<th>Operația de valorificare (anexa nr. 3 OUG nr. 92/2021)</th>
<th>Agentul economic care efectuează operația</th>
</tr>
</thead>
<tbody>
${Le(t,e,a)}
<tr>
<td></td>
<td><b>TOTAL AN</b></td>
<td class="num"></td>
<td></td>
<td></td>
</tr>
</tbody>
</table>
<p class="cap-title">Capitolul 4 — Eliminarea deșeurilor</p>
<table class="doc doc-evidenta">
<thead>
<tr>
<th>Nr.</th>
<th>Luna</th>
<th>Cantitatea de deșeu eliminată</th>
<th>Operația de eliminare (anexa nr. 7 OUG nr. 92/2021)</th>
<th>Agentul economic care efectuează operația</th>
</tr>
</thead>
<tbody>
${Oe(t,e,a)}
<tr>
<td></td>
<td><b>TOTAL AN</b></td>
<td class="num"></td>
<td></td>
<td></td>
</tr>
</tbody>
</table>
<p class="note-leg">Capitolul 2 (stocare provizorie, tratare și transport) din modelul oficial se completează când este cazul; pentru deșeuri predate direct către operatori autorizați, cantitățile se reflectă la capitolele 3 și 4.</p>
${i}
</div>`}function Fe(t,e,a={}){const i=a.blank??!1,r=i?[{code:"",name:""}]:t.rows.length?t.rows:[{code:"",name:""}],s=St("evidenta_deseuri",a.local??!1),l=`<p class="doc-print-made">Generat cu <a href="${n(s)}">tapselo.com</a></p>`,o=r.map((m,_)=>je(t,m,i,_===r.length-1?l:"")).join(`
`),d=L[t.month-1]??String(t.month);return v({kind:"evidenta_deseuri",title:i?"Evidența gestiunii deșeurilor — model":`Evidența gestiunii deșeurilor — ${d} ${t.year}`,expiresAt:e.expires_at,body:o,css:Re,local:a.local,margin:"8mm"})}const Be=1,Me=2,Ue=3;function Ve(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"")}function qe(t){return String.fromCharCode(65+t)}function He(t,e,a){if(t===null||t==="")return"";if(typeof t=="number")return`<c r="${e}" s="${a?Ue:Me}"><v>${t}</v></c>`;const i=typeof t=="string"?t:t.text;return`<c r="${e}" t="inlineStr"${a||typeof t!="string"?` s="${Be}"`:""}><is><t xml:space="preserve">${Ve(i)}</t></is></c>`}function Ge(t){const e=K(t),a=[[{text:"Registrul de casă",bold:!0}],["Unitatea:",t.company,null,"Data:",u(t.date)??t.date],["Contul:","5311 Casa în lei",null,"Valori în lei"],[],["Nr. crt.","Nr. act casă","Nr. anexe","Explicații","Încasări","Plăți","Sold"],[null,null,null,"Report/Sold ziua precedentă",null,null,t.opening_balance]],i=new Set([4]);if(t.entries.forEach((r,s)=>{a.push([s+1,r.doc,r.annexes??null,r.description,r.receipt??null,r.payment??null,e.balances[s]])}),i.add(a.length),a.push(["TOTAL",null,null,null,e.total_receipts,e.total_payments,null]),i.add(a.length),a.push(["Sold final",null,null,null,null,null,e.closing_balance]),e.warnings.length){a.push([]);for(const r of e.warnings)a.push([{text:`Atenție: ${r}`,bold:!0}])}return a.push([],["Casier (nume, prenume, semnătura)",null,null,"Compartiment financiar-contabil (nume, prenume, semnătura)"]),{rows:a,boldRows:i}}function We(t,e){return`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<cols><col min="1" max="1" width="9" customWidth="1"/><col min="2" max="3" width="13" customWidth="1"/><col min="4" max="4" width="42" customWidth="1"/><col min="5" max="7" width="14" customWidth="1"/></cols>
<sheetData>${t.map((i,r)=>`<row r="${r+1}">${i.map((s,l)=>He(s,`${qe(l)}${r+1}`,e.has(r))).join("")}</row>`).join("")}</sheetData>
<pageSetup paperSize="9" orientation="portrait"/>
</worksheet>`}const Xe=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,Ke=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,Ze=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="Registru" sheetId="1" r:id="rId1"/></sheets>
</workbook>`,Je=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,Qe=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
</cellXfs>
</styleSheet>`,Ye="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";function ta(t){const{rows:e,boldRows:a}=Ge(t);return At({"[Content_Types].xml":w(Xe),"_rels/.rels":w(Ke),"xl/workbook.xml":w(Ze),"xl/_rels/workbook.xml.rels":w(Je),"xl/styles.xml":w(Qe),"xl/worksheets/sheet1.xml":w(We(e,a))})}function ea(t,e){const a=document.createElement("a");a.href=URL.createObjectURL(t),a.download=e,a.rel="noopener",document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}const $={kind:"local",payload:null,expires_at:null};function aa(t){return Ct(t,{...$},{local:!0})}function ia(t){return Ht(t,{...$},{local:!0})}function f(t){const e=window.open("","_blank");return e?(e.opener=null,e.document.open(),e.document.write(t),e.document.close(),!0):!1}function Pa(t,e){const a=new Blob([ta(t)],{type:Ye}),i=t.date.replace(/-/g,"");ea(a,`registru-de-casa-${i}.xlsx`)}function Da(t){return f(ia(t))}function na(t,e="A4",a=!1){return ze(t,{...$},{local:!0,pageSize:e,blank:a})}function Ia(t,e="A4"){return f(na(t,e))}function Na(t){return f(aa(t))}function ht(t,e=!1){return we(t,{...$},{local:!0,blank:e})}function Ea(t){return f(ht(t))}function Ra(t){return f(ht(t,!0))}function ra(t,e="A4",a=!1){return Ut(t,{...$},{local:!0,pageSize:e,blank:a})}function Ta(t,e="A4"){return f(ra(t,e))}function sa(t,e="A4",a=!1){return Rt(t,{...$},{local:!0,pageSize:e,blank:a})}function La(t,e="A4"){return f(sa(t,e))}function la(t){return Ce(t,{...$},{local:!0})}function Oa(t){return f(la(t))}function ft(t,e=!1,a=!0){return Ne(t,{...$},{local:!0,blank:e,landscape:a})}function ja(t,e=!0){return f(ft(t,!1,e))}function Fa(t,e=!0){return f(ft(t,!0,e))}function oa(t,e=!1){return Ee(t,{...$},{local:!0,blank:e})}function Ba(t){return f(oa(t))}function da(t,e=!1){return Zt(t,{...$},{local:!0,blank:e})}function Ma(t){return f(da(t))}function ca(t,e=!1){return oe(t,{...$},{local:!0,blank:e})}function Ua(t){return f(ca(t))}function ma(t,e=!1){return Yt(t,{...$},{local:!0,blank:e})}function Va(t){return f(ma(t))}function ua(t,e=!1){return te(t,{...$},{local:!0,blank:e})}function qa(t){return f(ua(t))}function pa(t,e=!1){return pe(t,{...$},{local:!0,blank:e})}function Ha(t){return f(pa(t))}function ba(t,e=!1){return ne(t,{...$},{local:!0,blank:e})}function Ga(t){return f(ba(t))}function vt(t,e=!1){return Fe(t,{...$},{local:!0,blank:e})}function Wa(t){return f(vt(t))}function Xa(t){return f(vt(t,!0))}export{ga as A,Sa as B,$a as C,Na as D,Pa as E,K as F,Ua as G,ca as H,xa as I,ea as J,Aa as K,Oa as L,Fa as M,ft as N,ja as O,j as P,oa as Q,Ba as R,De as S,vt as T,Xa as U,Wa as V,Ca as W,Ye as X,jt as a,Dt as b,La as c,Ta as d,Ea as e,Ra as f,Ia as g,Va as h,ya as i,ma as j,qa as k,ka as l,ua as m,Da as n,f as o,_e as p,Vt as q,Ga as r,ba as s,za as t,Ha as u,pa as v,xe as w,wa as x,Ma as y,da as z};
