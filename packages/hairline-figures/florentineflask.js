/**
 * Florentine flask: a round glass receiver with a tall neck and lip, and the
 * side arm that leaves it low and climbs up beside it to bend over into a
 * spout. Inside, the line between water and oil, and the oil's surface. The
 * pointer toward the spout fills it: the oil rises up into the neck and, past
 * the bend, a drop falls from the spout. At rest the oil sits low, its surface
 * bright. The slider is the flask's volume.
 *
 * The pattern: one continuous value read along one axis of a fixed plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, flatDot, hull, lerp, open, place, poly, prism, proj, ringAt, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BULB = [[11, 0], [17, 2], [21, 8], [22.5, 16], [21, 25], [16, 33], [8, 39], [6.5, 41]];
const TUBE = [[18, 0, 7], [27, 0, 7], [31, 0, 11], [31, 0, 47], [34, 0, 52], [41, 0, 52], [45, 0, 48], [45.5, 44]].map((q) => q.length === 2 ? [q[0], 0, q[1]] : q);
const ZW = 12, ZO = [27, 58], REST = 0.22, TIP = [45.5, 0, 43];

function radAt(z) {
  if (z >= 40) return 5;
  for (let i = 1; i < BULB.length; i++) if (z <= BULB[i][1]) {
    const [r0, z0] = BULB[i - 1], [r1, z1] = BULB[i];
    return lerp(r0, r1, (z - z0) / (z1 - z0)) - 1;
  }
  return 5;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cap = value;
  const C = Cam(45, 0.5, 3.35);
  fit(C, [[-23, -23, 0], [23, 23, 0], [-23, 23, 0], [23, -23, 0], [0, 0, 66], [47, 0, 54], [46, 0, 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bulb, a hull of rings up its profile, with a dim crease round its shoulder
  const bulb = solid(g);
  let pts = [];
  for (const [r, z] of BULB) pts = pts.concat(ringAt(P, circ(r, 40), z));
  bulb.sil.setAttribute("d", poly(hull(pts)));
  bulb.cr.setAttribute("d", open(ringAt(P, run(circ(19.5, 40), front), 4)));
  const water = mk("path", { class: "nf lo" }, g);
  // the neck and its lip
  put(solid(g), prism(P, front, circ(6.5, 32), circ(5.2, 32), 38, 62));
  put(solid(g), prism(P, front, circ(8.5, 32), circ(7, 32), 61, 64.5));
  const oil = mk("path", { class: "nf lo" }, g);

  // the side arm: its centre line, given a width on screen
  const cl = TUBE.map((q) => P(...q)), w = 2.3 * C.S, L = [], R = [];
  cl.forEach((q, i) => {
    const a = cl[Math.max(0, i - 1)], b = cl[Math.min(cl.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    L.push([q[0] + nx * w, q[1] + ny * w]);
    R.push([q[0] - nx * w, q[1] - ny * w]);
  });
  const ring = L.concat(R.reverse());
  const tube = mk("path", { class: "sil", d: poly(fillet(ring, ring.map(() => 1.5), 3)) }, g);
  const drop = flatDot(g, C, 2.2, "dot off");

  const sp = spring(REST);
  let last = NaN, act = false;
  function draw(v) {
    const t = Math.round(v * 300) / 300;
    if (t === last) return;
    last = t;
    const z = lerp(ZO[0], ZO[1], clamp(t, 0, 1));
    oil.setAttribute("d", poly(ringAt(P, circ(radAt(z), 40), z)));
    const zw = lerp(ZW, 34, clamp(t, 0, 1));
    water.setAttribute("d", poly(ringAt(P, circ(radAt(zw), 40), zw)));
    const fall = t > 0.55 ? ((t - 0.55) / 0.45) * 34 : 0;
    place(drop, P(TIP[0], TIP[1], TIP[2] - fall));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -45 || x > 70 || Math.abs(y) > 45) return -1;
    return clamp((x + 20) / 60, 0.05, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    act = p >= 0;
    sp.t = act ? p : REST;
    oil.setAttribute("class", act ? "nf lo" : "nf hi");
    tube.classList.toggle("hi", act);
    drop.setAttribute("class", act && p > 0.55 ? "dot" : "dot off");
    read.textContent = act ? Math.round(p * cap) + " ml" : "rest";
    B.wake();
  }
  set(-1);
  draw(REST);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { cap = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "florentineflask",
  means: "A Florentine flask: the pointer toward the spout raises the oil into the neck until a drop falls from the side arm.",
  rules: [1, 3, 5, 8],
  range: [50, 100, 250],
  tour: [[170, 200], [270, 212], [305, 201], null],
  mount,
});
