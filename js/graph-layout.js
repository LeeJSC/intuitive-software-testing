// Sugiyama-style layered layout for DAGs (pure, DOM-free).
//
//   layeredLayout(nodes, edges, opts)
//     nodes: [{ id, group?, w?, h? }]   (group keeps related nodes adjacent)
//     edges: [{ from, to }]             from must come before to
//     opts:  { direction: 'LR'|'TB', layerGap, nodeGap, iterations }
//   → { nodes: [{id, x, y, layer, order}], edges: [{from, to, points, reversed}],
//       width, height, layers }
//
// Steps: cycle removal (DFS back-edge reversal) → longest-path layering with
// source tightening → dummy nodes for long edges → barycentric crossing
// reduction (alternating sweeps, best kept) → coordinate assignment by
// iterative neighbour averaging with minimum separation.

export function layeredLayout(nodesIn, edgesIn, opts = {}) {
  const direction = opts.direction || 'LR';
  const layerGap = opts.layerGap ?? 220;
  const nodeGap = opts.nodeGap ?? 40;
  const iterations = opts.iterations ?? 12;

  const ids = [];
  const info = new Map();
  nodesIn.forEach((n, i) => {
    if (!n || info.has(n.id)) return;
    ids.push(n.id);
    info.set(n.id, { id: n.id, group: n.group ?? '', input: i });
  });

  // ---- clean edges
  const seen = new Set();
  let edges = [];
  for (const e of edgesIn) {
    if (!e || e.from === e.to || !info.has(e.from) || !info.has(e.to)) continue;
    const k = e.from + '\u0000' + e.to;
    if (seen.has(k)) continue;
    seen.add(k);
    edges.push({ from: e.from, to: e.to, reversed: false });
  }

  // ---- 1. break cycles
  const out = new Map(ids.map((id) => [id, []]));
  edges.forEach((e, i) => out.get(e.from).push(i));
  const state = new Map();
  const visit = (root) => {
    const stack = [[root, 0]];
    state.set(root, 1);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const [v, k] = top;
      const list = out.get(v);
      if (k >= list.length) { state.set(v, 2); stack.pop(); continue; }
      top[1]++;
      const ei = list[k];
      const w = edges[ei].to;
      const s = state.get(w);
      if (s === 1) edges[ei].reversed = true;
      else if (!s) { state.set(w, 1); stack.push([w, 0]); }
    }
  };
  for (const id of ids) if (!state.get(id)) visit(id);
  const dag = edges.map((e) => (e.reversed ? { from: e.to, to: e.from } : { from: e.from, to: e.to }));

  // ---- 2. layering (longest path from sources)
  const preds = new Map(ids.map((id) => [id, []]));
  const succs = new Map(ids.map((id) => [id, []]));
  for (const e of dag) { preds.get(e.to).push(e.from); succs.get(e.from).push(e.to); }
  const indeg = new Map(ids.map((id) => [id, preds.get(id).length]));
  const topo = [];
  const q = ids.filter((id) => indeg.get(id) === 0);
  while (q.length) {
    const v = q.shift();
    topo.push(v);
    for (const w of succs.get(v)) { indeg.set(w, indeg.get(w) - 1); if (indeg.get(w) === 0) q.push(w); }
  }
  for (const id of ids) if (!topo.includes(id)) topo.push(id); // safety
  const layer = new Map();
  for (const v of topo) {
    let L = 0;
    for (const p of preds.get(v)) if (layer.has(p)) L = Math.max(L, layer.get(p) + 1);
    layer.set(v, L);
  }
  // tighten: sources sit just before their earliest successor
  for (let pass = 0; pass < 2; pass++) {
    for (let i = topo.length - 1; i >= 0; i--) {
      const v = topo[i];
      if (preds.get(v).length || !succs.get(v).length) continue;
      const minS = Math.min(...succs.get(v).map((s) => layer.get(s)));
      if (minS - 1 > layer.get(v)) layer.set(v, minS - 1);
    }
  }

  // ---- 3. dummy nodes
  const nLayers = ids.length ? Math.max(...ids.map((id) => layer.get(id))) + 1 : 0;
  const layers = Array.from({ length: nLayers }, () => []);
  const all = new Map(); // id -> { id, layer, dummy, group, input }
  for (const id of ids) all.set(id, { ...info.get(id), layer: layer.get(id), dummy: false });
  const segs = []; // adjacent-layer segments
  const chains = []; // per original edge: ids from top to bottom
  let dummyCount = 0;
  dag.forEach((e, i) => {
    const chain = [e.from];
    let prev = e.from;
    const from = all.get(e.from);
    for (let L = layer.get(e.from) + 1; L < layer.get(e.to); L++) {
      const d = `\u0000d${dummyCount++}`;
      all.set(d, { id: d, layer: L, dummy: true, group: from.group, input: from.input + 0.5 });
      segs.push([prev, d]);
      chain.push(d);
      prev = d;
    }
    segs.push([prev, e.to]);
    chain.push(e.to);
    chains.push({ chain, orig: edges[i] });
  });
  for (const n of all.values()) layers[n.layer].push(n.id);

  const up = new Map([...all.keys()].map((k) => [k, []]));
  const down = new Map([...all.keys()].map((k) => [k, []]));
  for (const [a, b] of segs) { down.get(a).push(b); up.get(b).push(a); }

  // ---- 4. ordering
  const groupRank = new Map();
  for (const n of nodesIn) if (n && !groupRank.has(n.group ?? '')) groupRank.set(n.group ?? '', groupRank.size);
  for (const L of layers) {
    L.sort((a, b) => {
      const A = all.get(a); const B = all.get(b);
      return (groupRank.get(A.group) ?? 0) - (groupRank.get(B.group) ?? 0) || A.input - B.input;
    });
  }
  const pos = new Map();
  const index = () => { for (const L of layers) L.forEach((id, i) => pos.set(id, i)); };
  index();
  const crossings = () => {
    let c = 0;
    for (let l = 0; l < layers.length - 1; l++) {
      const es = [];
      for (const a of layers[l]) for (const b of down.get(a)) es.push([pos.get(a), pos.get(b)]);
      for (let i = 0; i < es.length; i++) {
        for (let j = i + 1; j < es.length; j++) {
          const [a1, b1] = es[i]; const [a2, b2] = es[j];
          if ((a1 - a2) * (b1 - b2) < 0) c++;
        }
      }
    }
    return c;
  };
  let best = layers.map((L) => L.slice());
  let bestC = crossings();
  const bary = (id, nbrs) => {
    const ns = nbrs.get(id);
    if (!ns.length) return pos.get(id);
    let s = 0;
    for (const n of ns) s += pos.get(n);
    return s / ns.length;
  };
  for (let it = 0; it < iterations && bestC > 0; it++) {
    const downward = it % 2 === 0;
    const order = downward ? layers.map((_, i) => i).slice(1) : layers.map((_, i) => i).reverse().slice(1);
    for (const l of order) {
      const nbrs = downward ? up : down;
      const L = layers[l];
      const b = new Map(L.map((id) => [id, bary(id, nbrs)]));
      L.sort((x, y) => b.get(x) - b.get(y) || pos.get(x) - pos.get(y));
      L.forEach((id, i) => pos.set(id, i));
    }
    const c = crossings();
    if (c < bestC) { bestC = c; best = layers.map((L) => L.slice()); }
  }
  for (let l = 0; l < layers.length; l++) layers[l] = best[l];
  index();

  // ---- 5. coordinates (cross-axis), dummies take less room
  const size = (id) => (all.get(id).dummy ? nodeGap * 0.35 : nodeGap);
  const coord = new Map();
  for (const L of layers) {
    let c = 0;
    for (const id of L) { coord.set(id, c + size(id) / 2); c += size(id); }
  }
  const maxExtent = Math.max(0, ...layers.map((L) => L.reduce((s, id) => s + size(id), 0)));
  for (const L of layers) {
    const ext = L.reduce((s, id) => s + size(id), 0);
    const off = (maxExtent - ext) / 2;
    for (const id of L) coord.set(id, coord.get(id) + off);
  }
  const place = (L, want) => {
    // Keep order and minimum separation. Resolve overlaps once pushing forward
    // and once pushing backward, then average (both are feasible, so is the mean).
    const n = L.length;
    const gap = (i) => (size(L[i - 1]) + size(L[i])) / 2;
    const f = L.map((id) => want.get(id));
    for (let i = 1; i < n; i++) f[i] = Math.max(f[i], f[i - 1] + gap(i));
    const b = L.map((id) => want.get(id));
    for (let i = n - 2; i >= 0; i--) b[i] = Math.min(b[i], b[i + 1] - gap(i + 1));
    L.forEach((id, i) => coord.set(id, (f[i] + b[i]) / 2));
  };
  for (let it = 0; it < 8; it++) {
    const downward = it % 2 === 0;
    const order = downward ? layers.map((_, i) => i) : layers.map((_, i) => i).reverse();
    for (const l of order) {
      const L = layers[l];
      const want = new Map();
      for (const id of L) {
        const ns = [...up.get(id), ...down.get(id)];
        want.set(id, ns.length ? ns.reduce((s, n) => s + coord.get(n), 0) / ns.length * 0.7 + coord.get(id) * 0.3 : coord.get(id));
      }
      place(L, want);
    }
  }
  let minC = Infinity; let maxC = -Infinity;
  for (const [id, c] of coord) { minC = Math.min(minC, c - size(id) / 2); maxC = Math.max(maxC, c + size(id) / 2); }
  if (!isFinite(minC)) { minC = 0; maxC = 0; }

  const xy = (id) => {
    const along = all.get(id).layer * layerGap;
    const across = coord.get(id) - minC;
    return direction === 'TB' ? { x: across, y: along } : { x: along, y: across };
  };
  const nodes = ids.map((id) => ({ id, layer: all.get(id).layer, order: pos.get(id), ...xy(id) }));
  const outEdges = chains.map(({ chain, orig }) => {
    const pts = chain.map(xy);
    if (orig.reversed) pts.reverse();
    return { from: orig.from, to: orig.to, reversed: orig.reversed, points: pts };
  });
  const extent = maxC - minC;
  const span = Math.max(0, nLayers - 1) * layerGap;
  return {
    nodes, edges: outEdges, layers: nLayers, crossings: bestC,
    width: direction === 'TB' ? extent : span,
    height: direction === 'TB' ? span : extent,
  };
}
