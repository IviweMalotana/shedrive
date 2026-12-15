"use client";

import { useRouter } from "next/navigation";
import { csrfHeaders } from "@/lib/csrf";

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { ...csrfHeaders() },
    });
    router.push("/login");
    router.refresh();
  }

  return (
    <button className="btn btn-sm btn-ghost" onClick={logout}>
      sign out
    </button>
  );
}
