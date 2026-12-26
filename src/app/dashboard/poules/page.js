"use client";
import { useState } from "react";
import useSWR from "swr";
import { send, fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { moveWarning } from "@/lib/moveTeam";
import WithTournament from "@/components/WithTournament";
import { PageHeader, FormModal, Field, Empty, Loading, attempt } from "@/components/ui";

function Poules({ tournament }) {
  const { data: poules, mutate } = useSWR(`/api/poules?tournamentId=${tournament.id}`, fetcher);
  const { data: teams = [], mutate: mutateTeams } = useSWR(`/api/teams?tournamentId=${tournament.id}`, fetcher);
  const { data: strengths = [] } = useSWR("/api/strength", fetcher);
  const [form, setForm] = useState(null);
  const [picker, setPicker] = useState(null); // { poule, ids, all }
  const [drag, setDrag] = useState(null); // { team, from }
  const [over, setOver] = useState(null); // poule waar het versleepte team boven hangt

  if (!poules) return <Loading />;

  const reload = () => Promise.all([mutate(), mutateTeams()]);
  const free = teams.filter((t) => !t.pouleId);

  const act = (message, request, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    attempt(async () => {
      try {
        await request();
      } finally {
        await reload();
      }
    }, message);
  };

  const generate = (poule) =>
    act(
      "Wedstrijden aangemaakt",
      () => send("POST", "/api/generate-matches", { pouleId: poule.id }),
      poule.matches.length ? "Opnieuw genereren wist alle wedstrijden en scores van deze poule. Doorgaan?" : null
    );

  // to = null: team valt uit
  const move = (team, from, to) => {
    const warning = moveWarning(team.id, teamName(team), from, to);
    act(
      to ? `${teamName(team)} staat nu in ${to.name}` : "Team uit poule gehaald",
      () => send("PUT", "/api/teams", { id: team.id, pouleId: to?.id ?? null, dropMatches: Boolean(warning) }),
      warning
    );
  };

  const drop = (to) => (event) => {
    event.preventDefault();
    setOver(null);
    if (drag && drag.from.id !== to.id) move(drag.team, drag.from, to);
    setDrag(null);
  };

  const addTeams = async () => {
    if (!picker.ids.length) throw new Error("Kies minstens één team.");
    try {
      for (const id of picker.ids) await send("PUT", "/api/teams", { id, pouleId: picker.poule.id });
    } finally {
      await reload();
    }
  };

  const toggle = (id) =>
    setPicker({ ...picker, ids: picker.ids.includes(id) ? picker.ids.filter((x) => x !== id) : [...picker.ids, id] });

  const choices = picker ? free.filter((t) => picker.all || t.strengthId === picker.poule.strengthId) : [];

  return (
    <>
      <PageHeader title="Poules" subtitle={`${free.length} teams nog zonder poule${poules.length > 1 ? " · sleep een team (of tik op ⇄) om te verplaatsen" : ""}`}>
        <button className="btn primary" onClick={() => setForm({ name: `Poule ${poules.length + 1}`, strengthId: "" })}>+ Nieuwe poule</button>
      </PageHeader>

      {poules.length === 0 && <Empty>Nog geen poules. Maak er een aan en voeg teams toe.</Empty>}

      <div className="grid">
        {poules.map((poule) => (
          <section
            key={poule.id}
            className={`card ${over === poule.id ? "drop" : ""}`}
            onDragOver={(e) => {
              if (!drag || drag.from.id === poule.id) return;
              e.preventDefault();
              setOver(poule.id);
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
            onDrop={drop(poule)}
          >
            <div className="card-head">
              <h2>{poule.name}</h2>
              <span className="badge">{poule.strength.name}</span>
            </div>
            <ul className="list">
              {poule.teams.map((team) => (
                <li
                  key={team.id}
                  draggable={poules.length > 1}
                  className={poules.length > 1 ? "draggable" : ""}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", String(team.id)); // nodig voor Firefox
                    setDrag({ team, from: poule });
                  }}
                  onDragEnd={() => {
                    setDrag(null);
                    setOver(null);
                  }}
                >
                  <span className="team-name">{teamName(team)}</span>
                  <span className="row-actions">
                    {poules.length > 1 && (
                      // Klein icoon met de echte keuzelijst onzichtbaar erbovenop (voor aanraakschermen)
                      <span className="btn icon move">
                        <span aria-hidden>⇄</span>
                        <select
                          value=""
                          aria-label={`${teamName(team)} verplaatsen`}
                          onChange={(e) => move(team, poule, poules.find((p) => p.id === Number(e.target.value)))}
                        >
                          <option value="" disabled>Verplaatsen naar...</option>
                          {poules.filter((p) => p.id !== poule.id).map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </span>
                    )}
                    <button className="btn icon" title="Team valt uit" aria-label={`${teamName(team)} uit poule halen`} onClick={() => move(team, poule, null)}>✕</button>
                  </span>
                </li>
              ))}
              {poule.teams.length === 0 && <li className="muted">Nog geen teams</li>}
            </ul>
            <p className="muted">{poule.teams.length} teams · {poule.matches.length} wedstrijden</p>
            <div className="actions">
              <button className="btn small primary" onClick={() => setPicker({ poule, ids: [], all: false })}>+ Teams</button>
              <button className="btn small" onClick={() => generate(poule)} disabled={poule.teams.length < 2}>{poule.matches.length ? "Opnieuw genereren" : "Wedstrijden maken"}</button>
              {poule.matches.length > 0 && (
                <button className="btn small" onClick={() => act("Wedstrijden gewist", () => send("DELETE", `/api/generate-matches?pouleId=${poule.id}`), "Alle wedstrijden en scores van deze poule wissen?")}>Wedstrijden wissen</button>
              )}
              <button className="btn small" onClick={() => setForm({ id: poule.id, name: poule.name, strengthId: poule.strengthId })}>Bewerken</button>
              <button className="btn small danger" onClick={() => act("Poule verwijderd", () => send("DELETE", `/api/poules?id=${poule.id}`), `${poule.name} verwijderen? Ook de wedstrijden en scores verdwijnen.`)}>Verwijderen</button>
            </div>
          </section>
        ))}
      </div>

      {form && (
        <FormModal
          title={form.id ? "Poule bewerken" : "Nieuwe poule"}
          onClose={() => setForm(null)}
          onSubmit={async () => {
            await send(form.id ? "PUT" : "POST", "/api/poules", { ...form, strengthId: Number(form.strengthId), tournamentId: tournament.id });
            await reload();
          }}
        >
          <Field label="Naam"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus /></Field>
          <Field label="Sterkte">
            <select value={form.strengthId} onChange={(e) => setForm({ ...form, strengthId: e.target.value })} required>
              <option value="">Kies een sterkte</option>
              {strengths.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
        </FormModal>
      )}

      {picker && (
        <FormModal title={`Teams toevoegen aan ${picker.poule.name}`} submitLabel={`Toevoegen (${picker.ids.length})`} onClose={() => setPicker(null)} onSubmit={addTeams}>
          <label className="check">
            <input type="checkbox" checked={picker.all} onChange={(e) => setPicker({ ...picker, all: e.target.checked, ids: [] })} />
            Toon alle sterktes
          </label>
          <div className="picker">
            {choices.map((team) => (
              <label key={team.id} className="check">
                <input type="checkbox" checked={picker.ids.includes(team.id)} onChange={() => toggle(team.id)} />
                <span>{teamName(team)} <small className="muted">{team.strength.name}</small></span>
              </label>
            ))}
            {choices.length === 0 && <p className="muted">Geen vrije teams.</p>}
          </div>
        </FormModal>
      )}
    </>
  );
}

export default function PoulesPage() {
  return <WithTournament>{Poules}</WithTournament>;
}
