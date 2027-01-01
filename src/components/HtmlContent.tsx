import { Fragment } from "react";
import { sanitizeHtml } from "../lib/sanitize";
import { ConsentVideo } from "./ConsentVideo";
export function HtmlContent({ html }: { html: string }) {
  const safe = sanitizeHtml(html);
  const parts = safe.split(
    /<p>\s*<a href="https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})">Video YouTube<\/a>\s*<\/p>/g,
  );
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          <ConsentVideo key={i} id={part} />
        ) : (
          <div key={i} dangerouslySetInnerHTML={{ __html: part }} />
        ),
      )}
    </>
  );
}
