# Overdracht aan het volgende bestuur

Voor de penningmeester en de secretaris van het nieuwe dagelijks bestuur. Loop
dit lijstje samen met je voorganger door; het duurt een uur en daarna heb je
alles.

---

## 1. Accounts

1. Je voorganger logt in en gaat naar **Beheer › Accounts**.
2. Daar maakt hij voor elk nieuw bestuurslid een account aan: e-mailadres, naam
   en rol **SVR-bestuur**. Het wachtwoord verschijnt één keer op het scherm —
   schrijf het over en log er meteen mee in, want de app vraagt dan om een eigen
   wachtwoord.
3. Werkt jullie account? Zet dan de accounts van het oude bestuur op
   **Uitzetten**. Verwijderen kan niet, en dat is met opzet: het auditlog moet
   blijven kloppen.
4. Controleer de verenigingsaccounts. Die staan op het **functionele** adres van
   elke vereniging (`secretaris@…`), dus bij een bestuurswissel daar hoeft er
   niets te veranderen. Klopt een adres niet meer, maak dan een nieuw account en
   zet het oude uit.

Raakt iemand zijn wachtwoord kwijt: **Accounts › Nieuw wachtwoord**. Het oude
werkt dan meteen niet meer.

### Twee manieren om in het portaal te komen

Op `/inloggen` staan twee tabbladen:

