// Layered (Sugiyama-style) top-to-bottom layout for small graphs. DOM-free.
// Input: ids (array), edges ([{from,to}]), roots (initial node ids). Output positions in 0..1.

export function layeredLayout(ids, edges, roots = []) {
  const succ = new Map(ids.map((id) => [id, []]));
  for (const e of edges) if (succ.has(e.from) && succ.has(e.to) && !succ.get(e.from).includes(e.to)) succ.get(e.from).push(e.to);

  // 1. DFS to find back edges (edges into a node on the current DFS stack)
  const state = new Map();
  const back = new Set();
  const order = [];
  const visit = (n) => {
    state.set(n, 1);
    order.push(n);
    for (const s of succ.get(n)) {
      if (s === n) continue;
      if (state.get(s) === 1) back.add(`${n}\t${s}`);
      else if (!state.has(s)) visit(s);
    }
    state.set(n, 2);
  };
  for (const r of roots) if (succ.has(r) && !state.has(r)) visit(r);
  // prefer starting unvisited components at nodes without predecessors
  const hasPred = new Set();
  for (const [a, ss] of succ) for (const b of ss) if (a !== b) hasPred.add(b);
  for (const id of ids) if (!state.has(id) && !hasPred.has(id)) visit(id);
  for (const id of ids) if (!state.has(id)) visit(id);

  // 2. DAG edges (back edges reversed, self-loops dropped)
  const dag = [];
  const seen = new Set();
  for (const [a, ss] of succ) for (const b of ss) {
    if (a === b) continue;
    const rev = back.has(`${a}\t${b}`);
    const [u, v] = rev ? [b, a] : [a, b];
    const k = `${u}\t${v}`;
    if (seen.has(k)) continue;
    seen.add(k);
    dag.push({ u, v, rev, orig: `${a}\t${b}` });
  }
  // 3. longest-path layering
  const layer = new Map(ids.map((id) => [id, 0]));
  const indeg = new Map(ids.map((id) => [id, 0]));
  for (const e of dag) indeg.set(e.v, indeg.get(e.v) + 1);
  const queue = ids.filter((id) => indeg.get(id) === 0);
  const topo = [];
  while (queue.length) {
    const n = queue.shift();
    topo.push(n);
    for (const e of dag) if (e.u === n) {
      layer.set(e.v, Math.max(layer.get(e.v), layer.get(n) + 1));
      indeg.set(e.v, indeg.get(e.v) - 1);
      if (indeg.get(e.v) === 0) queue.push(e.v);
    }
  }
  // pull sources down next to their first successor (avoids long edges from stray roots)
  for (const id of ids) {
    if (roots.includes(id)) continue;
    const ins = dag.filter((e) => e.v === id);
    const outs = dag.filter((e) => e.u === id);
    if (!ins.length && outs.length) layer.set(id, Math.max(0, Math.min(...outs.map((e) => layer.get(e.v))) - 1));
  }
  const L = Math.max(0, ...layer.values()) + 1;

  // 4. dummy nodes for long edges
  const layers = Array.from({ length: L }, () => []);
  const pushNode = (id, l) => layers[l].push(id);
  // initial order within layers: DFS discovery order
  for (const id of order) pushNode(id, layer.get(id));
  const nbrUp = new Map(); const nbrDown = new Map();
  const link = (a, b) => { // a in layer l, b in layer l+1
    if (!nbrDown.has(a)) nbrDown.set(a, []); nbrDown.get(a).push(b);
    if (!nbrUp.has(b)) nbrUp.set(b, []); nbrUp.get(b).push(a);
  };
  const chains = new Map(); // orig edge key -> dummy ids from source side to target side (in original direction)
  let dn = 0;
  for (const e of dag) {
    const lu = layer.get(e.u); const lv = layer.get(e.v);
    let prev = e.u;
    const dummies = [];
    for (let l = lu + 1; l < lv; l++) {
      const d = `\u0000d${dn++}`;
      layer.set(d, l); pushNode(d, l); dummies.push(d);
      link(prev, d); prev = d;
    }
    link(prev, e.v);
    if (dummies.length) chains.set(e.orig, e.rev ? [...dummies].reverse() : dummies);
  }

  // 5. barycenter ordering sweeps
  const pos = new Map();
  const index = () => layers.forEach((ly) => ly.forEach((id, i) => pos.set(id, i)));
  index();
  const bary = (id, nb) => { const ns = nb.get(id) || []; return ns.length ? ns.reduce((a, n) => a + pos.get(n), 0) / ns.length : pos.get(id); };
  const crossings = () => {
    let c = 0;
    for (let l = 0; l + 1 < L; l++) {
      const es = [];
      for (const a of layers[l]) for (const b of nbrDown.get(a) || []) es.push([pos.get(a), pos.get(b)]);
      for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) if ((es[i][0] - es[j][0]) * (es[i][1] - es[j][1]) < 0) c++;
    }
    return c;
  };
  let best = layers.map((ly) => [...ly]);
  let bestC = crossings();
  for (let it = 0; it < 12 && bestC > 0; it++) {
    const down = it % 2 === 0;
    const range = down ? [...Array(L).keys()].slice(1) : [...Array(L).keys()].reverse().slice(1);
    for (const l of range) {
      const nb = down ? nbrUp : nbrDown;
      const ly = layers[l];
      const keyed = ly.map((id, i) => ({ id, k: bary(id, nb), i }));
      keyed.sort((a, b) => a.k - b.k || a.i - b.i);
      layers[l] = keyed.map((x) => x.id);
      layers[l].forEach((id, i) => pos.set(id, i));
    }
    const c = crossings();
    if (c < bestC) { bestC = c; best = layers.map((ly) => [...ly]); }
  }
  for (let l = 0; l < L; l++) layers[l] = best[l];
  index();

  // 6. x coordinates: pull towards neighbours, keep order and spacing
  const X = new Map();
  const gap = (a, b) => (a.startsWith('\u0000') && b.startsWith('\u0000') ? 0.45 : a.startsWith('\u0000') || b.startsWith('\u0000') ? 0.7 : 1);
  const maxW = Math.max(...layers.map((ly) => ly.length));
  layers.forEach((ly) => ly.forEach((id, i) => X.set(id, i - (ly.length - 1) / 2)));
  for (let it = 0; it < 10; it++) {
    for (let l = 0; l < L; l++) {
      const ly = layers[l];
      const want = ly.map((id) => {
        const ns = [...(nbrUp.get(id) || []), ...(nbrDown.get(id) || [])];
        return ns.length ? ns.reduce((a, n) => a + X.get(n), 0) / ns.length : X.get(id);
      });
      const xs = [...want];
      for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + gap(ly[i - 1], ly[i]));
      for (let i = xs.length - 2; i >= 0; i--) xs[i] = Math.min(xs[i], xs[i + 1] - gap(ly[i], ly[i + 1]));
      const shift = want.reduce((a, b) => a + b, 0) / want.length - xs.reduce((a, b) => a + b, 0) / xs.length;
      ly.forEach((id, i) => X.set(id, xs[i] + shift));
    }
  }
  const allX = [...X.values()];
  const minX = Math.min(...allX); const maxX = Math.max(...allX);
  const spanX = maxX - minX;
  const nx = (id) => (spanX < 1e-9 ? 0.5 : (X.get(id) - minX) / spanX);
  const ny = (id) => (L === 1 ? 0.5 : layer.get(id) / (L - 1));
  const out = new Map();
  for (const id of ids) out.set(id, { x: nx(id), y: ny(id) });
  const routes = new Map();
  for (const [k, ds] of chains) routes.set(k, ds.map((d) => ({ x: nx(d), y: ny(d) })));
  return { pos: out, routes, layers: L, width: Math.max(maxW, Math.round(spanX) + 1), back, crossings: bestC };
}
