// Glassharbor tuning: canvas size, the three sorties, and every flight constant in one place.
export const VIEW = { width: 1280, height: 480, horizon: 252 };

export const SORTIES = [
  {
    name: "FIRST LIGHT", rings: 6, lighthouses: 2, courseLength: 5200,
    fuel: 100, wind: 0.35, icingRate: 0.45, gustEvery: 14,
    brief: "Thread the gold rings, charge in the aurora, relight two lighthouses, land on the ice.",
  },
  {
    name: "ICING FRONT", rings: 8, lighthouses: 3, courseLength: 6400,
    fuel: 92, wind: 0.65, icingRate: 1.0, gustEvery: 10,
    brief: "Cloud bands ice the wings. Dive to warm air or burn fuel on de-ice (H).",
  },
  {
    name: "THE LONG NIGHT", rings: 10, lighthouses: 4, courseLength: 7600,
    fuel: 84, wind: 1.0, icingRate: 1.25, gustEvery: 7,
    brief: "Gusts shove the ferry sideways and fuel is thin. Fly smooth, waste nothing.",
  },
];

export const FLIGHT = {
  minSpeed: 42,          // knots: below this the wing stalls
  maxSpeed: 168,
  cruiseThrottle: 0.62,
  maxAltitude: 2400,     // feet
  ringRadiusX: 0.34,     // lateral tolerance, in fjord widths
  ringRadiusAlt: 330,    // vertical tolerance, feet
  lighthouseChargeCost: 34,
  landingMaxSpeed: 96,
  landingMaxSink: 520,   // feet per minute at touchdown
};

export const PALETTE = {
  ink: "#eaf6ff", dim: "#93c5e8", gold: "#fbbf24", goldSoft: "#fde68a",
  teal: "#2dd4bf", aurora: "#5eead4", violet: "#a78bfa",
  danger: "#fb7185", panel: "rgba(6,20,40,0.66)", panelEdge: "rgba(125,211,252,0.45)",
};
