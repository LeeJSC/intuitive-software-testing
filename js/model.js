// Builds the in-memory content model (DOM-free). Tolerates incomplete content:
// missing fields get defaults, duplicates are dropped (first wins), dangling
// module listings are filtered out.

const arr = (v) => (Array.isArray(v) ? v : []);

export function buildModel(raw) {
  const modulesIn = arr(raw && raw.modules);
  const conceptsIn = arr(raw && raw.concepts);
  const problems = [];

  const conceptById = new Map();
  for (const c of conceptsIn) {
    if (!c || typeof c.id !== 'string' || !c.id) { problems.push('concept without id'); continue; }
    if (conceptById.has(c.id)) { problems.push(`duplicate concept ${c.id}`); continue; }
    conceptById.set(c.id, {
      ...c,
      title: c.title || c.id,
      hook: c.hook || '',
      kind: c.kind === 'refresher' ? 'refresher' : 'lesson',
      aliases: arr(c.aliases).filter((a) => typeof a === 'string' && a.trim()),
      prereqs: arr(c.prereqs).filter((p) => typeof p === 'string' && p !== c.id),
      related: arr(c.related).filter((p) => typeof p === 'string' && p !== c.id),
      takeaways: arr(c.takeaways),
      body: arr(c.body),
      peek: Array.isArray(c.peek) && c.peek.length ? c.peek : null,
      bookRef: c.bookRef || '',
    });
  }

  const moduleById = new Map();
  for (const m of modulesIn) {
    if (!m || typeof m.id !== 'string' || !m.id) { problems.push('module without id'); continue; }
    if (moduleById.has(m.id)) { problems.push(`duplicate module ${m.id}`); continue; }
    moduleById.set(m.id, {
      ...m,
      title: m.title || m.id,
      part: m.part === 'toolkit' ? 'toolkit' : 'path',
      order: typeof m.order === 'number' ? m.order : 999,
      // SPEC v1.2: an optional path module is a side trip, not a stop on the main chain.
      optional: m.part !== 'toolkit' && m.optional === true,
      blurb: m.blurb || '',
      concepts: [],
      _listed: arr(m.concepts),
    });
  }

  // Resolve module listings, then attach unlisted concepts to their declared module.
  const placed = new Set();
  for (const m of moduleById.values()) {
    for (const id of m._listed) {
      const c = conceptById.get(id);
      if (c && !placed.has(id) && (c.module === m.id || !moduleById.has(c.module))) {
        m.concepts.push(id); placed.add(id);
      }
    }
    delete m._listed;
  }
  let orphanModule = null;
  for (const c of conceptById.values()) {
    if (placed.has(c.id)) continue;
    let m = moduleById.get(c.module);
    if (!m) {
      if (!orphanModule) {
        orphanModule = { id: '_unsorted', title: 'Unsorted', part: 'path', order: 998, blurb: 'Concepts whose module is missing.', concepts: [] };
        moduleById.set(orphanModule.id, orphanModule);
      }
      m = orphanModule;
    }
    m.concepts.push(c.id); placed.add(c.id);
    c.module = m.id;
  }
  for (const m of moduleById.values()) for (const id of m.concepts) conceptById.get(id).module = m.id;

  const byOrder = (a, b) => a.order - b.order || a.title.localeCompare(b.title);
  const modules = [...moduleById.values()].sort(byOrder);
  const pathModules = modules.filter((m) => m.part === 'path');
  const toolkitModules = modules.filter((m) => m.part === 'toolkit');
  // Main path = non-optional path modules; side trips (optional) hang off the main module before them.
  const mainModules = pathModules.filter((m) => !m.optional);
  const sideModules = pathModules.filter((m) => m.optional);
  const hostOf = new Map(); // side-trip id -> nearest earlier main module (or null)
  const rejoinOf = new Map(); // side-trip id -> first later main module (or null)
  for (const m of sideModules) {
    const k = pathModules.indexOf(m);
    hostOf.set(m.id, pathModules.slice(0, k).reverse().find((x) => !x.optional) || null);
    rejoinOf.set(m.id, pathModules.slice(k + 1).find((x) => !x.optional) || null);
  }

  // Global learning sequence: toolkit sequence and (main) path sequence are separate.
  const pathSeq = mainModules.flatMap((m) => m.concepts);
  const sideSeq = sideModules.flatMap((m) => m.concepts);
  const toolkitSeq = toolkitModules.flatMap((m) => m.concepts);

  const dependents = new Map();
  for (const c of conceptById.values()) {
    for (const p of c.prereqs) {
      if (!conceptById.has(p)) continue;
      if (!dependents.has(p)) dependents.set(p, []);
      dependents.get(p).push(c.id);
    }
  }

  const concepts = modules.flatMap((m) => m.concepts.map((id) => conceptById.get(id)));
  const moduleIndex = new Map(modules.map((m, i) => [m.id, i]));

  return {
    modules, concepts, conceptById, moduleById, pathModules, toolkitModules, mainModules, sideModules,
    pathSeq, sideSeq, toolkitSeq, dependents, moduleIndex, problems,
    concept: (id) => conceptById.get(id),
    module: (id) => moduleById.get(id),
    moduleOf: (id) => moduleById.get(conceptById.get(id)?.module),
    /** Main module a side trip hangs off (null for main/toolkit modules or a side trip with nothing before it). */
    hostOf: (mid) => hostOf.get(mid) || null,
    /** Main module the learner returns to after a side trip. */
    rejoinOf: (mid) => rejoinOf.get(mid) || null,
    /** Side trips hanging off a main module. */
    sideTripsOf: (mid) => sideModules.filter((s) => hostOf.get(s.id)?.id === mid),
    /** Previous/next module for a module page: main modules skip side trips; a side trip sits between host and rejoin. */
    moduleNeighbors(mid) {
      const m = moduleById.get(mid);
      if (!m) return { prev: null, next: null };
      if (m.optional) return { prev: hostOf.get(m.id) || null, next: rejoinOf.get(m.id) || null };
      const list = m.part === 'toolkit' ? toolkitModules : mainModules;
      const i = list.indexOf(m);
      return { prev: list[i - 1] || null, next: list[i + 1] || null };
    },
    neighbors(id) {
      const c = conceptById.get(id);
      if (!c) return { prev: null, next: null };
      const m = moduleById.get(c.module);
      if (m && m.optional) {
        // Side trip: chain inside the module; exits go back to the main path (SPEC v1.2 §1).
        const i = m.concepts.indexOf(id);
        const k = pathModules.indexOf(m);
        const before = pathModules.slice(0, k).filter((x) => !x.optional).flatMap((x) => x.concepts);
        const after = pathModules.slice(k + 1).filter((x) => !x.optional).flatMap((x) => x.concepts);
        return {
          prev: i > 0 ? m.concepts[i - 1] : before[before.length - 1] || null,
          next: i < m.concepts.length - 1 ? m.concepts[i + 1] : after[0] || null,
        };
      }
      const seq = m?.part === 'toolkit' ? toolkitSeq : pathSeq;
      const i = seq.indexOf(id);
      return { prev: i > 0 ? seq[i - 1] : null, next: i >= 0 && i < seq.length - 1 ? seq[i + 1] : null };
    },
  };
}
