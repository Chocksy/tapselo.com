// Decision logic for „Ce formular depuneți?” — rules from OMFP 627/2018 and Calendar_obligatii_AMEF.htm only.

export type AmefFormChoice = "none" | "A4200" | "F4109" | "F4105";

export type AmefFormPickerAnswers = {
  issuedZ: boolean | null;
  connected: boolean | null;
  situationChange: boolean | null;
};

/** Returns forms to file, or ["none"] when no monthly obligation follows from the verified rules. */
export function pickAmefForms(answers: AmefFormPickerAnswers): AmefFormChoice[] {
  const { issuedZ, connected, situationChange } = answers;
  if (issuedZ === null || connected === null || situationChange === null) return [];

  const out: AmefFormChoice[] = [];
  if (situationChange) out.push("F4105");
  if (issuedZ) {
    if (!connected) out.push("A4200");
  } else {
    out.push("F4109");
  }
  if (out.length === 0) out.push("none");
  return out;
}