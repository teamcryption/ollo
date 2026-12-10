/**
 * Pompier ladder: a scaling ladder, one pole with rungs through it and a long
 * hook on top, stood at the foot of a wall under a window sill. The pointer
 * nearer the wall swings the ladder up on its foot until the hook reaches out
 * over the sill, on a spring. At rest it leans back, the sill bright. The
 * read-out is the swing in degrees.
 *
 * The pattern: a continuous swing (a spring on an angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FY = 44, LEN = 66, HOOK = 12, DROP = 8, ZS = 56, REST = -6, MAX = 33;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function disk(P, c, d, r, n = 12) {
  d = nrm(d); const u = nrm(crs(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = crs(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r;
    return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]); });
}
const rod = (P, a, b, r) => poly(hull(disk(P, a, sub(b, a), r).concat(disk(P, b, sub(b, a), r))));
const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  const ext = [[-34, -10, 0], [34, 0, 0], [-34, -10, 92], [34, 0, 92], [-8, FY + 6, 0], [8, FY + 6, LEN + 6]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [wr, wi] = rings(-34, -10, 34, 0, 3, 1.4);
  put(solid(g), prism(P, front, wr, wi, 0, 92));
  // the window on the wall's face, and its sill standing out from it
  const win = [[-12, ZS], [12, ZS], [12, ZS + 26], [-12, ZS + 26]].map(([x, z]) => P(x, 0.1, z));
  mk("path", { class: "nf lo", d: poly(win) }, g);
  mk("path", { class: "nf lo", d: poly([[-9, ZS + 3], [9, ZS + 3], [9, ZS + 23], [-9, ZS + 23]].map(([x, z]) => P(x, 0.1, z))) }, g);
  const [sr, si] = rings(-15, -1, 15, 5, 1.2, 0.6);
  const sill = solid(g);
  put(sill, prism(P, front, sr, si, ZS - 3, ZS));
  const [fr, fi] = rings(-6, FY - 4, 6, FY + 4, 2, 0.8);
  put(solid(g), prism(P, front, fr, fi, 0, 1.5));
  const lad = mk("g", {}, g);
  const rungs = mk("path", { class: "sil" }, lad), pole = mk("path", { class: "sil" }, lad), hook = mk("path", { class: "sil" }, lad);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const a = (sp.x * Math.PI) / 180, ax = [0, -Math.sin(a), Math.cos(a)], out = [0, -Math.cos(a), -Math.sin(a)];
    const foot = [0, FY, 1.5], top = add(foot, ax, LEN);
    pole.setAttribute("d", rod(P, foot, top, 1.8));
    let d = "";
    for (let s = 8; s < LEN - 4; s += 8) { const c = add(foot, ax, s); d += rod(P, [-8, c[1], c[2]], [8, c[1], c[2]], 0.9); }
    rungs.setAttribute("d", d);
    const h1 = add(top, out, HOOK), h2 = add(h1, ax, -DROP);
    hook.setAttribute("d", rod(P, add(top, ax, -2), top, 2.2) + rod(P, top, h1, 1.6) + rod(P, h1, h2, 1.4));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function set(on, deg) {
    sp.t = on ? deg : REST;
    sill.sil.classList.toggle("hi", !on);
    hook.classList.toggle("hi", !!on);
    read.textContent = on ? `${Math.round(deg)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x) > 60 || y > FY + 40) return set(false);
      set(true, Math.round(clamp(((FY - y) / FY) * MAX, -12, MAX)));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pompierladder",
  means: "A pompier ladder at a wall: it swings up on its foot until the hook reaches over the window sill; the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[210, 252], [175, 230], [190, 275], null],
  mount,
});
