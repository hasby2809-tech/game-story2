// 3D World, Multi-Biome Terrain, Props, Interactables, Weather & Day-Night Cycle
(function (A) {
  'use strict';

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Deterministic height function shared across terrain mesh, physics, props & AI
  function getBiomeWeights(x, z) {
    const out = {};
    let total = 0;
    for (const key in A.BIOMES) {
      const b = A.BIOMES[key];
      const dx = x - b.center.x;
      const dz = z - b.center.z;
      const d = Math.hypot(dx, dz);
      const w = Math.exp(-(d * d) / (2 * (b.radius * 0.65) * (b.radius * 0.65)));
      out[key] = w;
      total += w;
    }
    if (total < 1e-5) { out.elmoor = 1; total = 1; }
    for (const k in out) out[k] /= total;
    return out;
  }

  function getTerrainHeight(x, z) {
    const w = getBiomeWeights(x, z);
    // Base gentle rolling hills
    const base = Math.sin(x * 0.045) * Math.cos(z * 0.045) * 1.8 +
                 Math.sin(x * 0.11 + z * 0.09) * 0.55;

    const elmoorH = base * 0.85;
    const vharunH = -1.65 + Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.6;
    const kharnDist = Math.hypot(x - 95, z + 5);
    const kharnH = base * 0.9 + Math.max(0, (48 - kharnDist) * 0.16) + Math.abs(Math.sin(x * 0.09)) * 1.8;
    const zahraH = Math.sin(x * 0.08 + Math.cos(z * 0.06) * 2.0) * 1.9 + 0.6;
    const aurenDist = Math.hypot(x, z + 108);
    const aurenArena = aurenDist < 24 ? -1.8 : -1.8 + smoothstep(24, 48, aurenDist) * 3.5;

    let h = elmoorH * w.elmoor + vharunH * w.vharun + kharnH * w.kharn + zahraH * w.zahra + aurenArena * w.auren;

    // Flatten Watchpost camp plaza around (0, 10)
    const campD = Math.hypot(x - 0, z - 12);
    if (campD < 14) {
      h = h * smoothstep(6, 14, campD) + 1.1 * (1 - smoothstep(6, 14, campD));
    }

    // Outer world boundary mountain rim
    const edgeD = Math.max(Math.abs(x), Math.abs(z));
    if (edgeD > 158) {
      h += (edgeD - 158) * 1.1;
    }
    return h;
  }

  function getCurrentBiome(x, z) {
    let best = A.BIOMES.elmoor;
    let bestDist = Infinity;
    for (const k in A.BIOMES) {
      const b = A.BIOMES[k];
      const d = Math.hypot(x - b.center.x, z - b.center.z);
      if (d < bestDist) { bestDist = d; best = b; }
    }
    return best;
  }

  A.World = {
    getTerrainHeight,
    getCurrentBiome,
    getBiomeWeights,

    build(scene, sharedUniforms) {
      const tex = A.Textures.init();
      const props = [];
      const interactables = [];
      const colliders = [];

      // 1. Sky Dome
      const sky = A.Shaders.createSkyDome(sharedUniforms);
      scene.add(sky);

      // 2. Terrain Mesh (360 x 360)
      const size = 360, segs = 160;
      const geo = new THREE.PlaneGeometry(size, size, segs, segs);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);

      const cElmoor = new THREE.Color(0x364f30);
      const cVharun = new THREE.Color(0x253520);
      const cKharn = new THREE.Color(0xdbeafe);
      const cZahra = new THREE.Color(0xc79555);
      const cAuren = new THREE.Color(0x1f2238);
      const cTmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = getTerrainHeight(vx, vz);
        pos.setY(i, vy);

        const w = getBiomeWeights(vx, vz);
        colors[i * 3]     = cElmoor.r * w.elmoor + cVharun.r * w.vharun + cKharn.r * w.kharn + cZahra.r * w.zahra + cAuren.r * w.auren;
        colors[i * 3 + 1] = cElmoor.g * w.elmoor + cVharun.g * w.vharun + cKharn.g * w.kharn + cZahra.g * w.zahra + cAuren.g * w.auren;
        colors[i * 3 + 2] = cElmoor.b * w.elmoor + cVharun.b * w.vharun + cKharn.b * w.kharn + cZahra.b * w.zahra + cAuren.b * w.auren;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const terrainMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: tex.terrainDetail.map,
        normalMap: tex.terrainDetail.normalMap,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughnessMap: tex.terrainDetail.roughnessMap,
        roughness: 0.88,
        metalness: 0.06
      });
      A.Shaders.enhanceTerrainMaterial(terrainMat, sharedUniforms);

      const terrainMesh = new THREE.Mesh(geo, terrainMat);
      terrainMesh.receiveShadow = true;
      scene.add(terrainMesh);

      // 3. Water Plane (Swamp & Lakes & Sunken Pool)
      const waterGeo = new THREE.PlaneGeometry(340, 340, 84, 84);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = A.Shaders.createWaterMaterial(sharedUniforms);
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.position.y = -1.25;
      scene.add(waterMesh);

      // Reusable PBR Materials
      const stoneMat = new THREE.MeshStandardMaterial({
        map: tex.stone.map, normalMap: tex.stone.normalMap, roughnessMap: tex.stone.roughnessMap,
        roughness: 0.85, metalness: 0.1
      });
      const barkMat = new THREE.MeshStandardMaterial({
        map: tex.bark.map, normalMap: tex.bark.normalMap, roughness: 0.92
      });
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e3824, roughness: 0.85 });
      const snowPineMat = new THREE.MeshStandardMaterial({ color: 0x8bb4c9, roughness: 0.72 });
      const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6ccb8, roughness: 0.75 });
      const iceMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc, emissive: 0x0c4a6e, emissiveIntensity: 0.4,
        roughness: 0.18, metalness: 0.25, transparent: true, opacity: 0.88
      });
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xa855f7, emissive: 0x6b21a8, emissiveIntensity: 1.4,
        roughness: 0.2, metalness: 0.4
      });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.45,
        roughness: 0.28, metalness: 0.85
      });

      // Helper deterministic PRNG
      let seed = 4219;
      const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

      // 4. Elmoor Watchpost Camp Structures & Campfire
      const watchGroup = new THREE.Group();
      const postY = getTerrainHeight(0, 12);
      // Stone ruins wall segments
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.4;
        const px = Math.cos(ang) * 9.5;
        const pz = 12 + Math.sin(ang) * 9.5;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.4, 1.6), stoneMat);
        pillar.position.set(px, getTerrainHeight(px, pz) + 2.1, pz);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        watchGroup.add(pillar);
        colliders.push({ x: px, z: pz, r: 1.1 });
      }
      // Central Bonfire Shrine
      const fireRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.22, 8, 16), stoneMat);
      fireRing.rotation.x = Math.PI / 2;
      fireRing.position.set(0, postY + 0.15, 12);
      watchGroup.add(fireRing);

      const fireLight = new THREE.PointLight(0xff8c2b, 2.6, 24);
      fireLight.position.set(0, postY + 1.6, 12);
      watchGroup.add(fireLight);

      const fireCore = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 1.4, 7),
        new THREE.MeshBasicMaterial({ color: 0xffa726 })
      );
      fireCore.position.set(0, postY + 0.8, 12);
      watchGroup.add(fireCore);
      scene.add(watchGroup);

      // 5. Biome-specific Scenic Props
      // A) Elmoor Trees (45)
      for (let i = 0; i < 48; i++) {
        const a = rand() * Math.PI * 2;
        const r = 16 + rand() * 38;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const y = getTerrainHeight(x, z);
        if (y < -0.5) continue;
        const tree = new THREE.Group();
        const h = 4.5 + rand() * 3.5;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, h * 0.55, 7), barkMat);
        trunk.position.y = h * 0.27;
        trunk.castShadow = true;
        tree.add(trunk);
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(1.8 + rand() * 0.8, h * 0.72, 7), pineMat);
        foliage.position.y = h * 0.65;
        foliage.castShadow = true;
        tree.add(foliage);
        const foliage2 = new THREE.Mesh(new THREE.ConeGeometry(1.3 + rand() * 0.6, h * 0.52, 7), pineMat);
        foliage2.position.y = h * 0.92;
        tree.add(foliage2);
        tree.position.set(x, y, z);
        scene.add(tree);
        colliders.push({ x, z, r: 0.65 });
      }

      // B) Vharun Dead Swamp Trees & Glowing Spore Pods (36)
      const sporeMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x4ade80, emissiveIntensity: 1.8 });
      for (let i = 0; i < 36; i++) {
        const a = rand() * Math.PI * 2;
        const r = 8 + rand() * 40;
        const x = -95 + Math.cos(a) * r;
        const z = -5 + Math.sin(a) * r;
        const y = Math.max(-1.6, getTerrainHeight(x, z));
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 5.2, 6), barkMat);
        trunk.rotation.z = (rand() - 0.5) * 0.3;
        trunk.position.y = 2.4;
        trunk.castShadow = true;
        g.add(trunk);
        if (rand() > 0.35) {
          const pod = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), sporeMat);
          pod.position.set(0.3, 1.6 + rand() * 2, 0.3);
          g.add(pod);
        }
        g.position.set(x, y, z);
        scene.add(g);
        colliders.push({ x, z, r: 0.65 });
      }

      // C) Kharn Ice Spires & Snow Pines (34)
      for (let i = 0; i < 34; i++) {
        const a = rand() * Math.PI * 2;
        const r = 12 + rand() * 38;
        const x = 95 + Math.cos(a) * r;
        const z = -5 + Math.sin(a) * r;
        const y = getTerrainHeight(x, z);
        if (i % 2 === 0) {
          const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1 + rand() * 1.1, 4.5 + rand() * 5, 5), iceMat);
          spire.position.set(x, y + 2.0, z);
          spire.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25);
          spire.castShadow = true;
          scene.add(spire);
        } else {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 2.5, 6), barkMat);
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.7, 4.2, 7), snowPineMat);
          cone.position.y = 2.8;
          const grp = new THREE.Group();
          grp.add(trunk, cone);
          grp.position.set(x, y + 1.2, z);
          scene.add(grp);
        }
        colliders.push({ x, z, r: 0.9 });
      }

      // D) Zahra Colossal Rib Bones & Desert Obelisks (26)
      for (let i = 0; i < 14; i++) {
        const a = rand() * Math.PI * 2;
        const r = 14 + rand() * 34;
        const x = 4 + Math.cos(a) * r;
        const z = 98 + Math.sin(a) * r;
        const y = getTerrainHeight(x, z);
        const rib = new THREE.Mesh(new THREE.TorusGeometry(4.5 + rand() * 2.5, 0.45, 7, 16, Math.PI * 0.72), boneMat);
        rib.position.set(x, y - 0.8, z);
        rib.rotation.y = rand() * Math.PI;
        rib.rotation.z = 0.25;
        rib.castShadow = true;
        scene.add(rib);
      }
      for (let i = 0; i < 12; i++) {
        const a = rand() * Math.PI * 2;
        const r = 10 + rand() * 38;
        const x = 4 + Math.cos(a) * r;
        const z = 98 + Math.sin(a) * r;
        const y = getTerrainHeight(x, z);
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + rand() * 1.4, 0), stoneMat);
        rock.position.set(x, y + 0.6, z);
        rock.scale.y = 1.6;
        rock.castShadow = true;
        scene.add(rock);
        colliders.push({ x, z, r: 1.3 });
      }

      // E) Sunken City of Auren Obsidian Arches, Floating Crystals & Final Veil Rift
      const aurenArenaCenter = { x: 0, z: -108 };
      const aurenY = getTerrainHeight(0, -108);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const px = Math.cos(ang) * 26;
        const pz = -108 + Math.sin(ang) * 26;
        const py = getTerrainHeight(px, pz);
        const col = new THREE.Mesh(new THREE.BoxGeometry(2.4, 12, 2.4), stoneMat);
        col.position.set(px, py + 5.8, pz);
        col.castShadow = true;
        scene.add(col);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.55, 2.65), goldTrimMat);
        trim.position.set(px, py + 11.6, pz);
        scene.add(trim);
        const crys = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), crystalMat);
        crys.position.set(px, py + 13.5, pz);
        crys.userData.floatBase = py + 13.5;
        props.push(crys);
        scene.add(crys);
        colliders.push({ x: px, z: pz, r: 1.4 });
      }

      // Colossal Central Veil Rift Portal in Auren
      const riftGeo = new THREE.PlaneGeometry(16, 22);
      const riftMat = A.Shaders.createVeilRiftMaterial(sharedUniforms, 0x38bdf8);
      const riftPortal = new THREE.Mesh(riftGeo, riftMat);
      riftPortal.position.set(0, aurenY + 11.5, -124);
      scene.add(riftPortal);
      const riftLight = new THREE.PointLight(0xa855f7, 3.2, 55);
      riftLight.position.set(0, aurenY + 10, -122);
      scene.add(riftLight);

      // 6. Interactables: NPCs, Rune Seal Monoliths, Monster Tracks, Lore Obelisks, Fast Travel Shrines
      const makeMarker = (x, z, color, kind, id, label, extra) => {
        const y = Math.max(-1.0, getTerrainHeight(x, z));
        const grp = new THREE.Group();
        let mesh;
        if (kind === 'shrine') {
          mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 2.4, 6), stoneMat);
          mesh.position.y = 1.2;
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({
            color, emissive: color, emissiveIntensity: 1.6
          }));
          orb.position.y = 2.9;
          grp.add(orb);
        } else if (kind === 'puzzle') {
          mesh = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 1.3), stoneMat);
          mesh.position.y = 1.6;
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 8, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          ring.position.y = 2.1;
          grp.add(ring);
        } else if (kind === 'track') {
          mesh = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 16), new THREE.MeshBasicMaterial({
            color: 0xfacc15, side: THREE.DoubleSide
          }));
          mesh.rotation.x = -Math.PI / 2;
          mesh.position.y = 0.08;
        } else {
          // Lore obelisk
          mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 2.6, 4), stoneMat);
          mesh.position.y = 1.3;
          const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          cap.position.y = 2.9;
          grp.add(cap);
        }
        grp.add(mesh);
        grp.position.set(x, y, z);
        scene.add(grp);
        interactables.push({ id, kind, x, y, z, label, group: grp, extra: extra || {}, radius: 3.4 });
      };

      // 5 Fast Travel Shrines (one in each biome)
      makeMarker(-3, 16, 0xfacc15, 'shrine', 'shrine_elmoor', { id: 'Api Unggun / Kuil Elmoor', en: 'Elmoor Shrine' }, { biome: 'elmoor' });
      makeMarker(-64, -4, 0x4ade80, 'shrine', 'shrine_vharun', { id: 'Kuil Tepi Vharun', en: 'Vharun Border Shrine' }, { biome: 'vharun' });
      makeMarker(64, -4, 0x38bdf8, 'shrine', 'shrine_kharn', { id: 'Kuil Pendaki Kharn', en: 'Kharn Ascent Shrine' }, { biome: 'kharn' });
      makeMarker(4, 62, 0xfbbf24, 'shrine', 'shrine_zahra', { id: 'Kuil Oasis Zahra', en: 'Zahra Oasis Shrine' }, { biome: 'zahra' });
      makeMarker(0, -70, 0xc084fc, 'shrine', 'shrine_auren', { id: 'Gerbang Kota Auren', en: 'Auren Gate Shrine' }, { biome: 'auren' });

      // 3 Rune Seal Puzzle Monoliths
      makeMarker(14, -18, 0x38bdf8, 'puzzle', 'puzzle_elmoor', { id: 'Segel Rune Elmoor', en: 'Elmoor Rune Seal' }, { code: [1, 2, 0] });
      makeMarker(82, 12, 0x38bdf8, 'puzzle', 'puzzle_kharn', { id: 'Monolit Rune Kharn', en: 'Kharn Rune Monolith' }, { code: [2, 0, 3] });
      makeMarker(-14, 84, 0x38bdf8, 'puzzle', 'puzzle_zahra', { id: 'Monolit Rune Zahra', en: 'Zahra Rune Monolith' }, { code: [0, 3, 1] });

      // 2 Monster Hunt Glowing Tracks
      makeMarker(-22, -14, 0xfacc15, 'track', 'track_1', { id: 'Jejak Cakar Bayangan', en: 'Shadow Claw Tracks' });
      makeMarker(-72, 14, 0xfacc15, 'track', 'track_2', { id: 'Jejak Sisik Beracun', en: 'Venomous Scale Trail' });

      // 4 Hidden Lore Obelisks
      makeMarker(28, 22, 0xfde047, 'lore', 'lore_1', { id: 'Prasasti Tabir I', en: 'Veil Obelisk I' }, { lore: 'Seribu tahun lalu, Ordo Penjaga menciptakan Tabir bukan dari kedamaian, melainkan pengorbanan lima penjaga pertama.' });
      makeMarker(-112, -22, 0xfde047, 'lore', 'lore_2', { id: 'Prasasti Tabir II', en: 'Veil Obelisk II' }, { lore: 'Rawa Vharun dulunya lembah subur sebelum Segel kedua bocor oleh keserakahan manusia.' });
      makeMarker(110, -24, 0xfde047, 'lore', 'lore_3', { id: 'Prasasti Tabir III', en: 'Veil Obelisk III' }, { lore: 'Raksasa Es Kharn berjaga agar tidak seorang pun menyentuh jantung gunung tempat Malakor menempa rencananya.' });
      makeMarker(-18, -94, 0xfde047, 'lore', 'lore_4', { id: 'Prasasti Tabir IV', en: 'Veil Obelisk IV' }, { lore: 'Kota Auren tidak tenggelam oleh gempa; ia diturunkan ke bawah tanah untuk menyembunyikan retakan pertama.' });

      // 7. Weather Particle System (GPU Point Cloud)
      const pCount = 720;
      const pGeo = new THREE.BufferGeometry();
      const pPos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pPos[i * 3] = (Math.random() - 0.5) * 70;
        pPos[i * 3 + 1] = Math.random() * 22;
        pPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      const pMat = new THREE.PointsMaterial({
        size: 0.45,
        map: tex.glowParticle,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0x7dd3fc,
        opacity: 0.78
      });
      const weatherPoints = new THREE.Points(pGeo, pMat);
      weatherPoints.frustumCulled = false;
      scene.add(weatherPoints);

      return {
        terrainMesh,
        waterMesh,
        fireLight,
        fireCore,
        props,
        interactables,
        colliders,
        weatherPoints,
        pMat,
        update(dt, time, playerPos, biome) {
          // Flicker camp fire
          fireLight.intensity = 2.3 + Math.sin(time * 13) * 0.35 + Math.cos(time * 7) * 0.2;
          fireCore.scale.y = 0.85 + Math.sin(time * 15) * 0.18;

          // Float Auren crystals
          for (let i = 0; i < props.length; i++) {
            const c = props[i];
            c.rotation.y += dt * 0.9;
            c.position.y = c.userData.floatBase + Math.sin(time * 1.8 + i) * 0.45;
          }

          // Weather particles follow player box smoothly
          pMat.color.lerp(new THREE.Color(biome.particleColor), dt * 2.5);
          const arr = weatherPoints.geometry.attributes.position.array;
          const isSnow = biome.id === 'kharn';
          const isSand = biome.id === 'zahra';
          const isSpore = biome.id === 'vharun' || biome.id === 'auren';

          for (let i = 0; i < pCount; i++) {
            const ix = i * 3;
            if (isSnow) {
              arr[ix] += Math.sin(time + i) * dt * 1.4 - dt * 2.2;
              arr[ix + 1] -= dt * 4.5;
            } else if (isSand) {
              arr[ix] += dt * 11.0;
              arr[ix + 1] += Math.sin(time * 2 + i) * dt * 1.2;
            } else if (isSpore) {
              arr[ix] += Math.sin(time + i * 0.7) * dt * 0.9;
              arr[ix + 1] += dt * 0.9;
            } else {
              arr[ix] += Math.sin(time * 0.8 + i) * dt * 0.6;
              arr[ix + 1] += Math.cos(time * 1.1 + i) * dt * 0.35;
            }
            // Wrap around player
            if (arr[ix] - playerPos.x > 35) arr[ix] -= 70;
            if (arr[ix] - playerPos.x < -35) arr[ix] += 70;
            if (arr[ix + 2] - playerPos.z > 35) arr[ix + 2] -= 70;
            if (arr[ix + 2] - playerPos.z < -35) arr[ix + 2] += 70;
            if (arr[ix + 1] < playerPos.y - 2) arr[ix + 1] = playerPos.y + 18;
            if (arr[ix + 1] > playerPos.y + 20) arr[ix + 1] = playerPos.y;
          }
          weatherPoints.geometry.attributes.position.needsUpdate = true;
        }
      };
    }
  };
})(window.AETHER = window.AETHER || {});
