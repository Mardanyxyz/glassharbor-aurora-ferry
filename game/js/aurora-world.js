// The fjord course: gold rings to thread, dark lighthouses to relight, aurora curtains
// that charge the wing-lamps, cloud bands that ice the wings, and the ice runway home.
import { makeRng, rngRange } from "./seeded-rng.js";

export function buildCourse(sortie, seed) {
  const rng = makeRng(seed);
  const rings = [];
  const lighthouses = [];
  const curtains = [];
  const cloudBands = [];
  const length = sortie.courseLength;

  for (let i = 0; i < sortie.rings; i++) {
    const t = (i + 1) / (sortie.rings + 1.6);
    rings.push({
      kind: "ring",
      z: 650 + t * (length - 1500),
      x: rngRange(rng, -0.52, 0.52),
      alt: rngRange(rng, 620, 1680),
      taken: false, missed: false, spin: rng() * 6.28,
    });
  }
  for (let i = 0; i < sortie.lighthouses; i++) {
    const t = (i + 0.72) / (sortie.lighthouses + 0.55);
    lighthouses.push({
      kind: "lighthouse",
      z: 900 + t * (length - 1900),
      x: (i % 2 === 0 ? -1 : 1) * rngRange(rng, 0.66, 0.86),
      alt: 0, lit: false, missed: false, beamAngle: rng() * 6.28,
    });
  }
  // Aurora curtains sit before each lighthouse so a good pilot arrives charged.
  for (const light of lighthouses) {
    curtains.push({ zStart: Math.max(420, light.z - 1150), zEnd: light.z - 260, hue: rngRange(rng, 0, 1) });
  }
  curtains.push({ zStart: 480, zEnd: 980, hue: 0.3 });
  for (let i = 0; i < 3 + sortie.lighthouses; i++) {
    const start = rngRange(rng, 1200, length - 1600);
    cloudBands.push({ zStart: start, zEnd: start + rngRange(rng, 420, 760), floor: rngRange(rng, 950, 1350) });
  }
  return {
    rings, lighthouses, curtains, cloudBands,
    runwayZ: length - 620,
    length,
    stars: Array.from({ length: 210 }, () => ({ x: rng(), y: rng() * 0.62, r: 0.5 + rng() * 1.5, tw: rng() * 6.28 })),
    villageLights: Array.from({ length: 90 }, () => ({
      side: rng() < 0.5 ? -1 : 1, x: rngRange(rng, 0.72, 1.25), z: rng() * length, warm: rng(),
    })),
    iceFloes: Array.from({ length: 70 }, () => ({
      x: rngRange(rng, -0.95, 0.95), z: rng() * length, w: rngRange(rng, 0.08, 0.3),
    })),
  };
}

export function insideCurtain(course, z) {
  return course.curtains.some((c) => z >= c.zStart && z <= c.zEnd);
}

export function insideCloud(course, z, altitude) {
  return course.cloudBands.some((b) => z >= b.zStart && z <= b.zEnd && altitude > b.floor);
}

// The next thing the pilot should aim at, for the HUD target arrow.
export function nextObjective(course, plane) {
  const upcoming = [
    ...course.rings.filter((r) => !r.taken && !r.missed),
    ...course.lighthouses.filter((l) => !l.lit && !l.missed),
  ].filter((o) => o.z > plane.z - 60).sort((a, b) => a.z - b.z);
  if (upcoming.length) return upcoming[0];
  return { kind: "runway", z: course.runwayZ, x: 0, alt: 0 };
}
