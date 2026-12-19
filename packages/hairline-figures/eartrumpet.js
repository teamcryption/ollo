/**
 * Ear trumpet: an old hearing horn on a display stand, a small earpiece, a
 * long thin tube and a wide flared bell. The pointer is the sound to catch:
 * the horn turns on its stand on a spring until the bell faces it. At rest
 * the bell is turned half toward the viewer, its rim bright. The slider is
 * how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is
 * on the floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 32, AZ = PZ + 6, REST = (78 * Math.PI) / 180, NS = 28;
const PROF = [[-34, 3.2], [-31.5, 3.2], [-29, 1.7], [-18, 1.7], [-6, 1.8], [2, 2], [8, 2.6], [13, 3.6], [17.5, 5], [21, 6.8], [24.5, 9.2], [27.5, 12], [30, 15]];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  const ext = [[-16, -16, 0], [16, 16, 0], [16, -16, 0], [-16, 16, 0]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([33 * Math.cos(a), 33 * Math.sin(a), AZ + 15], [33 * Math.cos(a), 33 * Math.sin(a), AZ - 15]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(16, 64), circ(14.8, 64), 0, 3));
  const post = solid(g);
  put(post, prism(P, front, circ(1.8, 20), circ(1.2, 20), 3, AZ - 1.2));
  const horn = mk("g", {}, g);
  const body = mk("path", { class: "sil" }, horn), mouth = mk("path", { class: "sil hi" }, horn), throat = mk("path", { class: "nf lo" }, horn);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = null, drawn = NaN, far = null;

  function ringPts(a, s, r) {
    const c = Math.cos(a), sn = Math.sin(a);
    return Array.from({ length: NS }, (_, i) => {
      const t = (i / NS) * Math.PI * 2, h = r * Math.cos(t);
      return P(s * c - h * sn, s * sn + h * c, AZ + r * Math.sin(t));
    });
  }

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const rs = PROF.map(([s, r]) => ringPts(a, s, r));
    const A = P(PROF[0][0] * Math.cos(a), PROF[0][0] * Math.sin(a), AZ), Z = P(30 * Math.cos(a), 30 * Math.sin(a), AZ);
    const dx = Z[0] - A[0], dy = Z[1] - A[1], n = [-dy, dx];
    const dot = (p) => p[0] * n[0] + p[1] * n[1];
    const L = [], R = [];
    for (const ring of rs) {
      let li = 0, ri = 0;
      ring.forEach((p, i) => { if (dot(p) > dot(ring[li])) li = i; if (dot(p) < dot(ring[ri])) ri = i; });
      L.push(ring[li]); R.push(ring[ri]);
    }
    // the bell's outer arc: the half of its rim that lies away from the tube
    const bell = rs[rs.length - 1], mid = (p) => p[0] * dx + p[1] * dy;
    let li = 0, ri = 0;
    bell.forEach((p, i) => { if (dot(p) > dot(bell[li])) li = i; if (dot(p) < dot(bell[ri])) ri = i; });
    const arcA = [], arcB = [];
    for (let i = li; i !== ri; i = (i + 1) % NS) arcA.push(bell[i]);
    for (let i = li; i !== ri; i = (i - 1 + NS) % NS) arcB.push(bell[i]);
    const avg = (arr) => arr.reduce((m, p) => m + mid(p), 0) / Math.max(1, arr.length);
    const arc = avg(arcA) > avg(arcB) ? arcA : arcB;
    body.setAttribute("d", poly([...L, ...arc, ...R.reverse()]));
    const facingViewer = Math.cos(a) + Math.sin(a) > 0;
    mouth.setAttribute("d", facingViewer ? poly(bell) : open([...arc, bell[ri]]));
    mouth.classList.toggle("nf", !facingViewer);
    throat.setAttribute("d", facingViewer ? poly(ringPts(a, 30, 13.6)) : "");
    if (facingViewer !== far) { far = facingViewer; if (facingViewer) horn.after(post.g); else post.g.after(horn); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const aim = over ? Math.atan2(over[1], over[0]) : REST;
    sp.t = sp.t + wrap(aim - sp.t);
    const deg = Math.round(((((aim * 180) / Math.PI) % 360) + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], AZ), r = Math.hypot(x, y); over = r > 4 && r < 70 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "eartrumpet",
  means: "An ear trumpet on a stand: the horn turns on a spring until its flared bell faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[272, 163], [128, 148], [205, 205], null],
  mount,
});
