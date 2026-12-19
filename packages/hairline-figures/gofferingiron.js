/**
 * Goffering iron: a round foot, a slim stem and a horizontal barrel on top,
 * open at its near end, with the heated poker that sits inside it: a slug, a
 * thin shank and a knob. The pointer slides the poker along the barrel's
 * axis: it draws out toward the pointer, clamped from home to nearly free.
 * At rest it stands a little way out, bright. The slider is how quickly it
 * follows.
 *
 * The pattern: a continuous slide on one spring; the hit is the pointer
 * projected on the barrel's fixed axis, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 40, X0 = -30, X1 = 14, BR = 7.5, REST = 8, MAX = 34;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-16, -16, 0], [16, 16, 0], [X0, 0, BZ + BR], [X1 + MAX + 16, 0, BZ - BR], [X1 + MAX + 16, 0, BZ + BR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(-6, 0, 17), disc(-6, 0, 15), 0, 3));
  put(solid(g), prism(P, front, disc(-6, 0, 7), disc(-6, 0, 5.5), 3, 6));
  put(solid(g), prism(P, front, disc(-6, 0, 2.6), disc(-6, 0, 1.6), 6, BZ - BR + 1));
  // a cylinder lying along x, from xa to xb
  const ringX = (x, r, n = 32) => circ(r, n).map((q) => P(x, q.u, BZ + q.v));
  const tube = (xa, xb, r) => poly(hull(ringX(xa, r).concat(ringX(xb, r))));
  const barrel = solid(g);
  barrel.sil.setAttribute("d", tube(X0, X1, BR));
  barrel.cr.setAttribute("d", poly(ringX(X1, BR - 1.6)));
  barrel.cr.setAttribute("class", "nf lo");
  const pk = mk("g", {}, g);

  const sp = spring(REST);
  const set = (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); };
  set(value);
  let last = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - last) < 0.01) return;
    last = s;
    pk.replaceChildren();
    const e = X1 + s;
    mk("path", { class: "sil hi", d: tube(X1 - 2, e, 4.6) }, pk);
    mk("path", { class: "nf lo", d: poly(ringX(e, 3.2, 24)) }, pk);
    mk("path", { class: "sil", d: tube(e, e + 9, 1.3) }, pk);
    mk("path", { class: "sil", d: tube(e + 9, e + 15, 3) }, pk);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const A = P(X1, 0, BZ), D = P(X1 + 1, 0, BZ), dv = [D[0] - A[0], D[1] - A[1]], dl = dv[0] * dv[0] + dv[1] * dv[1];

  function slide(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    const along = ((p[0] - A[0]) * dv[0] + (p[1] - A[1]) * dv[1]) / dl;
    sp.t = Math.round(clamp(along - 8, 0, MAX));
    read.textContent = Math.round(240 - sp.t * 4) + "°C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const along = ((p[0] - A[0]) * dv[0] + (p[1] - A[1]) * dv[1]) / dl, off = Math.abs((p[0] - A[0]) * dv[1] - (p[1] - A[1]) * dv[0]) / Math.sqrt(dl);
      slide(along > -50 && along < MAX + 40 && off < 50 ? p : null);
    },
    leave: () => slide(null),
  }));
  bag.add(() => svg.replaceChildren());
  slide(null);
  draw();
  return { set, destroy: bag.dispose };
}

hairline({
  name: "gofferingiron",
  means: "A goffering iron on its stand: the heated poker slides out of the barrel toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[302, 190], [262, 176], [240, 168], null],
  mount,
});
