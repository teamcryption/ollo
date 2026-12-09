/**
 * Discus cage: the tall net cage round a throwing circle, posts on an arc open
 * toward the field, and the sector lines running out through the mouth. One
 * net panel is a gate hinged on the mouth's left post. The pointer is where
 * the gate swings: it turns on a spring to point at the pointer, clamped
 * between closed and wide open. At rest it stands half open, bright. The
 * slider is how freely the gate swings (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring, on one hinge angle);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RC = 44, HC = 56, N = 9, A1 = 80, A2 = 370, GW = 26, D = Math.PI / 180;
const CLOSED = -10 * D, OPEN = 125 * D, REST = 100 * D;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ext = [[62, 62, 0], [-12, 64, HC], [-12, 64, 0], [-RC, -RC * 0.3, HC], [-RC * 0.3, -RC, HC], [RC, -RC * 0.2, 0], [-RC * 0.2, RC, 0], [0, 0, 0]];
  fit(C, ext.concat([[-RC, 0, 0], [0, -RC, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the sector lines and the throwing circle, on the ground
  let sec = "";
  for (const a of [45 - 17.5, 45 + 17.5]) sec += seg(P(9 * Math.cos(a * D), 9 * Math.sin(a * D), 0), P(88 * Math.cos(a * D), 88 * Math.sin(a * D), 0));
  mk("path", { class: "nf dash", d: sec }, g);
  put(solid(g), prism(P, front, circ(9, 40), circ(8, 40), 0, 1));
  // posts and the net between them, far to near
  const ang = Array.from({ length: N }, (_, k) => (A1 + ((A2 - A1) * k) / (N - 1)) * D);
  const at = (a, z) => P(RC * Math.cos(a), RC * Math.sin(a), z);
  const items = [];
  ang.forEach((a, k) => {
    items.push({ d: Math.cos(a) + Math.sin(a), post: a });
    if (k < N - 1) items.push({ d: Math.cos(a) + Math.sin(a) + Math.cos(ang[k + 1]) + Math.sin(ang[k + 1]) - 1e-3, net: [a, ang[k + 1]] });
  });
  items.sort((p, q) => p.d - q.d);
  for (const it of items) {
    if (it.post !== undefined) {
      const x = RC * Math.cos(it.post), y = RC * Math.sin(it.post);
      put(solid(g), prism(P, front, disc(x, y, 1.3), null, 0, HC));
      continue;
    }
    const [a, b] = it.net, arc = (z) => open(Array.from({ length: 7 }, (_, i) => at(a + ((b - a) * i) / 6, z)));
    let lo = arc(HC / 3) + arc((2 * HC) / 3) + arc(2);
    for (let i = 1; i < 4; i++) { const t = a + ((b - a) * i) / 4; lo += seg(at(t, 2), at(t, HC - 2)); }
    mk("path", { class: "nf lo", d: lo }, g);
    mk("path", { class: "nf sil", d: arc(HC) }, g);
  }
  // the gate, hung on the post at A1
  const hx = RC * Math.cos(A1 * D), hy = RC * Math.sin(A1 * D);
  const gate = mk("path", { class: "nf hi" }, g), mesh = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const fx = hx + GW * Math.cos(a), fy = hy + GW * Math.sin(a), Q = (t, z) => P(hx + (fx - hx) * t, hy + (fy - hy) * t, z);
    gate.setAttribute("d", poly([Q(0, 3), Q(0, HC - 3), Q(1, HC - 3), Q(1, 3)]));
    let m = seg(Q(0, HC / 3), Q(1, HC / 3)) + seg(Q(0, (2 * HC) / 3), Q(1, (2 * HC) / 3));
    for (let i = 1; i < 4; i++) m += seg(Q(i / 4, 3), Q(i / 4, HC - 3));
    mesh.setAttribute("d", m);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x - hx, y - hy);
      on = r > 4 && Math.hypot(x, y) < RC + 50;
      if (on) sp.t = clamp(CLOSED + wrap(Math.atan2(y - hy, x - hx) - CLOSED - 1.2) + 1.2, CLOSED, OPEN);
    }
    if (!on) sp.t = REST;
    read.textContent = on ? `${Math.round((sp.t - CLOSED) / D)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "discuscage",
  means: "A discus cage round its throwing circle: the net gate at the cage's mouth swings toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[108, 232], [172, 261], [263, 261], null],
  mount,
});
