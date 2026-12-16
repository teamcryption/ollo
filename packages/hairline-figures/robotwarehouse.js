/**
 * Warehouse robots: a gridded floor with seven open shelf pods of totes, each
 * standing over a low robot, and one robot running empty. The pods near the
 * pointer are jacked up by their robots, the one under it highest, and it
 * drives along its aisle toward the pointer. At rest one pod is carried,
 * bright, and a few are just off the floor. The slider is the reach, in cells.
 *
 * The pattern: a continuous field (terrain) over a grid of things; the hit is
 * on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NX = 3, NY = 3, ST = 42, HW = 14, LEG = 9, SH = 12, UP = 17, GO = 6;
// the totes on a shelf, [x0, y0, x1, y1, height], in three packings
const PACK = [
  [[-11, -10, -1, 11, 7], [2, 1, 11, 11, 8]],
  [[-11, 2, 0, 11, 6], [3, -10, 11, 11, 7]],
  [[-10, -8, 11, 0, 6], [-11, 3, 3, 11, 8]],
];
const EMPTY = ["2,0", "1,2"], FAV = "1,1";
const REST = { "1,1": [12, 4], "0,0": [3, 0], "2,1": [4, -2], "0,2": [2, 0] };
const falloff = (u) => (u <= 0.35 ? 1 - u * 0.6 : u <= 1 ? 0.79 * (1 - (u - 0.35) / 0.65) : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * ST, over = null;
  const X = NX * ST, Y = NY * ST, C = Cam(45, 0.5, 1.95);
  fit(C, [[-4, -4, -5], [X + 4, Y + 4, -5], [X + 4, -4, -5], [-4, Y + 4, -5], [21, 21, LEG + 2 * SH + 10 + UP]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  block(-4, -4, X + 4, Y + 4, 5, 1.6, -5, 0, solid(g));
  let grid = "";
  for (let i = 1; i < NX; i++) grid += seg(P(i * ST, 2, 0), P(i * ST, Y - 2, 0));
  for (let j = 1; j < NY; j++) grid += seg(P(2, j * ST, 0), P(X - 2, j * ST, 0));
  mk("path", { class: "nf lo", d: grid }, g);

  const pods = [];
  for (let s = 0; s < NX + NY - 1; s++) for (let i = 0; i < NX; i++) {
    const j = s - i;
    if (j < 0 || j >= NY) continue;
    const id = i + "," + j, grp = mk("g", {}, g), cx = (i + 0.5) * ST, cy = (j + 0.5) * ST;
    if (EMPTY.includes(id)) { if (id === "2,0") robot(solid(grp), solid(grp), cx, cy, 0); continue; }
    const [z, x] = REST[id] || [0, 0];
    const p = { id, i, j, cx, cy, rz: z, rx: x, z: spring(z, { eps: 0.02 }), x: spring(x, { eps: 0.02 }), key: "" };
    p.legB = mk("path", {}, grp); p.bot = solid(grp); p.jack = solid(grp); p.legF = mk("path", {}, grp);
    p.shelves = [0, 1, 2].map((h) => ({ h, plate: solid(grp), totes: PACK[(i + 2 * j + h) % 3].map((t) => ({ t, el: solid(grp) })) }));
    p.post = mk("path", {}, grp);
    pods.push(p);
  }
  function robot(bot, jack, cx, cy, up) {
    block(cx - 9, cy - 9, cx + 9, cy + 9, 4, 1.4, 1, 6, bot);
    const at = (r) => circ(r, 24).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
    put(jack, prism(P, front, at(4.5), at(3.4), 6, 7.5 + up));
  }

  function draw(p) {
    const z = p.z.x, key = z.toFixed(2) + "," + p.x.x.toFixed(2);
    if (key === p.key) return;
    p.key = key;
    const x = p.cx + p.x.x, y = p.cy, z0 = LEG + z, a = HW, top = z0 + 2 * SH + 2;
    const leg = (lx, ly, b, t) => { const [r] = rings(x + lx - 1.1, y + ly - 1.1, x + lx + 1.1, y + ly + 1.1, 0.5, 0.3); return poly(hull(ringAt(P, r, b).concat(ringAt(P, r, t)))); };
    const o = a - 1.1;
    p.legB.setAttribute("d", leg(-o, -o, z, top));
    robot(p.bot, p.jack, x, y, z);
    p.legF.setAttribute("d", leg(-o, o, z, z0 + 1) + leg(o, -o, z, z0 + 1) + leg(o, o, z, z0 + 1));
    for (const s of p.shelves) {
      const zs = z0 + s.h * SH;
      block(x - a, y - a, x + a, y + a, 1.6, 1.2, zs, zs + 2, s.plate);
      for (const { t, el } of s.totes) block(x + t[0], y + t[1], x + t[2], y + t[3], 1.2, 0.9, zs + 2, zs + 2 + t[4], el);
    }
    p.post.setAttribute("d", leg(-o, o, z0, top) + leg(o, -o, z0, top) + leg(o, o, z0, top));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const p of pods) { if (stepS(p.z, dt)) m = true; if (stepS(p.x, dt)) m = true; draw(p); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let hit = null, bd = Infinity;
    if (over) for (const p of pods) { const d = Math.hypot(p.cx - over[0], p.cy - over[1]); if (d < bd) { bd = d; hit = p; } }
    for (const p of pods) {
      const on = p === hit, d = over ? Math.hypot(p.cx - over[0], p.cy - over[1]) / RAD : 0;
      p.z.t = !over ? p.rz : on ? UP : UP * 0.75 * falloff(d);
      p.x.t = !over ? p.rx : on ? clamp((over[0] - p.cx) * 0.4, -GO, GO) : 0;
      for (const s of p.shelves) s.plate.sil.classList.toggle("hi", over ? on : p.id === FAV);
    }
    read.textContent = hit ? (Math.hypot(Math.max(0, over[0]), Math.max(0, over[1])) / 12).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 14); over = x > -14 && x < X + 10 && y > -14 && y < Y + 10 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v * ST; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "robotwarehouse",
  means: "Shelf pods on warehouse robots: the pods near the pointer are jacked up, and the nearest one drives toward it.",
  rules: [1, 3, 5, 8],
  range: [1.4, 2.4, 3.4],
  tour: [[130, 150], [200, 210], [280, 160], null],
  mount,
});
