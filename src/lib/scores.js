// Best of 3: geeft een foutmelding terug, of null als de sets geldig zijn
export function checkSets(sets) {
  if (!Array.isArray(sets) || sets.length < 2 || sets.length > 3) return "Vul 2 of 3 sets in.";

  let wins = [0, 0];
  for (const [i, set] of sets.entries()) {
    const { team1Score: a, team2Score: b } = set;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return `Set ${i + 1}: vul twee geldige scores in.`;
    if (a === b) return `Set ${i + 1}: een set kan niet gelijk eindigen.`;
    if (Math.max(...wins) === 2) return "De wedstrijd was al beslist na 2 sets.";
    wins[a > b ? 0 : 1]++;
  }
  return Math.max(...wins) === 2 ? null : "Bij 1-1 in sets moet er een derde set zijn.";
}

// Past een setstand bij 3x15 (max 21) of 3x21 (max 30)?
const fits = (high, low, target, cap) =>
  (high === target && low <= target - 2) ||
  (high > target && high <= cap && high - low === 2) ||
  (high === cap && low === cap - 1);

// Geen blokkade (andere spelvormen bestaan), wel een waarschuwing tegen tikfouten
export function unusualSet(sets) {
  const index = sets.findIndex(({ team1Score: a, team2Score: b }) => {
    const [high, low] = [Math.max(a, b), Math.min(a, b)];
    return !fits(high, low, 15, 21) && !fits(high, low, 21, 30);
  });
  return index === -1 ? null : index + 1;
}
