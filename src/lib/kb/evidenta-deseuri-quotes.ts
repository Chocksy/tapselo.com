/** Verificat pe legislatie.just.ro la 2026-12-14. Folosit în pagină, FAQ și teste. */

export const SOURCES_VERIFIED = "2026-12-14";

export const LEGAL_SOURCES = {
  hg856: {
    label: "HG nr. 856/2002 — evidența gestiunii deșeurilor și lista de coduri",
    href: "https://legislatie.just.ro/Public/DetaliiDocument/38294",
  },
  oug92: {
    label: "OUG nr. 92/2021 privind regimul deșeurilor (aprobată prin Legea nr. 17/2023)",
    href: "https://legislatie.just.ro/Public/DetaliiDocumentAfis/245846",
  },
  oug92Art7: {
    label: "OUG nr. 92/2021, art. 7 — lista deșeurilor (Decizia CE 2000/532/CE și anexa nr. 4)",
    href: "https://legislatie.just.ro/Public/DetaliiDocumentAfis/245846",
  },
  oug92Art48: {
    label: "OUG nr. 92/2021, art. 48 — păstrarea evidenței și raportarea către APM",
    href: "https://legislatie.just.ro/Public/FormaPrintabila/00000G17D6ABDEG92081BC99VUVDIKDA",
  },
  dec532: {
    label: "Decizia 2000/532/CE consolidată (nomenclator UE, inclusiv modificările din 2014/955/UE)",
    href: "https://eur-lex.europa.eu/legal-content/RO/TXT/?uri=CELEX:02000D0532-20150601",
  },
} as const;

export const EGD_FAQ_CLAIMS = {
  hg856Obligatie:
    "HG nr. 856/2002, art. 1 alin. (1): agenții economici care generează deșeuri au obligația să țină o evidență a gestiunii acestora, în conformitate cu modelul din anexa nr. 1, pentru fiecare tip de deșeu.",
  hg856Transmitere:
    "HG nr. 856/2002, art. 1 alin. (2): datele centralizate anual privind evidența gestiunii deșeurilor se transmit autorităților publice teritoriale pentru protecția mediului, la cererea acestora.",
  oug92Evidenta:
    "OUG nr. 92/2021, art. 48 alin. (1): producătorii de deșeuri nepericuloase, unitățile și întreprinderile prevăzute la art. 34, producătorii de deșeuri periculoase și anumiți operatori (colectare, transport, comercianți/brokeri) țin o evidență cronologică lunară, o publică în format tabelar și o pun la dispoziția agenției județene pentru protecția mediului electronic în sistemul pus la dispoziție de ANPM, până la 15 martie anul următor raportării, precum și la cerere autorităților competente de control.",
  oug92Pastrare:
    "OUG nr. 92/2021, art. 48 alin. (5): operatorii economici prevăzuți la alin. (1) păstrează evidența gestiunii deșeurilor cel puțin 3 ani (12 luni pentru transport).",
  oug92Coduri:
    "OUG nr. 92/2021, art. 7 alin. (1): clasificarea și codificarea deșeurilor se realizează potrivit Deciziei Comisiei 2000/532/CE și anexei nr. 4 la ordonanță.",
  modelAnexa1:
    "Modelul din HG nr. 856/2002, anexa nr. 1 («Evidența gestiunii deșeurilor») cuprinde patru capitole: generarea (lunar), stocare provizorie/tratare/transport, valorificare și eliminare — câte un rând pentru fiecare lună a anului.",
  oug92Registru:
    "OUG nr. 92/2021, art. 48 alin. (7): ANPM instituie un registru electronic sau registre coordonate pentru a înregistra datele privind deșeurile prevăzute la alin. (1), care acoperă întregul teritoriu geografic.",
} as const;

export const LEGAL_DISCLAIMER =
  "Nu este consultanță juridică sau de mediu. Verificați obligațiile concrete ale firmei cu autoritatea de mediu competentă sau cu consultanții dumneavoastră.";