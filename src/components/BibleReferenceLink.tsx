import { Link } from "react-router-dom";
import { BookOpen, ArrowUpRight } from "lucide-react";
import { bibleReferenceUrl } from "../lib/bibleReferences";
export function BibleReferenceLink({ reference }: { reference: string }) {
  return (
    <Link className="bible-reference-link" to={bibleReferenceUrl(reference)}>
      <BookOpen size={17} aria-hidden="true" />
      <span>{reference}</span>
      <ArrowUpRight size={17} aria-hidden="true" />
    </Link>
  );
}
