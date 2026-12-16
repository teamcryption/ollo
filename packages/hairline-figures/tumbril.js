/**
 * Tumbril: a two-wheeled tipping cart, a flared box body heaped with its
 * load, sitting on the axle between two big spoked wheels, and two shafts
 * resting their tips on the ground in front. The pointer along the cart tips
 * the body back on its axle, more the nearer it is to the tail, and the heap
 * runs out as it tips; the shafts stay put. At rest the body sits almost
 * level, bright. The slider is how far the body may tip.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, rad, rings, rrect, seg, unproj, spring, stepS, ringAt,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 16, RW = 16, WY = 20, REST = 5, MAX = 45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 2.9);
  const T = (th) => { const c = Math.cos(rad(th)), s = Math.sin(rad(th)); return ([x, y, z]) => [x * c + (z - AZ) * s, y, AZ - x * s + (z - AZ) * c]; };
  const ext = [[-66, -12, 0], [-66, 12, 0], [-RW, -WY, 0], [RW, WY, 0], [0, -WY, 2 * RW], [0, WY, 2 * RW]];
  for (const th of [0, MAX * 1.2]) for (const p of [[-20, -15, 42], [18, 15, 36], [18, -15, 36], [14, 12, 20], [-20, 15, 42]]) ext.push(T(th)(p));
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  function wheel(cy) {
    const ring = (y, r, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(r * Math.cos(a), y, AZ + r * Math.sin(a)); });
    const yN = cy + 1.8, s = solid(g), ri = RW - 2.4;
    let d = poly(ring(yN, ri));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.1; d += seg(P(3 * Math.cos(a), yN, AZ + 3 * Math.sin(a)), P(ri * Math.cos(a), yN, AZ + ri * Math.sin(a))); }
    put(s, { sil: poly(hull(ring(cy - 1.8, RW).concat(ring(yN, RW)))), crease: d });
    mk("path", { class: "nf", d: poly(ring(yN + 0.3, 3, 16)) }, s.g);
  }
  // a solid from a foot ring to a top ring, in a frame given by tf
  function taper(tf, foot, z0, top, z1, inner) {
    const at = (rg, z) => rg.map((q) => P(...tf([q.u, q.v, z])));
    return { sil: poly(hull(at(foot, z0).concat(at(top, z1)))), crease: poly(at(inner, z1)) };
  }

  wheel(-WY);
  const shaft = T(-11);
  for (const y of [-11, 11]) {
    const [r, i] = rings(-66, y - 1.3, 12, y + 1.3, 1.2, 0.5);
    put(solid(g), taper(shaft, r, 17.5, r, 20, i));
  }
  const body = solid(g), rails = mk("path", { class: "nf lo" }, body.g), load = solid(g);
  body.sil.classList.add("hi");
  wheel(WY);

  const FOOT = rrect(-16, -12, 14, 12, 3, 4), TOP = rrect(-20, -15, 18, 15, 4, 4), RIM = rrect(-18.6, -13.6, 16.6, 13.6, 2.8, 4);
  let last = NaN;
  function draw(th) {
    if (th === last) return;
    last = th;
    const tf = T(th);
    put(body, taper(tf, FOOT, 20, TOP, 36, RIM));
    let d = "";
    for (const z of [25, 30.5]) { const f = (z - 20) / 16, yy = lerp(12, 15, f); d += open([P(...tf([lerp(-16, -20, f) + 3, yy, z])), P(...tf([lerp(14, 18, f) - 3, yy, z]))]); }
    rails.setAttribute("d", d);
    const h = Math.max(0.6, 7 * (1 - th / MAX));
    put(load, taper(tf, rrect(-18, -13, 16, 13, 2.6, 4), 36, rrect(-12, -8, 8, 8, 6, 6), 36 + h, rrect(-10.5, -6.5, 6.5, 6.5, 5, 6)));
  }

  const tip = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(tip, dt); draw(tip.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    tip.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > 36 || x < -75 || x > 40 ? null : clamp(lerp(0, MAX, (x + 40) / 70), 0, MAX) * span;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { span = v; }, destroy: bag.dispose };
}

hairline({
  name: "tumbril",
  means: "A tumbril cart: the pointer along it tips the body back on its axle to dump the heap, more toward the tail.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[114, 157], [200, 200], [288, 244], null],
  mount,
});
