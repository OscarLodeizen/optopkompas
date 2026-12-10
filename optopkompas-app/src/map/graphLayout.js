// Positions and lines for the relations graph. No library: a small scoped rule model.
//
// Boxes sit in columns (one per regime) with a gutter between the columns. A line never runs
// through a box and never on top of another line, because it only uses three kinds of free room:
//   - a gutter: a vertical lane next to a column, one lane per line;
//   - the bus: horizontal lanes between the top row and the columns, one lane per line;
//   - a stub: the short piece from the side of a box to its lane, at a port of its own.
// Wide: the policy rules are a row on top, the other regimes are columns below. The boxes shrink a
// little (down to MIN_W) before the graph gives up and becomes narrow, so a laptop still gets columns.
// The groups are regimes by default; a grouping can put the rules in other columns (by who decides).
// Narrow (a phone): one column with all rules; policy tensions run in the left gutter, the rest right.
// Pure functions, so the layout is tested without a browser (tests/graphLayout.test.js).

const SIZES = {
  wide: { w: 172, h: 76, pitch: 100, label: 26 },
  // Narrow: w is the smallest box; with more room the box grows up to maxW.
  narrow: { w: 200, maxW: 320, h: 64, pitch: 76, label: 26 },
};
const TOP_ROW = 'Beleid';
const LANE = 8; // distance between two lanes
const PAD = 12; // distance between a box and the first lane
const MIN_GUTTER = 20;
const PORT = 12; // distance between two ports on one side of a box
const TOP_GAP = 120; // between two boxes on the top row
const BUS = -1e6; // "above every box" while only relative heights are known
const RADIUS = 6;
const MIN_W = 148; // the narrowest box of the wide layout

/** Columns per regime, the policy rules on top. key is language-free, label is what the screen shows. */
export const BY_REGIME = { key: (r) => r.node.regime_id ?? r.node.regime, label: (r) => r.node.regime, top: TOP_ROW };

/** Greedy interval colouring: each request gets the lowest lane that is free over its span. */
function assignLanes(requests) {
  const lanes = [];
  for (const q of [...requests].sort((p, r) => p.from - r.from || p.to - r.to)) {
    let i = lanes.findIndex((spans) => spans.every((s) => q.from > s.to + LANE || q.to < s.from - LANE));
    if (i === -1) i = lanes.push([]) - 1;
    lanes[i].push(q);
    q.lane = i;
  }
  return lanes.length;
}

/** Orthogonal points to an SVG path with rounded corners. */
export function pathOf(points) {
  let d = 'M ' + points[0].x + ' ' + points[0].y;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [p, c, n] = [points[i - 1], points[i], points[i + 1]];
    const r = Math.min(RADIUS, Math.hypot(c.x - p.x, c.y - p.y) / 2, Math.hypot(n.x - c.x, n.y - c.y) / 2);
    const toward = (q) => {
      const len = Math.hypot(q.x - c.x, q.y - c.y) || 1;
      return { x: c.x + ((q.x - c.x) / len) * r, y: c.y + ((q.y - c.y) / len) * r };
    };
    const [s, e] = [toward(p), toward(n)];
    d += ' L ' + s.x + ' ' + s.y + ' Q ' + c.x + ' ' + c.y + ', ' + e.x + ' ' + e.y;
  }
  const last = points[points.length - 1];
  return d + ' L ' + last.x + ' ' + last.y;
}

/**
 * @param {Array} rules      map.rules
 * @param {Array} relations  the relations to draw ({ id, type, a: { id }, b: { id } })
 * @param {'wide'|'narrow'} mode
 * @param {number} room      the width there is: narrow boxes grow to fill it, wide boxes shrink to fit it
 * @param {{ key: Function, label: Function, top?: string, order?: string[] }} grouping  which column a rule is in
 * @returns {{ mode, width, height, size: {w,h}, nodes: Record<string,{x,y}>, labels: Array<{text,x,y}>,
 *             edges: Record<string,{ points: Array<{x,y}>, d: string }> }}
 *   The points of an edge run from the border of a to the border of b.
 */
