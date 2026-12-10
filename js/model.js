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

  // Global learning sequence: toolkit sequence and path sequence are separate.
  const pathSeq = pathModules.flatMap((m) => m.concepts);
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
    modules, concepts, conceptById, moduleById, pathModules, toolkitModules,
    pathSeq, toolkitSeq, dependents, moduleIndex, problems,
    concept: (id) => conceptById.get(id),
    module: (id) => moduleById.get(id),
    moduleOf: (id) => moduleById.get(conceptById.get(id)?.module),
    neighbors(id) {
      const c = conceptById.get(id);
      if (!c) return { prev: null, next: null };
      const seq = moduleById.get(c.module)?.part === 'toolkit' ? toolkitSeq : pathSeq;
      const i = seq.indexOf(id);
      return { prev: i > 0 ? seq[i - 1] : null, next: i >= 0 && i < seq.length - 1 ? seq[i + 1] : null };
    },
  };
}
