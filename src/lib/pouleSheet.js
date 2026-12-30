import { STYLE } from "./xlsx.js";

// Eén Excel-blad per poule: bovenaan de stand (formules), daaronder de wedstrijden als scorebord
// (teams onder elkaar, per set een kolom).
// poule = { name, teams: [naam], matches: [{ number, teams: [naam, naam], sets: [[a, b]] }] }
export function pouleSheet(poule, title) {
  const { teams, matches } = poule;
  const head = (v) => ({ v, s: STYLE.head });
  const formula = (f, s = STYLE.center) => ({ f, s });

  const firstTeam = 4;
  const lastTeam = firstTeam + teams.length - 1;
  const first = lastTeam + 4;
  const last = first + matches.length * 2 - 1;
  const range = (col) => `$${col}$${first}:$${col}$${last}`;

  const standings = teams.map((name, i) => {
    const r = firstTeam + i;
    const sum = (col) => formula(`SUMIF(${range("C")},$C${r},${range(col)})`);
    const count = (result) => formula(`COUNTIFS(${range("C")},$C${r},${range("H")},"${result}")`);
    return [
      formula(`RANK(K${r},$K$${firstTeam}:$K$${lastTeam})`),
      { v: "", s: STYLE.cell },
      { v: name, s: STYLE.cell },
      formula(`E${r}+F${r}`),
      count("Gewonnen"),
      count("Verloren"),
      sum("G"),
      sum("L"),
      sum("M"),
      sum("N"),
      // verborgen: zelfde volgorde als in de app (gewonnen, setverschil, puntenverschil, punten)
      { f: `E${r}*1000000000+(G${r}-H${r})*1000000+(I${r}-J${r})*1000+I${r}` },
    ];
  });

  const games = matches.flatMap((match, i) =>
    [0, 1].map((side) => {
      const r = first + i * 2 + side;
      const other = side ? r - 1 : r + 1;
      const end = side === 1;
      const cell = end ? STYLE.cellEnd : STYLE.cell;
      const input = end ? STYLE.inputEnd : STYLE.input;
      const played = `COUNT(D${r}:F${r},D${other}:F${other})=0`;
      return [
        { v: side ? "" : match.number, s: STYLE.merged },
        { v: "", s: STYLE.merged },
        { v: match.teams[side], s: cell },
        ...[0, 1, 2].map((set) => ({ v: match.sets[set]?.[side] ?? "", s: input })),
        // gewonnen sets
        formula(`IF(${played},"",(D${r}>D${other})+(E${r}>E${other})+(F${r}>F${other}))`, end ? STYLE.centerEnd : STYLE.center),
        // pas een uitslag als iemand 2 sets heeft
        formula(`IF(N(G${r})>=2,"Gewonnen",IF(N(G${other})>=2,"Verloren",""))`, cell),
        null,
        null,
        null,
        // verborgen hulpkolommen: sets tegen, punten voor, punten tegen
        { f: `N(G${other})` },
        { f: `SUM(D${r}:F${r})` },
        { f: `SUM(D${other}:F${other})` },
      ];
    })
  );

  return {
    name: poule.name,
    rows: [
      [{ v: `${poule.name} · ${title}`, s: STYLE.title }],
      [{ v: "Vul de scores in de gele vakken in. De stand rekent zichzelf uit." }],
      ["Plaats", "", "Team", "Gesp.", "W", "V", "Sets +", "Sets -", "Punten", "Tegen"].map(head),
      ...standings,
      [],
      [{ v: "Wedstrijden", s: STYLE.title }],
      ["Ronde", "Terrein", "Team", "Set 1", "Set 2", "Set 3", "Sets", "Uitslag"].map(head),
      ...games,
    ],
    widths: [7, 8, 46, 8, 8, 8, 8, 11, 8, 8, 12, 6, 6, 6],
    hidden: [10, 11, 12, 13],
    merges: [
      `A3:B3`,
      ...teams.map((_, i) => `A${firstTeam + i}:B${firstTeam + i}`),
      ...matches.flatMap((_, i) => ["A", "B"].map((col) => `${col}${first + i * 2}:${col}${first + i * 2 + 1}`)),
    ],
    highlight: matches.length ? { ref: `C${first}:C${last} G${first}:H${last}`, formula: `$H${first}="Gewonnen"` } : null,
  };
}
