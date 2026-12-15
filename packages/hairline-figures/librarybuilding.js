/**
 * Library hall: two floors of books along one wall, a gallery with a railing
 * between them, tall arched windows on the other wall and a reading table in
 * front. A ladder leans on the gallery and rolls to where the pointer is;
 * the books it passes ease out of their shelves, most at the ladder. At rest
 * it stands near the left, bright. The slider is how far the books come out.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 116, D = 72, H = 80, BAYS = 8, BW = 14, LW = 13, REST = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-4, -4, -4], [W, -4, -4], [-4, D, -4], [W, D, -4], [-4, -4, H]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const pr = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, a, i, z0, z1); };
  const box = (p, ...a) => { const s = solid(p); put(s, pr(...a)); return s; };
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const V = (pts) => pts.map((q) => P(...q));
  box(g, -4, -4, W, D, -4, 0, 2, 1.2);
  box(g, -4, -4, 0, D, 0, H, 1, 0.8);
  box(g, 0, -4, W, 0, 0, H, 1, 0.8);

  // two tall arched windows in the side wall
  const win = (y, k) => { const a = [P(0, y + 7 - k, 16 + k)]; for (let i = 0; i <= 14; i++) { const t = (i / 14) * Math.PI; a.push(P(0, y + (7 - k) * Math.cos(t), 58 + (7 - k) * Math.sin(t))); } return a.concat([P(0, y - 7 + k, 16 + k)]); };
  for (const y of [32, 52]) {
    path(poly(win(y, 0)), "nf");
    path(poly(win(y, 1.6)) + seg(P(0, y, 18), P(0, y, 63)) + [30, 44, 58].map((z) => seg(P(0, y - 5.4, z), P(0, y + 5.4, z))).join(""), "nf lo");
  }

  // a floor of shelves: a case, its boards and books, and one set of books a bay that can come out
  const sets = [];
  let s = 7;
  const tier = (y, z0, z1, rows) => {
    box(g, 2, 0, W - 1, y, z0, z1, 1, 0.8);
    let sh = "", bk = "";
    for (let b = 1; b < BAYS; b++) sh += seg(P(2 + b * BW, y, z0 + 1), P(2 + b * BW, y, z1 - 1));
    rows.forEach((z, ri) => {
      sh += seg(P(3, y, z), P(W - 2, y, z));
      for (let b = 0; b < BAYS; b++) {
        const at = 3.2 + b * BW + ((b + ri) % 2 ? 1 : 6);
        for (let x = 3 + b * BW; x < (b + 1) * BW - 1;) {
          s = (s * 37 + 11) % 101;
          const w = 2 + (s % 2), h = 8 + (s % 3);
          bk += open(V([[x, y, z], [x, y, z + h], [x + w, y, z + h], [x + w, y, z]]));
          x += w + 0.3;
        }
        sets.push({ x: at, y, z, h: 9 + (b % 2) * 1.6, w: 4.4, mid: at + 2.2 });
      }
    });
    path(sh, "nf"); path(bk, "nf lo");
    for (const q of sets) if (!q.el) { q.el = solid(g); q.spine = path("", "nf lo", q.el.g); }
  };
  tier(9, 0, 33, [2, 13]);
  // the gallery's floor hides the top row's head, so the lower case carries two rows
  const upper = () => tier(7, 37, 76, [39, 51, 63]);
  box(g, 0, 0, W, 19, 33.5, 37, 1, 1);
  upper();
  // the railing on the gallery's edge
  let bal = "";
  for (let x = 4; x < W; x += 5.4) bal += seg(P(x, 18, 37), P(x, 18, 45));
  path(bal, "nf lo");
  box(g, 1, 17, W - 1, 19, 45, 46.4, 0.6, 0.5);

  // the ladder, then the table in front of it
  const FY = 37, TY = 19.6, TZ = 46, lean = (z) => FY - (FY - TY) * z / TZ;
  const lg = mk("g", {}, g), rungs = path("", "nf", lg), left = path("", "sil hi", lg), right = path("", "sil hi", lg);
  const stile = (x) => poly(hull(rrect(x, FY - 1.6, x + 2, FY + 1.6, 0.8, 3).map((q) => P(q.u, q.v, 0)).concat(rrect(x, TY - 1.2, x + 2, TY + 1.2, 0.8, 3).map((q) => P(q.u, q.v, TZ + 3)))));
  for (const [x, y] of [[38, 52], [38, 64], [98, 52], [98, 64]]) box(g, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, 13, 0.8, 0.5);
  box(g, 34, 49, 102, 67, 13, 15.5, 2, 1.2);
  for (const x of [50, 86]) {
    path(seg(P(x, 58, 15.5), P(x, 58, 23)), "nf");
    path(poly(hull([[4.4, 23], [2, 27]].flatMap(([r, z]) => circ(r, 18).map((q) => P(x + q.u, 58 + q.v, z))))), "");
  }
  path(poly(V([[62, 55, 16], [74, 55, 16], [74, 63, 16], [62, 63, 16]])), ""); path(seg(P(68, 55, 16), P(68, 63, 16)), "nf lo");

  function draw(x) {
    left.setAttribute("d", stile(x - LW / 2)); right.setAttribute("d", stile(x + LW / 2 - 2));
    let d = "";
    for (let z = 5; z < TZ; z += 5.6) d += seg(P(x - LW / 2 + 2, lean(z), z), P(x + LW / 2 - 2, lean(z), z));
    rungs.setAttribute("d", d);
    for (const q of sets) {
      const f = clamp(1.15 - Math.abs(q.mid - x) / 30, 0.04, 1), y = q.y + 0.6 + out * f * f;
      put(q.el, pr(q.x, q.y - 2, q.x + q.w, y, q.z, q.z + q.h, 0.5, 0.5));
      q.spine.setAttribute("d", seg(P(q.x + q.w / 2, y, q.z + 0.4), P(q.x + q.w / 2, y, q.z + q.h - 0.4)));
    }
  }

  const pos = spring(REST);
  let last = NaN, drawn = NaN;
  const B = register(stage, (dt) => {
    const moving = stepS(pos, dt);
    if (pos.x !== last || out !== drawn) { last = pos.x; drawn = out; draw(last); }
    return moving;
  });
  bag.add(B.unregister);
  function aim(p) {
    // the wall of books stands still: read the pointer along the foot of the ladder's rail

    pos.t = p ? clamp(W * (p[0] - A[0]) / (Z[0] - A[0]), 12, W - 12) : REST;
    read.textContent = p ? Math.round(pos.t / 6) + " m" : "rest";
    B.wake();
  }
  const A = P(0, 19, 37), Z = P(W, 19, 37);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { out = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "librarybuilding",
  means: "A two-level book hall: the ladder rolls to the pointer, and the books it stands at ease out of their shelves.",
  rules: [3, 5, 6, 8],
  range: [4, 8, 11],
  tour: [[300, 170], [230, 130], [260, 150], null],
  mount,
});
