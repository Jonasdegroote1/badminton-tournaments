import { createInvite, readInvite } from "../src/lib/invite.js";
import { walkoverSets, forfeitSide, withdrawnTeams, forfeitedBy } from "../src/lib/walkover.js";
import test from "node:test";
import assert from "node:assert/strict";
import { checkSets, unusualSet } from "../src/lib/scores.js";
import { roundRobin } from "../src/lib/roundRobin.js";
import { calculateStandings } from "../src/lib/calculateStandings.js";
import { buildBracket, rounds, seedOrder, syncPlan } from "../src/lib/bracket.js";
import { distribute } from "../src/lib/distribute.js";
import { playRounds, nextAssignments } from "../src/lib/order.js";

const sets = (...list) => list.map(([team1Score, team2Score]) => ({ team1Score, team2Score }));

test("scores: best of 3", () => {
  assert.equal(checkSets(sets([21, 10], [21, 12])), null);
  assert.equal(checkSets(sets([15, 10], [10, 15], [21, 20])), null);
  assert.ok(checkSets(sets([21, 21], [21, 3])));
  assert.ok(checkSets(sets([21, 3], [3, 21])));
  assert.ok(checkSets(sets([21, 3], [21, 3], [21, 3])));
  assert.equal(unusualSet(sets([15, 9], [21, 19])), null);
  assert.equal(unusualSet(sets([21, 19], [2, 1])), 2);
});

test("iedereen speelt precies één keer tegen elkaar", () => {
  for (let n = 2; n <= 9; n++) {
    const pairs = roundRobin([...Array(n).keys()]);
    assert.equal(new Set(pairs.map((p) => [...p].sort().join("-"))).size, (n * (n - 1)) / 2);
  }
});

test("stand: gewonnen wedstrijden eerst", () => {
  const team = (id) => ({ id, player1: { firstName: "s", lastName: String(id) } });
  const poule = {
    teams: [team(1), team(2)],
    matches: [{ teams: [{ teamId: 1 }, { teamId: 2 }], setResults: sets([10, 21], [12, 21]) }],
  };
  assert.deepEqual(calculateStandings(poule).map((r) => r.teamId), [2, 1]);
});

const row = (teamId, won = 0) => ({ teamId, won, played: 3, setsWon: 0, setsLost: 0, points: 0, against: 0 });

test("eindfase: plaatsing en niemand meteen tegen de eigen poule", () => {
  assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  assert.deepEqual(buildBracket([[row(1, 3), row(2, 2)], [row(3, 3), row(4, 2)]], 2), [1, 4, 3, 2]);
  for (const poules of [2, 3, 4, 5]) {
    for (const per of [1, 2, 3]) {
      const standings = [...Array(poules).keys()].map((p) => [...Array(per).keys()].map((r) => row(p * 10 + r + 1, per - r)));
      const slots = buildBracket(standings, per);
      assert.equal(slots.filter(Boolean).length, poules * per);
      for (let i = 0; i < slots.length; i += 2) {
        assert.ok(slots[i] || slots[i + 1]);
        if (slots[i] && slots[i + 1]) assert.notEqual(Math.floor(slots[i] / 10), Math.floor(slots[i + 1] / 10));
      }
    }
  }
});

test("eindfase: volgende ronde volgt uit de uitslagen", () => {
  const slots = [1, null, 3, 2];
  const first = syncPlan(slots, []);
  assert.deepEqual(first.create, [{ a: 3, b: 2, round: 4 }]);
  const semi = { id: 1, teams: [{ teamId: 3 }, { teamId: 2 }], setResults: sets([21, 5], [21, 5]) };
  assert.deepEqual(syncPlan(slots, [semi]).create, [{ a: 1, b: 3, round: 2 }]);
  const final = { id: 2, teams: [{ teamId: 1 }, { teamId: 3 }], setResults: sets([5, 21], [5, 21]) };
  assert.equal(rounds(slots, [semi, final]).at(-1).pairs[0].winner, 3);
  // halve finale omgedraaid: de finale klopt niet meer
  const flipped = { ...semi, setResults: sets([5, 21], [5, 21]) };
  assert.deepEqual(syncPlan(slots, [flipped, final]).remove.map((m) => m.id), [2]);
});

