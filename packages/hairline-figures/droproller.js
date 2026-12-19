/**
 * Drop roller: two engraved rollers side by side on a block, a crank on the
 * near end of one, and a cooling plate beside them where the pressed drops
 * land in rows. The pointer, read along the machine, cranks the rollers round;
 * each turn presses more drops onto the plate. At rest a few drops lie on the
 * plate and the crank knob is bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous crank (one spring); the hit is on the block's
 * top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS, circ,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RX = 8.6, RZ = 21, RR = 8, YL = 20, ZB = 12, REST = 0.22, MAXN = 18;

function cyl(P, a, b, R, n = 32) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), px = -dy / L, py = dx / L;
  const near = b[0] + b[1] >= a[0] + a[1] ? b : a;
  const at = (c, r, t) => P(c[0] + r * Math.cos(t) * px, c[1] + r * Math.cos(t) * py, c[2] + r * Math.sin(t));
  const ring = (c, r) => { const o = []; for (let i = 0; i < n; i++) o.push(at(c, r, (i / n) * Math.PI * 2)); return o; };
  return { sil: poly(hull(ring(a, R).concat(ring(b, R)))), crease: poly(ring(near, R - 1)), spoke: (t) => seg(at(near, 1.5, t), at(near, R - 2.2, t)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.05);
  fit(C, [[-22, -24, 0], [48, 24, 0], [48, -24, 0], [-22, 24, 0], [-RX, -YL, RZ + RR], [RX, YL + 10, RZ + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, ...rings(-20, -24, 20, 24, 4, 1.4), 0, ZB));
  const rollers = [];
  for (const x of [-RX, RX]) {
    const grp = mk("g", {}, g), c = cyl(P, [x, -YL, RZ], [x, YL, RZ], RR);
    const sil = mk("path", { class: "sil", d: c.sil }, grp);
    mk("path", { class: "nf lo", d: c.crease }, grp);
    rollers.push({ c, sil, spoke: mk("path", { class: "nf lo" }, grp) });
  }
  const hub = cyl(P, [RX, YL, RZ], [RX, YL + 5, RZ], 2.4);
  mk("path", { class: "sil", d: hub.sil }, g);
  const arm = mk("path", { class: "nf sil" }, g), knob = mk("path", { class: "sil" }, g);
  put(solid(g), prism(P, front, ...rings(22, -18, 46, 18, 4, 1.2), 0, 2.5));
  const drops = [];
  for (let c = 0; c < 6; c++) for (const y of [-10, 0, 10]) drops.push({ d: flatDot(g, C, 1.6, "dot off"), cls: "dot off", x: 26 + c * 3.8, y });
  drops.forEach((p) => place(p.d, P(p.x, p.y, 2.5)));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const v = sp.x;
    if (Math.abs(v - drawn) < 1e-4) return;
    drawn = v;
    const t = v * Math.PI * 4, ex = RX + 9 * Math.cos(t), ez = RZ + 9 * Math.sin(t);
    rollers[0].spoke.setAttribute("d", rollers[0].c.spoke(t));
    rollers[1].spoke.setAttribute("d", rollers[1].c.spoke(-t));
    arm.setAttribute("d", seg(P(RX, YL + 5, RZ), P(ex, YL + 5, ez)));
    knob.setAttribute("d", cyl(P, [ex, YL + 5, ez], [ex, YL + 10, ez], 1.8).sil);
    const n = Math.round(v * MAXN);
    drops.forEach((p, i) => { const cls = i < n ? "dot m" : "dot off"; if (cls !== p.cls) { p.cls = cls; p.d.setAttribute("class", cls); } });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(v) {
    sp.t = v === null ? REST : v;
    rollers[1].sil.classList.toggle("hi", v !== null);
    knob.classList.toggle("hi", v === null);
    read.textContent = v === null ? "rest" : Math.round(v * MAXN) + " drops";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZB); set(x < -30 || x > 54 || Math.abs(y) > 32 ? null : clamp((x + 22) / 68, 0, 1)); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "droproller",
  means: "A drop roller: the pointer cranks the two engraved rollers round, and the drops they press land in rows on the plate.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[129, 128], [189, 113], [271, 199], null],
  mount,
});
