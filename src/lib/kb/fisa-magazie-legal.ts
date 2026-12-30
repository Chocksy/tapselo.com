/** Verificat pe legislatie.just.ro la 2026-12-30. Folosit în pagină, FAQ, JSON-LD și teste. */

export const SOURCES_VERIFIED = "2026-12-30";

export const FISA_LEGAL = {
  omfp: {
    label: "OMFP nr. 2.634/2015 privind documentele financiar-contabile",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/173682",
  },
  anexa2: {
    label: "OMFP nr. 2.634/2015 — Anexa nr. 2 (norme specifice)",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/267712",
  },
  anexa3: {
    label: "OMFP nr. 2.634/2015 — Anexa nr. 3 (modele)",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/267713",
  },
  legea82: {
    label: "Legea contabilității nr. 82/1991, art. 25",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/1576",
  },
} as const;

/** Text consolidat activ pe legislatie.just.ro (document 1576). */
export const LEGEA_82_ART_25 =
  "Registrele de contabilitate obligatorii și documentele justificative care stau la baza înregistrărilor în contabilitatea financiară se păstrează în arhiva persoanelor prevăzute la art. 1 timp de 5 ani calculați de la data de 1 iulie a anului următor celui încheierii exercițiului financiar în care au fost întocmite, inclusiv pentru statele de salarii.";

export const FISA_NORMS_VERBATIM = [
  "Fișa de magazie servește ca document de evidență a intrărilor, ieșirilor și stocurilor de bunuri materiale.",
  "Fișele de magazie se țin pe fiecare loc de depozitare a valorilor materiale, pe feluri de materiale, ordonate pe conturi, grupe, eventual subgrupe, sau în ordine alfabetică.",
  "Pentru valori materiale primite spre prelucrare de la terți sau în custodie se întocmesc fișe distincte, care se țin separat de cele aferente propriilor valori materiale.",
  "Înregistrările în fișele de magazie se fac document cu document.",
] as const;