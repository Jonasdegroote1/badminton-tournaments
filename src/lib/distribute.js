// Verdeelt vrije teams over poules: per categorie en sterkte, met minstens 3 teams per poule als dat kan
const MIN = 3;
const cap = (word) => word.charAt(0).toUpperCase() + word.slice(1);

export function distribute(teams, size) {
  const poules = [];
  const categories = [...new Set(teams.map((t) => t.category || ""))].sort();

  for (const category of categories) {
    const own = teams.filter((t) => (t.category || "") === category);
    if (own.length < 2) continue;

    // groepen per sterkte, van sterk naar zwak (id 1 = sterkste)
    let groups = [...new Set(own.map((t) => t.strengthId))]
      .sort((a, b) => a - b)
      .map((strengthId) => own.filter((t) => t.strengthId === strengthId));
    // te kleine groepen samenvoegen met de kleinste buur
    for (let i = groups.findIndex((g) => g.length < MIN); i !== -1 && groups.length > 1; i = groups.findIndex((g) => g.length < MIN)) {
      const j = i === 0 ? 1 : i === groups.length - 1 ? i - 1 : groups[i - 1].length <= groups[i + 1].length ? i - 1 : i + 1;
      groups.splice(Math.min(i, j), 2, [...groups[Math.min(i, j)], ...groups[Math.max(i, j)]]);
    }

    for (const group of groups) {
      const count = Math.ceil(group.length / size);
      const count_of = (id) => group.filter((t) => t.strengthId === id).length;
      const main = [...group].sort((a, b) => count_of(b.strengthId) - count_of(a.strengthId))[0];
      let start = 0;
      for (let i = 0; i < count; i++) {
        const length = Math.floor(group.length / count) + (i < group.length % count ? 1 : 0);
        poules.push({
          name: [cap(category || "poule"), main.strength.name, count > 1 ? "ABCDEFGH"[i] : ""].filter(Boolean).join(" "),
          strengthId: main.strengthId,
          teamIds: group.slice(start, start + length).map((t) => t.id),
        });
        start += length;
      }
    }
  }
  return poules;
}
