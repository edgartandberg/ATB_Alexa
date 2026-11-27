// Find the Entur ID for your stop (run on your own computer, Node 18+):
//   node find-stop.js "Prinsens gate"
// Then:  node find-stop.js --quays NSR:StopPlace:XXXXX   to list platforms/directions.

const CLIENT = 'edgar-atbalexa';
const arg = process.argv[2];

async function search(text) {
  const url = `https://api.entur.io/geocoder/v1/autocomplete?text=${encodeURIComponent(text)}` +
    `&layers=venue&focus.point.lat=63.43&focus.point.lon=10.40&size=10`;
  const res = await fetch(url, { headers: { 'ET-Client-Name': CLIENT } });
  const json = await res.json();
  for (const f of json.features) {
    const p = f.properties;
    console.log(`${p.id.padEnd(24)} ${p.label}`);
  }
}

async function quays(stopId) {
  const query = `{ stopPlace(id: "${stopId}") { name quays { id publicCode
    estimatedCalls(numberOfDepartures: 4) { destinationDisplay { frontText }
      serviceJourney { journeyPattern { line { publicCode } } } } } } }`;
  const res = await fetch('https://api.entur.io/journey-planner/v3/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'ET-Client-Name': CLIENT },
    body: JSON.stringify({ query }),
  });
  const { data } = await res.json();
  console.log(data.stopPlace.name);
  for (const q of data.stopPlace.quays) {
    const sample = q.estimatedCalls
      .map((c) => `${c.serviceJourney.journeyPattern.line.publicCode} → ${c.destinationDisplay.frontText}`)
      .join(', ');
    console.log(`  ${q.id.padEnd(18)} platform ${q.publicCode || '-'}: ${sample || '(no departures now)'}`);
  }
}

if (!arg) {
  console.log('Usage: node find-stop.js "stop name"   |   node find-stop.js --quays NSR:StopPlace:123');
} else if (arg === '--quays') {
  quays(process.argv[3]);
} else {
  search(arg);
}
