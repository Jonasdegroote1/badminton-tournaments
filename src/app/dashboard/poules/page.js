"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { send, fetcher } from "@/lib/api";
import { teamName } from "@/lib/calculateStandings";
import { moveWarning } from "@/lib/moveTeam";
import { distribute } from "@/lib/distribute";
import Bracket from "@/components/Bracket";
import Qualifiers from "@/components/Qualifiers";
import WithdrawModal from "@/components/WithdrawModal";
import { withdrawnTeams } from "@/lib/walkover";
import WithTournament from "@/components/WithTournament";
import { PageHeader, FormModal, Field, Empty, Loading, attempt } from "@/components/ui";

function Poules({ tournament }) {
  const { data: all, mutate } = useSWR(`/api/poules?tournamentId=${tournament.id}`, fetcher);
  const { data: teams = [], mutate: mutateTeams } = useSWR(`/api/teams?tournamentId=${tournament.id}`, fetcher);
  const { data: strengths = [] } = useSWR("/api/strength", fetcher);
  const [form, setForm] = useState(null);
  const [picker, setPicker] = useState(null); // { poule, ids, all }
  const [drag, setDrag] = useState(null); // { team, from }
  const [over, setOver] = useState(null); // poule waar het versleepte team boven hangt
  const [auto, setAuto] = useState(null); // poulegrootte
  const [final, setFinal] = useState(null); // nieuwe eindfase
  const [leaving, setLeaving] = useState(null); // poule waaruit een team zich afmeldt

  if (!all) return <Loading />;
  const poules = all.filter((p) => !p.bracket);
  const knockouts = all.filter((p) => p.bracket);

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

  const preview = auto ? distribute(free, auto) : [];
  const done = (p) => p.matches.filter((m) => m.setResults.length).length;

  const choices = picker ? free.filter((t) => picker.all || t.strengthId === picker.poule.strengthId) : [];

  return (
    <>
      <PageHeader title="Poules" subtitle={`${free.length} teams nog zonder poule${poules.length > 1 ? " · sleep een team (of tik op ⇄) om te verplaatsen" : ""}`}>
        {free.length > 1 && <button className="btn" onClick={() => setAuto(5)}>Automatisch verdelen</button>}
        {poules.length > 0 && (
          <button className="btn" onClick={() => setFinal({ name: "Eindfase", ids: [], perPoule: 2, excluded: [] })}>Eindfase maken</button>
        )}
        {poules.length > 0 && <Link className="btn" href="/dashboard/poules/print">🖨 Afdrukken / Excel</Link>}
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
                  <span className="team-name">
                    {teamName(team)} {withdrawnTeams(poule.matches).has(team.id) && <span className="badge">afgemeld</span>}
                  </span>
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
                    <button className="btn icon" title="Uit poule halen (wist zijn wedstrijden)" aria-label={`${teamName(team)} uit poule halen`} onClick={() => move(team, poule, null)}>✕</button>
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
              {poule.matches.length > 0 && <button className="btn small" onClick={() => setLeaving(poule)}>Team afmelden</button>}
              <button className="btn small" onClick={() => setForm({ id: poule.id, name: poule.name, strengthId: poule.strengthId })}>Bewerken</button>
              <button className="btn small danger" onClick={() => act("Poule verwijderd", () => send("DELETE", `/api/poules?id=${poule.id}`), `${poule.name} verwijderen? Ook de wedstrijden en scores verdwijnen.`)}>Verwijderen</button>
            </div>
          </section>
        ))}
      </div>

      {knockouts.map((poule) => (
        <section key={poule.id} className="card">
          <div className="card-head">
            <h2>{poule.name}</h2>
            <button className="btn small" onClick={() => setLeaving(poule)}>Team afmelden</button>
            <button className="btn small danger" onClick={() => act("Eindfase verwijderd", () => send("DELETE", `/api/poules?id=${poule.id}`), `${poule.name} verwijderen? Ook de scores van de eindfase verdwijnen.`)}>Verwijderen</button>
          </div>
          <Bracket poule={poule} teams={teams} />
        </section>
      ))}

      {leaving && (
        <WithdrawModal
          poule={leaving}
          teams={leaving.bracket ? teams.filter((t) => leaving.matches.some((m) => m.teams.some((x) => x.teamId === t.id))) : leaving.teams}
          tournamentId={tournament.id}
          onClose={() => setLeaving(null)}
          onSaved={reload}
        />
      )}

      {auto && (
        <FormModal
          title="Automatisch verdelen"
          submitLabel="Poules maken"
          onClose={() => setAuto(null)}
          onSubmit={async () => {
            await send("POST", "/api/auto-poules", { tournamentId: tournament.id, size: auto });
            await reload();
          }}
        >
          <Field label="Maximum aantal teams per poule">
            <select value={auto} onChange={(e) => setAuto(Number(e.target.value))}>
              {[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <p className="muted">Alleen de {free.length} teams zonder poule, gegroepeerd per categorie en sterkte. De wedstrijden worden meteen gemaakt.</p>
          {free.some((t) => !t.category) && <p className="warn">{free.filter((t) => !t.category).length} teams hebben nog geen categorie. Vul die eerst in bij Teams, anders kunnen heren en dames samen belanden.</p>}
          <ul className="list">
            {preview.map((p) => <li key={p.name}><span>{p.name}</span><strong>{p.teamIds.length} teams</strong></li>)}
          </ul>
        </FormModal>
      )}

      {final && (
        <FormModal
          title="Eindfase maken"
          submitLabel="Maken"
          onClose={() => setFinal(null)}
          onSubmit={async () => {
            await send("POST", "/api/knockout", { tournamentId: tournament.id, name: final.name, pouleIds: final.ids, perPoule: final.perPoule, excludeIds: final.excluded });
            await reload();
          }}
        >
          <Field label="Naam"><input value={final.name} onChange={(e) => setFinal({ ...final, name: e.target.value })} required /></Field>
          <Field label="Aantal dat doorgaat per poule">
            <select value={final.perPoule} onChange={(e) => setFinal({ ...final, perPoule: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <p className="muted">Kies de poules die samen een eindfase spelen. Ze moeten volledig gespeeld zijn.</p>
          <div className="picker">
            {poules.map((p) => (
              <label key={p.id} className="check">
                <input
                  type="checkbox"
                  checked={final.ids.includes(p.id)}
                  onChange={() => setFinal({ ...final, ids: final.ids.includes(p.id) ? final.ids.filter((x) => x !== p.id) : [...final.ids, p.id] })}
                />
                <span>{p.name} <small className="muted">{done(p)}/{p.matches.length} gespeeld</small></span>
              </label>
            ))}
          </div>
          {final.ids.length > 0 && <p className="muted">Vink een team uit als het niet meedoet met de eindfase.</p>}
          {poules.filter((p) => final.ids.includes(p.id)).map((p) => (
            <Qualifiers
              key={p.id}
              poule={p}
              perPoule={final.perPoule}
              excluded={final.excluded}
              onToggle={(teamId) => setFinal({ ...final, excluded: final.excluded.includes(teamId) ? final.excluded.filter((x) => x !== teamId) : [...final.excluded, teamId] })}
            />
          ))}
        </FormModal>
      )}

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
