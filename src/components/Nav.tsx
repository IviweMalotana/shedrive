import Link from "next/link";
import type { User } from "@/domain/types";
import { LogoutButton } from "./LogoutButton";

export function Nav({ user }: { user: User | null }) {
  const initials = user
    ? user.displayName
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
    : "";

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link href="/" className="brand">
          <span className="brand-mark">S</span>
          SheDrive
        </Link>
        <nav className="nav-links">
          <Link href="/browse">Browse</Link>
          <Link href="/sell">Sell your car</Link>
          <Link href="/trust">How vetting works</Link>
          <Link href="/deals/deal_polo">My deal</Link>
          {user?.role === "ADMIN" && <Link href="/admin/review">Trust &amp; Safety</Link>}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              <Link href="/account/security" className="small muted">
                Security
              </Link>
              <span className="pill pill-plum">Tier {user.trustTier}</span>
              <span className="muted small">{user.displayName.split(" ")[0]}</span>
              <span className="avatar" aria-hidden>
                {initials}
              </span>
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className="btn btn-sm btn-primary">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
