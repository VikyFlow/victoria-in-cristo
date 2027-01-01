import { Link } from "react-router-dom";
export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="brand" title="Torna alla home">
      <span className="brand-mark" aria-hidden="true" />
      <span className="brand-name">
        {compact ? "Victoria" : "Victoria"}{" "}
        <span className="brand-sub">in Cristo</span>
      </span>
    </Link>
  );
}
