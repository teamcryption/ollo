/**
 * Hectograph: a shallow tray of gelatin with a sheet laid on its face, the
 * master's ink under it. The pointer is the hand peeling the copy: the nearer
 * it comes along the tray, the further the sheet curls up off the gelatin
 * from its free end, and the copy count ticks up. At rest one corner of the
 * sheet is just lifting, bright. The slider is how far the sheet can curl.
 *
 * The pattern: a continuous pull on a spring; the hit is the pointer on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -34, L = 66, W = 21, TZ = 8, REST = 0.36, MAXA = 150;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let curl = value, over = false;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-44, -30, 0], [44, 30, 0], [44, -30, 0], [-44, 30, 0], [-10, 0, 46], [10, 0, 46]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the tray, the gelatin's face a little below its rim, and the master's ink as dim strokes
  const [o, i] = rings(-44, -30, 44, 30, 7, 1.4);
  put(solid(g), prism(P, front, o, i, 0, TZ + 2));
  const [go] = rings(-40, -26, 40, 26, 5, 1);
  mk("path", { class: "nf lo", d: poly(go.map((q) => P(q.u, q.v, TZ))) }, g);
  let ink = "";
  for (let k = 0; k < 5; k++) ink += seg(P(-22, -12 + k * 6, TZ), P(-22 + [34, 26, 38, 20, 30][k], -12 + k * 6, TZ));
  mk("path", { class: "nf lo", d: ink }, g);
  const sheet = mk("path", { class: "sil" }, g), fold = mk("path", { class: "nf lo" }, g);

  const t = spring(REST);
  let last = "";
  /** The sheet's profile in x–z: flat from the hinge, then an arc that curls back. */
  function profile(u) {
    const s0 = L * (1 - 0.7 * u), a = rad(MAXA * u * curl), pts = [];
    let x = X0, z = TZ + 0.4, ang = 0;
    for (let s = 0; s <= L + 0.01; s += 2) {
      pts.push([x, z]);
      ang = s < s0 ? 0 : a * (s - s0) / (L - s0);
      x += 2 * Math.cos(ang); z += 2 * Math.sin(ang);
    }
    return { pts, k: Math.floor(s0 / 2) };
  }
  function draw() {
    const key = t.x.toFixed(3) + curl;
    if (key === last) return;
    last = key;
    const { pts, k } = profile(clamp(t.x, 0, 1));
    const near = pts.map(([x, z]) => P(x, W, z)), far = pts.map(([x, z]) => P(x, -W, z));
    sheet.setAttribute("d", poly(hull(near.concat(far))));
    fold.setAttribute("d", seg(near[k], far[k]) + open(near.slice(k)));
    read.textContent = over ? 3 + Math.round(clamp(t.x, 0, 1) * 17) + " copies" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  function pull(p) {
    over = false;
    let next = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -80 && x < 110 && Math.abs(y) < 70) { over = true; next = clamp((x + 30) / 90, 0.2, 1); }
    }
    t.t = next;
    last = "";
    B.wake();
  }
  sheet.classList.add("hi");
  pull(null);
  bag.add(pointer(stage, { move: pull, leave: () => pull(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { curl = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "hectograph",
  means: "A hectograph tray: the copy sheet curls up off the gelatin toward the pointer and the copy count ticks up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.8, 1],
  tour: [[220, 185], [258, 204], [317, 252], null],
  mount,
});
