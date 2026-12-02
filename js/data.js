// Core Game Data: Biomes, Quests (3 Acts), Skill Trees, Crafting, Bestiary & Localization
(function (A) {
  'use strict';

  A.I18N = {
    id: {
      title_eyebrow: 'CHRONICLES OF THE FALLEN VEIL',
      title_tagline: 'Tutup lima Segel Kuno. Ungkap pengkhianatan di dalam Ordo Penjaga Tabir.',
      lbl_difficulty: 'Tingkat Kesulitan',
      lbl_quality: 'Kualitas Shader & PBR',
      lbl_language: 'Bahasa / Language',
      diff_story: 'Cerita (Santai)',
      diff_normal: 'Normal (Seimbang)',
      diff_hard: 'Sulit (Taktis)',
      diff_brutal: 'Brutal (Penjaga Sejati)',
      btn_continue: 'Lanjutkan Petualangan',
      btn_new_game: 'Mulai Petualangan Baru',
      btn_save_slots: 'Slot Simpanan (3 Slot)',
      hint_controls: 'Desktop: WASD + Mouse / Klik Kiri (Serang) / Klik Kanan (Tangkis) / Spasi (Hindar) / Q (Busur) | Mobile: Full Touch HUD Otomatis',
      act_attack: 'SERANG',
      act_heavy: 'BERAT',
      act_parry: 'TANGKIS',
      act_dodge: 'HINDAR',
      act_bow: 'BUSUR',
      act_jump: 'LOMPAT',
      tab_quests: 'Quest',
      tab_skills: 'Skill',
      tab_craft: 'Tempa & Gear',
      tab_map: 'Peta',
      tab_bestiary: 'Bestiary',
      tab_settings: 'Pengaturan',
      skill_points: 'Poin Skill Tersedia:',
      set_graphics: 'Grafis & Performa',
      set_audio_lang: 'Audio & Bahasa',
      set_access: 'Aksesibilitas',
      set_saves: 'Simpan & Muat (3 Slot)',
      btn_return_title: 'Kembali ke Layar Judul',
      photo_title: 'MODE FOTO SINEMATIK',
      photo_snap: 'Ambil Foto',
      close: 'Tutup'
    },
    en: {
      title_eyebrow: 'CHRONICLES OF THE FALLEN VEIL',
      title_tagline: 'Seal the five Ancient Seals. Uncover betrayal inside the Veil Warden Order.',
      lbl_difficulty: 'Difficulty',
      lbl_quality: 'Shader & PBR Quality',
      lbl_language: 'Language / Bahasa',
      diff_story: 'Story (Relaxed)',
      diff_normal: 'Normal (Balanced)',
      diff_hard: 'Hard (Tactical)',
      diff_brutal: 'Brutal (True Warden)',
      btn_continue: 'Continue Adventure',
      btn_new_game: 'New Adventure',
      btn_save_slots: 'Save Slots (3 Slots)',
      hint_controls: 'Desktop: WASD + Mouse / LMB (Attack) / RMB (Parry) / Space (Dodge) / Q (Bow) | Mobile: Full Touch HUD',
      act_attack: 'ATTACK',
      act_heavy: 'HEAVY',
      act_parry: 'PARRY',
      act_dodge: 'DODGE',
      act_bow: 'BOW',
      act_jump: 'JUMP',
      tab_quests: 'Quests',
      tab_skills: 'Skills',
      tab_craft: 'Forge & Gear',
      tab_map: 'Map',
      tab_bestiary: 'Bestiary',
      tab_settings: 'Settings',
      skill_points: 'Available Skill Points:',
      set_graphics: 'Graphics & Performance',
      set_audio_lang: 'Audio & Language',
      set_access: 'Accessibility',
      set_saves: 'Save & Load (3 Slots)',
      btn_return_title: 'Return to Title',
      photo_title: 'CINEMATIC PHOTO MODE',
      photo_snap: 'Take Snapshot',
      close: 'Close'
    }
  };

  A.BIOMES = {
    elmoor: {
      id: 'elmoor',
      name: { id: 'Hutan Kabut Elmoor', en: 'Elmoor Mistwood' },
      weather: { id: 'Berkabut Lembap', en: 'Damp Mist' },
      center: { x: 0, z: 0 },
      radius: 56,
      skyColor: 0x3b5968,
      fogColor: 0x24343f,
      fogDensity: 0.0115,
      groundColor: 0x2f432b,
      particleColor: 0x7dd3fc,
      bossName: { id: 'Serigala Berkulit Bayangan', en: 'Shadow-Skinned Direwolf' },
      weakness: { id: 'Lemah: Cahaya Tabir / Tangkis', en: 'Weak: Veil Light / Parry' }
    },
    vharun: {
      id: 'vharun',
      name: { id: 'Rawa Mati Vharun', en: 'Vharun Deadmire' },
      weather: { id: 'Spora Beracun', en: 'Toxic Spores' },
      center: { x: -95, z: -5 },
      radius: 50,
      skyColor: 0x1e4028,
      fogColor: 0x13261a,
      fogDensity: 0.014,
      groundColor: 0x212f1d,
      particleColor: 0x4ade80,
      bossName: { id: 'Hydra Rawa Vharun', en: 'Vharun Swamp Hydra' },
      weakness: { id: 'Lemah: Serangan Berat / Busur Kepala', en: 'Weak: Heavy Strike / Headshot' }
    },
    kharn: {
      id: 'kharn',
      name: { id: 'Pegunungan Salju Kharn', en: 'Kharn Frostpeaks' },
      weather: { id: 'Badai Salju', en: 'Blizzard' },
      center: { x: 95, z: -5 },
      radius: 52,
      skyColor: 0x6b89a8,
      fogColor: 0x4a6078,
      fogDensity: 0.011,
      groundColor: 0xbfd4e6,
      particleColor: 0xe0f2fe,
      bossName: { id: 'Raksasa Es Kharn', en: 'Kharn Frost Giant' },
      weakness: { id: 'Lemah: Pecah Zirah / Tangkis Sempurna', en: 'Weak: Armor Break / Perfect Parry' }
    },
    zahra: {
      id: 'zahra',
      name: { id: 'Gurun Tulang Zahra', en: 'Zahra Bone Desert' },
      weather: { id: 'Badai Pasir', en: 'Sandstorm' },
      center: { x: 4, z: 98 },
      radius: 52,
      skyColor: 0x9a6434,
      fogColor: 0x5c3c1e,
      fogDensity: 0.011,
      groundColor: 0xb88b52,
      particleColor: 0xfbbf24,
      bossName: { id: 'Cacing Pasir Raksasa', en: 'Colossal Sandworm' },
      weakness: { id: 'Lemah: Gelombang Tabir / Busur Inti', en: 'Weak: Veil Nova / Core Shot' }
    },
    auren: {
      id: 'auren',
      name: { id: 'Kota Tenggelam Auren', en: 'Sunken City of Auren' },
      weather: { id: 'Gema Tabir Kuno', en: 'Ancient Veil Resonance' },
      center: { x: 0, z: -108 },
      radius: 56,
      skyColor: 0x2e1f4d,
      fogColor: 0x140e24,
      fogDensity: 0.0105,
      groundColor: 0x1b1e2e,
      particleColor: 0xc084fc,
      bossName: { id: 'Penguasa Tabir (Malakor)', en: 'Lord of the Veil (Malakor)' },
      weakness: { id: 'Lemah: Semua Teknik Penjaga', en: 'Weak: All Warden Techniques' }
    }
  };

  A.DIFFICULTIES = {
    story: { enemyDmg: 0.55, enemyHp: 0.7, parryWindow: 0.48 },
    normal: { enemyDmg: 1.0, enemyHp: 1.0, parryWindow: 0.34 },
    hard: { enemyDmg: 1.45, enemyHp: 1.35, parryWindow: 0.25 },
    brutal: { enemyDmg: 2.0, enemyHp: 1.75, parryWindow: 0.19 }
  };

  A.SKILL_TREES = {
    pedang: {
      title: { id: 'Pohon Pedang', en: 'Blade Tree' },
      nodes: [
        { id: 'blade_fury', name: { id: 'Tebasan Mematikan', en: 'Lethal Edge' }, desc: { id: '+25% damage serangan pedang & kombo.', en: '+25% sword & combo damage.' }, cost: 1 },
        { id: 'parry_master', name: { id: 'Refleks Penjaga', en: 'Warden Reflex' }, desc: { id: 'Jendela tangkis lebih luas & +45% Poise break.', en: 'Wider parry window & +45% poise break.' }, cost: 1 },
        { id: 'heavy_cleave', name: { id: 'Hantaman Pemecah Zirah', en: 'Armor Shatter' }, desc: { id: 'Serangan berat menembus pertahanan & memicu stun.', en: 'Heavy attacks shred armor & boost stagger.' }, cost: 2 }
      ]
    },
    bayangan: {
      title: { id: 'Pohon Bayangan', en: 'Shadow Tree' },
      nodes: [
        { id: 'swift_step', name: { id: 'Langkah Senyap', en: 'Phantom Stride' }, desc: { id: 'Biaya stamina hindar -35% & gerak +12%.', en: 'Dodge stamina -35% & move speed +12%.' }, cost: 1 },
        { id: 'eagle_eye', name: { id: 'Mata Elang Tabir', en: 'Veil Hawkeye' }, desc: { id: 'Damage busur +40% & titik lemah 2.4x crit.', en: 'Bow damage +40% & weak-point 2.4x crit.' }, cost: 1 },
        { id: 'shadow_crit', name: { id: 'Eksekusi Bayangan', en: 'Shadow Execution' }, desc: { id: 'Peluang Crit +25% setelah hindar sempurna.', en: '+25% Crit chance after dodging.' }, cost: 2 }
      ]
    },
    tabir: {
      title: { id: 'Pohon Tabir', en: 'Veil Tree' },
      nodes: [
        { id: 'veil_flow', name: { id: 'Aliran Energi Tabir', en: 'Veil Conduit' }, desc: { id: 'Regenerasi Mana Tabir +60% lebih cepat.', en: 'Veil energy regenerates 60% faster.' }, cost: 1 },
        { id: 'nova_amplified', name: { id: 'Ledakan Tabir Agung', en: 'Grand Veil Nova' }, desc: { id: 'Skill 1-3 memberi +40% damage & jangkauan.', en: 'Skills 1-3 gain +40% damage & radius.' }, cost: 1 },
        { id: 'warden_aegis', name: { id: 'Perisai Cahaya Kuno', en: 'Ancient Light Aegis' }, desc: { id: '+50 HP Maksimal & Ramuan menyembuhkan 100%.', en: '+50 Max HP & Flasks heal 100%.' }, cost: 2 }
      ]
    }
  };

  A.CRAFT_RECIPES = [
    {
      id: 'wpn_shadow', slot: 'weapon', tier: 2,
      name: { id: 'Pedang Taring Bayangan', en: 'Shadowfang Greatsword' },
      atk: 36, color: 0xa855f7,
      desc: { id: 'Ditempa dari kulit Serigala Bayangan. +12 ATK & kilau ungu.', en: 'Forged from Shadow Wolf pelts. +12 ATK & violet edge.' },
      mats: { shadow_pelt: 2, veil_shard: 2 }
    },
    {
      id: 'wpn_frost', slot: 'weapon', tier: 3,
      name: { id: 'Pemecah Gletser Kharn', en: 'Kharn Frostcleaver' },
      atk: 52, color: 0x38bdf8,
      desc: { id: 'Bilah kristal es abadi. +28 ATK & mematahkan zirah lebih cepat.', en: 'Eternal glacial blade. +28 ATK & high poise break.' },
      mats: { frost_core: 2, hydra_gland: 1 }
    },
    {
      id: 'wpn_sovereign', slot: 'weapon', tier: 4,
      name: { id: 'Pedang Tabir Auren', en: 'Auren Veilblade' },
      atk: 72, color: 0xfacc15,
      desc: { id: 'Senjata legendaris Penjaga Tabir Tertinggi.', en: 'Legendary blade of the Supreme Veil Warden.' },
      mats: { sand_chitin: 2, veil_shard: 4 }
    },
    {
      id: 'arm_umbral', slot: 'armor', tier: 2,
      name: { id: 'Jubah Kulit Bayangan', en: 'Umbral Warden Mail' },
      def: 20, hpBonus: 40, color: 0x3b2f4a, trim: 0xa855f7,
      desc: { id: 'Zirah ringan berlapis mantel bayangan. +40 HP & +10 DEF.', en: 'Shadow-lined armor. +40 Max HP & +10 DEF.' },
      mats: { shadow_pelt: 2, hydra_gland: 1 }
    },
    {
      id: 'arm_glacial', slot: 'armor', tier: 3,
      name: { id: 'Baju Zirah Gletser', en: 'Glacial Bastion Plate' },
      def: 34, hpBonus: 85, color: 0x1e3a5f, trim: 0x7dd3fc,
      desc: { id: 'Pelat baja Kharn bertatahkan kristal es. +85 HP & +24 DEF.', en: 'Kharn steel plates with frost crystals. +85 HP & +24 DEF.' },
      mats: { frost_core: 2, sand_chitin: 1 }
    },
    {
      id: 'arm_sovereign', slot: 'armor', tier: 4,
      name: { id: 'Zirah Penjaga Agung', en: 'Sovereign Veil Plate' },
      def: 50, hpBonus: 140, color: 0x1e1b2e, trim: 0xfacc15,
      desc: { id: 'Zirah emas obsidian dari Kota Tenggelam Auren.', en: 'Obsidian-gold plate of Sunken Auren.' },
      mats: { sand_chitin: 2, veil_shard: 5 }
    }
  ];

  A.QUEST_DEFS = [
    {
      id: 'main_1', type: 'main',
      act: { id: 'BABAK I: RETAKAN', en: 'ACT I: THE RIFT' },
      title: { id: 'Api di Pos Penjaga', en: 'Fire at the Watchpost' },
      desc: { id: 'Desa perbatasan diserang monster Tabir. Temui Tetua Theron dan singkirkan pengintai bayangan di Elmoor.', en: 'The frontier is under siege. Speak with Elder Theron and clear the Rift scouts in Elmoor.' },
      objText: { id: 'Bicara dengan Tetua Theron di Pos Penjaga Elmoor', en: 'Speak with Elder Theron at Elmoor Watchpost' }
    },
    {
      id: 'main_2', type: 'main',
      act: { id: 'BABAK II: LIMA SEGEL', en: 'ACT II: FIVE SEALS' },
      title: { id: 'Segel Pertama: Hutan Kabut', en: 'First Seal: Elmoor Mistwood' },
      desc: { id: 'Serigala Berkulit Bayangan menjaga Segel Elmoor. Pecahkan Segel Rune Kuno atau taklukkan sang alpha.', en: 'The Shadow Direwolf guards the Elmoor Seal. Unlock the Ancient Rune Seal and defeat the beast.' },
      objText: { id: 'Aktifkan Segel Rune Elmoor & kalahkan Serigala Bayangan', en: 'Activate Elmoor Rune Seal & slay Shadow Direwolf' }
    },
    {
      id: 'main_3', type: 'main',
      act: { id: 'BABAK II: LIMA SEGEL', en: 'ACT II: FIVE SEALS' },
      title: { id: 'Segel Kedua: Rawa Mati Vharun', en: 'Second Seal: Vharun Deadmire' },
      desc: { id: 'Rawa di barat diracuni cahaya hijau Tabir. Kalahkan Hydra Rawa Vharun untuk memulihkan Segel kedua.', en: 'Toxic green Veil light taints the western mire. Defeat the Swamp Hydra to restore the second Seal.' },
      objText: { id: 'Pergi ke Rawa Vharun (Barat) & kalahkan Hydra Rawa', en: 'Travel to Vharun Mire (West) & slay Swamp Hydra' }
    },
    {
      id: 'main_4', type: 'main',
      act: { id: 'BABAK II: LIMA SEGEL', en: 'ACT II: FIVE SEALS' },
      title: { id: 'Segel Ketiga: Salju Kharn', en: 'Third Seal: Kharn Frostpeaks' },
      desc: { id: 'Badai salju menelan puncak timur. Hancurkan zirah Raksasa Es Kharn untuk merebut Segel Ketiga.', en: 'Blizzards swallow the eastern peaks. Shatter the Frost Giant armor to reclaim the third Seal.' },
      objText: { id: 'Daki Pegunungan Kharn (Timur) & kalahkan Raksasa Es', en: 'Climb Kharn Peaks (East) & slay Frost Giant' }
    },
    {
      id: 'main_5', type: 'main',
      act: { id: 'BABAK II: LIMA SEGEL', en: 'ACT II: FIVE SEALS' },
      title: { id: 'Segel Keempat: Gurun Zahra', en: 'Fourth Seal: Zahra Bone Desert' },
      desc: { id: 'Di selatan, tulang raksasa terkubur di badai pasir. Kalahkan Cacing Pasir Raksasa demi Segel Keempat.', en: 'Colossal bones rest beneath southern sandstorms. Defeat the Giant Sandworm for the fourth Seal.' },
      objText: { id: 'Jelajahi Gurun Zahra (Selatan) & kalahkan Cacing Pasir', en: 'Traverse Zahra Desert (South) & slay Giant Sandworm' }
    },
    {
      id: 'main_6', type: 'main',
      act: { id: 'BABAK III: TABIR JATUH', en: 'ACT III: THE VEIL FALLS' },
      title: { id: 'Pengkhianatan di Kota Auren', en: 'Betrayal in Sunken Auren' },
      desc: { id: 'Komandan Malakor mengkhianati Ordo dan menyerap Segel Kelima di Kota Tenggelam Auren. Hentikan Penguasa Tabir!', en: 'Commander Malakor betrayed the Order at Sunken Auren. Confront the Lord of the Veil!' },
      objText: { id: 'Masuki Kota Tenggelam Auren (Utara) & kalahkan Penguasa Tabir', en: 'Enter Sunken Auren (North) & defeat Lord of the Veil' }
    },
    {
      id: 'side_lyra', type: 'side',
      act: { id: 'QUEST SAMPINGAN', en: 'SIDE QUEST' },
      title: { id: 'Sumpah Penjaga yang Hilang', en: 'Oath of the Lost Scout' },
      desc: { id: 'Pengintai Lyra mencari kakaknya yang terinfeksi energi Tabir. Pilihan moralmu menentukan nasibnya.', en: 'Scout Lyra searches for her Veil-tainted brother. Your moral choice decides his fate.' },
      objText: { id: 'Bicara dengan Lyra di pinggir Hutan Elmoor', en: 'Speak with Lyra near Elmoor outskirts' }
    },
    {
      id: 'hunt_alpha', type: 'hunt',
      act: { id: 'PERBURUAN MONSTER', en: 'MONSTER HUNT' },
      title: { id: 'Jejak Pemburu Kabut', en: 'Tracks of the Mist Stalker' },
      desc: { id: 'Selidiki 2 jejak energi bercahaya di Elmoor & Vharun untuk melacak monster pemburu langka.', en: 'Investigate 2 glowing monster tracks in Elmoor & Vharun to uncover rare prey.' },
      objText: { id: 'Periksa Jejak Monster bercahaya (0/2)', en: 'Inspect glowing Monster Tracks (0/2)' }
    },
    {
      id: 'puzzle_seals', type: 'puzzle',
      act: { id: 'TEKA-TEKI KUNO', en: 'ANCIENT PUZZLE' },
      title: { id: 'Penyelarasan Monolit Tabir', en: 'Alignment of Veil Monoliths' },
      desc: { id: 'Aktifkan Monolit Rune Kuno yang tersebar di dunia untuk membuka rahasia dan bonus Mana Tabir.', en: 'Align Ancient Rune Monoliths across the world to unlock ancient lore & Veil energy.' },
      objText: { id: 'Pecahkan Monolit Rune Kuno (0/3)', en: 'Solve Ancient Rune Monoliths (0/3)' }
    },
    {
      id: 'hidden_lore', type: 'hidden',
      act: { id: 'QUEST TERSEMBUNYI', en: 'HIDDEN QUEST' },
      title: { id: 'Kronik Tabir yang Terlupakan', en: 'Forgotten Veil Chronicles' },
      desc: { id: 'Temukan batu prasasti lore tersembunyi yang mencatat sejarah asli retaknya Tabir.', en: 'Discover hidden lore obelisks revealing the true origin of the Veil fracture.' },
      objText: { id: 'Temukan Prasasti Lore Kuno (0/4)', en: 'Discover Ancient Lore Obelisks (0/4)' }
    }
  ];

  A.BESTIARY = [
    { id: 'wolf', name: 'Serigala Berkulit Bayangan', biome: 'Elmoor', weak: 'Cahaya Tabir & Tangkis', note: 'Berburu berkelompok di kabut; mata bersinar ungu sebelum menerkam.' },
    { id: 'hydra', name: 'Hydra Rawa Vharun', biome: 'Vharun', weak: 'Serangan Berat & Busur', note: 'Tiga kepala beracun menyemburkan asam; lemah saat kepala menunduk.' },
    { id: 'giant', name: 'Raksasa Es Kharn', biome: 'Kharn', weak: 'Pecah Zirah & Tangkis', note: 'Memakai zirah gletser yang dapat hancur ketika poise mencapai 100%.' },
    { id: 'sandworm', name: 'Cacing Pasir Raksasa', biome: 'Zahra', weak: 'Ledakan Tabir & Busur', note: 'Menyelam di bawah bukit pasir sebelum menyergap ke permukaan.' },
    { id: 'malakor', name: 'Penguasa Tabir (Malakor)', biome: 'Auren', weak: 'Semua Teknik Penjaga', note: 'Mantan Komandan Ordo dengan 3 fase pertarungan dan tebasan dimensi.' }
  ];

  A.MATERIALS_INFO = {
    shadow_pelt: { id: 'Kulit Bayangan', en: 'Shadow Pelt' },
    hydra_gland: { id: 'Kelenjar Bisa Hydra', en: 'Hydra Venom Gland' },
    frost_core: { id: 'Inti Es Abadi', en: 'Eternal Frost Core' },
    sand_chitin: { id: 'Kitin Cacing Pasir', en: 'Sandworm Chitin' },
    veil_shard: { id: 'Pecahan Tabir', en: 'Veil Shard' }
  };
})(window.AETHER = window.AETHER || {});
