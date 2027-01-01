import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  MessageCircle,
  HeartHandshake,
  Users,
  Compass,
  BookOpen,
} from "lucide-react";
import { editorialService } from "../services/editorialService";
import { useResource } from "../hooks/useResource";
import { ResourceState } from "../components/ResourceState";
const icons = [MessageCircle, Compass, HeartHandshake, Users];
export function FaithInActionPage() {
  const {
    data = [],
    loading,
    error,
  } = useResource(
    () => editorialService.entries("action"),
    [],
    "entries:action",
  );
  const order = [
    "condividere-il-vangelo",
    "testimoniare-con-coraggio",
    "servire-nella-vita-quotidiana",
    "camminare-con-un-nuovo-credente",
  ];
  const guides = [...data].sort((a, b) => {
    const ia = order.indexOf(a.slug),
      ib = order.indexOf(b.slug);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
  });
  return (
    <>
      <section className="wrap section action-landing">
        <p className="eyebrow section-kicker">
          <span>
            <ArrowUpRight size={17} />
          </span>{" "}
          Fede in azione · Per chi segue Gesù
        </p>
        <div className="action-landing-grid">
          <div>
            <h1 className="hero-title">
              La fede si vive.
              <br />
              <em>
                Il Vangelo
                <br />
                si condivide.
              </em>
            </h1>
            <p className="action-lede">
              Hai conosciuto Gesù. Ora porta il suo amore nella vita di ogni
              giorno. Risorse bibliche e passi concreti per condividere il
              Vangelo, servire e accompagnare altre persone.
            </p>
            <a className="btn" href="#passi-concreti">
              Scegli il tuo prossimo passo <ArrowUpRight size={22} />
            </a>
          </div>
          <aside className="action-manifesto">
            <ArrowUpRight size={68} strokeWidth={1.3} aria-hidden="true" />
            <h2>
              Non serve
              <br />
              un palco.
              <br />
              <span>
                Comincia
                <br />
                da dove sei.
              </span>
            </h2>
            <p>
              Una persona da ascoltare.
              <br />
              Una buona notizia da condividere.
              <br />
              Un bisogno a cui rispondere.
            </p>
            <Link className="text-link" to="/bibbia/matteo/28/19">
              <BookOpen size={18} />
              Leggi Matteo 28:19–20
              <ArrowRight size={19} />
            </Link>
          </aside>
        </div>
      </section>
      <section className="action-guides-section" id="passi-concreti">
        <div className="wrap section">
          <div className="section-top">
            <div>
              <p className="eyebrow">Dall’ascolto alla vita</p>
              <h2 className="section-title">
                Un passo concreto.
                <br />A partire da oggi.
              </h2>
            </div>
            <p className="section-intro">
              Evangelizzazione, servizio e discepolato.
              <br />
              Scegli da dove iniziare.
            </p>
          </div>
          <ResourceState loading={loading} error={error} />
          <div className="action-guides-grid">
            {guides.map((guide, i) => {
              const Icon = icons[i % icons.length];
              return (
                <Link
                  className={`action-guide action-guide-${i % 2}`}
                  to={`/fede-in-azione/${guide.slug}`}
                  key={guide.id}
                >
                  <div className="action-guide-top">
                    <Icon size={28} />
                    <span>0{i + 1}</span>
                  </div>
                  <h3>{guide.title}</h3>
                  <p>{guide.summary}</p>
                  <span className="path-card-action">
                    Apri la guida e fai un passo <ArrowUpRight size={23} />
                  </span>
                </Link>
              );
            })}
          </div>
          {!loading && !error && !guides.length && (
            <p className="empty-state">
              Le guide pratiche sono in preparazione. Puoi iniziare da Matteo
              28:18–20 e confrontarti con la tua comunità.
            </p>
          )}
        </div>
      </section>
      <section className="wrap section action-next-step">
        <p className="eyebrow">Comincia in piccolo. Comincia davvero.</p>
        <h2 className="section-title">
          La prossima occasione
          <br />
          può essere vicina.
        </h2>
        <p>
          Prepara il cuore nella preghiera. Ascolta chi hai davanti. Condividi
          con amore, chiarezza e rispetto, senza forzare una risposta.
        </p>
        <div className="hero-actions">
          <Link className="btn" to="/fede-in-azione/condividere-il-vangelo">
            Preparati a condividere il Vangelo <ArrowUpRight size={21} />
          </Link>
          <Link
            className="btn secondary"
            to="/fede-in-azione/servire-nella-vita-quotidiana"
          >
            Trova un modo per servire <HeartHandshake size={20} />
          </Link>
        </div>
      </section>
    </>
  );
}
