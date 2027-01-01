import type { HomepageSettings } from "../types/content";
export const homepageDefaults: HomepageSettings = {
  title: "Le grandi domande meritano risposte vere.",
  subtitle:
    "Esplora le domande della vita, scopri ciò che insegna la Bibbia e conosci la persona di Gesù Cristo.",
  image: "/images/mountains.jpg",
  imageAlt: "Montagne e alberi riflessi in un lago, nella luce del mattino",
  featuredArticleIds: [],
  featuredVideoIds: [],
  sections: [
    "paths",
    "questions",
    "articles",
    "jesus",
    "videos",
    "action",
    "newsletter",
  ].map((id) => ({ id, enabled: true })),
};
export const editorialCategories = [
  "Identità e scopo",
  "Dio e fede",
  "Apologetica cristiana",
  "Conoscere Gesù",
  "Relazioni",
  "Dolore e speranza",
  "Preghiera",
  "Adorazione",
  "Spirito Santo",
  "Studi biblici",
  "Crescita spirituale",
  "Attualità e fede",
  "Testimonianze",
];
export const discoverySteps = [
  "Chi è Dio?",
  "Chi è Gesù?",
  "Che cos’è il peccato?",
  "Perché Gesù è morto?",
  "Che cos’è la salvezza?",
  "Chi è lo Spirito Santo?",
  "Come iniziare una relazione con Dio?",
];
export const journeys = [
  {
    slug: "senso-della-vita",
    title: "Sto cercando il senso della vita.",
    query: "scopo",
    description:
      "La tua vita ha valore prima di ogni risultato. Esplora la prospettiva biblica sull’identità e sullo scopo.",
  },
  {
    slug: "dio-esiste",
    title: "Voglio capire se Dio esiste.",
    query: "fede",
    description:
      "Le domande sono un punto di partenza. Confronta ragione, fede e ciò che la Bibbia rivela di Dio.",
  },
  {
    slug: "dolore-e-speranza",
    title: "Sto attraversando un momento difficile.",
    query: "pace",
    description:
      "Non devi affrontare tutto da solo. Scopri parole bibliche di conforto e speranza in Gesù.",
  },
  {
    slug: "conoscere-gesu",
    title: "Voglio conoscere Gesù.",
    query: "Gesu",
    description:
      "Inizia dai Vangeli: la vita, la morte e la risurrezione di Gesù sono al centro della fede cristiana.",
  },
  {
    slug: "iniziare-la-bibbia",
    title: "Voglio iniziare a leggere la Bibbia.",
    query: "Bibbia",
    description:
      "Un libro alla volta, un passo alla volta. Inizia dal Vangelo di Giovanni e annota le tue domande.",
  },
  {
    slug: "crescere-nella-fede",
    title: "Voglio crescere nella fede.",
    query: "preghiera",
    description:
      "Preghiera, Scritture e comunità: risorse per continuare a seguire Gesù nella vita quotidiana.",
  },
];

export function normalizeHomepageSections(
  sections: HomepageSettings["sections"],
) {
  const result = sections.map((section) => ({
    ...section,
    id: section.id === "testimonies" ? "action" : section.id,
  }));
  return result.filter(
    (section, index) =>
      result.findIndex((item) => item.id === section.id) === index,
  );
}
