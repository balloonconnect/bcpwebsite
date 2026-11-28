"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { computeQuote, type Quote } from "./engine";
import { emptyRequirements, type Requirements } from "./parse";
import type { Recommendation, RecItem } from "./recommend";
import { emptyState, type PackageState } from "./types";

export type View = "packages" | "builder" | "assistant" | "compare" | "summary";
export const VIEWS: { id: View; label: string }[] = [
  { id: "packages", label: "Explore 11 Smart Packages" },
  { id: "builder", label: "Create Custom Package" },
  { id: "assistant", label: "AI Package Assistant" },
  { id: "compare", label: "Compare Packages" },
  { id: "summary", label: "My Package Summary" },
];

export interface ChatMessage {
  id: number;
  from: "bot" | "user";
  text: string;
}
export type Slot = "events" | "dates" | "times" | "venue" | "budget" | "style" | "medium" | "albums" | "addons" | "notes";

export interface AssistantState {
  messages: ChatMessage[];
  req: Requirements;
  done: Slot[];
  expecting: Slot | null;
  rec: Recommendation | null;
  /** items currently accepted by the customer (editable) */
  items: RecItem[];
  removed: string[];
  applied: string[];
}

export const initialAssistant = (): AssistantState => ({ messages: [], req: emptyRequirements(), done: [], expecting: null, rec: null, items: [], removed: [], applied: [] });

interface Ctx {
  state: PackageState;
  update: (fn: (s: PackageState) => PackageState) => void;
  replace: (s: PackageState) => void;
  reset: () => void;
  quote: Quote;
  view: View;
  setView: (v: View) => void;
  step: number;
  setStep: (n: number) => void;
  maxStep: number;
  compare: string[];
  toggleCompare: (id: string) => void;
  assistant: AssistantState;
  setAssistant: (fn: (a: AssistantState) => AssistantState) => void;
  ready: boolean;
}

const C = createContext<Ctx | null>(null);
const KEY = "bcp-package-v1";

export function PackageProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PackageState>(emptyState);
  const [view, setViewRaw] = useState<View>("packages");
  const [step, setStepRaw] = useState(1);
  const [maxStep, setMax] = useState(1);
  const [compare, setCompare] = useState<string[]>([]);
  const [assistant, setAssistantRaw] = useState<AssistantState>(initialAssistant);
  const [ready, setReady] = useState(false);
  const first = useRef(true);

  // restore saved package + view from the URL hash
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { state?: PackageState; step?: number; max?: number };
        if (saved.state && Array.isArray(saved.state.events)) setState({ ...emptyState(), ...saved.state });
        if (saved.step) setStepRaw(saved.step);
        if (saved.max) setMax(saved.max);
      }
    } catch {}
    const h = window.location.hash.replace("#", "") as View;
    if (VIEWS.some((v) => v.id === h)) setViewRaw(h);
    setReady(true);
    const onHash = () => {
      const x = window.location.hash.replace("#", "") as View;
      if (VIEWS.some((v) => v.id === x)) setViewRaw(x);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ state, step, max: maxStep }));
    } catch {}
  }, [state, step, maxStep, ready]);

  const setView = useCallback((v: View) => {
    setViewRaw(v);
    try {
      window.history.replaceState(null, "", `#${v}`);
    } catch {}
    if (!first.current) window.scrollTo({ top: 0, behavior: "auto" });
    first.current = false;
  }, []);

  const setStep = useCallback((n: number) => {
    setStepRaw(n);
    setMax((m) => Math.max(m, n));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      state,
      update: (fn) => setState((s) => fn(s)),
      replace: setState,
      reset: () => {
        setState(emptyState());
        setStepRaw(1);
        setMax(1);
        setAssistantRaw(initialAssistant());
      },
      quote: computeQuote(state),
      view,
      setView,
      step,
      setStep,
      maxStep,
      compare,
      toggleCompare: (id) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id])),
      assistant,
      setAssistant: (fn) => setAssistantRaw((a) => fn(a)),
      ready,
    }),
    [state, view, setView, step, setStep, maxStep, compare, assistant, ready],
  );
  return <C.Provider value={value}>{children}</C.Provider>;
}

export const usePackage = () => {
  const c = useContext(C);
  if (!c) throw new Error("usePackage must be used inside PackageProvider");
  return c;
};
