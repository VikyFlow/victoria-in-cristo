const aliases: Record<string, string> = {
  salmo: "salmi",
  giosue: "giosue",
  "cantico dei cantici": "cantico-dei-cantici",
};
export function bibleReferenceUrl(reference: string) {
  const match = reference
    .trim()
    .match(/^([1-3]?\s*[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s]*?)\s+(\d+)(?::(\d+))?/);
  if (!match) return "/bibbia";
  const name = match[1]
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  const slug = aliases[name] || name.replace(/\s+/g, "-");
  return `/bibbia/${slug}/${Number(match[2])}${match[3] ? `/${Number(match[3])}` : ""}`;
}
