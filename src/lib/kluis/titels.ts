import "server-only";

import { db } from "@/lib/db";

/**
 * Alleen titels en id's, voor de link "Inloggegevens: in de kluis" op een
 * accountpagina. Nooit gebruikersnaam, wachtwoord of notitie.
 */
export const haalKluistitels = (accountId: string) =>
  db.kluisitem.findMany({
    where: { accountId },
    select: { id: true, titel: true },
    orderBy: { titel: "asc" },
  });
