// Full Mobile Touch HUD, Desktop UI, Menus, Minimap, Puzzles, Dialog & Save Slots
(function (A) {
  'use strict';

  const SAVE_PREFIX = 'aethermoor_save_v1_';

  A.UI = {
    el: {},
    touchState: {
      moveId: null, moveOriginX: 0, moveOriginY: 0, moveX: 0, moveY: 0, sprint: false,
      lookId: null, lookLastX: 0, lookLastY: 0, lookDeltaX: 0, lookDeltaY: 0
    },
    selectedQuestId: 'main_1',

    init(ctx) {
      const id = (s) => document.getElementById(s);
      this.el = {
        titleScreen: id('titleScreen'),
        btnContinueGame: id('btnContinueGame'),
        btnNewGame: id('btnNewGame'),
        btnLoadSlots: id('btnLoadSlots'),
        titleDifficulty: id('titleDifficulty'),
        titleQuality: id('titleQuality'),
        titleLang: id('titleLang'),

        hudRoot: id('hudRoot'),
        mobileHud: id('mobileHud'),
        btnRestoreHud: id('btnRestoreHud'),
        hpBarFill: id('hpBarFill'),
        hpBarText: id('hpBarText'),
        staminaBarFill: id('staminaBarFill'),
        veilBarFill: id('veilBarFill'),
        kaelLevelBadge: id('kaelLevelBadge'),
        flaskCountBadge: id('flaskCountBadge'),
        tFlaskCount: id('tFlaskCount'),
        sealCountBadge: id('sealCountBadge'),
        fpsBadge: id('fpsBadge'),
        hudBiomeName: id('hudBiomeName'),
        hudTimeWeather: id('hudTimeWeather'),
        compassTrack: id('compassTrack'),
        compassQuestPin: id('compassQuestPin'),
        bossHud: id('bossHud'),
        bossName: id('bossName'),
        bossWeaknessTag: id('bossWeaknessTag'),
        bossHpFill: id('bossHpFill'),
        bossHpDelay: id('bossHpDelay'),
        bossPoiseFill: id('bossPoiseFill'),

        minimapCanvas: id('minimapCanvas'),
        qtAct: id('qtAct'),
        qtTitle: id('qtTitle'),
        qtObj: id('qtObj'),
        interactPrompt: id('interactPrompt'),
        btnInteractPrompt: id('btnInteractPrompt'),
        interactLabel: id('interactLabel'),
        subtitleBox: id('subtitleBox'),
        subSpeaker: id('subSpeaker'),
        subText: id('subText'),
        toastStack: id('toastStack'),
        screenFx: id('screenFx'),
        floatingLayer: id('floatingTextLayer'),
        lockReticle: id('lockReticle'),
        reticleWeak: id('reticleWeak'),
        bowCrosshair: id('bowCrosshair'),

        touchMoveZone: id('touchMoveZone'),
        joystickBase: id('joystickBase'),
        joystickThumb: id('joystickThumb'),
        sprintIndicator: id('sprintIndicator'),
        touchLookZone: id('touchLookZone'),
        tCd1: id('tCd1'),
        tCd2: id('tCd2'),
        tCd3: id('tCd3'),

        rpgMenu: id('rpgMenu'),
        questListPane: id('questListPane'),
        questDetailPane: id('questDetailPane'),
        menuSkillPts: id('menuSkillPts'),
        menuStatsSummary: id('menuStatsSummary'),
        skillTreesGrid: id('skillTreesGrid'),
        gearStatusPane: id('gearStatusPane'),
        craftListPane: id('craftListPane'),
        worldMapCanvas: id('worldMapCanvas'),
        mapFastTravelList: id('mapFastTravelList'),
        bestiaryGrid: id('bestiaryGrid'),
        saveSlotsContainer: id('saveSlotsContainer'),

        slotsModal: id('slotsModal'),
        titleSlotsList: id('titleSlotsList'),
        dialogOverlay: id('dialogOverlay'),
        dlgSpeaker: id('dlgSpeaker'),
        dlgRole: id('dlgRole'),
        dlgText: id('dlgText'),
        dlgChoices: id('dlgChoices'),

        puzzleModal: id('puzzleModal'),
        puzzleTitle: id('puzzleTitle'),
        puzzleDesc: id('puzzleDesc'),
        runeRingsContainer: id('runeRingsContainer'),
        btnPuzzleVerify: id('btnPuzzleVerify'),

        photoModeBar: id('photoModeBar'),
        photoFov: id('photoFov'),
        photoFilter: id('photoFilter'),
        endingOverlay: id('endingOverlay'),
        endTag: id('endTag'),
        endTitle: id('endTitle'),
        endBody: id('endBody'),
        endStats: id('endStats')
      };

      // Auto-detect mobile touch device
      const hasTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth <= 920;
      ctx.settings.showTouch = hasTouch;
      this.syncTouchVisibility(ctx);

      this.bindTitleAndMenuEvents(ctx);
      this.bindTouchControls(ctx);
      this.refreshSaveSlotUI(ctx);
      this.applyLocalization(ctx.lang);
    },

    applyLocalization(lang) {
      const dict = A.I18N[lang] || A.I18N.id;
      document.querySelectorAll('[data-i18n]').forEach((node) => {
        const key = node.getAttribute('data-i18n');
        if (dict[key]) node.textContent = dict[key];
      });
    },

    syncTouchVisibility(ctx) {
      const on = ctx.settings.showTouch || ctx.settings.forceTouch;
      this.el.mobileHud.classList.toggle('off', !on);
    },

    bindTitleAndMenuEvents(ctx) {
      const id = (s) => document.getElementById(s);

      // Check existing autosave for Continue button
      if (localStorage.getItem(SAVE_PREFIX + 'auto')) {
        this.el.btnContinueGame.classList.remove('hidden');
      }

      this.el.titleLang.onchange = () => {
        ctx.lang = this.el.titleLang.value;
        id('setLang').value = ctx.lang;
        this.applyLocalization(ctx.lang);
      };
      this.el.titleDifficulty.onchange = () => {
        ctx.settings.difficulty = this.el.titleDifficulty.value;
        id('setDifficulty').value = ctx.settings.difficulty;
      };
      this.el.titleQuality.onchange = () => {
        ctx.settings.quality = this.el.titleQuality.value;
        id('setQuality').value = ctx.settings.quality;
        if (ctx.postFX) ctx.postFX.setQuality(ctx.settings.quality);
      };

      this.el.btnNewGame.onclick = () => {
        A.Audio.unlock();
        ctx.startNewGame();
      };
      this.el.btnContinueGame.onclick = () => {
        A.Audio.unlock();
        this.loadFromStorage(ctx, 'auto');
      };
      this.el.btnLoadSlots.onclick = () => {
        A.Audio.unlock();
        this.refreshSaveSlotUI(ctx);
        this.el.slotsModal.classList.remove('hidden');
      };
      id('btnCloseSlots').onclick = () => this.el.slotsModal.classList.add('hidden');

      // Quick HUD Buttons
      id('btnHudMenu').onclick = () => this.openMenu(ctx, 'quests');
      id('btnHudMap').onclick = () => this.openMenu(ctx, 'map');
      id('btnHudPhoto').onclick = () => this.togglePhotoMode(ctx, true);
      id('btnHudHide').onclick = () => this.toggleHudVisibility(ctx, false);
      this.el.btnRestoreHud.onclick = () => this.toggleHudVisibility(ctx, true);
      id('btnHudTouchToggle').onclick = () => {
        ctx.settings.forceTouch = !ctx.settings.forceTouch;
        if (!ctx.settings.forceTouch) ctx.settings.showTouch = !ctx.settings.showTouch;
        id('setForceTouch').checked = ctx.settings.forceTouch;
        this.syncTouchVisibility(ctx);
      };

      this.el.btnInteractPrompt.onclick = () => ctx.triggerInteract();

      // RPG Menu Tabs
      document.querySelectorAll('.rpg-tab').forEach((btn) => {
        btn.onclick = () => this.switchTab(ctx, btn.dataset.tab);
      });
      id('btnCloseMenu').onclick = () => this.closeMenu(ctx);
      id('btnClosePuzzle').onclick = () => {
        this.el.puzzleModal.classList.add('hidden');
        ctx.paused = false;
      };

      // Photo Mode
      id('btnPhotoExit').onclick = () => this.togglePhotoMode(ctx, false);
      this.el.photoFov.oninput = () => {
        ctx.camera.fov = Number(this.el.photoFov.value);
        ctx.camera.updateProjectionMatrix();
      };
      this.el.photoFilter.onchange = () => {
        this.el.screenFx.classList.remove('photo-noir', 'photo-golden', 'photo-veil');
        if (this.el.photoFilter.value !== 'none') {
          this.el.screenFx.classList.add('photo-' + this.el.photoFilter.value);
        }
      };
      id('btnPhotoSnap').onclick = () => {
        try {
          ctx.renderer.render(ctx.scene, ctx.camera);
          const url = ctx.canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = url;
          a.download = 'aethermoor-photo-' + Date.now() + '.png';
          a.click();
          this.toast(ctx, ctx.lang === 'id' ? 'Foto disimpan!' : 'Snapshot saved!');
        } catch (err) {
          this.toast(ctx, 'Photo captured in preview');
        }
      };

      // Settings Listeners
      id('setQuality').onchange = (e) => {
        ctx.settings.quality = e.target.value;
        if (ctx.postFX) ctx.postFX.setQuality(ctx.settings.quality);
      };
      id('setShowHud').onchange = (e) => this.toggleHudVisibility(ctx, e.target.checked);
      id('setForceTouch').onchange = (e) => {
        ctx.settings.forceTouch = e.target.checked;
        this.syncTouchVisibility(ctx);
      };
      id('setVolume').oninput = (e) => A.Audio.setVolume(Number(e.target.value) / 100);
      id('setLang').onchange = (e) => {
        ctx.lang = e.target.value;
        this.applyLocalization(ctx.lang);
        this.renderMenuTab(ctx, 'quests');
      };
      id('setDifficulty').onchange = (e) => { ctx.settings.difficulty = e.target.value; };
      id('setSubSize').onchange = (e) => {
        document.body.classList.remove('sub-sm', 'sub-md', 'sub-lg', 'sub-xl');
        document.body.classList.add(e.target.value);
      };
      id('setColorblind').onchange = (e) => {
        document.body.classList.remove('cb-deut', 'cb-prot', 'cb-trit');
        if (e.target.value !== 'none') document.body.classList.add(e.target.value);
      };
      id('setCombatAssist').onchange = (e) => { ctx.settings.combatAssist = e.target.checked; };
      id('btnReturnTitle').onclick = () => {
        this.closeMenu(ctx);
        this.el.hudRoot.classList.add('hidden');
        this.el.titleScreen.classList.remove('hidden');
        ctx.inGame = false;
      };

      id('btnEndContinue').onclick = () => {
        this.el.endingOverlay.classList.add('hidden');
        ctx.paused = false;
      };
      id('btnEndTitle').onclick = () => {
        this.el.endingOverlay.classList.add('hidden');
        this.el.hudRoot.classList.add('hidden');
        this.el.titleScreen.classList.remove('hidden');
        ctx.inGame = false;
      };
    },

    bindTouchControls(ctx) {
      const ts = this.touchState;
      const zone = this.el.touchMoveZone;
      const thumb = this.el.joystickThumb;
      const maxR = 42;

      const updateStick = (clientX, clientY) => {
        const dx = clientX - ts.moveOriginX;
        const dy = clientY - ts.moveOriginY;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxR);
        const ang = Math.atan2(dy, dx);
        const rx = Math.cos(ang) * clamped;
        const ry = Math.sin(ang) * clamped;
        thumb.style.transform = `translate(calc(-50% + ${rx}px), calc(-50% + ${ry}px))`;
        ts.moveX = clamped > 6 ? rx / maxR : 0;
        ts.moveY = clamped > 6 ? ry / maxR : 0;
        ts.sprint = dist > maxR * 0.85;
        this.el.sprintIndicator.classList.toggle('on', ts.sprint);
      };

      const resetStick = () => {
        ts.moveId = null;
        ts.moveX = 0;
        ts.moveY = 0;
        ts.sprint = false;
        thumb.style.transform = 'translate(-50%, -50%)';
        this.el.sprintIndicator.classList.remove('on');
      };

      zone.addEventListener('touchstart', (e) => {
        A.Audio.unlock();
        if (ts.moveId !== null) return;
        const t = e.changedTouches[0];
        const rect = this.el.joystickBase.getBoundingClientRect();
        ts.moveId = t.identifier;
        ts.moveOriginX = rect.left + rect.width / 2;
        ts.moveOriginY = rect.top + rect.height / 2;
        updateStick(t.clientX, t.clientY);
        e.preventDefault();
      }, { passive: false });

      zone.addEventListener('touchmove', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === ts.moveId) {
            updateStick(t.clientX, t.clientY);
            e.preventDefault();
          }
        }
      }, { passive: false });

      zone.addEventListener('touchend', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === ts.moveId) resetStick();
        }
      });
      zone.addEventListener('touchcancel', resetStick);

      // Camera Look Touch Zone (Right half swipe)
      const lookZone = this.el.touchLookZone;
      lookZone.addEventListener('touchstart', (e) => {
        A.Audio.unlock();
        if (ts.lookId !== null) return;
        const t = e.changedTouches[0];
        ts.lookId = t.identifier;
        ts.lookLastX = t.clientX;
        ts.lookLastY = t.clientY;
      }, { passive: true });

      lookZone.addEventListener('touchmove', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === ts.lookId) {
            ts.lookDeltaX += t.clientX - ts.lookLastX;
            ts.lookDeltaY += t.clientY - ts.lookLastY;
            ts.lookLastX = t.clientX;
            ts.lookLastY = t.clientY;
            e.preventDefault();
          }
        }
      }, { passive: false });

      const endLook = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === ts.lookId) ts.lookId = null;
        }
      };
      lookZone.addEventListener('touchend', endLook);
      lookZone.addEventListener('touchcancel', endLook);

      // Action Buttons (supports both touchstart for instant zero-latency mobile & click for mouse testing)
      document.querySelectorAll('.touch-btn[data-action]').forEach((btn) => {
        const act = btn.dataset.action;
        const trigger = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          A.Audio.unlock();
          btn.classList.add('pressed');
          setTimeout(() => btn.classList.remove('pressed'), 120);
          ctx.handleActionInput(act);
        };
        btn.addEventListener('touchstart', trigger, { passive: false });
        btn.addEventListener('mousedown', (ev) => {
          if (ev.button === 0) trigger(ev);
        });
      });
    },

    toggleHudVisibility(ctx, show) {
      ctx.settings.showHud = show;
      this.el.hudRoot.classList.toggle('hidden', !show);
      this.el.btnRestoreHud.classList.toggle('hidden', show);
      const chk = document.getElementById('setShowHud');
      if (chk) chk.checked = show;
    },

    togglePhotoMode(ctx, enter) {
      ctx.photoMode = enter;
      ctx.paused = enter;
      this.el.hudRoot.classList.toggle('hidden', enter);
      this.el.photoModeBar.classList.toggle('hidden', !enter);
      if (!enter) {
        this.el.screenFx.classList.remove('photo-noir', 'photo-golden', 'photo-veil');
        ctx.camera.fov = 55;
        ctx.camera.updateProjectionMatrix();
      }
    },

    openMenu(ctx, tabName) {
      ctx.paused = true;
      if (document.pointerLockElement) document.exitPointerLock();
      this.el.rpgMenu.classList.remove('hidden');
      this.switchTab(ctx, tabName || 'quests');
    },

    closeMenu(ctx) {
      this.el.rpgMenu.classList.add('hidden');
      ctx.paused = false;
    },

    switchTab(ctx, tabName) {
      document.querySelectorAll('.rpg-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === 'panel-' + tabName));
      this.renderMenuTab(ctx, tabName);
    },

    renderMenuTab(ctx, tabName) {
      const lang = ctx.lang;
      const p = ctx.player;

      if (tabName === 'quests') {
        const listEl = this.el.questListPane;
        listEl.innerHTML = '';
        A.QUEST_DEFS.forEach((q) => {
          const st = ctx.quests[q.id] || { status: 'locked' };
          const btn = document.createElement('button');
          btn.className = 'quest-item-btn' + (this.selectedQuestId === q.id ? ' selected' : '');
          const badge = st.status === 'done' ? '✓ SELESAI' : st.status === 'active' ? '● AKTIF' : '○ TERKUNCI';
          btn.innerHTML = `<div class="quest-badge">${q.act[lang]} • ${badge}</div><div>${q.title[lang]}</div>`;
          btn.onclick = () => { this.selectedQuestId = q.id; this.renderMenuTab(ctx, 'quests'); };
          listEl.appendChild(btn);
        });
        const sel = A.QUEST_DEFS.find((x) => x.id === this.selectedQuestId) || A.QUEST_DEFS[0];
        const st = ctx.quests[sel.id] || { status: 'locked' };
        this.el.questDetailPane.innerHTML = `
          <div class="quest-badge">${sel.act[lang]}</div>
          <h3 style="margin:6px 0;color:var(--gold-soft)">${sel.title[lang]}</h3>
          <p style="font-size:13px;line-height:1.5;color:#cbd5e1">${sel.desc[lang]}</p>
          <div style="margin-top:12px;padding:10px;background:rgba(255,255,255,0.04);border-radius:8px;font-size:12px;">
            <strong>${lang === 'id' ? 'Tujuan:' : 'Objective:'}</strong> ${st.customObj || sel.objText[lang]}
          </div>
        `;
      } else if (tabName === 'skills') {
        const stats = p.getStats();
        this.el.menuSkillPts.textContent = p.skillPoints;
        this.el.menuStatsSummary.textContent = `LV ${p.level} • ATK: ${stats.atk} • DEF: ${stats.def} • HP: ${p.maxHp}`;
        const grid = this.el.skillTreesGrid;
        grid.innerHTML = '';
        for (const tKey in A.SKILL_TREES) {
          const tree = A.SKILL_TREES[tKey];
          const col = document.createElement('div');
          col.className = 'tree-col';
          col.innerHTML = `<h4>${tree.title[lang]}</h4>`;
          tree.nodes.forEach((node) => {
            const owned = !!p.unlockedSkills[node.id];
            const card = document.createElement('div');
            card.className = 'skill-node' + (owned ? ' unlocked' : '');
            card.innerHTML = `
              <div style="font-weight:700;font-size:13px">${node.name[lang]}</div>
              <div style="font-size:11px;color:#94a3b8;margin-top:3px">${node.desc[lang]}</div>
            `;
            const b = document.createElement('button');
            b.textContent = owned ? (lang === 'id' ? 'Aktif' : 'Unlocked') : `${lang === 'id' ? 'Buka' : 'Unlock'} (${node.cost} SP)`;
            b.disabled = owned || p.skillPoints < node.cost;
            b.onclick = () => {
              if (!owned && p.skillPoints >= node.cost) {
                p.skillPoints -= node.cost;
                p.unlockedSkills[node.id] = true;
                p.getStats();
                A.Audio.play('quest');
                this.renderMenuTab(ctx, 'skills');
              }
            };
            card.appendChild(b);
            col.appendChild(card);
          });
          grid.appendChild(col);
        }
      } else if (tabName === 'craft') {
        const matsHtml = Object.keys(p.materials).map((m) =>
          `<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0"><span>${A.MATERIALS_INFO[m][lang]}</span><strong>${p.materials[m]}</strong></div>`
        ).join('');
        this.el.gearStatusPane.innerHTML = `
          <h4 style="margin:0 0 8px;color:var(--gold-soft)">${lang === 'id' ? 'Perlengkapan Kael' : 'Kael Equipment'}</h4>
          <div style="font-size:12px;margin-bottom:10px">
            <div>⚔️ Weapon Tier: <strong>${p.weaponTier}</strong></div>
            <div>🛡️ Armor Tier: <strong>${p.armorTier}</strong></div>
          </div>
          <h4 style="margin:10px 0 6px;color:var(--veil)">${lang === 'id' ? 'Material Monster' : 'Monster Materials'}</h4>
          ${matsHtml}
        `;
        const cl = this.el.craftListPane;
        cl.innerHTML = '';
        A.CRAFT_RECIPES.forEach((r) => {
          const owned = (r.slot === 'weapon' && p.weaponTier >= r.tier) || (r.slot === 'armor' && p.armorTier >= r.tier);
          let canCraft = !owned;
          const reqStr = Object.keys(r.mats).map((m) => {
            if ((p.materials[m] || 0) < r.mats[m]) canCraft = false;
            return `${A.MATERIALS_INFO[m][lang]} x${r.mats[m]}`;
          }).join(', ');
          const card = document.createElement('div');
          card.className = 'craft-card';
          card.innerHTML = `
            <div style="font-weight:700;font-size:13px;color:var(--gold-soft)">${r.name[lang]}</div>
            <div style="font-size:11px;color:#cbd5e1;margin:3px 0">${r.desc[lang]}</div>
            <div style="font-size:11px;color:#94a3b8">Bahan: ${reqStr}</div>
          `;
          const btn = document.createElement('button');
          btn.className = 'btn-primary';
          btn.style.cssText = 'margin-top:6px;padding:5px 12px;font-size:11px';
          btn.textContent = owned ? (lang === 'id' ? 'Sudah Dipakai' : 'Equipped') : (lang === 'id' ? 'Tempa & Pakai' : 'Forge & Equip');
          btn.disabled = !canCraft;
          btn.onclick = () => {
            for (const m in r.mats) p.materials[m] -= r.mats[m];
            if (r.slot === 'weapon') p.weaponTier = r.tier;
            else p.armorTier = r.tier;
            p.rig.applyEquipment(p.weaponTier, p.armorTier);
            p.getStats();
            p.hp = p.maxHp;
            A.Audio.play('quest');
            this.toast(ctx, (lang === 'id' ? 'Berhasil menempa: ' : 'Forged: ') + r.name[lang]);
            this.renderMenuTab(ctx, 'craft');
          };
          card.appendChild(btn);
          cl.appendChild(card);
        });
      } else if (tabName === 'map') {
        this.drawWorldMap(ctx);
      } else if (tabName === 'bestiary') {
        this.el.bestiaryGrid.innerHTML = A.BESTIARY.map((b) => `
          <div class="bestiary-card">
            <div style="font-weight:800;color:var(--gold-soft);font-size:13px">${b.name}</div>
            <div style="font-size:11px;color:var(--veil);margin:3px 0">${b.biome} • ${b.weak}</div>
            <div style="font-size:11px;color:#cbd5e1;line-height:1.4">${b.note}</div>
          </div>
        `).join('');
      } else if (tabName === 'settings') {
        this.refreshSaveSlotUI(ctx);
      }
    },

    drawWorldMap(ctx) {
      const c = this.el.worldMapCanvas;
      const g = c.getContext('2d');
      const w = c.width, h = c.height;
      g.fillStyle = '#070b14';
      g.fillRect(0, 0, w, h);

      const toMap = (wx, wz) => ({
        x: w * 0.5 + (wx / 320) * w,
        y: h * 0.5 + (wz / 320) * h
      });

      // Draw 5 biomes
      const colors = { elmoor: '#1e3a28', vharun: '#17331d', kharn: '#476b8a', zahra: '#7a5528', auren: '#2e1d52' };
      for (const k in A.BIOMES) {
        const b = A.BIOMES[k];
        const pt = toMap(b.center.x, b.center.z);
        g.beginPath();
        g.arc(pt.x, pt.y, (b.radius / 320) * w, 0, Math.PI * 2);
        g.fillStyle = colors[k] || '#222';
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.18)';
        g.stroke();
        g.fillStyle = '#f8fafc';
        g.font = 'bold 11px sans-serif';
        g.textAlign = 'center';
        g.fillText(b.name[ctx.lang], pt.x, pt.y - 6);
      }

      // Draw bosses
      ctx.enemies.filter((e) => e.isBoss && e.state !== 'dead').forEach((b) => {
        const pt = toMap(b.pos.x, b.pos.z);
        g.fillStyle = '#ef4444';
        g.beginPath();
        g.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
        g.fill();
      });

      // Draw Player
      const pp = toMap(ctx.player.pos.x, ctx.player.pos.z);
      g.fillStyle = '#facc15';
      g.beginPath();
      g.arc(pp.x, pp.y, 6, 0, Math.PI * 2);
      g.fill();

      // Fast Travel List
      const list = this.el.mapFastTravelList;
      list.innerHTML = `<div style="font-size:12px;font-weight:700;color:var(--gold-soft)">${ctx.lang === 'id' ? 'Perjalanan Cepat (Kuil)' : 'Fast Travel Shrines'}</div>`;
      ctx.world.interactables.filter((it) => it.kind === 'shrine').forEach((sh) => {
        const unlocked = !!ctx.discoveredShrines[sh.id];
        const btn = document.createElement('button');
        btn.className = 'btn-secondary';
        btn.style.cssText = 'padding:7px 10px;font-size:12px;text-align:left';
        btn.textContent = (unlocked ? '◈ ' : '🔒 ') + sh.label[ctx.lang];
        btn.disabled = !unlocked;
        btn.onclick = () => {
          ctx.player.pos.set(sh.x, sh.y + 0.5, sh.z + 2.5);
          this.closeMenu(ctx);
          this.toast(ctx, (ctx.lang === 'id' ? 'Berpindah ke ' : 'Traveled to ') + sh.label[ctx.lang]);
        };
        list.appendChild(btn);
      });
    },

    refreshSaveSlotUI(ctx) {
      const buildRow = (slotKey, label, isTitleModal) => {
        const raw = localStorage.getItem(SAVE_PREFIX + slotKey);
        let meta = ctx.lang === 'id' ? 'Kosong' : 'Empty';
        if (raw) {
          try {
            const d = JSON.parse(raw);
            meta = `LV ${d.level} • ${d.seals}/5 Segel • ${new Date(d.ts).toLocaleTimeString()}`;
          } catch (_) {}
        }
        const row = document.createElement('div');
        row.className = 'save-slot-row';
        row.innerHTML = `<div><strong>${label}</strong><div style="font-size:11px;color:#94a3b8">${meta}</div></div>`;
        const acts = document.createElement('div');
        acts.style.display = 'flex';
        acts.style.gap = '6px';
        if (!isTitleModal) {
          const bs = document.createElement('button');
          bs.className = 'btn-primary gold';
          bs.style.cssText = 'padding:5px 10px;font-size:11px';
          bs.textContent = ctx.lang === 'id' ? 'Simpan' : 'Save';
          bs.onclick = () => { this.saveToStorage(ctx, slotKey); this.refreshSaveSlotUI(ctx); };
          acts.appendChild(bs);
        }
        if (raw) {
          const bl = document.createElement('button');
          bl.className = 'btn-secondary';
          bl.style.cssText = 'padding:5px 10px;font-size:11px';
          bl.textContent = ctx.lang === 'id' ? 'Muat' : 'Load';
          bl.onclick = () => {
            this.loadFromStorage(ctx, slotKey);
            this.el.slotsModal.classList.add('hidden');
            this.closeMenu(ctx);
          };
          acts.appendChild(bl);
        }
        row.appendChild(acts);
        return row;
      };

      this.el.saveSlotsContainer.innerHTML = '';
      this.el.titleSlotsList.innerHTML = '';
      ['slot1', 'slot2', 'slot3'].forEach((k, idx) => {
        const lbl = 'Slot ' + (idx + 1);
        this.el.saveSlotsContainer.appendChild(buildRow(k, lbl, false));
        this.el.titleSlotsList.appendChild(buildRow(k, lbl, true));
      });
    },

    saveToStorage(ctx, slotKey) {
      const p = ctx.player;
      const payload = {
        ts: Date.now(),
        pos: { x: p.pos.x, y: p.pos.y, z: p.pos.z },
        hp: p.hp, level: p.level, xp: p.xp, xpNext: p.xpNext,
        skillPoints: p.skillPoints, unlockedSkills: p.unlockedSkills,
        weaponTier: p.weaponTier, armorTier: p.armorTier,
        materials: p.materials, flasks: p.flasks,
        seals: ctx.sealsCollected,
        quests: ctx.quests,
        discoveredShrines: ctx.discoveredShrines,
        solvedPuzzles: ctx.solvedPuzzles,
        foundTracks: ctx.foundTracks,
        foundLore: ctx.foundLore,
        defeatedBosses: ctx.enemies.filter((e) => e.isBoss && e.state === 'dead').map((e) => e.id),
        moralScore: ctx.moralScore
      };
      try {
        localStorage.setItem(SAVE_PREFIX + slotKey, JSON.stringify(payload));
        if (slotKey !== 'auto') this.toast(ctx, ctx.lang === 'id' ? 'Permainan disimpan!' : 'Game Saved!');
        this.el.btnContinueGame.classList.remove('hidden');
      } catch (_) {}
    },

    loadFromStorage(ctx, slotKey) {
      const raw = localStorage.getItem(SAVE_PREFIX + slotKey);
      if (!raw) return;
      try {
        const d = JSON.parse(raw);
        if (!ctx.inGame) ctx.startNewGame(true);
        const p = ctx.player;
        p.pos.set(d.pos.x, d.pos.y, d.pos.z);
        p.level = d.level || 1;
        p.xp = d.xp || 0;
        p.xpNext = d.xpNext || 100;
        p.skillPoints = d.skillPoints || 0;
        p.unlockedSkills = d.unlockedSkills || {};
        p.weaponTier = d.weaponTier || 1;
        p.armorTier = d.armorTier || 1;
        p.materials = d.materials || p.materials;
        p.flasks = d.flasks ?? 3;
        p.rig.applyEquipment(p.weaponTier, p.armorTier);
        p.getStats();
        p.hp = Math.min(p.maxHp, d.hp || p.maxHp);
        ctx.sealsCollected = d.seals || 0;
        ctx.quests = d.quests || ctx.quests;
        ctx.discoveredShrines = d.discoveredShrines || { shrine_elmoor: true };
        ctx.solvedPuzzles = d.solvedPuzzles || {};
        ctx.foundTracks = d.foundTracks || {};
        ctx.foundLore = d.foundLore || {};
        ctx.moralScore = d.moralScore || 0;
        (d.defeatedBosses || []).forEach((bid) => {
          const boss = ctx.enemies.find((e) => e.id === bid);
          if (boss) { boss.state = 'dead'; boss.hp = 0; boss.mesh.visible = false; }
        });
        this.toast(ctx, ctx.lang === 'id' ? 'Simpanan dimuat!' : 'Save loaded!');
      } catch (_) {}
    },

    showDialog(ctx, speaker, role, text, choices) {
      ctx.paused = true;
      if (document.pointerLockElement) document.exitPointerLock();
      this.el.dlgSpeaker.textContent = speaker;
      this.el.dlgRole.textContent = role;
      this.el.dlgText.textContent = text;
      const box = this.el.dlgChoices;
      box.innerHTML = '';
      choices.forEach((ch) => {
        const b = document.createElement('button');
        b.className = 'dlg-choice-btn';
        b.textContent = ch.label;
        b.onclick = () => {
          this.el.dialogOverlay.classList.add('hidden');
          ctx.paused = false;
          if (ch.onSelect) ch.onSelect();
        };
        box.appendChild(b);
      });
      this.el.dialogOverlay.classList.remove('hidden');
    },

    openRunePuzzle(ctx, item) {
      ctx.paused = true;
      if (document.pointerLockElement) document.exitPointerLock();
      const runes = ['◈', '☽', '✶', '⛨'];
      const target = item.extra.code || [1, 2, 0];
      const current = [0, 0, 0];

      this.el.puzzleTitle.textContent = item.label[ctx.lang];
      this.el.puzzleDesc.textContent = ctx.lang === 'id'
        ? `Ketuk cincin rune untuk menyelaraskan pola (${target.map((n) => runes[n]).join(' - ')}).`
        : `Tap the rune rings to align with the Veil resonance (${target.map((n) => runes[n]).join(' - ')}).`;

      const container = this.el.runeRingsContainer;
      const renderRings = () => {
        container.innerHTML = '';
        current.forEach((val, idx) => {
          const slot = document.createElement('div');
          slot.className = 'rune-slot' + (val === target[idx] ? ' aligned' : '');
          slot.innerHTML = `<span>${runes[val]}</span><small>Ring ${idx + 1}</small>`;
          slot.onclick = () => {
            current[idx] = (current[idx] + 1) % runes.length;
            A.Audio.play('parryReady');
            renderRings();
          };
          container.appendChild(slot);
        });
      };
      renderRings();

      this.el.btnPuzzleVerify.onclick = () => {
        if (current.every((v, i) => v === target[i])) {
          this.el.puzzleModal.classList.add('hidden');
          ctx.paused = false;
          ctx.onPuzzleSolved(item);
        } else {
          A.Audio.play('hurt');
          this.toast(ctx, ctx.lang === 'id' ? 'Pola rune belum selaras!' : 'Runes not yet aligned!');
        }
      };
      this.el.puzzleModal.classList.remove('hidden');
    },

    showSubtitle(speaker, text, durationSec) {
      this.el.subSpeaker.textContent = speaker;
      this.el.subText.textContent = text;
      this.el.subtitleBox.classList.remove('hidden');
      clearTimeout(this._subTimer);
      this._subTimer = setTimeout(() => {
        this.el.subtitleBox.classList.add('hidden');
      }, (durationSec || 4.5) * 1000);
    },

    toast(ctx, msg) {
      const item = document.createElement('div');
      item.className = 'toast-item';
      item.textContent = msg;
      this.el.toastStack.appendChild(item);
      setTimeout(() => item.remove(), 3600);
    },

    flashScreen(cls) {
      this.el.screenFx.classList.add(cls);
      setTimeout(() => this.el.screenFx.classList.remove(cls), 200);
    },

    spawnFloatNum(camera, worldPos, text, cls) {
      const v = worldPos.clone().add(new THREE.Vector3(0, 1.9, 0));
      v.project(camera);
      if (v.z > 1) return;
      const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
      const el = document.createElement('div');
      el.className = 'float-num ' + (cls || '');
      el.textContent = text;
      el.style.left = (sx + (Math.random() - 0.5) * 24) + 'px';
      el.style.top = sy + 'px';
      this.el.floatingLayer.appendChild(el);
      setTimeout(() => el.remove(), 920);
    },

    updateHUD(ctx, fps, biome, timeOfDay) {
      const p = ctx.player;
      this.el.hpBarFill.style.width = Math.max(0, (p.hp / p.maxHp) * 100) + '%';
      this.el.hpBarText.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
      this.el.staminaBarFill.style.width = Math.max(0, (p.stamina / p.maxStamina) * 100) + '%';
      this.el.veilBarFill.style.width = Math.max(0, (p.veil / p.maxVeil) * 100) + '%';
      this.el.kaelLevelBadge.textContent = 'LV ' + p.level;
      this.el.flaskCountBadge.textContent = '⚗️ ' + p.flasks;
      this.el.tFlaskCount.textContent = p.flasks;
      this.el.sealCountBadge.textContent = `◈ ${ctx.sealsCollected}/5`;
      this.el.fpsBadge.textContent = Math.round(fps) + ' FPS';

      this.el.screenFx.classList.toggle('low-hp', p.hp < p.maxHp * 0.28);

      // Cooldown badges
      [this.el.tCd1, this.el.tCd2, this.el.tCd3].forEach((el, i) => {
        el.textContent = p.cooldowns[i] > 0.1 ? Math.ceil(p.cooldowns[i]) : '';
      });

      // Biome & Time
      this.el.hudBiomeName.textContent = biome.name[ctx.lang];
      const hr = Math.floor(timeOfDay * 24);
      const mn = Math.floor((timeOfDay * 24 - hr) * 60);
      const clock = String(hr).padStart(2, '0') + ':' + String(mn).padStart(2, '0');
      this.el.hudTimeWeather.textContent = `${clock} • ${biome.weather[ctx.lang]}`;

      // Compass shift based on camera yaw
      const deg = ((ctx.camYaw * 180 / Math.PI) % 360 + 360) % 360;
      const offsetPx = ((deg - 180) / 360) * 260;
      this.el.compassTrack.style.transform = `translateX(${offsetPx}px)`;

      // Active Quest Tracker
      const activeQ = A.QUEST_DEFS.find((q) => (ctx.quests[q.id]?.status === 'active')) || A.QUEST_DEFS[0];
      const st = ctx.quests[activeQ.id] || {};
      this.el.qtAct.textContent = activeQ.act[ctx.lang];
      this.el.qtTitle.textContent = activeQ.title[ctx.lang];
      this.el.qtObj.textContent = '• ' + (st.customObj || activeQ.objText[ctx.lang]);

      // Boss HUD
      if (ctx.activeBoss && ctx.activeBoss.state !== 'dead') {
        const b = ctx.activeBoss;
        this.el.bossHud.classList.remove('hidden');
        this.el.bossName.textContent = b.name.toUpperCase();
        const bDef = A.BIOMES[b.biome];
        this.el.bossWeaknessTag.textContent = bDef ? bDef.weakness[ctx.lang] : '';
        const pct = Math.max(0, (b.hp / b.maxHp) * 100);
        this.el.bossHpFill.style.width = pct + '%';
        this.el.bossHpDelay.style.width = pct + '%';
        this.el.bossPoiseFill.style.width = Math.min(100, (b.poise / b.maxPoise) * 100) + '%';
      } else {
        this.el.bossHud.classList.add('hidden');
      }

      // Lock-on Reticle projection
      if (ctx.lockedEnemy && ctx.lockedEnemy.state !== 'dead') {
        const lp = ctx.lockedEnemy.pos.clone().add(new THREE.Vector3(0, ctx.lockedEnemy.mesh.userData.weakY || 1.5, 0));
        lp.project(ctx.camera);
        if (lp.z < 1) {
          this.el.lockReticle.classList.remove('hidden');
          this.el.lockReticle.style.left = ((lp.x * 0.5 + 0.5) * window.innerWidth) + 'px';
          this.el.lockReticle.style.top = ((-lp.y * 0.5 + 0.5) * window.innerHeight) + 'px';
          this.el.reticleWeak.textContent = ctx.lockedEnemy.name;
        } else {
          this.el.lockReticle.classList.add('hidden');
        }
      } else {
        this.el.lockReticle.classList.add('hidden');
      }

      // Minimap draw
      this.drawMinimap(ctx);
    },

    drawMinimap(ctx) {
      const c = this.el.minimapCanvas;
      const g = c.getContext('2d');
      const r = c.width / 2;
      g.clearRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(8,14,24,0.92)';
      g.fillRect(0, 0, c.width, c.height);

      const scale = 1.25; // world units to px
      const px = ctx.player.pos.x, pz = ctx.player.pos.z;

      // Grid rings
      g.strokeStyle = 'rgba(255,255,255,0.08)';
      g.beginPath(); g.arc(r, r, r * 0.5, 0, Math.PI * 2); g.stroke();

      // Interactables (green/gold dots)
      ctx.world.interactables.forEach((it) => {
        const dx = (it.x - px) * scale, dz = (it.z - pz) * scale;
        if (Math.hypot(dx, dz) < r - 4) {
          g.fillStyle = it.kind === 'shrine' ? '#38bdf8' : '#facc15';
          g.fillRect(r + dx - 2, r + dz - 2, 4, 4);
        }
      });

      // Enemies (red dots)
      ctx.enemies.forEach((e) => {
        if (e.state === 'dead') return;
        const dx = (e.pos.x - px) * scale, dz = (e.pos.z - pz) * scale;
        if (Math.hypot(dx, dz) < r - 4) {
          g.fillStyle = e.isBoss ? '#f43f5e' : '#ef4444';
          g.beginPath();
          g.arc(r + dx, r + dz, e.isBoss ? 4 : 2.5, 0, Math.PI * 2);
          g.fill();
        }
      });

      // Player triangle
      g.save();
      g.translate(r, r);
      g.rotate(-ctx.player.yaw);
      g.fillStyle = '#fde047';
      g.beginPath();
      g.moveTo(0, 6);
      g.lineTo(-4.5, -5);
      g.lineTo(4.5, -5);
      g.closePath();
      g.fill();
      g.restore();
    }
  };
})(window.AETHER = window.AETHER || {});
