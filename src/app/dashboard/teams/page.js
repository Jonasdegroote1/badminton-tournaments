"use client";
import { useState } from "react";
import useSWR from "swr";
import { send, fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { moveWarning } from "@/lib/moveTeam";
import { CATEGORIES } from "@/lib/categories";
import WithTournament from "@/components/WithTournament";
import { PageHeader, FormModal, Field, Empty, Loading, attempt } from "@/components/ui";

function Teams({ tournament }) {
  const { data: teams, mutate } = useSWR(`/api/teams?tournamentId=${tournament.id}`, fetcher);
  const { data: players = [] } = useSWR(`/api/players?tournamentId=${tournament.id}`, fetcher);
  const { data: poules = [] } = useSWR(`/api/poules?tournamentId=${tournament.id}`, fetcher);
  const { data: strengths = [] } = useSWR("/api/strength", fetcher);
  const [search, setSearch] = useState("");
  const [strength, setStrength] = useState("");
  const [category, setCategory] = useState("");
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState([]);

  if (!teams) return <Loading />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const rows = teams.filter(
    (t) => teamName(t).toLowerCase().includes(search.toLowerCase()) && (!strength || t.strengthId === Number(strength)) && (!category || (t.category || "geen") === category)
  );

  const save = async () => {
    const data = {
      id: form.id,
      tournamentId: tournament.id,
      player1Id: Number(form.player1Id),
      player2Id: Number(form.player2Id) || null,
      strengthId: Number(form.strengthId),
      category: form.category || null,
      ...(form.id ? { pouleId: Number(form.pouleId) || null } : {}),
    };
    const current = teams.find((t) => t.id === form.id);
    if (current?.pouleId && current.pouleId !== data.pouleId) {
      const find = (id) => poules.find((p) => p.id === id);
      const warning = moveWarning(current.id, teamName(current), find(current.pouleId), find(data.pouleId));
      if (warning) {
        if (!window.confirm(warning)) throw new Error("Niet opgeslagen.");
        data.dropMatches = true;
      }
    }
    await send(form.id ? "PUT" : "POST", "/api/teams", data);
    await mutate();
  };

  const remove = (team) => {
    if (!window.confirm(`Team ${teamName(team)} verwijderen?`)) return;
    attempt(async () => {
      await send("DELETE", `/api/teams?id=${team.id}`);
      await mutate();
    }, "Team verwijderd");
  };

  const setTeamCategory = (team, value) =>
    attempt(async () => {
      await send("PUT", "/api/teams", { id: team.id, category: value || null });
      await mutate();
    }, "Categorie opgeslagen");

  // alleen wat ook zichtbaar is telt mee, zodat een filter nooit ongemerkt teams wijzigt
  const chosen = rows.filter((t) => selected.includes(t.id));
  const allChosen = rows.length > 0 && chosen.length === rows.length;
  const toggle = (teamId) =>
    setSelected((ids) => (ids.includes(teamId) ? ids.filter((x) => x !== teamId) : [...ids, teamId]));

  const changeChosen = (change) =>
    attempt(async () => {
      try {
        for (const team of chosen) await send("PUT", "/api/teams", { id: team.id, ...change });
      } finally {
        await mutate();
      }
      setSelected([]);
    }, `${chosen.length} team(s) aangepast`);

  const categoryOptions = CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>);

  const playerSelect = (key, label, emptyLabel, required) => (
    <Field label={label}>
      <select value={form[key]} onChange={set(key)} required={required}>
        <option value="">{emptyLabel}</option>
        {players.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
      </select>
    </Field>
  );

  return (
    <>
      <PageHeader title="Teams" subtitle={`${teams.length} teams, ${teams.filter((t) => !t.pouleId).length} zonder poule`}>
        <button className="btn primary" onClick={() => setForm({ player1Id: "", player2Id: "", strengthId: "", category: "" })}>+ Nieuw team</button>
      </PageHeader>

      <div className="filters">
        <input className="search" type="search" placeholder="Zoek een speler" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={strength} onChange={(e) => setStrength(e.target.value)}>
          <option value="">Alle sterktes</option>
          {strengths.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select aria-label="Filter categorie" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Alle categorieën</option>
          {categoryOptions}
          <option value="geen">zonder categorie</option>
        </select>
      </div>

      {rows.length > 0 && (
        <div className="bulk">
          <label className="check">
            <input type="checkbox" checked={allChosen} onChange={() => setSelected(allChosen ? [] : rows.map((t) => t.id))} />
            {chosen.length ? `${chosen.length} geselecteerd` : "Alles selecteren"}
          </label>
          {chosen.length > 0 && (
            <>
              <select className="inline" aria-label="Categorie voor selectie" value="" onChange={(e) => changeChosen({ category: e.target.value === "geen" ? null : e.target.value })}>
                <option value="" disabled>Categorie instellen...</option>
                {categoryOptions}
                <option value="geen">geen categorie</option>
              </select>
              <select className="inline" aria-label="Sterkte voor selectie" value="" onChange={(e) => changeChosen({ strengthId: Number(e.target.value) })}>
                <option value="" disabled>Sterkte instellen...</option>
                {strengths.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </>
          )}
        </div>
      )}

      {rows.length === 0 ? (
        <Empty>Geen teams gevonden.</Empty>
      ) : (
        <section className="card table-wrap">
          <table className="stack">
            <thead><tr><th>Team</th><th>Categorie</th><th>Sterkte</th><th>Poule</th><th></th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td>
                    <label className="check">
                      <input type="checkbox" checked={selected.includes(t.id)} onChange={() => toggle(t.id)} />
                      {teamName(t)}
                    </label>
                  </td>
                  <td>
                    <select className="inline" aria-label={`Categorie ${teamName(t)}`} value={t.category || ""} onChange={(e) => setTeamCategory(t, e.target.value)}>
                      <option value="">categorie?</option>
                      {categoryOptions}
                    </select>
                  </td>
                  <td><span className="badge">{t.strength.name}</span></td>
                  <td>{t.poule?.name || <span className="muted">geen</span>}</td>
                  <td className="row-actions">
                    <button className="btn small" onClick={() => setForm({ id: t.id, player1Id: t.player1Id, player2Id: t.player2Id || "", strengthId: t.strengthId, category: t.category || "", pouleId: t.pouleId || "" })}>Bewerken</button>
                    <button className="btn small danger" onClick={() => remove(t)}>Verwijderen</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {form && (
        <FormModal title={form.id ? "Team bewerken" : "Nieuw team"} onClose={() => setForm(null)} onSubmit={save}>
          {playerSelect("player1Id", "Speler 1", "Kies een speler", true)}
          {playerSelect("player2Id", "Speler 2", "Geen (enkelspel)", false)}
          <Field label="Categorie">
            <select value={form.category} onChange={set("category")}>
              <option value="">Geen</option>
              {categoryOptions}
            </select>
          </Field>
          <Field label="Sterkte">
            <select value={form.strengthId} onChange={set("strengthId")} required>
              <option value="">Kies een sterkte</option>
              {strengths.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          {form.id && (
            <Field label="Poule">
              <select value={form.pouleId} onChange={set("pouleId")}>
                <option value="">Geen poule</option>
                {poules.filter((p) => !p.bracket).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
          )}
        </FormModal>
      )}
    </>
  );
}

export default function TeamsPage() {
  return <WithTournament>{Teams}</WithTournament>;
}
