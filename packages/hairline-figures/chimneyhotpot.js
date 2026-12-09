/**
 * Chimney hot pot: a ring-shaped moat of broth on a flared fire stand, a tall
 * chimney rising through its middle, a ring lid over the moat and two loop
 * handles on the rim. The pointer's place over the pot lifts the lid up the
 * chimney, opening the broth below; the read-out gives the broth's heat. At
 * rest the lid sits just ajar and the chimney glows bright. The slider is the
 * highest lift.
 *
 * The pattern: one object answering the pointer with one continuous gesture.
 */
const {
  Cam, clamp, fit, hull, mk, open, poly, proj, spring, stepS, unproj,
  disposer, pointer, register, solid,
} = HL;

const ring = (cx, cy, r, z, n = 36, a0 = 0, a1 = Math.PI * 2) => {
  const o = [], full = a1 - a0 > 6.28;
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (full ? n : n - 1); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]); }
  return o;
};
const lathe = (prof, z0 = 0, cx = 0, cy = 0) => prof.flatMap(([r, z]) => ring(cx, cy, r, z + z0));
const half = (r, z) => ring(0, 0, r, z, 20, -Math.PI / 4, (3 * Math.PI) / 4);
const RIM = 22, REST = 3, MAXL = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 3.6);
  fit(C, lathe([[26, 0], [26, 62], [23, RIM + 4 + MAXL]]), 200, 164);
  const P = proj(C), pp = (pts) => pts.map((p) => P(...p));
  const g = mk("g", {}, svg);
  const handle = (y) => { const s = solid(g); s.sil.setAttribute("d", poly(hull(pp(lathe([[2.6, 0], [2.6, 3]], RIM - 6, 0, y))))); s.cr.setAttribute("d", poly(pp(ring(0, y, 1.3, RIM - 3, 14)))); };
  const stand = solid(g);
  stand.sil.setAttribute("d", poly(hull(pp(lathe([[10, 0], [11, 1], [13.5, 10]])))));
  stand.cr.setAttribute("d", open(pp(half(10.4, 1.2))));
  handle(-25);
  const moat = solid(g);
  moat.sil.setAttribute("d", poly(hull(pp(lathe([[13.5, 10], [20, 13], [22.5, 17], [23, RIM]])))));
  moat.cr.setAttribute("d", poly(pp(ring(0, 0, 21.6, RIM))));
  const broth = mk("path", { class: "nf lo", d: poly(pp(ring(0, 0, 20.4, RIM - 1.5))) }, g);
  const low = solid(g), lid = solid(g), knob = solid(g), up = solid(g);
  handle(25);
  const sp = spring(REST);
  let last = NaN;

  function draw(p) {
    if (p === last) return;
    last = p;
    const zl = RIM + 0.3 + p;
    low.sil.setAttribute("d", poly(hull(pp(lathe([[5, RIM - 6], [5, zl + 1]])))));
    lid.sil.setAttribute("d", poly(hull(pp(lathe([[23, 0], [21, 2.2], [14, 4], [7, 4.6]], zl)))));
    lid.cr.setAttribute("d", open(pp(half(20.4, zl + 2.4))));
    knob.sil.setAttribute("d", poly(hull(pp(lathe([[1.6, 0], [1.6, 2.4], [2.6, 3.2]], zl + 3.3, 0, 13)))));
    up.sil.setAttribute("d", poly(hull(pp(lathe([[5, 0], [5, 60 - zl - 9.6], [6.5, 60 - zl - 7.6], [6.5, 60 - zl - 4.6]], zl + 4.6)))));
    up.cr.setAttribute("d", poly(pp(ring(0, 0, 5.4, 60))));
    broth.setAttribute("class", p > 3.5 ? "nf lo" : "nf fo");
  }

  const R = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(R.unregister);

  let act = null;
  function aim(pt) {
    let t = null;
    if (pt) {
      const [x, y] = unproj(C, pt[0], pt[1], RIM);
      if (Math.abs(x - y) < 44 && x + y > -70 && x + y < 44) t = clamp((30 - x - y) / 80, 0, 1);
    }
    sp.t = t === null ? REST : REST + t * (lift - REST);
    const a = t !== null;
    if (a !== act) { act = a; up.sil.classList.toggle("hi", !a); lid.sil.classList.toggle("hi", a); }
    read.textContent = a ? Math.round(96 - t * 14) + "°C" : "rest";
    R.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; aim(null); }, destroy: bag.dispose };
}

hairline({
  name: "chimneyhotpot",
  means: "A chimney hot pot: the pointer lifts the ring lid up the glowing chimney, opening the moat of broth below it.",
  rules: [1, 3, 5, 8],
  range: [8, 14, 18],
  tour: [[200, 128], [200, 162], [200, 218], null],
  mount,
});
