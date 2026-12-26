"use client";
import { useEffect, useState } from "react";
import { create } from "zustand";

const useToasts = create((set) => ({ toast: null, show: (toast) => set({ toast }) }));

export const notify = (message, type = "ok") => useToasts.getState().show({ message, type, at: Date.now() });

// Voert een actie uit en toont altijd het resultaat; geeft true terug als het gelukt is
export async function attempt(action, success) {
  try {
    await action();
    if (success) notify(success);
    return true;
  } catch (error) {
    notify(error.message, "error");
    return false;
  }
}

export function Toaster() {
  const { toast, show } = useToasts();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => show(null), 4000);
    return () => clearTimeout(timer);
  }, [toast, show]);
  if (!toast) return null;
  return (
    <div className={`toast ${toast.type}`} role="status" onClick={() => show(null)}>
      {toast.message}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

// Modal met formulier: blijft open bij een fout, sluit als opslaan lukt
export function FormModal({ title, onClose, onSubmit, submitLabel = "Opslaan", children }) {
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await attempt(onSubmit, "Opgeslagen");
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        {children}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Annuleren</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? "Bezig..." : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </header>
  );
}

export const Empty = ({ children }) => <div className="card empty">{children}</div>;
export const Loading = () => <div className="card empty">Laden...</div>;
