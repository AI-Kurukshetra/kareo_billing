"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "sign-in" | "sign-up";
type AppRole = "practice_admin" | "billing_manager" | "staff" | "patient";

type AuthFormProps = {
  audience: "staff" | "patient";
  signInRedirectPath: string;
};

function resolveRedirectPath(
  audience: "staff" | "patient",
  role: string | null | undefined,
) {
  if (audience === "patient") {
    return role === "patient" ? "/portal" : "/dashboard";
  }

  return role === "patient" ? "/portal" : "/dashboard";
}

export function AuthForm({ audience, signInRedirectPath }: AuthFormProps) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<AppRole>(
    audience === "patient" ? "patient" : "billing_manager",
  );
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const heading =
    mode === "sign-in"
      ? audience === "patient"
        ? "Sign in to the patient portal"
        : "Sign in to SmartRCM"
      : audience === "patient"
        ? "Create your patient portal account"
        : "Create your staff account";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    startTransition(async () => {
      const trimmedEmail = email.trim().toLowerCase();

      if (!trimmedEmail || !password) {
        setMessage("Email and password are required.");
        return;
      }

      if (mode === "sign-in") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          setMessage(error.message);
          return;
        }

        const role = data.user?.user_metadata?.app_role;
        router.push(resolveRedirectPath(audience, typeof role === "string" ? role : null));
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim() || undefined,
            app_role: audience === "patient" ? "patient" : selectedRole,
          },
        },
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      if (data.session) {
        router.push(
          audience === "patient"
            ? "/portal"
            : signInRedirectPath,
        );
        router.refresh();
        return;
      }

      setMessage(
        "Account created. If email confirmation is enabled, confirm the email before signing in.",
      );
      setMode("sign-in");
    });
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/95 p-8 text-slate-900 shadow-2xl shadow-slate-950/15 backdrop-blur">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-700">
            SmartRCM
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{heading}</h1>
        </div>
        <div className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
          Secure access
        </div>
      </div>

      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        {mode === "sign-up" ? (
          <>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Full name
              </span>
              <input
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-0 transition focus:border-cyan-500"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder={audience === "patient" ? "Patient name" : "Billing manager"}
              />
            </label>

            {audience === "staff" ? (
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Staff role
                </span>
                <select
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-0 transition focus:border-cyan-500"
                  value={selectedRole}
                  onChange={(event) => setSelectedRole(event.target.value as AppRole)}
                >
                  <option value="practice_admin">Practice admin</option>
                  <option value="billing_manager">Billing manager</option>
                  <option value="staff">Staff</option>
                </select>
              </label>
            ) : null}
          </>
        ) : null}

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Email
          </span>
          <input
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-0 transition focus:border-cyan-500"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={
              audience === "patient"
                ? "patient@example.com"
                : "billing.manager@practice.com"
            }
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Password
          </span>
          <input
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-0 transition focus:border-cyan-500"
            type="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Minimum 6 characters"
          />
        </label>

        <button
          className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          type="submit"
          disabled={isPending}
        >
          {isPending
            ? "Working..."
            : mode === "sign-in"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <p className="mt-4 min-h-6 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>

      <div className="mt-6 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <span>
          {mode === "sign-in"
            ? audience === "patient"
              ? "Need a portal account?"
              : "Need a staff account?"
            : "Already have an account?"}
        </span>
        <button
          className="font-semibold text-cyan-700"
          type="button"
          onClick={() => {
            setMessage(null);
            setFullName("");
            setSelectedRole(audience === "patient" ? "patient" : "billing_manager");
            setMode(mode === "sign-in" ? "sign-up" : "sign-in");
          }}
        >
          {mode === "sign-in" ? "Create one" : "Sign in"}
        </button>
      </div>
    </div>
  );
}
