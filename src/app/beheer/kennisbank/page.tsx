import { redirect } from "next/navigation";

import { vereisBestuur } from "@/lib/auth/server";

/** De kennisbank is een eigen deel van de site; oude verwijzingen komen hier langs. */
export default async function NaarKennisbank() {
  await vereisBestuur();
  redirect("/kennisbank");
}
