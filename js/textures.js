// Procedural PBR Texture Generator (Albedo + Sobel Normal + Roughness + Sprite Maps)
(function (A) {
  'use strict';

  function hash2(x, y, seed) {
    let n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function valueNoise(x, y, seed, period) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const wrap = (k) => ((k % period) + period) % period;
    const x0 = wrap(xi), x1 = wrap(xi + 1);
    const y0 = wrap(yi), y1 = wrap(yi + 1);
    const a = hash2(x0, y0, seed);
    const b = hash2(x1, y0, seed);
    const c = hash2(x0, y1, seed);
    const d = hash2(x1, y1, seed);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }

  function fbmTileable(u, v, baseFreq, octaves, seed) {
    let sum = 0, amp = 0.5, norm = 0;
    let freq = baseFreq;
    for (let i = 0; i < octaves; i++) {
      sum += amp * valueNoise(u * freq, v * freq, seed + i * 19, freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm;
  }

  function createPBRSet(size, repeatX, repeatY, samplerFn, normalStrength) {
    const heightBuf = new Float32Array(size * size);
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = albedoCanvas.height = size;
    const aCtx = albedoCanvas.getContext('2d');
    const aImg = aCtx.createImageData(size, size);

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');
    const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const res = samplerFn(u, v);
        const idx = y * size + x;
        heightBuf[idx] = res.h;
        const p = idx * 4;
        aImg.data[p] = Math.max(0, Math.min(255, res.r | 0));
        aImg.data[p + 1] = Math.max(0, Math.min(255, res.g | 0));
        aImg.data[p + 2] = Math.max(0, Math.min(255, res.b | 0));
        aImg.data[p + 3] = 255;

        const rv = Math.max(0, Math.min(255, (res.rough * 255) | 0));
        rImg.data[p] = rImg.data[p + 1] = rImg.data[p + 2] = rv;
        rImg.data[p + 3] = 255;
      }
    }
    aCtx.putImageData(aImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    // Sobel Height -> Tangent Normal Map
    const normCanvas = document.createElement('canvas');
    normCanvas.width = normCanvas.height = size;
    const nCtx = normCanvas.getContext('2d');
    const nImg = nCtx.createImageData(size, size);
    const str = normalStrength || 2.5;
    const at = (x, y) => heightBuf[((y + size) % size) * size + ((x + size) % size)];

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const tl = at(x - 1, y - 1), t = at(x, y - 1), tr = at(x + 1, y - 1);
        const l = at(x - 1, y), r = at(x + 1, y);
        const bl = at(x - 1, y + 1), b = at(x, y + 1), br = at(x + 1, y + 1);
        const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
        const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
        let nx = -dx * str, ny = -dy * str, nz = 1.0;
        const inv = 1 / Math.hypot(nx, ny, nz);
        nx *= inv; ny *= inv; nz *= inv;
        const p = (y * size + x) * 4;
        nImg.data[p] = ((nx * 0.5 + 0.5) * 255) | 0;
        nImg.data[p + 1] = ((ny * 0.5 + 0.5) * 255) | 0;
        nImg.data[p + 2] = ((nz * 0.5 + 0.5) * 255) | 0;
        nImg.data[p + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);

    const setupTex = (canvas, isSRGB) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = 8;
      if (isSRGB && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      tex.needsUpdate = true;
      return tex;
    };

    return {
      map: setupTex(albedoCanvas, true),
      normalMap: setupTex(normCanvas, false),
      roughnessMap: setupTex(roughCanvas, false)
    };
  }

  function createSoftGlowTexture(innerColor, outerColor) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, innerColor || 'rgba(255,255,255,1)');
    g.addColorStop(0.35, outerColor || 'rgba(120,210,255,0.65)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  A.Textures = {
    cache: null,
    init() {
      if (this.cache) return this.cache;
      const sz = 256; // Fast generation (<120ms total) while rich with Sobel normals

      const stone = createPBRSet(sz, 2, 2, (u, v) => {
        const n1 = fbmTileable(u, v, 6, 4, 11);
        const n2 = fbmTileable(u, v, 18, 3, 27);
        const crack = Math.abs(fbmTileable(u, v, 8, 3, 41) - 0.5) < 0.03 ? -0.25 : 0;
        const h = n1 * 0.7 + n2 * 0.3 + crack;
        const c = 72 + h * 65;
        return { h, r: c * 0.96, g: c * 0.98, b: c * 1.05, rough: 0.78 - n2 * 0.2 };
      }, 3.6);

      const bark = createPBRSet(sz, 2, 4, (u, v) => {
        const furrow = fbmTileable(u * 2.2, v * 0.45, 10, 4, 73);
        const detail = fbmTileable(u, v, 24, 2, 91);
        const h = furrow * 0.8 + detail * 0.2;
        return { h, r: 44 + h * 55, g: 32 + h * 38, b: 22 + h * 26, rough: 0.92 - h * 0.12 };
      }, 4.5);

      const steel = createPBRSet(sz, 1, 1, (u, v) => {
        const damascus = Math.sin(u * 38 + fbmTileable(u, v, 6, 3, 101) * 14) * 0.5 + 0.5;
        const micro = fbmTileable(u, v, 28, 2, 113);
        const h = damascus * 0.35 + micro * 0.65;
        const base = 165 + damascus * 45 + micro * 25;
        return { h, r: base * 0.95, g: base * 0.98, b: base * 1.04, rough: 0.22 + micro * 0.16 };
      }, 1.4);

      const armorLeather = createPBRSet(sz, 2, 2, (u, v) => {
        const grain = fbmTileable(u, v, 16, 4, 151);
        const weave = (Math.sin(u * 64) * Math.sin(v * 64)) * 0.12;
        const h = grain * 0.85 + weave;
        return { h, r: 58 + h * 44, g: 46 + h * 34, b: 40 + h * 30, rough: 0.68 - grain * 0.18 };
      }, 2.4);

      const terrainDetail = createPBRSet(sz, 48, 48, (u, v) => {
        const n1 = fbmTileable(u, v, 8, 4, 203);
        const n2 = fbmTileable(u, v, 24, 3, 219);
        const h = n1 * 0.65 + n2 * 0.35;
        const c = 185 + h * 65;
        return { h, r: c, g: c, b: c, rough: 0.82 - n2 * 0.15 };
      }, 2.8);

      const glowParticle = createSoftGlowTexture('rgba(255,255,255,1)', 'rgba(90,200,255,0.65)');
      const emberParticle = createSoftGlowTexture('rgba(255,245,200,1)', 'rgba(255,120,30,0.65)');

      this.cache = { stone, bark, steel, armorLeather, terrainDetail, glowParticle, emberParticle };
      return this.cache;
    }
  };
})(window.AETHER = window.AETHER || {});