- **Als vereniging** (staat voorop). Kies wie je bent uit de lijst —
  *Studieverenigingen* of *Informanten* (ORAS, Lijst Bèta) — en vul het
  wachtwoord in dat het hele verenigingsbestuur deelt. Je komt alleen in het
  portaal (mededelingen, vergaderingen, agenda's, notulen, documenten), nooit in
  de administratie, en je blijft een jaar ingelogd. Daarnaast zie je de
  **openstaande facturen** van je eigen vereniging (en kun je die als PDF
  downloaden); betaalde facturen en de rekening-courant staan alleen bij een
  eigen account.
- **Met je eigen account**: e-mailadres en wachtwoord, precies zoals altijd. Zo
  logt het SVR-bestuur in, en de verenigingen die een persoonlijk account hebben.

De gedeelde wachtwoorden beheer je bij **Beheer › Portaaltoegang**. Per
vereniging en per informant zie je wanneer het wachtwoord voor het laatst is
gewijzigd en wanneer er voor het laatst is ingelogd, en kun je de toegang
aan- of uitzetten. Informanten voeg je daar ook toe of haal je weg; de
studieverenigingen komen uit `content/verenigingen.json`.

In de kolom **Facturen van** staat van welke relatie in de administratie een
vereniging de openstaande facturen ziet. Bij een exacte naam (de korte of
volledige naam uit `content/verenigingen.json`, en Lijst Bèta = Bèta) koppelt de
app dat zelf zodra je de pagina opent. Kies je zelf iets anders, ook *Geen
facturen*, dan blijft dat staan. In de keuzelijst staan geen personen.

Bovenaan staat hoeveel verenigingen een wachtwoord hebben en hoeveel er de
afgelopen 30 dagen hebben ingelogd. Zolang niet iedereen een wachtwoord heeft,
staat dat ook bij *Te doen* op het dashboard.

**Nieuw jaar, iedereen een wachtwoord.** De knop *Beginwachtwoorden maken voor
iedereen zonder wachtwoord* maakt er in één keer een per vereniging (twee woorden
en een getal). Je ziet ze één keer, met een kopieerknop per regel: kopieer ze
voordat je de pagina verlaat en geef ze zelf door in de groepen. Opgeslagen wordt
alleen de versleutelde versie, en ze komen niet in het auditlog.

**Een vereniging is het wachtwoord vergeten.** Ga naar *Beheer ›
Portaaltoegang*, typ bij die vereniging een nieuw wachtwoord in het veld
*Wachtwoord instellen* en klik op *Opslaan*. Geef het door aan hun bestuur. Het
oude werkt meteen niet meer, en wie er nog mee ingelogd was, moet opnieuw
inloggen. Een wachtwoord moet minstens 4 tekens hebben, verder niets; kies bij
voorkeur een paar losse woorden. De vereniging kan het daarna zelf wijzigen
via *Wachtwoord wijzigen* in het portaal (dan worden hun andere apparaten
uitgelogd).

Na tien foute pogingen voor dezelfde vereniging moet je een minuut wachten.
Bij een bestuurswissel van een vereniging is het verstandig een nieuw
wachtwoord in te stellen.

---

## 2. Het nieuwe boekjaar

1. **Beheer › Boekjaren › Nieuw boekjaar**: naam (bijvoorbeeld
   `SVR 63 · 2027-2028`), het voorvoegsel voor factuurnummers (`SVR63-2027`), de
   begin- en einddatum, en de beginsaldi.
2. Het beginsaldo bank is het eindsaldo van vorig jaar; het beginsaldo eigen
   vermogen neem je over uit de balans, inclusief de waarde van de voorraad.
3. Neem de begroting en de voorraad over uit het vorige jaar en pas de bedragen
   aan.
4. Zet het nieuwe boekjaar op **actief**. Alleen daarin kun je boeken; oude jaren
   blijven te bekijken.

---

## 3. De vergaderingen van het nieuwe jaar

**Beheer › Portaal** heeft een blok *Vergadering toevoegen*. Voer per overleg de
datum, de tijd, de ontvangende vereniging en eventueel de locatie en het
volgnummer in ("SVR 4"). Zodra ze erin staan, zien alle verenigingen ze in het
portaal: bovenaan per overleg de eerstvolgende, daaronder de rest met een filter.

Wordt een vergadering verplaatst of afgelast? Klik in de lijst op **Bewerken**,
pas de datum aan en zet de status op *verplaatst*, of zet hem op *afgelast*. De
stukken blijven gekoppeld. Een afgelaste vergadering blijft doorgestreept in het
portaal staan, zodat niemand denkt dat hij vergeten is.

De agenda zet je er vóór de vergadering bij (*Bestand toevoegen › Agenda*), de
notulen erna. Staat er al een agenda of notulen, dan vraagt de app of je die
vervangt of het nieuwe bestand toevoegt als extra stuk met een eigen titel. Voor
een presentatie of bijlage zijn er eigen soorten. Binnen 14 dagen voor een
vergadering zonder stukken staat er "Nog niet beschikbaar"; verder weg niets.

**In je eigen agenda.** Bij **Beheer › Instellingen › Agenda** maak je een geheime
link voor de agenda-feed (.ics). Het portaal toont die aan wie is ingelogd;
besturen zetten hem in Google Calendar of Outlook ("abonneren via URL"), per
overleg of alles samen. Een nieuwe link maken trekt de oude in. Vul daar ook de
link naar de openbare Google-agenda in; dan toont het portaal de knop "Alle
activiteiten".

Moet iemand zonder login een agenda of notulen zien (een spreker, de
universiteit)? Klik bij het stuk op **Deel** en stuur de link door. Hij werkt
zonder inloggen maar komt niet in Google. Per ongeluk te breed gedeeld? Bij
*Beheer › Portaal* zet **Link intrekken** hem meteen uit.

Zet bij de wissel het vertrekkende bestuur in `content/oud-besturen.json`, dan
staat het op de pagina *Bestuur* van de site (zie `BEWERKEN.md`).

---

## 4. Toegang die overgaat

| Wat | Waar | Wat je moet doen |
|---|---|---|
| **Plesk** | plesk.tudelft.nl, abonnement "SVR bestuur" | Vraag ICT om het wachtwoord op het nieuwe bestuur te zetten, of laat je voorganger het resetten. |
| **GitHub** | github.com/SVRDelft | De organisatie staat op `bestuur-svr@tudelft.nl`. Zorg dat jij bij dat mailaccount kunt; daarmee kom je in GitHub. |
| **Mailbox** | `bestuur-svr@tudelft.nl` | Loopt via de TU. Vraag ICT om de doorstuurregels aan te passen. |
| **Database** | MariaDB op de TU-server | Het wachtwoord staat in Plesk bij *Custom environment variables*. Verander het bij een overdracht en pas `DATABASE_URL` aan. |
| **`AUTH_SECRET`** | Plesk, zelfde plek | Verander je die, dan wordt iedereen uitgelogd. Verder gebeurt er niets; dat is een veilige manier om schoon te beginnen. |

Er is géén `noreply@`-mailbox en geen mailserver: de app verstuurt geen e-mail.
Wachtwoorden geef je dus zelf door.

---

## 4b. Wat er nog openstaat

Loop voor de overdracht de pagina *Debiteuren* langs:

- **Openstaande facturen.** Facturen uit jouw jaar die nog niet betaald zijn,
  blijven in jouw jaar staan. Komt dat geld later binnen, dan boekt het volgende
  bestuur de betaling in zijn eigen jaar; de app doet dat vanzelf goed als zij het
  afschrift inlezen. Zet in de notities van het boekjaar wat je nog verwacht.
- **De rekening-courant.** Staat er nog een saldo bij een persoon — iets dat privé
  met de SVR-pas is betaald, of een voorschot — verreken dat voordat je overdraagt.
  Lukt dat niet, schrijf dan in de overdracht wie het nog moet betalen; het saldo
  loopt gewoon door naar het volgende jaar.

## 5. Back-ups

- **Dagelijks, automatisch**: Plesk, *Backup & Restore*. Controleer bij de
  overdracht of die taak nog aanstaat en of er recente back-ups in staan.
- **Zelf bewaren**: log in en klik op **Overdracht › Back-up downloaden**. Dat
  geeft één zip met de hele database als JSON, alle bonnetjes en alle bestanden
  uit het portaal. Bewaar die buiten de TU-server, bijvoorbeeld in de Drive van
  de SVR. Doe dat minstens eens per maand: ICT heeft de site al eens zonder
  bericht uitgezet. Op *Overdracht* staat wanneer het voor het laatst gebeurde,
  en na 30 dagen meldt het dashboard het.
- De Excel- en PDF-export bij **Overdracht** zijn rapportages voor de
  kascommissie, geen back-up.

---

## 5b. Wat het dashboard meldt

Onder *Te doen* staan, naast te late facturen en de bankcontrole:

- een **kostenpost onder nul** (meestal een factuur die op een kostenpost is
  geboekt; op die factuur kun je hem aan een opbrengstpost hangen);
- een **kostenpost boven de begroting**: vanaf 90% een waarschuwing, boven 100%
  rood;
- een **rekening-courant** op naam van een persoon die langer dan 14 dagen
  openstaat;
- een **back-up** die nooit of meer dan 30 dagen geleden is gedownload;
- een **bankafschrift** dat langer dan 35 dagen geleden is ingelezen;
- verenigingen **zonder portaalwachtwoord**.

De app lost niets van dit alles zelf op; hij zegt alleen waar je moet kijken.

**Herinneringen sturen.** Op *Facturen* staat bij te late facturen een blok
*Herinneringen*: vink aan welke je herinnert, download de PDF's, kopieer per
vereniging de tekst en klik daarna op *Markeren als herinnerd*. De app verstuurt
zelf geen mail.

---

## 5c. Koople, de kennisbank

Op **/koople** (menu *Koople* in de administratie) staat de overdracht: personen,
portefeuilles, jaarkalender, overleggen, tradities, accounts en alle documenten.
Het is een eigen deel van de site, met dezelfde login als `/beheer`: alleen het
bestuur komt erin. De oude adressen (`/kennisbank/...`) sturen door.

- **Zoeken**: de grote zoekbalk op de startpagina, of `/` op elke pagina.
- **Elke pagina** heeft een infobox met de vaste gegevens, een stuk *Over*, links
  naar andere pagina's en *Wordt genoemd in*. Een link maak je met `[[Titel]]`;
  is hij rood, dan bestaat de pagina nog niet en maak je hem met één klik.
- **Iets aanpassen**: *Bewerken* op de pagina. *Pagina toevoegen* staat bij elke
  lijst. Je hebt er geen GitHub voor nodig.
- **Vergissing**: *Geschiedenis* op de pagina toont elke vorige versie en het
  verschil; *Terugzetten* haalt hem terug. *Beheer* toont alles bij elkaar.
- **Check of dit nog klopt**: een gele balk op pagina's waarvan de stand ouder is
  dan een jaar. Klopt het nog, pas dan de stand aan.
- **Telefoonnummers** alleen in de twee telefoonvelden bij personen.
- **Wachtwoorden** alleen in de **Kluis** (menu *Kluis*): versleuteld, opnieuw je
  wachtwoord om hem te openen, en elke keer tonen of kopiëren staat in het
  auditlog. Nooit IBAN's, BSN's of pincodes, ook niet in de kluis.

**Bij de wissel**: loop de pagina **Wissel** samen door (hij is ook af te
drukken). Verander daarna elk wachtwoord in de kluis en vink het af bij *Kluis ›
Wissel*. Geef `KLUIS_SLEUTEL` persoonlijk door (zie DEPLOY.md); zonder die sleutel
is de kluis niet meer te lezen. Vervang de personen van de SV-besturen en werk
de stand bij.

De inhoud staat in de database, niet in GitHub: **de repository is openbaar**. Zet
het importbestand of de teksten dus ook nooit in de repository. De volledige
back-up bij *Overdracht* neemt Koople mee, maar de kluis niet; los downloaden en
inlezen kan bij *Koople › Beheer*.

---

## 6. Wie je waarvoor hebt

| Onderwerp | Bij wie |
|---|---|
| Server, domein, certificaat, e-mail | ICT van de TU Delft (servicedesk), abonnement "SVR bestuur", IP 131.180.77.135 |
| De app zelf | De documentatie in deze repository: `README.md` (gebruik), `DEPLOY.md` (live zetten), `AANNAMES.md` (waarom iets zo werkt), `BEWERKEN.md` (teksten en foto's) |
| De website aanpassen | `BEWERKEN.md`; dat kan iedereen met een GitHub-account, zonder programmeerkennis |

---

## 7. Wat je moet weten voordat je iets verandert

- **Facturen die verstuurd zijn, wijzig je niet.** Corrigeren gaat via een
  creditfactuur. Dat is precies wat een kascommissie wil zien.
- **De omslag verdeelt alleen over wie bevestigd heeft te betalen**, niet over
  wie zich heeft aangemeld. Kosten die ná de omslag binnenkomen gaan in een
  naheffing of bewust ten laste van de SVR.
- **Het auditlog** legt elke wijziging vast met naam en tijdstip. Wissen kan,
  met je wachtwoord, maar er blijft altijd één regel staan die zegt dat het
  gewist is.
- **`storage/`** (de bestanden van het portaal) staat niet in git. Die map zit
  wel in de Plesk-back-up en in de volledige export.
