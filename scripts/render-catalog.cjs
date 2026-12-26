// Build-time only. Uses the repository's Three.js and Playwright Chromium.
// node scripts/render-catalog.cjs [id ...]  (no arguments renders the entire catalog)
"use strict";
const { launch, root, courses, path, fs } = require("./lesson-checks.cjs");
const args = process.argv.slice(2);
const selected = args[0] === "--experiments" ? courses.filter(c => c.labId).map(c => c.id) : args;
const experimental = path.join(root,"simulators","experiments","cg");
const ids = courses.map((c) => c.id);
for (const id of selected) if (!ids.includes(id)) throw Error("Unknown lesson " + id);
const target = path.join(root, "assets", "cg");

async function main() {
  fs.mkdirSync(target, { recursive: true });
  fs.mkdirSync(experimental, { recursive: true });
  const browser = await launch();
  try {
    const page = await browser.newPage();
    page.on("pageerror", (err) => {
      throw err;
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") console.error(msg.text());
    });
    await page.addScriptTag({ path: path.join(root, "assets/vendor/three-0.149.0.min.js") });
    await page.addScriptTag({ path: path.join(root, "simulators/coil-ring-induction/field.js") });
    // Share the studio's mesh constructors. The original scenes stay unchanged.
    const original = fs.readFileSync(path.join(__dirname,"preview-scenes.cjs"),"utf8");
    const pivot = "  switch (id) {";
    if (!original.includes(pivot)) throw Error("Missing studio scene dispatch");
    const laboratory = require("./experiments/scenes.cjs").toString();
    const extra = `  if (id.startsWith("exp-")) return (${laboratory})(id.slice(4).toUpperCase(),T,
      {group,eye,space,mat,glass,shine,mesh,box,ball,rod,curve,tube,ring,arrow,dash,rotate,coil,platform,
       trolley,tracks,section,rail,wave,atom,pulse,wire,pulley,bob,cell,resistor,plates,inductor,
       blue,orange,gold,red,teal,cyan,purple,copper,iron,ink,silver,chalk,rubber});\n`;
    await page.addScriptTag({content: original.replace(pivot, () => extra + pivot)});
    await page.evaluate(() => {
      const T = window.THREE,
        width = 640,
        height = 320,
        scale = 2;
      T.ColorManagement.legacyMode = false;
      const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setSize(width * scale, height * scale);
      renderer.outputEncoding = T.sRGBEncoding;
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      // A small studio light tent. Only reflected; no external textures, fonts or HDRI.
      const tent = new T.Scene();
      tent.background = new T.Color("#687892");
      for (const [x, y, z, w, h, c] of [
        [0, 4, 1, 9, 5, 3.4],
        [-4, 2, 1, 3, 7, 4.1],
        [4, 0.7, 2, 0.72, 5, 4],
        [3, 1, -4, 5, 2, 3.5],
        [0, -3, 0, 12, 8, 0.72],
        [0, 1, 5, 6, 2, 0.23],
      ]) {
        const card = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshBasicMaterial({ color: new T.Color(c, c, c) }),
        );
        card.position.set(x, y, z);
        card.lookAt(0, 0, 0);
        tent.add(card);
      }
      const pmrem = new T.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(tent, 0.035).texture;
      pmrem.dispose();
      const out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const ctx = out.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      window.previewRender = (id) => {
        const { group, eye, space } = window.createLessonScene(id, T);
        const scene = new T.Scene();
        scene.add(group);
        scene.environment = environment;
        const camera = new T.OrthographicCamera(-2, 2, 1, -1, 0.01, 100);
        camera.position
          .set(...eye)
          .normalize()
          .multiplyScalar(30);
        camera.lookAt(0, 0, 0);
        camera.updateMatrixWorld();
        group.updateMatrixWorld(true);
        // Fit actual vertices instead of fitting empty corners of a 3D box.
        const extent = new T.Box3(),
          world = new T.Box3(),
          p = new T.Vector3();
        group.traverse((obj) => {
          if (!obj.geometry) return;
          const pos = obj.geometry.getAttribute("position");
          for (let i = 0; i < pos.count; i++) {
            p.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            world.expandByPoint(p);
            extent.expandByPoint(p.applyMatrix4(camera.matrixWorldInverse));
          }
        });
        const size = extent.getSize(new T.Vector3()),
          center = extent.getCenter(new T.Vector3());
        if (!Number.isFinite(size.x) || size.x <= 0 || size.y <= 0) throw Error("Empty scene " + id);
        const hh = Math.max(size.x / 3.52, size.y / 1.69);
        camera.left = center.x - hh * 2;
        camera.right = center.x + hh * 2;
        camera.top = center.y + hh * 0.965;
        camera.bottom = center.y - hh * 1.035;
        camera.updateProjectionMatrix();
        const key = new T.DirectionalLight(0xfff2e0, 1.04);
        key.position.set(-3, 8, 4.5);
        key.castShadow = true;
        key.shadow.mapSize.set(1536, 1536);
        Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 25 });
        key.shadow.bias = -0.00022;
        key.shadow.normalBias = 0.009;
        const rim = new T.DirectionalLight(0xb8dcff, 0.68);
        rim.position.set(2, 3, -4);
        const fill = new T.HemisphereLight(0xf7fbff, 0xe0eaff, 0.34);
        scene.add(key, rim, fill);
        const floor = new T.Mesh(
          new T.PlaneGeometry(125, 125),
          new T.ShadowMaterial({ opacity: 0.25, color: 0x0c284a }),
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = world.min.y - 0.006;
        floor.receiveShadow = true;
        scene.add(floor);
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, space ? "#0d1f39" : "#e4ebf4");
        bg.addColorStop(0.58, space ? "#132f52" : "#f6f9fd");
        bg.addColorStop(1, space ? "#183b5b" : "#e4ecf5");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);
        if (space) {
          for (let i = 0; i < 65; i++) {
            ctx.fillStyle = "rgba(230,246,255," + (0.2 + 0.55 * ((i * 0.651) % 1)) + ")";
            ctx.beginPath();
            ctx.arc(
              ((i * 0.5331) % 1) * width,
              ((i * i * 0.235) % 1) * height,
              0.5 + ((i * 0.62) % 1),
              0,
              2 * Math.PI,
            );
            ctx.fill();
          }
        } else {
          // Preserve the shadows of the apparatus alone for a soft tabletop pass.
          const mats = new Set();
          group.traverse((o) => {
            if (o.material) {
              mats.add(o.material);
              o.material.colorWrite = false;
            }
          });
          renderer.render(scene, camera);
          ctx.filter = "blur(7px)";
          ctx.drawImage(renderer.domElement, 0, 0, width, height);
          ctx.filter = "blur(2px)";
          ctx.globalAlpha = 0.52;
          ctx.drawImage(renderer.domElement, 0, 0, width, height);
          ctx.filter = "none";
          ctx.globalAlpha = 1;
          for (const m of mats) m.colorWrite = true;
        }
        floor.visible = false;
        renderer.render(scene, camera);
        ctx.drawImage(renderer.domElement, 0, 0, width, height);
        const data = out.toDataURL("image/webp", 0.928);
        scene.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        key.shadow.dispose();
        renderer.renderLists.dispose();
        if (!data.startsWith("data:image/webp;base64,")) throw Error("WebP unavailable");
        return data.split(",")[1];
      };
    });
    let count = 0,
      total = 0;
    for (const id of selected.length ? selected : ids) {
      const image = Buffer.from(await page.evaluate((id) => window.previewRender(id), id), "base64");
      if (image.length < 1600) throw Error("Unexpectedly small image " + id);
      fs.writeFileSync(path.join(id.startsWith("exp-") ? experimental : target, id + ".webp"), image);
      total += image.length;
      if (++count % 10 === 0) console.log(count, id);
    }
    console.log(count + " CG previews, " + (total / 1024).toFixed(1) + " KiB");
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
