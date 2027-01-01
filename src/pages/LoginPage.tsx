import { useRef, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
export function LoginPage() {
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  if (user)
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/area-utente"}
        replace
      />
    );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const ok = await (mode === "login"
        ? login(String(form.get("email")).trim(), String(form.get("password")))
        : register(
            String(form.get("name")).trim(),
            String(form.get("email")).trim(),
            String(form.get("password")),
          ));
      if (!ok) {
        setError(
          mode === "login"
            ? "Email o password non corrette."
            : "Registrazione non completata. Controlla la tua email per confermare l’account.",
        );
        return;
      }
      // AuthProvider updates the profile; the role-aware redirect above uses that fresh state.
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Operazione non riuscita. Riprova più tardi.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="wrap section">
      <div className="mx-auto max-w-md">
        <p className="eyebrow mb-4">Victoria in Cristo · Area personale</p>
        <h1 className="section-title">
          {mode === "login" ? "Accedi." : "Crea il tuo account."}
        </h1>
        <p className="mt-5 text-sm leading-7 muted">
          I contenuti restano pubblici. Accedi per salvare le tue risorse; gli
          amministratori possono gestire il sito dalla dashboard.
        </p>
        <div
          className="mt-7 grid grid-cols-2 gap-2"
          role="group"
          aria-label="Scegli accesso o registrazione"
        >
          <button
            disabled={busy}
            onClick={() => {
              setMode("login");
              setError("");
            }}
            aria-pressed={mode === "login"}
            className={`chip ${mode === "login" ? "active" : ""}`}
          >
            Accedi
          </button>
          <button
            disabled={busy}
            onClick={() => {
              setMode("register");
              setError("");
            }}
            aria-pressed={mode === "register"}
            className={`chip ${mode === "register" ? "active" : ""}`}
          >
            Registrati
          </button>
        </div>
        <form
          onSubmit={submit}
          className="form-grid admin-panel mt-5"
          aria-busy={busy}
        >
          <fieldset disabled={busy} className="form-grid">
            {mode === "register" && (
              <label>
                Nome
                <input
                  required
                  name="name"
                  autoComplete="name"
                  maxLength={150}
                />
              </label>
            )}
            <label>
              Email
              <input
                required
                type="email"
                name="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                inputMode="email"
                maxLength={254}
              />
            </label>
            <label>
              Password
              <input
                required
                minLength={mode === "register" ? 8 : undefined}
                type="password"
                name="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
            </label>
            <button className="btn" disabled={busy}>
              {busy ? "Attendi…" : mode === "login" ? "Entra" : "Crea account"}
            </button>
          </fieldset>
          {busy && (
            <p role="status" className="text-sm muted">
              {mode === "login"
                ? "Accesso in corso…"
                : "Registrazione in corso…"}
            </p>
          )}
          {error && (
            <p role="alert" className="error-message" style={{ margin: 0 }}>
              {error}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
