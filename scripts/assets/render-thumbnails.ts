/**
 * Renders a transparent 3/4-view PNG thumbnail for every catalog model using
 * headless Chromium. Run after `pnpm assets:models` or when adding your own models.
 * Usage: pnpm assets:thumbnails
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { catalogManifestSchema } from "../../src/lib/catalog/schema";

const SIZE = 256;
const root = path.resolve(import.meta.dirname, "../..");
const threeRoot = path.join(root, "node_modules/three");
const manifest = catalogManifestSchema.parse(
  JSON.parse(await readFile(path.join(root, "src/catalog/manifest.json"), "utf8")),
);

const pageHtml = `<!doctype html><html><body style="margin:0;background:transparent">
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(${SIZE}, ${SIZE});
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const loader = new GLTFLoader();
window.renderModel = async (url) => {
  const gltf = await loader.loadAsync(url);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(3, 5, 4);
  scene.add(sun);
  scene.add(gltf.scene);
  const box = new THREE.Box3().setFromObject(gltf.scene);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  const dir = new THREE.Vector3(0.9, 0.75, 1.2).normalize();
  const dist = sphere.radius / Math.sin((camera.fov * Math.PI) / 360) * 1.05;
  camera.position.copy(sphere.center).addScaledVector(dir, dist);
  camera.lookAt(sphere.center);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
};
window.ready = true;
</script></body></html>`;

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
const page = await browser.newPage();
await page.route("http://thumbs.local/**", async (route) => {
  const url = new URL(route.request().url());
  if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: pageHtml });
  if (url.pathname.startsWith("/three/")) {
    const body = await readFile(path.join(threeRoot, url.pathname.slice("/three/".length)));
    return route.fulfill({ contentType: "text/javascript", body });
  }
  const body = await readFile(path.join(root, "public", url.pathname));
  return route.fulfill({ contentType: "model/gltf-binary", body });
});
await page.goto("http://thumbs.local/");
await page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready === true);

for (const item of manifest.items) {
  const dataUrl = await page.evaluate(
    (model) => (window as unknown as { renderModel: (u: string) => Promise<string> }).renderModel(model),
    item.model,
  );
  const file = path.join(root, "public", item.thumbnail);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(dataUrl.split(",")[1]!, "base64"));
  console.log(`✓ ${item.thumbnail}`);
}
await browser.close();
