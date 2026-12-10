// Yo-yo graph logic (book §7.1.2). Pure logic.
// A class: { name, parent, methods: { m: { calls:[], defs:[], uses:[] } | { seq:['use:x','def:y','call:z'] } } }
// Calls: 'm' (dynamic dispatch on the actual type), 'super.m' (static: parent of the defining
// class), 'super()' (parent's constructor, named 'P()'). A method without `seq` does
// uses → defs → calls in that order.

export function checkYoyoConfig(cfg) {
  if (!cfg || !Array.isArray(cfg.classes) || !cfg.classes.length) throw new Error('config needs classes[]');
  const names = new Set();
  for (const c of cfg.classes) {
    if (!c.name) throw new Error('class without name');
    if (names.has(c.name)) throw new Error(`duplicate class ${c.name}`);
    if (c.parent && !names.has(c.parent)) throw new Error(`class ${c.name}: parent ${c.parent} must be listed before it`);
    names.add(c.name);
    if (!c.methods || typeof c.methods !== 'object') throw new Error(`class ${c.name} needs methods{}`);
  }
  return true;
}

const byName = (cfg, n) => cfg.classes.find((c) => c.name === n);

/** Ancestor chain from root down to `name`. */
export function chain(cfg, name) {
  const out = []; let c = byName(cfg, name);
  while (c) { out.unshift(c.name); c = c.parent ? byName(cfg, c.parent) : null; }
  return out;
}

/** Which class's version of method m runs for an object whose lookup starts at class `from`. */
export function resolve(cfg, from, m) {
  let c = byName(cfg, from);
  while (c) {
    if (Object.prototype.hasOwnProperty.call(c.methods, m)) return c.name;
    c = c.parent ? byName(cfg, c.parent) : null;
  }
  return null;
}

function steps(spec) {
  if (Array.isArray(spec.seq)) {
    return spec.seq.map((s) => { const i = s.indexOf(':'); return { kind: s.slice(0, i), name: s.slice(i + 1) }; });
  }
  return [
    ...(spec.uses || []).map((n) => ({ kind: 'use', name: n })),
    ...(spec.defs || []).map((n) => ({ kind: 'def', name: n })),
    ...(spec.calls || []).map((n) => ({ kind: 'call', name: n })),
  ];
}

/**
 * Execute `start` on an object of actual type `actual`.
 * Returns { events, anomalies, truncated } where each event is
 * { step, cls, method, depth, caller (step|null), staticCls (version the caller's source names,
 *   if different from the one that runs), uses, defs, undefinedUses }.
 */
export function trace(cfg, actual, start, { maxSteps = 200, initiallyDefined = [] } = {}) {
  const defined = new Set(initiallyDefined);
  const events = []; const anomalies = []; let truncated = false;
  const first = resolve(cfg, actual, start);
  if (!first) return { events, anomalies, truncated, error: `${actual} has no method ${start}` };

  function visit(cls, method, depth, caller, staticCls) {
    if (events.length >= maxSteps) { truncated = true; return; }
    const ev = { step: events.length, cls, method, depth, caller, staticCls: staticCls && staticCls !== cls ? staticCls : null, uses: [], defs: [], undefinedUses: [] };
    events.push(ev);
    const spec = byName(cfg, cls).methods[method] || {};
    for (const s of steps(spec)) {
      if (s.kind === 'use') {
        ev.uses.push(s.name);
        if (!defined.has(s.name)) { ev.undefinedUses.push(s.name); anomalies.push({ step: ev.step, at: `${cls}::${method}`, variable: s.name }); }
      } else if (s.kind === 'def') {
        ev.defs.push(s.name); defined.add(s.name);
      } else if (s.kind === 'call') {
        const me = byName(cfg, cls);
        let target = null; let name = s.name; let stat = null;
        if (name === 'super()') {
          const p = me.parent; name = p ? `${p}()` : null;
          target = p ? resolve(cfg, p, name) : null; stat = target;
        } else if (name.startsWith('super.')) {
          name = name.slice(6);
          target = me.parent ? resolve(cfg, me.parent, name) : null; stat = target;
        } else {
          target = resolve(cfg, actual, name);
          stat = resolve(cfg, cls, name); // what the author of `cls` sees statically
        }
        if (target) visit(target, name, depth + 1, ev.step, stat);
      }
    }
  }
  visit(first, start, 0, null, null);
  return { events, anomalies, truncated };
}

/** All method names in the hierarchy, in first-appearance order (yo-yo graph columns). */
export function methodColumns(cfg) {
  const out = [];
  for (const c of cfg.classes) for (const m of Object.keys(c.methods)) if (!out.includes(m)) out.push(m);
  return out;
}
