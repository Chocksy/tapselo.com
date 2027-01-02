import{z as i,s}from"./browser.gElJkcYv.js";function d(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function p(e){return`<w:p><w:r><w:t xml:space="preserve">${d(e)}</w:t></w:r></w:p>`}function w(e){const n=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>${e.flatMap(r=>{const l=r.split(`
`);return l.length?l.map(m=>p(m)):[p("")]}).join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body>
</w:document>`;return i({"[Content_Types].xml":s(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`),_rels:{".rels":s(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`)},word:{"document.xml":s(n)}})}function u(e,a){const n=w(e),c=new Blob([n],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}),t=URL.createObjectURL(c),o=document.createElement("a");o.href=t,o.download=a,o.click(),URL.revokeObjectURL(t)}export{u as d};
