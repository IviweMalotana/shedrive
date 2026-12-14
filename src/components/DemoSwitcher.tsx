"use client";

interface DemoUser {
  id: string;
  displayName: string;
  role: string;
}

/**
 * Demo-only identity switcher. Sets a plain cookie so you can walk a deal as
 * the buyer, seller, attorney or Trust & Safety. Replace with real auth.
 */
export function DemoSwitcher({ current, users }: { current: string; users: DemoUser[] }) {
  return (
    <select
      className="select"
      style={{ width: "auto", padding: "6px 8px", fontSize: "0.78rem" }}
      value={current}
      title="Demo: switch signed-in user"
      onChange={(e) => {
        document.cookie = `demo_user=${e.target.value};path=/;max-age=86400`;
        location.reload();
      }}
    >
      {users.map((u) => (
        <option key={u.id} value={u.id}>
          {u.displayName} · {u.role}
        </option>
      ))}
    </select>
  );
}
