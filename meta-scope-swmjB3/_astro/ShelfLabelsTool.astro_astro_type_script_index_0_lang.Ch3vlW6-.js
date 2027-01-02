import{t as T}from"./analytics-client.B8J1CM36.js";import{o as Z}from"./document-export.CkBBS6tg.js";import{b as ee}from"./ean13.B4RN-fHp.js";import{r as q}from"./validate.DTKHC8TJ.js";import{r as te,b as E}from"./page.Bhpwstfy.js";import{e as s}from"./offers-render.cbyykx6F.js";import{p as f}from"./parse.D6YSuiRE.js";import{r as W}from"./barcode-generator.sbCPWs5e.js";const z={g:{factor:.001,per:"kg"},kg:{factor:1,per:"kg"},ml:{factor:.001,per:"l"},cl:{factor:.01,per:"l"},l:{factor:1,per:"l"},buc:{factor:1,per:"buc"}};function N(e){if(e.unit_quantity&&e.unit_label&&z[e.unit_label]){const{factor:l,per:i}=z[e.unit_label],n=e.unit_quantity*l;return n<=0?null:{value:q(e.price/n),per:i}}const t=(e.unit??"").trim().toLowerCase();return t==="kg"||t==="l"?{value:q(e.price),per:t}:null}function le(e){return!e.unit_quantity||!e.unit_label?"":`${String(e.unit_quantity).replace(".",",")} ${e.unit_label}`}function B(e){const t=E(e),l=t.lastIndexOf(",");return l===-1?[t,"00"]:[t.slice(0,l),t.slice(l+1)]}function ie(e,t){const l=N(e),i=e.ean&&e.ean.length===13?ee(e.ean):null,n=e.ean&&!i?e.ean:"",r=le(e),o=e.previous_price!==void 0&&e.previous_price>e.price?`<p class="prior">Preț anterior: <s>${s(E(e.previous_price))} lei</s></p>`:"";if(e.sold_bulk){const m=l??{value:q(e.price),per:e.unit==="l"?"l":"kg"},[g,y]=B(m.value);return`<article class="lbl lbl-bulk">
<h2>${s(e.name)}${r?` <small>${s(r)}</small>`:""}</h2>
<p class="price"><b>${s(g)}</b><sup>,${s(y)}</sup><span>lei / ${s(m.per)}</span></p>
${o}
${i?`<div class="bc">${i}</div>`:n?`<p class="ean">EAN ${s(n)}</p>`:""}
</article>`}const[c,a]=B(e.price),u=l?`<p class="up">Preț unitar: <b>${s(E(l.value))} lei / ${s(l.per)}</b></p>`:t?.omitEmptyUnitLine?"":'<p class="up">Preț unitar: ............ lei / kg</p>';return`<article class="lbl">
<h2>${s(e.name)}${r?` <small>${s(r)}</small>`:""}</h2>
<p class="price"><b>${s(c)}</b><sup>,${s(a)}</sup><span>lei / ${s(e.unit)}</span></p>
${u}
${o}
${i?`<div class="bc">${i}</div>`:n?`<p class="ean">EAN ${s(n)}</p>`:""}
</article>`}const ne=`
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
`,L=Math.round(210/25.4*96),re=`
@media screen{
body[data-kind="labels"]{background:#fff}
body[data-kind="labels"] .sheet{width:210mm;max-width:210mm;min-width:210mm;margin:0;padding:8mm 6mm;box-shadow:none}
}
`,H=18,p=10,oe=`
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
  height:${p}mm;min-height:${p}mm;max-height:${p}mm;
  display:flex;align-items:flex-end;justify-content:flex-start;width:100%;
}
.lbl .bc svg{
  display:block;flex-shrink:0;
  height:${p}mm;min-height:${p}mm;
  width:auto;min-width:${H}mm;
}
.lbl .price span{max-width:13mm;line-height:1.05;flex-shrink:0}
`,ae=`
.lbl h2{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;text-overflow:ellipsis;word-break:break-word;max-height:none;line-height:1.15}
.lbl .up,.lbl .prior{font-size:8pt;line-height:1.15}
.lbl:has(.prior) .prior{margin-bottom:1mm}
.lbl .price{flex-wrap:wrap;row-gap:.5mm}
.lbl .price b{max-width:100%;font-size:28pt}
.lbl .price span{align-self:flex-end;margin-left:0;max-width:none;white-space:nowrap}
.lbl .bc{
  margin-top:auto;flex-shrink:0;
  height:${p}mm;min-height:${p}mm;max-height:${p}mm;
  display:flex;align-items:flex-end;
}
.lbl .bc svg{
  display:block;flex-shrink:0;
  height:${p}mm;min-height:${p}mm;
  width:auto;min-width:${H}mm;
}
`,se=`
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
`;function ce(e,t,l){const i=l?.local===!0,n=l?.layout==="8"&&i?"8":"21",o=`${n==="8"?'<p class="lbl-note no-print muted">Taie etichetele pe liniile punctate. 8 etichete pe pagină A4.</p>':'<p class="lbl-note no-print muted">Taie etichetele pe liniile punctate. 21 de etichete pe pagină A4.</p>'}
<section class="labels">
${e.products.map(a=>ie(a,{omitEmptyUnitLine:!0})).join(`
`)}
</section>`,c=re+(n==="8"?ae:oe);return te({kind:"labels",title:"Etichete de raft",expiresAt:t.expires_at,body:o,css:(n==="8"?se:ne)+c,margin:"8mm 6mm",local:i})}const R=1,ue=21,F=63,de=210,pe="Completează cantitatea din ambalaj pentru prețul pe kg sau litru.",me="Prețul anterior trebuie să fie mai mare decât prețul de vânzare.",he="Maximum 210 de etichete (număr de rânduri × copii). Reduce numărul de etichete per rând sau șterge rânduri.";function D(e){return Number.isFinite(e)?Math.min(ue,Math.max(R,Math.round(e))):R}function fe(e,t){let l=null;const i=e.eanRaw.trim();if(i){const u=W(i);u.ok||(l=u.message)}let n=null;if(e.previousPriceRaw.trim()&&t!==null){const u=f(e.previousPriceRaw,2);u.kind==="ok"&&u.value<=t&&(n=me)}const r=f(e.packQtyRaw,3),o=r.kind==="ok"&&r.value>0&&e.packUnit,c={price:t??0,unit:e.saleUnit,unit_quantity:o?r.value:void 0,unit_label:o?e.packUnit:void 0},a=t!==null&&t>0&&!e.soldBulk&&!N(c);return{eanWarning:l,previousPriceWarning:n,unitHint:a}}function S(e){return e.soldBulk&&e.saleUnit==="buc"?{...e,saleUnit:"kg"}:e}function be(e){e=S(e);const t=f(e.priceRaw,2);if(t.kind!=="ok"||t.value<=0)return null;const l=e.name.trim();if(!l)return null;const i=f(e.packQtyRaw,3),n=i.kind==="ok"&&i.value>0&&e.packUnit;let r;const o=e.eanRaw.trim();if(o){const a=W(o);a.ok?r=a.value:/^\d{13}$/.test(o.replace(/[\s-]/g,""))&&(r=o.replace(/[\s-]/g,""))}let c;if(e.previousPriceRaw.trim()){const a=f(e.previousPriceRaw,2);a.kind==="ok"&&a.value>t.value&&(c=a.value)}return{name:l,price:t.value,unit:e.saleUnit,unit_quantity:n?i.value:void 0,unit_label:n?e.packUnit:void 0,ean:r,sold_bulk:e.soldBulk||void 0,previous_price:c}}function ge(e,t){const l=[];for(let i=0;i<e.length;i++){const n=D(t[i]??1);for(let r=0;r<n;r++)l.push(e[i])}return l}function ye(e){return e.reduce((t,l)=>t+D(l),0)}function ve(e,t="21"){return ce({products:e},{expires_at:null},{local:!0,layout:t})}function we(e){const t=[],l=[];for(const i of e){const n=be(i);if(!n)return null;t.push(n);const r=f(i.copiesRaw,0);l.push(r.kind==="ok"?r.value:R)}return{payload:{products:t},copies:l}}const Q="tapselo_shelf_labels_v1",ke=350,b=document.getElementById("sl-rows"),Se=document.getElementById("sl-row-template"),x=document.getElementById("sl-preview-viewport"),h=document.getElementById("sl-preview-scaler"),d=document.getElementById("sl-preview-frame"),X=document.getElementById("sl-preview-placeholder"),v=document.getElementById("sl-global-err"),P=document.getElementById("sl-print"),I=document.getElementById("sl-pdf"),j=document.getElementById("sl-layout");let M=!1;function xe(e,t){let l;return()=>{l&&clearTimeout(l),l=setTimeout(e,t)}}function A(e){const t=e.querySelector(".sl-bulk");return{name:e.querySelector(".sl-name").value,priceRaw:e.querySelector(".sl-price").value,saleUnit:e.querySelector(".sl-sale-unit").value,packQtyRaw:e.querySelector(".sl-qty").value,packUnit:e.querySelector(".sl-pack-unit").value,soldBulk:t.checked,eanRaw:e.querySelector(".sl-ean").value,previousPriceRaw:e.querySelector(".sl-prior").value,copiesRaw:e.querySelector(".sl-copies").value}}function U(e,t){const l=e.querySelector(".sl-sale-unit"),i=l.querySelector('option[value="buc"]');t?(l.value==="buc"&&(l.value="kg"),i.disabled=!0):i.disabled=!1}function G(e,t){const l=t+1,i=e.querySelector(".sl-row-title");i.textContent=`Produs ${l}`;const n=e.querySelector(".sl-name");n.id=`sl-name-${t}`,n.setAttribute("aria-label",`Denumire produs, rândul ${l}`);const r=e.querySelector(".sl-price");r.id=`sl-price-${t}`,r.setAttribute("aria-label",`Preț de vânzare în lei, rândul ${l}`);const o=e.querySelector(".sl-qty");o.id=`sl-qty-${t}`,o.setAttribute("aria-label",`Cantitate în ambalaj, rândul ${l}`);const c=e.querySelector(".sl-ean");c.id=`sl-ean-${t}`,c.setAttribute("aria-label",`Cod de bare EAN-13, rândul ${l}`);const a=e.querySelector(".sl-prior");a.id=`sl-prior-${t}`,a.setAttribute("aria-label",`Preț anterior în lei, rândul ${l}`);const u=e.querySelector(".sl-copies");u.id=`sl-copies-${t}`,u.setAttribute("aria-label",`Număr de etichete, rândul ${l}`);const m=e.querySelector(".sl-bulk");m.id=`sl-bulk-${t}`,m.setAttribute("aria-label",`Vândut în vrac, rândul ${l}`);const g=e.querySelector(".sl-sale-unit");g.id=`sl-sale-unit-${t}`,g.setAttribute("aria-label",`Unitate de vânzare, rândul ${l}`);const y=e.querySelector(".sl-pack-unit");y.id=`sl-pack-unit-${t}`,y.setAttribute("aria-label",`Unitate ambalaj, rândul ${l}`),e.querySelector(".sl-lbl-name").htmlFor=n.id,e.querySelector(".sl-lbl-price").htmlFor=r.id,e.querySelector(".sl-lbl-qty").htmlFor=o.id,e.querySelector(".sl-lbl-ean").htmlFor=c.id,e.querySelector(".sl-lbl-prior").htmlFor=a.id,e.querySelector(".sl-lbl-copies").htmlFor=u.id,e.querySelector(".sl-lbl-bulk").htmlFor=m.id,e.querySelector(".sl-lbl-unit").htmlFor=g.id,e.querySelector(".sl-lbl-pack").htmlFor=y.id,U(e,m.checked);const _=()=>{U(e,m.checked),O(e,S(A(e))),k(),C()};e.querySelectorAll("input, select").forEach($=>$.addEventListener("input",_)),e.querySelectorAll("select").forEach($=>$.addEventListener("change",_)),m.addEventListener("change",_),e.querySelector(".sl-remove")?.addEventListener("click",()=>{b.querySelectorAll(".sl-row").length<=1||(e.remove(),_e(),C(),k())}),O(e,S(A(e)))}function _e(){b.querySelectorAll(".sl-row").forEach((e,t)=>G(e,t))}function O(e,t){const l=f(t.priceRaw,2),i=fe(t,l.kind==="ok"?l.value:null),n=e.querySelector(".sl-ean-warn"),r=e.querySelector(".sl-prior-warn"),o=e.querySelector(".sl-unit-hint");i.eanWarning?(n.textContent=i.eanWarning,n.classList.remove("hidden")):n.classList.add("hidden"),i.previousPriceWarning?(r.textContent=i.previousPriceWarning,r.classList.remove("hidden")):r.classList.add("hidden"),i.unitHint?(o.textContent=pe,o.classList.remove("hidden")):o.classList.add("hidden")}function w(e){if(b.querySelectorAll(".sl-row").length>=F)return;const t=Se.content.firstElementChild.cloneNode(!0);b.appendChild(t);const l=b.querySelectorAll(".sl-row").length-1;e&&(t.querySelector(".sl-name").value=e.name??"",t.querySelector(".sl-price").value=e.priceRaw??"",t.querySelector(".sl-sale-unit").value=e.saleUnit??"buc",t.querySelector(".sl-qty").value=e.packQtyRaw??"",t.querySelector(".sl-pack-unit").value=e.packUnit??"",t.querySelector(".sl-bulk").checked=!!e.soldBulk,t.querySelector(".sl-ean").value=e.eanRaw??"",t.querySelector(".sl-prior").value=e.previousPriceRaw??"",t.querySelector(".sl-copies").value=e.copiesRaw??"1"),G(t,l),C()}function V(){return[...b.querySelectorAll(".sl-row")].map(e=>S(A(e)))}function Y(){v.classList.add("hidden");const e=V(),t=we(e);if(!t)return v.textContent="Completează denumirea și prețul pentru fiecare rând folosit.",v.classList.remove("hidden"),null;if(t.payload.products.length>F)return null;if(ye(t.copies)>de)return v.textContent=he,v.classList.remove("hidden"),null;const i=ge(t.payload.products,t.copies),n=j.value==="8"?"8":"21";return ve(i,n)}function J(){const e=d.contentDocument;if(!e)return;const t=e.querySelector("main.sheet");if(!t)return;d.style.display="block",d.style.width=`${L}px`,d.style.height="2000px",t.offsetHeight;const l=Math.max(t.offsetWidth,t.scrollWidth,L),i=Math.max(t.scrollHeight,t.offsetHeight);d.style.width=`${l}px`,d.style.height=`${i}px`;const n=x.clientWidth||l,r=Math.min(1,n/l);h.style.transform=`scale(${r})`,h.style.transformOrigin="top left",h.style.width=`${l}px`,h.style.height=`${i}px`,x.style.height=`${Math.ceil(i*r)+2}px`}function $e(e){X.classList.add("hidden"),h.classList.remove("hidden"),d.style.width=`${L}px`,d.style.height="2000px",d.onload=()=>{requestAnimationFrame(()=>{requestAnimationFrame(()=>J())})},d.srcdoc=e,P.disabled=!1,I.disabled=!1,M||(T("generator_etichete_pret","preview"),M=!0)}function qe(){X.classList.remove("hidden"),h.classList.add("hidden"),d.srcdoc="",x.style.height="",P.disabled=!0,I.disabled=!0}const k=xe(()=>{const e=Y();if(!e){qe();return}$e(e)},ke);function C(){try{localStorage.setItem(Q,JSON.stringify(V()))}catch{}}function Ee(){try{const e=localStorage.getItem(Q);if(!e)return!1;const t=JSON.parse(e);if(!Array.isArray(t)||!t.length)return!1;b.innerHTML="";for(const l of t)w(l);return!0}catch{return!1}}document.getElementById("sl-add-row").addEventListener("click",()=>{w(),k()});const K=e=>{const t=Y();t&&(Z(t),T("generator_etichete_pret",e))};P.addEventListener("click",()=>K("print"));I.addEventListener("click",()=>K("pdf"));Ee()||(w(),w({saleUnit:"kg"}),w());j.addEventListener("change",()=>k());typeof ResizeObserver<"u"&&new ResizeObserver(()=>{h.classList.contains("hidden")||J()}).observe(x);k();
