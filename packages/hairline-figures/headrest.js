/**
 * Carved headrest: a wooden neck rest, a crescent saddle on a waisted column
 * over a flat foot, carved from one block. The pointer stands on the floor to
 * one side and the headrest rocks onto that edge of its foot, leaning toward
 * it on a spring. At rest it leans a little to the left, its saddle bright.
 * The slider is how far it may rock.
 *
 * The pattern: a continuous lean (terrain's spring, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const { Cam, clamp, fit, fillet, poly, proj, seg, unproj, spring, stepS, disposer, mk, pointer, register } = HL;

const D = 9, W = 28, REST = -5, VIEW = [0.612, 0.612, 0.5];
const RAW = [[-28, 0], [28, 0], [28, 4.5], [9, 6], [5.5, 12], [5.5, 18], [9, 22.5], [22, 25], [32, 31], [34, 36], [29, 36.5], [18, 31.5],
  [0, 29.5], [-18, 31.5], [-29, 36.5], [-34, 36], [-32, 31], [-22, 25], [-9, 22.5], [-5.5, 18], [-5.5, 12], [-9, 6], [-28, 4.5]];
const PROF = fillet(RAW, RAW.map((_, i) => (i < 2 ? 1.2 : 2.2)), 3);

function rock(phi) {
  const a = (phi * Math.PI) / 180, px = phi >= 0 ? W : -W, c = Math.cos(a), s = Math.sin(a);
  return PROF.map(([x, z]) => [px + (x - px) * c + z * s, -(x - px) * s + z * c]);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 3.1);
  const ext = [];
  for (const ph of [-20, 0, 20]) for (const [x, z] of rock(ph)) ext.push([x, -D, z], [x, D, z]);
  fit(C, ext, 200, 170);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const back = mk("path", { class: "sil" }, g), sides = mk("g", {}, g), edges = mk("path", { class: "nf sil" }, g);
  const face = mk("path", { class: "sil" }, g), saddle = mk("path", { class: "nf" }, g), carve = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN, over = null;

  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const pr = rock(sp.x), n = pr.length, F = pr.map(([x, z]) => P(x, D, z)), Bk = pr.map(([x, z]) => P(x, -D, z));
    back.setAttribute("d", poly(Bk));
    const vis = pr.map((a, i) => { const b = pr[(i + 1) % n]; return (b[1] - a[1]) * VIEW[0] - (b[0] - a[0]) * VIEW[2] > 0; });
    const quads = [];
    for (let i = 0; i < n; i++) if (vis[i]) { const j = (i + 1) % n; quads.push({ d: poly([Bk[i], Bk[j], F[j], F[i]]), depth: (pr[i][0] + pr[j][0]) * VIEW[0] + (pr[i][1] + pr[j][1]) * VIEW[2] }); }
    quads.sort((p, q) => p.depth - q.depth);
    sides.replaceChildren(...quads.map((q) => mk("path", { d: q.d, class: "fo" })));
    let e = "";
    for (let i = 0; i < n; i++) {
      const a = pr[(i + n - 1) % n], q = pr[i], b = pr[(i + 1) % n], cx = (q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0]);
      if (vis[i] !== vis[(i + n - 1) % n] && cx > 0) e += seg(Bk[i], F[i]);
    }
    edges.setAttribute("d", e);
    face.setAttribute("d", poly(F));
    saddle.setAttribute("d", "M" + F.slice(40, 60).map((p) => p.join(",")).join("L"));
    const cv = [[-3, 10], [0, 7.5], [3, 10], [0, 12.5]].map(([x, z]) => { const a = (sp.x * Math.PI) / 180, px = sp.x >= 0 ? W : -W; return P(px + (x - px) * Math.cos(a) + z * Math.sin(a), D + 0.1, -(x - px) * Math.sin(a) + z * Math.cos(a)); });
    carve.setAttribute("d", poly(fillet(cv, [0.6, 0.6, 0.6, 0.6], 2)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    sp.t = over === null ? REST : clamp(over / 45, -1, 1) * maxA;
    face.classList.toggle("hi", over !== null);
    saddle.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : `${Math.round(Math.abs(sp.t))}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), u = x;
      over = Math.abs(y) > 45 || Math.abs(u) > 75 ? null : u;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { maxA = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "headrest",
  means: "A carved wooden headrest, a crescent saddle on a waisted column: it rocks on its foot to lean toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [6, 14, 20],
  tour: [[110, 160], [290, 230], [200, 175], null],
  mount,
});
