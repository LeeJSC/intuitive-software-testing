// Shared application state + late-bound actions (set up by app.js).
// Keeping actions here avoids circular imports between views, drawer and palette.

export const app = {
  model: null,          // from model.js
  registry: {},         // widget type -> definition
  matcher: null,        // autolink matcher
  searchIndex: null,    // search index
  fixtures: false,      // ?fixtures mode
  route: null,          // current parsed route
  loadProblems: [],     // human-readable load warnings
  // actions (assigned in app.js)
  navigate: (hash) => { location.hash = hash; },
  peek: () => {},
  closePeek: () => {},
  openPalette: () => {},
  rerender: () => {},
};
