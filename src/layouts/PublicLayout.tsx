import { useEffect, useState } from "react";
import { NavLink, Link, Outlet, useLocation } from "react-router-dom";
import {
  Menu,
  Search,
  X,
  Instagram,
  Youtube,
  ArrowUpRight,
} from "lucide-react";
import { useResource } from "../hooks/useResource";
import { editorialService } from "../services/editorialService";
import { BrandLogo } from "../components/BrandLogo";
import { isBackendConfigured } from "../lib/supabaseClient";
import { useAuth } from "../auth/AuthProvider";
const links = [
  ["/", "Home"],
  ["/scopri-gesu", "Scopri Gesù"],
  ["/domande", "Domande e risposte"],
  ["/articoli", "Articoli"],
  ["/bibbia", "Bibbia"],
  ["/video", "Video"],
  ["/fede-in-azione", "Fede in azione"],
  ["/la-mia-storia", "Chi sono"],
];
export function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const { user } = useAuth();
  const { data: general } = useResource(
    () => editorialService.general(),
    [],
    "general",
  );
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        document.querySelector<HTMLButtonElement>(".mobile-toggle")?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
    let active = true;
    fetch(`/api/page-meta?url=${encodeURIComponent(pathname + search)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((meta) => {
        if (!active || !meta) return;
        document.title = meta.title;
        for (const [name, content] of Object.entries(meta.tags)) {
          const attribute = name.startsWith("og:") ? "property" : "name";
          let element = document.head.querySelector(
            `meta[${attribute}="${name}"]`,
          );
          if (!element) {
            element = document.createElement("meta");
            element.setAttribute(attribute, name);
            document.head.appendChild(element);
          }
          element.setAttribute("content", String(content));
        }
        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) {
          canonical = document.createElement("link");
          canonical.setAttribute("rel", "canonical");
          document.head.appendChild(canonical);
        }
        canonical.setAttribute("href", meta.canonical);
        document.head
          .querySelector('script[type="application/ld+json"]')
          ?.remove();
        if (meta.schema) {
          const script = document.createElement("script");
          script.type = "application/ld+json";
          script.textContent = JSON.stringify(meta.schema);
          document.head.appendChild(script);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname, search]);
  return (
    <div className="marketing-app">
      <a href="#main" className="skip-link">
        Vai al contenuto
      </a>
      {!isBackendConfigured && (
        <div className="demo-banner">
          Anteprima locale · contenuti dimostrativi · accesso e pubblicazione
          richiedono Supabase
        </div>
      )}
      <header className="site-header">
        <div className="wrap header-inner">
          <BrandLogo />
          <nav className="desktop-nav" aria-label="Navigazione principale">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/"}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="header-actions">
            <Link to="/scopri-gesu" className="header-cta">
              Inizia da qui <ArrowUpRight size={17} />
            </Link>
            <Link
              to="/ricerca"
              className="icon-button"
              aria-label="Ricerca globale"
            >
              <Search size={19} />
            </Link>
            <button
              className="icon-button mobile-toggle"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Chiudi menu" : "Apri menu"}
            >
              {open ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
        {open && (
          <nav
            id="mobile-nav"
            className="mobile-nav"
            aria-label="Navigazione mobile"
          >
            {links.map(([to, label]) => (
              <NavLink to={to} key={to}>
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-grid">
            <div>
              <BrandLogo />
              <p>
                Le domande aprono un cammino.
                <br />
                La Parola di Dio illumina i nostri passi.
                <br />
                Un progetto cristiano evangelico, al centro Gesù.
              </p>
            </div>
            <div className="footer-col">
              <strong>Esplora</strong>
              <Link to="/scopri-gesu">Scopri Gesù</Link>
              <Link to="/domande">Domande e risposte</Link>
              <Link to="/bibbia">Leggi la Bibbia</Link>
              <Link to="/percorsi">Percorsi di crescita</Link>
            </div>
            <div className="footer-col">
              <strong>Approfondisci</strong>
              <Link to="/articoli">Articoli</Link>
              <Link to="/video">Video</Link>
              <Link to="/fede-in-azione">Fede in azione</Link>
              <Link to="/newsletter">Newsletter</Link>
            </div>
            <div className="footer-col">
              <strong>Il progetto</strong>
              <Link to="/la-mia-storia">
                Chi sono <ArrowUpRight size={12} className="inline" />
              </Link>
              <Link to="/privacy">Privacy e cookie</Link>
              <Link to={user?.role === "admin" ? "/admin" : "/login"}>
                Area riservata
              </Link>
              <span className="flex gap-4">
                {general?.youtubeUrl &&
                  /^https:\/\//.test(general.youtubeUrl) && (
                    <a
                      href={general.youtubeUrl}
                      aria-label="YouTube"
                      rel="noreferrer"
                      target="_blank"
                    >
                      <Youtube size={20} />
                    </a>
                  )}
                {general?.instagramUrl &&
                  /^https:\/\//.test(general.instagramUrl) && (
                    <a
                      href={general.instagramUrl}
                      aria-label="Instagram"
                      rel="noreferrer"
                      target="_blank"
                    >
                      <Instagram size={20} />
                    </a>
                  )}
              </span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} Victoria in Cristo. Tutti i diritti
              riservati.
            </span>
            <span>Fede biblica. Domande sincere. Speranza in Gesù.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
