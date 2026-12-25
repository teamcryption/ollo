/**
 * Work-life balance: a seesaw with a work desk on one end and a garden
 * lounger under a parasol on the other. The plank tips towards the pointer
 * and what stands on that end is bright. At rest it leans to the garden, the
 * parasol bright. The slider is how far the plank may tip.
 *
 * The pattern: one continuous value, read from the pointer's place across.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 82, W = 23, PZ = 31, REST = 6;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-L, -30, -7], [L, 30, -7], [L, -30, -7], [-L, 30, -7], [-70, -10, PZ + 70], [40, -20, PZ + 80]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  put(solid(g), prism(P, front, rrect(-L, -32, L, 32, 26, 12), rrect(-L + 2, -30, L - 2, 30, 24, 12), -7, 0));

  // what rides on the plank: each part is drawn again from its own points when the plank turns
  let a = 0;
  const T = (x, y, z) => P(x * Math.cos(a) + z * Math.sin(a), y, PZ + z * Math.cos(a) - x * Math.sin(a));
  const parts = [];
  const part = (cls, fn) => { const el = path("", cls); parts.push(() => el.setAttribute("d", fn())); return el; };
  const at = (ring, z) => ring.map((q) => T(q.u, q.v, z));
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), el = part("sil", () => poly(hull(at(o, z0).concat(at(o, z1)))));
    part("nf lo", () => open(at(run(i, front), z1)));
    return el;
  };

  // the stand, then the plank over it
  const tri = (y) => fillet([[-19, 0], [19, 0], [0, PZ + 2]], [3, 3, 5], 5).map(([x, z]) => P(x, y, z));
  path(poly(hull(tri(-15).concat(tri(15)))), "sil");
  path(poly(tri(15)), "nf lo");
  path(poly(disc(0, PZ - 17, 3.4, 20).map((q) => P(q.u, 15, q.v))), "nf");
  box(-L, -W, L, W, -2, 2.4, 6, 1.6);

  // the desk: a drawer block and a leg under a top, with a screen, a keyboard and a mug
  box(-76, -19, -46, -15.5, 2.4, 23);
  box(-74, 3, -47, 18, 2.4, 23);
  part("nf lo", () => seg(T(-47, 4.5, 16), T(-47, 16.5, 16)) + seg(T(-47, 4.5, 9.4), T(-47, 16.5, 9.4)) + seg(T(-47, 9, 19.4), T(-47, 12, 19.4)) + seg(T(-47, 9, 12.8), T(-47, 12, 12.8)));
  const top = box(-78, -21, -44, 20, 23, 26.4, 2, 1.2);
  box(-71, -8, -62, 3, 26.4, 27.6, 2, 0.8);
  box(-68, -4, -65.6, -1, 27.6, 34, 0.8, 0.4);
  const screen = box(-69, -17, -65.8, 12, 32, 53, 1.2, 0.6);
  part("nf lo", () => poly([T(-65.6, -15, 34.6), T(-65.6, 10, 34.6), T(-65.6, 10, 51), T(-65.6, -15, 51)]));
  part("nf lo", () => seg(T(-65.6, -11, 46.5), T(-65.6, 3, 46.5)) + seg(T(-65.6, -11, 42.5), T(-65.6, 6, 42.5)) + seg(T(-65.6, -11, 38.5), T(-65.6, -2, 38.5)));
  box(-57, -14, -49, 4, 26.4, 27.8, 1, 0.8);
  part("", () => poly(hull(at(disc(-55, 12.5, 2.8, 20), 26.4).concat(at(disc(-55, 12.5, 2.8, 20), 32)))));
  part("nf lo", () => poly(at(disc(-55, 12.5, 2, 20), 32)));

  // the garden: a parasol behind a lounger, and a plant in a pot
  const PX = 34, PY = -8, CR = 27;
  part("", () => poly(hull(at(disc(PX, PY, 5, 20), 2.4).concat(at(disc(PX, PY, 5, 20), 5)))));
  part("", () => poly([T(PX - 1, PY + 1, 5), T(PX - 1, PY + 1, 50), T(PX + 1, PY - 1, 50), T(PX + 1, PY - 1, 5)]));
  for (const [x, y] of [[36, 2], [36, 16], [69, 2], [69, 16]]) box(x, y - 1.2, x + 2.4, y + 1.2, 2.4, 9, 0.8, 0.4);
  box(36, -1, 73, 19, 9, 11.6, 2, 1);
  part("nf lo", () => { let d = ""; for (let x = 51; x < 71; x += 5) d += seg(T(x, 0.5, 11.6), T(x, 17.5, 11.6)); return d; });
  part("sil", () => poly(hull([[44, 11.6], [47, 11.6], [33, 30], [30, 30]].flatMap(([x, z]) => [T(x, -1, z), T(x, 19, z)]))));
  part("nf lo", () => [0.25, 0.5, 0.75].map((t) => seg(T(47 - 14 * t, 0.5, 11.6 + 18.4 * t), T(47 - 14 * t, 17.5, 11.6 + 18.4 * t))).join(""));
  const canopy = part("sil", () => poly(hull([...at(disc(PX, PY, CR, 40), 46), ...at(disc(PX, PY, 15, 24), 55), T(PX, PY, 60)])));
  part("nf lo", () => [-20, 22, 68, 110].map((deg) => { const t = (deg * Math.PI) / 180, p = (k, z) => T(PX + k * Math.cos(t), PY + k * Math.sin(t), z); return open([T(PX, PY, 60), p(15, 55), p(CR, 46)]); }).join(""));
  part("", () => seg(T(PX, PY, 60), T(PX, PY, 64)));
  part("sil", () => poly(hull(at(disc(73, -13, 4, 20), 2.4).concat(at(disc(73, -13, 5.4, 20), 11)))));
  part("", () => { const c = T(73, -13, 11); return [[-13, -13], [12, -14], [-6, -22], [7, -23]].map(([u, v]) => `M${c[0]} ${c[1]}Q${c[0] + u * 0.1 - v * 0.15} ${c[1] + v * 0.8} ${c[0] + u} ${c[1] + v}Q${c[0] + u} ${c[1] + v * 0.35} ${c[0]} ${c[1]}Z`).join(""); });

  let last = NaN;
  function draw(deg) {
    if (Math.abs(deg - last) < 0.005) return;
    last = deg;
    a = (deg * Math.PI) / 180;
    for (const f of parts) f();
  }
  const s = spring(REST), B = register(stage, (dt) => { const on = stepS(s, dt); draw(s.x); return on; });
  bag.add(B.unregister);
  const mx = P(0, 0, PZ)[0], half = P(62, 0, PZ)[0] - mx;
  function set(p) {
    const v = p ? clamp((p[0] - mx) / half, -1, 1) * max : REST;
    s.t = v;
    canopy.classList.toggle("hi", v >= 0);
    screen.classList.toggle("hi", v < 0);
    top.classList.toggle("hi", v < 0);
    read.textContent = p ? Math.round(Math.abs(v)) + "°" : "rest";
    B.wake();
  }
  set(null);
  draw(REST);
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "worklifebalance",
  means: "A seesaw with a work desk on one end and a garden lounger on the other: the plank tips towards the pointer.",
  rules: [1, 3, 5, 6],
  range: [8, 14, 18],
  tour: [[110, 130], [200, 170], [290, 200], null],
  mount,
});
