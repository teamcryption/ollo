/**
 * Trim bin: a film editor's trim bin, a deep rounded bin with two uprights
 * carrying a hook rail across its top, film trims hanging from the hooks.
 * The pointer picks a hook along the rail: every hook up to it gets a strip,
 * dropping in staggered from the pointer, and the rest are taken down. At
 * rest three trims hang, the last bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), counted up to the pick.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, STEP = 9, X0 = 12, W = X0 * 2 + (N - 1) * STEP, D = 26, BH = 28, RZ = 82, SW = 3.2, FAV = 2;
const LEN = Array.from({ length: N }, (_, k) => 22 + ((k * 7) % 11) * 1.6);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  const YR = D / 2;
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [-3, YR, RZ + 3], [W + 3, YR, RZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, ...rings(0, 0, W, D, 8, 2), 0, BH));
  const post = (x) => put(solid(g), prism(P, front, ...rings(x - 2, YR - 2, x + 2, YR + 2, 1.6, 0.6), BH, RZ));
  post(4);

  const strips = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g), x = X0 + k * STEP;
    strips.push({ k, x, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), len: tween(k <= FAV ? LEN[k] : 0), last: NaN });
  }
  post(W - 4);
  const rail = solid(g);
  put(rail, prism(P, front, ...rings(-3, YR - 1.4, W + 3, YR + 1.4, 1.2, 0.5), RZ, RZ + 2.8));
  mk("path", { class: "nf lo", d: strips.map((s) => seg(P(s.x, YR, RZ), P(s.x, YR, RZ - 3))).join("") }, rail.g);

  function draw(s, len) {
    if (len === s.last) return;
    s.last = len;
    if (len < 0.6) { s.sil.setAttribute("d", ""); s.cr.setAttribute("d", ""); return; }
    const zt = RZ - 3, zb = zt - len;
    const pts = [[s.x - SW, zt], [s.x + SW, zt], [s.x + SW, zb], [s.x - SW, zb]].map(([x, z]) => P(x, YR, z));
    s.sil.setAttribute("d", poly(fillet(pts, [0.4, 0.4, 1, 1], 3)));
    const fr = [];
    for (let z = zt - 6; z > zb + 2; z -= 6) fr.push(seg(P(s.x - SW + 0.7, YR, z), P(s.x + SW - 0.7, YR, z)));
    s.cr.setAttribute("d", fr.join(""));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const s of strips) { draw(s, tval(s.len, now)); if (!tdone(s.len, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  // the hit: nearest hook by screen x, inside a fixed band from rail to bin
  const hx = strips.map((s) => P(s.x, YR, (RZ + BH) / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    hx.forEach((h, k) => { const d = Math.abs(h[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 14 && Math.abs(hx[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const top = a < 0 ? FAV : a;
    strips.forEach((s, k) => {
      tset(s.len, k <= top ? LEN[k] : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.sil.classList.toggle("hi", k === top);
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " up";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "trimbin",
  means: "A film trim bin: every hook on the rail up to the pointer gets a film strip, dropping in one after another from it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[170, 118], [217, 141], [150, 108], null],
  mount,
});
