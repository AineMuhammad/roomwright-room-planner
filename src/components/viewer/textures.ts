import * as THREE from "three";
import type { FloorPattern, MaterialDefinition, WallPattern } from "@/lib/materials";

type Pattern = FloorPattern | WallPattern;

/** How many metres one texture tile covers, per pattern. */
export const TILE_SIZE: Record<Pattern, number> = {
  planks: 2.4,
  tiles: 1.2,
  concrete: 3,
  carpet: 1,
  paint: 2,
  brick: 1.32,
};

/** Deterministic noise so textures look the same on every load. */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function shade(hex: string, amount: number) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return `#${c.getHexString()}`;
}

function speckle(ctx: CanvasRenderingContext2D, size: number, color: string, count: number, random: () => number) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.04 + random() * 0.08;
    ctx.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 2);
  }
  ctx.globalAlpha = 1;
}

function draw(ctx: CanvasRenderingContext2D, size: number, def: MaterialDefinition<Pattern>) {
  const random = seededRandom(def.id.length * 7919 + def.color.charCodeAt(1));
  ctx.fillStyle = def.color;
  ctx.fillRect(0, 0, size, size);

  switch (def.pattern) {
    case "planks": {
      const rows = 12;
      const h = size / rows;
      for (let r = 0; r < rows; r++) {
        const offset = random() * size;
        for (let k = -1; k < 2; k++) {
          const x = offset + (k * size) / 1.5;
          ctx.fillStyle = shade(def.color, (random() - 0.5) * 0.08);
          ctx.fillRect(x, r * h, size / 1.5, h);
          ctx.fillStyle = def.accent;
          ctx.fillRect(x, r * h, 1.5, h);
        }
        ctx.fillStyle = def.accent;
        ctx.fillRect(0, r * h, size, Math.max(1, size / 512));
        for (let g = 0; g < 6; g++) {
          ctx.globalAlpha = 0.12;
          ctx.fillRect(0, r * h + random() * h, size, 1);
          ctx.globalAlpha = 1;
        }
      }
      break;
    }
    case "tiles": {
      const n = 2;
      const t = size / n;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          ctx.fillStyle = shade(def.color, (random() - 0.5) * 0.04);
          ctx.fillRect(i * t, j * t, t, t);
        }
      }
      ctx.fillStyle = def.accent;
      const grout = Math.max(2, size / 128);
      for (let i = 0; i <= n; i++) {
        ctx.fillRect(i * t - grout / 2, 0, grout, size);
        ctx.fillRect(0, i * t - grout / 2, size, grout);
      }
      speckle(ctx, size, "#000", size * 2, random);
      break;
    }
    case "concrete":
      speckle(ctx, size, def.accent, size * 12, random);
      speckle(ctx, size, "#ffffff", size * 6, random);
      break;
    case "carpet":
      speckle(ctx, size, def.accent, size * 30, random);
      speckle(ctx, size, "#ffffff", size * 10, random);
      break;
    case "paint":
      speckle(ctx, size, def.accent, size * 4, random);
      break;
    case "brick": {
      const rows = 20;
      const h = size / rows;
      const w = size / 5;
      ctx.fillStyle = def.accent;
      ctx.fillRect(0, 0, size, size);
      for (let r = 0; r < rows; r++) {
        const offset = r % 2 ? w / 2 : 0;
        for (let x = -w; x < size + w; x += w) {
          ctx.fillStyle = shade(def.color, (random() - 0.5) * 0.12);
          ctx.fillRect(x + offset + 1.5, r * h + 1.5, w - 3, h - 3);
        }
      }
      break;
    }
  }
}

const cache = new Map<string, THREE.CanvasTexture>();

/** Generates (and caches) a seamless tiling texture for a material definition. */
export function materialTexture(def: MaterialDefinition<Pattern>, size: number): THREE.CanvasTexture {
  const key = `${def.id}:${size}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!, size, def);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const repeat = 1 / TILE_SIZE[def.pattern];
  texture.repeat.set(repeat, repeat);
  cache.set(key, texture);
  return texture;
}
