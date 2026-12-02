// Articulated 3D Kael Rig, Mount, NPCs, Monsters & Multi-Phase Bosses
(function (A) {
  'use strict';

  function buildKaelRig() {
    const tex = A.Textures.init();
    const root = new THREE.Group();

    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x263244, map: tex.armorLeather.map, normalMap: tex.armorLeather.normalMap,
      roughnessMap: tex.armorLeather.roughnessMap, roughness: 0.55, metalness: 0.45
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xcab065, roughness: 0.28, metalness: 0.85, emissive: 0x3a2a05, emissiveIntensity: 0.25
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: 0x161b26, roughness: 0.85, side: THREE.DoubleSide
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b396, roughness: 0.65 });
    const swordMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0, map: tex.steel.map, normalMap: tex.steel.normalMap,
      roughness: 0.22, metalness: 0.9, emissive: 0x38bdf8, emissiveIntensity: 0.35
    });

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.24, 0.78, 0.26);
    const legL = new THREE.Mesh(legGeo, armorMat);
    legL.position.set(-0.17, 0.42, 0);
    legL.castShadow = true;
    const legR = new THREE.Mesh(legGeo, armorMat);
    legR.position.set(0.17, 0.42, 0);
    legR.castShadow = true;
    bodyPivot.add(legL, legR);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.86, 0.38), armorMat);
    torso.position.y = 1.2;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const chestCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), trimMat);
    chestCrest.position.set(0, 1.32, 0.21);
    bodyPivot.add(chestCrest);

    // Pauldrons
    const pauldronGeo = new THREE.BoxGeometry(0.28, 0.22, 0.36);
    const paulL = new THREE.Mesh(pauldronGeo, trimMat);
    paulL.position.set(-0.42, 1.56, 0);
    const paulR = new THREE.Mesh(pauldronGeo, trimMat);
    paulR.position.set(0.42, 1.56, 0);
    bodyPivot.add(paulL, paulR);

    // Head & Hood
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.36), skinMat);
    head.position.y = 1.84;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.44, 6), cloakMat);
    hood.position.set(0, 1.98, -0.04);
    bodyPivot.add(head, hood);

    // Cape (pivoted at shoulders)
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 1.56, -0.2);
    const capeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.22, 2, 4), cloakMat);
    capeMesh.position.y = -0.6;
    capeMesh.rotation.x = 0.14;
    capeMesh.castShadow = true;
    capePivot.add(capeMesh);
    bodyPivot.add(capePivot);

    // Bow on Back
    const bowBack = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 16, Math.PI * 0.9), trimMat);
    bowBack.position.set(0.05, 1.25, -0.26);
    bowBack.rotation.z = Math.PI * 0.75;
    bodyPivot.add(bowBack);

    // Left Arm (Parry Gauntlet)
    const armLPivot = new THREE.Group();
    armLPivot.position.set(-0.42, 1.5, 0);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.22), armorMat);
    armL.position.y = -0.32;
    const shieldBuckler = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 8), trimMat);
    shieldBuckler.rotation.z = Math.PI / 2;
    shieldBuckler.position.set(-0.12, -0.52, 0.08);
    armLPivot.add(armL, shieldBuckler);
    bodyPivot.add(armLPivot);

    // Right Arm & Warden Greatsword
    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.42, 1.5, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.22), armorMat);
    armR.position.y = -0.32;
    const swordGroup = new THREE.Group();
    swordGroup.position.set(0, -0.62, 0.14);
    swordGroup.rotation.x = Math.PI * 0.35;
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.09), trimMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.45, 0.04), swordMat);
    blade.position.y = 0.78;
    blade.castShadow = true;
    const swordGlow = new THREE.PointLight(0x38bdf8, 0.55, 4.5);
    swordGlow.position.y = 0.95;
    swordGroup.add(hilt, blade, swordGlow);
    armRPivot.add(armR, swordGroup);
    bodyPivot.add(armRPivot);

    // Shadow Steed Mount (Hidden unless mounted)
    const mountGroup = new THREE.Group();
    const horseMat = new THREE.MeshStandardMaterial({ color: 0x171822, roughness: 0.6, metalness: 0.3 });
    const horseBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 1.85), horseMat);
    horseBody.position.y = 1.05;
    horseBody.castShadow = true;
    const horseNeck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.78, 0.48), horseMat);
    horseNeck.position.set(0, 1.52, 0.78);
    horseNeck.rotation.x = 0.45;
    const horseHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.62), horseMat);
    horseHead.position.set(0, 1.76, 1.12);
    horseHead.rotation.x = 0.3;
    const eyeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    eyeGlow.position.set(0, 1.82, 1.24);
    mountGroup.add(horseBody, horseNeck, horseHead, eyeGlow);
    for (let i = 0; i < 4; i++) {
      const lx = i % 2 === 0 ? -0.26 : 0.26;
      const lz = i < 2 ? 0.66 : -0.66;
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.18), horseMat);
      hl.position.set(lx, 0.44, lz);
      mountGroup.add(hl);
    }
    mountGroup.visible = false;
    root.add(mountGroup);

    return {
      root, bodyPivot, legL, legR, armLPivot, armRPivot, capePivot, swordGroup, swordMat, armorMat, trimMat, swordGlow, mountGroup,
      applyEquipment(weaponTier, armorTier) {
        const wCols = { 1: 0x38bdf8, 2: 0xa855f7, 3: 0x7dd3fc, 4: 0xfacc15 };
        const aCols = { 1: 0x263244, 2: 0x3b2f4a, 3: 0x1e3a5f, 4: 0x1a1528 };
        const tCols = { 1: 0xcab065, 2: 0xa855f7, 3: 0x7dd3fc, 4: 0xfacc15 };
        const wc = wCols[weaponTier] || 0x38bdf8;
        swordMat.emissive.setHex(wc);
        swordMat.emissiveIntensity = 0.35 + weaponTier * 0.25;
        swordGlow.color.setHex(wc);
        armorMat.color.setHex(aCols[armorTier] || 0x263244);
        trimMat.color.setHex(tCols[armorTier] || 0xcab065);
      }
    };
  }

  function buildMonsterMesh(kind, isBoss) {
    const g = new THREE.Group();
    const s = isBoss ? 1.85 : 1.0;

    if (kind === 'wolf' || kind === 'stalker') {
      const mat = new THREE.MeshStandardMaterial({ color: isBoss ? 0x181326 : 0x242838, roughness: 0.72 });
      const glow = new THREE.MeshBasicMaterial({ color: 0xc084fc });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75 * s, 0.65 * s, 1.55 * s), mat);
      torso.position.y = 0.85 * s;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.48 * s, 0.45 * s, 0.72 * s), mat);
      head.position.set(0, 1.1 * s, 0.95 * s);
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.42 * s, 0.08 * s, 0.1 * s), glow);
      eyes.position.set(0, 1.18 * s, 1.28 * s);
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.22 * s, 0.65 * s, 5), glow);
      spine.position.set(0, 1.32 * s, 0.1 * s);
      g.add(torso, head, eyes, spine);
      for (let i = 0; i < 4; i++) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.72 * s, 0.18 * s), mat);
        leg.position.set((i % 2 ? 0.26 : -0.26) * s, 0.36 * s, (i < 2 ? 0.52 : -0.52) * s);
        g.add(leg);
      }
      g.userData.weakY = 1.35 * s;
    } else if (kind === 'hydra' || kind === 'bog') {
      const mat = new THREE.MeshStandardMaterial({ color: 0x1e3824, roughness: 0.55, metalness: 0.15 });
      const glow = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.5 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.95 * s, 10, 8), mat);
      body.scale.set(1.2, 0.85, 1.4);
      body.position.y = 0.95 * s;
      body.castShadow = true;
      g.add(body);
      const heads = isBoss ? 3 : 1;
      for (let h = 0; h < heads; h++) {
        const offX = heads === 1 ? 0 : (h - 1) * 0.95 * s;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 1.45 * s, 7), mat);
        neck.position.set(offX, 1.75 * s, 0.55 * s);
        neck.rotation.x = 0.35;
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 0.75 * s, 6), mat);
        head.rotation.x = Math.PI / 2;
        head.position.set(offX, 2.35 * s, 0.98 * s);
        const sack = new THREE.Mesh(new THREE.SphereGeometry(0.18 * s, 7, 7), glow);
        sack.position.set(offX, 2.2 * s, 0.8 * s);
        g.add(neck, head, sack);
      }
      g.userData.weakY = 2.25 * s;
    } else if (kind === 'giant' || kind === 'frost') {
      const mat = new THREE.MeshStandardMaterial({ color: 0x476685, roughness: 0.75 });
      const armorPlateMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.6, roughness: 0.2 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.4 * s, 1.7 * s, 0.9 * s), mat);
      torso.position.y = 1.9 * s;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.58 * s, 0.62 * s, 0.58 * s), mat);
      head.position.y = 3.05 * s;
      const armorPlates = new THREE.Mesh(new THREE.BoxGeometry(1.7 * s, 0.65 * s, 1.05 * s), armorPlateMat);
      armorPlates.position.y = 2.4 * s;
      const mace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52 * s, 0), armorPlateMat);
      mace.position.set(1.15 * s, 1.2 * s, 0.6 * s);
      g.add(torso, head, armorPlates, mace);
      g.userData.armorMesh = armorPlates;
      g.userData.weakY = 2.95 * s;
    } else if (kind === 'sandworm' || kind === 'scorpion') {
      const mat = new THREE.MeshStandardMaterial({ color: 0x926b3d, roughness: 0.78 });
      const glow = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 1.2 });
      const segs = isBoss ? 6 : 3;
      for (let i = 0; i < segs; i++) {
        const r = (0.78 - i * 0.08) * s;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, 0.9 * s, 9), i % 2 ? mat : glow);
        seg.position.set(0, (0.65 + i * 0.65) * s, -i * 0.25 * s);
        seg.rotation.x = 0.22;
        seg.castShadow = true;
        g.add(seg);
      }
      g.userData.weakY = 2.4 * s;
    } else {
      // Auren Veil Knight / Penguasa Tabir (Malakor)
      const mat = new THREE.MeshStandardMaterial({ color: 0x161224, roughness: 0.35, metalness: 0.75 });
      const glow = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xa855f7, emissiveIntensity: 1.6 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85 * s, 1.2 * s, 0.55 * s), mat);
      torso.position.y = 1.6 * s;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.32 * s, 0), glow);
      head.position.y = 2.45 * s;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85 * s, 0.06 * s, 8, 24), glow);
      halo.position.set(0, 2.3 * s, -0.35 * s);
      const sword = new THREE.Mesh(new THREE.BoxGeometry(0.14 * s, 1.9 * s, 0.06 * s), glow);
      sword.position.set(0.72 * s, 1.45 * s, 0.45 * s);
      sword.rotation.x = 0.6;
      g.add(torso, head, halo, sword);
      g.userData.halo = halo;
      g.userData.weakY = 2.45 * s;
    }

    // Weak-point marker ring (visible when locked-on)
    const weakSpot = new THREE.Mesh(
      new THREE.SphereGeometry(0.24 * s, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
    );
    weakSpot.position.y = g.userData.weakY || 1.6 * s;
    weakSpot.visible = false;
    g.add(weakSpot);
    g.userData.weakSpot = weakSpot;

    return g;
  }

  function buildNPCMesh(colorHex, hatColorHex) {
    const g = new THREE.Group();
    const robe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.46, 1.35, 8),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.8 })
    );
    robe.position.y = 0.7;
    robe.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xd9b396, roughness: 0.7 })
    );
    head.position.y = 1.6;
    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.42, 7),
      new THREE.MeshStandardMaterial({ color: hatColorHex, roughness: 0.75 })
    );
    hood.position.y = 1.82;
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    marker.position.y = 2.45;
    g.add(robe, head, hood, marker);
    g.userData.marker = marker;
    return g;
  }

  A.Entities = {
    createPlayer(scene) {
      const rig = buildKaelRig();
      const startX = 0, startZ = 16;
      const startY = A.World.getTerrainHeight(startX, startZ);
      rig.root.position.set(startX, startY, startZ);
      scene.add(rig.root);

      return {
        rig,
        pos: rig.root.position,
        vel: new THREE.Vector3(),
        yaw: 0,
        hp: 120, maxHp: 120,
        stamina: 100, maxStamina: 100,
        veil: 100, maxVeil: 100,
        flasks: 3, maxFlasks: 3,
        level: 1, xp: 0, xpNext: 100,
        skillPoints: 1,
        unlockedSkills: {},
        weaponTier: 1, armorTier: 1,
        materials: { shadow_pelt: 0, hydra_gland: 0, frost_core: 0, sand_chitin: 0, veil_shard: 1 },
        mounted: false,
        grounded: true,
        state: 'idle', // idle, move, attack, heavy, dodge, parry, stun, dead
        stateTimer: 0,
        comboStep: 0,
        comboWindow: 0,
        parryTimer: 0,
        iframeTimer: 0,
        bowAiming: false,
        cooldowns: [0, 0, 0],
        invulnFlash: 0,
        getStats() {
          const wAtk = [0, 22, 36, 52, 72][this.weaponTier] || 22;
          const aDef = [0, 8, 20, 34, 50][this.armorTier] || 8;
          const aHp = [0, 0, 40, 85, 140][this.armorTier] || 0;
          const bladeBonus = this.unlockedSkills.blade_fury ? 1.25 : 1.0;
          const veilBonus = this.unlockedSkills.nova_amplified ? 1.4 : 1.0;
          const aegisHp = this.unlockedSkills.warden_aegis ? 50 : 0;
          this.maxHp = 120 + (this.level - 1) * 14 + aHp + aegisHp;
          return {
            atk: Math.round((wAtk + (this.level - 1) * 3) * bladeBonus),
            def: aDef,
            veilMult: veilBonus
          };
        }
      };
    },

    spawnNPCs(scene) {
      const defs = [
        { id: 'theron', name: 'Tetua Theron', role: { id: 'Tetua Penjaga Tabir', en: 'Elder Veil Warden' }, x: 2.5, z: 14, col: 0x3b4d63, hat: 0xfacc15 },
        { id: 'brynn', name: 'Pandai Besi Brynn', role: { id: 'Penempa Zirah Ordo', en: 'Order Forgemaster' }, x: -5.5, z: 10.5, col: 0x5c3626, hat: 0x9ca3af },
        { id: 'lyra', name: 'Pengintai Lyra', role: { id: 'Pengintai Perbatasan', en: 'Frontier Scout' }, x: 20, z: -6, col: 0x264d36, hat: 0x4ade80 },
        { id: 'vex', name: 'Alkemis Vex', role: { id: 'Peneliti Rawa Vharun', en: 'Vharun Alchemist' }, x: -60, z: -2, col: 0x2a452d, hat: 0xa3e635 },
        { id: 'soren', name: 'Peziarah Soren', role: { id: 'Penjaga Gunung Kharn', en: 'Kharn Pilgrim' }, x: 66, z: 0, col: 0x385978, hat: 0xe0f2fe },
        { id: 'malakor', name: 'Komandan Malakor', role: { id: 'Pemimpin Ordo Tabir', en: 'Warden Commander' }, x: 0, z: -84, col: 0x2e1065, hat: 0xfacc15 }
      ];
      return defs.map((d) => {
        const y = A.World.getTerrainHeight(d.x, d.z);
        const mesh = buildNPCMesh(d.col, d.hat);
        mesh.position.set(d.x, y, d.z);
        scene.add(mesh);
        return { ...d, y, mesh };
      });
    },

    spawnEnemiesAndBosses(scene, diffMult) {
      const list = [];
      const addMob = (id, name, kind, biome, x, z, hp, atk, isBoss, dropMat, questLink) => {
        const y = Math.max(-1.3, A.World.getTerrainHeight(x, z));
        const mesh = buildMonsterMesh(kind, isBoss);
        mesh.position.set(x, y, z);
        scene.add(mesh);
        const maxHp = Math.round(hp * diffMult.enemyHp);
        list.push({
          id, name, kind, biome, isBoss, dropMat, questLink,
          homeX: x, homeZ: z,
          pos: mesh.position, mesh,
          hp: maxHp, maxHp,
          atk: Math.round(atk * diffMult.enemyDmg),
          poise: 0, maxPoise: isBoss ? 100 : 45,
          armorBroken: false,
          phase: 1,
          state: 'idle', // idle, chase, telegraph, attack, stagger, burrow, dead
          timer: 0,
          cooldown: 1.0,
          respawnTimer: 0,
          aggroRadius: isBoss ? 25 : 16,
          attackRange: isBoss ? 3.8 : 2.5,
          speed: isBoss ? 6.2 : 5.1,
          xpReward: isBoss ? 140 : 35,
          hitFlash: 0
        });
      };

      // Regular Biome Monsters
      addMob('m_wolf1', 'Pengintai Bayangan', 'stalker', 'elmoor', 12, -12, 95, 14, false, 'shadow_pelt');
      addMob('m_wolf2', 'Anjing Retakan', 'stalker', 'elmoor', -14, -18, 95, 14, false, 'shadow_pelt');
      addMob('m_bog1', 'Perayap Rawa', 'bog', 'vharun', -78, 8, 125, 18, false, 'hydra_gland');
      addMob('m_bog2', 'Spora Hidup', 'bog', 'vharun', -85, -18, 125, 18, false, 'hydra_gland');
      addMob('m_frost1', 'Roh Salju Kharn', 'frost', 'kharn', 78, -14, 155, 22, false, 'frost_core');
      addMob('m_frost2', 'Penjaga Gletser', 'frost', 'kharn', 86, 12, 165, 23, false, 'frost_core');
      addMob('m_sand1', 'Kalajengking Tulang', 'scorpion', 'zahra', -10, 78, 175, 25, false, 'sand_chitin');
      addMob('m_sand2', 'Penguntit Pasir', 'scorpion', 'zahra', 16, 82, 175, 25, false, 'sand_chitin');
      addMob('m_auren1', 'Ksatria Tabir', 'malakor', 'auren', -12, -92, 210, 28, false, 'veil_shard');

      // 5 Iconic Biome Bosses + Final Boss
      addMob('boss_wolf', 'Serigala Berkulit Bayangan', 'wolf', 'elmoor', 2, -32, 340, 24, true, 'shadow_pelt', 'main_2');
      addMob('boss_hydra', 'Hydra Rawa Vharun', 'hydra', 'vharun', -98, -6, 460, 29, true, 'hydra_gland', 'main_3');
      addMob('boss_giant', 'Raksasa Es Kharn', 'giant', 'kharn', 98, -5, 560, 34, true, 'frost_core', 'main_4');
      addMob('boss_sandworm', 'Cacing Pasir Raksasa', 'sandworm', 'zahra', 4, 102, 620, 36, true, 'sand_chitin', 'main_5');
      addMob('boss_malakor', 'Penguasa Tabir (Malakor)', 'malakor', 'auren', 0, -110, 820, 42, true, 'veil_shard', 'main_6');

      return list;
    }
  };
})(window.AETHER = window.AETHER || {});
