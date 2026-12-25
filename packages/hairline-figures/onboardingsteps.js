/**
 * App onboarding: a tall phone stands as a doorway, its door set high in the
 * screen, and three platforms lead up to it. Over a platform, every platform
 * up to it rises in turn, the little visitor hops on to it, and the door
 * swings wider. At rest the platforms sit low, the visitor on the first,
 * which is bright. The slider is how high they rise.
 *
 * The pattern: a discrete pick with a stagger; the hit is the nearest resting
 * platform top on screen, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 40, YS = [116, 86, 56], LOW = [7, 11, 15], HIGH = [15, 29, 43], HALF = 13.5, S = 1.5;
const PX0 = 5, PX1 = 75, PY0 = 14, PY1 = 23, PH = 126, DX0 = 21, DX1 = 59, DZ0 = 47, DZ1 = 88, DOOR = [34, 58, 100], AJAR = 20, BR = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value, pick = -1;
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, 0, 0], [84, 0, -6], [-4, 138, -6], [84, 138, -6], [PX0, PY0, PH - 4], [PX1, PY0, PH - 4]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);

  const [o, i] = rings(-4, 0, 84, 138, 12, 1.8);
  put(solid(g), prism(P, front, o, i, -6, 0));
  // the phone: a rounded slab standing on its end
  const slab = (d, y, r) => rrect(PX0 + d, d, PX1 - d, PH - d, r, 8).map((q) => P(q.u, y, q.v));
  path(g, "sil", poly(hull([...slab(0, PY0, 11), ...slab(0, PY1, 11)])));
  path(g, "nf lo", seg(P(PX1, PY0 + 4.5, 74), P(PX1, PY0 + 4.5, 92)));
  path(g, "nf", poly(slab(0.6, PY1, 11)));
  path(g, "nf lo", poly(slab(4, PY1, 8)));
  path(g, "", poly(rrect(31, 113, 49, 118, 2.5, 6).map((q) => P(q.u, PY1, q.v))));
  // the doorway: an arch with its reveal, then the hinged leaf
  const W = DX1 - DX0, R = W / 2;
  const leafAt = (f) => {
    const pts = [f(0, DZ0), f(W, DZ0)];
    for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI; pts.push(f(R + R * Math.cos(a), DZ1 + R * 0.95 * Math.sin(a))); }
    return pts;
  };
  path(g, "sil", poly(leafAt((u, z) => P(DX0 + u, PY1, z))));
  const deep = leafAt((u, z) => P(DX0 + u, PY0 + 1, z));
  path(g, "nf lo", open([...deep.slice(17), deep[0], P(DX1 - 8, PY0 + 1, DZ0)]));
  const door = path(g, "sil"), panel = path(g, "nf lo"), knob = path(g, "");

  const steps = [2, 1, 0].map((k) => {
    const G = mk("g", {}, g), y = YS[k];
    return { k, G, s: solid(G), out: rrect(CX - 18, y - HALF, CX + 18, y + HALF, 8, 10), inn: rrect(CX - 16.4, y - HALF + 1.6, CX + 16.4, y + HALF - 1.6, 6.4, 10), tw: tween(LOW[k]) };
  }).reverse();
  const man = mk("g", {}, g), body = path(man, "sil"), head = path(man, "sil");
  const hop = tween(0), swing = tween(AJAR);
  let last = "", home = -1;

  function draw(now) {
    const zs = steps.map((s) => tval(s.tw, now)), t = tval(hop, now), a = tval(swing, now);
    const key = zs.concat(t, a).map((v) => v.toFixed(3)).join();
    if (key === last) return;
    last = key;
    for (const s of steps) put(s.s, prism(P, front, s.out, s.inn, 0, zs[s.k]));
    const k = Math.min(1, Math.floor(t)), f = t - k, y = lerp(YS[k], YS[k + 1], f), z = lerp(zs[k], zs[k + 1], f) + 14 * Math.sin(Math.PI * f);
    const feet = circ(BR, 24).map((q) => P(CX + q.u, y + q.v, z)), neck = circ(BR * 0.55, 24).map((q) => P(CX + q.u, y + q.v, z + 13));
    const c = P(CX, y, z + 20), r = 5.6 * S;
    body.setAttribute("d", poly(hull([...feet, ...neck])));
    head.setAttribute("d", poly(Array.from({ length: 28 }, (_, j) => [c[0] + r * Math.cos(j * Math.PI / 14), c[1] + r * Math.sin(j * Math.PI / 14)])));
    const on = Math.round(t);
    if (on !== home) { home = on; steps[on].G.after(man); } // painted over its own platform, under the nearer ones
    const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180), Q = (u, zz) => P(DX0 + u * ca, PY1 + u * sa, zz);
    door.setAttribute("d", poly(leafAt(Q)));
    panel.setAttribute("d", poly(fillet([Q(8, DZ0 + 8), Q(W - 8, DZ0 + 8), Q(W - 8, DZ0 + 26), Q(8, DZ0 + 26)], [2, 2, 2, 2])));
    knob.setAttribute("d", poly(circ(1.5, 14).map((q) => Q(W - 4.5 + q.u, DZ0 + 33 + q.v))));
  }
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(hop, now) || !tdone(swing, now) || steps.some((s) => !tdone(s.tw, now)); });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    for (const s of steps) {
      const up = pick >= s.k;
      tset(s.tw, up ? LOW[s.k] + (HIGH[s.k] - LOW[s.k]) * gain : LOW[s.k], now, up ? (pick - s.k) * 60 : 0);
      s.s.sil.classList.toggle("hi", s.k === Math.max(0, pick));
    }
    tset(hop, Math.max(0, pick), now, 0);
    tset(swing, pick < 0 ? AJAR : DOOR[pick], now, 0);
    read.textContent = pick < 0 ? "rest" : "step " + (pick + 1);
    B.wake();
  }
  const tops = YS.map((y, k) => P(CX, y, LOW[k]));
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      const d = tops.map((q) => Math.hypot(q[0] - x, (q[1] - y) * 0.8)), m = Math.min(...d), k = m > 140 ? -1 : d.indexOf(m);
      if (k !== pick) { pick = k; retarget(); }
    },
    leave: () => { pick = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(performance.now()); retarget();
  return { set: (v) => { gain = v; if (pick >= 0) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "onboardingsteps",
  means: "App onboarding: platforms rise one by one to a door in a phone; the visitor hops to the one you choose and the door opens.",
  rules: [1, 2, 5, 8],
  range: [0.6, 1, 1.12],
  tour: [[150, 249], [182, 228], [214, 207], null],
  mount,
});
