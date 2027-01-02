import{t as N}from"./analytics-client.B8J1CM36.js";import{o as te}from"./document-export.BUE5TPFF.js";import{b as ie}from"./ean13.B4RN-fHp.js";import{r as x}from"./validate.DTKHC8TJ.js";import{r as ne,b as L}from"./page.Dffz9k5d.js";import{e as s}from"./offers-render.cbyykx6F.js";import{p as b}from"./parse.BiJpCU7F.js";import{r as H}from"./barcode-generator.BqqHcmal.js";const U={g:{factor:.001,per:"kg"},kg:{factor:1,per:"kg"},ml:{factor:.001,per:"l"},cl:{factor:.01,per:"l"},l:{factor:1,per:"l"},buc:{factor:1,per:"buc"}};function F(e){if(e.unit_quantity&&e.unit_label&&U[e.unit_label]){const{factor:i,per:n}=U[e.unit_label],l=e.unit_quantity*i;return l<=0?null:{value:x(e.price/l),per:n}}const t=(e.unit??"").trim().toLowerCase();return t==="kg"||t==="l"?{value:x(e.price),per:t}:null}function le(e){return!e.unit_quantity||!e.unit_label?"":`${String(e.unit_quantity).replace(".",",")} ${e.unit_label}`}function z(e){const t=L(e),i=t.lastIndexOf(",");return i===-1?[t,"00"]:[t.slice(0,i),t.slice(i+1)]}function re(e,t){const i=F(e),n=e.ean&&e.ean.length===13?ie(e.ean):null,l=e.ean&&!n?e.ean:"",r=le(e),a=e.previous_price!==void 0&&e.previous_price>e.price?`<p class="prior">Preț anterior: <s>${s(L(e.previous_price))} lei</s></p>`:"";if(e.sold_bulk){const p=i??{value:x(e.price),per:e.unit==="l"?"l":"kg"},[v,w]=z(p.value);return`<article class="lbl lbl-bulk">
<h2>${s(e.name)}${r?` <small>${s(r)}</small>`:""}</h2>
<p class="price"><b>${s(v)}</b><sup>,${s(w)}</sup><span>lei / ${s(p.per)}</span></p>
${a}
${n?`<div class="bc">${n}</div>`:l?`<p class="ean">EAN ${s(l)}</p>`:""}
</article>`}const[u,o]=z(e.price),c=i&&!(t?.omitEmptyUnitLine&&i.value===x(e.price))?`<p class="up">Preț unitar: <b>${s(L(i.value))} lei / ${s(i.per)}</b></p>`:t?.omitEmptyUnitLine?"":'<p class="up">Preț unitar: ............ lei / kg</p>';return`<article class="lbl">
<h2>${s(e.name)}${r?` <small>${s(r)}</small>`:""}</h2>
<p class="price"><b>${s(u)}</b><sup>,${s(o)}</sup><span>lei / ${s(e.unit)}</span></p>
${c}
${a}
${n?`<div class="bc">${n}</div>`:l?`<p class="ean">EAN ${s(l)}</p>`:""}
</article>`}const ae=`
.labels{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border-top:1px dashed #94a3b8;border-left:1px dashed #94a3b8}
.lbl{display:flex;flex-direction:column;height:38mm;padding:2mm 3mm;border-right:1px dashed #94a3b8;border-bottom:1px dashed #94a3b8;overflow:hidden;break-inside:avoid}
.lbl h2{margin:0;font-size:9.5pt;line-height:1.2;font-weight:700;max-height:2.4em;overflow:hidden;overflow-wrap:anywhere}
.lbl h2 small{font-weight:400;color:#334155}
.price{display:flex;align-items:flex-start;gap:.5mm;margin:1mm 0 0;line-height:1}
.price b{font-size:24pt;font-weight:900;letter-spacing:-.02em}
.price sup{font-size:12pt;font-weight:800;margin-top:1mm}
.price span{align-self:flex-end;margin-left:1.5mm;font-size:8pt;font-weight:700}
.up{margin:1mm 0 0;font-size:7.5pt}
.prior{margin:1mm 0 0;font-size:7.5pt;color:#475569}
.prior s{text-decoration:line-through}
.bc{margin-top:auto;height:11mm}
.bc svg{display:block;height:100%;width:auto}
.ean{margin:auto 0 0;font-size:7pt;font-family:ui-monospace,Menlo,Consolas,monospace}
.lbl-note{margin:0 0 3mm;font-size:9pt}
@media print{.labels{border-color:#cbd5e1}.lbl{border-color:#cbd5e1}.lbl-note{display:none}}
`,R=Math.round(210/25.4*96),oe=`
@media screen{
body[data-kind="labels"]{background:#fff}
body[data-kind="labels"] .sheet{width:210mm;max-width:210mm;min-width:210mm;margin:0;padding:8mm 6mm;box-shadow:none}
}
`,D=18,m=10,se=`
.lbl h2{
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;
  overflow:hidden;text-overflow:ellipsis;word-break:break-word;
  max-height:none!important;line-height:1.15;min-height:0;
  flex:0 1 auto;
}
.lbl:has(.up):has(.prior) h2{-webkit-line-clamp:1}
.lbl .price{margin:.5mm 0 0}
.lbl .up{margin:.35mm 0 0;font-size:7pt;line-height:1.15}
.lbl:has(.prior) .prior{margin:.35mm 0 1mm;font-size:7pt;line-height:1.15}
.lbl .price,.lbl .up,.lbl .prior{flex-shrink:0}
.lbl .bc{
  margin-top:auto;flex-shrink:0;
  height:${m}mm;min-height:${m}mm;max-height:${m}mm;
  display:flex;align-items:flex-end;justify-content:flex-start;width:100%;
}
.lbl .bc svg{
  display:block;flex-shrink:0;
  height:${m}mm;min-height:${m}mm;
  width:auto;min-width:${D}mm;
}
.lbl .price span{max-width:13mm;line-height:1.05;flex-shrink:0}
`,ce=`
.lbl h2{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;text-overflow:ellipsis;word-break:break-word;max-height:none;line-height:1.15}
.lbl .up,.lbl .prior{font-size:8pt;line-height:1.15}
.lbl:has(.prior) .prior{margin-bottom:1mm}
.lbl .price{flex-wrap:wrap;row-gap:.5mm}
.lbl .price b{max-width:100%;font-size:28pt}
.lbl .price span{align-self:flex-end;margin-left:0;max-width:none;white-space:nowrap}
.lbl .bc{
  margin-top:auto;flex-shrink:0;
  height:${m}mm;min-height:${m}mm;max-height:${m}mm;
  display:flex;align-items:flex-end;
}
.lbl .bc svg{
  display:block;flex-shrink:0;
  height:${m}mm;min-height:${m}mm;
  width:auto;min-width:${D}mm;
}
`,ue=`
.labels{display:grid;grid-template-columns:repeat(2,1fr);gap:0;border-top:1px dashed #94a3b8;border-left:1px dashed #94a3b8}
.lbl{display:flex;flex-direction:column;min-height:68mm;padding:4mm 5mm;border-right:1px dashed #94a3b8;border-bottom:1px dashed #94a3b8;overflow:hidden;break-inside:avoid}
.lbl h2{margin:0;font-size:12pt;line-height:1.25;font-weight:700;max-height:2.5em;overflow:hidden;overflow-wrap:anywhere}
.lbl h2 small{font-weight:400;color:#334155}
.price{display:flex;align-items:flex-start;gap:.5mm;margin:2mm 0 0;line-height:1}
.price b{font-size:32pt;font-weight:900;letter-spacing:-.02em}
.price sup{font-size:16pt;font-weight:800;margin-top:2mm}
.price span{align-self:flex-end;margin-left:2mm;font-size:10pt;font-weight:700}
.up{margin:2mm 0 0;font-size:9pt}
.prior{margin:2mm 0 0;font-size:9pt;color:#475569}
.prior s{text-decoration:line-through}
.bc{margin-top:auto;height:14mm}
.bc svg{display:block;height:100%;width:auto}
.ean{margin:auto 0 0;font-size:8pt;font-family:ui-monospace,Menlo,Consolas,monospace}
.lbl-note{margin:0 0 3mm;font-size:9pt}
@media print{.labels{border-color:#cbd5e1}.lbl{border-color:#cbd5e1}.lbl-note{display:none}}
`;function de(e,t,i){const n=i?.local===!0,l=i?.layout==="8"&&n?"8":"21",a=`${l==="8"?'<p class="lbl-note no-print muted">Taie etichetele pe liniile punctate. 8 etichete pe pagină A4.</p>':'<p class="lbl-note no-print muted">Taie etichetele pe liniile punctate. 21 de etichete pe pagină A4.</p>'}
<section class="labels">
${e.products.map(o=>re(o,{omitEmptyUnitLine:!0})).join(`
`)}
</section>`,u=oe+(l==="8"?ce:se);return ne({kind:"labels",title:"Etichete de raft",expiresAt:t.expires_at,body:a,css:(l==="8"?ue:ae)+u,margin:"8mm 6mm",local:n})}const A=1,Q=21,X=63,me=210,pe="Completează cantitatea din ambalaj pentru prețul pe kg sau litru.",he="Prețul anterior trebuie să fie mai mare decât prețul de vânzare.",fe="Maximum 210 de etichete (număr de rânduri × copii). Reduce numărul de etichete per rând sau șterge rânduri.",be="Poți imprima cel mult 21 de etichete per rând; am setat numărul la 21.";function I(e){return Number.isFinite(e)?Math.min(Q,Math.max(A,Math.round(e))):A}function ge(e,t){let i=null;const n=e.eanRaw.trim();if(n){const c=H(n);c.ok||(i=c.message)}let l=null;if(e.previousPriceRaw.trim()&&t!==null){const c=b(e.previousPriceRaw,2);c.kind==="ok"&&c.value<=t&&(l=he)}const r=b(e.packQtyRaw,3),a=!e.soldBulk&&e.saleUnit==="buc"&&r.kind==="ok"&&r.value>0&&e.packUnit,u={price:t??0,unit:e.saleUnit,unit_quantity:a?r.value:void 0,unit_label:a?e.packUnit:void 0},o=t!==null&&t>0&&!e.soldBulk&&!F(u);return{eanWarning:i,previousPriceWarning:l,unitHint:o}}function $(e){return e.soldBulk&&e.saleUnit==="buc"?{...e,saleUnit:"kg"}:e}function ye(e){e=$(e);const t=b(e.priceRaw,2);if(t.kind!=="ok"||t.value<=0)return null;const i=e.name.trim();if(!i)return null;const n=b(e.packQtyRaw,3),l=!e.soldBulk&&e.saleUnit==="buc"&&n.kind==="ok"&&n.value>0&&e.packUnit;let r;const a=e.eanRaw.trim();if(a){const o=H(a);o.ok?r=o.value:/^\d{13}$/.test(a.replace(/[\s-]/g,""))&&(r=a.replace(/[\s-]/g,""))}let u;if(e.previousPriceRaw.trim()){const o=b(e.previousPriceRaw,2);o.kind==="ok"&&o.value>t.value&&(u=o.value)}return{name:i,price:t.value,unit:e.saleUnit,unit_quantity:l?n.value:void 0,unit_label:l?e.packUnit:void 0,ean:r,sold_bulk:e.soldBulk||void 0,previous_price:u}}function ve(e,t){const i=[];for(let n=0;n<e.length;n++){const l=I(t[n]??1);for(let r=0;r<l;r++)i.push(e[n])}return i}function we(e){return e.reduce((t,i)=>t+I(i),0)}function ke(e,t="21"){return de({products:e},{expires_at:null},{local:!0,layout:t})}function Se(e){const t=[],i=[];for(const n of e){if(!n.name.trim()&&!n.priceRaw.trim())continue;const l=ye(n);if(!l)return null;t.push(l);const r=b(n.copiesRaw,0);i.push(r.kind==="ok"?r.value:A)}return t.length?{payload:{products:t},copies:i}:null}const j="tapselo_shelf_labels_v1",_e=350,g=document.getElementById("sl-rows"),xe=document.getElementById("sl-row-template"),q=document.getElementById("sl-preview-viewport"),f=document.getElementById("sl-preview-scaler"),d=document.getElementById("sl-preview-frame"),G=document.getElementById("sl-preview-placeholder"),h=document.getElementById("sl-global-err"),M=document.getElementById("sl-print"),B=document.getElementById("sl-pdf"),V=document.getElementById("sl-layout");let O=!1;function $e(e,t){let i;return()=>{i&&clearTimeout(i),i=setTimeout(e,t)}}function C(e){const t=e.querySelector(".sl-bulk");return{name:e.querySelector(".sl-name").value,priceRaw:e.querySelector(".sl-price").value,saleUnit:e.querySelector(".sl-sale-unit").value,packQtyRaw:e.querySelector(".sl-qty").value,packUnit:e.querySelector(".sl-pack-unit").value,soldBulk:t.checked,eanRaw:e.querySelector(".sl-ean").value,previousPriceRaw:e.querySelector(".sl-prior").value,copiesRaw:e.querySelector(".sl-copies").value}}function T(e,t){const i=e.querySelector(".sl-sale-unit"),n=i.querySelector('option[value="buc"]');t?(i.value==="buc"&&(i.value="kg"),n.disabled=!0):n.disabled=!1}function Y(e,t){const i=t+1,n=e.querySelector(".sl-row-title");n.textContent=`Produs ${i}`;const l=e.querySelector(".sl-name");l.id=`sl-name-${t}`,l.setAttribute("aria-label",`Denumire produs, rândul ${i}`);const r=e.querySelector(".sl-price");r.id=`sl-price-${t}`,r.setAttribute("aria-label",`Preț de vânzare în lei, rândul ${i}`);const a=e.querySelector(".sl-qty");a.id=`sl-qty-${t}`,a.setAttribute("aria-label",`Cantitate în ambalaj, rândul ${i}`);const u=e.querySelector(".sl-ean");u.id=`sl-ean-${t}`,u.setAttribute("aria-label",`Cod de bare EAN-13, rândul ${i}`);const o=e.querySelector(".sl-prior");o.id=`sl-prior-${t}`,o.setAttribute("aria-label",`Preț anterior în lei, rândul ${i}`);const c=e.querySelector(".sl-copies");c.id=`sl-copies-${t}`,c.setAttribute("aria-label",`Număr de etichete, rândul ${i}`);const p=e.querySelector(".sl-bulk");p.id=`sl-bulk-${t}`,p.setAttribute("aria-label",`Vândut în vrac, rândul ${i}`);const v=e.querySelector(".sl-sale-unit");v.id=`sl-sale-unit-${t}`,v.setAttribute("aria-label",`Unitate de vânzare, rândul ${i}`);const w=e.querySelector(".sl-pack-unit");if(w.id=`sl-pack-unit-${t}`,w.setAttribute("aria-label",`Unitate ambalaj, rândul ${i}`),e.querySelector(".sl-lbl-name").htmlFor=l.id,e.querySelector(".sl-lbl-price").htmlFor=r.id,e.querySelector(".sl-lbl-qty").htmlFor=a.id,e.querySelector(".sl-lbl-ean").htmlFor=u.id,e.querySelector(".sl-lbl-prior").htmlFor=o.id,e.querySelector(".sl-lbl-copies").htmlFor=c.id,e.querySelector(".sl-lbl-bulk").htmlFor=p.id,e.querySelector(".sl-lbl-unit").htmlFor=v.id,e.querySelector(".sl-lbl-pack").htmlFor=w.id,T(e,p.checked),e.dataset.wired)return;e.dataset.wired="1";const _=()=>{T(e,p.checked),W(e,$(C(e))),S(),P()};e.querySelectorAll("input, select").forEach(y=>y.addEventListener("input",_)),e.querySelectorAll("select").forEach(y=>y.addEventListener("change",_)),p.addEventListener("change",_),c.addEventListener("change",()=>{const y=c.value.trim(),E=Number(y);y&&Number.isFinite(E)&&Math.round(E)>Q&&(h.textContent=be,h.classList.remove("hidden")),c.value=String(I(E)),_()}),e.querySelector(".sl-remove")?.addEventListener("click",()=>{g.querySelectorAll(".sl-row").length<=1||(e.remove(),qe(),P(),S())}),W(e,$(C(e)))}function qe(){g.querySelectorAll(".sl-row").forEach((e,t)=>Y(e,t))}function W(e,t){const i=b(t.priceRaw,2),n=ge(t,i.kind==="ok"?i.value:null),l=e.querySelector(".sl-ean-warn"),r=e.querySelector(".sl-prior-warn"),a=e.querySelector(".sl-unit-hint");n.eanWarning?(l.textContent=n.eanWarning,l.classList.remove("hidden")):l.classList.add("hidden"),n.previousPriceWarning?(r.textContent=n.previousPriceWarning,r.classList.remove("hidden")):r.classList.add("hidden"),n.unitHint?(a.textContent=pe,a.classList.remove("hidden")):a.classList.add("hidden")}function k(e){if(g.querySelectorAll(".sl-row").length>=X)return;const t=xe.content.firstElementChild.cloneNode(!0);g.appendChild(t);const i=g.querySelectorAll(".sl-row").length-1;e&&(t.querySelector(".sl-name").value=e.name??"",t.querySelector(".sl-price").value=e.priceRaw??"",t.querySelector(".sl-sale-unit").value=e.saleUnit??"buc",t.querySelector(".sl-qty").value=e.packQtyRaw??"",t.querySelector(".sl-pack-unit").value=e.packUnit??"",t.querySelector(".sl-bulk").checked=!!e.soldBulk,t.querySelector(".sl-ean").value=e.eanRaw??"",t.querySelector(".sl-prior").value=e.previousPriceRaw??"",t.querySelector(".sl-copies").value=e.copiesRaw??"1"),Y(t,i),P()}function J(){return[...g.querySelectorAll(".sl-row")].map(e=>$(C(e)))}function K(){h.classList.add("hidden");const e=J(),t=Se(e);if(!t)return e.every(r=>!r.name.trim()&&!r.priceRaw.trim())?(h.classList.add("hidden"),null):(h.textContent="Completează denumirea și prețul pentru fiecare rând folosit.",h.classList.remove("hidden"),null);if(t.payload.products.length>X)return null;if(we(t.copies)>me)return h.textContent=fe,h.classList.remove("hidden"),null;const n=ve(t.payload.products,t.copies),l=V.value==="8"?"8":"21";return ke(n,l)}function Z(){const e=d.contentDocument;if(!e)return;const t=e.querySelector("main.sheet");if(!t)return;d.style.display="block",d.style.width=`${R}px`,d.style.height="2000px",t.offsetHeight;const i=Math.max(t.offsetWidth,t.scrollWidth,R),n=Math.max(t.scrollHeight,t.offsetHeight);d.style.width=`${i}px`,d.style.height=`${n}px`;const l=q.clientWidth||i,r=Math.min(1,l/i);f.style.transform=`scale(${r})`,f.style.transformOrigin="top left",f.style.width=`${i}px`,f.style.height=`${n}px`,q.style.height=`${Math.ceil(n*r)+2}px`}function Ee(e){G.classList.add("hidden"),f.classList.remove("hidden"),d.style.width=`${R}px`,d.style.height="2000px",d.onload=()=>{requestAnimationFrame(()=>{requestAnimationFrame(()=>Z())})},d.srcdoc=e,M.disabled=!1,B.disabled=!1,O||(N("generator_etichete_pret","preview"),O=!0)}function Le(){G.classList.remove("hidden"),f.classList.add("hidden"),d.srcdoc="",q.style.height="",M.disabled=!0,B.disabled=!0}const S=$e(()=>{const e=K();if(!e){Le();return}Ee(e)},_e);function P(){try{localStorage.setItem(j,JSON.stringify(J()))}catch{}}function Re(){try{const e=localStorage.getItem(j);if(!e)return!1;const t=JSON.parse(e);if(!Array.isArray(t)||!t.length)return!1;g.innerHTML="";for(const i of t)k(i);return!0}catch{return!1}}document.getElementById("sl-add-row").addEventListener("click",()=>{k(),S()});const ee=e=>{const t=K();t&&(te(t),N("generator_etichete_pret",e))};M.addEventListener("click",()=>ee("print"));B.addEventListener("click",()=>ee("pdf"));Re()||(k(),k({saleUnit:"kg"}),k());V.addEventListener("change",()=>S());typeof ResizeObserver<"u"&&new ResizeObserver(()=>{f.classList.contains("hidden")||Z()}).observe(q);S();
