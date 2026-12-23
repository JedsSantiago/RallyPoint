"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { Role } from "@/lib/settings";

const KEY = "pb-poc-role"; // sessionStorage, so each tab can show a different view
const subscribe = (tick: () => void) => {
  window.addEventListener("storage", tick);
  return () => window.removeEventListener("storage", tick);
};
const read = (): Role => (sessionStorage.getItem(KEY) === "Front desk" ? "Front desk" : "Owner");
const setRole = (r: Role) => {
  sessionStorage.setItem(KEY, r);
  window.dispatchEvent(new Event("storage"));
};

/** Who the admin demo is being viewed as in this tab. */
export const useRole = (): Role => useSyncExternalStore(subscribe, read, () => "Owner");

/** Demo-only strip at the top of every page: see the site as a player, the owner or the front desk. */
export default function ViewSwitch() {
  const pathname = usePathname();
  const role = useRole();
  const base = /^\/us(\/|$)/.test(pathname) ? "/us" : "";
  const view = pathname.startsWith(`${base}/admin`) ? role : "Player";

  const option = (name: "Player" | Role) => (
    <Link
      key={name}
      href={name === "Player" ? `${base}/book` : `${base}/admin`}
      aria-current={name === view ? "true" : undefined}
      onClick={(e) => {
        if (name === view) e.preventDefault(); // already here
        else if (name !== "Player") setRole(name);
      }}
      className={`flex h-11 items-center rounded-full px-4 text-[14px] font-semibold transition lg:h-9 ${name === view ? "bg-paper text-ink" : "text-paper/85 hover:text-paper"}`}
    >
      {name}
    </Link>
  );

  return (
    <nav aria-label="Demo view" className="flex items-center justify-center gap-3 bg-ink px-3 py-1.5">
      <span className="hidden text-[13px] text-paper/75 lg:inline">View the demo as</span>
      <div className="flex rounded-full bg-paper/10 p-0.5">{(["Player", "Owner", "Front desk"] as const).map(option)}</div>
    </nav>
  );
}