test("automatisch verdelen: categorieën nooit gemengd, kleine groepen samen", () => {
  let id = 0;
  const make = (category, strengthId, n) =>
    Array.from({ length: n }, () => ({ id: ++id, category, strengthId, strength: { name: "s" + strengthId } }));
  const teams = [...make("heren", 1, 4), ...make("heren", 2, 7), ...make("heren", 3, 2), ...make("heren", 4, 1), ...make("dames", 2, 1), ...make("dames", 3, 2)];
  const poules = distribute(teams, 4);
  assert.deepEqual(poules.map((p) => p.teamIds.length), [3, 4, 4, 3, 3]);
  for (const poule of poules) {
    assert.equal(new Set(poule.teamIds.map((i) => teams[i - 1].category)).size, 1);
  }
});

test("speelvolgorde in rondes: niemand twee keer tegelijk", () => {
  let id = 0;
  const poule = (pouleId, teams) =>
    roundRobin(teams).map(([a, b]) => ({
      id: ++id,
      pouleId,
      status: "Scheduled",
      teams: [a, b].map((t) => ({ teamId: t, team: { player1: { id: t } } })),
    }));
  // zoals de voormiddag: twee poules van 4 en drie van 3
  const matches = [
    ...poule(1, [1, 2, 3, 4]), ...poule(2, [5, 6, 7, 8]),
    ...poule(3, [9, 10, 11]), ...poule(4, [12, 13, 14]), ...poule(5, [15, 16, 17]),
  ];
  const check = (courts) => {
    const rounds = playRounds(matches, courts);
    assert.equal(new Set(rounds.flat().map((m) => m.id)).size, matches.length);
    for (const round of rounds) {
      const teams = round.flatMap((m) => m.teams.map((t) => t.teamId));
      assert.equal(new Set(teams).size, teams.length);
      assert.ok(round.length <= courts);
    }
    return rounds.length;
  };
  assert.equal(check(10), 3);
  assert.equal(check(4), 6);
  assert.equal(check(1), matches.length);
  assert.equal(nextAssignments(matches, [{ id: 1 }, { id: 2 }, { id: 3 }]).length, 3);
});

test("poules van 3, 4 en 5 teams: nooit meer rondes dan nodig", () => {
  for (const sizes of [[3], [4], [5], [5, 5, 5], [3, 4, 5], [5, 5, 5, 5]]) {
    let id = 0;
    let team = 0;
    const matches = sizes.flatMap((size, pouleId) =>
      roundRobin(Array.from({ length: size }, () => ++team)).map(([a, b]) => ({
        id: ++id,
        pouleId,
        status: "Scheduled",
        teams: [a, b].map((t) => ({ teamId: t, team: { player1: { id: t } } })),
      }))
    );
    const needed = Math.max(...sizes.map((n) => (n % 2 ? n : n - 1)));
    assert.equal(playRounds(matches, 10).length, needed, sizes.join(","));
  }
});

test("afmelden: 21-0 21-0 voor de tegenstander, herkenbaar per team", () => {
  const match = (side) => ({ teams: [{ teamId: 1 }, { teamId: 2 }], setResults: walkoverSets(side) });
  assert.equal(forfeitSide(match(0)), 0);
  assert.equal(forfeitSide(match(1)), 1);
  assert.equal(forfeitSide({ setResults: [{ team1Score: 21, team2Score: 1 }, { team1Score: 21, team2Score: 0 }] }), null);
  assert.deepEqual([...withdrawnTeams([match(1)])], [2]);
  assert.ok(forfeitedBy(match(0), 1) && !forfeitedBy(match(0), 2));
});

test("uitnodiging: alleen geldig met juiste sleutel, ongewijzigd en niet verlopen", () => {
  const token = createInvite("a@test.local", "geheim", 0);
  assert.equal(readInvite(token, "geheim", 1000), "a@test.local");
  assert.equal(readInvite(token, "ander", 1000), null);
  assert.equal(readInvite(token, "geheim", 8 * 86400000), null);
  const [, signature] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ email: "x@test.local", expires: 1e15 })).toString("base64url");
  assert.equal(readInvite(`${forged}.${signature}`, "geheim", 1000), null);
  for (const bad of [undefined, "", "abc", "a.b"]) assert.equal(readInvite(bad, "geheim"), null);
});
