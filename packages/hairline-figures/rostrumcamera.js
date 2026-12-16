/**
 * Rostrum camera: a copy board with the artwork marked on it, a tall column at
 * its back, and a carriage on the column holding an arm and a camera that
 * looks straight down. The pointer's height sets where the carriage rides: up
 * the frame it climbs, down the frame it sinks toward the board. At rest it
 * hangs part way, the camera body bright.
 *
 * The pattern: one continuous aim (a spring on the carriage height); the hit is
 * the box of every pose, fixed at mount.
 */
const { Cam, fit, proj, rrect, circ, hull, poly, open, clamp, lerp, spring, stepS, flatDot, place, disposer, mk, pointer, register } = HL;
const V = [0.61, 0.61, 0.5], R = Math.PI / 180;
const box = (u0, v0, u1, v1, r, b) => [rrect(u0, v0, u1, v1, r, 4), b ? rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b), 4) : null];
const disc = (cu, cv, r, b, n = 24) => [r, r - b].map((q, i) => (i && !b ? null : circ(q, n).map((s) => ({ ...s, u: s.u + cu, v: s.v + cv }))));
const ID = () => (u, v, w) => [u, v, w];
const dv = (p) => p[0] * V[0] + p[1] * V[1] + p[2] * V[2];
const mean = (q) => [0, 1, 2].map((j) => q.reduce((s, p) => s + p[j], 0) / q.length);

function figure(S) {
  return function mount({ stage, svg, read }, value) {
    const bag = disposer(), C = Cam(45, 0.5, S.S);
    let amp = value;
    const wpts = (p, a) => { if (p.line) return p.line(a).flat(); const f = p.xf(a); return [p.z0, p.z1].flatMap((z, i) => (i && p.top ? p.top : p.ring)[0].map((q) => f(q.u, q.v, z))); };
    let ext = [];
    for (let i = 0; i <= 12; i++) for (const p of S.parts) ext = ext.concat(wpts(p, lerp(S.lo, S.hi, i / 12)));
    fit(C, ext, 200, 166);
    const P = proj(C), g = mk("g", {}, svg);
    const els = S.parts.map((p) => {
      const gg = mk("g", {}, g), dots = typeof p.dots === "function" ? p.dots : () => p.dots || [];
      const e = { p, gg, dots, k: 0, sil: mk("path", { class: p.line ? p.cls : "sil" }, gg), cr: mk("path", { class: "lo nf" }, gg) };
      e.dd = dots(S.rest).map((d) => flatDot(gg, C, d[3], d[4]));
      if (p.hi) e.sil.classList.add("hi");
      return e;
    });
    let order = "";
    function draw(a) {
      for (const e of els) {
        const p = e.p;
        if (p.vis && !p.vis(a)) { e.sil.setAttribute("d", ""); e.cr.setAttribute("d", ""); continue; }
        e.dots(a).forEach((d, i) => place(e.dd[i], P(d[0], d[1], d[2])));
        if (p.line) { const L = p.line(a); e.sil.setAttribute("d", L.map((l) => open(l.map((q) => P(...q)))).join("")); e.k = p.key ?? dv(mean(L.flat())); continue; }
        const f = p.xf(a), top = p.top || p.ring, Q = (z) => (q) => P(...f(q.u, q.v, z));
        e.sil.setAttribute("d", poly(hull(p.ring[0].map(Q(p.z0)).concat(top[0].map(Q(p.z1))))));
        const A = f(0, 0, p.z0), B = f(0, 0, p.z1), up = dv([B[0] - A[0], B[1] - A[1], B[2] - A[2]]) > 0, cr = up ? top[1] : p.ring[1];
        e.cr.setAttribute("d", cr ? poly(cr.map(Q(up ? p.z1 : p.z0))) : "");
        e.k = p.key ?? dv(f(0, 0, (p.z0 + p.z1) / 2));
      }
      if (!S.sort) return;
      // depth order changes as the parts turn: move the groups, never redraw them
      const s = [...els].sort((x, y) => x.k - y.k), o = s.map((e) => els.indexOf(e)).join();
      if (o !== order) { order = o; for (const e of s) g.append(e.gg); }
    }
    const sp = spring(S.rest);
    const val = (t) => clamp(S.rest + (t - S.rest) * amp, S.lo, S.hi);
    let drawn = val(sp.x);
    draw(drawn);
    const B = register(stage, (dt) => { const m = stepS(sp, dt), a = val(sp.x); if (a !== drawn) { drawn = a; draw(a); } return m; });
    bag.add(B.unregister);
    // the hit is the box of every pose, fixed at mount: it never moves with the parts
    const E = ext.map((q) => P(...q)), xs = E.map((q) => q[0]), ys = E.map((q) => q[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const hw = (Math.max(...xs) - Math.min(...xs)) / 2 + 10, hh = (Math.max(...ys) - Math.min(...ys)) / 2 + 10;
    function aim(p) {
      const u = p ? (p[0] - cx) / hw : 9, v = p ? (p[1] - cy) / hh : 9, on = Math.abs(u) <= 1 && Math.abs(v) <= 1;
      sp.t = on ? S.aim(u, v) : S.rest;
      read.textContent = on ? S.word(val(sp.t)) : "rest";
      B.wake();
    }
    bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
    bag.add(() => svg.replaceChildren());
    read.textContent = "rest";
    return { set: (v) => { amp = v; drawn = NaN; B.wake(); }, destroy: bag.dispose };
  };
}
const lift = (a) => (u, v, w) => [u, v, w + a];
const SPEC = { S: 2.15, rest: 58, lo: 26, hi: 86, sort: false,
  aim: (u, v) => lerp(86, 26, clamp((v + 1) / 2, 0, 1)),
  word: (a) => Math.round(a) + "cm",
  parts: [
    { ring: box(-40, -30, 34, 30, 4, 1.4), z0: 0, z1: 5, xf: ID },
    { line: () => [[[-12, -17, 5], [18, -17, 5], [18, 17, 5], [-12, 17, 5], [-12, -17, 5]]], cls: "lo nf" },
    { ring: box(-31, -4, -23, 4, 2.5, 1), z0: 5, z1: 116, xf: ID },
    { ring: box(-35, -8, -19, 8, 3, 1.2), z0: 0, z1: 16, xf: lift },
    { ring: disc(3, 0, 5, 1.2, 24), z0: -18, z1: -8, xf: lift },
    { ring: box(-7, -8, 13, 8, 3, 1.2), z0: -9, z1: 6, xf: lift, hi: true },
    { ring: box(-19, -3, 6, 3, 1.5, 0.8), z0: 6, z1: 12, xf: lift },
  ] };

hairline({
  name: "rostrumcamera",
  means: "A rostrum camera over its copy board: the pointer's height sets where the carriage slides on the column, camera aimed down.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[209, 146], [180, 70], [211, 250], null],
  mount: figure(SPEC),
});
