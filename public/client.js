(function () {
  "use strict";

  const Engine = window.BrawlEngine;
  const AudioFX = window.BrawlAudio;

  // ---------------- DOM References ----------------
  const menuScreen = document.getElementById("menu-screen");
  const arenaScreen = document.getElementById("arena-screen");
  const modeTabs = document.querySelectorAll(".mode-tab");
  const tabBodies = {
    online: document.getElementById("tab-online"),
    local2p: document.getElementById("tab-local2p"),
    bot: document.getElementById("tab-bot"),
  };

  const onlineEntry = document.getElementById("online-entry");
  const onlineLobby = document.getElementById("online-lobby");
  const onlineError = document.getElementById("online-error");
  const onlineNameInput = document.getElementById("online-name");
  const onlineLegendSel = document.getElementById("online-legend");
  const joinCodeInput = document.getElementById("join-code-input");
  const createRoomBtn = document.getElementById("create-room-btn");
  const joinRoomBtn = document.getElementById("join-room-btn");

  const lobbyRoomCode = document.getElementById("lobby-room-code");
  const copyCodeBtn = document.getElementById("copy-code-btn");
  const lobbyMyLegend = document.getElementById("lobby-my-legend");
  const lobbyStage = document.getElementById("lobby-stage");
  const lobbyStocks = document.getElementById("lobby-stocks");
  const lobbyRoster = document.getElementById("lobby-roster");
  const hostBotControls = document.getElementById("host-bot-controls");
  const addBotBtn = document.getElementById("add-bot-btn");
  const removeBotBtn = document.getElementById("remove-bot-btn");
  const leaveRoomBtn = document.getElementById("leave-room-btn");
  const startOnlineBtn = document.getElementById("start-online-btn");
  const waitingHostMsg = document.getElementById("waiting-host-msg");

  const p1NameInput = document.getElementById("p1-name");
  const p2NameInput = document.getElementById("p2-name");
  const p1LegendSel = document.getElementById("p1-legend");
  const p2LegendSel = document.getElementById("p2-legend");
  const localStageSel = document.getElementById("local-stage");
  const localStocksSel = document.getElementById("local-stocks");
  const startLocalBtn = document.getElementById("start-local-btn");

  const botPlayerLegendSel = document.getElementById("bot-player-legend");
  const botCountSel = document.getElementById("bot-count");
  const botStageSel = document.getElementById("bot-stage");
  const botStocksSel = document.getElementById("bot-stocks");
  const startBotBtn = document.getElementById("start-bot-btn");

  const legendPreview = document.getElementById("legend-preview");

  const fighterHudCards = document.getElementById("fighter-hud-cards");
  const hudStageBadge = document.getElementById("hud-stage-badge");
  const muteBtn = document.getElementById("mute-btn");
  const exitMatchBtn = document.getElementById("exit-match-btn");
  const controlsStrip = document.getElementById("controls-strip");
  const canvas = document.getElementById("arena-canvas");
  const ctx = canvas.getContext("2d");

  const resultsOverlay = document.getElementById("results-overlay");
  const winnerHeadline = document.getElementById("winner-headline");
  const resultsTable = document.getElementById("results-table");
  const rematchBtn = document.getElementById("rematch-btn");
  const backMenuBtn = document.getElementById("back-menu-btn");

  // ---------------- Populate Selectors ----------------
  function populateSelectors() {
    const legendEntries = Object.values(Engine.LEGENDS);
    const legendSelects = [
      onlineLegendSel,
      lobbyMyLegend,
      p1LegendSel,
      p2LegendSel,
      botPlayerLegendSel,
    ];

    for (const sel of legendSelects) {
      sel.innerHTML = "";
      for (const leg of legendEntries) {
        const opt = document.createElement("option");
        opt.value = leg.id;
        opt.textContent = `${leg.name} (${leg.title})`;
        sel.appendChild(opt);
      }
    }
    p2LegendSel.value = "kuro";

    const stageSelects = [lobbyStage, localStageSel, botStageSel];
    for (const sel of stageSelects) {
      sel.innerHTML = "";
      for (const st of Object.values(Engine.STAGES)) {
        const opt = document.createElement("option");
        opt.value = st.id;
        opt.textContent = st.name;
        sel.appendChild(opt);
      }
    }

    legendPreview.innerHTML = legendEntries
      .map(
        (l) => `
      <div class="legend-mini-card">
        <strong><span class="swatch" style="background:${l.primary}"></span>${l.name}</strong>
        <span>SPD ${l.speed} • STR ${l.strength} • DEF ${l.defense}</span>
      </div>`
      )
      .join("");
  }

  // ---------------- App & Match State ----------------
  let activeMode = "online"; // "online" | "local2p" | "bot"
  let ws = null;
  let myClientId = null;
  let currentRoom = null;

  let localState = null;
  let localMatchConfig = null;
  let renderState = null;
  let prevRenderFighters = new Map();

  let rafId = null;
  let lastFrameTime = 0;
  let accumulator = 0;
  let resultsShown = false;

  const cam = { x: 0, y: 0, zoom: 0.85, shake: 0 };
  const particles = [];
  const koBeams = [];
  const bgStars = Array.from({ length: 70 }, () => ({
    x: (Math.random() - 0.5) * 2400,
    y: (Math.random() - 0.5) * 1400,
    r: 0.8 + Math.random() * 2,
    a: 0.2 + Math.random() * 0.65,
  }));

  // ---------------- Input Tracking ----------------
  const keys = new Set();

  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "SELECT") return;

    if (e.code === "KeyM" && !arenaScreen.classList.contains("hidden")) {
      const muted = AudioFX.toggleMute();
      muteBtn.textContent = muted ? "🔇" : "🔊";
      return;
    }

    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Slash"].includes(e.code)
    ) {
      e.preventDefault();
    }
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  window.addEventListener("blur", () => {
    keys.clear();
  });

  function readP1Input() {
    const singleKeyboard = activeMode !== "local2p";
    return {
      left: keys.has("KeyA") || (singleKeyboard && keys.has("ArrowLeft")),
      right: keys.has("KeyD") || (singleKeyboard && keys.has("ArrowRight")),
      up: keys.has("KeyW") || (singleKeyboard && keys.has("ArrowUp")),
      down: keys.has("KeyS") || (singleKeyboard && keys.has("ArrowDown")),
      jump:
        keys.has("KeyW") ||
        keys.has("Space") ||
        (singleKeyboard && keys.has("ArrowUp")),
      light: keys.has("KeyJ") || (singleKeyboard && keys.has("KeyZ")),
      heavy: keys.has("KeyK") || (singleKeyboard && keys.has("KeyX")),
      dodge:
        keys.has("KeyL") ||
        keys.has("ShiftLeft") ||
        (singleKeyboard && keys.has("KeyC")),
      pickup: keys.has("KeyU") || keys.has("KeyE") || (singleKeyboard && keys.has("KeyV")),
    };
  }

  function readP2Input() {
    return {
      left: keys.has("ArrowLeft"),
      right: keys.has("ArrowRight"),
      up: keys.has("ArrowUp"),
      down: keys.has("ArrowDown"),
      jump: keys.has("ArrowUp") || keys.has("Numpad0") || keys.has("Enter"),
      light: keys.has("Comma") || keys.has("Numpad1"),
      heavy: keys.has("Period") || keys.has("Numpad2"),
      dodge: keys.has("Slash") || keys.has("ShiftRight") || keys.has("Numpad3"),
      pickup: keys.has("Semicolon") || keys.has("Quote") || keys.has("NumpadEnter"),
    };
  }

  // ---------------- Mode Tabs ----------------
  modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      modeTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      Object.values(tabBodies).forEach((b) => b.classList.remove("active"));
      tabBodies[tab.dataset.mode].classList.add("active");
    });
  });

  // ---------------- WebSocket Online Client ----------------
  function showOnlineError(msg) {
    onlineError.textContent = msg;
    onlineError.classList.remove("hidden");
  }

  function clearOnlineError() {
    onlineError.classList.add("hidden");
  }

  function connectAndSend(payload) {
    clearOnlineError();
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return;
    }

    if (window.location.protocol === "file:") {
      showOnlineError("Online mode requires running the Node server (node server.js) and opening http://localhost:3000.");
      return;
    }

    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${proto}//${window.location.host}`;
    ws = new WebSocket(url);

    ws.addEventListener("open", () => {
      ws.send(JSON.stringify(payload));
    });

    ws.addEventListener("message", (evt) => {
      let msg;
      try {
        msg = JSON.parse(evt.data);
      } catch (_) {
        return;
      }
      handleServerMessage(msg);
    });

    ws.addEventListener("error", () => {
      showOnlineError("Could not connect to server. Make sure `node server.js` is running.");
    });

    ws.addEventListener("close", () => {
      ws = null;
      if (activeMode === "online" && !arenaScreen.classList.contains("hidden")) {
        exitToMenu();
        showOnlineError("Disconnected from server.");
      }
    });
  }

  function handleServerMessage(msg) {
    if (msg.type === "welcome") {
      myClientId = msg.id;
    } else if (msg.type === "error") {
      showOnlineError(msg.message);
    } else if (msg.type === "room_state") {
      currentRoom = msg;
      renderLobby(msg);
      if (!msg.inGame && !arenaScreen.classList.contains("hidden")) {
        arenaScreen.classList.add("hidden");
        menuScreen.classList.remove("hidden");
        stopRenderLoop();
      }
    } else if (msg.type === "match_started") {
      activeMode = "online";
      enterArena(msg.stageId);
    } else if (msg.type === "snapshot") {
      applyNetworkSnapshot(msg);
    }
  }

  function renderLobby(room) {
    onlineEntry.classList.add("hidden");
    onlineLobby.classList.remove("hidden");
    lobbyRoomCode.textContent = room.code;

    const isHost = room.hostId === myClientId;
    lobbyStage.value = room.stageId;
    lobbyStocks.value = String(room.stocks);
    lobbyStage.disabled = !isHost;
    lobbyStocks.disabled = !isHost;

    const me = room.players.find((p) => p.id === myClientId);
    if (me) lobbyMyLegend.value = me.legend;

    hostBotControls.classList.toggle("hidden", !isHost);
    startOnlineBtn.classList.toggle("hidden", !isHost);
    waitingHostMsg.classList.toggle("hidden", isHost);

    const slotsHtml = [];
    for (let i = 0; i < 4; i++) {
      const p = room.players[i];
      if (!p) {
        slotsHtml.push(`<div class="roster-slot empty">Open Slot</div>`);
      } else {
        const leg = Engine.LEGENDS[p.legend] || Engine.LEGENDS.valkyr;
        const badge = p.id === room.hostId ? "HOST" : p.isBot ? "AI BOT" : "PLAYER";
        slotsHtml.push(`
          <div class="roster-slot" style="border-color:${leg.primary}55">
            <div class="roster-head">
              <span><span class="swatch" style="background:${leg.primary}"></span> ${escapeHtml(p.name)}</span>
              <span class="roster-tag">${badge}</span>
            </div>
            <span style="font-size:0.78rem;color:#94a3b8">${leg.name} • ${leg.title}</span>
          </div>
        `);
      }
    }
    lobbyRoster.innerHTML = slotsHtml.join("");
  }

  function applyNetworkSnapshot(snap) {
    if (!renderState) {
      renderState = snap;
    } else {
      // Store previous positions for light interpolation
      prevRenderFighters = new Map();
      for (const f of renderState.fighters) {
        prevRenderFighters.set(f.id, { x: f.x, y: f.y, time: performance.now() });
      }
      renderState = snap;
    }

    if (snap.events && snap.events.length > 0) {
      processGameEvents(snap.events, snap.fighters);
    }
  }

  // ---------------- Lobby Button Handlers ----------------
  createRoomBtn.addEventListener("click", () => {
    connectAndSend({
      type: "create_room",
      name: onlineNameInput.value,
      legend: onlineLegendSel.value,
      stageId: "skyhaven",
      stocks: 3,
    });
  });

  joinRoomBtn.addEventListener("click", () => {
    const code = joinCodeInput.value.trim().toUpperCase();
    if (code.length < 4) {
      showOnlineError("Enter a 4-character room code.");
      return;
    }
    connectAndSend({
      type: "join_room",
      code,
      name: onlineNameInput.value,
      legend: onlineLegendSel.value,
    });
  });

  copyCodeBtn.addEventListener("click", () => {
    if (!currentRoom) return;
    navigator.clipboard?.writeText(currentRoom.code).catch(() => {});
    copyCodeBtn.textContent = "COPIED";
    setTimeout(() => {
      copyCodeBtn.textContent = "COPY";
    }, 1200);
  });

  lobbyMyLegend.addEventListener("change", () => {
    connectAndSend({ type: "update_player", legend: lobbyMyLegend.value });
  });

  lobbyStage.addEventListener("change", () => {
    connectAndSend({ type: "update_room", stageId: lobbyStage.value });
  });

  lobbyStocks.addEventListener("change", () => {
    connectAndSend({ type: "update_room", stocks: Number(lobbyStocks.value) });
  });

  addBotBtn.addEventListener("click", () => connectAndSend({ type: "add_bot" }));
  removeBotBtn.addEventListener("click", () => connectAndSend({ type: "remove_bot" }));
  startOnlineBtn.addEventListener("click", () => connectAndSend({ type: "start_match" }));

  leaveRoomBtn.addEventListener("click", () => {
    if (ws) ws.close();
    currentRoom = null;
    onlineLobby.classList.add("hidden");
    onlineEntry.classList.remove("hidden");
  });

  // ---------------- Local & Bot Match Starters ----------------
  startLocalBtn.addEventListener("click", () => {
    activeMode = "local2p";
    localMatchConfig = {
      stageId: localStageSel.value,
      stocks: Number(localStocksSel.value) || 3,
      players: [
        {
          id: "p1",
          name: p1NameInput.value.trim() || "Player 1",
          legend: p1LegendSel.value,
          isBot: false,
        },
        {
          id: "p2",
          name: p2NameInput.value.trim() || "Player 2",
          legend: p2LegendSel.value,
          isBot: false,
        },
      ],
    };
    startLocalGame();
  });

  startBotBtn.addEventListener("click", () => {
    activeMode = "bot";
    const botTotal = Number(botCountSel.value) || 1;
    const legendKeys = Object.keys(Engine.LEGENDS).filter((id) => id !== botPlayerLegendSel.value);
    const players = [
      {
        id: "p1",
        name: "You",
        legend: botPlayerLegendSel.value,
        isBot: false,
      },
    ];
    for (let i = 0; i < botTotal; i++) {
      const legId = legendKeys[i % legendKeys.length];
      players.push({
        id: `bot-${i + 1}`,
        name: `Bot ${i + 1}`,
        legend: legId,
        isBot: true,
      });
    }
    localMatchConfig = {
      stageId: botStageSel.value,
      stocks: Number(botStocksSel.value) || 3,
      players,
    };
    startLocalGame();
  });

  function startLocalGame() {
    localState = Engine.createGameState(localMatchConfig);
    renderState = localState;
    enterArena(localMatchConfig.stageId);
  }

  function enterArena(stageId) {
    resultsShown = false;
    resultsOverlay.classList.add("hidden");
    particles.length = 0;
    koBeams.length = 0;
    cam.x = 0;
    cam.y = -20;
    cam.zoom = 0.85;
    cam.shake = 0;

    const st = Engine.STAGES[stageId] || Engine.STAGES.skyhaven;
    hudStageBadge.textContent =
      activeMode === "online" && currentRoom
        ? `${st.name} • ROOM ${currentRoom.code}`
        : st.name;

    if (activeMode === "local2p") {
      controlsStrip.innerHTML = `
        <span><strong>P1:</strong> <kbd>WASD</kbd> Move/Jump • <kbd>J</kbd> Light • <kbd>K</kbd> Heavy • <kbd>L</kbd> Dodge • <kbd>U</kbd> Throw</span>
        <span><strong>P2:</strong> <kbd>Arrows</kbd> Move/Jump • <kbd>,</kbd> Light • <kbd>.</kbd> Heavy • <kbd>/</kbd> Dodge • <kbd>;</kbd> Throw</span>
      `;
    } else {
      controlsStrip.innerHTML = `
        <span><strong>Move:</strong> <kbd>A</kbd><kbd>D</kbd></span>
        <span><strong>Jump (3x):</strong> <kbd>W</kbd> / <kbd>Space</kbd></span>
        <span><strong>Drop/Fastfall:</strong> <kbd>S</kbd></span>
        <span><strong>Light:</strong> <kbd>J</kbd></span>
        <span><strong>Heavy / Recovery:</strong> <kbd>K</kbd></span>
        <span><strong>Dodge:</strong> <kbd>L</kbd></span>
        <span><strong>Pickup / Throw:</strong> <kbd>U</kbd> / <kbd>E</kbd></span>
      `;
    }

    menuScreen.classList.add("hidden");
    arenaScreen.classList.remove("hidden");
    resizeCanvas();
    startRenderLoop();
  }

  function exitToMenu() {
    stopRenderLoop();
    arenaScreen.classList.add("hidden");
    menuScreen.classList.remove("hidden");
    localState = null;
    renderState = null;
    if (activeMode === "online" && ws) {
      ws.close();
      currentRoom = null;
      onlineLobby.classList.add("hidden");
      onlineEntry.classList.remove("hidden");
    }
  }

  exitMatchBtn.addEventListener("click", exitToMenu);
  backMenuBtn.addEventListener("click", () => {
    if (activeMode === "online" && currentRoom && currentRoom.hostId === myClientId) {
      connectAndSend({ type: "return_lobby" });
    } else {
      exitToMenu();
    }
  });

  rematchBtn.addEventListener("click", () => {
    if (activeMode === "online") {
      if (currentRoom && currentRoom.hostId === myClientId) {
        connectAndSend({ type: "start_match" });
      }
    } else if (localMatchConfig) {
      startLocalGame();
    }
  });

  muteBtn.addEventListener("click", () => {
    const muted = AudioFX.toggleMute();
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });

  // ---------------- Canvas Sizing & Main Loop ----------------
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(240, Math.floor(rect.height * dpr));
  }
  window.addEventListener("resize", resizeCanvas);

  function startRenderLoop() {
    stopRenderLoop();
    lastFrameTime = performance.now();
    accumulator = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stopRenderLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  let netSendCounter = 0;

  function loop(now) {
    const elapsed = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (activeMode === "online") {
      netSendCounter++;
      if (ws && ws.readyState === WebSocket.OPEN && netSendCounter % 2 === 0) {
        ws.send(JSON.stringify({ type: "input", input: readP1Input() }));
      }
    } else if (localState) {
      accumulator += elapsed;
      while (accumulator >= Engine.DT) {
        const p1 = localState.fighters[0];
        if (p1 && !p1.isBot) p1.input = readP1Input();
        if (activeMode === "local2p" && localState.fighters[1]) {
          localState.fighters[1].input = readP2Input();
        }
        Engine.stepGame(localState);
        if (localState.events.length > 0) {
          processGameEvents(localState.events, localState.fighters);
        }
        accumulator -= Engine.DT;
      }
      renderState = localState;
    }

    updateVfx(elapsed);
    if (renderState) {
      updateCamera(renderState, elapsed);
      drawScene(renderState);
      updateHud(renderState);
      if (renderState.matchOver && !resultsShown) {
        showResults(renderState);
      }
    }

    rafId = requestAnimationFrame(loop);
  }

  // ---------------- VFX & Audio Event Handling ----------------
  function spawnParticles(x, y, color, count, speed = 280) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.3 + Math.random() * 0.85);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2 + Math.random() * 4,
        color,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
      });
    }
  }

  function processGameEvents(events, fighters) {
    for (const ev of events) {
      if (ev.type === "jump") {
        AudioFX.jump();
        spawnParticles(ev.x, ev.y, "#cbd5e1", 6, 120);
      } else if (ev.type === "dodge") {
        AudioFX.dodge();
        spawnParticles(ev.x, ev.y, ev.color || "#38bdf8", 10, 180);
      } else if (ev.type === "pickup") {
        AudioFX.pickup();
        spawnParticles(ev.x, ev.y, "#fde047", 14, 220);
      } else if (ev.type === "throw") {
        AudioFX.throwWeapon();
      } else if (ev.type === "hit") {
        AudioFX.hit();
        cam.shake = Math.max(cam.shake, 7);
        spawnParticles(ev.x, ev.y, ev.color || "#ffffff", 14, 340);
      } else if (ev.type === "heavyHit") {
        AudioFX.heavyHit();
        cam.shake = Math.max(cam.shake, 16);
        spawnParticles(ev.x, ev.y, "#fbbf24", 24, 520);
      } else if (ev.type === "ko") {
        AudioFX.ko();
        cam.shake = Math.max(cam.shake, 24);
        const angle = Math.atan2(-ev.y, -ev.x);
        koBeams.push({
          x: ev.x,
          y: ev.y,
          angle,
          color: ev.color || "#f43f5e",
          life: 0.65,
          maxLife: 0.65,
        });
        spawnParticles(ev.x, ev.y, ev.color || "#f43f5e", 34, 620);
      } else if (ev.type === "matchOver") {
        AudioFX.victory();
      }
    }
  }

  function updateVfx(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = koBeams.length - 1; i >= 0; i--) {
      koBeams[i].life -= dt;
      if (koBeams[i].life <= 0) koBeams.splice(i, 1);
    }
    cam.shake = Math.max(0, cam.shake - 45 * dt);
  }

  function updateCamera(state, dt) {
    const active = state.fighters.filter((f) => !f.eliminated && f.respawnTimer <= 0);
    let minX = -260;
    let maxX = 260;
    let minY = -140;
    let maxY = 170;

    if (active.length > 0) {
      for (const f of active) {
        minX = Math.min(minX, f.x - 160);
        maxX = Math.max(maxX, f.x + 160);
        minY = Math.min(minY, f.y - 140);
        maxY = Math.max(maxY, f.y + 150);
      }
    }

    const targetX = Math.max(-220, Math.min(220, (minX + maxX) * 0.5));
    const targetY = Math.max(-120, Math.min(100, (minY + maxY) * 0.5));
    const spanX = maxX - minX;
    const spanY = maxY - minY;

    const zoomX = canvas.width / Math.max(680, spanX);
    const zoomY = canvas.height / Math.max(460, spanY);
    const targetZoom = Math.max(0.55, Math.min(1.22, Math.min(zoomX, zoomY)));

    const lerp = Math.min(1, dt * 6.5);
    cam.x += (targetX - cam.x) * lerp;
    cam.y += (targetY - cam.y) * lerp;
    cam.zoom += (targetZoom - cam.zoom) * lerp;
  }

  // ---------------- HUD & Results ----------------
  function damageColor(dmg) {
    if (dmg < 45) return "#f8fafc";
    if (dmg < 90) return "#fde047";
    if (dmg < 140) return "#fb923c";
    return "#f43f5e";
  }

  function updateHud(state) {
    fighterHudCards.innerHTML = state.fighters
      .map((f) => {
        const leg = Engine.LEGENDS[f.legendId] || Engine.LEGENDS.valkyr;
        const wDef = Engine.WEAPONS[f.weapon] || Engine.WEAPONS.unarmed;
        const pips = [];
        for (let i = 0; i < (state.stocks || 3); i++) {
          const alivePip = i < f.stocks;
          pips.push(
            `<span class="stock-pip" style="background:${alivePip ? leg.primary : "rgba(148,163,184,0.2)"}"></span>`
          );
        }
        const isMe = activeMode === "online" && f.id === myClientId;
        return `
          <div class="hud-card ${f.eliminated ? "eliminated" : ""}" style="border-color:${leg.primary}55">
            <div class="hud-left">
              <div class="hud-name">
                <span class="swatch" style="background:${leg.primary}"></span>
                ${escapeHtml(f.name)}${isMe ? " (YOU)" : ""}
              </div>
              <div class="stocks-row">${pips.join("")}</div>
              <div class="hud-weapon" style="color:${wDef.color}">${wDef.label.toUpperCase()}</div>
            </div>
            <div class="hud-damage" style="color:${damageColor(f.damage)}">${f.damage}%</div>
          </div>
        `;
      })
      .join("");
  }

  function showResults(state) {
    resultsShown = true;
    const winner = state.fighters.find((f) => f.id === state.winnerId);
    winnerHeadline.textContent = winner ? `${winner.name.toUpperCase()} WINS!` : "DRAW MATCH!";

    const sorted = [...state.fighters].sort((a, b) => b.stocks - a.stocks || b.kos - a.kos || b.damageDealt - a.damageDealt);
    resultsTable.innerHTML = sorted
      .map((f, idx) => {
        const leg = Engine.LEGENDS[f.legendId] || Engine.LEGENDS.valkyr;
        return `
          <div class="result-row" style="border-left:4px solid ${leg.primary}">
            <span>#${idx + 1} ${escapeHtml(f.name)}</span>
            <span>${f.kos} KOs</span>
            <span>${f.deaths} Falls</span>
            <span>${f.damageDealt} DMG</span>
          </div>
        `;
      })
      .join("");

    const canRematch = activeMode !== "online" || (currentRoom && currentRoom.hostId === myClientId);
    rematchBtn.classList.toggle("hidden", !canRematch);
    backMenuBtn.textContent = activeMode === "online" && canRematch ? "LOBBY" : "MENU";
    resultsOverlay.classList.remove("hidden");
  }

  // ---------------- Canvas Renderer ----------------
  function drawScene(state) {
    const w = canvas.width;
    const h = canvas.height;
    const stage = Engine.STAGES[state.stageId] || Engine.STAGES.skyhaven;

    // Background Gradient per Stage Theme
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (stage.theme === "forge") {
      grad.addColorStop(0, "#14091a");
      grad.addColorStop(1, "#2a0e12");
    } else if (stage.theme === "twilight") {
      grad.addColorStop(0, "#090d24");
      grad.addColorStop(1, "#1e1b4b");
    } else {
      grad.addColorStop(0, "#050b1c");
      grad.addColorStop(1, "#0f2147");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Parallax Stars / Embers
    ctx.save();
    for (const s of bgStars) {
      const sx = ((s.x - cam.x * 0.18 + 2400) % 2400) * (w / 1600);
      const sy = ((s.y - cam.y * 0.18 + 1400) % 1400) * (h / 950);
      ctx.fillStyle = stage.theme === "forge" ? `rgba(251, 146, 60, ${s.a})` : `rgba(186, 230, 253, ${s.a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Camera Transform
    ctx.save();
    const sx = (Math.random() - 0.5) * cam.shake;
    const sy = (Math.random() - 0.5) * cam.shake;
    ctx.translate(w * 0.5 + sx, h * 0.5 + sy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // Subtle Blast Zone Boundary
    const wb = Engine.WORLD_BOUNDS;
    ctx.strokeStyle = "rgba(244, 63, 94, 0.22)";
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 14]);
    ctx.strokeRect(wb.left, wb.top, wb.right - wb.left, wb.bottom - wb.top);
    ctx.setLineDash([]);

    // Draw Stage Platforms
    for (const p of stage.platforms) {
      if (p.solid) {
        const pg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
        pg.addColorStop(0, "#334155");
        pg.addColorStop(0.22, "#1e293b");
        pg.addColorStop(1, "#0b1120");
        ctx.fillStyle = pg;
        roundRect(ctx, p.x, p.y, p.w, p.h, 8);
        ctx.fill();

        // Glowing top deck edge
        ctx.fillStyle = stage.theme === "forge" ? "#fb923c" : "#38bdf8";
        ctx.fillRect(p.x + 6, p.y, p.w - 12, 5);
      } else {
        // Soft one-way energy platform
        ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
        roundRect(ctx, p.x, p.y, p.w, p.h, 6);
        ctx.fill();
        ctx.strokeStyle = "rgba(125, 211, 252, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x + 6, p.y + 2);
        ctx.lineTo(p.x + p.w - 6, p.y + 2);
        ctx.stroke();
      }
    }

    // Draw Weapon Drops
    const nowSec = performance.now() * 0.001;
    for (const drop of state.weaponDrops) {
      const wDef = Engine.WEAPONS[drop.weapon] || Engine.WEAPONS.sword;
      const bob = Math.sin(nowSec * 4 + drop.id) * 4;
      ctx.save();
      ctx.translate(drop.x, drop.y + bob);
      ctx.fillStyle = wDef.color + "33";
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = wDef.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();
      drawWeaponGlyph(ctx, drop.weapon, wDef.color, 0.85);
      ctx.restore();
    }

    // Draw Thrown Weapons
    for (const tw of state.thrownWeapons) {
      const wDef = Engine.WEAPONS[tw.weapon] || Engine.WEAPONS.sword;
      ctx.save();
      ctx.translate(tw.x, tw.y);
      ctx.rotate(tw.rot);
      drawWeaponGlyph(ctx, tw.weapon, wDef.color, 1.1);
      ctx.restore();
    }

    // Draw Fighters
    for (const f of state.fighters) {
      if (f.eliminated || f.respawnTimer > 0) continue;
      drawFighter(ctx, f, nowSec);
    }

    // Draw KO Blast Beams
    for (const b of koBeams) {
      const alpha = b.life / b.maxLife;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      const beamG = ctx.createLinearGradient(0, 0, 520, 0);
      beamG.addColorStop(0, b.color);
      beamG.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(0, -14 * alpha);
      ctx.lineTo(540, -90 * alpha);
      ctx.lineTo(540, 90 * alpha);
      ctx.lineTo(0, 14 * alpha);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Draw Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Off-screen Pointers
    drawOffscreenIndicators(state);

    // Countdown Overlay
    if (state.countdown > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(4, 7, 19, 0.35)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = `900 ${Math.round(h * 0.14)}px "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fde047";
      ctx.shadowColor = "rgba(251, 191, 36, 0.7)";
      ctx.shadowBlur = 24;
      const label = state.countdown > 0.45 ? Math.ceil(state.countdown) : "BRAWL!";
      ctx.fillText(String(label), w * 0.5, h * 0.45);
      ctx.restore();
    }
  }

  function drawFighter(ctx, f, nowSec) {
    const leg = Engine.LEGENDS[f.legendId] || Engine.LEGENDS.valkyr;
    const wDef = Engine.WEAPONS[f.weapon] || Engine.WEAPONS.unarmed;

    // Slight interpolation in online mode
    let drawX = f.x;
    let drawY = f.y;
    if (activeMode === "online" && prevRenderFighters.has(f.id)) {
      const prev = prevRenderFighters.get(f.id);
      const t = Math.min(1, (performance.now() - prev.time) / 34);
      drawX = prev.x + (f.x - prev.x) * t;
      drawY = prev.y + (f.y - prev.y) * t;
    }

    ctx.save();
    ctx.translate(drawX, drawY);

    if (f.invulnTimer > 0 && Math.floor(nowSec * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Dodge aura
    if (f.dodgeTimer > 0) {
      ctx.strokeStyle = leg.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Respawn platform
    if (f.invulnTimer > 1.2 && f.y < -140) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.4)";
      roundRect(ctx, -32, 28, 64, 8, 4);
      ctx.fill();
    }

    // Nameplate above head
    ctx.font = '700 12px "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = f.id === myClientId || f.slot === 0 ? "#fde047" : "#e2e8f0";
    ctx.fillText(f.name, 0, -40);

    // Facing flip for character body & weapon
    ctx.save();
    ctx.scale(f.facing, 1);

    const runBob = f.grounded && Math.abs(f.vx) > 40 ? Math.sin(nowSec * 22) * 3 : 0;
    const lean = Math.max(-0.18, Math.min(0.18, (f.vx * f.facing) / 1800));
    ctx.rotate(lean);

    // Legs
    const legStride = f.grounded && Math.abs(f.vx) > 40 ? Math.sin(nowSec * 22) * 8 : 0;
    ctx.strokeStyle = f.flashTimer > 0 ? "#ffffff" : leg.accent;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-8 + legStride, 26);
    ctx.moveTo(6, 12);
    ctx.lineTo(8 - legStride, 26);
    ctx.stroke();

    // Torso Armor
    ctx.fillStyle = f.flashTimer > 0 ? "#ffffff" : leg.primary;
    roundRect(ctx, -14, -8 + runBob * 0.4, 28, 24, 7);
    ctx.fill();

    // Head / Helmet
    ctx.fillStyle = f.flashTimer > 0 ? "#ffffff" : leg.secondary;
    ctx.beginPath();
    ctx.arc(0, -18 + runBob * 0.5, 13, 0, Math.PI * 2);
    ctx.fill();

    // Visor
    ctx.fillStyle = "#0f172a";
    roundRect(ctx, 1, -22 + runBob * 0.5, 11, 7, 3);
    ctx.fill();
    ctx.fillStyle = leg.primary;
    ctx.fillRect(4, -20 + runBob * 0.5, 6, 3);

    // Weapon in hand
    if (f.weapon !== "unarmed") {
      ctx.save();
      ctx.translate(14, 2);
      ctx.rotate(f.attack ? 0.55 : -0.35);
      drawWeaponGlyph(ctx, f.weapon, wDef.color, 1);
      ctx.restore();
    }

    // Active Attack Slash Effect
    if (f.attack) {
      const m = (Engine.WEAPONS[f.weapon] || Engine.WEAPONS.unarmed).moves[f.attack.moveName];
      if (m) {
        const activeNow = f.attack.elapsed >= m.startup * 0.85;
        ctx.fillStyle = m.heavy ? `${leg.primary}55` : `${wDef.color}44`;
        ctx.strokeStyle = m.heavy ? leg.secondary : wDef.color;
        ctx.lineWidth = m.heavy ? 4 : 2.5;
        if (activeNow) {
          roundRect(ctx, m.ox - m.rw * 0.5, m.oy - m.rh * 0.5, m.rw, m.rh, 12);
          ctx.fill();
          ctx.stroke();
        } else {
          // Startup windup ring
          ctx.beginPath();
          ctx.arc(10, 0, 16, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
    ctx.restore();
  }

  function drawWeaponGlyph(ctx, weapon, color, scale = 1) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = "round";
    if (weapon === "sword") {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(0, -18);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, 1);
      ctx.lineTo(6, 1);
      ctx.stroke();
    } else if (weapon === "hammer") {
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -10);
      ctx.stroke();
      roundRect(ctx, -10, -18, 20, 10, 3);
      ctx.fill();
    } else if (weapon === "spear") {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5, -12);
      ctx.lineTo(0, -23);
      ctx.lineTo(5, -12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOffscreenIndicators(state) {
    const w = canvas.width;
    const h = canvas.height;
    for (const f of state.fighters) {
      if (f.eliminated || f.respawnTimer > 0) continue;
      const sx = (f.x - cam.x) * cam.zoom + w * 0.5;
      const sy = (f.y - cam.y) * cam.zoom + h * 0.5;
      if (sx >= 16 && sx <= w - 16 && sy >= 16 && sy <= h - 16) continue;

      const ix = Math.max(30, Math.min(w - 30, sx));
      const iy = Math.max(30, Math.min(h - 30, sy));
      const leg = Engine.LEGENDS[f.legendId] || Engine.LEGENDS.valkyr;

      ctx.save();
      ctx.translate(ix, iy);
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = leg.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = damageColor(f.damage);
      ctx.font = '800 11px "Segoe UI", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${f.damage}%`, 0, 0);
      ctx.restore();
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  populateSelectors();
})();
