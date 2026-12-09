/**
 * Thurible: a censer hung on three chains from a small ceiling mount, a footed
 * bowl under a pierced dome lid with a knob. The pointer is where the swing
 * goes: the censer swings on its chains toward the pointer's side, on a
 * spring, clamped at 34 degrees. At rest it hangs a little out of plumb, the
 * mount bright; when the pointer swings it, the bright goes to the censer.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is the
 * pointer's screen x against the mount's rest x, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 112, L = 52, REST = 11, MAX = 34;
const U = [Math.SQRT1_2, Math.SQRT1_2, 0], E = [Math.SQRT1_2, -Math.SQRT1_2, 0], VIEW = [0.612, 0.612, 0.5];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const BOWL = [[-23, 5], [-20, 5.5], [-18, 8.5], [-13, 12.5], [-6, 13.6], [-1, 13.6]], RIM = [[-1.5, 15], [1.5, 15]];
const LID = [[1.5, 12.6], [5, 11.6], [10, 8], [14, 4]], KNOB = [[13, 2.4], [19, 2.4], [20, 1.6]];

function frame(th) {
  const s = Math.sin(rad(th)), c = Math.cos(rad(th)), d = [-s * E[0], -s * E[1], c];
  return { d, v: cross(d, U), o: [L * s * E[0], L * s * E[1], H - L * c] };
}
const at = (f, s, r, t) => [0, 1, 2].map((j) => f.o[j] + f.d[j] * s + r * (Math.cos(t) * U[j] + Math.sin(t) * f.v[j]));
const ring = (f, s, r, n = 28) => Array.from({ length: n }, (_, i) => at(f, s, r, (i / n) * Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  const pts = [[0, 0, H + 12]];
  for (const th of [-MAX, MAX, 0]) for (const [s, r] of BOWL.concat(RIM, LID, KNOB)) pts.push(...ring(frame(th), s, r, 8));
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf sil", d: seg(P(0, 0, H), P(0, 0, H + 9)) }, g);
  const top = solid(g);
  put(top, prism(P, front, circ(7, 32), circ(5.8, 32), H + 8, H + 12));
  const chB = mk("path", { class: "nf" }, g);
  const bowl = solid(g), rim = solid(g), lid = solid(g), knob = solid(g);
  const chF = mk("path", { class: "nf" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  const hullOf = (f, prof) => poly(hull(prof.flatMap(([s, r]) => ring(f, s, r).map((q) => P(...q)))));
  const arc = (f, s, r, tc) => open(Array.from({ length: 17 }, (_, i) => P(...at(f, s, r, tc - 1.35 + (i / 16) * 2.7))));

  function draw() {
    const th = sp.x;
    if (Math.abs(th - drawn) < 0.01) return;
    drawn = th;
    const f = frame(th), tc = Math.atan2(dot(f.v, VIEW), dot(U, VIEW));
    bowl.sil.setAttribute("d", hullOf(f, BOWL));
    bowl.cr.setAttribute("d", arc(f, -13, 11, tc));
    rim.sil.setAttribute("d", hullOf(f, RIM));
    lid.sil.setAttribute("d", hullOf(f, LID));
    lid.cr.setAttribute("d", arc(f, 5.5, 10.6, tc));
    knob.sil.setAttribute("d", hullOf(f, KNOB));
    let b = "", fr = "";
    for (let k = 0; k < 3; k++) {
      const t = 0.4 + (k * Math.PI * 2) / 3, s = seg(P(...at(f, 1.5, 15, t)), P(0, 0, H));
      if (Math.cos(t - tc) > 0) fr += s; else b += s;
    }
    chB.setAttribute("d", b);
    chF.setAttribute("d", fr);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const px0 = P(0, 0, H)[0];

  function retarget(p) {
    over = !!p;
    sp.t = p ? clamp((p[0] - px0) / 110, -1, 1) * MAX : REST;
    top.sil.classList.toggle("hi", !over);
    bowl.sil.classList.toggle("hi", over);
    lid.sil.classList.toggle("hi", over);
    rim.sil.classList.toggle("hi", over);
    read.textContent = over ? Math.round(Math.abs(sp.t)) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "thurible",
  means: "A censer on three chains: it swings toward the pointer's side, and the censer goes bright as it swings.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 240], [320, 240], [240, 230], null],
  mount,
});
