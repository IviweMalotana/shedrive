import { ListingCard } from "@/components/ListingCard";
import { listLiveListings } from "@/server/services/catalog";

export const metadata = { title: "Browse verified cars" };

export default async function BrowsePage() {
  const listings = await listLiveListings();

  return (
    <div className="container section">
      <p className="eyebrow">Verified inventory</p>
      <div className="between" style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: "2.4rem" }}>Browse cars</h1>
        <span className="muted small">{listings.length} live listings</span>
      </div>
      <p className="muted" style={{ maxWidth: 620 }}>
        Every listing below has passed identity, vehicle-history and inspection gates. The trust
        tier shows how far the seller has gone — not how nice the photos are.
      </p>

      <div className="row" style={{ margin: "24px 0 30px" }}>
        <span className="pill pill-plum">All</span>
        <span className="pill">Under R200k</span>
        <span className="pill">SUV</span>
        <span className="pill">Bakkie</span>
        <span className="pill">Automatic</span>
        <span className="pill">Cape Town</span>
        <span className="pill">Gauteng</span>
      </div>

      <div className="grid grid-3">
        {listings.map((view) => (
          <ListingCard key={view.listing.id} view={view} />
        ))}
      </div>

      {listings.length === 0 && (
        <div className="panel">
          <p style={{ margin: 0 }}>No live listings yet. Seed the database with `npm run seed`.</p>
        </div>
      )}
    </div>
  );
}
