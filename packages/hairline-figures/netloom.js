/**
 * Netting loom: a standing frame, two posts on feet under a beam, with a net
 * hanging from the beam and a shuttle bar slung below it on two arms. The bar
 * swings toward the pointer, front or back, and the further forward it swings
 * the more rows of knots it has tied: the net grows down to meet it. At rest
 * the bar hangs a little back, bright, with three rows tied. The slider is
 * the swing's reach.
 *
 * The pattern: a continuous aim (a spring on the swing angle); the hit is on
 * a plane at the bar's height, and the row count reads the spring's target.
 */
const {
  Cam, clamp, fit, hull, poly, prism, proj, facing, rad, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 70, H = 64, LR = 46, ROWS = 6, REST = -0.24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  const A = () => rad(36) * reach;
  const ext = [[-2, -16, 0], [W + 2, 16, 0], [0, 0, H + 5], [W, 0, H + 5]];
  for (const s of [-1, 1]) ext.push([5, LR * Math.sin(rad(44)) * s, H - LR * Math.cos(rad(44))], [W - 5, LR * Math.sin(rad(44)) * s, H - LR * Math.cos(rad(44))]);
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const side = (x0, parent) => {
    { const [r, i] = rings(x0 - 2, -16, x0 + 6, 16, 2, 1); put(solid(parent), prism(P, front, r, i, 0, 3)); }
    { const [r, i] = rings(x0, -3, x0 + 4, 3, 1.4, 0.7); put(solid(parent), prism(P, front, r, i, 3, H)); }
  };
  side(0, g);
  const back = mk("g", {}, g);
  const mesh = mk("path", { class: "nf lo" }, g);
  const knots = [];
  for (let j = 0; j < ROWS; j++) for (let x = 8 + (j % 2) * 3; x <= W - 8; x += 6) knots.push({ j, x, z: H - 4 - j * 6, el: flatDot(g, C, 0.9, "dot off") });
  for (const k of knots) place(k.el, P(k.x, 0, k.z));
  { const [r, i] = rings(-3, -3, W + 3, 3, 1.5, 0.8); put(solid(g), prism(P, front, r, i, H, H + 5)); }
  side(W - 4, g);
  const fore = mk("g", {}, g);
  const bar = mk("g", {}, back), bs = solid(bar), arms = mk("path", { class: "nf" }, bar);
  bs.sil.classList.add("hi");

  let rows = -1;
  function tie(n) {
    if (n === rows) return;
    rows = n;
    let d = "";
    for (const k of knots) {
      if (k.j < n) {
        d += k.j === 0 ? seg(P(k.x, 0, H), P(k.x, 0, k.z)) : "";
        if (k.j < n - 1) for (const s of [-3, 3]) if (k.x + s >= 8 && k.x + s <= W - 8) d += seg(P(k.x, 0, k.z), P(k.x + s, 0, k.z - 6));
      }
      k.el.setAttribute("class", k.j < n ? "dot m" : "dot off");
    }
    mesh.setAttribute("d", d);
  }
  const count = (a) => clamp(Math.round(1 + ((a + A()) / (2 * A())) * (ROWS - 1)), 1, ROWS);

  const sp = spring(REST);
  let drawn = NaN, front0 = null;
  function draw(a) {
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const y = LR * Math.sin(a), z = H - LR * Math.cos(a), pts = [];
    for (let t = 0; t < 16; t++) { const c = Math.cos((t / 16) * Math.PI * 2) * 1.8, s = Math.sin((t / 16) * Math.PI * 2) * 1.8; pts.push(P(4, y + c, z + s), P(W - 4, y + c, z + s)); }
    put(bs, { sil: poly(hull(pts)), crease: "" });
    arms.setAttribute("d", seg(P(6, 0, H), P(6, y, z + 1.8)) + seg(P(W - 6, 0, H), P(W - 6, y, z + 1.8)));
    const f = y > 0;
    if (f !== front0) { front0 = f; (f ? fore : back).appendChild(bar); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 30);
      if (x > -12 && x < W + 12 && Math.abs(y) < 44) { over = true; sp.t = clamp(y / 26, -1, 1) * A(); }
    }
    if (!over) sp.t = REST * reach;
    tie(count(sp.t));
    read.textContent = over ? "rows " + rows : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(null); }, destroy: bag.dispose };
}

hairline({
  name: "netloom",
  means: "A netting loom: the shuttle bar swings toward the pointer, and the further it swings the more rows of net are tied.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.2],
  tour: [[250, 160], [200, 175], [150, 205], null],
  mount,
});
