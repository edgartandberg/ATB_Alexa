# AtB Bus & Train – Alexa skill for Trondheim

An Amazon Alexa skill that tells you when the next bus or train leaves from your stop, using live real-time data for AtB (Trondheim) and all Norwegian trains.

```
"Alexa, ask my bus stop when the next bus leaves."
→ "From Prinsens gate, the next bus is the 3 to Lohove in 4 minutes.
   After that, the 22 to Tiller in 9 minutes."
```

Departure data comes from [Entur](https://developer.entur.org/)'s free, open Journey Planner API. You don't need an API key, an AWS account or a credit card. The skill runs on Amazon's free Alexa-hosted service and only needs to be installed on your own account. Nothing gets published to the Alexa store.

> Although this was built for Trondheim, it works for **any stop in Norway**, because Entur covers all Norwegian public transport. Just use your own stop IDs.

---

## What you can ask

| You say | What you get |
|---|---|
| *"Alexa, ask my bus stop when the next bus leaves"* | The next 3 buses from your stop |
| *"…when does the number 3 leave"* | The next departures for one bus line |
| *"…when is the next train"* | The next 3 trains from your station |
| *"…which buses leave at 4 pm"* | Buses from a given time |
| *"…when does the number 3 leave tomorrow at 8"* | One line, on another day |
| *"…what trains leave on Monday"* | Trains on a given day |
| *"Alexa, open my bus stop"* | Same as "next bus" |

Departures within 20 minutes are read as "in X minutes". Later ones are read as clock times. If you say a time that has already passed today, the skill assumes you mean tomorrow.

---

## Files in this repo

| File | What it is |
|---|---|
| `lambda/index.js` | The skill's code. **You edit the settings at the top.** |
| `lambda/package.json` | Lists the code libraries the skill needs. Paste it in as-is. |
| `interactionModel.json` | The phrases Alexa understands. Paste it in as-is. |
| `find-stop.js` | Helper script to look up stop IDs |

---

## Installation

Plan for about **20–30 minutes**, most of it waiting for Amazon to set things up. Use a computer, because the Alexa console is awkward on a phone.

### What you need

- An Amazon Echo (or the Alexa app) and the Amazon account it's signed in to
- A computer with a web browser
- Optional: [Node.js](https://nodejs.org) 18 or newer, if you want to use the stop-finder script

### Step 1 – Download the files

Click the green **Code** button at the top of this GitHub page → **Download ZIP**, then unzip it. Or clone the repo:

```
git clone https://github.com/<your-username>/<this-repo>.git
```

### Step 2 – Find your stop ID

Every stop in Norway has an ID that looks like `NSR:StopPlace:12345`. You need one for your bus stop, and one for your train station if you want train times.

**Option A – with Node.js.** Open a terminal in the downloaded folder:

- **Mac:** open Terminal, type `cd ` (with a space), drag the folder into the window and press Enter.
- **Windows:** open the folder in File Explorer, click the address bar, type `cmd` and press Enter.

Then run:

```
node find-stop.js "Prinsens gate"
```

You'll get a list like this:

```
NSR:StopPlace:41613      Prinsens gate, Trondheim
...
```

Copy the ID for your stop. Do the same for your train station, e.g. `node find-stop.js "Trondheim S"`.

**Want only one direction?** A stop usually has a platform (a "quay") for each direction. To list them:

```
node find-stop.js --quays NSR:StopPlace:41613
```

This shows each quay with the buses that currently leave from it, so you can tell which direction is which. Copy the `NSR:Quay:…` ID for the direction you want.

**Option B – without Node.js.** Search for your stop at [stoppested.entur.org](https://stoppested.entur.org) and copy the `NSR:StopPlace:…` ID shown for it.

### Step 3 – Put your IDs in the code

Open `lambda/index.js` in any text editor (TextEdit, Notepad, VS Code…) and edit the settings block at the top:

```js
// ===================== CONFIG – EDIT THESE =====================
const STOP_ID = 'NSR:StopPlace:12345';          // your bus stop
const QUAY_ID = '';                             // optional: one direction, e.g. 'NSR:Quay:6789'
const TRAIN_STATION_ID = 'NSR:StopPlace:67890'; // your train station
const CLIENT_NAME = 'yourname-atbalexa';        // any name: "<you>-<app>"
const HOW_MANY = 3;                             // how many departures to read out
// ===============================================================
```

- Keep the quote marks around each ID.
- Leave `QUAY_ID` as `''` to hear buses in all directions.
- Set `CLIENT_NAME` to something that identifies you. Entur asks every app to send a name.

Save the file.

### Step 4 – Create the skill in the Alexa console

1. Go to the [Alexa Developer Console](https://developer.amazon.com/alexa/console/ask) and sign in with **the same Amazon account your Echo uses**. If this is your first time, you'll be asked to fill in a short developer profile.
2. Click **Create Skill**.
3. **Name:** e.g. `AtB Bus`. **Primary locale:** the language your Echo uses. In the Alexa app, check **Devices → your Echo → Language**. It's usually *English (UK)* or *English (US)*, and these must match exactly.
4. **Experience type:** *Other*. **Model:** *Custom*. **Hosting service:** *Alexa-hosted (Node.js)*. Then click **Next**.
5. **Template:** *Start from scratch*. Then click **Next** and **Create Skill**.
6. Wait a minute or two while Amazon sets up the skill. The **Build**, **Code** and **Test** tabs appear at the top when it's done.

### Step 5 – Add the voice commands

1. Open the **Build** tab.
2. In the left menu, go to **Interaction Model → JSON Editor**.
3. Select everything in the editor (Cmd+A / Ctrl+A) and delete it.
4. Paste in the full contents of `interactionModel.json`.
5. Click **Save**, then **Build skill**. Wait for *"Build successful"* (about a minute).

> **Want a different wake phrase?** Change `"invocationName": "my bus stop"` before you paste it in. The phrase must be at least two words and all lowercase. It's what you say after "Alexa, ask…"

### Step 6 – Add the code

1. Open the **Code** tab.
2. In the file list on the left, open the **lambda** folder and click **index.js**.
3. Select everything, delete it, and paste in **your edited** `lambda/index.js`.
4. Click **package.json** in the same folder, select everything, delete it, and paste in `lambda/package.json`.
5. Click **Save**, then **Deploy** (top right). Wait for *"Deployment successful"*.

### Step 7 – Test it in the browser

1. Open the **Test** tab.
2. Change the dropdown at the top from **Off** to **Development**. This also turns the skill on for your Echo.
3. Type `ask my bus stop when is the next bus` and press Enter.
4. Also try `ask my bus stop when is the next train` and `ask my bus stop which buses leave at 4 pm`.

Alexa starts each answer with the stop's name ("From …"). If the name is wrong, go back and check the ID in Step 3.

### Step 8 – Use it on your Echo

You're done. Say:

> **"Alexa, ask my bus stop when the next bus leaves."**

You don't need to publish anything. Development skills work right away on every Echo signed in to your account. To check, open the Alexa app and go to **More → Skills & Games → Your Skills → Dev**. The skill should be listed there.

---

## Making changes later

- **Changed the code** (e.g. a new stop): paste it in the **Code** tab, then click **Save** and **Deploy**.
- **Changed `interactionModel.json`**: paste it in **Build → JSON Editor**, then click **Save** and **Build skill**.

Your Echo uses the new version straight away.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| **Echo says it doesn't understand / can't find the skill** | Usually a language mismatch: the Echo's language must exactly match the skill's locale. English (UK) and English (US) count as different. Change the Echo's language, or add the other locale to the skill under **Build → Language settings** and paste the interaction model there too. Also check the Test tab is set to **Development**. |
| **Wrong stop name in the answer** | The ID in `STOP_ID` or `TRAIN_STATION_ID` is wrong. Look it up again in Step 2. |
| **"There are no departures…"** | The stop has nothing in the next 3 hours (normal late at night), or you picked a quay with no service. Try with `QUAY_ID = ''`. |
| **"Sorry, I couldn't reach the timetable"** | Entur didn't answer. Try again. If it keeps happening, check the logs: **Code** tab → **CloudWatch Logs**. |
| **"Sorry, something went wrong"** | Usually a typo in `index.js`, such as a missing quote mark around an ID. Check the CloudWatch logs for the exact error. |
| **Buses mixed up with trains** | Bus questions skip trains and train questions skip buses. If your bus stop is also a train station, that's handled automatically. |
| **Asking for a specific train line doesn't work** | Not supported yet. Train codes like "R70" don't fit Alexa's number slot. Train questions list all trains. |

---

## How it works

1. Alexa turns your speech into an *intent* (`NextBusIntent` or `NextTrainIntent`), plus any line number, time or date you said.
2. The code in `lambda/index.js` sends a GraphQL query to Entur's Journey Planner API (`https://api.entur.io/journey-planner/v3/graphql`) asking for upcoming departures from your stop.
3. It filters out cancelled departures, keeps only buses or only trains, optionally keeps a single line, and turns the first few results into a sentence for Alexa to speak.

All times are handled in Norwegian time (Europe/Oslo), including the switch between summer and winter time.

---

## Notes and limitations

- Alexa doesn't speak Norwegian, so the skill is in English and stop names (Prinsens gate, Gløshaugen…) are read with English pronunciation.
- It covers one bus stop and one train station. Several stops ("next bus from work") would need an extra slot in the interaction model.
- Data is provided by Entur under the [Norwegian Licence for Open Government Data (NLOD)](https://data.norge.no/nlod/en/2.0). This project isn't affiliated with AtB, Entur or Amazon.

## License

MIT. Use it, change it, share it.
