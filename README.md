# AtB Buss & Tog – Alexa-skill for Trondheim

En Amazon Alexa-skill som forteller deg når neste buss eller tog går fra holdeplassen din, med sanntidsdata for AtB (Trondheim) og alle tog i Norge.

```
"Alexa, ask my bus stop when the next bus leaves."
→ "From Prinsens gate, the next bus is the 3 to Lohove in 4 minutes.
   After that, the 22 to Tiller in 9 minutes."
```

Avgangsdataene kommer fra [Entur](https://developer.entur.org/) sitt gratis og åpne Journey Planner-API. Du trenger ingen API-nøkkel, ingen AWS-konto og intet betalingskort. Skillen kjører på Amazons gratis Alexa-hosted-tjeneste og installeres bare på din egen konto. Ingenting publiseres i Alexa-butikken.

> Selv om den er laget for Trondheim, fungerer den for **alle holdeplasser i Norge**, fordi Entur dekker all kollektivtrafikk i landet. Bruk bare dine egne holdeplass-ID-er.

---

## Hva du kan spørre om

Skillen er på engelsk, fordi Alexa ikke støtter norsk.

| Du sier | Du får |
|---|---|
| *"Alexa, ask my bus stop when the next bus leaves"* | De 3 neste bussene fra holdeplassen din |
| *"…when does the number 3 leave"* | De neste avgangene for én busslinje |
| *"…when is the next train"* | De 3 neste togene fra stasjonen din |
| *"…which buses leave at 4 pm"* | Busser fra et bestemt klokkeslett |
| *"…when does the number 3 leave tomorrow at 8"* | Én linje, på en annen dag |
| *"…what trains leave on Monday"* | Tog på en bestemt dag |
| *"Alexa, open my bus stop"* | Det samme som «next bus» |

Avganger innen 20 minutter leses opp som «in X minutes». Senere avganger leses opp som klokkeslett. Sier du et klokkeslett som allerede har vært i dag, regner skillen med at du mener i morgen.

---

## Filene i dette repoet

| Fil | Hva det er |
|---|---|
| `lambda/index.js` | Koden til skillen. **Du endrer innstillingene øverst.** |
| `lambda/package.json` | Lister kodebibliotekene skillen trenger. Limes inn uendret. |
| `interactionModel.json` | Frasene Alexa forstår. Limes inn uendret. |
| `find-stop.js` | Hjelpeskript for å finne holdeplass-ID-er |

---

## Installasjon

Regn med **20–30 minutter**, mest venting mens Amazon setter opp ting. Bruk en datamaskin, for Alexa-konsollen er tungvint på mobil.

### Dette trenger du

- En Amazon Echo (eller Alexa-appen) og Amazon-kontoen den er logget inn med
- En datamaskin med nettleser
- Valgfritt: [Node.js](https://nodejs.org) versjon 18 eller nyere, hvis du vil bruke skriptet som finner holdeplasser

### Steg 1 – Last ned filene

Klikk på den grønne **Code**-knappen øverst på denne GitHub-siden → **Download ZIP**, og pakk ut filen. Eller klon repoet:

```
git clone https://github.com/<ditt-brukernavn>/<dette-repoet>.git
```

### Steg 2 – Finn holdeplass-ID-en din

Alle holdeplasser i Norge har en ID som ser slik ut: `NSR:StopPlace:12345`. Du trenger én for bussholdeplassen din, og én for togstasjonen hvis du vil ha togtider.

**Alternativ A – med Node.js.** Åpne en terminal i mappen du lastet ned:

- **Mac:** Åpne Terminal, skriv `cd ` (med mellomrom), dra mappen inn i vinduet og trykk Enter.
- **Windows:** Åpne mappen i Filutforsker, klikk i adressefeltet, skriv `cmd` og trykk Enter.

Kjør så:

```
node find-stop.js "Prinsens gate"
```

Du får en liste som denne:

```
NSR:StopPlace:41613      Prinsens gate, Trondheim
...
```

Kopier ID-en til holdeplassen din. Gjør det samme for togstasjonen, f.eks. `node find-stop.js "Trondheim S"`.

**Vil du bare ha én retning?** En holdeplass har vanligvis en plattform (en «quay») for hver retning. Slik lister du dem:

```
node find-stop.js --quays NSR:StopPlace:41613
```

Du ser hver plattform med bussene som går derfra akkurat nå, så du kan se hvilken retning som er hvilken. Kopier `NSR:Quay:…`-ID-en for retningen du vil ha.

**Alternativ B – uten Node.js.** Søk opp holdeplassen din på [stoppested.entur.org](https://stoppested.entur.org) og kopier `NSR:StopPlace:…`-ID-en som vises.

### Steg 3 – Legg inn ID-ene i koden

Åpne `lambda/index.js` i et hvilket som helst tekstprogram (TextEdit, Notisblokk, VS Code …) og endre innstillingene øverst:

```js
// ===================== CONFIG – EDIT THESE =====================
const STOP_ID = 'NSR:StopPlace:12345';          // bussholdeplassen din
const QUAY_ID = '';                             // valgfritt: én retning, f.eks. 'NSR:Quay:6789'
const TRAIN_STATION_ID = 'NSR:StopPlace:67890'; // togstasjonen din
const CLIENT_NAME = 'dittnavn-atbalexa';        // valgfritt navn: "<deg>-<app>"
const HOW_MANY = 3;                             // hvor mange avganger som leses opp
// ===============================================================
```

- Behold anførselstegnene rundt hver ID.
- La `QUAY_ID` stå som `''` for å høre busser i alle retninger.
- Sett `CLIENT_NAME` til noe som identifiserer deg. Entur ber alle apper sende med et navn.

Lagre filen.

### Steg 4 – Opprett skillen i Alexa-konsollen

1. Gå til [Alexa Developer Console](https://developer.amazon.com/alexa/console/ask) og logg inn med **den samme Amazon-kontoen som Echo-en din bruker**. Første gang blir du bedt om å fylle ut en kort utviklerprofil.
2. Klikk **Create Skill**.
3. **Name:** f.eks. `AtB Bus`. **Primary locale:** språket Echo-en din bruker. I Alexa-appen finner du det under **Enheter → din Echo → Språk**. Det er vanligvis *English (UK)* eller *English (US)*, og de må stemme nøyaktig overens.
4. **Experience type:** *Other*. **Model:** *Custom*. **Hosting service:** *Alexa-hosted (Node.js)*. Klikk **Next**.
5. **Template:** *Start from scratch*. Klikk **Next** og **Create Skill**.
6. Vent et minutt eller to mens Amazon setter opp skillen. Fanene **Build**, **Code** og **Test** dukker opp øverst når det er ferdig.

### Steg 5 – Legg inn talekommandoene

1. Åpne **Build**-fanen.
2. I menyen til venstre går du til **Interaction Model → JSON Editor**.
3. Merk alt i editoren (Cmd+A / Ctrl+A) og slett det.
4. Lim inn hele innholdet i `interactionModel.json`.
5. Klikk **Save**, og deretter **Build skill**. Vent på *«Build successful»* (ca. ett minutt).

> **Vil du ha en annen startfrase?** Endre `"invocationName": "my bus stop"` før du limer inn. Frasen må være minst to ord og bare små bokstaver. Det er det du sier etter «Alexa, ask …».

### Steg 6 – Legg inn koden

1. Åpne **Code**-fanen.
2. I fillisten til venstre åpner du mappen **lambda** og klikker på **index.js**.
3. Merk alt, slett det, og lim inn **din redigerte** `lambda/index.js`.
4. Klikk på **package.json** i samme mappe, merk alt, slett det, og lim inn `lambda/package.json`.
5. Klikk **Save**, og deretter **Deploy** (øverst til høyre). Vent på *«Deployment successful»*.

### Steg 7 – Test i nettleseren

1. Åpne **Test**-fanen.
2. Endre nedtrekksmenyen øverst fra **Off** til **Development**. Dette slår også på skillen for Echo-en din.
3. Skriv `ask my bus stop when is the next bus` og trykk Enter.
4. Prøv også `ask my bus stop when is the next train` og `ask my bus stop which buses leave at 4 pm`.

Alexa starter hvert svar med navnet på holdeplassen («From …»). Er navnet feil, går du tilbake og sjekker ID-en i steg 3.

### Steg 8 – Bruk den på Echo-en

Ferdig! Si:

> **«Alexa, ask my bus stop when the next bus leaves.»**

Du trenger ikke publisere noe. Skills i utviklingsmodus fungerer med en gang på alle Echo-enheter som er logget inn på kontoen din. For å sjekke, åpne Alexa-appen og gå til **Mer → Skills og spill → Dine skills → Dev**. Skillen skal ligge der.

---

## Endringer senere

- **Endret koden** (f.eks. ny holdeplass): lim den inn i **Code**-fanen, og klikk **Save** og **Deploy**.
- **Endret `interactionModel.json`**: lim den inn i **Build → JSON Editor**, og klikk **Save** og **Build skill**.

Echo-en bruker den nye versjonen med en gang.

---

## Feilsøking

| Problem | Løsning |
|---|---|
| **Echo-en forstår ikke / finner ikke skillen** | Som regel feil språk: Echo-ens språk må være nøyaktig det samme som skillens locale. English (UK) og English (US) regnes som forskjellige. Bytt språk på Echo-en, eller legg til den andre localen i skillen under **Build → Language settings** og lim inn interaction model der også. Sjekk også at Test-fanen står på **Development**. |
| **Feil holdeplassnavn i svaret** | ID-en i `STOP_ID` eller `TRAIN_STATION_ID` er feil. Finn den på nytt i steg 2. |
| **«There are no departures …»** | Holdeplassen har ingen avganger de neste 3 timene (normalt sent på natten), eller du har valgt en plattform uten avganger. Prøv med `QUAY_ID = ''`. |
| **«Sorry, I couldn't reach the timetable»** | Entur svarte ikke. Prøv igjen. Skjer det ofte, sjekk loggene: **Code**-fanen → **CloudWatch Logs**. |
| **«Sorry, something went wrong»** | Som regel en skrivefeil i `index.js`, f.eks. et manglende anførselstegn rundt en ID. Sjekk CloudWatch-loggene for den eksakte feilen. |
| **Busser blandes med tog** | Bussspørsmål hopper over tog, og togspørsmål hopper over busser. Er bussholdeplassen også en togstasjon, ordnes det automatisk. |
| **Det går ikke å spørre om én bestemt toglinje** | Ikke støttet ennå. Togkoder som «R70» passer ikke i Alexas tallfelt. Togspørsmål lister alle tog. |

---

## Slik fungerer det

1. Alexa gjør om talen din til en *intent* (`NextBusIntent` eller `NextTrainIntent`), pluss eventuelt linjenummer, klokkeslett eller dato du sa.
2. Koden i `lambda/index.js` sender en GraphQL-spørring til Entur sitt Journey Planner-API (`https://api.entur.io/journey-planner/v3/graphql`) og ber om kommende avganger fra holdeplassen din.
3. Den fjerner innstilte avganger, beholder bare busser eller bare tog, eventuelt bare én linje, og gjør de første treffene om til en setning Alexa leser opp.

Alle tider håndteres i norsk tid (Europe/Oslo), inkludert overgangen mellom sommer- og vintertid.

---

## Merknader og begrensninger

- Alexa snakker ikke norsk, så skillen er på engelsk, og holdeplassnavn (Prinsens gate, Gløshaugen …) uttales på engelsk.
- Den dekker én bussholdeplass og én togstasjon. Flere holdeplasser («next bus from work») krever et ekstra felt i interaction model.
- Dataene leveres av Entur under [Norsk lisens for offentlige data (NLOD)](https://data.norge.no/nlod/no/2.0). Prosjektet er ikke tilknyttet AtB, Entur eller Amazon.

## Lisens

MIT. Bruk den, endre den, del den.
