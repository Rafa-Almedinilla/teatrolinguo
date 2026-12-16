(function (root) {
  "use strict";

  const U = () => root.AppUtils;
  const S = () => root.AppStorage;
  const SP = () => root.AppSpeech;
  const P = () => root.AppParser;
  const E = () => root.AppExercises;
  const V = () => root.AppViews;

  const SAMPLE_SCRIPT_TEXT = `# OBRA: LA CITA PERFECTA
# COMPAÑÍA: Ejemplo Teatro Universal

## ESCENA: EL CAFÉ
• ELENA: ACTRIZ 1
• CARLOS: ACTOR 2

(Suena música suave de cafetería. Elena mira el reloj nerviosa.)

ELENA: Llevas veinte minutos de retraso, Carlos. Pensé que no venías.

CARLOS: (Sin aliento) Perdona, se ha estropeado el autobús y he venido corriendo desde la plaza.

ELENA: ¿Corriendo? Pues ni siquiera estás despeinado.

CARLOS: Es que llevo gomina de titanio. Bueno, ¿pedimos algo o seguimos discutiendo?`;

  const app = {
    view: "path", // 'path' | 'rehearse' | 'echo' | 'modes' | 'script'
    data: null,
    script: null,
    rawItems: [],
    allItems: [],
    isSpeaking: false,
    showHeatmap: true,

    rehearse: {
      beatFilter: "ALL",
      order: "seq", // 'seq' | 'rand'
      onlyDoubts: false,
      index: 0,
      revealLevel: 0, // 0 hidden, 1 initials, 2 half, 3 full, 4 sentence-by-sentence
      sentenceRevealCount: 1,
      showPrevContext: false,
      shuffledIds: null,
      isListening: false,
      voiceTranscript: "",
      voiceEval: null,
      handsFreeActive: false,
      handsFreeStatus: "",
      handsFreeCountdown: 0,
      handsFreeToken: 0,
      handsFreeTimer: null
    },

    echo: {
      active: false,
      beatFilter: "ALL",
      onlyDoubts: false,
      index: 0,
      pattern: "cue-pause-reply",
      repeats: 1,
      loopSingle: false,
      pauseSec: 5,
      rate: 1.0,
      hideText: false,
      peekCurrent: false,
      phase: "idle",
      repeatNum: 1,
      countdown: 0
    },

    modesConfig: {
      beatFilter: "ALL",
      clozeDifficulty: "medium"
    },

    libreto: {
      subView: "scene", // 'scene' | 'role'
      sceneId: null,
      search: "",
      hideMine: false,
      onlyDoubts: false,
      peekedIds: new Set(),
      muteMineAudio: true,
      isPlayingScene: false,
      playingTurnId: null,
      countdown: 0,
      roleShowCues: true,
      roleInitialsMode: false,
      roleShowExcluded: false
    },

    session: null,
    _speedTimer: null,

    scriptsModal: {
      open: false,
      editingScriptId: null,
      titleInput: "",
      rawText: "",
      preview: null,
      error: ""
    },

    settingsModal: {
      open: false
    },

    getSelectedCharIds() {
      const my = this.script.myCharacters || [];
      if (this.data.activeCharacterFilter === "ALL_MINE" || this.data.activeCharacterFilter === "ALL") {
        return my.length > 0 ? my : this.script.characters.map(c => c.id);
      }
      if (my.includes(this.data.activeCharacterFilter)) {
        return [this.data.activeCharacterFilter];
      }
      return my.length > 0 ? my : this.script.characters.map(c => c.id);
    },

    refreshScriptData() {
      this.data = S().getData();
      this.script = S().getActiveScript();
      this.rawItems = E().buildCueItems(this.script, this.getSelectedCharIds());
      const excluded = S().getExcludedIds(this.script.id);
      this.allItems = E().filterActiveItems(this.rawItems, excluded);

      // Sincronizar preferencias de Echo con ajustes guardados la primera vez
      if (!this._echoPrefsSynced) {
        this.echo.pattern = this.data.settings.echoPattern || "cue-pause-reply";
        this.echo.repeats = Number(this.data.settings.echoRepeats) || 1;
        this.echo.pauseSec = Number(this.data.settings.echoPauseSec) || 5;
        this.echo.hideText = Boolean(this.data.settings.echoHideText);
        this.echo.rate = Number(this.data.settings.speechRate) || 1.0;
        this._echoPrefsSynced = true;
      }

      if (!this.libreto.sceneId || !this.script.scenes.some(s => s.id === this.libreto.sceneId)) {
        this.libreto.sceneId = this.script.scenes[0] ? this.script.scenes[0].id : null;
      }
    },

    getRehearseDeck() {
      let items = [...this.allItems];
      if (this.rehearse.beatFilter !== "ALL") {
        items = items.filter(it => it.beatId === this.rehearse.beatFilter);
      }
      if (this.rehearse.onlyDoubts) {
        items = items.filter(it => S().getLineProgress(this.script.id, it.id).doubt);
      }
      if (this.rehearse.order === "rand") {
        if (!this.rehearse.shuffledIds || this.rehearse.shuffledIds.length !== items.length) {
          this.rehearse.shuffledIds = U().shuffleArray(items.map(i => i.id));
        }
        const byId = new Map(items.map(i => [i.id, i]));
        const ordered = this.rehearse.shuffledIds.map(id => byId.get(id)).filter(Boolean);
        return ordered.length === items.length ? ordered : items;
      }
      return items;
    },

    getEchoDeck() {
      let items = [...this.allItems];
      if (this.echo.beatFilter !== "ALL") {
        items = items.filter(it => it.beatId === this.echo.beatFilter);
      }
      if (this.echo.onlyDoubts) {
        items = items.filter(it => S().getLineProgress(this.script.id, it.id).doubt);
      }
      return items;
    },

    getModesScopeItems() {
      let items = [...this.allItems];
      const f = this.modesConfig.beatFilter;
      if (f === "DOUBTS") {
        items = items.filter(it => S().getLineProgress(this.script.id, it.id).doubt);
      } else if (f === "WEAK") {
        items = items
          .slice()
          .sort(
            (a, b) =>
              S().getLineProgress(this.script.id, a.id).mastery -
              S().getLineProgress(this.script.id, b.id).mastery
          )
          .slice(0, Math.min(12, items.length));
      } else if (f === "DUE") {
        const now = Date.now();
        items = items.filter(it => S().isDueForReview(S().getLineProgress(this.script.id, it.id), now));
      } else if (f !== "ALL") {
        items = items.filter(it => it.beatId === f);
      }
      return items;
    }
  };

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(app._toastTimer);
    app._toastTimer = setTimeout(() => {
      el.classList.remove("show");
    }, 2600);
  }

  function applyThemeAndFont() {
    const s = app.data.settings;
    document.documentElement.setAttribute("data-theme", s.theme || "dark");
    document.documentElement.style.setProperty("--font-scale", s.fontScale || 1);
  }

  function updateAudioStopBar(active, label) {
    app.isSpeaking = active;
    const bar = document.getElementById("audioStopBar");
    const lbl = document.getElementById("audioStopLabel");
    const hdrBtn = document.getElementById("headerStopAudioBtn");

    if (bar && lbl) {
      if (active) {
        lbl.textContent = label || "Reproduciendo audio...";
        bar.classList.remove("hidden");
      } else {
        bar.classList.add("hidden");
      }
    }
    if (hdrBtn) {
      hdrBtn.classList.toggle("hidden", !active);
    }
  }

  function renderHeader() {
    document.getElementById("headerScriptTitle").textContent = app.script.title;
    document.getElementById("headerScriptSub").textContent = app.script.subtitle || "";
    document.getElementById("headerStreak").textContent = app.data.profile.streakDays || 0;
    document.getElementById("headerXp").textContent = app.data.profile.xp || 0;

    const navView = app.view === "echo" ? "modes" : app.view;
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.nav === navView);
    });
  }

  function renderMain() {
    app.refreshScriptData();
    applyThemeAndFont();
    renderHeader();

    document.getElementById("characterBar").innerHTML = V().renderCharacterBar(app);

    const container = document.getElementById("mainView");
    if (app.view === "path") {
      container.innerHTML = V().renderPathView(app);
    } else if (app.view === "rehearse") {
      container.innerHTML = V().renderRehearseView(app);
    } else if (app.view === "echo") {
      container.innerHTML = V().renderEchoView(app);
    } else if (app.view === "modes") {
      container.innerHTML = V().renderModesView(app);
    } else {
      container.innerHTML = V().renderScriptView(app);
    }
  }

  function renderSession() {
    const overlay = document.getElementById("sessionOverlay");
    if (!app.session) {
      overlay.classList.add("hidden");
      overlay.innerHTML = "";
      return;
    }
    overlay.classList.remove("hidden");
    overlay.innerHTML = V().renderSessionOverlay(app);

    const flInput = document.getElementById("flInput");
    if (flInput && !app.session.checked) {
      setTimeout(() => flInput.focus(), 10);
    }
  }

  function renderModals() {
    const sm = document.getElementById("scriptsModal");
    if (app.scriptsModal.open) {
      sm.classList.remove("hidden");
      sm.innerHTML = V().renderScriptsModal(app);
    } else {
      sm.classList.add("hidden");
      sm.innerHTML = "";
    }

    const st = document.getElementById("settingsModal");
    if (app.settingsModal.open) {
      st.classList.remove("hidden");
      st.innerHTML = V().renderSettingsModal(app);
    } else {
      st.classList.add("hidden");
      st.innerHTML = "";
    }
  }

  // ================= AUDIO HELPERS =================
  function speakItemCue(item) {
    if (!item) return;
    const meta = E().getCharMeta(app.script, item.cueSpeaker);
    SP().speak(item.cue, {
      speakerId: item.cueSpeaker,
      characterMeta: meta,
      settings: app.data.settings,
      readStageDirs: app.data.settings.readStageDirs,
      rate: app.data.settings.speechRate,
      statusLabel: `Pie de ${item.cueSpeaker}`,
      onEmpty: msg => showToast(msg)
    });
  }

  function speakItemReply(item) {
    if (!item) return;
    const meta = E().getCharMeta(app.script, item.character);
    SP().speak(item.reply, {
      speakerId: item.character,
      characterMeta: meta,
      settings: app.data.settings,
      readStageDirs: app.data.settings.readStageDirs,
      rate: app.data.settings.speechRate,
      statusLabel: `${item.characterName} #${item.num}`,
      onEmpty: msg => showToast(msg)
    });
  }

  function stopHandsFree() {
    app.rehearse.handsFreeActive = false;
    app.rehearse.handsFreeCountdown = 0;
    app.rehearse.handsFreeStatus = "";
    app.rehearse.handsFreeToken++;
    if (app.rehearse.handsFreeTimer) {
      clearInterval(app.rehearse.handsFreeTimer);
      app.rehearse.handsFreeTimer = null;
    }
  }

  function stopEchoLoop() {
    app.echo.active = false;
    app.echo.phase = "idle";
    app.echo.countdown = 0;
  }

  function stopLibretoAudio() {
    app.libreto.isPlayingScene = false;
    app.libreto.playingTurnId = null;
    app.libreto.countdown = 0;
  }

  function stopAllAudio() {
    stopHandsFree();
    stopEchoLoop();
    stopLibretoAudio();
    SP().stop();
    SP().stopListening();
    app.rehearse.isListening = false;
  }

  function runHandsFreeStep() {
    if (!app.rehearse.handsFreeActive) return;
    const token = app.rehearse.handsFreeToken;
    const deck = app.getRehearseDeck();
    if (deck.length === 0) {
      stopAllAudio();
      renderMain();
      return;
    }
    const idx = Math.min(app.rehearse.index, deck.length - 1);
    const item = deck[idx];

    app.rehearse.revealLevel = 0;
    app.rehearse.handsFreeStatus = `Escuchando pie de ${item.cueSpeaker}...`;
    app.rehearse.handsFreeCountdown = 0;
    renderMain();

    const meta = E().getCharMeta(app.script, item.cueSpeaker);
    SP().speak(item.cue, {
      speakerId: item.cueSpeaker,
      characterMeta: meta,
      settings: app.data.settings,
      readStageDirs: app.data.settings.readStageDirs,
      rate: app.data.settings.speechRate,
      keepStatusOnEnd: true,
      statusLabel: `Manos Libres · ${item.cueSpeaker}`,
      onEnd: () => {
        if (!app.rehearse.handsFreeActive || token !== app.rehearse.handsFreeToken) return;
        const words = item.cleanReply.split(/\s+/).filter(Boolean).length;
        const base = Number(app.data.settings.handsFreeDelay) || 6;
        let remaining = Math.max(3, Math.min(20, Math.round(base + words * 0.25)));
        app.rehearse.handsFreeStatus = `¡Tu turno (${item.characterName})! Di tu réplica en voz alta`;
        app.rehearse.handsFreeCountdown = remaining;
        updateAudioStopBar(true, `Manos Libres · Tu turno (${remaining}s)`);
        renderMain();

        app.rehearse.handsFreeTimer = setInterval(() => {
          if (!app.rehearse.handsFreeActive || token !== app.rehearse.handsFreeToken) {
            clearInterval(app.rehearse.handsFreeTimer);
            return;
          }
          remaining--;
          app.rehearse.handsFreeCountdown = remaining;
          updateAudioStopBar(true, `Manos Libres · Tu turno (${Math.max(0, remaining)}s)`);
          if (remaining <= 0) {
            clearInterval(app.rehearse.handsFreeTimer);
            app.rehearse.handsFreeTimer = null;
            app.rehearse.revealLevel = 3;
            app.rehearse.handsFreeStatus = "Comprobando réplica...";
            renderMain();

            setTimeout(() => {
              if (!app.rehearse.handsFreeActive || token !== app.rehearse.handsFreeToken) return;
              if (app.rehearse.index < deck.length - 1) {
                app.rehearse.index++;
                runHandsFreeStep();
              } else {
                stopAllAudio();
                showToast("🎧 Ronda Manos Libres completada");
                renderMain();
              }
            }, 2200);
          } else {
            renderMain();
          }
        }, 1000);
      }
    });
  }

  function startEchoLoop() {
    const deck = app.getEchoDeck();
    if (deck.length === 0) {
      showToast("No hay frases activas para reproducir");
      return;
    }
    stopAllAudio();
    app.echo.active = true;
    app.echo.peekCurrent = false;

    SP().speakEchoLoop(deck, {
      startIndex: Math.min(app.echo.index, deck.length - 1),
      pattern: app.echo.pattern,
      repeatsPerLine: app.echo.repeats,
      loopSingle: app.echo.loopSingle,
      pauseSec: app.echo.pauseSec,
      rate: app.echo.rate,
      settings: app.data.settings,
      getCharacterMeta: spk => E().getCharMeta(app.script, spk),
      onPhase: info => {
        app.echo.index = info.itemIndex;
        app.echo.repeatNum = info.repeatNum;
        app.echo.phase = info.phase;
        app.echo.countdown = info.countdown;
        if (app.view === "echo") renderMain();
      },
      onComplete: () => {
        stopEchoLoop();
        showToast("🔁 Sesión de Escuchar y Repetir completada");
        if (app.view === "echo") renderMain();
      }
    });
  }

  function startLibretoAudio() {
    const scene = app.script.scenes.find(s => s.id === app.libreto.sceneId) || app.script.scenes[0];
    if (!scene) return;
    stopAllAudio();

    const mySet = new Set(app.script.myCharacters || []);
    const turns = scene.turns.map(t => ({
      id: t.id,
      speakerId: t.speaker,
      characterMeta: E().getCharMeta(app.script, t.speaker),
      text: t.text,
      isMine: t.type === "line" && mySet.has(t.speaker)
    }));

    app.libreto.isPlayingScene = true;
    renderMain();

    SP().speakSequence(turns, {
      settings: app.data.settings,
      muteMine: app.libreto.muteMineAudio,
      onTurnStart: turn => {
        app.libreto.playingTurnId = turn.id;
        app.libreto.countdown = 0;
        renderMain();
      },
      onCountdownTick: remaining => {
        app.libreto.countdown = remaining;
        renderMain();
      },
      onComplete: () => {
        stopLibretoAudio();
        showToast("🎬 Escena completa reproducida");
        renderMain();
      }
    });
  }

  // ================= SESIÓN DUOLINGO =================
  function stopSpeedTimer() {
    if (app._speedTimer) {
      clearInterval(app._speedTimer);
      app._speedTimer = null;
    }
  }

  function initExerciseState(sess) {
    stopSpeedTimer();
    const ex = sess.queue[sess.index];
    sess.checked = false;
    sess.lastCorrect = false;
    sess.quizSelected = null;
    sess.clozeAnswers = {};
    sess.clozeActiveBlank = ex && ex.blanks && ex.blanks.length > 0 ? 0 : null;
    sess.clozeTypingMode = ex && ex.difficulty === "hard";
    sess.orderSelected = [];
    sess.flUnlockedCount = 0;
    sess.flMistakes = 0;
    sess.freeRecallText = "";
    sess.freeRecallEval = null;
    sess.speedRevealed = false;
    sess.speedElapsed = 0;
    sess.speedStartTime = Date.now();

    if (ex && ex.type === "speed-cue") {
      app._speedTimer = setInterval(() => {
        if (!app.session || app.session.speedRevealed || app.session.checked) {
          stopSpeedTimer();
          return;
        }
        app.session.speedElapsed = (Date.now() - app.session.speedStartTime) / 1000;
        const pill = document.getElementById("speedTimerPill");
        if (pill) {
          pill.textContent = `⏱ ${app.session.speedElapsed.toFixed(1)}s`;
        }
      }, 100);
    }

    if (ex && (app.data.settings.autoSpeakCue || ex.type === "speed-cue") && ex.type !== "quiz-cue") {
      setTimeout(() => speakItemCue(ex.item), 180);
    }
  }

  function startSession(title, exercises, lessonKey = null) {
    if (!exercises || exercises.length === 0) {
      showToast("No hay ejercicios disponibles con este filtro");
      return;
    }
    stopAllAudio();
    app.session = {
      title,
      lessonKey,
      queue: exercises,
      totalInitial: exercises.length,
      index: 0,
      xpEarned: 0,
      combo: 0,
      bestCombo: 0,
      hearts: 5,
      wrongIds: [],
      wrongExercises: [],
      reactionTimes: [],
      finished: false,
      checked: false,
      lastCorrect: false,
      quizSelected: null,
      clozeAnswers: {},
      clozeActiveBlank: 0,
      clozeTypingMode: false,
      orderSelected: [],
      flUnlockedCount: 0,
      flMistakes: 0,
      freeRecallText: "",
      freeRecallEval: null,
      speedRevealed: false,
      speedElapsed: 0,
      speedStartTime: Date.now()
    };
    initExerciseState(app.session);
    renderSession();
  }

  function applyExerciseOutcome(isCorrect, ex) {
    const sess = app.session;
    sess.checked = true;
    sess.lastCorrect = isCorrect;

    if (isCorrect) {
      sess.combo++;
      if (sess.combo > sess.bestCombo) sess.bestCombo = sess.combo;
      sess.xpEarned += 10;
      S().recordAttempt(app.script.id, ex.item.id, true, 10);
      U().playTone("success", app.data.settings.sfx);
    } else {
      sess.combo = 0;
      if (app.data.settings.heartsEnabled) {
        sess.hearts = Math.max(0, sess.hearts - 1);
      }
      if (!sess.wrongIds.includes(ex.item.id)) {
        sess.wrongIds.push(ex.item.id);
        sess.wrongExercises.push(ex);
      }
      // Reencolar automáticamente al final de la sesión (máximo 1 vez)
      if (!ex._isRetry) {
        sess.queue.push({ ...ex, _isRetry: true });
      }
      S().recordAttempt(app.script.id, ex.item.id, false, 0);
      U().playTone("error", app.data.settings.sfx);
    }

    app.refreshScriptData();
    renderHeader();
    renderSession();
  }

  function checkCurrentExercise() {
    const sess = app.session;
    if (!sess || sess.checked) return;
    const ex = sess.queue[sess.index];
    let isCorrect = false;

    if (ex.type === "quiz-reply" || ex.type === "quiz-cue") {
      const opt = ex.options[sess.quizSelected];
      isCorrect = Boolean(opt && opt.isCorrect);
    } else if (ex.type === "cloze") {
      isCorrect = ex.blanks.every(b => {
        const val = (sess.clozeAnswers || {})[b.blankIndex];
        if (!val) return false;
        if (sess.clozeTypingMode) {
          return U().normalizeForCompare(val) === b.cleanAnswer;
        }
        const chip = ex.bank.find(c => c.chipId === val);
        return Boolean(chip && chip.clean === b.cleanAnswer);
      });
    } else if (ex.type === "order") {
      const chosen = (sess.orderSelected || []).map(id => ex.shuffledTiles.find(t => t.tileId === id));
      const userClean = chosen.map(t => t.clean).join(" ");
      const solClean = ex.solutionTiles.map(t => t.clean).join(" ");
      isCorrect = userClean === solClean;
    } else if (ex.type === "first-letter") {
      isCorrect = (sess.flMistakes || 0) <= Math.max(1, Math.floor(ex.words.length * 0.25));
    } else if (ex.type === "free-recall") {
      const res = U().compareSpokenText(ex.item.reply, sess.freeRecallText || "");
      sess.freeRecallEval = res;
      isCorrect = res.scorePct >= 80;
    }

    applyExerciseOutcome(isCorrect, ex);
  }

  function advanceSession() {
    stopSpeedTimer();
    const sess = app.session;
    if (!sess) return;
    if (app.data.settings.heartsEnabled && sess.hearts <= 0) {
      sess.finished = true;
      renderSession();
      return;
    }
    if (sess.index < sess.queue.length - 1) {
      sess.index++;
      initExerciseState(sess);
      renderSession();
    } else {
      sess.finished = true;
      sess.xpEarned += 20;
      S().awardBonusXp(20, sess.lessonKey);
      U().playTone("fanfare", app.data.settings.sfx);
      app.refreshScriptData();
      renderMain();
      renderSession();
    }
  }

  // ================= EVENTOS DELEGADOS =================
  document.addEventListener("click", async e => {
    const target = e.target.closest("[data-action], .nav-tab");
    if (!target) {
      if (e.target.id === "scriptsModal") {
        app.scriptsModal.open = false;
        renderModals();
      } else if (e.target.id === "settingsModal") {
        app.settingsModal.open = false;
        renderModals();
      }
      return;
    }

    // Navegación principal
    if (target.classList.contains("nav-tab")) {
      const nextView = target.dataset.nav;
      if (nextView && nextView !== app.view) {
        stopAllAudio();
        app.view = nextView;
        renderMain();
      }
      return;
    }

    const action = target.dataset.action;
    if (!action) return;

    // Detener todo el audio globalmente
    if (action === "stop-all-audio") {
      stopAllAudio();
      showToast("⏹ Audio detenido");
      if (app.session) renderSession();
      else renderMain();
      return;
    }

    // Selección de personaje
    if (action === "select-char") {
      stopAllAudio();
      S().setActiveCharacterFilter(target.dataset.char);
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      app.rehearse.beatFilter = "ALL";
      app.rehearse.shuffledIds = null;
      app.echo.index = 0;
      app.echo.beatFilter = "ALL";
      app.modesConfig.beatFilter = "ALL";
      renderMain();
      return;
    }

    // Exclusiones (quitar frases / canciones / restaurar)
    if (action === "toggle-exclude-line") {
      const lineId = target.dataset.lineId;
      const isExcluded = S().toggleExcluded(app.script.id, lineId);
      showToast(isExcluded ? "🚫 Frase omitida de los ensayos" : "↩️ Frase incluida de nuevo");
      if (app.echo.active) {
        stopAllAudio();
      }
      renderMain();
      if (app.settingsModal.open) renderModals();
      return;
    }

    if (action === "exclude-songs") {
      const songIds = app.rawItems.filter(it => it.isSong).map(it => it.id);
      const count = S().setExcludedBulk(app.script.id, songIds, true);
      showToast(count > 0 ? `🎵 ${count} canción(es) omitida(s)` : "No había canciones activas");
      app.rehearse.index = 0;
      app.echo.index = 0;
      renderMain();
      if (app.settingsModal.open) renderModals();
      return;
    }

    if (action === "restore-all-excluded") {
      const allIds = app.rawItems.map(it => it.id);
      const count = S().setExcludedBulk(app.script.id, allIds, false);
      showToast(`↩️ ${count} frase(s) restaurada(s)`);
      renderMain();
      if (app.settingsModal.open) renderModals();
      return;
    }

    // RUTA
    if (action === "path-toggle-heatmap") {
      app.showHeatmap = !app.showHeatmap;
      renderMain();
      return;
    }

    if (action === "heatmap-jump") {
      stopAllAudio();
      const lineId = target.dataset.lineId;
      const ch = target.dataset.char;
      if (
        app.data.activeCharacterFilter !== "ALL_MINE" &&
        app.data.activeCharacterFilter !== ch
      ) {
        S().setActiveCharacterFilter(ch);
      }
      // Si estaba omitida, preguntar/restaurar automáticamente para poder ensayarla
      const prog = S().getLineProgress(app.script.id, lineId);
      if (prog.excluded) {
        S().toggleExcluded(app.script.id, lineId);
        showToast("↩️ Frase restaurada para ensayar");
      }
      app.refreshScriptData();
      app.rehearse.beatFilter = "ALL";
      app.rehearse.onlyDoubts = false;
      app.rehearse.order = "seq";
      const deck = app.getRehearseDeck();
      const idx = deck.findIndex(it => it.id === lineId);
      app.rehearse.index = idx >= 0 ? idx : 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      app.view = "rehearse";
      renderMain();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (action === "start-beat-lesson") {
      const beatItems = app.allItems.filter(it => it.beatId === target.dataset.beatId);
      const beatObj =
        (app.script.scenes.find(s => s.id === target.dataset.sceneId)?.beats || []).find(
          b => b.id === target.dataset.beatId
        ) || { title: "Lección" };
      const exercises = E().buildDuolingoLesson(beatItems, app.allItems);
      startSession(beatObj.title, exercises, `${app.script.id}::${target.dataset.beatId}`);
      return;
    }

    if (action === "rehearse-beat") {
      app.rehearse.beatFilter = target.dataset.beatId;
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      app.view = "rehearse";
      renderMain();
      return;
    }

    if (action === "echo-beat") {
      stopAllAudio();
      app.echo.beatFilter = target.dataset.beatId;
      app.echo.index = 0;
      app.view = "echo";
      renderMain();
      return;
    }

    if (action === "mode-beat") {
      const beatItems = app.allItems.filter(it => it.beatId === target.dataset.beatId);
      const exs = E().buildModeSession(target.dataset.mode, beatItems, app.allItems, {
        difficulty: app.modesConfig.clozeDifficulty
      });
      startSession("Práctica por bloque", exs);
      return;
    }

    if (action === "start-smart-review") {
      const now = Date.now();
      const due = app.allItems.filter(it => S().isDueForReview(S().getLineProgress(app.script.id, it.id), now));
      const pool =
        due.length >= 2
          ? due
          : app.allItems
              .slice()
              .sort(
                (a, b) =>
                  S().getLineProgress(app.script.id, a.id).mastery -
                  S().getLineProgress(app.script.id, b.id).mastery
              )
              .slice(0, 8);
      startSession("Repaso Inteligente", E().buildDuolingoLesson(pool.slice(0, 8), app.allItems));
      return;
    }

    if (action === "go-rehearse") {
      stopAllAudio();
      app.view = "rehearse";
      renderMain();
      return;
    }

    if (action === "go-path") {
      stopAllAudio();
      app.view = "path";
      renderMain();
      return;
    }

    if (action === "open-echo-view") {
      stopAllAudio();
      app.echo.index = 0;
      app.view = "echo";
      renderMain();
      return;
    }

    if (action === "open-full-role") {
      stopAllAudio();
      app.libreto.subView = "role";
      app.view = "script";
      renderMain();
      return;
    }

    // ENSAYAR
    if (action === "rehearse-order") {
      app.rehearse.order = target.dataset.order;
      app.rehearse.shuffledIds = null;
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      renderMain();
      return;
    }

    if (action === "rehearse-toggle-doubts") {
      app.rehearse.onlyDoubts = !app.rehearse.onlyDoubts;
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      renderMain();
      return;
    }

    if (action === "rehearse-clear-filters") {
      app.rehearse.onlyDoubts = false;
      app.rehearse.beatFilter = "ALL";
      app.rehearse.index = 0;
      renderMain();
      return;
    }

    if (action === "rehearse-toggle-context") {
      app.rehearse.showPrevContext = !app.rehearse.showPrevContext;
      renderMain();
      return;
    }

    if (action === "rehearse-step-reveal") {
      U().playTone("flip", app.data.settings.sfx);
      app.rehearse.revealLevel = 3;
      renderMain();
      return;
    }

    if (action === "rehearse-set-reveal") {
      U().playTone("flip", app.data.settings.sfx);
      app.rehearse.revealLevel = Number(target.dataset.level);
      app.rehearse.sentenceRevealCount = 1;
      renderMain();
      return;
    }

    if (action === "rehearse-next-sentence") {
      U().playTone("tap", app.data.settings.sfx);
      app.rehearse.sentenceRevealCount = (app.rehearse.sentenceRevealCount || 1) + 1;
      renderMain();
      return;
    }

    if (action === "speak-rehearse-cue") {
      const deck = app.getRehearseDeck();
      speakItemCue(deck[app.rehearse.index]);
      return;
    }

    if (action === "speak-rehearse-reply") {
      const deck = app.getRehearseDeck();
      speakItemReply(deck[app.rehearse.index]);
      return;
    }

    if (action === "toggle-handsfree") {
      if (app.rehearse.handsFreeActive) {
        stopAllAudio();
        renderMain();
      } else {
        stopAllAudio();
        app.rehearse.handsFreeActive = true;
        app.rehearse.handsFreeToken++;
        runHandsFreeStep();
      }
      return;
    }

    if (action === "toggle-mic-check") {
      const deck = app.getRehearseDeck();
      const current = deck[app.rehearse.index];
      if (!current) return;

      if (app.rehearse.isListening) {
        SP().stopListening();
        app.rehearse.isListening = false;
        renderMain();
        return;
      }

      app.rehearse.isListening = true;
      app.rehearse.voiceTranscript = "";
      app.rehearse.voiceEval = null;
      renderMain();

      SP().startListening({
        onInterim: txt => {
          app.rehearse.voiceTranscript = txt;
          renderMain();
        },
        onFinal: txt => {
          app.rehearse.isListening = false;
          app.rehearse.voiceTranscript = txt;
          app.rehearse.voiceEval = U().compareSpokenText(current.reply, txt);
          app.rehearse.revealLevel = 3;
          if (app.rehearse.voiceEval.scorePct >= 75) {
            U().playTone("success", app.data.settings.sfx);
          } else {
            U().playTone("flip", app.data.settings.sfx);
          }
          renderMain();
        },
        onError: msg => {
          app.rehearse.isListening = false;
          showToast(msg);
          renderMain();
        },
        onEnd: () => {
          if (app.rehearse.isListening) {
            app.rehearse.isListening = false;
            renderMain();
          }
        }
      });
      return;
    }

    if (action === "rehearse-rate") {
      const deck = app.getRehearseDeck();
      const item = deck[app.rehearse.index];
      if (!item) return;
      const rate = target.dataset.rate;

      if (rate === "mastered") {
        S().markMastered(app.script.id, item.id);
        U().playTone("success", app.data.settings.sfx);
        showToast("✓ ¡Réplica clavada! +10 XP");
      } else if (rate === "doubt") {
        S().toggleDoubt(app.script.id, item.id);
        U().playTone("flip", app.data.settings.sfx);
      } else {
        S().recordAttempt(app.script.id, item.id, false, 0);
        app.rehearse.revealLevel = 0;
        app.rehearse.sentenceRevealCount = 1;
        app.rehearse.voiceEval = null;
        app.rehearse.voiceTranscript = "";
        renderMain();
        return;
      }

      app.rehearse.voiceEval = null;
      app.rehearse.voiceTranscript = "";
      app.rehearse.sentenceRevealCount = 1;
      if (app.rehearse.index < deck.length - 1) {
        app.rehearse.index++;
        app.rehearse.revealLevel = 0;
      } else {
        app.rehearse.index = 0;
        app.rehearse.revealLevel = 0;
        showToast("¡Ronda completada!");
      }
      renderMain();
      if (app.data.settings.autoSpeakCue) {
        const nextDeck = app.getRehearseDeck();
        speakItemCue(nextDeck[app.rehearse.index]);
      }
      return;
    }

    if (action === "rehearse-next") {
      const deck = app.getRehearseDeck();
      app.rehearse.index = app.rehearse.index < deck.length - 1 ? app.rehearse.index + 1 : 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      app.rehearse.voiceEval = null;
      app.rehearse.voiceTranscript = "";
      renderMain();
      if (app.data.settings.autoSpeakCue) speakItemCue(deck[app.rehearse.index]);
      return;
    }

    if (action === "rehearse-prev") {
      const deck = app.getRehearseDeck();
      if (app.rehearse.index > 0) {
        app.rehearse.index--;
        app.rehearse.revealLevel = 0;
        app.rehearse.sentenceRevealCount = 1;
        app.rehearse.voiceEval = null;
        app.rehearse.voiceTranscript = "";
        renderMain();
        if (app.data.settings.autoSpeakCue) speakItemCue(deck[app.rehearse.index]);
      }
      return;
    }

    if (action === "rehearse-restart") {
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      app.rehearse.shuffledIds = null;
      renderMain();
      showToast("Ronda reiniciada");
      return;
    }

    // ESTUDIO ESCUCHAR Y REPETIR
    if (action === "echo-toggle-doubts") {
      stopAllAudio();
      app.echo.onlyDoubts = !app.echo.onlyDoubts;
      app.echo.index = 0;
      renderMain();
      return;
    }

    if (action === "echo-pattern") {
      app.echo.pattern = target.dataset.pattern;
      S().updateSettings({ echoPattern: app.echo.pattern });
      if (app.echo.active) startEchoLoop();
      else renderMain();
      return;
    }

    if (action === "echo-repeats") {
      app.echo.loopSingle = false;
      app.echo.repeats = Number(target.dataset.val) || 1;
      S().updateSettings({ echoRepeats: app.echo.repeats });
      if (app.echo.active) startEchoLoop();
      else renderMain();
      return;
    }

    if (action === "echo-toggle-loop-single") {
      app.echo.loopSingle = !app.echo.loopSingle;
      if (app.echo.active) startEchoLoop();
      else renderMain();
      return;
    }

    if (action === "echo-toggle-hide") {
      app.echo.hideText = !app.echo.hideText;
      app.echo.peekCurrent = false;
      S().updateSettings({ echoHideText: app.echo.hideText });
      renderMain();
      return;
    }

    if (action === "echo-peek") {
      app.echo.peekCurrent = true;
      renderMain();
      return;
    }

    if (action === "echo-start") {
      startEchoLoop();
      return;
    }

    if (action === "echo-stop") {
      stopAllAudio();
      renderMain();
      return;
    }

    if (action === "echo-repeat-current") {
      const wasActive = app.echo.active;
      startEchoLoop();
      if (!wasActive) showToast("🔁 Reproduciendo esta intervención");
      return;
    }

    if (action === "echo-prev") {
      const wasActive = app.echo.active;
      if (app.echo.index > 0) app.echo.index--;
      app.echo.peekCurrent = false;
      if (wasActive) startEchoLoop();
      else renderMain();
      return;
    }

    if (action === "echo-next") {
      const deck = app.getEchoDeck();
      const wasActive = app.echo.active;
      if (app.echo.index < deck.length - 1) app.echo.index++;
      app.echo.peekCurrent = false;
      if (wasActive) startEchoLoop();
      else renderMain();
      return;
    }

    if (action === "echo-toggle-doubt") {
      const deck = app.getEchoDeck();
      const item = deck[app.echo.index];
      if (item) {
        const isD = S().toggleDoubt(app.script.id, item.id);
        showToast(isD ? "★ Marcada como dudosa" : "Quitada de dudosas");
        renderMain();
      }
      return;
    }

    // MODOS
    if (action === "launch-mode") {
      const mode = target.dataset.mode;
      const items = app.getModesScopeItems();
      if (items.length === 0) {
        showToast("No hay frases en ese filtro");
        return;
      }
      const exs = E().buildModeSession(mode, items, app.allItems, {
        difficulty: app.modesConfig.clozeDifficulty
      });
      const titles = {
        mixed: "Lección Mixta",
        cloze: "Completar Huecos",
        order: "Ordenar la Frase",
        "quiz-reply": "Test de Réplicas",
        "quiz-cue": "Test de Pies",
        "first-letter": "Iniciales Rápidas",
        "free-recall": "Escribir de Memoria Libre",
        "speed-cue": "Ritmo Escénico"
      };
      startSession(titles[mode] || "Entrenamiento", exs);
      return;
    }

    // LIBRETO & PERSONAJE COMPLETO
    if (action === "libreto-subview") {
      stopAllAudio();
      app.libreto.subView = target.dataset.subview === "role" ? "role" : "scene";
      renderMain();
      return;
    }

    if (action === "libreto-scene") {
      stopAllAudio();
      app.libreto.sceneId = target.dataset.sceneId;
      renderMain();
      return;
    }

    if (action === "libreto-toggle-hide") {
      app.libreto.hideMine = !app.libreto.hideMine;
      app.libreto.peekedIds.clear();
      renderMain();
      return;
    }

    if (action === "libreto-toggle-doubts") {
      app.libreto.onlyDoubts = !app.libreto.onlyDoubts;
      renderMain();
      return;
    }

    if (action === "libreto-peek") {
      app.libreto.peekedIds.add(target.dataset.turnId);
      renderMain();
      return;
    }

    if (action === "role-toggle-cues") {
      app.libreto.roleShowCues = !app.libreto.roleShowCues;
      renderMain();
      return;
    }

    if (action === "role-toggle-initials") {
      app.libreto.roleInitialsMode = !app.libreto.roleInitialsMode;
      renderMain();
      return;
    }

    if (action === "role-toggle-show-excluded") {
      app.libreto.roleShowExcluded = !app.libreto.roleShowExcluded;
      renderMain();
      return;
    }

    if (action === "role-print") {
      window.print();
      return;
    }

    if (action === "role-speak-line") {
      const it = app.rawItems.find(r => r.id === target.dataset.lineId);
      if (it) speakItemReply(it);
      return;
    }

    if (action === "libreto-speak-turn") {
      const scene = app.script.scenes.find(s => s.id === app.libreto.sceneId);
      const turn = scene && scene.turns.find(t => t.id === target.dataset.turnId);
      if (turn) {
        SP().speak(turn.text, {
          speakerId: turn.speaker,
          characterMeta: E().getCharMeta(app.script, turn.speaker),
          settings: app.data.settings,
          readStageDirs: app.data.settings.readStageDirs,
          rate: app.data.settings.speechRate,
          statusLabel: turn.speaker
        });
      }
      return;
    }

    if (action === "libreto-toggle-doubt") {
      const isDoubt = S().toggleDoubt(app.script.id, target.dataset.turnId);
      showToast(isDoubt ? "★ Marcada como dudosa" : "Quitada de dudosas");
      renderMain();
      return;
    }

    if (action === "libreto-jump") {
      stopAllAudio();
      const ch = target.dataset.char;
      if (
        app.data.activeCharacterFilter !== "ALL_MINE" &&
        app.data.activeCharacterFilter !== ch
      ) {
        S().setActiveCharacterFilter(ch);
      }
      const prog = S().getLineProgress(app.script.id, target.dataset.turnId);
      if (prog.excluded) {
        S().toggleExcluded(app.script.id, target.dataset.turnId);
      }
      app.refreshScriptData();
      app.rehearse.beatFilter = "ALL";
      app.rehearse.onlyDoubts = false;
      app.rehearse.order = "seq";
      const deck = app.getRehearseDeck();
      const idx = deck.findIndex(it => it.id === target.dataset.turnId);
      app.rehearse.index = idx >= 0 ? idx : 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      app.view = "rehearse";
      renderMain();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (action === "libreto-play-audio") {
      startLibretoAudio();
      return;
    }

    if (action === "libreto-stop-audio") {
      stopAllAudio();
      renderMain();
      return;
    }

    // SESIÓN DUOLINGO
    if (action === "session-close") {
      stopSpeedTimer();
      stopAllAudio();
      app.session = null;
      renderSession();
      renderMain();
      return;
    }

    if (action === "session-speak-cue") {
      const ex = app.session && app.session.queue[app.session.index];
      if (ex) speakItemCue(ex.item);
      return;
    }

    if (action === "session-quiz-select") {
      if (!app.session || app.session.checked) return;
      U().playTone("tap", app.data.settings.sfx);
      app.session.quizSelected = Number(target.dataset.idx);
      renderSession();
      return;
    }

    if (action === "cloze-slot-click") {
      const sess = app.session;
      if (!sess || sess.checked) return;
      const bi = Number(target.dataset.blankIdx);
      if (sess.clozeAnswers[bi] != null) {
        delete sess.clozeAnswers[bi];
      }
      sess.clozeActiveBlank = bi;
      renderSession();
      return;
    }

    if (action === "cloze-chip-click") {
      const sess = app.session;
      if (!sess || sess.checked) return;
      const ex = sess.queue[sess.index];
      const chipId = target.dataset.chipId;
      let slot = sess.clozeActiveBlank;
      if (slot == null || sess.clozeAnswers[slot] != null) {
        const nextEmpty = ex.blanks.find(b => sess.clozeAnswers[b.blankIndex] == null);
        slot = nextEmpty ? nextEmpty.blankIndex : 0;
      }
      sess.clozeAnswers[slot] = chipId;
      const followingEmpty = ex.blanks.find(b => sess.clozeAnswers[b.blankIndex] == null);
      sess.clozeActiveBlank = followingEmpty ? followingEmpty.blankIndex : null;
      U().playTone("tap", app.data.settings.sfx);
      renderSession();
      return;
    }

    if (action === "cloze-toggle-typing") {
      if (!app.session || app.session.checked) return;
      app.session.clozeTypingMode = !app.session.clozeTypingMode;
      app.session.clozeAnswers = {};
      app.session.clozeActiveBlank = 0;
      renderSession();
      return;
    }

    if (action === "order-add-tile") {
      if (!app.session || app.session.checked) return;
      const tid = target.dataset.tileId;
      if (!app.session.orderSelected.includes(tid)) {
        app.session.orderSelected.push(tid);
        U().playTone("tap", app.data.settings.sfx);
        renderSession();
      }
      return;
    }

    if (action === "order-remove-tile") {
      if (!app.session || app.session.checked) return;
      const tid = target.dataset.tileId;
      app.session.orderSelected = app.session.orderSelected.filter(id => id !== tid);
      renderSession();
      return;
    }

    if (action === "order-clear") {
      if (!app.session || app.session.checked) return;
      app.session.orderSelected = [];
      renderSession();
      return;
    }

    if (action === "fl-hint-word") {
      const sess = app.session;
      if (!sess || sess.checked) return;
      const ex = sess.queue[sess.index];
      if (sess.flUnlockedCount < ex.words.length) {
        sess.flUnlockedCount++;
        sess.flMistakes++;
        U().playTone("flip", app.data.settings.sfx);
        renderSession();
      }
      return;
    }

    if (action === "speed-cue-reveal") {
      const sess = app.session;
      if (!sess || sess.checked) return;
      stopSpeedTimer();
      sess.speedElapsed = (Date.now() - sess.speedStartTime) / 1000;
      sess.speedRevealed = true;
      U().playTone("flip", app.data.settings.sfx);
      renderSession();
      return;
    }

    if (action === "speed-cue-grade") {
      const sess = app.session;
      if (!sess || sess.checked) return;
      const ex = sess.queue[sess.index];
      const ok = target.dataset.ok === "1";
      sess.reactionTimes.push(sess.speedElapsed || 0);
      applyExerciseOutcome(ok, ex);
      return;
    }

    if (action === "session-check") {
      checkCurrentExercise();
      return;
    }

    if (action === "session-skip") {
      advanceSession();
      return;
    }

    if (action === "session-next") {
      advanceSession();
      return;
    }

    if (action === "session-retry-wrong") {
      const wrongExs = app.session ? app.session.wrongExercises.map(e2 => ({ ...e2, _isRetry: false })) : [];
      if (wrongExs.length > 0) {
        startSession("Repaso de falladas", wrongExs);
      }
      return;
    }

    // MODALES: GESTOR DE GUIONES
    if (target.id === "btnOpenScripts") {
      app.scriptsModal.open = true;
      app.scriptsModal.error = "";
      renderModals();
      return;
    }

    if (action === "close-scripts-modal") {
      app.scriptsModal.open = false;
      renderModals();
      return;
    }

    if (action === "script-activate") {
      stopAllAudio();
      S().setActiveScript(target.dataset.scriptId);
      app.rehearse.index = 0;
      app.rehearse.beatFilter = "ALL";
      app.echo.index = 0;
      app.echo.beatFilter = "ALL";
      app.scriptsModal.open = false;
      renderModals();
      renderMain();
      showToast("Guion activado");
      return;
    }

    if (action === "script-edit-chars") {
      const sid = target.dataset.scriptId;
      app.scriptsModal.editingScriptId = app.scriptsModal.editingScriptId === sid ? null : sid;
      renderModals();
      return;
    }

    if (action === "script-save-chars") {
      const sid = target.dataset.scriptId;
      const checked = Array.from(document.querySelectorAll(".edit-char-cb:checked")).map(cb => cb.value);
      if (checked.length === 0) {
        showToast("Elige al menos un personaje");
        return;
      }
      S().updateMyCharacters(sid, checked);
      app.scriptsModal.editingScriptId = null;
      renderModals();
      renderMain();
      showToast("Personajes actualizados");
      return;
    }

    if (action === "script-delete") {
      S().deleteCustomScript(target.dataset.scriptId);
      renderModals();
      renderMain();
      showToast("Guion eliminado");
      return;
    }

    if (action === "import-fill-example") {
      app.scriptsModal.titleInput = "La Cita Perfecta";
      app.scriptsModal.rawText = SAMPLE_SCRIPT_TEXT;
      app.scriptsModal.error = "";
      app.scriptsModal.preview = null;
      renderModals();
      return;
    }

    if (action === "import-analyze") {
      const titleInput = document.getElementById("importTitleInput");
      const textArea = document.getElementById("importTextArea");
      app.scriptsModal.titleInput = titleInput ? titleInput.value : "";
      app.scriptsModal.rawText = textArea ? textArea.value : "";
      app.scriptsModal.error = "";

      try {
        const parsed = P().parsePlainTextScript(app.scriptsModal.rawText, {
          title: app.scriptsModal.titleInput
        });
        app.scriptsModal.preview = parsed;
      } catch (err) {
        app.scriptsModal.preview = null;
        app.scriptsModal.error = err.message || "No se pudo analizar el guion.";
      }
      renderModals();
      return;
    }

    if (action === "import-save-preview") {
      if (!app.scriptsModal.preview) return;
      const checked = Array.from(document.querySelectorAll(".preview-char-cb:checked")).map(cb => cb.value);
      if (checked.length === 0) {
        showToast("Marca al menos un personaje tuyo");
        return;
      }
      app.scriptsModal.preview.myCharacters = checked;
      S().addCustomScript(app.scriptsModal.preview);
      app.scriptsModal.preview = null;
      app.scriptsModal.rawText = "";
      app.scriptsModal.titleInput = "";
      app.scriptsModal.open = false;
      app.rehearse.index = 0;
      app.rehearse.beatFilter = "ALL";
      app.view = "path";
      renderModals();
      renderMain();
      showToast("🎉 Nuevo guion añadido y activado");
      return;
    }

    if (action === "backup-export") {
      const json = S().exportBackupJson();
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `teatrolingo-backup-${U().todayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Copia de seguridad descargada");
      return;
    }

    // AJUSTES
    if (target.id === "btnOpenSettings") {
      app.settingsModal.open = true;
      renderModals();
      return;
    }

    if (action === "close-settings-modal") {
      app.settingsModal.open = false;
      renderModals();
      return;
    }

    if (action === "set-theme") {
      S().updateSettings({ theme: target.dataset.theme });
      app.refreshScriptData();
      applyThemeAndFont();
      renderModals();
      return;
    }

    if (action === "font-up") {
      const next = Math.min(1.4, +(Number(app.data.settings.fontScale || 1) + 0.05).toFixed(2));
      S().updateSettings({ fontScale: next });
      app.refreshScriptData();
      applyThemeAndFont();
      renderModals();
      return;
    }

    if (action === "font-down") {
      const next = Math.max(0.85, +(Number(app.data.settings.fontScale || 1) - 0.05).toFixed(2));
      S().updateSettings({ fontScale: next });
      app.refreshScriptData();
      applyThemeAndFont();
      renderModals();
      return;
    }

    if (action === "reset-script-progress") {
      S().resetProgress(app.script.id);
      app.settingsModal.open = false;
      renderModals();
      renderMain();
      showToast("Progreso de la obra reiniciado");
      return;
    }
  });

  // Eventos de input
  document.addEventListener("input", e => {
    const target = e.target;
    const action = target.dataset.action;
    if (!action) return;

    if (action === "libreto-search") {
      app.libreto.search = target.value;
      renderMain();
      const refreshed = document.getElementById("libretoSearchInput");
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(refreshed.value.length, refreshed.value.length);
      }
      return;
    }

    if (action === "save-line-note") {
      S().saveNote(app.script.id, target.dataset.lineId, target.value);
      return;
    }

    if (action === "free-recall-input") {
      if (!app.session) return;
      app.session.freeRecallText = target.value;
      const btn = document.querySelector('[data-action="session-check"]');
      if (btn) btn.disabled = target.value.trim().length === 0;
      return;
    }

    if (action === "cloze-type-input") {
      if (!app.session) return;
      const bi = Number(target.dataset.blankIdx);
      app.session.clozeAnswers[bi] = target.value;
      const ex = app.session.queue[app.session.index];
      const canCheck = ex.blanks.every(b => Boolean((app.session.clozeAnswers || {})[b.blankIndex]));
      const btn = document.querySelector('[data-action="session-check"]');
      if (btn) btn.disabled = !canCheck;
      return;
    }

    if (action === "fl-input") {
      const sess = app.session;
      if (!sess || sess.checked) return;
      const ex = sess.queue[sess.index];
      const val = target.value;
      if (!val) return;

      const chars = Array.from(val);
      let advanced = false;
      for (const ch of chars) {
        if (sess.flUnlockedCount >= ex.words.length) break;
        const normCh = U().normalizeForCompare(ch);
        if (!normCh) continue;
        const expectedFirst = ex.words[sess.flUnlockedCount].normalizedFirst;
        if (normCh === expectedFirst) {
          sess.flUnlockedCount++;
          advanced = true;
          U().playTone("tap", app.data.settings.sfx);
        } else {
          sess.flMistakes++;
          U().playTone("error", app.data.settings.sfx);
        }
      }
      target.value = "";
      if (advanced || sess.flMistakes > 0) {
        renderSession();
      }
      return;
    }

    if (action === "echo-pause-range") {
      app.echo.pauseSec = Number(target.value);
      S().updateSettings({ echoPauseSec: app.echo.pauseSec });
      renderMain();
      return;
    }

    if (action === "setting-rate") {
      S().updateSettings({ speechRate: Number(target.value) });
      app.refreshScriptData();
      renderModals();
      return;
    }

    if (action === "setting-hf-delay") {
      S().updateSettings({ handsFreeDelay: Number(target.value) });
      app.refreshScriptData();
      renderModals();
      return;
    }
  });

  // Eventos change
  document.addEventListener("change", async e => {
    const target = e.target;
    const action = target.dataset.action;
    if (!action) return;

    if (action === "rehearse-beat-filter") {
      app.rehearse.beatFilter = target.value;
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.sentenceRevealCount = 1;
      app.rehearse.shuffledIds = null;
      renderMain();
      return;
    }

    if (action === "echo-beat-filter") {
      stopAllAudio();
      app.echo.beatFilter = target.value;
      app.echo.index = 0;
      renderMain();
      return;
    }

    if (action === "echo-rate") {
      app.echo.rate = Number(target.value) || 1.0;
      if (app.echo.active) startEchoLoop();
      else renderMain();
      return;
    }

    if (action === "modes-beat-filter") {
      app.modesConfig.beatFilter = target.value;
      renderMain();
      return;
    }

    if (action === "modes-cloze-diff") {
      app.modesConfig.clozeDifficulty = target.value;
      renderMain();
      return;
    }

    if (action === "toggle-auto-cue") {
      S().updateSettings({ autoSpeakCue: target.checked });
      app.refreshScriptData();
      return;
    }

    if (action === "libreto-toggle-mute-mine") {
      app.libreto.muteMineAudio = target.checked;
      return;
    }

    if (action === "setting-toggle") {
      S().updateSettings({ [target.dataset.key]: target.checked });
      app.refreshScriptData();
      renderModals();
      return;
    }

    if (action === "setting-char-voice") {
      const charId = target.dataset.charId;
      const voiceMap = { ...(app.data.settings.voiceMap || {}), [charId]: target.value };
      S().updateSettings({ voiceMap });
      app.refreshScriptData();
      showToast("Voz actualizada");
      return;
    }

    if (action === "import-file") {
      const file = target.files && target.files[0];
      if (!file) return;
      app.scriptsModal.error = "";
      if (!app.scriptsModal.titleInput) {
        app.scriptsModal.titleInput = file.name.replace(/\.[^.]+$/, "");
      }
      try {
        if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
          showToast("Leyendo PDF...");
          app.scriptsModal.rawText = await P().extractTextFromPdfFile(file);
        } else {
          app.scriptsModal.rawText = await file.text();
        }
        const parsed = P().parsePlainTextScript(app.scriptsModal.rawText, {
          title: app.scriptsModal.titleInput
        });
        app.scriptsModal.preview = parsed;
      } catch (err) {
        app.scriptsModal.preview = null;
        app.scriptsModal.error = err.message || "Error al leer el archivo.";
      }
      renderModals();
      return;
    }

    if (action === "backup-import") {
      const file = target.files && target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        S().importBackupJson(text);
        app.scriptsModal.open = false;
        renderModals();
        renderMain();
        showToast("Copia de seguridad restaurada");
      } catch (err) {
        showToast(err.message || "Archivo de copia inválido");
      }
      return;
    }
  });

  // Atajos de teclado
  document.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") {
      return;
    }
    if (app.session) {
      if (e.key === "Escape") {
        stopSpeedTimer();
        stopAllAudio();
        app.session = null;
        renderSession();
      } else if (e.key === "Enter") {
        if (app.session.checked) advanceSession();
        else checkCurrentExercise();
      }
      return;
    }

    if (e.key === "Escape" && app.isSpeaking) {
      stopAllAudio();
      showToast("⏹ Audio detenido");
      renderMain();
      return;
    }

    if (app.view === "rehearse") {
      const deck = app.getRehearseDeck();
      if (e.code === "Space") {
        e.preventDefault();
        if (app.rehearse.revealLevel < 3) {
          app.rehearse.revealLevel = 3;
          U().playTone("flip", app.data.settings.sfx);
          renderMain();
        } else if (deck.length > 0) {
          app.rehearse.index = app.rehearse.index < deck.length - 1 ? app.rehearse.index + 1 : 0;
          app.rehearse.revealLevel = 0;
          app.rehearse.sentenceRevealCount = 1;
          renderMain();
        }
      } else if (e.code === "ArrowRight" && deck.length > 0) {
        app.rehearse.index = app.rehearse.index < deck.length - 1 ? app.rehearse.index + 1 : 0;
        app.rehearse.revealLevel = 0;
        app.rehearse.sentenceRevealCount = 1;
        renderMain();
      } else if (e.code === "ArrowLeft" && app.rehearse.index > 0) {
        app.rehearse.index--;
        app.rehearse.revealLevel = 0;
        app.rehearse.sentenceRevealCount = 1;
        renderMain();
      } else if (e.key.toLowerCase() === "r" && deck.length > 0) {
        speakItemCue(deck[app.rehearse.index]);
      } else if (e.key.toLowerCase() === "h") {
        app.rehearse.revealLevel = (app.rehearse.revealLevel + 1) % 4;
        renderMain();
      }
    }
  });

  window.addEventListener("DOMContentLoaded", () => {
    SP().onStatusChange((active, label) => {
      updateAudioStopBar(active, label);
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        if (app.session) renderSession();
        else if (app.view === "rehearse" || app.view === "script") renderMain();
      }
    });

    document.getElementById("btnOpenScripts").addEventListener("click", () => {
      app.scriptsModal.open = true;
      renderModals();
    });
    document.getElementById("btnOpenSettings").addEventListener("click", () => {
      app.settingsModal.open = true;
      renderModals();
    });
    renderMain();
  });
})(window);
