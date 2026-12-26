"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { send, fetcher } from "@/lib/api";
import { nextAssignments } from "@/lib/order";

// Vinkje in de planning (standaard uit) en wie er nog omgeroepen moet worden; per browser onthouden
export const useAutoFill = create(
  persist(
    (set) => ({
      enabled: false,
      setEnabled: (enabled) => set({ enabled }),
      called: [], // [{ id, courtId }]
      call: (updates) => set((state) => ({ called: [...state.called.filter((c) => !updates.some((u) => u.id === c.id)), ...updates] })),
      dismiss: (ids) => set((state) => ({ called: state.called.filter((c) => !ids.includes(c.id)) })),
    }),
    { name: "autofill" }
  )
);

// Zet de eerstvolgende wedstrijden op de vrije terreinen, met de laatste stand van de server
export async function fillFreeCourts(tournamentId) {
  const [matches, courts] = await Promise.all([
    fetcher(`/api/matches?tournamentId=${tournamentId}`),
    fetcher("/api/courts"),
  ]);
  const updates = nextAssignments(matches, courts);
  for (const update of updates) await send("PUT", "/api/matches", update);
  useAutoFill.getState().call(updates);
  return updates.length;
}
