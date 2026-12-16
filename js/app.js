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
    view: "path", // 'path' | 'rehearse' | 'modes' | 'script'
    data: null,
    script: null,
    allItems: [],

    rehearse: {
      beatFilter: "ALL",
      order: "seq", // 'seq' | 'rand'
      onlyDoubts: false,
      index: 0,
      revealLevel: 0,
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

    modesConfig: {
      beatFilter: "ALL",
      clozeDifficulty: "medium"
    },

    libreto: {
      sceneId: null,
      search: "",
      hideMine: false,
      onlyDoubts: false,
      peekedIds: new Set(),
      muteMineAudio: true,
      isPlayingScene: false,
      playingTurnId: null,
      countdown: 0
    },

    session: null,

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
      this.allItems = E().buildCueItems(this.script, this.getSelectedCharIds());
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
    }, 2400);
  }

  function applyThemeAndFont() {
    const s = app.data.settings;
    document.documentElement.setAttribute("data-theme", s.theme || "dark");
    document.documentElement.style.setProperty("--font-scale", s.fontScale || 1);
  }

  function renderHeader() {
    document.getElementById("headerScriptTitle").textContent = app.script.title;
    document.getElementById("headerScriptSub").textContent = app.script.subtitle || "";
    document.getElementById("headerStreak").textContent = app.data.profile.streakDays || 0;
    document.getElementById("headerXp").textContent = app.data.profile.xp || 0;

    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.nav === app.view);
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
    SP().stop();
  }

  function runHandsFreeStep() {
    if (!app.rehearse.handsFreeActive) return;
    const token = app.rehearse.handsFreeToken;
    const deck = app.getRehearseDeck();
    if (deck.length === 0) {
      stopHandsFree();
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
      onEnd: () => {
        if (!app.rehearse.handsFreeActive || token !== app.rehearse.handsFreeToken) return;
        const words = item.cleanReply.split(/\s+/).filter(Boolean).length;
        const base = Number(app.data.settings.handsFreeDelay) || 6;
        let remaining = Math.max(3, Math.min(20, Math.round(base + words * 0.25)));
        app.rehearse.handsFreeStatus = `¡Tu turno (${item.characterName})! Di tu réplica en voz alta`;
        app.rehearse.handsFreeCountdown = remaining;
        renderMain();

        app.rehearse.handsFreeTimer = setInterval(() => {
          if (!app.rehearse.handsFreeActive || token !== app.rehearse.handsFreeToken) {
            clearInterval(app.rehearse.handsFreeTimer);
            return;
          }
          remaining--;
          app.rehearse.handsFreeCountdown = remaining;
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
                stopHandsFree();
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

  function stopLibretoAudio() {
    app.libreto.isPlayingScene = false;
    app.libreto.playingTurnId = null;
    app.libreto.countdown = 0;
    SP().stop();
  }

  function startLibretoAudio() {
    const scene = app.script.scenes.find(s => s.id === app.libreto.sceneId) || app.script.scenes[0];
    if (!scene) return;
    stopHandsFree();
    stopLibretoAudio();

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
  function initExerciseState(sess) {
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

    if (ex && app.data.settings.autoSpeakCue && ex.type !== "quiz-cue") {
      setTimeout(() => speakItemCue(ex.item), 180);
    }
  }

  function startSession(title, exercises, lessonKey = null) {
    if (!exercises || exercises.length === 0) {
      showToast("No hay ejercicios disponibles con este filtro");
      return;
    }
    stopHandsFree();
    stopLibretoAudio();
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
      finished: false,
      checked: false,
      lastCorrect: false,
      quizSelected: null,
      clozeAnswers: {},
      clozeActiveBlank: 0,
      clozeTypingMode: false,
      orderSelected: [],
      flUnlockedCount: 0,
      flMistakes: 0
    };
    initExerciseState(app.session);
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
    }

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
      S().recordAttempt(app.script.id, ex.item.id, false, 0);
      U().playTone("error", app.data.settings.sfx);
    }

    app.refreshScriptData();
    renderHeader();
    renderSession();
  }

  function advanceSession() {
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
      // Cerrar modales al hacer click fuera de .modal-sheet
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
        stopHandsFree();
        stopLibretoAudio();
        SP().stopListening();
        app.view = nextView;
        renderMain();
      }
      return;
    }

    const action = target.dataset.action;
    if (!action) return;

    // Selección de personaje
    if (action === "select-char") {
      stopHandsFree();
      S().setActiveCharacterFilter(target.dataset.char);
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.beatFilter = "ALL";
      app.rehearse.shuffledIds = null;
      app.modesConfig.beatFilter = "ALL";
      renderMain();
      return;
    }

    // RUTA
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
      app.view = "rehearse";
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
      const doubts = app.allItems.filter(it => S().getLineProgress(app.script.id, it.id).doubt);
      const pool =
        doubts.length >= 2
          ? doubts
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
      app.view = "rehearse";
      renderMain();
      return;
    }

    // ENSAYAR
    if (action === "rehearse-order") {
      app.rehearse.order = target.dataset.order;
      app.rehearse.shuffledIds = null;
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      renderMain();
      return;
    }

    if (action === "rehearse-toggle-doubts") {
      app.rehearse.onlyDoubts = !app.rehearse.onlyDoubts;
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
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

    if (action === "rehearse-step-reveal") {
      U().playTone("flip", app.data.settings.sfx);
      app.rehearse.revealLevel = 3;
      renderMain();
      return;
    }

    if (action === "rehearse-set-reveal") {
      U().playTone("flip", app.data.settings.sfx);
      app.rehearse.revealLevel = Number(target.dataset.level);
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
        stopHandsFree();
        renderMain();
      } else {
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
        app.rehearse.voiceEval = null;
        app.rehearse.voiceTranscript = "";
        renderMain();
        return;
      }

      app.rehearse.voiceEval = null;
      app.rehearse.voiceTranscript = "";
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
      app.rehearse.shuffledIds = null;
      renderMain();
      showToast("Ronda reiniciada");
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
        "first-letter": "Iniciales Rápidas"
      };
      startSession(titles[mode] || "Entrenamiento", exs);
      return;
    }

    // LIBRETO
    if (action === "libreto-scene") {
      stopLibretoAudio();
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

    if (action === "libreto-speak-turn") {
      const scene = app.script.scenes.find(s => s.id === app.libreto.sceneId);
      const turn = scene && scene.turns.find(t => t.id === target.dataset.turnId);
      if (turn) {
        SP().speak(turn.text, {
          speakerId: turn.speaker,
          characterMeta: E().getCharMeta(app.script, turn.speaker),
          settings: app.data.settings,
          readStageDirs: app.data.settings.readStageDirs,
          rate: app.data.settings.speechRate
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
      stopLibretoAudio();
      const ch = target.dataset.char;
      if (
        app.data.activeCharacterFilter !== "ALL_MINE" &&
        app.data.activeCharacterFilter !== ch
      ) {
        S().setActiveCharacterFilter(ch);
      }
      app.refreshScriptData();
      app.rehearse.beatFilter = "ALL";
      app.rehearse.onlyDoubts = false;
      app.rehearse.order = "seq";
      const deck = app.getRehearseDeck();
      const idx = deck.findIndex(it => it.id === target.dataset.turnId);
      app.rehearse.index = idx >= 0 ? idx : 0;
      app.rehearse.revealLevel = 0;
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
      stopLibretoAudio();
      renderMain();
      return;
    }

    // SESIÓN DUOLINGO
    if (action === "session-close") {
      SP().stop();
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
      const wrongExs = app.session ? app.session.wrongExercises : [];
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
      stopHandsFree();
      stopLibretoAudio();
      S().setActiveScript(target.dataset.scriptId);
      app.rehearse.index = 0;
      app.rehearse.beatFilter = "ALL";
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

  // Eventos de input (búsqueda, notas, iniciales rápidas, cloze typing)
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

    if (action === "cloze-type-input") {
      if (!app.session) return;
      const bi = Number(target.dataset.blankIdx);
      app.session.clozeAnswers[bi] = target.value;
      // Habilitar botón comprobar sin perder foco del input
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

  // Eventos change (selects, checkboxes, file uploads)
  document.addEventListener("change", async e => {
    const target = e.target;
    const action = target.dataset.action;
    if (!action) return;

    if (action === "rehearse-beat-filter") {
      app.rehearse.beatFilter = target.value;
      app.rehearse.index = 0;
      app.rehearse.revealLevel = 0;
      app.rehearse.shuffledIds = null;
      renderMain();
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
        SP().stop();
        app.session = null;
        renderSession();
      } else if (e.key === "Enter") {
        if (app.session.checked) advanceSession();
        else checkCurrentExercise();
      }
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
          renderMain();
        }
      } else if (e.code === "ArrowRight" && deck.length > 0) {
        app.rehearse.index = app.rehearse.index < deck.length - 1 ? app.rehearse.index + 1 : 0;
        app.rehearse.revealLevel = 0;
        renderMain();
      } else if (e.code === "ArrowLeft" && app.rehearse.index > 0) {
        app.rehearse.index--;
        app.rehearse.revealLevel = 0;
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
