import { Melding } from "@/components/ui/melding";
import { sleutelstatus } from "@/lib/kluis/versleutelen";

/** Zonder KLUIS_SLEUTEL start de kluis niet; dat zeggen we dan ook gewoon. */
export function KluisUit() {
  const status = sleutelstatus();
  return (
    <Melding toon="waarschuwing" titel="De kluis staat uit">
      <p>
        {status === "ontbreekt"
          ? "De omgevingsvariabele KLUIS_SLEUTEL ontbreekt op de server."
          : "De omgevingsvariabele KLUIS_SLEUTEL heeft niet de goede vorm (64 hexadecimale tekens)."}{" "}
        Zonder sleutel kan de kluis niets versleutelen of lezen. Hoe je hem instelt, staat in DEPLOY.md (Plesk →
        Node.js → omgevingsvariabelen; daarna de app herstarten).
      </p>
    </Melding>
  );
}
