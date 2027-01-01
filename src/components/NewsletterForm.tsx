import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { supabaseService } from "../services/supabaseService";
import { Link } from "react-router-dom";
export function NewsletterForm() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="newsletter-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const element = e.currentTarget;
        const f = new FormData(element);
        setBusy(true);
        setError("");
        try {
          await supabaseService.subscribe(
            String(f.get("name") || ""),
            String(f.get("email")),
            f.get("consent") === "on",
          );
          setStatus("Iscrizione registrata. Grazie per essere qui!");
          element.reset();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="newsletter-fields">
        <input
          type="email"
          name="email"
          aria-label="Il tuo indirizzo email"
          placeholder="Il tuo indirizzo email"
          autoComplete="email"
          required
          maxLength={254}
        />
        <button className="btn" disabled={busy}>
          {busy ? "Invio…" : "Iscriviti"}
          <ArrowRight size={16} />
        </button>
      </div>
      <label className="consent">
        <input name="consent" type="checkbox" required />
        <span>
          Acconsento a ricevere la newsletter e ho letto l’
          <Link className="underline" to="/privacy">
            informativa privacy
          </Link>
          . Potrò cancellarmi in qualsiasi momento.
        </span>
      </label>
      {status && (
        <p role="status" className="status-message">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
    </form>
  );
}
