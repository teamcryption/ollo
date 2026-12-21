/**
 * Window fitting: a wall with a window opening and a stone sill, a sash
 * frame with a glazing bar standing on the sill, its top leaning out, and a
 * spirit level on the sill. The pointer on the opening tilts the frame up
 * into the opening, where it sets level and flush. At rest the frame leans
 * out and the level is bright. The slider is the rest lean.
 *
 * The pattern: one part turning on a fixed edge; the hit is a fixed outline.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 52, OH = 62, Z0 = 30, Z1 = Z0 + OH, TOP = 108, WW = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lean = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-WW, -8, 0], [W + WW, -8, 0], [W + WW, 2, 0], [-WW, 2, 0], [-WW, -8, TOP], [W + WW, -8, TOP], [W / 2, 40, Z0 + 52], [W / 2, 12, Z0 - 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.7) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // wall: base, two jambs, lintel; painted so no top face shows over the lintel
  box(-WW, -8, W + WW, 2, 0, Z0);
  box(-WW, -8, 0, 2, Z0, Z1);
  box(W, -8, W + WW, 2, Z0, Z1);
  box(-WW, -8, W + WW, 2, Z1, TOP);
  box(-4, 2, W + 4, 11, Z0 - 4, Z0, 1.2, 0.6);
  const fr = solid(g), glass = mk("path", { class: "nf lo" }, g), bar = mk("path", { class: "nf lo" }, g);
  const level = box(W * 0.3, 4.5, W * 0.7, 8.5, Z0, Z0 + 3.5, 1.2, 0.5);
  const bub = flatDot(g, C, 1.3, "dot");
  place(bub, P(W / 2, 6.5, Z0 + 3.5));

  const sash = rrect(1.5, 1.5, W - 1.5, OH - 1.5, 3, 4), cre = rrect(2.8, 2.8, W - 2.8, OH - 2.8, 1.8, 4), pane = rrect(7, 7, W - 7, OH - 7, 1.5, 4);
  const ang = tween(rad(lean));
  let last = NaN;
  function draw(L) {
    if (L === last) return;
    last = L;
    const c = Math.cos(L), s = Math.sin(L);
    const wp = (u, y, v) => P(u, 2 + (y - 2) * c + v * s, Z0 + v * c - (y - 2) * s);
    const f = sash.map((q) => wp(q.u, 2, q.v)), b = sash.map((q) => wp(q.u, -2.5, q.v));
    fr.sil.setAttribute("d", poly(hull(f.concat(b))));
    fr.cr.setAttribute("d", poly(cre.map((q) => wp(q.u, 2, q.v))));
    glass.setAttribute("d", poly(pane.map((q) => wp(q.u, 2, q.v))));
    bar.setAttribute("d", seg(wp(W / 2 - 1.5, 2, 7), wp(W / 2 - 1.5, 2, OH - 7)) + seg(wp(W / 2 + 1.5, 2, 7), wp(W / 2 + 1.5, 2, OH - 7)));
  }
  const B = register(stage, (_dt, now) => { draw(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  const out = hull([[0, 2, Z0], [W, 2, Z0], [0, 2, Z1], [W, 2, Z1], [0, 40, Z0 + 52], [W, 40, Z0 + 52]].map((p) => P(...p)));
  function inside([x, y]) {
    let s = 0;
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length], cr = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (cr !== 0) { if (s && Math.sign(cr) !== s) return false; s = Math.sign(cr); }
    }
    return true;
  }
  let on = null;
  function setOn(o) {
    if (o === on) return;
    on = o;
    tset(ang, o ? 0 : rad(lean), performance.now(), 0);
    fr.sil.classList.toggle("hi", o);
    level.sil.classList.toggle("hi", !o);
    bub.setAttribute("class", o ? "dot off" : "dot");
    read.textContent = o ? "0°" : "rest";
    B.wake();
  }
  setOn(false);
  bag.add(pointer(stage, { move: (p) => setOn(inside(p)), leave: () => setOn(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lean = v; if (!on) tset(ang, rad(lean), performance.now(), 0); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "windowfitting",
  means: "A sash frame leaning out of a wall opening: the pointer tilts it up into the opening, where it sits level and flush.",
  rules: [1, 4, 5, 8],
  range: [10, 22, 34],
  tour: [[163, 131], [160, 179], [185, 160], null],
  mount,
});
