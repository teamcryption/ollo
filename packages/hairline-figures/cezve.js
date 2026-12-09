/**
 * Cezve: a small coffee pot, a wide belly narrowing to a flared lip with a
 * pinched spout, a long handle reaching back from the neck. The pointer is
 * the pour: the nearer it comes to the spout's side, the further the pot
 * tips over its front edge, and the foam rises at the lip. At rest the pot
 * leans a little, foam just showing, the handle bright. The slider is how
 * far it may tip.
 *
 * The pattern: one continuous value (a spring on the tilt); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, fit, hull, poly, proj, unproj, spring, stepS, clamp,
  disposer, mk, pointer, register,
} = HL;

const D = Math.PI / 180, H2 = Math.SQRT1_2, PIV = 13, REST = 6, MAX = 42, LIP = 21;
const ring = (r, z, spout = 0, n = 40) => {
  const out = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, rr = r + spout * Math.max(0, Math.cos(t)) ** 8; out.push([rr * Math.cos(t), rr * Math.sin(t), z]); }
  return out;
};
const bar = (a, b, r) => {
  const out = [];
  for (const [x, y, z] of [a, b]) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; out.push([x, y + r * Math.cos(t), z + r * Math.sin(t)]); }
  return out;
};

function geo(th, foam) {
  const c = Math.cos(th * D), s = Math.sin(th * D);
  const T = (pts) => pts.map(([x, y, z]) => { const X = PIV + (x - PIV) * c + z * s; return [(X + y) * H2, (y - X) * H2, -(x - PIV) * s + z * c]; });
  const f = foam;
  return {
    handle: T(bar([-9, 0, 16], [-48, 0, 25], 1.7)),
    belly: T(ring(13, 0).concat(ring(13.4, 3), ring(10, 15))),
    neck: T(ring(10, 15).concat(ring(11.5, LIP, 3))),
    lip: T(ring(10.4, LIP - 0.2, 2.4)),
    foam: T(ring(9.6, LIP - 0.6, 2).concat(ring(7, LIP - 0.6 + f * 0.75, 0, 24), ring(3, LIP - 0.6 + f, 0, 16))),
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = MAX * value;
  const C = Cam(45, 0.5, 3.9);
  const a = geo(0, 0), b = geo(MAX * 1.1, 7);
  fit(C, [].concat(...Object.values(a), ...Object.values(b)), 200, 166);
  const P = proj(C);
  const pr = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
  const g = mk("g", {}, svg);
  const handle = mk("path", { class: "sil" }, g);
  const belly = mk("path", { class: "sil" }, g);
  const neck = mk("path", { class: "sil" }, g), lip = mk("path", { class: "nf lo" }, g), foam = mk("path", { class: "" }, g);
  const tilt = spring(REST);
  let last = NaN;

  function draw() {
    const th = tilt.x;
    if (Math.abs(th - last) < 1e-3) return;
    last = th;
    const q = geo(th, 0.6 + 6 * clamp((th - REST) / (MAX - REST), 0, 1));
    handle.setAttribute("d", poly(hull(pr(q.handle))));
    belly.setAttribute("d", poly(hull(pr(q.belly))));
    neck.setAttribute("d", poly(hull(pr(q.neck))));
    lip.setAttribute("d", poly(pr(q.lip)));
    foam.setAttribute("d", poly(hull(pr(q.foam))));
  }

  const B = register(stage, (dt) => { const m = stepS(tilt, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(over) {
    let t = REST;
    if (over) t = REST + (max - REST) * clamp(((over[0] - over[1]) * H2 + 30) / 75, 0, 1);
    tilt.t = t;
    handle.classList.toggle("hi", !over);
    neck.classList.toggle("hi", !!over);
    read.textContent = over ? Math.round(t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      set(Math.hypot(x + 8, y) > 72 ? null : [x, y]);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { max = MAX * v; }, destroy: bag.dispose };
}

hairline({
  name: "cezve",
  means: "A long-handled coffee pot: it tips over its front edge as the pointer nears the spout, and foam rises at the lip.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.1],
  tour: [[200, 205], [265, 220], [340, 255], null],
  mount,
});
