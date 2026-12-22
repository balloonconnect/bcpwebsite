/** Build the delivery checklist from what the package actually includes. */
export type Step = { t: string; d: boolean };

const ALBUM = /album|sheet|photo ?book|coffee ?table/i;
const COVERAGE = /^\s*(\d+\s*)?(hours?|hrs?|photographers?|videographers?|cameras?|candid|traditional|coverage|day|days|events?)\b/i;

export function checklistFromPackage(details: string[], existing: Step[] = []): Step[] {
  const lines = details.map((l) => l.replace(/^[\s\-•*✓✔]+/, "").trim()).filter(Boolean);
  const hasAlbum = lines.some((l) => ALBUM.test(l));
  const wanted: string[] = ["Booking confirmed", "Shoot completed", "Photos culled and edited", "Photo gallery delivered"];
  if (hasAlbum) wanted.push("Album selection received", "Album design shared for approval", "Album approved and sent to print", "Album delivered");
  for (const l of lines) {
    if (ALBUM.test(l) || COVERAGE.test(l)) continue; // covered by the standard steps above
    wanted.push(/deliver|ready|shared|sent/i.test(l) ? l : `${l} delivered`);
  }
  const have = new Set(existing.map((x) => x.t.toLowerCase()));
  const added = wanted.filter((t, i) => wanted.indexOf(t) === i && !have.has(t.toLowerCase())).map((t) => ({ t: t.slice(0, 120), d: false }));
  return [...existing, ...added];
}
