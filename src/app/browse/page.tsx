import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { listLiveListings } from "@/server/services/catalog";

export const metadata = { title: "Used cars for sale" };

interface BrowseSearch {
  make?: string;
  max?: string;
  province?: string;
}

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<BrowseSearch>;
}) {
  const sp = await searchParams;
  const all = await listLiveListings();

  const make = (sp.make ?? "").trim();
  const province = sp.province ?? "";
  const maxRands = Number(sp.max);
  const maxCents = Number.isFinite(maxRands) && maxRands > 0 ? maxRands * 100 : null;

  const listings = all.filter((view) => {
    const haystack = `${view.vehicle.make} ${view.vehicle.model} ${view.vehicle.variant ?? ""}`.toLowerCase();
    if (make && !haystack.includes(make.toLowerCase())) return false;
    if (maxCents !== null && view.listing.askPriceCents > maxCents) return false;
    if (province && view.vehicle.province !== province) return false;
    return true;
  });

  const filtered = Boolean(make || maxCents !== null || province);

  const quick = [
    { label: "All cars", href: "/browse", active: !filtered },
    { label: "Under R200 000", href: "/browse?max=200000", active: sp.max === "200000" && !province && !make },
    { label: "Cape Town", href: "/browse?province=Western%20Cape", active: province === "Western Cape" && !make && !sp.max },
    { label: "Gauteng", href: "/browse?province=Gauteng", active: province === "Gauteng" && !make && !sp.max },
  ];

  return (
    <div className="container section">
      <p className="eyebrow">Verified inventory</p>
      <div className="between" style={{ marginBottom: 8 }}>
        <h1 style={{ fontSize: "2.6rem" }}>Used cars for sale</h1>
        <span className="muted small">
          {filtered ? `${listings.length} of ${all.length} cars` : `${all.length} cars available`}
        </span>
      </div>
      <p className="muted" style={{ maxWidth: 640 }}>
        Every car on SheDrive is identity-checked, history-checked and independently inspected
        before it is listed.
      </p>

      <form className="search-bar" action="/browse" method="get" style={{ marginTop: 24 }}>
        <label className="search-field">
          <span className="label">Make or model</span>
          <input className="input" name="make" defaultValue={make} placeholder="e.g. BMW, Ranger" />
        </label>
        <label className="search-field">
          <span className="label">Maximum price</span>
          <select className="select" name="max" defaultValue={sp.max ?? ""}>
            <option value="">Any price</option>
            <option value="200000">R200 000</option>
            <option value="300000">R300 000</option>
            <option value="500000">R500 000</option>
            <option value="800000">R800 000</option>
          </select>
        </label>
        <label className="search-field">
          <span className="label">Province</span>
          <select className="select" name="province" defaultValue={province}>
            <option value="">All provinces</option>
            <option value="Western Cape">Western Cape</option>
            <option value="Gauteng">Gauteng</option>
            <option value="North West">North West</option>
          </select>
        </label>
        <button className="btn btn-primary" type="submit">
          Search
        </button>
      </form>

      <div className="row" style={{ margin: "22px 0 30px" }}>
        {quick.map((chip) => (
          <Link key={chip.label} href={chip.href} className={`pill${chip.active ? " pill-plum" : ""}`}>
            {chip.label}
          </Link>
        ))}
        {filtered && (
          <Link href="/browse" className="small muted" style={{ textDecoration: "underline" }}>
            Clear filters
          </Link>
        )}
      </div>

      <div className="grid grid-3">
        {listings.map((view) => (
          <ListingCard key={view.listing.id} view={view} />
        ))}
      </div>

      {listings.length === 0 && (
        <div className="panel" style={{ textAlign: "center", padding: 40 }}>
          <h2 style={{ fontSize: "1.5rem", marginBottom: 8 }}>No cars match your search</h2>
          <p className="muted" style={{ marginBottom: 18 }}>
            Try a different make, price or province.
          </p>
          <Link href="/browse" className="btn btn-sm">
            View all cars
          </Link>
        </div>
      )}
    </div>
  );
}
