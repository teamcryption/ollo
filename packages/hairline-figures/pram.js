/**
 * Pram: a carriage pram, a deep boat-shaped body on a chassis and four large
 * wheels, an apron over the foot, a push handle rising from the head end
 * and a pleated folding hood in front of it. The nearer the pointer comes to the
 * hood, the higher the hood rises over the body, its pleats opening. At rest
 * the hood stands part raised, bright. The slider is how far the hood rises.
 *
 * The pattern: one continuous answer (a spring on the hood's angle), hit from
 * the rest pose's box and the hood's rest point, which never move.
 */
const {
  Cam, circ, clamp, fit, hull, lerp, poly, proj, rad, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HY = 16, HZ = 44, HR = 17, REST = 22, WR = 11;
const area = (q) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const rx = (p, o, a) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a)), y = p[1] - o[1], z = p[2] - o[2];
  return [p[0], o[1] + y * c - z * s, o[2] + y * s + z * c];
};
const up = (u, v, w) => [u, v, w];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-6, -3, 0], [36, -3, 0], [36, 60, 0], [-6, 60, 0], [-2, -20, 70], [32, -20, 70], [15, 16, 62], [15, -2, 50]], 200, 166);
  const P = proj(C), SG = Math.sign(area(rrect(0, 0, 9, 9, 2).map((q) => P(q.u, q.v, 0))));
  function slab(s, ring, inner, w0, w1, f) {
    const at = (r, w) => r.map((q) => P(...f(q.u, q.v, w))), B = at(ring, w1), top = area(B) * SG > 0;
    put(s, { sil: poly(hull(at(ring, w0).concat(B))), crease: inner ? poly(at(inner, top ? w1 : w0)) : "" });
  }
  const g = mk("g", {}, svg);
  const wheels = (x0, x1) => {
    for (const y of [8, 48]) {
      const W = (u, v, w) => [w, y + u, WR + v];
      slab(solid(g), circ(WR, 36), circ(WR - 1.6, 36), x0, x1, W);
      slab(solid(g), circ(2.6, 16), circ(1.5, 16), x0 - 1, x1 + 1, W);
    }
  };
  const HF = (u, v, w) => rx([u, 6 + v, 40 + w], [0, 6, 40], 128);
  const arm = (x0, x1) => slab(solid(g), rrect(x0, -2, x1, 34, 1), null, -1, 1, HF);
  wheels(-6, -3.5);
  arm(-2, 0.5);
  slab(solid(g), rrect(-2, 30, 32.5, 34, 2), null, -1.6, 1.6, HF);
  arm(30, 32.5);
  slab(solid(g), rrect(4, 6, 26, 50, 4), null, WR + 4, 22, up);
  const base = rrect(4, 6, 26, 50, 10, 6), top = rrect(0, 0, 30, 56, 12, 6), lip = rrect(1.8, 1.8, 28.2, 54.2, 10.2, 6);
  put(solid(g), { sil: poly(hull(base.map((q) => P(q.u, q.v, 22)).concat(top.map((q) => P(q.u, q.v, HZ))))), crease: poly(lip.map((q) => P(q.u, q.v, HZ))) });
  slab(solid(g), rrect(2.5, 30, 27.5, 53.5, 10, 6), rrect(4, 31.5, 26, 52, 8.5, 6), HZ, HZ + 1.6, up);
  const hood = solid(g);
  hood.sil.classList.add("hi");
  wheels(33.5, 36);

  const sp = spring(0), V = [0.612, 0.612, 0.5];
  let last = NaN;
  function draw(t) {
    const ph = lerp(REST, amt, t);
    if (ph === last) return;
    last = ph;
    const at = (x, a, r) => P(x, HY + r * Math.cos(a), HZ + r * Math.sin(a)), pts = [P(0.5, HY, HZ), P(29.5, HY, HZ)];
    for (let i = 0; i <= 16; i++) { const a = rad(180 - (ph * i) / 16); pts.push(at(0.5, a, HR), at(29.5, a, HR)); }
    let cr = "";
    for (const k of [1 / 3, 2 / 3, 1]) {
      const a = rad(180 - ph * k), r = k === 1 ? HR - 1.6 : HR;
      if (k === 1 || V[1] * Math.cos(a) + V[2] * Math.sin(a) > 0.05) cr += seg(at(2, a, r), at(28, a, r));
    }
    put(hood, { sil: poly(hull(pts)), crease: cr });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);
  draw(0);

  const R = [[-6, -3, 0], [36, -3, 0], [36, 60, 0], [-6, 60, 0], [-2, -20, 70], [32, -20, 70], [15, 0, 56]].map((p) => P(...p));
  const xs = R.map((q) => q[0]), ys = R.map((q) => q[1]);
  const bx = [Math.min(...xs) - 10, Math.max(...xs) + 10], by = [Math.min(...ys) - 10, Math.max(...ys) + 10];
  const hp = P(15, HY - HR * Math.cos(rad(REST / 2)), HZ + HR * Math.sin(rad(REST / 2))), D = bx[1] - bx[0];
  function move([sx, sy]) {
    const inside = sx > bx[0] && sx < bx[1] && sy > by[0] && sy < by[1];
    sp.t = inside ? clamp(1.25 - (1.5 * Math.hypot(sx - hp[0], sy - hp[1])) / D, 0, 1) : 0;
    read.textContent = inside ? Math.round(lerp(REST, amt, sp.t)) + "°" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave: () => { sp.t = 0; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; last = NaN; draw(clamp(sp.x, 0, 1)); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "pram",
  means: "A carriage pram on four large wheels: the nearer the pointer comes to the hood, the higher the pleated hood rises over the body.",
  rules: [1, 3, 5, 6, 8],
  range: [100, 140, 160],
  tour: [[238, 115], [205, 190], [175, 270], null],
  mount,
});
