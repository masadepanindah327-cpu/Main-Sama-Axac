"use client";
import { useEffect, useRef, useState } from "react";

// A real 3D chessboard. Three.js loads only when this view opens. Pieces are built from lathe profiles and a few boxes,
// so there are no model files to download. Taps are ray-cast onto the squares and handed back as "e4" style names.
const VIEWS = {
  putih: { pos: [0, 11.2, 10.4], look: [0, 0, 0.5] },
  atas: { pos: [0, 13.5, 0.01], look: [0, 0, 0] },
  hitam: { pos: [0, 11.2, -10.4], look: [0, 0, -0.5] },
};
const LABEL = { putih: "Sisi putih", atas: "Dari atas", hitam: "Sisi hitam" };
const FILES = "abcdefgh";
const sqName = (c, r) => FILES[c] + (8 - r);
const toXZ = (c, r) => [c - 3.5, r - 3.5];

export default function Chess3D({ board, selected, hints, last, disabled, onSquare, startView = "putih" }) {
  const host = useRef(null);
  const api = useRef(null);
  const latest = useRef({});
  const [view, setView] = useState(startView);
  const [state, setState] = useState("loading");
  latest.current = { board, selected, hints, last, disabled, onSquare };

  useEffect(() => {
    let gone = false, frame = 0, cleanup = () => {};
    (async () => {
      let THREE;
      try { THREE = await import("three"); } catch { if (!gone) setState("error"); return; }
      if (gone) return;
      const el = host.current;
      const lite = document.documentElement.dataset.perf === "lite";
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: !lite, alpha: true, powerPreference: "high-performance" }); } catch { setState("error"); return; }
      renderer.setPixelRatio(lite ? 1 : Math.min(devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
      renderer.shadowMap.enabled = !lite;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:manipulation;border-radius:18px";
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
      scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3a2a20, 0.55));
      const sun = new THREE.DirectionalLight(0xfff4e0, 1.25);
      sun.position.set(-5, 11, 6); sun.castShadow = !lite;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
      scene.add(sun);

      const tiles = [], tileOf = {};
      const light = new THREE.Color(0xf0d9b0), dark = new THREE.Color(0xa56a3c);
      const tileGeo = new THREE.BoxGeometry(1, 0.22, 1);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const m = new THREE.Mesh(tileGeo, new THREE.MeshStandardMaterial({ color: (r + c) % 2 ? dark : light, roughness: 0.55 }));
        const [x, z] = toXZ(c, r);
        m.position.set(x, -0.11, z); m.receiveShadow = true; m.userData.sq = sqName(c, r); m.userData.base = m.material.color.clone();
        scene.add(m); tiles.push(m); tileOf[m.userData.sq] = m;
      }
      const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.5, 9.2), new THREE.MeshStandardMaterial({ color: 0x5a3519, roughness: 0.6 }));
      frameMesh.position.y = -0.38; frameMesh.receiveShadow = true; scene.add(frameMesh);

      const mats = {
        w: new THREE.MeshStandardMaterial({ color: 0xefe3c4, roughness: 0.42, metalness: 0.08 }),
        b: new THREE.MeshStandardMaterial({ color: 0x1d4a5c, roughness: 0.32, metalness: 0.25 }),
      };
      const V = (r, y) => new THREE.Vector2(r, y);
      const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => V(r, y)), lite ? 12 : 24);
      const base = [[0, 0], [0.36, 0], [0.38, 0.05], [0.34, 0.1], [0.26, 0.16]];
      const profiles = {
        p: [...base, [0.14, 0.3], [0.12, 0.42], [0.2, 0.46], [0.2, 0.5], [0.12, 0.54], [0, 0.54]],
        r: [...base, [0.23, 0.3], [0.2, 0.62], [0.3, 0.68], [0.3, 0.84], [0.2, 0.84], [0.2, 0.78], [0, 0.78]],
        b: [...base, [0.16, 0.3], [0.12, 0.55], [0.22, 0.62], [0.2, 0.78], [0.1, 0.95], [0.12, 1.0], [0, 1.02]],
        q: [...base, [0.18, 0.3], [0.13, 0.6], [0.28, 0.8], [0.34, 1.0], [0.2, 1.0], [0.14, 1.06], [0, 1.06]],
        k: [...base, [0.18, 0.3], [0.14, 0.62], [0.28, 0.82], [0.3, 1.0], [0.16, 1.04], [0, 1.04]],
      };
      const geos = Object.fromEntries(Object.entries(profiles).map(([k, p]) => [k, lathe(p)]));
      const box = (w, h, d, x, y, z, mat, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = !lite; return m; };
      function makePiece(type, color) {
        const mat = mats[color], g = new THREE.Group();
        const add = (geo) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !lite; g.add(m); };
        if (type === "n") {
          add(lathe([...base, [0.2, 0.28], [0, 0.3]]));
          g.add(box(0.3, 0.55, 0.26, -0.02, 0.52, 0, mat, 0.12));
          g.add(box(0.46, 0.24, 0.24, 0.12, 0.86, 0, mat, -0.25));
          g.add(box(0.14, 0.14, 0.2, 0.34, 0.8, 0, mat, -0.25));
          g.add(box(0.08, 0.16, 0.06, -0.06, 1.0, 0.07, mat)); g.add(box(0.08, 0.16, 0.06, -0.06, 1.0, -0.07, mat));
        } else {
          add(geos[type]);
          if (type === "r") for (const [x, z] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) g.add(box(0.1, 0.12, 0.1, x, 0.88, z, mat));
          if (type === "b") { const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), mat); s.position.y = 1.08; g.add(s); }
          if (type === "q") { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat); s.position.set(Math.cos(a) * 0.18, 1.08, Math.sin(a) * 0.18); g.add(s); } }
          if (type === "k") { g.add(box(0.1, 0.34, 0.1, 0, 1.22, 0, mat)); g.add(box(0.3, 0.1, 0.1, 0, 1.26, 0, mat)); }
        }
        g.scale.setScalar(1.3);
        if (color === "b") g.rotation.y = Math.PI;
        return g;
      }

      const pieceGroup = new THREE.Group(); scene.add(pieceGroup);
      const marks = new THREE.Group(); scene.add(marks);
      const hintMat = new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.85 });
      const takeMat = new THREE.MeshBasicMaterial({ color: 0xff5470, transparent: true, opacity: 0.9 });
      let shown = "", pop = null;
      function sync() {
        const { board: b, selected: sel, hints: hs, last: lm } = latest.current;
        const key = JSON.stringify([b.map((row) => row.map((p) => (p ? p.color + p.type : ""))), sel, hs, lm]);
        if (key === shown) return;
        const prevLast = shown ? JSON.parse(shown)[3] : null;
        shown = key;
        pieceGroup.clear(); marks.clear();
        tiles.forEach((t) => t.material.color.copy(t.userData.base));
        const hint = new Set(hs || []);
        b.forEach((row, r) => row.forEach((p, c) => {
          const sq = sqName(c, r), [x, z] = toXZ(c, r);
          if (p) { const g = makePiece(p.type, p.color); g.position.set(x, 0, z); g.userData.sq = sq; pieceGroup.add(g); if (hint.has(sq)) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 28), takeMat); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.05, z); marks.add(ring); } }
          else if (hint.has(sq)) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16), hintMat); d.position.set(x, 0.03, z); marks.add(d); }
          if (sq === sel) tileOf[sq].material.color.set(0xfacc15);
          else if (lm && (sq === lm[0] || sq === lm[1])) tileOf[sq].material.color.lerp(new THREE.Color(0xfde68a), 0.55);
        }));
        if (lm && lm[1] && JSON.stringify(prevLast) !== JSON.stringify(lm)) pop = { sq: lm[1], t: 0 };
      }

      function resize() {
        const w = el.clientWidth || 300;
        renderer.setSize(w, w, false);
        camera.aspect = 1; camera.updateProjectionMatrix();
      }
      resize();
      const ro = new ResizeObserver(resize); ro.observe(el);

      const cur = { pos: new THREE.Vector3(...VIEWS.putih.pos), look: new THREE.Vector3(...VIEWS.putih.look) };
      const want = { pos: new THREE.Vector3(...VIEWS[startView].pos), look: new THREE.Vector3(...VIEWS[startView].look) };
      api.current = { setView(v) { want.pos.set(...VIEWS[v].pos); want.look.set(...VIEWS[v].look); } };
      cur.pos.copy(want.pos); cur.look.copy(want.look);

      const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
      let down = null;
      const pd = (e) => { down = [e.clientX, e.clientY]; };
      const pu = (e) => {
        if (!down || latest.current.disabled) return;
        if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) { down = null; return; }
        down = null;
        const rect = renderer.domElement.getBoundingClientRect();
        pt.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        ray.setFromCamera(pt, camera);
        const hit = ray.intersectObjects([...pieceGroup.children, ...tiles], true)[0];
        if (!hit) return;
        let o = hit.object; while (o && !o.userData.sq) o = o.parent;
        if (o) latest.current.onSquare(o.userData.sq);
      };
      renderer.domElement.addEventListener("pointerdown", pd);
      renderer.domElement.addEventListener("pointerup", pu);

      let t0 = performance.now(), ready = false;
      const loop = (now) => {
        frame = requestAnimationFrame(loop);
        const dt = Math.min((now - t0) / 1000, 0.1); t0 = now;
        sync();
        cur.pos.lerp(want.pos, 1 - Math.exp(-dt * 5)); cur.look.lerp(want.look, 1 - Math.exp(-dt * 5));
        camera.position.copy(cur.pos); camera.lookAt(cur.look);
        if (pop) {
          pop.t += dt * 4;
          const g = pieceGroup.children.find((p) => p.userData.sq === pop.sq);
          if (g) { const k = pop.t >= 1 ? 0 : Math.sin(pop.t * Math.PI); g.position.y = k * 0.35; }
          if (pop.t >= 1) pop = null;
        }
        renderer.render(scene, camera);
        if (!ready) { ready = true; setState("ready"); }
      };
      frame = requestAnimationFrame(loop);
      cleanup = () => {
        cancelAnimationFrame(frame); ro.disconnect();
        renderer.domElement.removeEventListener("pointerdown", pd); renderer.domElement.removeEventListener("pointerup", pu);
        scene.traverse((o) => { o.geometry?.dispose?.(); });
        renderer.dispose(); renderer.domElement.remove();
      };
    })();
    return () => { gone = true; cancelAnimationFrame(frame); cleanup(); };
  }, []);

  useEffect(() => { api.current?.setView(view); }, [view]);

  return (
    <div className="chess3d">
      <div ref={host} className="c3d-host" role="application" aria-label="Papan catur 3D. Ketuk petak untuk memilih dan melangkah.">
        {state === "loading" && <p className="c3d-note" aria-busy="true">Memuat papan 3D...</p>}
        {state === "error" && <p className="c3d-note" role="alert">Perangkat ini tidak bisa menampilkan 3D. Pakai tampilan biasa.</p>}
      </div>
      <div className="camrow" role="radiogroup" aria-label="Sudut kamera catur">
        {Object.keys(VIEWS).map((v) => <button key={v} type="button" role="radio" aria-checked={view === v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{LABEL[v]}</button>)}
      </div>
    </div>
  );
}
