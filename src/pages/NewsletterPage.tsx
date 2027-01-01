import { NewsletterForm } from "../components/NewsletterForm";
export function NewsletterPage() {
  return (
    <section className="wrap section max-w-2xl">
      <p className="eyebrow">Restiamo in cammino</p>
      <h1 className="hero-title">Una pausa per ciò che conta.</h1>
      <p className="muted leading-8 mb-8">
        Ricevi nuovi articoli, riflessioni e risorse bibliche per continuare a
        conoscere Gesù. Puoi cancellarti quando vuoi.
      </p>
      <NewsletterForm />
    </section>
  );
}
