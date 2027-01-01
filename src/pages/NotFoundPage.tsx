import { Link } from "react-router-dom";
export function NotFoundPage() {
  return (
    <section className="wrap section">
      <p className="eyebrow">404 · Pagina non trovata</p>
      <h1 className="hero-title">Ritroviamo il cammino.</h1>
      <p className="muted mb-8">
        Questa pagina non esiste oppure non è disponibile al pubblico.
      </p>
      <Link className="btn" to="/">
        Torna alla home
      </Link>
    </section>
  );
}
