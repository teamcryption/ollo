/**
 * Repair café table: a workbench table on four legs with a two-slot toaster
 * opened up on it, a screwdriver and a tray of screws beside it. The nearer
 * the pointer comes to the toaster, the higher its shell lifts off the base
 * to show the heating element inside. At rest the shell sits just lifted,
 * bright. The slider is the spring's stiffness.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const TZ = 40, T1 = TZ + 3, BZ = T1 + 4, SH = 22, REST = 0.25, LMAX = 30;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let k = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 0], [110, 64, 0], [110, 0, 0], [0, 64, 0], [50, 27, BZ + SH + LMAX + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the table: legs first, then the top over them
  for (const [x, y] of [[4, 4], [100, 4], [4, 54], [100, 54]]) box(x, y, x + 6, y + 6, 1.5, 0.6, 0, TZ);
  box(0, 0, 110, 64, 4, 1.6, TZ, T1);

  // the toaster's base with its element: two slots of zigzag wire
  const base = box(28, 14, 72, 42, 5, 1.4, T1, BZ);
  let coil = "";
  for (const y of [22, 32]) {
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push(P(33 + i * 2.8, y + (i % 2 ? 2.5 : -2.5), BZ + 0.2));
    coil += open(pts);
  }
  const wire = mk("path", { class: "nf lo", d: coil }, base.g);

  // the shell: a rounded body with two slots on its top and a lever on its end
  const shell = solid(g), slots = mk("path", { class: "nf lo" }, shell.g), lever = mk("path", { class: "nf" }, shell.g);

  // the tray of screws and the screwdriver
  box(78, 38, 102, 56, 4, 1.6, T1, T1 + 3);
  for (const [x, y] of [[84, 44], [90, 49], [96, 45], [88, 52]]) { const d = flatDot(g, C, 1.6, "dot off"); place(d, P(x, y, T1 + 1.4)); }
  box(76, 16, 96, 19.5, 1.5, 0.5, T1, T1 + 2.5);
  box(94, 14.5, 106, 21, 3, 1, T1, T1 + 5);

  const t = spring(REST, { k: 100 * (0.6 + k), c: 18 });
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const z0 = BZ + 0.6 + v * LMAX, [o, i] = rings(28, 14, 72, 42, 9, 1.6);
    put(shell, prism(P, front, o, i, z0, z0 + SH));
    slots.setAttribute("d", [22, 32].map((y) => poly(ringAt(P, rrect(33, y - 2.5, 67, y + 2.5, 2.5, 4), z0 + SH))).join(""));
    const lp = [];
    for (const z of [z0 + 8, z0 + 11]) for (const x of [44, 52]) lp.push(P(x, 42, z), P(x, 45, z));
    lever.setAttribute("d", poly(hull(lp)));
  }

  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  let act;
  function set(v) {
    if (v === act) return;
    act = v;
    t.t = v === null ? REST : v;
    shell.sil.classList.toggle("hi", v === null);
    wire.classList.toggle("hi", v !== null);
    wire.classList.toggle("lo", v === null);
    read.textContent = v === null ? "rest" : "fix " + Math.round(v * 100) + "%";
    B.wake();
  }
  // the hit: the pointer on the table top's plane, which never moves
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, T1);
    if (x < 0 || x > 110 || y < 0 || y > 64) return null;
    return Math.round(clamp(1 - (Math.hypot(x - 50, y - 28) - 10) / 45, 0.1, 1) * 20) / 20;
  }
  draw(REST);
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { k = v; t.k = 100 * (0.6 + v); }, destroy: bag.dispose };
}

hairline({
  name: "repaircafe",
  means: "A repair café table with a toaster opened up: the nearer the pointer, the higher its shell lifts to show the element inside.",
  rules: [1, 3, 5, 8],
  range: [0, 0.4, 1],
  tour: [[262, 236], [199, 150], [150, 196], null],
  mount,
});
