/**
 * Topping tool: an overstitch wheel, a pointed toothed cutter in a fork on a
 * short shank and a round handle, standing on a strip of leather. Each tooth
 * leaves a mark along the strip. The pointer is where the wheel should go: it
 * rolls there one tooth at a time, the cutter turning as it goes, and every
 * mark it has passed fills in. At rest it stands nine teeth in, bright.
 * The slider is how far across the strip the pointer is caught.
 *
 * The pattern: a discrete choice along one row (riffle), drawn as a roll; the
 * hit is on the leather's top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, unproj, tset, tval, tween, tdone,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 9, NT = 16, W = 1.4, X0 = -42, PITCH = (2 * Math.PI * R) / NT, NM = 24, REST = 9, HZ = 2 * R + 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-52, -14, -3], [52, 14, -3], [52, -14, -3], [-52, 14, -3], [X0, 0, HZ], [X0 + NM * PITCH, 0, HZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [lr, li] = rings(-52, -14, 52, 14, 5, 1.6);
  put(solid(g), prism(P, front, lr, li, -3, 0));
  const dots = [];
  for (let n = 0; n <= NM; n++) { const d = flatDot(g, C, 0.8, "dot off"); place(d, P(X0 + n * PITCH, 0, 0)); dots.push(d); }

  const armFar = mk("path", { class: "nf sil" }, g);
  const wFar = mk("path", { class: "sil" }, g), wNear = mk("path", { class: "sil hi" }, g), hub = mk("path", { class: "nf lo" }, g);
  const armNear = mk("path", { class: "nf sil" }, g);
  const shank = solid(g), handle = solid(g);
  const wx = tween(X0 + REST * PITCH);
  let last = NaN;

  function gear(y, rot, x) {
    const pts = [];
    for (let i = 0; i < NT * 2; i++) {
      const a = rot + (i * Math.PI) / NT, r = i % 2 ? R - 2 : R;
      pts.push(P(x + r * Math.cos(a), y, R + r * Math.sin(a)));
    }
    return poly(pts);
  }
  function arm(x, y) { return poly([P(x - 0.8, y, R), P(x - 0.8, y, 2 * R + 3), P(x + 0.8, y, 2 * R + 3), P(x + 0.8, y, R)]); }

  function draw(x) {
    if (x === last) return;
    last = x;
    const rot = (x - X0) / R, n = Math.round((x - X0) / PITCH - 0.3);
    armFar.setAttribute("d", arm(x, -W - 1.2));
    wFar.setAttribute("d", gear(-W, rot, x));
    wNear.setAttribute("d", gear(W, rot, x));
    const h = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; h.push(P(x + 2 * Math.cos(a), W, R + 2 * Math.sin(a))); }
    hub.setAttribute("d", poly(h));
    armNear.setAttribute("d", arm(x, W + 1.2));
    const [sr, si] = rings(x - 1.6, -W - 2, x + 1.6, W + 2, 1.2, 0.5);
    put(shank, prism(P, front, sr, si, 2 * R + 2, 2 * R + 7));
    const [hr, hi] = rings(x - 4, -4, x + 4, 4, 4, 1.2);
    put(handle, prism(P, front, hr, hi, 2 * R + 7, HZ));
    dots.forEach((d, k) => d.setAttribute("class", k <= n ? "dot m" : "dot off"));
  }

  const B = register(stage, (_dt, now) => { draw(tval(wx, now)); return !tdone(wx, now); });
  bag.add(B.unregister);

  let act = -2;
  function setActive(n) {
    if (n === act) return;
    act = n;
    tset(wx, X0 + (n < 0 ? REST : n) * PITCH, performance.now(), 0);
    read.textContent = n < 0 ? "rest" : `${n} teeth`;
    B.wake();
  }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (Math.abs(y) > reach || x < -58 || x > 58) return -1;
    return clamp(Math.round((x - X0) / PITCH), 0, NM);
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "toppingtool",
  means: "A wheel topping tool on leather: the toothed cutter rolls toward the pointer one tooth at a time, marking as it goes.",
  rules: [1, 3, 5, 8],
  range: [10, 24, 40],
  tour: [[163, 181], [255, 227], [218, 208], null],
  mount,
});
