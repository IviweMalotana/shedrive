import Link from "next/link";
import type { User } from "@/domain/types";
import { getRepo } from "@/server/repo";
import { DemoSwitcher } from "./DemoSwitcher";

export async function Nav({ user }: { user: User }) {
  const db = await (await getRepo()).loadAll();
  const users = db.users.map((u) => ({
    id: u.id,
    displayName: u.displayName,
    role: u.role,
  }));
  const initials = user.displayName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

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
          <Link href="/admin/review">Trust &amp; Safety</Link>
        </nav>
        <div className="nav-user">
          <DemoSwitcher current={user.id} users={users} />
          <span className="pill pill-plum">Tier {user.trustTier}</span>
          <span className="muted small">{user.displayName.split(" ")[0]}</span>
          <span className="avatar" aria-hidden>
            {initials}
          </span>
        </div>
      </div>
    </header>
  );
}
