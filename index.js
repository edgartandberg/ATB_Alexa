// AtB Bus – Alexa skill
// Live departures for AtB (Trondheim) buses and trains from Entur's open Journey Planner API.
// Ask for "now" or for a specific time: "when is the next bus at 4 pm", "trains tomorrow at 8".

const Alexa = require('ask-sdk-core');
const https = require('https');

// ===================== CONFIG – EDIT THESE =====================
// Your stop. Find the ID with:  node find-stop.js "Prinsens gate"
const STOP_ID = 'NSR:StopPlace:60447';
// Optional: limit to one platform/direction (a "quay"), e.g. 'NSR:Quay:12345'.
// Leave empty to hear departures in all directions.
const QUAY_ID = '';
// Your train station (can differ from the bus stop), e.g. Trondheim S.
// Find it the same way:  node find-stop.js "Trondheim S"
const TRAIN_STATION_ID = 'NSR:StopPlace:62369';
// Entur asks every app to identify itself: "<company>-<app>"
const CLIENT_NAME = 'edgar-atbalexa';
// How many departures to read out
const HOW_MANY = 3;
// ===============================================================

const ENTUR_URL = 'https://api.entur.io/journey-planner/v3/graphql';
const TZ = 'Europe/Oslo';

// ---------- Time helpers (everything in Oslo time) ----------

// Oslo's UTC offset in minutes at a given instant (60 in winter, 120 in summer)
function osloOffsetMinutes(date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date).reduce((o, p) => ((o[p.type] = p.value), o), {});
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

// Today's date in Oslo as "YYYY-MM-DD"
function osloToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}

function addDays(ymd, n) {
  const d = new Date(ymd + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Turn an Oslo wall-clock date + time into a real instant
function osloInstant(ymd, hhmm) {
  const guess = new Date(`${ymd}T${hhmm}:00Z`);
  const offset = osloOffsetMinutes(guess);
  return new Date(guess.getTime() - offset * 60000);
}

// Alexa's AMAZON.TIME can be "16:00", "16", or a vague period
const PERIODS = { MO: '08:00', AF: '13:00', EV: '18:00', NI: '21:00' };

// Work out the start instant from the time/date slots, or null for "now"
function resolveStart(timeSlot, dateSlot) {
  if (!timeSlot && !dateSlot) return null;
  let hhmm = timeSlot ? (PERIODS[timeSlot] || timeSlot) : '06:00';
  if (/^\d{1,2}$/.test(hhmm)) hhmm = hhmm.padStart(2, '0') + ':00';
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return null;

  const today = osloToday();
  let ymd = /^\d{4}-\d{2}-\d{2}$/.test(dateSlot || '') ? dateSlot : today;
  let start = osloInstant(ymd, hhmm);

  // "at 4 pm" said at 5 pm with no date → assume tomorrow
  if (!dateSlot && start.getTime() < Date.now() - 30 * 60000) {
    ymd = addDays(today, 1);
    start = osloInstant(ymd, hhmm);
  }
  // A time in the past (or just now) means "from now"
  if (start.getTime() < Date.now()) return null;
  return start;
}

function osloClock(date) {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', timeZone: TZ,
  }).format(date);
}

function dayWord(date) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(date);
  const today = osloToday();
  if (ymd === today) return '';
  if (ymd === addDays(today, 1)) return 'tomorrow';
  return 'on ' + new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'long' }).format(date);
}

// ---------- Entur ----------

function buildQuery(mode, start) {
  const startArg = start ? `, startTime: "${start.toISOString()}"` : '';
  const calls = `
    estimatedCalls(numberOfDepartures: 30, timeRange: 10800${startArg}) {
      expectedDepartureTime
      realtime
      cancellation
      destinationDisplay { frontText }
      serviceJourney { journeyPattern { line { publicCode transportMode } } }
    }`;
  const body = mode === 'rail'
    ? `stopPlace(id: "${TRAIN_STATION_ID}") { name ${calls} }`
    : QUAY_ID
      ? `quay(id: "${QUAY_ID}") { name ${calls} }`
      : `stopPlace(id: "${STOP_ID}") { name ${calls} }`;
  return `{ ${body} }`;
}

function postJson(url, payload, headers) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const req = https.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
        ...headers,
      },
      timeout: 6000,
    }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function getDepartures({ line = null, mode = 'bus', start = null } = {}) {
  const json = await postJson(ENTUR_URL, { query: buildQuery(mode, start) }, { 'ET-Client-Name': CLIENT_NAME });
  const place = json.data && (json.data.quay || json.data.stopPlace);
  if (!place) throw new Error('Stop not found: ' + JSON.stringify(json.errors || json));
  let calls = (place.estimatedCalls || []).filter((c) => !c.cancellation);
  calls = calls.filter((c) => {
    const m = c.serviceJourney.journeyPattern.line.transportMode;
    return mode === 'rail' ? m === 'rail' : m !== 'rail';
  });
  if (line) {
    calls = calls.filter((c) => String(c.serviceJourney.journeyPattern.line.publicCode) === String(line));
  }
  return { stopName: place.name, calls: calls.slice(0, HOW_MANY), mode, start };
}