export function layoutGraph(rules, relations, mode = 'wide', room = 0, grouping = BY_REGIME) {
  const size = { ...SIZES[mode] };
  const found = [...new Set(rules.map(grouping.key))];
  const keys = grouping.order ? grouping.order.filter((k) => found.includes(k)) : found;
  const topKey = mode === 'wide' ? grouping.top ?? null : null;
  const top = rules.filter((r) => grouping.key(r) === topKey);
  const groupsOf = (names) => names.map((key) => {
    const members = rules.filter((r) => grouping.key(r) === key);
    return { name: grouping.label(members[0]), rules: members };
  });
  const columns = mode === 'wide'
    ? keys.filter((k) => k !== topKey).map((k) => groupsOf([k]))
    : [groupsOf(keys)];

  // 1. Where each box is, apart from the widths of the gutters and the height of the bus.
  const nodes = {};
  top.forEach((r, i) => { nodes[r.id] = { top: true, col: -1, row: i, y: 0, proxyX: ((i + 0.5) / top.length) * columns.length * 1000 }; });
  const labels = [];
  let columnsHeight = 0;
  columns.forEach((groups, col) => {
    let y = 0;
    let row = 0;
    for (const g of groups) {
      labels.push({ text: g.name, col, y });
      y += size.label;
      for (const r of g.rules) {
        nodes[r.id] = { top: false, col, row, y, proxyX: col * 1000 + 500 };
        y += size.pitch;
        row += 1;
      }
      y += mode === 'narrow' ? 6 : 0;
    }
    columnsHeight = Math.max(columnsHeight, y - (size.pitch - size.h));
  });

  // 2. The route of each line: which side of each box it leaves from, and through which gutter.
  const routes = relations.map((rel) => {
    const [a, b] = [nodes[rel.a.id], nodes[rel.b.id]];
    const end = (id, side, gutter = null) => ({ id, side, gutter });
    if (a.top && b.top) {
      const aLeft = a.row < b.row;
      return { rel, kind: 'line', ends: [end(rel.a.id, aLeft ? 'right' : 'left'), end(rel.b.id, aLeft ? 'left' : 'right')] };
    }
    if (a.top || b.top) {
      const low = a.top ? b : a;
      const lowEnd = low.row === 0 ? ['top'] : ['left', low.col];
      return { rel, kind: 'bus', ends: a.top ? [end(rel.a.id, 'bottom'), end(rel.b.id, ...lowEnd)] : [end(rel.a.id, ...lowEnd), end(rel.b.id, 'bottom')] };
    }
    if (a.col === b.col) {
      const left = mode === 'narrow' && rel.type === 'policy_tension';
      const [side, gutter] = left ? ['left', a.col] : ['right', a.col + 1];
      return { rel, kind: 'lane', ends: [end(rel.a.id, side, gutter), end(rel.b.id, side, gutter)] };
    }
    const aLeft = a.col < b.col;
    const [l, r] = aLeft ? [a, b] : [b, a];
    if (r.col === l.col + 1) {
      return { rel, kind: 'lane', ends: [end(rel.a.id, aLeft ? 'right' : 'left', r.col), end(rel.b.id, aLeft ? 'left' : 'right', r.col)] };
    }
    return {
      rel,
      kind: 'bus',
      ends: [end(rel.a.id, aLeft ? 'right' : 'left', aLeft ? a.col + 1 : a.col), end(rel.b.id, aLeft ? 'left' : 'right', aLeft ? b.col : b.col + 1)],
    };
  });

  // 3. Ports: every line gets its own point on the side of the box, ordered by where it goes.
  const sides = new Map();
  for (const route of routes) {
    route.ends.forEach((e, i) => {
      const other = nodes[route.ends[1 - i].id];
      const vertical = e.side === 'top' || e.side === 'bottom';
      e.sort = vertical ? other.proxyX : (route.kind === 'bus' ? BUS : other.y);
      const key = e.id + ' ' + e.side;
      if (!sides.has(key)) sides.set(key, []);
      sides.get(key).push(e);
    });
  }
  for (const list of sides.values()) {
    list.sort((p, q) => p.sort - q.sort);
    const vertical = list[0].side === 'top' || list[0].side === 'bottom';
    const room = (vertical ? size.w * 0.4 : size.h) - 20;
    const step = list.length > 1 ? Math.min(PORT, room / (list.length - 1)) : 0;
    list.forEach((e, i) => { e.off = (i - (list.length - 1) / 2) * step; });
  }
  // Left ports sit 3 px lower than right ports, so two stubs in one gutter never share a height.
  const portY = (e) => nodes[e.id].y + size.h / 2 + e.off + (e.side === 'left' ? 3 : 0);

  // 4. Lanes in the gutters. Gutter g is left of column g; the last one is right of the last column.
  const gutters = Array.from({ length: columns.length + 1 }, () => []);
  for (const route of routes) {
    if (route.kind === 'lane') {
      const [y1, y2] = route.ends.map(portY);
      route.request = { from: Math.min(y1, y2), to: Math.max(y1, y2) };
      gutters[route.ends[0].gutter].push(route.request);
    } else if (route.kind === 'bus') {
      for (const e of route.ends) {
        if (e.gutter === null) continue;
        e.request = { from: BUS, to: portY(e) };
        gutters[e.gutter].push(e.request);
      }
    }
  }
  const gutterWidth = gutters.map((requests, g) => {
    const n = assignLanes(requests);
    if (n) return 2 * PAD + (n - 1) * LANE;
    return g === 0 || g === columns.length ? 2 : MIN_GUTTER;
  });
  const gutterSum = gutterWidth.reduce((sum, g) => sum + g, 0);
  if (size.maxW) size.w = Math.max(size.w, Math.min(size.maxW, Math.floor(room - gutterSum)));
  else if (room && gutterSum + columns.length * size.w > room) size.w = Math.max(MIN_W, Math.floor((room - gutterSum) / columns.length));
  const gutterX = [];
  let x = 0;
  columns.forEach((_, col) => {
    gutterX.push(x);
    x += gutterWidth[col];
    for (const n of Object.values(nodes)) if (n.col === col) n.x = x;
    labels.filter((l) => l.col === col).forEach((l) => { l.x = x; });
    x += size.w;
  });
  gutterX.push(x);
  const topWidth = top.length * size.w + Math.max(0, top.length - 1) * TOP_GAP;
  const width = Math.max(x + gutterWidth[columns.length], topWidth);
  top.forEach((r, i) => { nodes[r.id].x = (width - topWidth) / 2 + i * (size.w + TOP_GAP); });
  const laneX = (g, request) => gutterX[g] + PAD + request.lane * LANE;

  // 5. The bus: one horizontal lane per line that crosses columns.
  const portX = (e) => {
    const n = nodes[e.id];
    if (e.side === 'left') return n.x;
    if (e.side === 'right') return n.x + size.w;
    return n.x + size.w * (e.side === 'top' ? 0.72 : 0.5) + e.off;
  };
  const busX = (e) => (e.gutter === null ? portX(e) : laneX(e.gutter, e.request));
  const busRoutes = routes.filter((r) => r.kind === 'bus');
  for (const route of busRoutes) {
    const xs = route.ends.map(busX);
    route.request = { from: Math.min(...xs), to: Math.max(...xs) };
  }
  const busLanes = assignLanes(busRoutes.map((r) => r.request));
  const topHeight = top.length ? size.h : 0;
  const busTop = topHeight + (busLanes ? PAD + 4 : 0);
  const columnsY = busTop + (busLanes ? (busLanes - 1) * LANE + PAD + 4 : top.length ? 16 : 0);
  for (const n of Object.values(nodes)) if (!n.top) n.y += columnsY;
  labels.forEach((l) => { l.y += columnsY; });

  // 6. The points of each line, from the border of a to the border of b.
  const point = (e) => {
    const n = nodes[e.id];
    if (e.side === 'top') return { x: portX(e), y: n.y };
    if (e.side === 'bottom') return { x: portX(e), y: n.y + size.h };
    return { x: portX(e), y: portY(e) };
  };
  const edges = {};
  for (const route of routes) {
    const [pa, pb] = route.ends.map(point);
    let points;
    if (route.kind === 'line') points = [pa, pb];
    else if (route.kind === 'lane') {
      const lx = laneX(route.ends[0].gutter, route.request);
      points = [pa, { x: lx, y: pa.y }, { x: lx, y: pb.y }, pb];
    } else {
      const by = busTop + route.request.lane * LANE;
      const toBus = (e, p) => (e.gutter === null ? [p, { x: p.x, y: by }] : [p, { x: busX(e), y: p.y }, { x: busX(e), y: by }]);
      points = [...toBus(route.ends[0], pa), ...toBus(route.ends[1], pb).reverse()];
    }
    // Two points on one spot make a corner of no length: drop the double.
    points = points.filter((p, i) => i === 0 || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
    edges[route.rel.id] = { points, d: pathOf(points) };
  }

  const placed = Object.fromEntries(Object.entries(nodes).map(([id, n]) => [id, { x: n.x, y: n.y }]));
  return {
    mode,
    width,
    height: columnsY + columnsHeight + 4,
    size: { w: size.w, h: size.h },
    nodes: placed,
    labels: labels.map((l) => ({ text: l.text, x: l.x, y: l.y })),
    edges,
  };
}
