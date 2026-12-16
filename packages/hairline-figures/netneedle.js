/**
 * Netting needle: a flat shuttle lying on the bench, pointed at one end and
 * notched at the other, with a tongue cut in its body. The pointer is how far
 * along the needle it is loaded: twine is wound from the tongue down round
 * the notch, pass after pass, the bundle widening as the count rises on a
 * spring. At rest a few passes are on, bright. The slider is how full the
 * needle can be wound.
 *
 * The pattern: a continuous count (terrain's spring, on one number); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, open, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const T = 2.6, REST = 5, MAXN = 16;
const OUT = [[62, 0], [22, 9], [-52, 9], [-58, 6], [-58, 3.5], [-47, 2.5], [-47, -2.5], [-58, -3.5], [-58, -6], [-52, -9], [22, -9]];
const RAD = [2, 10, 3, 2, 1, 2, 2, 1, 2, 3, 10];
const WIN = [[30, 0], [16, 4.6], [-12, 4.6], [-15, 2], [-15, -2], [-12, -4.6], [16, -4.6]];
const TONGUE = [[22, 0], [-6, 1.6], [-15, 1.2], [-15, -1.2], [-6, -1.6]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[62, 0, 0], [-58, -9, 0], [-58, 9, 0], [22, 9, 0], [22, -9, 0], [0, 0, 8]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const out = fillet(OUT, RAD, 4);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  mk("path", { class: "sil", d: poly(at(out, 0)) }, g);
  mk("path", { class: "sil", d: poly(at(out, T)) }, g);
  mk("path", { class: "nf lo", d: poly(at(fillet(WIN, [3, 2, 2, 1, 1, 2, 2], 4), T)) + poly(at(fillet(TONGUE, [1, 1, 0.6, 0.6, 1], 4), T)) }, g);
  const twine = mk("path", { class: "nf hi" }, g);
  const sp = spring(REST);
  let last = NaN, over = null;

  function pass(k, frac) {
    const y = (k % 2 ? 1 : -1) * (0.8 + Math.floor(k / 2) * 0.85), z = T + 0.3 + k * 0.12;
    const pts = [[-46.5, y * 0.35], [-40, y], [4, y], [20, y * 0.2]];
    const n = 24, res = [];
    for (let i = 0; i <= n * frac; i++) {
      const t = i / n, seg = Math.min(2, Math.floor(t * 3)), u = t * 3 - seg, a = pts[seg], b = pts[seg + 1];
      res.push(P(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z));
    }
    return res.length > 1 ? open(res) : "";
  }
  function draw() {
    const c = sp.x;
    if (Math.abs(c - last) < 1e-3) return;
    last = c;
    let d = "";
    for (let k = 0; k < Math.ceil(c); k++) d += pass(k, clamp(c - k, 0, 1));
    twine.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const n = over === null ? REST : Math.round(clamp(2 + ((over + 50) / 110) * (MAXN * full - 2), 2, MAXN));
    sp.t = n;
    read.textContent = over === null ? "rest" : "× " + n;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], T);
      over = Math.abs(y) > 40 || Math.abs(x) > 85 ? null : clamp(x, -50, 60);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { full = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "netneedle",
  means: "Netting needle: the pointer winds twine onto the tongue, pass after pass, the bundle widening as it fills.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[89, 103], [200, 160], [299, 208], null],
  mount,
});
