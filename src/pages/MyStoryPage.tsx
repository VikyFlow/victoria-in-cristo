import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  storyParagraphs,
  prayerLines,
  bornAgainParagraphs,
} from "../data/authorStory";
import { editorialService } from "../services/editorialService";
import { useResource } from "../hooks/useResource";
import { HtmlContent } from "../components/HtmlContent";
import { ResourceState } from "../components/ResourceState";
import storyPhoto from "../../IMG_5622.jpg";
export function MyStoryPage() {
  const {
    data = [],
    loading,
    error,
  } = useResource(
    () => editorialService.entries("testimony"),
    [],
    "entries:testimony",
  );
  const story = data.find((e) => e.slug === "la-mia-storia");
  return (
    <article>
      <section className="wrap hero-grid">
        <div>
          <p className="eyebrow">La mia storia · Un incontro con Gesù</p>
          <h1 className="hero-title">
            {story?.title || "Ciao, sono Victoria."}
          </h1>
          <p className="text-lg leading-8 muted max-w-lg">
            {story?.summary ||
              "Per anni ho cercato qualcosa che in realtà non sapevo stesse cercando me."}
          </p>
          <p className="font-display text-xl italic mt-7 text-gold">
            Sono qui per dirti che c’è un motivo alla tua esistenza. La tua vita
            è preziosa.
          </p>
        </div>
        <img
          className="hero-photo"
          src={story?.coverImage || storyPhoto}
          alt="Victoria, autrice di Victoria in Cristo"
          style={{ objectPosition: "center 20%" }}
        />
      </section>
      <section className="wrap section max-w-3xl">
        <ResourceState error={error} />
        {story ? (
          <div className="content-prose text-lg">
            <HtmlContent html={story.content} />
          </div>
        ) : (
          <div className="content-prose text-lg">
            <h2>Tutto parte da una domanda.</h2>
            {storyParagraphs.slice(1).map((p) => (
              <p key={p}>{p}</p>
            ))}
            <h2>Come sono nata di nuovo?</h2>
            {bornAgainParagraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <h2>Come puoi nascere di nuovo?</h2>
            <blockquote>
              «Ravvedetevi, e ciascuno di voi sia battezzato nel nome di Gesù
              Cristo per il perdono dei peccati; e voi riceverete il dono dello
              Spirito Santo.» — Atti 2:38
            </blockquote>
            <h3>Una preghiera sincera</h3>
            {prayerLines.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <h2>Non sei solo, non sei sola.</h2>
            <p>
              Gesù vive e vuole farti nascere di nuovo donandoti il suo Santo
              Spirito. Cercalo e lui si farà trovare.
            </p>
            <blockquote>
              «Ma quando sarà venuto lui, lo Spirito della verità, egli vi
              guiderà in tutta la verità.» — Giovanni 16:13
            </blockquote>
            <h2>Il versetto che ha cambiato la mia vita</h2>
            <blockquote>
              «Il vento soffia dove vuole, e tu ne odi il rumore, ma non sai né
              d’onde viene né dove va; così è di chiunque è nato dallo Spirito.»
              — Giovanni 3:8
            </blockquote>
            <p>
              Questo versetto mi ha fatto capire che chi nasce dallo Spirito non
              vive più controllato solo da ciò che vede o capisce. Dio guida,
              trasforma e porta in una direzione nuova.
            </p>
          </div>
        )}
        <Link className="btn mt-8" to="/scopri-gesu">
          Inizia a conoscere Gesù <ArrowRight size={16} />
        </Link>
      </section>
    </article>
  );
}
