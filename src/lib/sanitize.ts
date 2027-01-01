import sanitize from "sanitize-html";
export function sanitizeHtml(html: string) {
  return sanitize(html, {
    allowedTags: [
      "p",
      "br",
      "h2",
      "h3",
      "h4",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "ul",
      "ol",
      "li",
      "blockquote",
      "a",
      "img",
      "figure",
      "figcaption",
      "hr",
      "code",
      "pre",
    ],
    allowedAttributes: {
      a: ["href", "title"],
      img: ["src", "alt", "title", "width", "height"],
      h2: ["id"],
      h3: ["id"],
    },
    allowedSchemes: ["http", "https"],
    allowProtocolRelative: false,
    transformTags: {
      img: (_tag, attrs) => ({
        tagName: "img",
        attribs: { ...attrs, loading: "lazy" },
      }),
    },
  });
}
export function prepareArticle(html: string) {
  const headings: { id: string; title: string }[] = [];
  const safe = sanitizeHtml(html).replace(
    /<(h[23])(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi,
    (_, tag, text) => {
      const id = `sezione-${headings.length + 1}`;
      headings.push({ id, title: text.replace(/<[^>]*>/g, "") });
      return `<${tag} id="${id}">${text}</${tag}>`;
    },
  );
  return { html: safe, headings };
}
