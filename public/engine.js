(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BrawlEngine = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const TICK_RATE = 60;
  const DT = 1 / TICK_RATE;

  const WORLD_BOUNDS = {
    left: -980,
    right: 980,
    top: -660,
    bottom: 580,
  };

  const LEGENDS = {
    valkyr: {
      id: "valkyr",
      name: "Valkyr",
      title: "Sky Knight",
      primary: "#38bdf8",
      secondary: "#e0f2fe",
      accent: "#0284c7",
      speed: 6,
      strength: 6,
      defense: 6,
      dex: 6,
    },
    kuro: {
      id: "kuro",
      name: "Kuro",
      title: "Phantom Blade",
      primary: "#c084fc",
      secondary: "#f43f5e",
      accent: "#7e22ce",
      speed: 8,
      strength: 5,
      defense: 4,
      dex: 8,
    },
    brutus: {
      id: "brutus",
      name: "Brutus",
      title: "Iron Colossus",
      primary: "#fb923c",
      secondary: "#fde047",
      accent: "#c2410c",
      speed: 4,
      strength: 8,
      defense: 8,
      dex: 5,
    },
    astra: {
      id: "astra",
      name: "Astra",
      title: "Solar Lancer",
      primary: "#34d399",
      secondary: "#fef08a",
      accent: "#059669",
      speed: 7,
      strength: 6,
      defense: 5,
      dex: 7,
    },
  };

  const STAGES = {
    skyhaven: {
      id: "skyhaven",
      name: "Skyhaven Citadel",
      theme: "sky",
      platforms: [
        { x: -360, y: 120, w: 720, h: 95, solid: true },
        { x: -320, y: -15, w: 175, h: 16, solid: false },
        { x: 145, y: -15, w: 175, h: 16, solid: false },
        { x: -95, y: -135, w: 190, h: 16, solid: false },
      ],
      spawns: [
        { x: -210, y: 40 },
        { x: 210, y: 40 },
        { x: -90, y: -210 },
        { x: 90, y: -210 },
      ],
    },
    twinbridges: {
      id: "twinbridges",
      name: "Twin Bridges",
      theme: "twilight",
      platforms: [
        { x: -435, y: 120, w: 300, h: 100, solid: true },
        { x: 135, y: 120, w: 300, h: 100, solid: true },
        { x: -130, y: 42, w: 260, h: 16, solid: false },
        { x: -100, y: -105, w: 200, h: 16, solid: false },
      ],
      spawns: [
        { x: -285, y: 40 },
        { x: 285, y: 40 },
        { x: -70, y: -180 },
        { x: 70, y: -180 },
      ],
    },
    titanforge: {
      id: "titanforge",
      name: "Titan Forge",
      theme: "forge",
      platforms: [
        { x: -420, y: 140, w: 840, h: 105, solid: true },
        { x: -130, y: 15, w: 260, h: 16, solid: false },
        { x: -355, y: -85, w: 170, h: 16, solid: false },
        { x: 185, y: -85, w: 170, h: 16, solid: false },
      ],
      spawns: [
        { x: -240, y: 60 },
        { x: 240, y: 60 },
        { x: -270, y: -160 },
        { x: 270, y: -160 },
      ],
    },
  };

  const WEAPON_TYPES = ["sword", "hammer", "spear"];

  const WEAPONS = {
    unarmed: {
      id: "unarmed",
      label: "Fists",
      color: "#e2e8f0",
      moves: {
        nlight: { startup: 0.08, active: 0.1, recovery: 0.14, damage: 9, baseKB: 180, kbScale: 1.4, angle: -42, ox: 34, oy: -4, rw: 46, rh: 36, selfVx: 90, selfVy: 0 },
        slight: { startup: 0.1, active: 0.12, recovery: 0.16, damage: 11, baseKB: 210, kbScale: 1.65, angle: -34, ox: 42, oy: -2, rw: 56, rh: 34, selfVx: 230, selfVy: 0 },
        dlight: { startup: 0.09, active: 0.11, recovery: 0.15, damage: 10, baseKB: 230, kbScale: 1.35, angle: -72, ox: 32, oy: 12, rw: 52, rh: 30, selfVx: 60, selfVy: 0 },
        nair: { startup: 0.08, active: 0.12, recovery: 0.14, damage: 10, baseKB: 200, kbScale: 1.5, angle: -50, ox: 12, oy: -6, rw: 64, rh: 56, selfVx: 0, selfVy: 0 },
        sair: { startup: 0.1, active: 0.12, recovery: 0.16, damage: 12, baseKB: 240, kbScale: 1.9, angle: -28, ox: 40, oy: 0, rw: 54, rh: 36, selfVx: 100, selfVy: -20 },
        dair: { startup: 0.1, active: 0.13, recovery: 0.18, damage: 12, baseKB: 220, kbScale: 1.75, angle: 75, ox: 8, oy: 34, rw: 44, rh: 44, selfVx: 40, selfVy: 120 },
        nsig: { startup: 0.2, active: 0.14, recovery: 0.25, damage: 22, baseKB: 320, kbScale: 2.9, angle: -65, ox: 28, oy: -26, rw: 66, rh: 68, selfVx: 70, selfVy: -240, heavy: true },
        ssig: { startup: 0.22, active: 0.14, recovery: 0.26, damage: 24, baseKB: 340, kbScale: 3.1, angle: -30, ox: 52, oy: -4, rw: 76, rh: 46, selfVx: 390, selfVy: 0, heavy: true },
        dsig: { startup: 0.2, active: 0.14, recovery: 0.25, damage: 21, baseKB: 310, kbScale: 2.85, angle: -50, ox: 0, oy: 8, rw: 112, rh: 40, selfVx: 0, selfVy: 0, heavy: true },
        recovery: { startup: 0.1, active: 0.2, recovery: 0.22, damage: 17, baseKB: 290, kbScale: 2.45, angle: -72, ox: 10, oy: -22, rw: 68, rh: 66, selfVx: 60, selfVy: -520, heavy: true, isRecovery: true },
        gp: { startup: 0.16, active: 0.34, recovery: 0.2, damage: 20, baseKB: 310, kbScale: 2.75, angle: 82, ox: 0, oy: 24, rw: 54, rh: 52, selfVx: 0, selfVy: 620, heavy: true, isGP: true },
      },
    },
    sword: {
      id: "sword",
      label: "Plasma Blade",
      color: "#38bdf8",
      moves: {
        nlight: { startup: 0.07, active: 0.11, recovery: 0.13, damage: 11, baseKB: 195, kbScale: 1.55, angle: -40, ox: 46, oy: -6, rw: 68, rh: 42, selfVx: 80, selfVy: 0 },
        slight: { startup: 0.09, active: 0.13, recovery: 0.15, damage: 14, baseKB: 230, kbScale: 1.85, angle: -32, ox: 52, oy: -4, rw: 78, rh: 40, selfVx: 260, selfVy: 0 },
        dlight: { startup: 0.08, active: 0.12, recovery: 0.15, damage: 12, baseKB: 245, kbScale: 1.4, angle: -76, ox: 40, oy: 12, rw: 68, rh: 32, selfVx: 110, selfVy: 0 },
        nair: { startup: 0.08, active: 0.14, recovery: 0.14, damage: 12, baseKB: 220, kbScale: 1.75, angle: -56, ox: 0, oy: -12, rw: 92, rh: 72, selfVx: 0, selfVy: 0 },
        sair: { startup: 0.09, active: 0.13, recovery: 0.16, damage: 15, baseKB: 270, kbScale: 2.25, angle: -26, ox: 52, oy: -2, rw: 76, rh: 44, selfVx: 120, selfVy: -15 },
        dair: { startup: 0.1, active: 0.14, recovery: 0.17, damage: 14, baseKB: 250, kbScale: 2.0, angle: 78, ox: 6, oy: 38, rw: 56, rh: 54, selfVx: 0, selfVy: 90 },
        nsig: { startup: 0.18, active: 0.15, recovery: 0.24, damage: 25, baseKB: 350, kbScale: 3.25, angle: -66, ox: 34, oy: -32, rw: 82, rh: 82, selfVx: 80, selfVy: -260, heavy: true },
        ssig: { startup: 0.2, active: 0.15, recovery: 0.25, damage: 27, baseKB: 370, kbScale: 3.4, angle: -28, ox: 60, oy: -4, rw: 96, rh: 50, selfVx: 440, selfVy: 0, heavy: true },
        dsig: { startup: 0.19, active: 0.15, recovery: 0.24, damage: 24, baseKB: 340, kbScale: 3.15, angle: -46, ox: 0, oy: 4, rw: 136, rh: 46, selfVx: 0, selfVy: 0, heavy: true },
        recovery: { startup: 0.09, active: 0.22, recovery: 0.2, damage: 19, baseKB: 320, kbScale: 2.7, angle: -72, ox: 8, oy: -26, rw: 84, rh: 78, selfVx: 70, selfVy: -560, heavy: true, isRecovery: true },
        gp: { startup: 0.14, active: 0.36, recovery: 0.2, damage: 23, baseKB: 340, kbScale: 3.0, angle: 85, ox: 0, oy: 28, rw: 62, rh: 62, selfVx: 0, selfVy: 660, heavy: true, isGP: true },
      },
    },
    hammer: {
      id: "hammer",
      label: "Titan Hammer",
      color: "#fb923c",
      moves: {
        nlight: { startup: 0.12, active: 0.12, recovery: 0.18, damage: 15, baseKB: 250, kbScale: 2.0, angle: -38, ox: 48, oy: -6, rw: 70, rh: 48, selfVx: 70, selfVy: 0 },
        slight: { startup: 0.14, active: 0.14, recovery: 0.2, damage: 18, baseKB: 280, kbScale: 2.35, angle: -30, ox: 58, oy: -2, rw: 82, rh: 48, selfVx: 220, selfVy: 0 },
        dlight: { startup: 0.11, active: 0.12, recovery: 0.19, damage: 14, baseKB: 270, kbScale: 1.55, angle: -80, ox: 42, oy: 12, rw: 68, rh: 36, selfVx: 40, selfVy: 0 },
        nair: { startup: 0.12, active: 0.15, recovery: 0.19, damage: 16, baseKB: 275, kbScale: 2.25, angle: -60, ox: 0, oy: -18, rw: 98, rh: 78, selfVx: 0, selfVy: 0 },
        sair: { startup: 0.14, active: 0.14, recovery: 0.2, damage: 19, baseKB: 320, kbScale: 2.8, angle: -25, ox: 56, oy: -2, rw: 80, rh: 52, selfVx: 90, selfVy: 0 },
        dair: { startup: 0.14, active: 0.14, recovery: 0.22, damage: 18, baseKB: 300, kbScale: 2.5, angle: 82, ox: 6, oy: 40, rw: 62, rh: 58, selfVx: 0, selfVy: 110 },
        nsig: { startup: 0.24, active: 0.16, recovery: 0.28, damage: 30, baseKB: 400, kbScale: 3.75, angle: -62, ox: 36, oy: -30, rw: 88, rh: 88, selfVx: 60, selfVy: -220, heavy: true },
        ssig: { startup: 0.26, active: 0.16, recovery: 0.3, damage: 32, baseKB: 420, kbScale: 3.9, angle: -24, ox: 64, oy: 0, rw: 96, rh: 58, selfVx: 360, selfVy: 0, heavy: true },
        dsig: { startup: 0.23, active: 0.16, recovery: 0.28, damage: 28, baseKB: 380, kbScale: 3.55, angle: -48, ox: 0, oy: 8, rw: 146, rh: 52, selfVx: 0, selfVy: 0, heavy: true },
        recovery: { startup: 0.12, active: 0.22, recovery: 0.24, damage: 22, baseKB: 360, kbScale: 3.05, angle: -70, ox: 12, oy: -28, rw: 82, rh: 80, selfVx: 60, selfVy: -540, heavy: true, isRecovery: true },
        gp: { startup: 0.18, active: 0.4, recovery: 0.24, damage: 28, baseKB: 390, kbScale: 3.5, angle: 86, ox: 0, oy: 30, rw: 72, rh: 64, selfVx: 0, selfVy: 700, heavy: true, isGP: true },
      },
    },
    spear: {
      id: "spear",
      label: "Vortex Spear",
      color: "#34d399",
      moves: {
        nlight: { startup: 0.08, active: 0.12, recovery: 0.14, damage: 12, baseKB: 205, kbScale: 1.6, angle: -36, ox: 56, oy: -4, rw: 86, rh: 32, selfVx: 70, selfVy: 0 },
        slight: { startup: 0.1, active: 0.14, recovery: 0.16, damage: 15, baseKB: 240, kbScale: 1.9, angle: -42, ox: 58, oy: -4, rw: 92, rh: 36, selfVx: 240, selfVy: 0 },
        dlight: { startup: 0.09, active: 0.13, recovery: 0.16, damage: 13, baseKB: 260, kbScale: 1.45, angle: -78, ox: 42, oy: -10, rw: 76, rh: 50, selfVx: 60, selfVy: -40 },
        nair: { startup: 0.09, active: 0.16, recovery: 0.15, damage: 13, baseKB: 230, kbScale: 1.85, angle: -52, ox: 0, oy: -4, rw: 108, rh: 64, selfVx: 0, selfVy: 0 },
        sair: { startup: 0.1, active: 0.13, recovery: 0.16, damage: 15, baseKB: 275, kbScale: 2.35, angle: -26, ox: 60, oy: -2, rw: 90, rh: 34, selfVx: 100, selfVy: -10 },
        dair: { startup: 0.1, active: 0.14, recovery: 0.18, damage: 15, baseKB: 255, kbScale: 2.1, angle: 82, ox: 0, oy: 44, rw: 44, rh: 68, selfVx: 0, selfVy: 80 },
        nsig: { startup: 0.19, active: 0.16, recovery: 0.25, damage: 25, baseKB: 355, kbScale: 3.3, angle: -66, ox: 34, oy: -36, rw: 86, rh: 92, selfVx: 80, selfVy: -270, heavy: true },
        ssig: { startup: 0.2, active: 0.16, recovery: 0.26, damage: 27, baseKB: 375, kbScale: 3.45, angle: -26, ox: 68, oy: -4, rw: 108, rh: 42, selfVx: 430, selfVy: 0, heavy: true },
        dsig: { startup: 0.18, active: 0.16, recovery: 0.24, damage: 24, baseKB: 345, kbScale: 3.15, angle: -50, ox: 0, oy: 2, rw: 146, rh: 46, selfVx: 0, selfVy: -90, heavy: true },
        recovery: { startup: 0.08, active: 0.26, recovery: 0.2, damage: 18, baseKB: 325, kbScale: 2.65, angle: -74, ox: 0, oy: -32, rw: 112, rh: 54, selfVx: 50, selfVy: -570, heavy: true, isRecovery: true },
        gp: { startup: 0.14, active: 0.36, recovery: 0.2, damage: 22, baseKB: 340, kbScale: 2.95, angle: 86, ox: 0, oy: 34, rw: 58, rh: 72, selfVx: 0, selfVy: 670, heavy: true, isGP: true },
      },
    },
  };

  function emptyInput() {
    return {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      light: false,
      heavy: false,
      dodge: false,
      pickup: false,
    };
  }

  function createFighter(config) {
    const legend = LEGENDS[config.legend] || LEGENDS.valkyr;
    const spawn = config.spawn || { x: 0, y: 0 };
    return {
      id: config.id,
      slot: config.slot || 0,
      name: config.name || legend.name,
      legendId: legend.id,
      isBot: Boolean(config.isBot),
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      w: 38,
      h: 56,
      facing: spawn.x <= 0 ? 1 : -1,
      grounded: false,
      wallDir: 0, // -1 touching wall on left, 1 touching wall on right
      jumpsLeft: 3,
      hasRecovery: true,
      dropThroughTimer: 0,
      damage: 0,
      stocks: config.stocks || 3,
      kos: 0,
      deaths: 0,
      damageDealt: 0,
      weapon: "unarmed",
      invulnTimer: 1.5,
      respawnTimer: 0,
      hitstunTimer: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      attack: null, // { moveName, move, elapsed, hitTargets: [] }
      flashTimer: 0,
      lastHitBy: null,
      lastHitTimer: 0,
      eliminated: false,
      input: emptyInput(),
      prevInput: emptyInput(),
      aiMemory: { timer: 0, strafe: 1 },
    };
  }

  function createGameState(options) {
    const stageId = (options && options.stageId) || "skyhaven";
    const stage = STAGES[stageId] || STAGES.skyhaven;
    const stocks = (options && options.stocks) || 3;
    const players = (options && options.players) || [];

    const fighters = players.map((p, idx) =>
      createFighter({
        id: p.id,
        slot: idx,
        name: p.name,
        legend: p.legend,
        isBot: p.isBot,
        stocks,
        spawn: stage.spawns[idx % stage.spawns.length],
      })
    );

    return {
      tick: 0,
      stageId: stage.id,
      stocks,
      countdown: 1.5,
      matchOver: false,
      winnerId: null,
      hitstop: 0,
      weaponSpawnTimer: 2.2,
      nextEntityId: 1,
      fighters,
      weaponDrops: [],
      thrownWeapons: [],
      events: [],
    };
  }

  function rectOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function chooseAttack(f, isHeavy) {
    const weaponDef = WEAPONS[f.weapon] || WEAPONS.unarmed;
    const moves = weaponDef.moves;
    const inp = f.input;

    if (f.grounded) {
      if (isHeavy) {
        if (inp.down) return { name: "dsig", move: moves.dsig };
        if (inp.left || inp.right) return { name: "ssig", move: moves.ssig };
        return { name: "nsig", move: moves.nsig };
      } else {
        if (inp.down) return { name: "dlight", move: moves.dlight };
        if (inp.left || inp.right) return { name: "slight", move: moves.slight };
        return { name: "nlight", move: moves.nlight };
      }
    } else {
      if (isHeavy) {
        if (inp.down) return { name: "gp", move: moves.gp };
        if (f.hasRecovery) {
          f.hasRecovery = false;
          return { name: "recovery", move: moves.recovery };
        }
        return { name: "sair", move: moves.sair };
      } else {
        if (inp.down) return { name: "dair", move: moves.dair };
        if (inp.left || inp.right) return { name: "sair", move: moves.sair };
        return { name: "nair", move: moves.nair };
      }
    }
  }

  function updateBotInput(f, state, stage) {
    const opponents = state.fighters.filter((o) => o.id !== f.id && !o.eliminated && o.respawnTimer <= 0);
    const inp = emptyInput();
    if (opponents.length === 0) {
      f.input = inp;
      return;
    }

    let target = opponents[0];
    let bestDist = Infinity;
    for (const o of opponents) {
      const d = Math.hypot(o.x - f.x, o.y - f.y);
      if (d < bestDist) {
        bestDist = d;
        target = o;
      }
    }

    f.aiMemory.timer -= DT;
    if (f.aiMemory.timer <= 0) {
      f.aiMemory.timer = 0.35 + Math.random() * 0.45;
      f.aiMemory.strafe = Math.random() < 0.5 ? -1 : 1;
    }

    // Check if off-stage or near blast zone -> recover to center!
    const mainPlat = stage.platforms[0];
    const safeLeft = -330;
    const safeRight = 330;
    const offStage = f.x < safeLeft || f.x > safeRight || f.y > 190;

    if (offStage) {
      if (f.x < 0) inp.right = true;
      else inp.left = true;

      if (f.y > 40 && f.vy > -40) {
        if (f.jumpsLeft > 0 && (state.tick % 14 === 0)) {
          inp.jump = true;
        } else if (f.jumpsLeft === 0 && f.hasRecovery && f.y > 80) {
          inp.up = true;
          inp.heavy = true;
        }
      }
      f.input = inp;
      return;
    }

    // Look for nearby weapon orb if unarmed
    let goalX = target.x;
    let goalY = target.y;
    let chasingDrop = false;
    if (f.weapon === "unarmed" && state.weaponDrops.length > 0) {
      let nearestDrop = null;
      let nd = 9999;
      for (const drop of state.weaponDrops) {
        if (drop.grounded) {
          const d = Math.hypot(drop.x - f.x, drop.y - f.y);
          if (d < nd) {
            nd = d;
            nearestDrop = drop;
          }
        }
      }
      if (nearestDrop && nd < bestDist + 160) {
        goalX = nearestDrop.x;
        goalY = nearestDrop.y;
        chasingDrop = true;
        if (nd < 54 && state.tick % 8 === 0) {
          inp.pickup = true;
        }
      }
    }

    const dx = goalX - f.x;
    const dy = goalY - f.y;

    if (Math.abs(dx) > (chasingDrop ? 16 : 64)) {
      if (dx > 0) inp.right = true;
      else inp.left = true;
    }

    if (dy < -75 && (f.grounded || (f.vy > 60 && f.jumpsLeft > 0)) && state.tick % 16 === 0) {
      inp.jump = true;
    } else if (dy > 85 && f.grounded && state.tick % 25 === 0) {
      // drop through soft platform
      const standingPlat = stage.platforms.find(
        (p) => !p.solid && f.x + f.w * 0.5 > p.x && f.x - f.w * 0.5 < p.x + p.w && Math.abs(f.y + f.h * 0.5 - p.y) < 10
      );
      if (standingPlat) inp.down = true;
    }

    if (!chasingDrop && !f.attack && f.hitstunTimer <= 0) {
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      // Dodge incoming attack occasionally
      if (target.attack && absDx < 110 && absDy < 80 && f.dodgeCooldown <= 0 && Math.random() < 0.08) {
        inp.dodge = true;
        if (dx > 0) inp.left = true;
        else inp.right = true;
      } else if (absDx < 92 && absDy < 65) {
        if (dx > 0) inp.right = true;
        else inp.left = true;

        const r = Math.random();
        if (target.damage > 85 && r < 0.14) {
          inp.heavy = true;
        } else if (r < 0.26) {
          inp.light = true;
        }
      }
    }

    f.input = inp;
  }

  function spawnWeaponDrop(state, stage) {
    const plat = stage.platforms[Math.floor(Math.random() * stage.platforms.length)];
    const margin = 45;
    const x = plat.x + margin + Math.random() * Math.max(20, plat.w - margin * 2);
    const weaponType = WEAPON_TYPES[Math.floor(Math.random() * WEAPON_TYPES.length)];
    state.weaponDrops.push({
      id: state.nextEntityId++,
      x,
      y: -360,
      vy: 0,
      weapon: weaponType,
      grounded: false,
      life: 16,
    });
  }

  function applyHit(state, attacker, defender, attackDef, moveName) {
    if (defender.invulnTimer > 0 || defender.respawnTimer > 0 || defender.eliminated) return;

    const defLegend = LEGENDS[defender.legendId] || LEGENDS.valkyr;
    const atkLegend = LEGENDS[attacker.legendId] || LEGENDS.valkyr;

    const strMult = 0.88 + atkLegend.strength * 0.024;
    const defMult = 1.15 - defLegend.defense * 0.026;

    const dmg = Math.round(attackDef.damage * strMult);
    defender.damage = Math.min(999, defender.damage + dmg);
    attacker.damageDealt += dmg;

    const kbMag =
      (attackDef.baseKB + (defender.damage * 1.48 + 14) * attackDef.kbScale) *
      strMult *
      defMult;

    const angleRad = (attackDef.angle * Math.PI) / 180;
    const dirX = Math.cos(angleRad) * attacker.facing;
    const dirY = Math.sin(angleRad);

    defender.vx = dirX * kbMag;
    defender.vy = dirY * kbMag;
    defender.grounded = false;
    defender.attack = null;
    defender.hitstunTimer = Math.min(0.85, 0.16 + kbMag / 1600);
    defender.flashTimer = 0.16;
    defender.lastHitBy = attacker.id;
    defender.lastHitTimer = 4.5;

    const isHeavy = Boolean(attackDef.heavy) || kbMag > 540;
    state.hitstop = Math.max(state.hitstop, isHeavy ? 4 : 2);

    state.events.push({
      type: isHeavy ? "heavyHit" : "hit",
      x: (attacker.x + defender.x) * 0.5,
      y: (attacker.y + defender.y) * 0.5,
      dmg,
      kbMag,
      moveName,
      color: (WEAPONS[attacker.weapon] || WEAPONS.unarmed).color,
    });
  }

  function stepGame(state) {
    state.events = [];
    const stage = STAGES[state.stageId] || STAGES.skyhaven;

    if (state.matchOver) {
      return state;
    }

    if (state.countdown > 0) {
      state.countdown = Math.max(0, state.countdown - DT);
      state.tick++;
      return state;
    }

    if (state.hitstop > 0) {
      state.hitstop--;
      return state;
    }

    state.tick++;

    // Weapon drops
    state.weaponSpawnTimer -= DT;
    if (state.weaponSpawnTimer <= 0) {
      state.weaponSpawnTimer = 6.5 + Math.random() * 2.5;
      if (state.weaponDrops.length < 2) {
        spawnWeaponDrop(state, stage);
      }
    }

    for (let i = state.weaponDrops.length - 1; i >= 0; i--) {
      const drop = state.weaponDrops[i];
      drop.life -= DT;
      if (drop.life <= 0) {
        state.weaponDrops.splice(i, 1);
        continue;
      }
      if (!drop.grounded) {
        drop.vy = Math.min(520, drop.vy + 900 * DT);
        const prevY = drop.y;
        drop.y += drop.vy * DT;
        for (const p of stage.platforms) {
          if (drop.x >= p.x && drop.x <= p.x + p.w && prevY + 14 <= p.y && drop.y + 14 >= p.y) {
            drop.y = p.y - 14;
            drop.vy = 0;
            drop.grounded = true;
            break;
          }
        }
      }
    }

    // Update fighters
    for (const f of state.fighters) {
      if (f.eliminated) continue;

      if (f.respawnTimer > 0) {
        f.respawnTimer -= DT;
        if (f.respawnTimer <= 0) {
          const spawn = stage.spawns[f.slot % stage.spawns.length];
          f.x = spawn.x;
          f.y = -240;
          f.vx = 0;
          f.vy = 0;
          f.damage = 0;
          f.weapon = "unarmed";
          f.jumpsLeft = 3;
          f.hasRecovery = true;
          f.invulnTimer = 2.0;
          f.hitstunTimer = 0;
          f.attack = null;
        }
        continue;
      }

      if (f.isBot) {
        updateBotInput(f, state, stage);
      }

      const inp = f.input;
      const prev = f.prevInput;
      const justJump = inp.jump && !prev.jump;
      const justLight = inp.light && !prev.light;
      const justHeavy = inp.heavy && !prev.heavy;
      const justDodge = inp.dodge && !prev.dodge;
      const justPickup = inp.pickup && !prev.pickup;
      const justDown = inp.down && !prev.down;

      f.invulnTimer = Math.max(0, f.invulnTimer - DT);
      f.hitstunTimer = Math.max(0, f.hitstunTimer - DT);
      f.dodgeTimer = Math.max(0, f.dodgeTimer - DT);
      f.dodgeCooldown = Math.max(0, f.dodgeCooldown - DT);
      f.dropThroughTimer = Math.max(0, f.dropThroughTimer - DT);
      f.flashTimer = Math.max(0, f.flashTimer - DT);
      if (f.lastHitTimer > 0) {
        f.lastHitTimer -= DT;
        if (f.lastHitTimer <= 0) f.lastHitBy = null;
      }

      const legend = LEGENDS[f.legendId] || LEGENDS.valkyr;
      const maxRunSpeed = 305 + legend.speed * 18;

      // Pickup / Throw weapon
      if (justPickup && f.hitstunTimer <= 0 && f.dodgeTimer <= 0 && !f.attack) {
        let picked = false;
        for (let i = state.weaponDrops.length - 1; i >= 0; i--) {
          const d = state.weaponDrops[i];
          if (Math.hypot(d.x - f.x, d.y - f.y) < 58) {
            f.weapon = d.weapon;
            state.weaponDrops.splice(i, 1);
            picked = true;
            state.events.push({ type: "pickup", x: f.x, y: f.y, weapon: f.weapon });
            break;
          }
        }
        if (!picked && f.weapon !== "unarmed") {
          const aimX = inp.left ? -1 : inp.right ? 1 : f.facing;
          const aimY = inp.up ? -0.65 : inp.down ? 0.55 : -0.1;
          const len = Math.hypot(aimX, aimY) || 1;
          state.thrownWeapons.push({
            id: state.nextEntityId++,
            ownerId: f.id,
            weapon: f.weapon,
            x: f.x + aimX * 26,
            y: f.y - 4,
            vx: (aimX / len) * 760,
            vy: (aimY / len) * 760,
            rot: 0,
            life: 1.4,
          });
          f.weapon = "unarmed";
          state.events.push({ type: "throw", x: f.x, y: f.y });
        }
      }

      // Auto-pickup on Light if standing directly on orb while unarmed
      if (justLight && f.weapon === "unarmed" && f.hitstunTimer <= 0) {
        for (let i = state.weaponDrops.length - 1; i >= 0; i--) {
          const d = state.weaponDrops[i];
          if (Math.hypot(d.x - f.x, d.y - f.y) < 42) {
            f.weapon = d.weapon;
            state.weaponDrops.splice(i, 1);
            state.events.push({ type: "pickup", x: f.x, y: f.y, weapon: f.weapon });
            break;
          }
        }
      }

      // Dodge / Dash
      if (justDodge && f.hitstunTimer <= 0 && f.dodgeCooldown <= 0 && !f.attack) {
        f.dodgeTimer = 0.2;
        f.invulnTimer = Math.max(f.invulnTimer, 0.2);
        f.dodgeCooldown = f.grounded ? 0.7 : 1.05;
        let dx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        let dy = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
        if (dx === 0 && dy === 0) dx = f.facing;
        const len = Math.hypot(dx, dy) || 1;
        f.vx = (dx / len) * 620;
        f.vy = (dy / len) * 520;
        state.events.push({ type: "dodge", x: f.x, y: f.y, color: legend.primary });
      }

      // Start attack
      if ((justLight || justHeavy) && f.hitstunTimer <= 0 && f.dodgeTimer <= 0 && !f.attack) {
        if (inp.left && !inp.right) f.facing = -1;
        else if (inp.right && !inp.left) f.facing = 1;
        const chosen = chooseAttack(f, justHeavy);
        f.attack = {
          moveName: chosen.name,
          move: chosen.move,
          elapsed: 0,
          hitTargets: [],
        };
        if (chosen.move.selfVx) {
          f.vx = f.facing * chosen.move.selfVx;
        }
        if (chosen.move.selfVy) {
          f.vy = chosen.move.selfVy;
          if (chosen.move.selfVy < 0) f.grounded = false;
        }
      }

      // Active attack update
      if (f.attack) {
        const atk = f.attack;
        atk.elapsed += DT;
        const m = atk.move;
        const dexScale = 1.08 - legend.dex * 0.015;
        const startup = m.startup * dexScale;
        const activeEnd = startup + m.active;
        const total = activeEnd + m.recovery * dexScale;

        // Ground pound cancels on landing
        if (m.isGP && f.grounded) {
          f.attack = null;
        } else if (atk.elapsed >= startup && atk.elapsed <= activeEnd) {
          // Hitbox check
          const hb = {
            x: f.x + m.ox * f.facing - m.rw * 0.5,
            y: f.y + m.oy - m.rh * 0.5,
            w: m.rw,
            h: m.rh,
          };
          for (const other of state.fighters) {
            if (other.id === f.id || atk.hitTargets.includes(other.id)) continue;
            const ob = {
              x: other.x - other.w * 0.5,
              y: other.y - other.h * 0.5,
              w: other.w,
              h: other.h,
            };
            if (rectOverlap(hb, ob)) {
              atk.hitTargets.push(other.id);
              applyHit(state, f, other, m, atk.moveName);
            }
          }
        } else if (atk.elapsed >= total) {
          f.attack = null;
        }
      }

      // Movement & Jump (when not in hitstun or dodge)
      if (f.dodgeTimer <= 0 && f.hitstunTimer <= 0) {
        const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        if (!f.attack) {
          if (moveDir !== 0) {
            f.facing = moveDir;
            const accel = f.grounded ? 2600 : 1700;
            f.vx += moveDir * accel * DT;
            if (Math.abs(f.vx) > maxRunSpeed) {
              f.vx = Math.sign(f.vx) * maxRunSpeed;
            }
          } else {
            const friction = f.grounded ? 2200 : 520;
            if (Math.abs(f.vx) <= friction * DT) f.vx = 0;
            else f.vx -= Math.sign(f.vx) * friction * DT;
          }
        } else {
          // Slight drag during attack
          f.vx *= f.grounded ? 0.88 : 0.97;
        }

        // Drop through soft platform
        if (f.grounded && justDown) {
          const onSoft = stage.platforms.some(
            (p) => !p.solid && f.x + f.w * 0.45 > p.x && f.x - f.w * 0.45 < p.x + p.w && Math.abs(f.y + f.h * 0.5 - p.y) < 8
          );
          if (onSoft) {
            f.dropThroughTimer = 0.22;
            f.grounded = false;
            f.y += 4;
          }
        }

        // Jump & Wall Jump
        if (justJump && (!f.attack || !f.attack.move.heavy)) {
          if (f.grounded) {
            f.vy = -590;
            f.grounded = false;
            f.jumpsLeft = 2;
            f.attack = null;
            state.events.push({ type: "jump", x: f.x, y: f.y + f.h * 0.5 });
          } else if (f.wallDir !== 0) {
            f.vy = -560;
            f.vx = -f.wallDir * 330;
            f.facing = -f.wallDir;
            f.jumpsLeft = 2;
            f.hasRecovery = true;
            f.attack = null;
            state.events.push({ type: "jump", x: f.x, y: f.y });
          } else if (f.jumpsLeft > 0) {
            f.vy = -545;
            f.jumpsLeft--;
            f.attack = null;
            state.events.push({ type: "jump", x: f.x, y: f.y + f.h * 0.5 });
          }
        }
      } else if (f.hitstunTimer > 0) {
        f.vx *= 0.985;
      }

      // Gravity (reduced during dodge or wall slide)
      if (f.dodgeTimer <= 0) {
        const fastFall = inp.down && f.vy > 0 && f.hitstunTimer <= 0 && !f.attack ? 1.55 : 1;
        f.vy += 1550 * fastFall * DT;
        if (f.wallDir !== 0 && f.vy > 130 && f.hitstunTimer <= 0) {
          f.vy = 130; // Wall slide cap
        } else if (f.vy > 860 && (!f.attack || !f.attack.move.isGP)) {
          f.vy = 860;
        }
      }

      // Integrate & Stage Collisions
      const prevX = f.x;
      const prevY = f.y;
      f.x += f.vx * DT;
      f.y += f.vy * DT;
      f.grounded = false;
      f.wallDir = 0;

      const halfW = f.w * 0.5;
      const halfH = f.h * 0.5;

      for (const p of stage.platforms) {
        if (p.solid) {
          // Horizontal check against solid block
          const overlapY = f.y + halfH > p.y + 6 && f.y - halfH < p.y + p.h - 4;
          if (overlapY) {
            if (prevX + halfW <= p.x + 2 && f.x + halfW > p.x) {
              f.x = p.x - halfW;
              if (f.hitstunTimer > 0 && Math.abs(f.vx) > 260) {
                f.vx = -f.vx * 0.55;
              } else {
                f.vx = 0;
                f.wallDir = 1;
                f.jumpsLeft = Math.max(f.jumpsLeft, 2);
                f.hasRecovery = true;
              }
            } else if (prevX - halfW >= p.x + p.w - 2 && f.x - halfW < p.x + p.w) {
              f.x = p.x + p.w + halfW;
              if (f.hitstunTimer > 0 && Math.abs(f.vx) > 260) {
                f.vx = -f.vx * 0.55;
              } else {
                f.vx = 0;
                f.wallDir = -1;
                f.jumpsLeft = Math.max(f.jumpsLeft, 2);
                f.hasRecovery = true;
              }
            }
          }

          // Top/Bottom check against solid block
          const overlapX = f.x + halfW > p.x + 2 && f.x - halfW < p.x + p.w - 2;
          if (overlapX) {
            if (f.vy >= 0 && prevY + halfH <= p.y + 10 && f.y + halfH >= p.y) {
              f.y = p.y - halfH;
              if (f.hitstunTimer > 0 && f.vy > 340) {
                f.vy = -f.vy * 0.45;
              } else {
                f.vy = 0;
                f.grounded = true;
                f.jumpsLeft = 3;
                f.hasRecovery = true;
              }
            } else if (f.vy < 0 && prevY - halfH >= p.y + p.h - 8 && f.y - halfH <= p.y + p.h) {
              f.y = p.y + p.h + halfH;
              f.vy = 60;
            }
          }
        } else {
          // Soft one-way platform
          if (f.dropThroughTimer <= 0 && f.vy >= 0 && f.hitstunTimer <= 0.15) {
            const overlapX = f.x + halfW > p.x + 2 && f.x - halfW < p.x + p.w - 2;
            if (overlapX && prevY + halfH <= p.y + 8 && f.y + halfH >= p.y) {
              f.y = p.y - halfH;
              f.vy = 0;
              f.grounded = true;
              f.jumpsLeft = 3;
              f.hasRecovery = true;
            }
          }
        }
      }

      // Blast zone KO check
      const outLeft = f.x < WORLD_BOUNDS.left;
      const outRight = f.x > WORLD_BOUNDS.right;
      const outTop = f.y < WORLD_BOUNDS.top && f.hitstunTimer > 0;
      const outBottom = f.y > WORLD_BOUNDS.bottom;

      if (outLeft || outRight || outTop || outBottom) {
        f.stocks = Math.max(0, f.stocks - 1);
        f.deaths++;
        f.attack = null;
        if (f.lastHitBy) {
          const killer = state.fighters.find((k) => k.id === f.lastHitBy);
          if (killer && killer.id !== f.id) killer.kos++;
        }

        const koX = Math.max(WORLD_BOUNDS.left + 30, Math.min(WORLD_BOUNDS.right - 30, f.x));
        const koY = Math.max(WORLD_BOUNDS.top + 30, Math.min(WORLD_BOUNDS.bottom - 30, f.y));
        state.events.push({
          type: "ko",
          victimId: f.id,
          x: koX,
          y: koY,
          color: legend.primary,
        });

        if (f.stocks <= 0) {
          f.eliminated = true;
        } else {
          f.respawnTimer = 1.1;
        }
      }

      f.prevInput = { ...inp };
    }

    // Thrown weapon projectiles
    for (let i = state.thrownWeapons.length - 1; i >= 0; i--) {
      const tw = state.thrownWeapons[i];
      tw.life -= DT;
      tw.vy += 420 * DT;
      tw.x += tw.vx * DT;
      tw.y += tw.vy * DT;
      tw.rot += 14 * DT;

      let removed = tw.life <= 0 || tw.y > WORLD_BOUNDS.bottom;
      if (!removed) {
        for (const f of state.fighters) {
          if (f.id === tw.ownerId || f.invulnTimer > 0 || f.respawnTimer > 0 || f.eliminated) continue;
          if (Math.abs(tw.x - f.x) < 28 && Math.abs(tw.y - f.y) < 34) {
            const owner = state.fighters.find((o) => o.id === tw.ownerId);
            if (owner) {
              applyHit(
                state,
                { ...owner, facing: tw.vx >= 0 ? 1 : -1 },
                f,
                { damage: 12, baseKB: 230, kbScale: 1.5, angle: -38, heavy: false },
                "throw"
              );
            }
            removed = true;
            break;
          }
        }
      }
      if (removed) state.thrownWeapons.splice(i, 1);
    }

    // Check match end
    const alive = state.fighters.filter((f) => !f.eliminated);
    if (state.fighters.length > 1 && alive.length <= 1) {
      state.matchOver = true;
      state.winnerId = alive.length === 1 ? alive[0].id : null;
      state.events.push({ type: "matchOver", winnerId: state.winnerId });
    }

    return state;
  }

  return {
    TICK_RATE,
    DT,
    WORLD_BOUNDS,
    LEGENDS,
    STAGES,
    WEAPONS,
    emptyInput,
    createGameState,
    stepGame,
  };
});
