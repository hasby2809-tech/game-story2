// Real-Time Third-Person Combat, Parry, Dodge, Bow Weak-Points, Veil Skills & Boss AI
(function (A) {
  'use strict';

  A.Combat = {
    projectiles: [],
    vfxList: [],
    hitstop: 0,
    shake: 0,

    spawnSlashVfx(scene, pos, yaw, colorHex, scale) {
      const geo = new THREE.RingGeometry(1.1 * scale, 2.3 * scale, 16, 1, -Math.PI * 0.42, Math.PI * 0.84);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos).add(new THREE.Vector3(Math.sin(yaw) * 0.8, 1.15, Math.cos(yaw) * 0.8));
      m.rotation.y = yaw - Math.PI / 2;
      scene.add(m);
      this.vfxList.push({ mesh: m, life: 0.22, maxLife: 0.22, grow: 1.5 });
    },

    spawnNovaVfx(scene, pos, colorHex, maxScale) {
      const geo = new THREE.SphereGeometry(0.9, 18, 14);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex, transparent: true, opacity: 0.78, wireframe: false, blending: THREE.AdditiveBlending, depthWrite: false
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos).add(new THREE.Vector3(0, 1.0, 0));
      scene.add(m);
      this.vfxList.push({ mesh: m, life: 0.38, maxLife: 0.38, grow: maxScale });
    },

    spawnProjectile(scene, origin, dir, speed, dmg, isPlayer, colorHex) {
      const geo = new THREE.SphereGeometry(isPlayer ? 0.16 : 0.32, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      scene.add(m);
      this.projectiles.push({ mesh: m, dir: dir.clone().normalize(), speed, dmg, isPlayer, life: 2.2 });
    },

    damageEnemy(ctx, e, rawDmg, poiseDmg, kindLabel) {
      if (e.state === 'dead') return;
      const armorMult = (e.kind === 'giant' && !e.armorBroken) ? 0.72 : 1.0;
      const staggerMult = e.state === 'stagger' ? 1.5 : 1.0;
      const finalDmg = Math.max(1, Math.round(rawDmg * armorMult * staggerMult));
      e.hp = Math.max(0, e.hp - finalDmg);
      e.poise += poiseDmg;
      e.hitFlash = 0.15;

      // Floating number
      ctx.spawnFloatNum(e.pos, (kindLabel ? kindLabel + ' ' : '') + finalDmg, kindLabel === 'CRIT' ? 'crit' : kindLabel === 'WEAK' ? 'weak' : '');

      // Poise Stagger & Armor Break
      if (e.poise >= e.maxPoise && e.state !== 'stagger') {
        e.poise = 0;
        e.state = 'stagger';
        e.timer = 2.6;
        if (!e.armorBroken && e.mesh.userData.armorMesh) {
          e.armorBroken = true;
          e.mesh.userData.armorMesh.visible = false;
          ctx.toast(ctx.lang === 'id' ? 'Zirah Raksasa Es Hancur!' : 'Frost Giant Armor Shattered!');
        }
        ctx.spawnFloatNum(e.pos, 'STAGGER!', 'parry');
        A.Audio.play('parry');
      }

      if (e.hp <= 0) {
        e.state = 'dead';
        e.respawnTimer = e.isBoss ? 999999 : 35;
        e.mesh.visible = false;
        ctx.onEnemyDefeated(e);
      }
    },

    performPlayerAction(ctx, action) {
      const p = ctx.player;
      if (p.state === 'dead') return;
      const stats = p.getStats();

      if (action === 'attack') {
        if (p.state === 'dodge' || p.state === 'attack' && p.stateTimer > 0.16) return;
        if (p.stamina < 8) return;
        p.stamina -= 8;
        p.mounted = false;
        p.rig.mountGroup.visible = false;
        p.comboStep = p.comboWindow > 0 ? (p.comboStep + 1) % 3 : 0;
        p.comboWindow = 0.85;
        p.state = 'attack';
        p.stateTimer = 0.28;
        // Lunge slightly forward
        p.pos.x += Math.sin(p.yaw) * 0.45;
        p.pos.z += Math.cos(p.yaw) * 0.45;
        A.Audio.play('swing');
        const col = [0x38bdf8, 0xa855f7, 0xfacc15][p.comboStep];
        this.spawnSlashVfx(ctx.scene, p.pos, p.yaw, col, 1.0 + p.comboStep * 0.15);

        const mult = p.comboStep === 2 ? 1.45 : 1.0;
        const crit = Math.random() < (p.unlockedSkills.shadow_crit ? 0.35 : 0.12);
        this.hitEnemiesInArc(ctx, p.pos, p.yaw, 3.9, 2.1, stats.atk * mult * (crit ? 1.5 : 1), 18, crit ? 'CRIT' : '');
      } else if (action === 'heavy') {
        if (p.state === 'dodge' || p.stamina < 22) return;
        p.stamina -= 22;
        p.mounted = false;
        p.rig.mountGroup.visible = false;
        p.state = 'heavy';
        p.stateTimer = 0.42;
        A.Audio.play('swing');
        this.spawnSlashVfx(ctx.scene, p.pos, p.yaw, 0xfacc15, 1.45);
        const poise = p.unlockedSkills.heavy_cleave ? 48 : 32;
        this.hitEnemiesInArc(ctx, p.pos, p.yaw, 4.3, 2.4, stats.atk * 1.8, poise, 'CRIT');
        this.shake = 0.18;
      } else if (action === 'parry') {
        if (p.state === 'dodge' || p.stamina < 10) return;
        p.stamina -= 10;
        p.mounted = false;
        p.rig.mountGroup.visible = false;
        p.state = 'parry';
        p.stateTimer = 0.42;
        const baseWin = A.DIFFICULTIES[ctx.settings.difficulty].parryWindow;
        p.parryTimer = baseWin + (p.unlockedSkills.parry_master ? 0.16 : 0);
        A.Audio.play('parryReady');
      } else if (action === 'dodge') {
        if (p.state === 'dodge') return;
        const cost = p.unlockedSkills.swift_step ? 14 : 22;
        if (p.stamina < cost) return;
        p.stamina -= cost;
        p.mounted = false;
        p.rig.mountGroup.visible = false;
        p.state = 'dodge';
        p.stateTimer = 0.34;
        p.iframeTimer = 0.38;
        A.Audio.play('dodge');
      } else if (action === 'bow') {
        if (p.veil < 10) return;
        p.veil -= 10;
        const target = ctx.lockedEnemy || this.findNearestEnemy(ctx, 28);
        const origin = p.pos.clone().add(new THREE.Vector3(0, 1.55, 0));
        let dir;
        if (target && target.state !== 'dead') {
          const weakY = target.mesh.userData.weakY || 1.5;
          dir = target.pos.clone().add(new THREE.Vector3(0, weakY, 0)).sub(origin);
        } else {
          dir = new THREE.Vector3(Math.sin(p.yaw), 0.05, Math.cos(p.yaw));
        }
        const bowMult = p.unlockedSkills.eagle_eye ? 1.55 : 1.1;
        this.spawnProjectile(ctx.scene, origin, dir, 42, stats.atk * bowMult, true, 0x38bdf8);
        A.Audio.play('bow');
      } else if (action === 'skill1' && p.cooldowns[0] <= 0 && p.veil >= 25) {
        p.veil -= 25;
        p.cooldowns[0] = 4.5;
        p.state = 'heavy';
        p.stateTimer = 0.35;
        this.spawnSlashVfx(ctx.scene, p.pos, p.yaw, 0x38bdf8, 2.2);
        this.hitEnemiesInArc(ctx, p.pos, p.yaw, 6.2, 2.8, stats.atk * 2.1 * stats.veilMult, 35, 'VEIL');
        A.Audio.play('veil');
        this.shake = 0.25;
      } else if (action === 'skill2' && p.cooldowns[1] <= 0 && p.veil >= 30) {
        p.veil -= 30;
        p.cooldowns[1] = 6.5;
        p.iframeTimer = 0.55;
        const nearest = ctx.lockedEnemy || this.findNearestEnemy(ctx, 18);
        if (nearest) {
          p.yaw = Math.atan2(nearest.pos.x - p.pos.x, nearest.pos.z - p.pos.z);
          p.pos.x = nearest.pos.x - Math.sin(p.yaw) * 2.2;
          p.pos.z = nearest.pos.z - Math.cos(p.yaw) * 2.2;
        } else {
          p.pos.x += Math.sin(p.yaw) * 6.0;
          p.pos.z += Math.cos(p.yaw) * 6.0;
        }
        this.spawnNovaVfx(ctx.scene, p.pos, 0xa855f7, 2.6);
        this.hitEnemiesInArc(ctx, p.pos, p.yaw, 4.2, Math.PI, stats.atk * 2.35 * stats.veilMult, 30, 'CRIT');
        A.Audio.play('veil');
      } else if (action === 'skill3' && p.cooldowns[2] <= 0 && p.veil >= 45) {
        p.veil -= 45;
        p.cooldowns[2] = 10.0;
        this.spawnNovaVfx(ctx.scene, p.pos, 0xfacc15, 6.5);
        this.hitEnemiesInArc(ctx, p.pos, p.yaw, 7.5, Math.PI, stats.atk * 2.75 * stats.veilMult, 65, 'VEIL');
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.2));
        ctx.spawnFloatNum(p.pos, '+' + Math.round(p.maxHp * 0.2), 'heal');
        A.Audio.play('veil');
        this.shake = 0.42;
        if (ctx.postFX) ctx.postFX.chromaBoost = 0.008;
      }
    },

    hitEnemiesInArc(ctx, origin, yaw, range, halfAngle, dmg, poise, label) {
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      let hitAny = false;
      for (const e of ctx.enemies) {
        if (e.state === 'dead' || e.state === 'burrow') continue;
        const dx = e.pos.x - origin.x;
        const dz = e.pos.z - origin.z;
        const dist = Math.hypot(dx, dz);
        if (dist > range + (e.isBoss ? 1.1 : 0)) continue;
        const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
        if (Math.acos(Math.max(-1, Math.min(1, dot))) <= halfAngle) {
          this.damageEnemy(ctx, e, dmg, poise, label);
          hitAny = true;
        }
      }
      if (hitAny) {
        A.Audio.play('hit');
        this.hitstop = 0.045;
      }
    },

    findNearestEnemy(ctx, maxDist) {
      let best = null, bestD = maxDist;
      for (const e of ctx.enemies) {
        if (e.state === 'dead') continue;
        const d = e.pos.distanceTo(ctx.player.pos);
        if (d < bestD) { bestD = d; best = e; }
      }
      return best;
    },

    applyHitToPlayer(ctx, rawDmg, attacker) {
      const p = ctx.player;
      if (p.state === 'dead' || p.iframeTimer > 0) return;

      // Perfect Parry Check!
      if (p.parryTimer > 0) {
        p.parryTimer = 0;
        p.stamina = Math.min(p.maxStamina, p.stamina + 25);
        p.veil = Math.min(p.maxVeil, p.veil + 22);
        this.hitstop = 0.09;
        this.shake = 0.3;
        if (ctx.postFX) ctx.postFX.chromaBoost = 0.012;
        ctx.flashScreen('parry-flash');
        ctx.spawnFloatNum(p.pos, 'PARRY!', 'parry');
        A.Audio.play('parry');
        if (attacker) {
          this.damageEnemy(ctx, attacker, 12, p.unlockedSkills.parry_master ? 75 : 55, 'PARRY');
        }
        return;
      }

      const blockMult = p.state === 'parry' ? 0.38 : 1.0;
      const defRed = 100 / (100 + p.getStats().def * 1.4);
      const dmg = Math.max(2, Math.round(rawDmg * defRed * blockMult));
      p.hp = Math.max(0, p.hp - dmg);
      p.invulnFlash = 0.25;
      ctx.flashScreen('hit-flash');
      ctx.spawnFloatNum(p.pos, '-' + dmg, 'dmg-player');
      A.Audio.play('hurt');
      this.shake = 0.24;

      if (p.hp <= 0) {
        p.state = 'dead';
        ctx.onPlayerDeath();
      }
    },

    update(ctx, dt, time) {
      if (this.hitstop > 0) {
        this.hitstop -= dt;
        return;
      }
      this.shake = Math.max(0, this.shake - dt * 1.4);

      const p = ctx.player;
      for (let i = 0; i < 3; i++) p.cooldowns[i] = Math.max(0, p.cooldowns[i] - dt);
      p.comboWindow = Math.max(0, p.comboWindow - dt);
      p.parryTimer = Math.max(0, p.parryTimer - dt);
      p.iframeTimer = Math.max(0, p.iframeTimer - dt);
      p.invulnFlash = Math.max(0, p.invulnFlash - dt);

      // Stamina & Veil Regen
      if (p.state !== 'attack' && p.state !== 'heavy' && p.state !== 'dodge') {
        p.stamina = Math.min(p.maxStamina, p.stamina + 26 * dt);
      }
      const veilRegen = p.unlockedSkills.veil_flow ? 8.5 : 5.2;
      p.veil = Math.min(p.maxVeil, p.veil + veilRegen * dt);

      // Projectiles update
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        pr.mesh.position.addScaledVector(pr.dir, pr.speed * dt);
        let remove = pr.life <= 0;

        if (!remove && pr.isPlayer) {
          for (const e of ctx.enemies) {
            if (e.state === 'dead' || e.state === 'burrow') continue;
            const weakY = e.mesh.userData.weakY || 1.5;
            const weakPos = e.pos.clone().add(new THREE.Vector3(0, weakY, 0));
            const distBody = pr.mesh.position.distanceTo(e.pos.clone().add(new THREE.Vector3(0, 1.3, 0)));
            const distWeak = pr.mesh.position.distanceTo(weakPos);
            if (distWeak < (e.isBoss ? 1.3 : 0.85)) {
              const mult = p.unlockedSkills.eagle_eye ? 2.4 : 2.0;
              this.damageEnemy(ctx, e, pr.dmg * mult, 28, 'WEAK');
              remove = true;
              break;
            } else if (distBody < (e.isBoss ? 2.1 : 1.25)) {
              this.damageEnemy(ctx, e, pr.dmg, 14, '');
              remove = true;
              break;
            }
          }
        } else if (!remove && !pr.isPlayer) {
          if (pr.mesh.position.distanceTo(p.pos.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.15) {
            this.applyHitToPlayer(ctx, pr.dmg, null);
            remove = true;
          }
        }

        if (remove) {
          ctx.scene.remove(pr.mesh);
          this.projectiles.splice(i, 1);
        }
      }

      // VFX update
      for (let i = this.vfxList.length - 1; i >= 0; i--) {
        const v = this.vfxList[i];
        v.life -= dt;
        const t = 1 - v.life / v.maxLife;
        const s = 1 + t * v.grow;
        v.mesh.scale.set(s, s, s);
        v.mesh.material.opacity = Math.max(0, 1 - t);
        if (v.life <= 0) {
          ctx.scene.remove(v.mesh);
          this.vfxList.splice(i, 1);
        }
      }

      // Enemy & Boss AI Loop
      let activeBoss = null;
      for (const e of ctx.enemies) {
        if (e.state === 'dead') {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.hp = e.maxHp;
            e.poise = 0;
            e.state = 'idle';
            e.pos.set(e.homeX, Math.max(-1.2, A.World.getTerrainHeight(e.homeX, e.homeZ)), e.homeZ);
            e.mesh.visible = true;
          }
          continue;
        }

        const distToPlayer = e.pos.distanceTo(p.pos);
        if (e.isBoss && distToPlayer < 32) {
          activeBoss = e;
        }

        // Weak-spot indicator when locked on
        if (e.mesh.userData.weakSpot) {
          e.mesh.userData.weakSpot.visible = (ctx.lockedEnemy === e);
        }
        if (e.mesh.userData.halo) {
          e.mesh.userData.halo.rotation.z += dt * (e.phase > 1 ? 3.5 : 1.5);
        }

        // Hit flash scale kick
        if (e.hitFlash > 0) {
          e.hitFlash -= dt;
          e.mesh.scale.setScalar(1.06);
        } else {
          e.mesh.scale.setScalar(1.0);
        }

        e.cooldown = Math.max(0, e.cooldown - dt);

        if (e.state === 'stagger') {
          e.timer -= dt;
          e.mesh.rotation.x = 0.25;
          if (e.timer <= 0) { e.state = 'chase'; e.mesh.rotation.x = 0; }
          continue;
        }

        if (e.state === 'burrow') {
          e.timer -= dt;
          const angB = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
          e.pos.x += Math.sin(angB) * (e.speed * 1.65) * dt;
          e.pos.z += Math.cos(angB) * (e.speed * 1.65) * dt;
          e.pos.y = A.World.getTerrainHeight(e.pos.x, e.pos.z) - 2.6;
          if (e.timer <= 0) {
            e.state = 'chase';
            e.cooldown = 2.4;
            e.pos.y = A.World.getTerrainHeight(e.pos.x, e.pos.z);
            this.spawnNovaVfx(ctx.scene, e.pos, 0xfbbf24, 3.8);
            A.Audio.play('roar');
            if (e.pos.distanceTo(p.pos) < 4.5) {
              this.applyHitToPlayer(ctx, e.atk * 1.15, e);
            }
          }
          continue;
        }

        // Phase transitions for Bosses
        if (e.isBoss && e.hp < e.maxHp * 0.55 && e.phase === 1) {
          e.phase = 2;
          ctx.toast((e.name) + (ctx.lang === 'id' ? ' memasuki Fase 2!' : ' enters Phase 2!'));
          this.spawnNovaVfx(ctx.scene, e.pos, 0xe11d48, 4.5);
          A.Audio.play('roar');
        }

        if (distToPlayer > e.aggroRadius && e.state !== 'telegraph') {
          e.state = 'idle';
          // Return gently toward home
          const hDist = Math.hypot(e.homeX - e.pos.x, e.homeZ - e.pos.z);
          if (hDist > 3) {
            const ang = Math.atan2(e.homeX - e.pos.x, e.homeZ - e.pos.z);
            e.pos.x += Math.sin(ang) * 2.5 * dt;
            e.pos.z += Math.cos(ang) * 2.5 * dt;
            e.mesh.rotation.y = ang;
          }
        } else {
          const ang = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
          if (e.state === 'idle') {
            e.state = 'chase';
            if (e.isBoss) A.Audio.play('roar');
          }

          if (e.state === 'chase') {
            e.mesh.rotation.y = ang;
            const moveSpd = e.speed * (e.phase === 2 ? 1.25 : 1.0);
            if (distToPlayer > e.attackRange * 0.85) {
              e.pos.x += Math.sin(ang) * moveSpd * dt;
              e.pos.z += Math.cos(ang) * moveSpd * dt;
            }
            // Sandworm burrow ambush
            if (e.kind === 'sandworm' && e.isBoss && e.cooldown <= 0 && distToPlayer > 7 && distToPlayer < 22) {
              e.state = 'burrow';
              e.timer = 1.65;
              this.spawnNovaVfx(ctx.scene, e.pos, 0xd97706, 2.2);
              continue;
            }
            // Ranged boss projectiles in Phase 2 or Hydra spit
            if (e.cooldown <= 0 && (e.kind === 'hydra' || (e.kind === 'malakor' && e.phase === 2)) && distToPlayer > 6 && distToPlayer < 22) {
              e.cooldown = 2.6;
              const origin = e.pos.clone().add(new THREE.Vector3(0, 2.2, 0));
              const dir = p.pos.clone().add(new THREE.Vector3(0, 1.2, 0)).sub(origin);
              this.spawnProjectile(ctx.scene, origin, dir, 17, e.atk * 0.85, false, e.kind === 'hydra' ? 0x4ade80 : 0xc084fc);
            } else if (e.cooldown <= 0 && distToPlayer <= e.attackRange + 0.5) {
              e.state = 'telegraph';
              e.timer = e.isBoss ? 0.58 : 0.65;
            }
          } else if (e.state === 'telegraph') {
            e.timer -= dt;
            e.mesh.rotation.y = ang;
            // Visual wind-up lean back
            e.mesh.rotation.x = -0.22;
            if (e.timer <= 0) {
              e.mesh.rotation.x = 0.25;
              e.state = 'attack';
              e.timer = 0.22;
              e.cooldown = e.isBoss ? (e.phase === 2 ? 1.25 : 1.7) : 1.9;
              if (distToPlayer <= e.attackRange + 1.45) {
                this.applyHitToPlayer(ctx, e.atk, e);
              }
            }
          } else if (e.state === 'attack') {
            e.timer -= dt;
            if (e.timer <= 0) {
              e.mesh.rotation.x = 0;
              e.state = 'chase';
            }
          }
        }

        // Ground height snap
        e.pos.y = Math.max(-1.25, A.World.getTerrainHeight(e.pos.x, e.pos.z));
        // Subtle breathing bob
        if (e.state === 'idle' || e.state === 'chase') {
          e.pos.y += Math.sin(time * 4 + e.homeX) * 0.06;
        }
      }

      ctx.activeBoss = activeBoss;
    }
  };
})(window.AETHER = window.AETHER || {});