// ---------- Speech ----------

function describe(call, future) {
  const line = call.serviceJourney.journeyPattern.line.publicCode;
  const dest = call.destinationDisplay.frontText;
  const when = new Date(call.expectedDepartureTime);
  const mins = Math.round((when - Date.now()) / 60000);
  let time;
  if (future || mins > 20) time = `at ${osloClock(when)}`;
  else if (mins <= 0) time = 'now';
  else if (mins === 1) time = 'in 1 minute';
  else time = `in ${mins} minutes`;
  return `the ${line} to ${dest} ${time}`;
}

function buildSpeech({ stopName, calls, mode, start }, line) {
  const vehicle = mode === 'rail' ? 'train' : 'bus';
  const future = Boolean(start);
  const when = future ? ` after ${osloClock(start)}${dayWord(start) ? ' ' + dayWord(start) : ''}` : '';
  if (calls.length === 0) {
    const window = future ? `in the three hours${when}` : 'in the next three hours';
    return line
      ? `I couldn't find any line ${line} departures from ${stopName} ${window}.`
      : `There are no ${vehicle} departures from ${stopName} ${window}.`;
  }
  const [first, ...rest] = calls.map((c) => describe(c, future));
  let speech = future
    ? `From ${stopName}, the first ${vehicle}${when} is ${first}.`
    : `From ${stopName}, the next ${vehicle} is ${first}.`;
  if (rest.length) speech += ` After that, ${rest.join(', and ')}.`;
  return speech;
}

// ---------- Handlers ----------

function slots(h) {
  const env = h.requestEnvelope;
  if (Alexa.getRequestType(env) !== 'IntentRequest') return {};
  const get = (n) => { try { return Alexa.getSlotValue(env, n) || null; } catch (e) { return null; } };
  return { line: get('line'), time: get('time'), date: get('date') };
}

function departureHandler(intentName, mode) {
  return {
    canHandle(h) {
      const type = Alexa.getRequestType(h.requestEnvelope);
      if (mode === 'bus' && type === 'LaunchRequest') return true;
      return type === 'IntentRequest' && Alexa.getIntentName(h.requestEnvelope) === intentName;
    },
    async handle(h) {
      const { line, time, date } = slots(h);
      const start = resolveStart(time, date);
      try {
        const result = await getDepartures({ line: mode === 'bus' ? line : null, mode, start });
        return h.responseBuilder.speak(buildSpeech(result, mode === 'bus' ? line : null)).getResponse();
      } catch (err) {
        console.error(err);
        return h.responseBuilder
          .speak("Sorry, I couldn't reach the timetable right now. Please try again in a moment.")
          .getResponse();
      }
    },
  };
}

const NextBusHandler = departureHandler('NextBusIntent', 'bus');
const NextTrainHandler = departureHandler('NextTrainIntent', 'rail');

const HelpHandler = {
  canHandle(h) {
    return Alexa.getRequestType(h.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(h.requestEnvelope) === 'AMAZON.HelpIntent';
  },
  handle(h) {
    const s = 'You can ask: when is the next bus, when does the number 3 leave, ' +
      'when is the next train, or, which buses leave at 4 pm. What would you like?';
    return h.responseBuilder.speak(s).reprompt(s).getResponse();
  },
};

const StopHandler = {
  canHandle(h) {
    return Alexa.getRequestType(h.requestEnvelope) === 'IntentRequest' &&
      ['AMAZON.CancelIntent', 'AMAZON.StopIntent'].includes(Alexa.getIntentName(h.requestEnvelope));
  },
  handle(h) { return h.responseBuilder.speak('Ha det!').getResponse(); },
};

const FallbackHandler = {
  canHandle(h) {
    return Alexa.getRequestType(h.requestEnvelope) === 'IntentRequest' &&
      Alexa.getIntentName(h.requestEnvelope) === 'AMAZON.FallbackIntent';
  },
  handle(h) {
    const s = 'I can tell you when the next bus or train leaves. Try: when is the next bus.';
    return h.responseBuilder.speak(s).reprompt(s).getResponse();
  },
};

const SessionEndedHandler = {
  canHandle(h) { return Alexa.getRequestType(h.requestEnvelope) === 'SessionEndedRequest'; },
  handle(h) { return h.responseBuilder.getResponse(); },
};

const ErrorHandler = {
  canHandle() { return true; },
  handle(h, error) {
    console.error(error);
    return h.responseBuilder.speak('Sorry, something went wrong.').getResponse();
  },
};

exports.handler = Alexa.SkillBuilders.custom()
  .addRequestHandlers(NextBusHandler, NextTrainHandler, HelpHandler, StopHandler, FallbackHandler, SessionEndedHandler)
  .addErrorHandlers(ErrorHandler)
  .lambda();

// Exported for local testing
exports._internal = { getDepartures, buildSpeech, resolveStart, buildQuery };
