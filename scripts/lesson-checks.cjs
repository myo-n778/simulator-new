// Manual browser regression checks. Requires Node.js, Playwright and Chromium.
"use strict";
const { chromium, webkit } = require("playwright");
const path = require("path"),
  fs = require("fs"),
  vm = require("vm");
const root = path.resolve(__dirname, "..");
const courses = JSON.parse(fs.readFileSync(root + "/data/simulators.json"));
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(root + "/3d/topics.js", "utf8"), ctx);
// The laboratory has its own route, controls and regression suite.
const labCourses = courses.filter((x) => x.labId);
const versions = courses.filter((x) => !x.labId).flatMap((x) => [
  { ...x, key: x.id },
  ...(x.reRoute ? [{ ...x, route: x.reRoute, key: x.id + "-re" }] : []),
]);
for (const [id, title, category, url] of ctx.window.physics3DTopics)
  if (!courses.find((x) => x.id === id)?.standalone3D)
    versions.push({ key: id + "-3d", id, title, category, route: url ? "./3d/" + url : "./3d/index.html#" + id });
for (const route of [
  "double-spring/ver0.01.html",
  "loop-coaster/coaster1.00.html",
  "momentum/momentamsimver1.00.html",
  "projectile/Re-projectile.html",
])
  versions.push({
    key: route.split("/")[0] + "-archive",
    id: route.split("/")[0],
    route: "./simulators/" + route,
  });
const base = process.argv[2] || "http://127.0.0.1:8765/",
  label = process.argv[3] || "run";
const launch = () =>
  process.env.SIM_BROWSER === "webkit"
    ? webkit.launch({ headless: true })
    : chromium.launch({
        channel: process.env.CHROME_CHANNEL || undefined,
        headless: true,
        args: [
          "--enable-unsafe-swiftshader",
          "--disable-background-timer-throttling",
          "--disable-backgrounding-occluded-windows",
        ],
      });
if (!/^[\w-]+$/.test(label)) throw new Error("Use a simple run label");
const dump = (name, a) => {
  if (!process.env.SIM_RESULTS) return;
  const dir = path.resolve(process.env.SIM_RESULTS);
  if (dir === root || dir.startsWith(root + path.sep)) throw new Error("Keep test logs outside the public tree");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name + ".json"), JSON.stringify(a, null, 2));
};
async function each(list, fn, concurrency = 4) {
  let next = 0;
  const res = new Array(list.length);
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (next < list.length) {
        const i = next++;
        try {
          res[i] = await fn(list[i], i);
        } catch (e) {
          console.log("FAIL", list[i].key, e.message.slice(0, 180));
          res[i] = { key: list[i].key, error: e.message.slice(0, 350) };
        }
      }
    }),
  );
  return res;
}
module.exports = { root, base, label, versions, courses, labCourses, launch, dump, each, fs, path };
