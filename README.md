# AtB Bus – Alexa skill

Ask Alexa: *"Alexa, ask my bus stop when the next bus leaves"*, *"…when the number 3 leaves"* or *"…when the next train leaves."*

Live AtB departures come from Entur's free, open Journey Planner API (no key needed).

## 1. Find your stop ID (on your computer, Node 18+)

```
node find-stop.js "Prinsens gate"
```
Copy the `NSR:StopPlace:…` ID. To hear only one direction, list its platforms:
```
node find-stop.js --quays NSR:StopPlace:12345
```
and copy the `NSR:Quay:…` for the direction you want.

(No Node? Search your stop at https://stoppested.entur.org and copy the ID from there.)

Do the same for your train station and put it in `TRAIN_STATION_ID` — then you can ask *"when is the next train"*.

## 2. Create the skill

1. Go to https://developer.amazon.com/alexa/console/ask (sign in with the same Amazon account as your Echo).
2. **Create Skill** → name "AtB Bus", locale **English (UK)** or **English (US)** (whichever your Echo uses).
3. Type **Other** → model **Custom** → hosting **Alexa-hosted (Node.js)** → template **Start from scratch**.

## 3. Paste the interaction model

**Build** tab → **Interaction Model** → **JSON Editor** → replace everything with `interactionModel.json` → **Save** → **Build skill**.

Want a different wake phrase? Change `invocationName` (two+ words, lowercase).

## 4. Paste the code

**Code** tab:
- Replace `lambda/index.js` with this `lambda/index.js`.
- Replace `lambda/package.json` with this `package.json`.
- At the top of `index.js`, set `STOP_ID` (and `QUAY_ID` if you want one direction).
- **Save** → **Deploy**.

## 5. Test

**Test** tab → set to **Development** → type: `ask my bus stop when is the next bus`.

It's now live on every Echo on your account — no publishing needed.

## Tips
- Several stops (home/work)? Ask me and I'll add a "from {stop}" slot.
- Errors show in the Code tab → **CloudWatch Logs**.
- Alexa doesn't speak Norwegian, so stop names are read with English pronunciation.
