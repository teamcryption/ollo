/**
 * Ionic column: a stepped foot, a moulded base, four fluted drums and a scroll
 * capital under its abacus. The pointer picks a drum by height: the stack comes
 * apart round it, widest at the drum touched, and the dowels that pin the drums
 * show in the gaps. At rest the joints stand a little open, one drum bright.
 * The slider is how far the drums part.
 *
 * The pattern: one of many in a single stack (riffle, stood on end); the hit is
 * read against the drums' rest heights, which never move.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, R = 16, DH = 15, Z0 = 16, FL = 20, FAV = 2;
const REST = [1, 3, 7, 3, 1];           // the five joints: under each drum, and under the capital
const FALL = [1, 0.4, 0.16, 0.08, 0.05];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, 1.88);
  fit(C, [[-33, 33, 0], [33, -33, 0], [33, 33, 0], [-18, -14, Z0 + N * DH + 18 + 48], [18, 16, Z0 + N * DH + 18 + 20]], 200, 165);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the foot: two square steps, then plinth, torus and its upper ring
  const box = (h, r, b, z0, z1) => { const [a, i] = rings(-h, -h, h, h, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(33, 2.5, 1.4, 0, 4);
  box(26, 2, 1.2, 4, 8);
  const disc = (r, z0, z1) => put(solid(g), prism(P, front, circ(r, 64), circ(r - 1.2, 64), z0, z1));
  disc(21.5, 8, 12);
  disc(18.5, 12, Z0);

  // a drum's plan: a circle bitten by twenty flutes
  const plan = (r, d) => circ(r, FL * 6).map((q, i) => { const s = r - d * Math.sin(((i % 6) / 6) * Math.PI); return { ...q, u: q.nu * s, v: q.nv * s }; });
  const drums = [];
  for (let k = 0; k < N; k++) {
    const el = solid(g), r = R - k * 0.5;
    const fl = mk("path", { class: "nf lo" }, el.g), pin = solid(el.g);
    const ring = plan(r, 1.5);
    drums.push({ el, fl, pin, ring, ar: ring.filter((q, i) => i % 6 === 0 && q.nu + q.nv > 0.25) });
  }
  // the capital: two scrolls on a cushion, and the abacus over them
  const cap = mk("g", {}, g);
  const neck = solid(cap), scrolls = [mk("path", { class: "sil" }, cap), null];
  const cush = mk("path", { class: "fo" }, cap);
  scrolls[1] = mk("path", { class: "sil" }, cap);
  const face = mk("path", { class: "fo" }, cap), curl = mk("path", { class: "nf sil" }, cap), lip = mk("path", { class: "nf lo" }, cap), aba = solid(cap);
  const AB = rings(-18, -15, 18, 15, 1.4, 1.1), VX = 16, VR = 7.6, YF = 14;

  function drawCap(z) {
    const zc = z + 6.5, ball = (x, y, r) => circ(r, 36).map((q) => P(x + q.u, y, zc + q.v));
    put(neck, prism(P, front, circ(R - 1, 48), null, z, z + 4));
    [-VX, VX].forEach((x, i) => scrolls[i].setAttribute("d", poly(hull(ball(x, -YF, VR).concat(ball(x, YF, VR))))));
    const cu = (y) => rrect(-VX, zc - 2, VX, zc + VR, 0.5, 2).map((q) => P(q.u, y, q.v));
    cush.setAttribute("d", poly(hull(cu(-YF).concat(cu(YF)))));
    face.setAttribute("d", poly(cu(YF)));
    const spiral = (s) => {
      const pts = [P(0, YF, zc + VR - 2)];
      for (let i = 0; i <= 64; i++) {
        const a = Math.PI / 2 + s * (i / 64) * Math.PI * 4.5, r = (VR - 1.8) * (1 - i / 64) + 1.1;
        pts.push(P(s * -VX + r * Math.cos(a), YF, zc + r * Math.sin(a)));
      }
      return open(pts);
    };
    curl.setAttribute("d", spiral(1) + spiral(-1) + seg(P(-VX + VR - 0.8, YF, zc - 2), P(VX - VR + 0.8, YF, zc - 2)));
    lip.setAttribute("d", seg(P(VX + VR * 0.95, -5, zc + 2.4), P(VX + VR * 0.95, 5, zc + 2.4)));
    put(aba, prism(P, front, AB[0], AB[1], zc + VR, zc + VR + 4));
  }

  const js = REST.map((v) => tween(v));
  let last = "";
  function draw(now) {
    const j = js.map((t) => tval(t, now)), key = j.map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    let z = Z0;
    drums.forEach((d, k) => {
      z += j[k];
      put(d.el, prism(P, front, d.ring, d.ring, z, z + DH));
      d.fl.setAttribute("d", d.ar.map((q) => seg(P(q.u, q.v, z + 0.6), P(q.u, q.v, z + DH - 0.6))).join(""));
      put(d.pin, prism(P, front, circ(3.4, 20), null, z + DH, z + DH + Math.min(5, j[k + 1])));
      z += DH;
    });
    drawCap(z + j[N]);
  }
  const B = register(stage, (_dt, now) => { draw(now); return js.some((t) => !tdone(t, now)); });
  bag.add(B.unregister);

  // the hit: the nearest drum by its rest height on the column's axis
  const mids = drums.map((_, k) => P(0, 0, Z0 + REST.slice(0, k + 1).reduce((a, b) => a + b, 0) + (k + 0.5) * DH)[1]);
  function hit([sx, sy]) {
    if (Math.abs(sx - P(0, 0, 0)[0]) > 85 || sy < 8 || sy > 312) return -1;
    let b = 0;
    mids.forEach((m, k) => { if (Math.abs(m - sy) < Math.abs(mids[b] - sy)) b = k; });
    return b;
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now();
    act = a;
    js.forEach((t, i) => {
      const d = i <= a ? a - i : i - a - 1;
      tset(t, a < 0 ? REST[i] : gap * FALL[d], now, a < 0 ? 0 : d * 45);
    });
    drums.forEach((d, k) => d.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    read.textContent = a < 0 ? "rest" : `drum ${a + 1}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "ioniccolumn",
  means: "An Ionic column: the stack of fluted drums comes apart round the drum under the pointer, under its scroll capital.",
  rules: [1, 2, 3, 5],
  range: [8, 15, 19],
  tour: [[200, 190], [200, 130], [200, 90], null],
  mount,
});
