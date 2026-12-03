import { permanentRedirect } from "next/navigation";

import { vereisBestuur } from "@/lib/auth/server";

/** De kennisbank heet nu Koople en is een eigen deel van de site. */
export default async function NaarKoople() {
  await vereisBestuur();
  permanentRedirect("/koople");
}
