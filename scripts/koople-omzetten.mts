// Zet de kaartjes van de oude kennisbank om naar de velden van Koople.
// Hetzelfde als Koople › Beheer › Omzetten op de site.
//
//   npx tsx scripts/koople-omzetten.mts            → droge run: laat zien wat er verandert
//   npx tsx scripts/koople-omzetten.mts --schrijf  → echt omzetten
//
// Probeer het eerst op een kopie van de database (DATABASE_URL naar de kopie).
// De inhoud zelf wordt niet getoond, alleen titels en wat er verandert.
import "../src/lib/env";
import { db } from "../src/lib/db";
import { zetKennisbankOm } from "../src/lib/kennisbank/omzetten-db";

const schrijf = process.argv.includes("--schrijf");
const uitkomst = await zetKennisbankOm(db, "script koople-omzetten", { schrijf });

for (const stap of uitkomst.plan) {
  console.log(`${stap.soort.padEnd(12)} ${stap.titel}`);
  for (const wijziging of stap.wijzigingen) console.log(`    ${wijziging}`);
  if (stap.verloren.length > 0) console.log(`    LET OP, niet teruggevonden: ${stap.verloren.join(", ")}`);
}
const verloren = uitkomst.plan.filter((stap) => stap.verloren.length > 0).length;
console.log(
  `\n${uitkomst.plan.length} van ${uitkomst.totaal} pagina's veranderen; bij ${verloren} ontbreekt iets.` +
    (schrijf ? " Opgeslagen." : " Droge run: er is niets opgeslagen."),
);
await db.$disconnect();
