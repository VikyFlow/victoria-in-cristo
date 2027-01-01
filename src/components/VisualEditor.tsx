import { useEffect, useRef } from "react";
import { sanitizeHtml } from "../lib/sanitize";
import { supabaseService } from "../services/supabaseService";
export function VisualEditor({
  value,
  onChange,
  onError,
}: {
  value: string;
  onChange: (html: string) => void;
  onError?: (text: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef("");
  useEffect(() => {
    if (ref.current && value !== last.current) {
      ref.current.innerHTML = sanitizeHtml(value);
      last.current = value;
    }
  }, [value]);
  function commit() {
    if (ref.current) {
      const html = sanitizeHtml(ref.current.innerHTML);
      last.current = html;
      onChange(html);
    }
  }
  function command(name: string, arg?: string) {
    ref.current?.focus();
    document.execCommand(name, false, arg);
    commit();
  }
  return (
    <div>
      <div
        className="editor-toolbar"
        role="toolbar"
        aria-label="Formattazione articolo"
      >
        {[
          ["bold", "Grassetto"],
          ["italic", "Corsivo"],
          ["insertUnorderedList", "Elenco"],
          ["insertOrderedList", "Numeri"],
        ].map(([cmd, label]) => (
          <button
            type="button"
            key={cmd}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => command(cmd)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => command("formatBlock", "h2")}
        >
          Titolo H2
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => command("formatBlock", "p")}
        >
          Paragrafo
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => command("formatBlock", "blockquote")}
        >
          Citazione biblica
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const url = window.prompt(
              "Indirizzo del collegamento (https://… o /pagina)",
            );
            if (url && /^(https?:\/\/|\/[^/])/.test(url))
              command("createLink", url);
          }}
        >
          Collegamento
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const input = window.prompt("Link YouTube da incorporare");
            if (!input) return;
            try {
              const u = new URL(input);
              const id =
                u.hostname === "youtu.be"
                  ? u.pathname.slice(1)
                  : ["youtube.com", "www.youtube.com"].includes(u.hostname)
                    ? u.searchParams.get("v")
                    : null;
              if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id))
                throw new Error("Link YouTube non valido");
              command(
                "insertHTML",
                `<p><a href="https://www.youtube.com/watch?v=${id}">Video YouTube</a></p><p><br></p>`,
              );
            } catch {
              onError?.("Inserisci un link YouTube valido.");
            }
          }}
        >
          Video YouTube
        </button>
        <label className="cursor-pointer text-xs inline-flex items-center p-2">
          Immagine
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const url = await supabaseService.uploadImage(file);
                if (!url) throw new Error("Upload non riuscito");
                command("insertImage", url);
              } catch (err) {
                onError?.((err as Error).message);
              }
            }}
          />
        </label>
      </div>
      <div
        ref={ref}
        className="visual-editor content-prose"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="Contenuto dell’articolo"
        aria-multiline="true"
        onInput={commit}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
          commit();
        }}
      />
    </div>
  );
}
