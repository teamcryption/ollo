/**
 * Wool combs: a combing pad, its lower comb standing on the pad with two rows
 * of long tines and a lock of fleece hung on them, and the upper comb on an
 * arm pivoting from a post at the back, its tines pointing down. The pointer
 * is where the stroke goes: the upper comb swings round the post through the
 * fleece to lie over it, on a spring. At rest it waits to one side, the
 * fleece bright. The slider is how quickly the comb follows (a spring).
 *
 * The pattern: a continuous aim (officechairs' spring on an angle); the hit is
 * on the pad's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 0, PY = -28, ZT = 46, L = 30, REST = rad(52), A0 = rad(40), A1 = rad(140);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: PX + q.u * c - q.v * s, v: PY + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  const ext = [[-34, -34, 0], [34, 16, 0], [34, -34, 0], [-34, 16, 0], [PX, PY, ZT + 6]];
  for (let k = 0; k <= 6; k++) { const a = A0 + ((A1 - A0) * k) / 6, c = Math.cos(a), s = Math.sin(a); for (const v of [-20, 20]) ext.push([PX + (L + 3) * c - v * s, PY + (L + 3) * s + v * c, ZT]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };

  box(-34, -34, 34, 16, 0, 5, 4, 1.4);
  box(PX - 4, PY - 4, PX + 4, PY + 4, 5, ZT, 2.5, 0.8);
  box(-27, -3, 27, 5, 5, 12, 2, 0.8);
  const tines = (y) => { const d = []; for (let x = -24; x <= 24; x += 4) d.push(seg(P(x, y, 12), P(x, y, 30))); return d.join(""); };
  mk("path", { class: "nf sil", d: tines(-0.5) }, g);
  const blob = [];
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * Math.PI * 2, r = 1 + 0.12 * Math.sin(i * 2.7);
    blob.push(P(23 * r * Math.cos(t), 1.5, 21 + 7 * r * Math.sin(t)));
  }
  const fleece = mk("path", { class: "sil", d: poly(fillet(blob, blob.map(() => 3), 3)) }, g);
  mk("path", { class: "nf sil", d: tines(3.5) }, g);

  const arm = solid(g), head = solid(g), up = mk("path", { class: "nf sil" }, g);
  const [AR, AI] = rings(-5, -3, L - 2, 3, 2.5, 0.8), [HR, HI] = rings(L - 3, -19, L + 3, 19, 2.5, 0.8);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(arm, prism(P, front, turn(AR, a), turn(AI, a), ZT, ZT + 4));
    put(head, prism(P, front, turn(HR, a), turn(HI, a), ZT - 9, ZT - 3));
    const c = Math.cos(a), s = Math.sin(a), d = [];
    for (let v = -16; v <= 16; v += 4) { const x = PX + L * c - v * s, y = PY + L * s + v * c; d.push(seg(P(x, y, ZT - 9), P(x, y, ZT - 22))); }
    up.setAttribute("d", d.join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over == null ? REST : over;
    head.sil.classList.toggle("hi", over != null);
    fleece.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : Math.round(((over - Math.PI / 2) * 180) / Math.PI) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 20), dx = x - PX, dy = y - PY, r = Math.hypot(dx, dy);
      over = r < 8 || r > 80 ? null : clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 40, 140) * (Math.PI / 180);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "woolcombs",
  means: "Wool combs: the upper comb swings round its post through the fleece on the lower comb to lie where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[135, 154], [175, 178], [217, 199], null],
  mount,
});
