/**
 * Slackline: a flat strap of webbing tensioned between two anchor posts, a
 * sling round each post and a ratchet tensioner on the strap near the far
 * one. The pointer is a foot on the line: the webbing dips to a V under it,
 * deepest mid-span and shallow near the anchors, and the read-out gives the
 * sag. At rest the line hangs a little off centre, the webbing bright. The
 * slider is the walker's weight.
 *
 * The pattern: a continuous press on one number pair (a spring on where and
 * how deep); the hit is the pointer's screen x against the posts' fixed ends.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, open, poly, spring, stepS, clamp, lerp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -66, X1 = 66, ZL = 30, HP = 36, W = 2.2, DMAX = 20, RX = X0 + 14, NSEG = 48;
const REST = [12, 3.5];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let weight = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0 - 9, -9, 0], [X1 + 9, 9, 0], [X0, 0, HP + 3], [X1, 0, HP + 3], [0, 0, ZL - DMAX - 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const post = (x) => {
    const [r0, r1] = rings(x - 8, -8, x + 8, 8, 3.5, 1.4);
    put(solid(g), prism(P, front, r0, r1, 0, 3));
    put(solid(g), prism(P, front, disc(x, 0, 3.4), disc(x, 0, 2.4), 3, HP));
    put(solid(g), prism(P, front, disc(x, 0, 4.6), disc(x, 0, 3.6), ZL - 1.5, ZL + 1.5));
  };
  post(X0);
  const strap = mk("path", { class: "sil hi" }, g);
  const rat = solid(g), lever = mk("path", { class: "nf lo" }, rat.g);
  post(X1);

  const ss = spring(REST[0]), sd = spring(REST[1]);
  const zAt = (x) => {
    const s = ss.x, f = x < s ? (x - X0) / (s - X0) : (X1 - x) / (X1 - s);
    return ZL - sd.x * clamp(f, 0, 1);
  };
  let drawn = "";
  function draw() {
    const key = ss.x.toFixed(2) + sd.x.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const xs = [];
    for (let i = 0; i <= NSEG; i++) xs.push(lerp(X0 + 3, X1 - 3, i / NSEG));
    xs.push(ss.x);
    xs.sort((a, b) => a - b);
    const far = xs.map((x) => P(x, -W, zAt(x))), near = xs.map((x) => P(x, W, zAt(x))).reverse();
    strap.setAttribute("d", poly(far.concat(near)));
    const z = zAt(RX);
    const [r0, r1] = rings(RX - 5, -3.2, RX + 5, 3.2, 1.6, 0.7);
    put(rat, prism(P, front, r0, r1, z - 1.5, z + 2.5));
    lever.setAttribute("d", open([P(RX - 3, 0, z + 2.5), P(RX + 6, 0, z + 6.5)]));
  }

  const B = register(stage, (dt) => { const a = stepS(ss, dt), b = stepS(sd, dt); draw(); return a || b; });
  bag.add(B.unregister);

  const A = P(X0, 0, ZL), Bp = P(X1, 0, ZL);
  let over = null;
  function retarget() {
    if (over === null) { ss.t = REST[0]; sd.t = REST[1]; read.textContent = "rest"; }
    else {
      const f = (4 * (over - X0) * (X1 - over)) / ((X1 - X0) * (X1 - X0));
      ss.t = over;
      sd.t = Math.max(1, DMAX * f * weight);
      read.textContent = Math.round(sd.t * 3) + " cm";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const t = (sx - A[0]) / (Bp[0] - A[0]), ly = lerp(A[1], Bp[1], t);
      over = t < -0.05 || t > 1.05 || sy < ly - 40 || sy > ly + 70 ? null : clamp(lerp(X0, X1, t), X0 + 18, X1 - 10);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { weight = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "highline",
  means: "A slackline between two anchor posts: the webbing dips under the pointer like a foot stepping on it, deepest mid-span.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[150, 112], [200, 138], [250, 163], null],
  mount,
});
