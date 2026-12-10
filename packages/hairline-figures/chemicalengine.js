/**
 * Chemical engine: a two-wheeled hand cart carrying a soda-acid tank on
 * trunnions, a pressure gauge on its crown. The pointer tips the tank end over
 * end to mix the charge, on a spring, and the read-out gives the pressure that
 * rises with the tip. At rest the tank sits tipped a little, the gauge bright.
 *
 * The pattern: a continuous tip (a spring on an angle) from the pointer's
 * screen x, which never moves under it.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 38, RT = 10, HL2 = 22, RW = 15, WY = 19, REST = -7, MAX = 28;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function disk(P, c, d, r, n = 24) {
  d = nrm(d); const u = nrm(crs(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = crs(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r;
    return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]); });
}
const rod = (P, a, b, r, n) => poly(hull(disk(P, a, sub(b, a), r, n).concat(disk(P, b, sub(b, a), r, n))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const ext = [[-50, -12, 26], [-50, 12, 26], [30, WY, 0], [-30, -WY, 0], [30, -16, 14], [0, -WY, 2 * RW]];
  for (const s of [-1, 1]) { const a = (s * MAX * Math.PI) / 180; ext.push([Math.cos(a) * HL2 + RT, RT, ZT + Math.sin(a) * HL2 + RT]); }
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // handle, far behind (smallest x): a draw bar and its cross grip
  mk("path", { class: "sil", d: rod(P, [-28, 0, 16], [-50, 0, 26], 1.3, 10) }, g);
  mk("path", { class: "sil", d: rod(P, [-50, -12, 26], [-50, 12, 26], 1.6, 10) }, g);
  const wheel = (y, spokes) => {
    const c = [0, y, RW];
    mk("path", { class: "sil", d: poly(disk(P, c, [0, 1, 0], RW, 40)) }, g);
    mk("path", { class: "nf lo", d: poly(disk(P, c, [0, 1, 0], RW - 2.4, 40)) }, g);
    if (spokes) { let d = ""; const hub = P(...c); for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; d += seg(hub, P(Math.cos(t) * (RW - 2.4), y, RW + Math.sin(t) * (RW - 2.4))); } mk("path", { class: "nf lo", d }, g); }
  };
  wheel(-WY, false);
  const [br, bi] = rings(-30, -16, 30, 16, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 14, 18));
  const post = (y) => mk("path", { class: "sil", d: rod(P, [0, y, 18], [0, y, ZT + 2], 1.8, 10) }, g);
  post(-RT - 2);
  const tank = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g), hoop = mk("path", { class: "nf lo" }, g);
  const gauge = mk("path", { class: "sil" }, g);
  post(RT + 2);
  wheel(WY, true);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const a = (sp.x * Math.PI) / 180, ax = [Math.cos(a), 0, Math.sin(a)], up = [-Math.sin(a), 0, Math.cos(a)];
    const at = (s, h) => [ax[0] * s + up[0] * h, ax[1] * s, ZT + ax[2] * s + up[2] * h];
    tank.setAttribute("d", rod(P, at(-HL2, 0), at(HL2, 0), RT, 32));
    cap.setAttribute("d", poly(disk(P, at(HL2, 0), ax, RT - 1.6, 32)));
    // a hoop on the crown, the half that faces the viewer
    const h = disk(P, at(-8, 0), ax, RT, 32).filter((_, i) => i >= 8 && i <= 24);
    hoop.setAttribute("d", h.length ? "M" + h.map((p) => p.join(",")).join("L") : "");
    gauge.setAttribute("d", rod(P, at(10, RT - 0.5), at(10, RT + 4), 3, 16));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const cx = P(0, 0, ZT)[0];
  function set(on, deg) {
    sp.t = on ? deg : REST;
    gauge.classList.toggle("hi", !on);
    tank.classList.toggle("hi", !!on);
    read.textContent = on ? `${Math.round(60 + Math.abs(deg) * 3)} psi` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => set(true, clamp((p[0] - cx) / 2, -MAX, MAX)),
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chemicalengine",
  means: "A chemical fire engine: the pointer tips the soda-acid tank on its trunnions to mix it, and the read-out gives the pressure.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[280, 125], [130, 110], [215, 200], null],
  mount,
});
