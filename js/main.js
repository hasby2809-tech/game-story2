// Main Engine Loop, Input Handling, Third-Person Camera, Story Progression & Lighting
(function (A) {
  'use strict';

  const ctx = {
    canvas: null,
    renderer: null,
    scene: null,
    camera: null,
    postFX: null,
    world: null,
    player: null,
    npcs: [],
    enemies: [],
    activeBoss: null,
    lockedEnemy: null,
    sharedUniforms: null,

    inGame: false,
    paused: false,
    photoMode: false,
    lang: 'id',
    settings: {
      difficulty: 'normal',
      quality: 'ultra',
      showHud: true,
      showTouch: false,
      forceTouch: false,
      combatAssist: false
    },

    camYaw: 0,
    camPitch: 0.34,
    camDist: 7.2,
    timeOfDay: 0.56, // 0..1 (0.5 = noon)
    sealsCollected: 0,
    moralScore: 0,
    quests: {},
    discoveredShrines: { shrine_elmoor: true },
    solvedPuzzles: {},
    foundTracks: {},
    foundLore: {},
    nearestInteract: null,
    keys: {},
    autosaveTimer: 0,

    toast(msg) { A.UI.toast(this, msg); },
    flashScreen(cls) { A.UI.flashScreen(cls); },
    spawnFloatNum(pos, text, cls) { A.UI.spawnFloatNum(this.camera, pos, text, cls); },

    init() {
      this.canvas = document.getElementById('gameCanvas');
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x24343f, 0.0115);

      this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.2, 600);
      this.postFX = A.Shaders.createPostFX(this.renderer);

      this.sharedUniforms = {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
        uDayFactor: { value: 0.85 },
        uBiomeSky: { value: new THREE.Color(0x3b5968) },
        uRiftIntensity: { value: 1.0 },
        uPlayerPos: { value: new THREE.Vector3() }
      };

      // Lights
      this.hemiLight = new THREE.HemisphereLight(0x8bb6d9, 0x2b241d, 0.75);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.45);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 160;
      const d = 42;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      // Build World & Entities
      this.world = A.World.build(this.scene, this.sharedUniforms);
      this.player = A.Entities.createPlayer(this.scene);
      this.npcs = A.Entities.spawnNPCs(this.scene);

      A.UI.init(this);
      this.bindDesktopInputs();
      this.onResize();
      window.addEventListener('resize', () => this.onResize());

      // Start render loop (title screen shows live scenic camera!)
      this.lastTime = performance.now();
      this.fpsSmoothed = 60;
      requestAnimationFrame((t) => this.loop(t));
    },

    onResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.postFX.resize(w, h);
    },

    startNewGame(skipIntro) {
      // Clear existing enemies if restarting
      this.enemies.forEach((e) => this.scene.remove(e.mesh));
      A.Combat.projectiles.forEach((pr) => this.scene.remove(pr.mesh));
      A.Combat.projectiles = [];
      A.Combat.vfxList.forEach((v) => this.scene.remove(v.mesh));
      A.Combat.vfxList = [];

      const diff = A.DIFFICULTIES[this.settings.difficulty] || A.DIFFICULTIES.normal;
      this.enemies = A.Entities.spawnEnemiesAndBosses(this.scene, diff);

      const p = this.player;
      const sx = 0, sz = 16;
      p.pos.set(sx, A.World.getTerrainHeight(sx, sz), sz);
      p.yaw = Math.PI;
      p.level = 1; p.xp = 0; p.xpNext = 100; p.skillPoints = 1;
      p.unlockedSkills = {};
      p.weaponTier = 1; p.armorTier = 1;
      p.materials = { shadow_pelt: 0, hydra_gland: 0, frost_core: 0, sand_chitin: 0, veil_shard: 1 };
      p.flasks = 3; p.maxFlasks = 3;
      p.mounted = false; p.rig.mountGroup.visible = false;
      p.rig.applyEquipment(1, 1);
      p.getStats();
      p.hp = p.maxHp; p.stamina = p.maxStamina; p.veil = p.maxVeil;
      p.state = 'idle';

      this.sealsCollected = 0;
      this.moralScore = 0;
      this.discoveredShrines = { shrine_elmoor: true };
      this.solvedPuzzles = {};
      this.foundTracks = {};
      this.foundLore = {};
      this.lockedEnemy = null;
      this.activeBoss = null;

      // Initialize quests
      this.quests = {};
      A.QUEST_DEFS.forEach((q) => { this.quests[q.id] = { status: 'locked' }; });
      this.quests.main_1.status = 'active';
      this.quests.side_lyra.status = 'active';
      this.quests.hunt_alpha.status = 'active';
      this.quests.puzzle_seals.status = 'active';
      this.quests.hidden_lore.status = 'active';

      A.UI.el.titleScreen.classList.add('hidden');
      A.UI.el.hudRoot.classList.remove('hidden');
      this.inGame = true;
      this.paused = false;

      if (!skipIntro) {
        document.body.classList.add('cinematic');
        A.UI.showSubtitle('Kael', this.lang === 'id'
          ? 'Tabir mulai retak... Tetua Theron menungguku di Pos Penjaga Elmoor.'
          : 'The Veil is fracturing... Elder Theron awaits at the Elmoor Watchpost.', 5);
        setTimeout(() => document.body.classList.remove('cinematic'), 4200);
      }
    },

    bindDesktopInputs() {
      window.addEventListener('keydown', (e) => {
        if (!this.inGame) return;
        A.Audio.unlock();
        const k = e.key.toLowerCase();
        this.keys[k] = true;

        if (k === 'escape' || k === 'tab') {
          e.preventDefault();
          if (!A.UI.el.rpgMenu.classList.contains('hidden')) A.UI.closeMenu(this);
          else if (!this.paused) A.UI.openMenu(this, 'quests');
          return;
        }
        if (this.paused) return;

        if (k === ' ') { e.preventDefault(); this.handleActionInput('dodge'); }
        else if (k === 'f') this.handleActionInput('parry');
        else if (k === 'q') this.handleActionInput('bow');
        else if (k === '1') this.handleActionInput('skill1');
        else if (k === '2') this.handleActionInput('skill2');
        else if (k === '3') this.handleActionInput('skill3');
        else if (k === 'e') this.triggerInteract();
        else if (k === 'r') this.handleActionInput('heal');
        else if (k === 'x') this.handleActionInput('mount');
        else if (k === 't') this.handleActionInput('lock');
        else if (k === 'j') this.handleActionInput('jump');
        else if (k === 'm') A.UI.openMenu(this, 'map');
        else if (k === 'h') A.UI.toggleHudVisibility(this, !this.settings.showHud);
        else if (k === 'p') A.UI.togglePhotoMode(this, !this.photoMode);
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.key.toLowerCase()] = false;
      });

      // Mouse look & click combat
      let dragging = false;
      this.canvas.addEventListener('mousedown', (e) => {
        if (!this.inGame || this.paused) return;
        A.Audio.unlock();
        if (e.button === 0) {
          dragging = true;
          if (!this.settings.showTouch && document.pointerLockElement !== this.canvas && !this.settings.forceTouch) {
            this.canvas.requestPointerLock?.();
          }
          this.handleActionInput('attack');
        } else if (e.button === 2) {
          this.handleActionInput('parry');
        }
      });
      window.addEventListener('mouseup', () => { dragging = false; });
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      window.addEventListener('mousemove', (e) => {
        if (!this.inGame || (this.paused && !this.photoMode)) return;
        if (document.pointerLockElement === this.canvas || dragging) {
          this.camYaw -= e.movementX * 0.0042;
          this.camPitch = Math.max(0.08, Math.min(1.15, this.camPitch + e.movementY * 0.0032));
        }
      });

      window.addEventListener('wheel', (e) => {
        if (!this.inGame) return;
        this.camDist = Math.max(4.2, Math.min(13, this.camDist + e.deltaY * 0.005));
      }, { passive: true });
    },

    handleActionInput(act) {
      if (!this.inGame || this.paused) return;
      const p = this.player;
      if (act === 'heal') {
        if (p.flasks > 0 && p.hp < p.maxHp) {
          p.flasks--;
          const healAmt = p.unlockedSkills.warden_aegis ? p.maxHp : Math.round(p.maxHp * 0.55);
          p.hp = Math.min(p.maxHp, p.hp + healAmt);
          this.spawnFloatNum(p.pos, '+' + healAmt, 'heal');
          A.Audio.play('heal');
        }
      } else if (act === 'mount') {
        p.mounted = !p.mounted;
        p.rig.mountGroup.visible = p.mounted;
        this.toast(p.mounted ? (this.lang === 'id' ? 'Memanggil Kuda Bayangan' : 'Shadow Steed Summoned') : (this.lang === 'id' ? 'Turun dari Kuda' : 'Dismounted'));
      } else if (act === 'lock') {
        if (this.lockedEnemy) this.lockedEnemy = null;
        else this.lockedEnemy = A.Combat.findNearestEnemy(this, 26);
      } else if (act === 'jump') {
        if (p.grounded) {
          p.vel.y = 8.2;
          p.grounded = false;
        }
      } else {
        // Combat assist auto-faces nearest enemy
        if (this.settings.combatAssist || act === 'attack' || act === 'heavy') {
          const t = this.lockedEnemy || A.Combat.findNearestEnemy(this, 6.5);
          if (t && t.state !== 'dead') {
            p.yaw = Math.atan2(t.pos.x - p.pos.x, t.pos.z - p.pos.z);
          }
        }
        A.Combat.performPlayerAction(this, act);
      }
    },

    triggerInteract() {
      if (!this.nearestInteract || this.paused) return;
      const item = this.nearestInteract;
      if (item.kind === 'npc') this.talkToNPC(item.ref);
      else if (item.kind === 'shrine') {
        this.discoveredShrines[item.id] = true;
        this.player.hp = this.player.maxHp;
        this.player.veil = this.player.maxVeil;
        this.player.flasks = this.player.maxFlasks;
        A.Audio.play('heal');
        A.UI.saveToStorage(this, 'auto');
        this.toast(this.lang === 'id' ? 'Kuil diaktifkan! HP & Ramuan dipulihkan.' : 'Shrine Restored! Vitals & Flasks full.');
      } else if (item.kind === 'puzzle') {
        if (this.solvedPuzzles[item.id]) {
          this.toast(this.lang === 'id' ? 'Segel ini sudah aktif.' : 'This Seal is already aligned.');
        } else {
          A.UI.openRunePuzzle(this, item);
        }
      } else if (item.kind === 'track') {
        if (!this.foundTracks[item.id]) {
          this.foundTracks[item.id] = true;
          const cnt = Object.keys(this.foundTracks).length;
          this.player.materials.veil_shard += 1;
          A.Audio.play('quest');
          this.quests.hunt_alpha.customObj = this.lang === 'id'
            ? `Periksa Jejak Monster (${cnt}/2)` : `Inspect Monster Tracks (${cnt}/2)`;
          if (cnt >= 2) {
            this.quests.hunt_alpha.status = 'done';
            this.grantXP(80);
            this.toast(this.lang === 'id' ? 'Quest Perburuan Selesai! +80 XP' : 'Monster Hunt Complete! +80 XP');
          } else {
            this.toast(this.lang === 'id' ? `Jejak diselidiki (${cnt}/2)` : `Track investigated (${cnt}/2)`);
          }
        }
      } else if (item.kind === 'lore') {
        if (!this.foundLore[item.id]) {
          this.foundLore[item.id] = true;
          const cnt = Object.keys(this.foundLore).length;
          this.grantXP(45);
          A.UI.showSubtitle('Prasasti Kuno', item.extra.lore, 6.5);
          this.quests.hidden_lore.customObj = this.lang === 'id'
            ? `Temukan Prasasti Lore (${cnt}/4)` : `Find Lore Obelisks (${cnt}/4)`;
          if (cnt >= 4) {
            this.quests.hidden_lore.status = 'done';
            this.player.skillPoints += 1;
            this.toast(this.lang === 'id' ? 'Semua Kronik Tabir ditemukan! +1 Poin Skill' : 'All Lore Chronicles found! +1 Skill Point');
          }
        } else {
          A.UI.showSubtitle('Prasasti Kuno', item.extra.lore, 5.5);
        }
      }
    },

    talkToNPC(npc) {
      const id = this.lang === 'id';
      if (npc.id === 'theron') {
        if (this.quests.main_1.status === 'active') {
          A.UI.showDialog(this, npc.name, npc.role[this.lang],
            id ? 'Kael, Tabir di seluruh Aethermoor mulai runtuh! Lima Segel Kuno telah tercemar monster dimensi. Bersiaplah dengan pedangmu—mulailah dari Segel Elmoor di utara hutan ini!'
               : 'Kael, the Veil across Aethermoor is crumbling! Five Ancient Seals have been corrupted. Begin with the Elmoor Seal to the north of these woods!',
            [{
              label: id ? 'Aku bersumpah menutup Tabir itu.' : 'I swear to mend the Veil.',
              onSelect: () => {
                this.quests.main_1.status = 'done';
                if (this.quests.main_2.status === 'locked') this.quests.main_2.status = 'active';
                this.grantXP(60);
                A.Audio.play('quest');
                this.toast(id ? 'Babak II Dimulai: Lima Segel!' : 'Act II Begins: The Five Seals!');
              }
            }]
          );
        } else {
          A.UI.showDialog(this, npc.name, npc.role[this.lang],
            id ? `Kau telah mengumpulkan ${this.sealsCollected}/5 Segel Kuno. Gunakan Kuil untuk memulihkan diri dan tempa senjatamu bersama Brynn.`
               : `You have reclaimed ${this.sealsCollected}/5 Ancient Seals. Use Shrines to recover and forge gear with Brynn.`,
            [{ label: id ? 'Terima kasih, Tetua.' : 'Thank you, Elder.' }]
          );
        }
      } else if (npc.id === 'brynn') {
        A.UI.showDialog(this, npc.name, npc.role[this.lang],
          id ? 'Bawa bagian tubuh monster kepadaku—Kulit Bayangan, Kelenjar Hydra, Inti Es—akan kutempa menjadi zirah dan bilah Penjaga sejati!'
             : 'Bring me monster trophies—Shadow Pelts, Hydra Glands, Frost Cores—and I shall forge true Warden steel!',
          [{ label: id ? 'Buka Tempa & Gear' : 'Open Forge & Gear', onSelect: () => A.UI.openMenu(this, 'craft') },
           { label: id ? 'Nanti saja' : 'Maybe later' }]
        );
      } else if (npc.id === 'lyra') {
        A.UI.showDialog(this, npc.name, npc.role[this.lang],
          id ? 'Kakakku terinfeksi kabut Tabir! Aku punya ramuan penawar yang hanya cukup untuk menyelamatkan dirinya atau menyelamatkan pasukan perbatasan.'
             : 'My brother is tainted by the Veil mist! I have one cure—save him or save the frontier garrison.',
          [
            {
              label: id ? '[Pilihan Moral] Selamatkan Kakak Lyra (Belas Kasih)' : '[Moral] Save Lyra’s Brother (Compassion)',
              onSelect: () => {
                this.moralScore += 1;
                this.quests.side_lyra.status = 'done';
                this.player.materials.veil_shard += 2;
                this.grantXP(75);
                this.toast(id ? 'Lyra berterima kasih. +2 Pecahan Tabir' : 'Lyra is grateful. +2 Veil Shards');
              }
            },
            {
              label: id ? '[Pilihan Moral] Prioritaskan Pasukan Perbatasan (Tugas Ordo)' : '[Moral] Save the Garrison (Duty)',
              onSelect: () => {
                this.moralScore -= 1;
                this.quests.side_lyra.status = 'done';
                this.player.skillPoints += 1;
                this.grantXP(75);
                this.toast(id ? 'Pasukan selamat. +1 Poin Skill' : 'Garrison saved. +1 Skill Point');
              }
            }
          ]
        );
      } else if (npc.id === 'malakor') {
        A.UI.showDialog(this, npc.name, npc.role[this.lang],
          id ? 'Kau tiba juga, Kael. Ordo Penjaga selalu membohongimu—Tabir bukanlah pelindung, melainkan penjara! Bergabunglah denganku atau hadapi Penguasa Tabir!'
             : 'You made it, Kael. The Order lied—the Veil is a cage, not a shield! Stand aside or face the Lord of the Veil!',
          [{
            label: id ? 'Pengkhianat! Cabut pedangmu!' : 'Traitor! Draw your blade!',
            onSelect: () => {
              npc.mesh.visible = false;
              npc.x = 9999; // Hide NPC as boss fight begins
              this.quests.main_6.status = 'active';
              A.Audio.play('roar');
              this.toast(id ? 'BABAK III: Pertarungan Terakhir Dimulai!' : 'ACT III: Final Battle Begins!');
            }
          }]
        );
      } else {
        A.UI.showDialog(this, npc.name, npc.role[this.lang],
          id ? 'Waspadalah terhadap serangan musuh yang bersinar merah. Tangkis tepat waktu untuk menghancurkan pertahanan mereka!'
             : 'Watch for glowing enemy telegraphs. Time your Parry to shatter their poise!',
          [{ label: id ? 'Baik' : 'Understood' }]
        );
      }
    },

    onPuzzleSolved(item) {
      this.solvedPuzzles[item.id] = true;
      const cnt = Object.keys(this.solvedPuzzles).length;
      this.player.materials.veil_shard += 2;
      this.player.maxVeil += 15;
      this.player.veil = this.player.maxVeil;
      this.grantXP(90);
      A.Audio.play('quest');
      this.quests.puzzle_seals.customObj = this.lang === 'id'
        ? `Pecahkan Monolit Rune (${cnt}/3)` : `Solve Rune Monoliths (${cnt}/3)`;
      if (cnt >= 3) this.quests.puzzle_seals.status = 'done';
      this.toast(this.lang === 'id' ? 'Monolit Rune Terbuka! +15 Max Mana Tabir & +2 Pecahan Tabir' : 'Rune Monolith Solved! +15 Max Veil & +2 Shards');
    },

    onEnemyDefeated(e) {
      this.grantXP(e.xpReward);
      if (e.dropMat) {
        this.player.materials[e.dropMat] = (this.player.materials[e.dropMat] || 0) + (e.isBoss ? 2 : 1);
      }
      if (this.lockedEnemy === e) this.lockedEnemy = null;

      if (e.isBoss) {
        this.sealsCollected = Math.min(5, this.sealsCollected + 1);
        this.player.skillPoints += 1;
        A.Audio.play('quest');

        if (e.id === 'boss_wolf') { this.quests.main_2.status = 'done'; this.quests.main_3.status = 'active'; }
        else if (e.id === 'boss_hydra') { this.quests.main_3.status = 'done'; this.quests.main_4.status = 'active'; }
        else if (e.id === 'boss_giant') { this.quests.main_4.status = 'done'; this.quests.main_5.status = 'active'; }
        else if (e.id === 'boss_sandworm') { this.quests.main_5.status = 'done'; this.quests.main_6.status = 'active'; }
        else if (e.id === 'boss_malakor') {
          this.quests.main_6.status = 'done';
          this.triggerFinalChoice();
          return;
        }
        A.UI.saveToStorage(this, 'auto');
        this.toast((e.name) + (this.lang === 'id' ? ' Dikalahkan! Segel Kuno Diraih!' : ' Defeated! Ancient Seal Reclaimed!'));
      }
    },

    triggerFinalChoice() {
      const id = this.lang === 'id';
      document.body.classList.add('cinematic');
      A.UI.showDialog(this, 'Jantung Tabir Auren', id ? 'Pilihan Akhir Nasib Dunia' : 'Final Choice of the World',
        id ? 'Malakor telah tumbang. Inti Tabir berdenyut di hadapanmu. Bagaimana kau akan menentukan nasib Aethermoor?'
           : 'Malakor has fallen. The Veil Core pulses before you. How will you seal the fate of Aethermoor?',
        [
          {
            label: id ? 'Segel Abadi — Pulihkan Tabir & jaga batas dunia manusia.' : 'Eternal Seal — Restore the Veil and protect humanity.',
            onSelect: () => this.showEnding('TABIR ABADI', id
              ? 'Kael menancapkan lima Segel Kuno ke Jantung Auren. Retakan langit tertutup perlahan, melahirkan fajar baru bagi Aethermoor.'
              : 'Kael drives the five Ancient Seals into the Auren Heart. The sky rift heals, bringing a peaceful dawn to Aethermoor.')
          },
          {
            label: id ? 'Hancurkan & Bangun Ulang — Bebaskan manusia & sihir Tabir menjadi satu.' : 'Shatter & Remake — Merge humanity and Veil magic into one.',
            onSelect: () => this.showEnding('FAJAR DUNIA BARU', id
              ? 'Kael menghancurkan belenggu kuno. Sihir Tabir mengalir bebas tanpa monster—awal era peradaban baru.'
              : 'Kael shatters the ancient shackles. Pure Veil energy harmonizes with the mortal realm—a new age begins.')
          }
        ]
      );
    },

    showEnding(title, body) {
      document.body.classList.remove('cinematic');
      this.paused = true;
      A.UI.el.endTitle.textContent = title;
      A.UI.el.endBody.textContent = body;
      A.UI.el.endStats.innerHTML = `<p style="color:var(--gold-soft);font-size:13px">Level ${this.player.level} • ${this.sealsCollected}/5 Segel • Weapon Tier ${this.player.weaponTier} • Moral ${this.moralScore}</p>`;
      A.UI.el.endingOverlay.classList.remove('hidden');
      A.UI.saveToStorage(this, 'auto');
    },

    onPlayerDeath() {
      this.toast(this.lang === 'id' ? 'Kael gugur... Bangkit kembali di Kuil terdekat.' : 'Kael fell... Reviving at the nearest Shrine.');
      setTimeout(() => {
        const p = this.player;
        p.pos.set(0, A.World.getTerrainHeight(0, 16), 16);
        p.hp = p.maxHp;
        p.stamina = p.maxStamina;
        p.veil = p.maxVeil;
        p.flasks = p.maxFlasks;
        p.state = 'idle';
      }, 1500);
    },

    grantXP(amt) {
      const p = this.player;
      p.xp += amt;
      while (p.xp >= p.xpNext) {
        p.xp -= p.xpNext;
        p.level += 1;
        p.skillPoints += 1;
        p.xpNext = Math.round(p.xpNext * 1.35);
        p.getStats();
        p.hp = p.maxHp;
        A.Audio.play('quest');
        this.toast((this.lang === 'id' ? 'Naik Level! LV ' : 'Level Up! LV ') + p.level + ' (+1 Skill Point)');
      }
    },

    updatePlayer(dt, time) {
      const p = this.player;
      const rig = p.rig;

      if (p.stateTimer > 0) {
        p.stateTimer -= dt;
        if (p.stateTimer <= 0 && p.state !== 'dead') p.state = 'idle';
      }

      // Combine Desktop WASD + Mobile Virtual Stick
      let inX = 0, inZ = 0;
      if (this.keys.w || this.keys.arrowup) inZ += 1;
      if (this.keys.s || this.keys.arrowdown) inZ -= 1;
      if (this.keys.a || this.keys.arrowleft) inX -= 1;
      if (this.keys.d || this.keys.arrowright) inX += 1;

      const ts = A.UI.touchState;
      if (Math.abs(ts.moveX) > 0.05 || Math.abs(ts.moveY) > 0.05) {
        inX += ts.moveX;
        inZ -= ts.moveY;
      }

      // Camera rotation from mobile touch look zone
      if (Math.abs(ts.lookDeltaX) > 0 || Math.abs(ts.lookDeltaY) > 0) {
        this.camYaw -= ts.lookDeltaX * 0.0055;
        this.camPitch = Math.max(0.08, Math.min(1.15, this.camPitch + ts.lookDeltaY * 0.004));
        ts.lookDeltaX = 0;
        ts.lookDeltaY = 0;
      }

      const len = Math.hypot(inX, inZ);
      const isSprinting = (this.keys.shift || ts.sprint) && p.stamina > 5;
      const speedBonus = p.unlockedSkills.swift_step ? 1.12 : 1.0;
      let moveSpeed = (p.mounted ? 15.5 : isSprinting ? 11.2 : 7.4) * speedBonus;

      if (p.state === 'dodge') {
        p.pos.x += Math.sin(p.yaw) * 16.5 * dt;
        p.pos.z += Math.cos(p.yaw) * 16.5 * dt;
      } else if (len > 0.05 && p.state !== 'attack' && p.state !== 'heavy' && p.state !== 'dead') {
        const nx = inX / Math.max(1, len);
        const nz = inZ / Math.max(1, len);
        // Camera-relative world movement direction
        const sinY = Math.sin(this.camYaw), cosY = Math.cos(this.camYaw);
        const moveWx = nx * cosY - nz * sinY;
        const moveWz = -nx * sinY - nz * cosY;

        p.yaw = Math.atan2(moveWx, moveWz);
        p.pos.x += moveWx * moveSpeed * dt;
        p.pos.z += moveWz * moveSpeed * dt;
        if (isSprinting && !p.mounted) p.stamina = Math.max(0, p.stamina - 12 * dt);
        if (p.state === 'idle') p.state = 'move';
      } else if (p.state === 'move') {
        p.state = 'idle';
      }

      // World boundary & prop collision resolution
      p.pos.x = Math.max(-154, Math.min(154, p.pos.x));
      p.pos.z = Math.max(-154, Math.min(154, p.pos.z));
      for (const c of this.world.colliders) {
        const dx = p.pos.x - c.x, dz = p.pos.z - c.z;
        const d = Math.hypot(dx, dz);
        const minD = c.r + 0.55;
        if (d < minD && d > 0.001) {
          p.pos.x = c.x + (dx / d) * minD;
          p.pos.z = c.z + (dz / d) * minD;
        }
      }

      // Gravity & Terrain Snap (with swimming buoyance)
      const groundY = Math.max(-1.6, A.World.getTerrainHeight(p.pos.x, p.pos.z));
      if (!p.grounded || p.vel.y > 0) {
        p.vel.y -= 22 * dt;
        p.pos.y += p.vel.y * dt;
        if (p.pos.y <= groundY) {
          p.pos.y = groundY;
          p.vel.y = 0;
          p.grounded = true;
        }
      } else {
        p.pos.y = groundY;
      }

      // Articulated Kael Animations
      rig.root.rotation.y = p.yaw;
      rig.bodyPivot.position.y = p.mounted ? 0.72 : 0;
      const walkCycle = (len > 0.05) ? Math.sin(time * (isSprinting ? 14 : 9)) : 0;
      rig.legL.rotation.x = walkCycle * 0.55;
      rig.legR.rotation.x = -walkCycle * 0.55;
      rig.capePivot.rotation.x = 0.12 + (len > 0.05 ? 0.35 : 0.05) + Math.sin(time * 4.5) * 0.08;

      if (p.state === 'attack' || p.state === 'heavy') {
        rig.armRPivot.rotation.x = -1.6 + Math.sin((0.3 - p.stateTimer) * 14) * 1.4;
        rig.armRPivot.rotation.z = (p.comboStep % 2 ? 0.5 : -0.5);
      } else if (p.state === 'parry') {
        rig.armLPivot.rotation.x = -1.2;
        rig.armLPivot.rotation.y = 0.7;
        rig.armRPivot.rotation.x = -0.7;
      } else {
        rig.armLPivot.rotation.set(-walkCycle * 0.4, 0, 0);
        rig.armRPivot.rotation.set(walkCycle * 0.4, 0, 0);
      }

      // Nearest Interactable check
      let best = null, bestD = 3.8;
      for (const n of this.npcs) {
        const d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z);
        if (d < bestD) { bestD = d; best = { kind: 'npc', ref: n, label: { id: 'Bicara: ' + n.name, en: 'Talk: ' + n.name } }; }
      }
      for (const it of this.world.interactables) {
        const d = Math.hypot(it.x - p.pos.x, it.z - p.pos.z);
        if (d < it.radius && d < bestD) { bestD = d; best = it; }
      }
      this.nearestInteract = best;
      if (best) {
        A.UI.el.interactPrompt.classList.remove('hidden');
        A.UI.el.interactLabel.textContent = best.label[this.lang];
      } else {
        A.UI.el.interactPrompt.classList.add('hidden');
      }
    },

    updateCameraAndAtmosphere(dt, time) {
      const p = this.player;
      const biome = A.World.getCurrentBiome(p.pos.x, p.pos.z);

      // Day/night smooth progression (1 full day every ~180s)
      this.timeOfDay = (this.timeOfDay + dt * 0.004) % 1;
      const sunAngle = (this.timeOfDay - 0.25) * Math.PI * 2;
      const sunDir = new THREE.Vector3(Math.cos(sunAngle) * 0.65, Math.sin(sunAngle), 0.45).normalize();
      const dayFactor = Math.max(0, Math.min(1, sunDir.y * 1.4 + 0.35));

      this.sharedUniforms.uTime.value = time;
      this.sharedUniforms.uSunDir.value.copy(sunDir);
      this.sharedUniforms.uDayFactor.value = dayFactor;
      this.sharedUniforms.uBiomeSky.value.lerp(new THREE.Color(biome.skyColor), dt * 1.8);
      this.sharedUniforms.uPlayerPos.value.copy(p.pos);

      this.sunLight.position.copy(p.pos).addScaledVector(sunDir, 55);
      this.sunLight.target.position.copy(p.pos);
      this.sunLight.intensity = 0.35 + dayFactor * 1.25;
      this.hemiLight.intensity = 0.42 + dayFactor * 0.45;
      this.scene.fog.color.lerp(new THREE.Color(biome.fogColor), dt * 2.0);
      this.scene.fog.density += (biome.fogDensity - this.scene.fog.density) * Math.min(1, dt * 2.0);

      A.Audio.updateAmbience(biome.id, !!this.activeBoss);

      if (!this.inGame) {
        // Scenic orbit camera on Title Screen
        const a = time * 0.14;
        this.camera.position.set(Math.sin(a) * 28, 12, Math.cos(a) * 28);
        this.camera.lookAt(0, 2, -6);
        return biome;
      }

      // Lock-on camera soft bias
      if (this.lockedEnemy && this.lockedEnemy.state !== 'dead' && !this.photoMode) {
        const targetYaw = Math.atan2(p.pos.x - this.lockedEnemy.pos.x, p.pos.z - this.lockedEnemy.pos.z);
        let diff = targetYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * Math.min(1, dt * 4.5);
      }

      const lookTarget = p.pos.clone().add(new THREE.Vector3(0, 1.8, 0));
      const cx = lookTarget.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      const cz = lookTarget.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      let cy = lookTarget.y + Math.sin(this.camPitch) * this.camDist;
      const minGround = A.World.getTerrainHeight(cx, cz) + 0.85;
      if (cy < minGround) cy = minGround;

      const shake = A.Combat.shake;
      this.camera.position.set(
        cx + (Math.random() - 0.5) * shake,
        cy + (Math.random() - 0.5) * shake,
        cz + (Math.random() - 0.5) * shake
      );
      this.camera.lookAt(lookTarget);
      return biome;
    },

    loop(now) {
      requestAnimationFrame((t) => this.loop(t));
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      const time = now * 0.001;
      this.fpsSmoothed = this.fpsSmoothed * 0.92 + (1 / dt) * 0.08;

      if (this.inGame && !this.paused) {
        this.updatePlayer(dt, time);
        A.Combat.update(this, dt, time);
        this.world.update(dt, time, this.player.pos, A.World.getCurrentBiome(this.player.pos.x, this.player.pos.z));
        this.autosaveTimer += dt;
        if (this.autosaveTimer > 25) {
          this.autosaveTimer = 0;
          A.UI.saveToStorage(this, 'auto');
        }
      }

      // Spin NPC markers gently
      for (const n of this.npcs) {
        if (n.mesh.userData.marker) n.mesh.userData.marker.rotation.y += dt * 1.8;
      }

      const biome = this.updateCameraAndAtmosphere(dt, time);
      this.postFX.render(this.scene, this.camera, time);

      if (this.inGame && !this.paused && this.settings.showHud) {
        A.UI.updateHUD(this, this.fpsSmoothed, biome, this.timeOfDay);
      }
    }
  };

  window.addEventListener('DOMContentLoaded', () => ctx.init());
  A.Engine = ctx;
})(window.AETHER = window.AETHER || {});
