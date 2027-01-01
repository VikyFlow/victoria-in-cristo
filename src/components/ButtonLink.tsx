import { Link } from "react-router-dom";
import type { ReactNode } from "react";
export function ButtonLink({
  to,
  children,
  variant = "primary",
}: {
  to: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "dark";
}) {
  return (
    <Link className={`btn ${variant !== "primary" ? "secondary" : ""}`} to={to}>
      {children}
    </Link>
  );
}
