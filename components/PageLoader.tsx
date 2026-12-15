"use client";

import { usePathname } from "next/navigation";
import RallyScene from "@/components/RallyScene";
import { CLUB } from "@/lib/config";

/**
 * Full-screen rally shown on first load and after every page change.
 * It lives in the root layout, which stays mounted across navigations. Keying it by pathname remounts it on each
 * route change, and the remount restarts its CSS timer (.page-loader in globals.css): play the rally, then disappear.
 * No JavaScript timers, so it still fades away if scripts are slow or fail.
 */
export default function PageLoader() {
  const pathname = usePathname();
  return (
    <div
      key={pathname}
      role="status"
      className="page-loader fixed inset-0 z-50 flex flex-col items-center justify-center gap-7 bg-sand px-8 lg:gap-9"
    >
      <RallyScene className="w-full max-w-[600px]" />
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="font-serif text-[22px] italic lg:text-3xl">Getting the court ready…</p>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted lg:text-xs">{CLUB.name}</p>
      </div>
    </div>
  );
}
