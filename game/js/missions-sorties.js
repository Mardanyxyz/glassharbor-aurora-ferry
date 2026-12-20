// Sortie rules: ring threading with combo, lighthouse relighting paid for in aurora
// charge, missed objectives, score, stars, and the win/lose verdicts.
import { FLIGHT } from "./config-sorties.js";

export function createSortieState(sortie) {
  return {
    sortie, score: 0, combo: 0, bestCombo: 0, ringsHit: 0, lightsLit: 0,
    time: 0, gustTimer: sortie.gustEvery, gustPush: 0, gustWarning: 0,
    message: sortie.brief, messageTimer: 6, finished: false, verdict: null,
  };
}

export function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageTimer = seconds;
}

// Returns event names ("ring", "lighthouse", "missed") for sound and particles.
export function updateObjectives(state, course, plane, input, dt) {
  const events = [];
  state.time += dt;
  state.messageTimer = Math.max(0, state.messageTimer - dt);

  for (const ring of course.rings) {
    if (ring.taken || ring.missed) continue;
    if (Math.abs(plane.z - ring.z) < 26) {
      const centred = Math.abs(plane.x - ring.x) < FLIGHT.ringRadiusX
        && Math.abs(plane.altitude - ring.alt) < FLIGHT.ringRadiusAlt;
      if (centred) {
        ring.taken = true;
        state.ringsHit += 1;
        state.combo += 1;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        const perfect = Math.abs(plane.x - ring.x) < 0.13 && Math.abs(plane.altitude - ring.alt) < 130;
        const points = (perfect ? 350 : 200) + state.combo * 40;
        state.score += points;
        say(state, perfect ? `Dead centre! +${points} · combo ×${state.combo}` : `Ring threaded +${points} · combo ×${state.combo}`);
        events.push({ type: "ring", ring, perfect });
      }
    } else if (plane.z > ring.z + 90) {
      ring.missed = true;
      state.combo = 0;
      say(state, "Ring missed — combo lost. The next one is already glowing.");
      events.push({ type: "missed", ring });
    }
  }

  for (const light of course.lighthouses) {
    if (light.lit || light.missed) continue;
    const near = Math.abs(plane.z - light.z) < 330 && Math.abs(plane.x - light.x) < 0.62;
    if (near && input.wasTapped(" ") && plane.charge >= FLIGHT.lighthouseChargeCost) {
      light.lit = true;
      plane.charge -= FLIGHT.lighthouseChargeCost;
      state.lightsLit += 1;
      state.score += 900;
      say(state, "Lighthouse relit! +900 — its beam sweeps the fjord again.", 4);
      events.push({ type: "lighthouse", light });
    } else if (near && input.wasTapped(" ") && plane.charge < FLIGHT.lighthouseChargeCost) {
      say(state, `Wing-lamps too dim (${Math.round(plane.charge)}%): charge in an aurora curtain first.`);
      events.push({ type: "dim" });
    } else if (plane.z > light.z + 420) {
      light.missed = true;
      state.combo = 0;
      say(state, "A lighthouse stays dark behind you. The harbour will feel that.");
      events.push({ type: "missed", light });
    }
  }
  return events;
}

// Gusts arrive on a timer with a warning, then shove the ferry for two seconds.
export function updateWind(state, dt) {
  state.gustTimer -= dt;
  if (state.gustTimer < 1.6 && state.gustTimer > 0 && state.gustWarning <= 0) {
    state.gustWarning = 1.6;
    say(state, "Gust front rolling down the fjord — brace for the shove…", 1.8);
  }
  state.gustWarning = Math.max(0, state.gustWarning - dt);
  if (state.gustTimer <= 0) {
    state.gustPush = (Math.random() < 0.5 ? -1 : 1) * 0.16 * state.sortie.wind;
    state.gustTimer = state.sortie.gustEvery * (0.75 + Math.random() * 0.6);
  }
  state.gustPush *= Math.max(0, 1 - dt * 0.55);
  return state.gustPush + Math.sin(state.time * 0.7) * 0.012 * state.sortie.wind;
}

export function sortieStars(state, course, landed) {
  if (!landed) return 0;
  let stars = 1;
  if (state.lightsLit === course.lighthouses.length) stars += 1;
  if (state.ringsHit >= Math.ceil(course.rings.length * 0.75)) stars += 1;
  return stars;
}
