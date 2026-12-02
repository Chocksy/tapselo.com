/** Verificat pe legislatie.just.ro la 2026-12-02. Folosit în pagină, FAQ și teste. */

export const SOURCES_VERIFIED = "2026-12-02";

export const LEGAL_SOURCES = {
  legea82: {
    label: "Legea contabilității nr. 82/1991, art. 7 alin. (1)",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/1576",
  },
  omfpNorme: {
    label: "OMFP nr. 2.861/2009 — Norme metodologice",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/112431",
  },
  omfpOrdin: {
    label: "OMFP nr. 2.861/2009 — ordin",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/112430",
  },
  oug28: {
    label: "OUG nr. 28/1999 (republicată), art. 4",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/17431",
  },
} as const;

export const INVENTAR_FAQ_CLAIMS = {
  obligatieExercitiu:
    "Legea contabilității nr. 82/1991, art. 7 alin. (1), prevede obligația de a efectua inventarierea generală cel puțin o dată în cursul exercițiului financiar.",
  anualaInchidere:
    "Potrivit Normelor aprobate prin OMFP nr. 2.861/2009, pct. 4 alin. (1), inventarierea anuală se face, de regulă, cu ocazia încheierii exercițiului financiar, avându-se în vedere și specificul activității fiecărei entități.",
  proceduriComisie:
    "Aceleași Norme, pct. 5–6: conducerea răspunde de organizare și aprobarea procedurilor scrise; inventarierea se face de o comisie numită prin decizie scrisă (sau de o singură persoană când personalul este redus).",
  numerarCasierie:
    "Norme, pct. 29 alin. (3): disponibilitățile în lei și în valută din casieria entității se inventariază în ultima zi lucrătoare a exercițiului financiar, după înregistrarea tuturor operațiunilor de încasări și plăți privind exercițiul respectiv, confruntându-se soldurile din registrul de casă cu monetarul și cu cele din contabilitate.",
  conturiBancare:
    "Norme, pct. 29 alin. (2): disponibilitățile din conturi bancare se inventariază prin confruntarea soldurilor din extrasele de cont din 31 decembrie sau din ultima zi bancară cu contabilitatea.",
  raportZDefinitie:
    "OUG nr. 28/1999, art. 4 alin. (6): raportul fiscal de închidere zilnică este documentul emis cu aparatul de marcat care conține date de sinteză cu caracter fiscal (număr de bonuri, valoare totală, TVA etc.).",
  raportZArhivare:
    "OUG nr. 28/1999, art. 4 alin. (8), astfel cum a fost modificat de Legea nr. 36/2023: registrul special și rapoartele fiscale de închidere zilnică se arhivează și se păstrează 5 ani, calculați de la 1 iulie a anului următor celui încheierii exercițiului financiar în care au fost emise.",
} as const;

export const LEGAL_DISCLAIMER =
  "Nu este consultanță contabilă sau juridică. Verificați procedura internă și situația firmei cu contabilul dumneavoastră.";