"use client";

import { useActionState, useState } from "react";
import { login, type LoginState } from "../actions";

type DemoAccount = { name: string; email: string; password: string; blurb: string };

export default function LoginForm({ demoAccounts }: { demoAccounts: DemoAccount[] }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, { error: null });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form action={formAction} className="rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Log in</h1>
        <label className="mt-5 block text-sm font-semibold" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-xl border border-black/20 bg-white px-4 py-3 text-base"
          placeholder="you@example.com"
        />
        <label className="mt-4 block text-sm font-semibold" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-xl border border-black/20 bg-white px-4 py-3 text-base"
        />
        {state.error && (
          <p role="alert" className="mt-4 rounded-xl bg-not-eligible/10 px-4 py-3 text-sm font-medium text-not-eligible">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="mt-6 w-full rounded-xl bg-primary px-4 py-3 text-base font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
        >
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>

      <aside className="rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 p-6">
        <h2 className="text-lg font-bold">Demo accounts</h2>
        <p className="mt-1 text-sm text-ink/70">No real login. Pick one to fill the form, then press Log in.</p>
        <ul className="mt-4 space-y-4">
          {demoAccounts.map((a) => (
            <li key={a.email} className="rounded-xl border border-black/10 bg-white p-4">
              <p className="font-bold">{a.name}</p>
              <p className="text-sm text-ink/70">{a.blurb}</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
                <dt className="text-ink/60">Email</dt>
                <dd className="font-mono">{a.email}</dd>
                <dt className="text-ink/60">Password</dt>
                <dd className="font-mono">{a.password}</dd>
              </dl>
              <button
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword(a.password);
                }}
                className="mt-3 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white"
              >
                Use this account
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
