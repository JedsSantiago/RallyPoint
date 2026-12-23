import type { Metadata } from "next";
import Admin from "@/components/admin/Admin";
import { CLUB } from "@/lib/config";
import { US } from "@/lib/market";

export const metadata: Metadata = { title: `Admin demo · ${CLUB.name}` };

export default function Page() {
  return <Admin m={US} />;
}
