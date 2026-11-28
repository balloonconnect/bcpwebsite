"use client";

import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { EASE } from "./AnimationWrapper";

type Mode = "signin" | "register" | "reset";

/**
 * UI + validation only. No accounts exist in this demo — wire `onValid`
 * to your auth provider (Shopify customer API, Supabase, Clerk, NextAuth…).
 */
export default function AccountForms() {
  const [mode, setMode] = useState<Mode>("signin");
  const [v, setV] = useState({ first: "", last: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [show, setShow] = useState(false);
  const [notice, setNotice] = useState("");

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setV((p) => ({ ...p, [k]: e.target.value }));
    setErrors((p) => ({ ...p, [k]: "" }));
    setNotice("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (mode === "register" && !v.first.trim()) er.first = "Please enter your first name.";
    if (!/^\S+@\S+\.\S+$/.test(v.email)) er.email = "Please enter a valid email address.";
    if (mode !== "reset") {
      if (!v.password) er.password = "Please enter your password.";
      else if (mode === "register" && (v.password.length < 8 || !/\d/.test(v.password)))
        er.password = "Use at least 8 characters, including a number.";
    }
    setErrors(er);
    if (Object.values(er).some(Boolean)) return;
    setNotice(
      mode === "reset"
        ? "Demo mode: no reset email was sent. Connect an auth provider to enable this."
        : "Demo mode: details are valid, but accounts aren't connected yet, so you haven't been signed in."
    );
  };

  const field = (k: keyof typeof v, label: string, type = "text", auto?: string) => (
    <div>
      <label htmlFor={`ac-${k}`} className="label">{label}</label>
      <div className="relative">
        <input
          id={`ac-${k}`}
          type={k === "password" ? (show ? "text" : "password") : type}
          className="field pr-10"
          value={v[k]}
          onChange={set(k)}
          aria-invalid={!!errors[k]}
          autoComplete={auto}
        />
        {k === "password" && (
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-mute hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff size={16} strokeWidth={1.4} /> : <Eye size={16} strokeWidth={1.4} />}
          </button>
        )}
      </div>
      {errors[k] && <p className="mt-2 text-xs text-clay" role="alert">{errors[k]}</p>}
    </div>
  );

  const title = mode === "signin" ? "Sign in" : mode === "register" ? "Create account" : "Reset password";

  return (
    <div>
      {mode !== "reset" && (
        <LayoutGroup>
          <div className="mb-12 grid grid-cols-2 border-b border-line" role="tablist">
            {(["signin", "register"] as const).map((m) => (
              <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErrors({}); setNotice(""); }} className={`relative pb-4 text-xs uppercase tracking-label transition-colors ${mode === m ? "text-ink" : "text-mute hover:text-ink"}`}>
                {m === "signin" ? "Sign in" : "Register"}
                {mode === m && <motion.span layoutId="acc-tab" className="absolute inset-x-0 -bottom-px h-px bg-ink" transition={{ duration: 0.5, ease: EASE }} />}
              </button>
            ))}
          </div>
        </LayoutGroup>
      )}

      <AnimatePresence mode="wait">
        <motion.form
          key={mode}
          onSubmit={submit}
          noValidate
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="space-y-8"
          data-testid={`form-${mode}`}
        >
          <h1 className="font-display text-5xl font-light">{title}</h1>
          {mode === "reset" && <p className="text-sm text-mute">Enter your email and we&apos;ll send a link to reset your password.</p>}
          {mode === "register" && (
            <div className="grid grid-cols-2 gap-6">
              {field("first", "First name", "text", "given-name")}
              {field("last", "Last name", "text", "family-name")}
            </div>
          )}
          {field("email", "Email", "email", "email")}
          {mode !== "reset" && field("password", "Password", "password", mode === "register" ? "new-password" : "current-password")}

          {mode === "signin" && (
            <button type="button" onClick={() => { setMode("reset"); setNotice(""); }} className="link-underline text-xs text-mute">
              Forgot your password?
            </button>
          )}

          <button className="btn-primary w-full">{mode === "reset" ? "Send reset link" : title}</button>

          {mode === "reset" && (
            <button type="button" onClick={() => { setMode("signin"); setNotice(""); }} className="link-underline block text-xs text-mute">
              ← Back to sign in
            </button>
          )}

          <AnimatePresence>
            {notice && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-bone p-4 text-sm" role="status" data-testid="account-notice">
                {notice}
              </motion.p>
            )}
          </AnimatePresence>
        </motion.form>
      </AnimatePresence>
    </div>
  );
}
