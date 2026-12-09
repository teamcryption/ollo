/**
 * Coconut scraper: a low bench with a post at its front end, an arm reaching
 * back from the post to a round serrated blade, and a half coconut held open
 * against the blade, a bowl on the bench below. The pointer's place across
 * the bench turns the shell against the teeth: notches round its rim turn
 * with it and flakes fall to the bowl. At rest the blade is bright. The
 * slider is the widest turn.
 *
 * The pattern: one object answering the pointer with one continuous gesture.
 */
const {
  Cam, clamp, fit, hull, mk, open, poly, prism, proj, rad, rings, spring, stepS, unproj, facing,
  disposer, place, pointer, put, register, solid,
} = HL;

const yz = (x, cy, cz, r, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push([x, cy + r * Math.cos(a), cz + r * Math.sin(a)]); } return o; };
const XR = 20, CZ = 26, R = 12, REST = 30;
const FL = [[22, 2, 18], [21, -1, 15], [23, 1, 12.5], [20.5, 3, 20], [22.5, -2, 17], [21.5, 1.5, 10.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 4.6);
  fit(C, [[-14, -7, 0], [40, 7, 0], [40, -7, 0], [-14, 7, 0], [36, 0, 31], [XR - R, 0, CZ + R], [XR, -R, CZ], [XR, R, CZ]], 200, 166);
  const P = proj(C), front = facing(C), pp = (pts) => pts.map((p) => P(...p));
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-14, -7, 40, 7, 3, 1.2, 0, 6);
  const bowl = solid(g);
  const disc = (cx, r, z) => { const o = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; o.push([cx + r * Math.cos(a), r * Math.sin(a), z]); } return o; };
  bowl.sil.setAttribute("d", poly(hull(pp(disc(14, 5, 6).concat(disc(14, 9, 11))))));
  bowl.cr.setAttribute("d", poly(pp(disc(14, 8.2, 11))));
  const shell = solid(g), notch = mk("path", { class: "nf lo" }, g);
  const sh = [];
  for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); sh.push(...yz(XR - R * Math.sin(t), 0, CZ, R * Math.cos(t))); }
  shell.sil.setAttribute("d", poly(hull(pp(sh))));
  shell.cr.setAttribute("d", poly(pp(yz(XR, 0, CZ, R - 1.4))));
  const flakes = FL.map(() => mk("circle", { class: "dot off", r: 0 }, g));
  const blade = solid(g), teeth = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 4.6 : 6; teeth.push([XR + 1, r * Math.cos(a), CZ + 2 + r * Math.sin(a)]); }
  blade.sil.setAttribute("d", poly(pp(teeth)));
  box(XR + 1, -1.5, 31, 1.5, 1.2, 0.5, CZ, CZ + 3);
  box(30, -4, 36, 4, 2.4, 1, 6, 31);
  const sp = spring(REST);
  let last = NaN;

  function draw(p) {
    if (p === last) return;
    last = p;
    let d = "";
    for (let k = 0; k < 3; k++) {
      const a = rad(p + k * 120), c = Math.cos(a), s = Math.sin(a);
      d += open([P(XR, (R - 1.4) * c, CZ + (R - 1.4) * s), P(XR, (R - 6.5) * c, CZ + (R - 6.5) * s)]);
    }
    notch.setAttribute("d", d);
    FL.forEach((f, i) => { place(flakes[i], P(...f)); flakes[i].setAttribute("r", i < Math.round(p / 40) ? 1.1 : 0); });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let act = null;
  function aim(pt) {
    let t = null;
    if (pt) {
      const [x, y] = unproj(C, pt[0], pt[1], CZ);
      if (x > -30 && x < 50 && Math.abs(y) < 34) t = clamp((y + 28) / 56, 0, 1);
    }
    sp.t = t === null ? REST : t * most;
    const a = t !== null;
    if (a !== act) { act = a; blade.sil.classList.toggle("hi", !a); shell.sil.classList.toggle("hi", a); }
    read.textContent = a ? Math.round(t * most) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; aim(null); }, destroy: bag.dispose };
}

hairline({
  name: "coconutscraper",
  means: "A coconut scraper bench: the pointer turns the half shell against the serrated blade, its rim notches turning, flakes falling.",
  rules: [1, 3, 5, 8],
  range: [120, 240, 300],
  tour: [[272, 69], [207, 134], [141, 167], null],
  mount,
});
