/**
 * Reception desk: a round island of floor with a curved, fluted counter,
 * a screen of tall fins behind it, two armchairs and a plant before it. The
 * pointer opens the counter: the front parts in the middle and its halves
 * roll round on their curve, to bare the desk inside, its screen and its drawers, which slide out.
 * At rest the front stands a little apart, its top bright. The slider is how
 * quickly the halves follow.
 *
 * The pattern: one opening on a spring, read as the angle round the counter
 * on the floor's plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, mk, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj,
  disposer, pointer, put, register, solid,
} = HL;

const R = 70, CX = -8, CY = -8, SPAN = 55, REST = 5, MAX = 38, MID = 45, TOP = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const ext = circ(R, 24).flatMap((q) => [[q.u, q.v, -4], [q.u, q.v, 0]]);
  fit(C, [...ext, [-44, -44, 66]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const can = (p, x, y, r, z0, z1, b = 0.9, n = 36) => { const s = solid(p), q = (k) => circ(k, n).map((c) => ({ ...c, u: c.u + x, v: c.v + y })); put(s, prism(P, front, q(r), q(r - b), z0, z1)); return s; };
  // a piece of a ring, between two angles on the side that faces the viewer
  const pol = (r, a, z) => P(CX + r * Math.cos(rad(a)), CY + r * Math.sin(rad(a)), z);
  const arc = (r, a, b, z, n = 26) => Array.from({ length: n + 1 }, (_, i) => pol(r, a + ((b - a) * i) / n, z));
  const sector = (r0, r1, a0, a1, z0, z1) => ({
    sil: poly([...arc(r0, a1, a0, z1), ...(a0 > MID ? [pol(r0, a0, z0)] : [pol(r1, a0, z1)]), ...arc(r1, a0, a1, z0), ...(a1 < MID ? [pol(r0, a1, z0)] : [pol(r1, a1, z1)])]),
    crease: open([...(a0 > MID ? [pol(r0 + 0.8, a0 + 0.8, z1)] : []), ...arc(r1 - 0.9, a0 + 0.8, a1 - 0.8, z1), ...(a1 < MID ? [pol(r0 + 0.8, a1 - 0.8, z1)] : [])]),
  });

  put(solid(g), prism(P, front, circ(R, 96), circ(R - 1.6, 96), -4, 0));
  line(g, poly(circ(R - 8, 96).map((q) => P(q.u, q.v, 0))));

  // the screen wall: tall fins standing along the far curve, highest in the middle
  const fins = [];
  for (let k = 0; k < 17; k++) fins.push({ a: 140 + k * 10.6, h: 62 - 0.36 * Math.abs(k - 8) ** 2 });
  fins.map((f) => ({ ...f, x: 60 * Math.cos(rad(f.a)), y: 60 * Math.sin(rad(f.a)) })).sort((p, q) => p.x + p.y - q.x - q.y).forEach((f) => {
    const c = Math.cos(rad(f.a)), s = Math.sin(rad(f.a));
    const T = (q) => ({ u: f.x + q.u * c - q.v * s, v: f.y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c });
    put(solid(g), prism(P, front, rrect(-4.5, -1.8, 4.5, 1.8, 1.2, 4).map(T), rrect(-3.7, -1, 3.7, 1, 0.6, 4).map(T), 0, f.h));
  });

  // behind the counter: a chair, then the desk with its drawers and a screen
  can(g, -24, -24, 7, 0, 1.5); can(g, -24, -24, 1.4, 1.5, 13, 0.5); can(g, -24, -24, 8, 13, 16, 1.1);
  line(g, poly(fillet([[-33, -20, 19], [-20, -33, 19], [-20, -33, 37], [-33, -20, 37]].map((c) => P(...c)), [3, 3, 5, 5])), "sil");
  put(solid(g), sector(18, 36, -14, 104, 0, 19));
  let d = "";
  for (const a of [4, 24, 48, 68]) d += poly([...arc(36, a, a + 17, 4, 6), ...arc(36, a + 17, a, 15, 6)]);
  line(g, d);
  const drawers = [4, 24, 48, 68].map((a) => ({ a, s: solid(g), pull: line(g, "") }));
  {
    const m = (t, w, z) => { const a = rad(t); return P(CX + 22 * Math.cos(a) - w * Math.sin(a), CY + 22 * Math.sin(a) + w * Math.cos(a), z); };
    line(g, poly(hull([...circ(5, 24).map((q) => P(CX + 16 + q.u, CY + 16 + q.v, 19)), ...circ(5, 24).map((q) => P(CX + 16 + q.u, CY + 16 + q.v, 20))])), "sil");
    line(g, poly([m(45, -1.2, 20), m(45, 1.2, 20), m(45, 1.2, 27), m(45, -1.2, 27)]), "sil");
    line(g, poly(fillet([m(45, -12, 25), m(45, 12, 25), m(45, 12, 41), m(45, -12, 41)], [1.5, 1.5, 1.5, 1.5])), "sil");
  }

  const halves = [1, -1].map((s) => ({ s, base: solid(g), flutes: line(g, ""), top: solid(g) }));
  const tail = mk("g", {}, g);

  // two armchairs turned to the room, and a plant in a round pot
  const chair = (x, y, turn) => {
    const b = (u0, v0, u1, v1, z0, z1, r) => (turn ? box(tail, x + v0, y + u0, x + v1, y + u1, z0, z1, r, 1.1) : box(tail, x + u0, y + v0, x + u1, y + v1, z0, z1, r, 1.1));
    b(-10, -10, 10, 10, 2, 9, 3); b(-10, -10, -5, 10, 9, 22, 2.4);
    const arms = [() => b(-5, -10, 10, -6, 9, 15, 1.9), () => b(-5, -6, 10, 6, 9, 11.5, 2), () => b(-5, 6, 10, 10, 9, 15, 1.9)];
    arms.forEach((f) => f());
  };
  chair(55, 3, 1); chair(3, 55, 0);
  const lx = 46, ly = 46;
  can(tail, lx, ly, 7.5, 0, 1.5); can(tail, lx, ly, 1.4, 1.5, 9, 0.5); can(tail, lx, ly, 9, 9, 11, 1);
  for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.4, b = P(lx, ly, 11), t = [b[0] + 21 * Math.sin(a), b[1] - 24 * Math.cos(a)], n = [Math.cos(a) * 3.4, Math.sin(a) * 3.4], m = [(b[0] + t[0]) / 2, (b[1] + t[1]) / 2]; line(tail, poly(fillet([b, [m[0] + n[0], m[1] + n[1]], t, [m[0] - n[0], m[1] - n[1]]], [0.5, 5, 0.8, 5])), ""); }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw(o) {
    if (Math.abs(o - drawn) < 0.02) return;
    drawn = o;
    for (const h of halves) {
      const a0 = h.s > 0 ? MID + o : MID - o - SPAN, a1 = a0 + SPAN;
      put(h.base, sector(40, 47, a0, a1, 0, TOP - 3));
      put(h.top, sector(38, 49.5, a0 - (h.s < 0 ? 1.5 : 0), a1 + (h.s > 0 ? 1.5 : 0), TOP - 3, TOP));
      let f = "";
      for (let i = 1; i < 12; i++) { const a = a0 + (SPAN * i) / 12; if (Math.abs(a - MID) < 84) f += seg(pol(47, a, 3), pol(47, a, TOP - 3)); }
      h.flutes.setAttribute("d", f);
    }
    // the drawers slide out as the front opens
    for (const w of drawers) {
      const out = 36 + clamp(o - 4, 0, 40) * 0.32, s = sector(30, out, w.a + 1, w.a + 16, 4, 15);
      put(w.s, s);
      w.pull.setAttribute("d", seg(pol(out, w.a + 6, 12), pol(out, w.a + 11, 12)));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), a = (Math.atan2(y - CY, x - CX) * 180) / Math.PI;
      const off = Math.abs(((a - MID + 540) % 360) - 180);
      sp.t = clamp(off * 0.7, 0, MAX);
    } else sp.t = REST;
    for (const h of halves) h.top.sil.classList.add("hi");
    read.textContent = p ? Math.round(sp.t * 2) + "°" : "rest";
    B.wake();
  }
  draw(REST); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "reception",
  means: "A curved reception counter before a screen of fins: its front parts under the pointer and rolls round to bare the desk inside.",
  rules: [1, 3, 5, 9],
  range: [0.5, 1, 1.6],
  tour: [[150, 250], [109, 235], [290, 245], null],
  mount,
});
