import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/archivo/index.css";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { getSessionUser } from "@/server/session";

export const metadata: Metadata = {
  title: {
    default: "SheDrive — the verified car marketplace for women",
    template: "%s · SheDrive",
  },
  description:
    "A women-only car marketplace for South Africa. Verified sellers, inspected vehicles, attorney trust escrow, and a handover protocol designed around safety.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  return (
    <html lang="en-ZA">
      <body>
        <Nav user={user} />
        <main>{children}</main>
        <footer className="footer">
          <div className="container">
            <div className="between" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
              <div style={{ maxWidth: 380 }}>
                <div className="brand" style={{ marginBottom: 10 }}>
                  <span className="brand-mark">S</span> SheDrive
                </div>
                <p className="small">
                  A working prototype. Not a licensed financial services provider, credit
                  provider, or dealer. Escrow is held by an independent attorney&apos;s trust
                  account. Finance is provided by partner banks.
                </p>
              </div>
              <div className="row" style={{ gap: 28 }}>
                <Link href="/trust">Trust &amp; safety</Link>
                <Link href="/legal/terms">Terms</Link>
                <Link href="/legal/privacy">Privacy (POPIA)</Link>
                <Link href="/legal/complaints">Complaints</Link>
              </div>
            </div>
            <div className="divider" />
            <p className="small" style={{ margin: 0 }}>
              © {new Date().getFullYear()} SheDrive (working title). Cape Town · Johannesburg.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
