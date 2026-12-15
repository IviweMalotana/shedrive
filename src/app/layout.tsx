import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { getSessionUser } from "@/server/session";

export const metadata: Metadata = {
  title: {
    default: "SheDrive — lemme find your next car",
    template: "%s · SheDrive",
  },
  description:
    "the women-only car marketplace · verified sellers · inspected cars · trust-account payments",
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
                  women-only car marketplace
                  <br />
                  verified sellers · inspected cars · trust-account payments
                  <br />
                  SheDrive doesn&apos;t lend money or give financial advice
                </p>
              </div>
              <div className="row" style={{ gap: 28 }}>
                <Link href="/trust">trust &amp; safety</Link>
                <Link href="/legal/terms">terms</Link>
                <Link href="/legal/privacy">privacy (popia)</Link>
                <Link href="/legal/complaints">complaints</Link>
              </div>
            </div>
            <div className="divider" />
            <p className="small" style={{ margin: 0 }}>
              © {new Date().getFullYear()} SheDrive · cape town · johannesburg
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
