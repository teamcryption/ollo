/**
 * Tansu: a stair-step chest of four sections falling from tall to low, each
 * filled with drawers, each drawer with a small pull. The pointer picks a
 * drawer by its resting front: it slides out, and the drawers beside it ease
 * out a little, staggered from it. At rest one drawer is half out, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many on a face plane (depositboxes).
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NC = 4, W = 22, D = 30, HS = 15, PULL = [24, 21, 18, 15], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, 0], [NC * W, 0, 0], [0, D + 26, 0], [NC * W, D + 26, 0], [0, 0, NC * HS], [W, D, NC * HS]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const drawers = [];
  for (let i = 0; i < NC; i++) {
    const [r, n] = rings(i * W, 0, (i + 1) * W, D, 2, 1);
    put(solid(g), prism(P, front, r, n, 0, (NC - i) * HS));
    for (let j = 0; j < NC - i; j++) {
      const k = drawers.length, el = solid(g), pull = mk("path", { class: "nf" }, el.g);
      const x0 = i * W + 1.5, x1 = (i + 1) * W - 1.5, z0 = j * HS + 1.2, z1 = (j + 1) * HS - 1.2;
      const face = [P(x0, D, z0), P(x1, D, z0), P(x1, D, z1), P(x0, D, z1)];
      drawers.push({ k, i, j, x0, x1, z0, z1, el, pull, face, y: tween(k === FAV ? 10 : 0), last: NaN });
    }
  }

  function draw(d, out) {
    if (out === d.last) return;
    d.last = out;
    const [r, n] = rings(d.x0, D - 1, d.x1, D + out, 0.8, 0.4);
    put(d.el, prism(P, front, r, n, d.z0, d.z1));
    const xc = (d.x0 + d.x1) / 2, zc = (d.z0 + d.z1) / 2 + 1, pts = [];
    for (let t = 0; t < 16; t++) { const a = (t / 16) * Math.PI * 2; pts.push(P(xc + 3 * Math.cos(a), D + out, zc + 1.4 * Math.sin(a))); }
    d.pull.setAttribute("d", poly(pts));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of drawers) { draw(d, tval(d.y, now)); if (!tdone(d.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The drawer whose resting front holds the pointer; -1 off the chest. */
  const inside = (q, [sx, sy]) => {
    let s = 0;
    for (let t = 0; t < 4; t++) { const a = q[t], b = q[(t + 1) % 4], c = (b[0] - a[0]) * (sy - a[1]) - (b[1] - a[1]) * (sx - a[0]); if (c !== 0) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } }
    return true;
  };
  const hit = (p) => { for (const d of drawers) if (inside(d.face, p)) return d.k; return -1; };

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, A = drawers[a], F = drawers[from];
    act = a;
    for (const d of drawers) {
      const dist = A ? Math.abs(d.i - A.i) + Math.abs(d.j - A.j) : 0;
      const out = !A ? (d.k === FAV ? 10 : 0) : dist === 0 ? PULL[d.i] : dist === 1 ? 4 : 0;
      tset(d.y, out, now, F ? (Math.abs(d.i - F.i) + Math.abs(d.j - F.j)) * stag : 0);
      d.el.sil.classList.toggle("hi", d.k === (A ? a : FAV));
    }
    read.textContent = A ? Math.round(PULL[A.i] * 1.6) + "cm" : "rest";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tansu",
  means: "A stair-step chest of drawers: the drawer under the pointer slides out, and the drawers beside it ease out in turn.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[151, 108], [182, 200], [244, 233], null],
  mount,
});
