import { Search, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
export function GlobalSearch() {
  const navigate = useNavigate();
  return (
    <form
      role="search"
      className="global-search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("q");
        navigate(`/ricerca?q=${encodeURIComponent(String(q || ""))}`);
      }}
    >
      <Search size={18} aria-hidden="true" />
      <input
        name="q"
        type="search"
        aria-label="Cerca domande, articoli e video"
        placeholder="Qual è la tua domanda?"
        required
      />
      <button aria-label="Cerca">
        <ArrowRight size={19} />
      </button>
    </form>
  );
}
