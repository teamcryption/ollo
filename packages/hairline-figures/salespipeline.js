/**
 * Sales pipeline: three open vats on one slab, large to small, joined by
 * ducts with a valve wheel on each, and deal balls bobbing in every vat. The
 * pointer picks a vat by where it stands: its deals rise out of the rim in a
 * column, the vats beside it lift theirs a little, staggered from it. At
 * rest the small last vat holds its deals high, bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the vat
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = [16, 13, 10], H = [42, 36, 30], CX = [0, 52, 92], NB = [5, 4, 3], DEALS = [24, 11, 5];
const BR = 3.4, FAV = 2, REST = [[1, 0, 2, 0.5, 1.5], [0.5, 1.5, 0, 1], [6, 11, 16]];
const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-22, -22, -4], [108, 18, -4], [-22, 22, -4], [108, -16, -4], [0, 0, H[0] + 42], [92, 0, H[2] + 34], [52, 0, H[1] + 34]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-23, -22, 108, 20, 14, 1.4);
  put(solid(g), prism(P, front, br, bi, -4, 0));

  const vats = [];
  for (let k = 0; k < 3; k++) {
    if (k > 0) {
      // the duct from the previous vat, and its valve wheel
      const x0 = CX[k - 1] + R[k - 1] - 1, x1 = CX[k] - R[k] + 1, xm = (x0 + x1) / 2;
      const [dr, di] = rings(x0, -3, x1, 3, 2.8, 0.8);
      put(solid(g), prism(P, front, dr, di, 7, 13));
      put(solid(g), prism(P, front, disc(xm, 0, 0.9, 16), null, 13, 19));
      const wheel = disc(xm, 0, 4.2, 32), [wi] = [disc(xm, 0, 3.2, 32)];
      put(solid(g), prism(P, front, wheel, wi, 19, 20.6));
    }
    const ring = disc(CX[k], 0, R[k], 64), inner = disc(CX[k], 0, R[k] - 1.4, 64);
    const body = solid(g);
    put(body, prism(P, front, ring, null, 0, H[k]));
    mk("path", { class: "nf lo", d: poly(ringAt(P, inner, H[k])) }, body.g);
    const balls = [];
    for (let j = 0; j < NB[k]; j++) {
      const a = j * 2.4 + k, rr = k === FAV ? 0 : (R[k] - BR - 2) * (j % 2 ? 0.75 : 0.35);
      balls.push({ x: CX[k] + rr * Math.cos(a), y: rr * Math.sin(a), el: mk("path", {}, g), z: tween(REST[k][j]), j, last: NaN });
    }
    balls.sort((p, q) => p.x + p.y - (q.x + q.y));
    for (const b of balls) g.appendChild(b.el);
    // the front wall, over the deals that sit low in the vat
    const fr = run(ring, front);
    const wall = mk("path", { class: "sil", d: poly(ringAt(P, fr, H[k]).concat(ringAt(P, fr, 0).reverse())) }, g);
    vats.push({ k, body, wall, balls });
  }

  function draw(b, z) {
    if (z === b.last) return;
    b.last = z;
    const [sx, sy] = P(b.x, b.y, z);
    const r = BR * C.S, pts = [];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; pts.push([sx + r * Math.cos(a), sy + r * Math.sin(a)]); }
    b.el.setAttribute("d", poly(pts));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    vats.forEach((v) => v.balls.forEach((b) => { draw(b, H[v.k] + tval(b.z, now)); if (!tdone(b.z, now)) moving = true; }));
    return moving;
  });
  bag.add(B.unregister);

  const mids = CX.map((x, k) => P(x, 0, H[k] / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < R[best] * 2.6 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    vats.forEach((v) => {
      const d = Math.abs(v.k - a);
      v.balls.forEach((b, i) => {
        const z = a < 0 ? REST[v.k][b.j] : d === 0 ? 6 + i * 7.5 : d === 1 ? 2.5 + (i % 2) * 2 : 0.5;
        tset(b.z, z, now, (from < 0 ? 0 : Math.abs(v.k - from) * stag) + (d === 0 ? i * 25 : 0));
      });
      const on = v.k === (a < 0 ? FAV : a);
      v.body.sil.classList.toggle("hi", on); v.wall.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : DEALS[a] + " deals";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "salespipeline",
  means: "Three vats joined by ducts: the deals in the vat under the pointer rise out of its rim, the next vats lift theirs a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[125, 125], [218, 167], [277, 205], null],
  mount,
});
