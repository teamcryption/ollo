/**
 * Cruise terminal: a tall white ship alongside a quay, cabins in rows, boats
 * slung under the decks and a raked funnel, and on the quay a vaulted glass
 * terminal with three telescopic gangways. The gangway nearest the pointer
 * runs out to where the pointer is, as far as the ship's door, and the others
 * follow less. At rest one is docked, bright, the others part way out. The
 * slider is how far a gangway may reach.
 *
 * The pattern: a row picked on one fixed plane, a spring on each length.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: boxes, drums, round bars and face lines, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 0.8) => {
    const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1, R1 = R) => {
    const s = solid(to), foot = at(circ(R, 32), x, y), top = at(circ(R1, 32), x, y), b = Math.min(1, R1 * 0.3);
    put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(at(circ(R1 - b, 32), x, y), front), z1)) });
    return s;
  };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 24 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 12), b + r * S * Math.sin(i * Math.PI / 12)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (pts) => open(pts.map((p) => P(...p)));
  return { P, front, path, box, at, drum, bar, line };
}

const S = 1.48, X = 160, Y = 132, Q = 12, GZ = 20, ROOT = 72, SHIP = 35.5, BAYS = [34, 74, 114], REST = [0.45, 1, 0.12];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  let reach = value, over = null;
  fit(C, [[0, 0, 0], [X, 0, 0], [0, Y, 0], [X, Y, 0], [34, 20, 92]], 200, 164);
  const { P, path, box, bar, line } = kit(C, S);
  const g = mk("g", {}, svg), at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  box(g, 0, 0, X, Y, 0, 4, 4);
  // the ship: a flared hull, its bow toward +x, under four decks of cabins
  const plan = (k) => fillet([[6, 5], [118, 5], [156 - k * 12, 20], [118, 35], [6, 35]].map(([x, y]) => [x, 20 + (y - 20) * (1 - k * 0.08)]), [4, 30, 2, 30, 4]);
  path(g, poly(hull(at(plan(1), 4).concat(at(plan(0), 34)))), "sil");
  path(g, poly(at(plan(0.12), 34)));
  path(g, line([[7, 34.4, 10], [108, 34.4, 10]]) + line([[12, 35, 29], [112, 35, 29]]));
  const deck = (x0, x1, y0, y1, z0, z1) => {
    box(g, x0, y0, x1, y1, z0, z1, 3);
    let d = "";
    for (let x = x0 + 5; x < x1 - 3; x += 6) d += line([[x, y1, z0 + 2], [x, y1, z1 - 2]]);
    for (let y = y0 + 5; y < y1 - 2; y += 6) d += line([[x1, y, z0 + 2], [x1, y, z1 - 2]]);
    path(g, d);
  };
  deck(10, 124, 8, 33, 34, 42); deck(12, 118, 8, 33, 42, 50);
  for (const x of [20, 40, 60, 80]) path(g, bar([[x, 35, 40], [x + 11, 35, 40]], 2.6), "");
  deck(14, 110, 9, 32, 50, 58); box(g, 92, 5, 106, 36, 58, 65, 2); path(g, line([[106, 8, 62], [106, 33, 62]]) + line([[95, 36, 62], [103, 36, 62]]));
  deck(18, 72, 11, 30, 58, 65);
  path(g, bar([[99, 20, 65], [97, 20, 77]], 1), ""); path(g, bar([[98, 14, 73], [98, 26, 73]], 0.8), "");
  // the funnel, raked toward the stern
  const fun = (dx, z) => { const [o, i] = rings(34 + dx, 14, 52 + dx * 0.6, 27, 4, 1.4); return [o, i, z]; }, [fo] = fun(0, 65), [f1, fi] = fun(-7, 88);
  put(solid(g), { sil: poly(hull(ringAt(P, fo, 65).concat(ringAt(P, f1, 88)))), crease: poly(ringAt(P, fi, 88)) });
  path(g, line([[48.6, 27, 80], [33.4, 27, 80]]) + line([[49.4, 27, 76], [34.4, 27, 76]]));
  // the doors the gangways meet, then the quay with its bollards
  for (const x of BAYS) path(g, line([[x - 4, 35, 18], [x - 4, 35, 27], [x + 4, 35, 27], [x + 4, 35, 18], [x - 4, 35, 18]]), "nf");
  box(g, 0, 44, X, Y, 4, Q, 3);
  for (const x of [14, 54, 94, 134, 152]) { box(g, x - 2, 47, x + 2, 51, Q, Q + 3, 1.6); }
  // each gangway: a fixed stub on the terminal, two sliding tunnels and the hood that meets the ship
  const ways = BAYS.map((x) => {
    const k = mk("g", {}, g), hood = solid(k), tip = solid(k), feet = path(k, "", ""), mid = solid(k), slats = path(k, "", "nf lo");
    box(k, x - 8, ROOT, x + 8, 94, GZ - 2, GZ + 14, 1);
    return { x, hood, tip, mid, feet, slats, sp: spring(0), last: NaN };
  });
  // the terminal: a long vault with glazed ends and front
  const vault = (y0, y1, z0, h, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * i / n; return [(y0 + y1) / 2 - (y1 - y0) / 2 * Math.cos(t), z0 + h * Math.sin(t)]; });
  const X0 = 12, X1 = 138, Y0 = 92, Y1 = 124, WALL = 24, arch = vault(Y0, Y1, WALL, 11), end = (x, v) => [[Y0, Q], ...v, [Y1, Q]].map(([y, z]) => P(x, y, z));
  path(g, poly(hull(end(X0, arch).concat(end(X1, arch)))), "sil");
  path(g, line([[X0 + 0.5, Y1, WALL], [X1, Y1, WALL]]) + open(end(X1, arch).slice(1, -1)), "nf");
  path(g, [0.25, 0.5, 0.75].map((t) => { const x = X0 + (X1 - X0) * t; return line(arch.slice(5).map(([y, z]) => [x, y, z])); }).join(""));
  path(g, [0.25, 0.5, 0.75].map((t) => line([[X1, Y0 + 32 * t, Q + 0.5], [X1, Y0 + 32 * t, WALL + 11 * Math.sqrt(1 - (2 * t - 1) ** 2)]])).join("") + line([[X1, Y0, WALL], [X1, Y1, WALL]]));
  let glass = "";
  for (let x = X0 + 9; x < X1 - 4; x += 9) if (Math.abs(x - 75) > 12) glass += line([[x, Y1, Q + 1], [x, Y1, WALL - 1]]);
  path(g, glass);
  path(g, line([[66, Y1, Q], [66, Y1, 19.5]]) + line([[75, Y1, Q], [75, Y1, 19.5]]) + line([[84, Y1, Q], [84, Y1, 19.5]]), "nf");
  box(g, 62, Y1, 88, Y1 + 6, 20, 22.5, 1);

  const B = register(stage, (dt) => {
    let more = false;
    for (const w of ways) {
      more = stepS(w.sp, dt) || more;
      const e = w.sp.x * reach;
      if (e === w.last) continue;
      w.last = e;
      const { x } = w, y = ROOT - 7 - (ROOT - 7 - SHIP) * e, m = y + (ROOT - y) * 0.5;
      const set = (s, x0, y0, x1, y1, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, 0.8, 0.8); put(s, prism(P, facing(C), o, i, z0, z1)); };
      set(w.hood, x - 8, y, x + 8, y + 5, GZ - 2, GZ + 13);
      set(w.tip, x - 5, y + 5, x + 5, m + 1, GZ, GZ + 9.5);
      set(w.mid, x - 6.5, m, x + 6.5, ROOT + 0.5, GZ - 1, GZ + 11.5);
      w.feet.setAttribute("d", [-4.5, 4.5].map((u) => bar([[x + u, m + 3, Q + 1.4], [x + u, m + 3, GZ]], 1.4)).join(""));
      let d = "";
      for (let v = m + 3; v < ROOT - 1; v += 4) d += line([[x + 6.5, v, GZ + 3], [x + 6.5, v, GZ + 8.5]]);
      w.slats.setAttribute("d", d);
    }
    return more;
  });
  bag.add(B.unregister);
  function retarget() {
    const pick = over ? BAYS.reduce((m, x, i) => (Math.abs(x - over[0]) < Math.abs(BAYS[m] - over[0]) ? i : m), 0) : 1;
    const e = over ? clamp((ROOT - 7 - over[1]) / (ROOT - 7 - SHIP), 0, 1) : 0;
    ways.forEach((w, i) => {
      w.sp.t = over ? e * [1, 0.6, 0.3][Math.abs(i - pick)] : REST[i];
      for (const s of [w.hood, w.tip, w.mid]) s.sil.classList.toggle("hi", i === pick);
    });
    read.textContent = over ? Math.round(e * reach * 18) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], GZ + 10); over = q[0] > -20 && q[0] < 190 && q[1] > -30 && q[1] < 150 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "cruiseterminal",
  means: "A cruise terminal: the gangway nearest the pointer runs out from the glass hall to the ship's side.",
  rules: [1, 3, 4, 6],
  range: [0.7, 1, 1],
  tour: [[160, 150], [200, 160], [250, 190], null],
  mount,
});
