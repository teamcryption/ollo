/**
 * Tidal turbine: a seabed turbine on a tripod, a column rising from a collar
 * to a nacelle with a nose cone and three blades. The pointer is where the
 * current comes from: the nacelle yaws on a spring until its rotor faces it.
 * At rest the rotor faces a little right of the viewer and the nacelle is
 * bright; when the pointer leads, the rotor takes the bright. The slider is
 * how quickly the head follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the seabed's plane, which never moves.
 */
const {
  Cam, circ, fillet, fit, facing, hull, poly, prism, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 50, L0 = -17, L1 = 17, RB = 6.5, RN = 4.4, RR = 26, FOOT = 32, PHASE = 0.35;
const REST = -18 * (Math.PI / 180), LEGS = [225, 345, 105].map((d) => d * (Math.PI / 180));
const BLADE = [[3, -2.2], [9, -4.4], [RR - 3, -1.8], [RR, 0], [RR - 3, 1.1], [9, 2.6], [3, 2]];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([36 * Math.cos(a), 36 * Math.sin(a), H + RR], [(FOOT + 5) * Math.cos(a), (FOOT + 5) * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "dash nf", d: poly(circ(FOOT + 8, 64).map((q) => P(q.u, q.v, 0))) }, g);

  const leg = (a) => {
    const fx = FOOT * Math.cos(a), fy = FOOT * Math.sin(a), lg = mk("g", {}, g);
    put(solid(lg), prism(P, front, disc(fx, fy, 4.6), disc(fx, fy, 3.4), 0, 2.4));
    const cx = 6.5 * Math.cos(a), cy = 6.5 * Math.sin(a), px = 3.4 * Math.cos(a), py = 3.4 * Math.sin(a);
    mk("path", { class: "nf sil", d: seg(P(fx, fy, 2.4), P(cx, cy, 9)) + seg(P(fx * 0.92, fy * 0.92, 2.4), P(px, py, 24)) }, lg);
  };
  LEGS.filter((a) => Math.cos(a) + Math.sin(a) < 0).forEach(leg);
  const farSlot = mk("g", {}, g);
  put(solid(g), prism(P, front, circ(7, 32), circ(5.8, 32), 4, 13));
  put(solid(g), prism(P, front, circ(3.6, 24), null, 13, H - 4));
  LEGS.filter((a) => Math.cos(a) + Math.sin(a) >= 0).forEach(leg);
  const body = mk("path", { class: "sil" }, g), seam = mk("path", { class: "nf lo" }, g);
  const nearSlot = mk("g", {}, g);
  const rotor = mk("g", {}, nearSlot);
  const blades = [0, 1, 2].map(() => mk("path", { class: "sil" }, rotor));
  const hub = mk("path", { class: "sil" }, rotor);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, near = null;

  function draw(a) {
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const d = [Math.cos(a), Math.sin(a)], u = [-Math.sin(a), Math.cos(a)];
    const W = (s, r, w) => P(d[0] * s + u[0] * r, d[1] * s + u[1] * r, H + w);
    const ring = (s, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return W(s, r * Math.cos(t), r * Math.sin(t)); });
    body.setAttribute("d", poly(hull(ring(L0, RB * 0.55).concat(ring(L0 + 7, RB), ring(L1, RB)))));
    const facingUs = d[0] + d[1] > 0;
    seam.setAttribute("d", poly(ring(facingUs ? L1 : L0 + 7, RB - 0.6)));
    hub.setAttribute("d", poly(hull(ring(L1, RN).concat(ring(L1 + 4, RN * 0.8), ring(L1 + 8, 1)))));
    blades.forEach((el, k) => {
      const f = PHASE + (k * Math.PI * 2) / 3, c = Math.cos(f), s = Math.sin(f);
      const pts = BLADE.map(([r, w]) => W(L1 + 3, r * c - w * s, r * s + w * c));
      el.setAttribute("d", poly(fillet(pts, BLADE.map(() => 1.4), 3)));
    });
    // paint order: the rotor goes in front when it faces us, behind the column when it does not
    if (facingUs !== near) {
      near = facingUs;
      if (near) { nearSlot.append(rotor); rotor.append(hub); }
      else { farSlot.append(rotor); rotor.prepend(hub); }
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const aim = over ? Math.atan2(over[1], over[0]) : REST;
    sp.t = sp.t + wrap(aim - sp.t);
    body.classList.toggle("hi", !over);
    hub.classList.toggle("hi", !!over);
    blades.forEach((el) => el.classList.toggle("hi", !!over));
    const deg = ((Math.round((aim * 180) / Math.PI) % 360) + 360) % 360;
    read.textContent = over ? "brg " + String(deg).padStart(3, "0") + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > 100) over = null; else if (r > 5) over = [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(sp.x);
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tidalturbine",
  means: "A seabed tidal turbine on a tripod: the nacelle yaws until its rotor faces the current coming from the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[119, 281], [326, 258], [90, 200], null],
  mount,
});
