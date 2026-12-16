(function (root) {
  "use strict";

  function U() { return root.AppUtils; }
  function S() { return root.AppStorage; }
  function E() { return root.AppExercises; }
  function SP() { return root.AppSpeech; }

  const COLOR_HEX = {
    rose: "#FB7185",
    sky: "#38BDF8",
    amber: "#F59E0B",
    violet: "#A78BFA",
    teal: "#2DD4BF",
    pink: "#F472B6",
    emerald: "#34D399",
    indigo: "#818CF8"
  };

  function getBadgeClass(color) {
    const map = {
      rose: "badge-rose",
      sky: "badge-sky",
      amber: "badge-amber",
      violet: "badge-violet",
      teal: "badge-teal",
      pink: "badge-pink",
      emerald: "badge-green",
      indigo: "badge-violet"
    };
    return map[color] || "badge-amber";
  }

  function formatCueHtml(item) {
    if (item.cueTurns && item.cueTurns.length > 1) {
      return item.cueTurns
        .map(t =>
          t.type === "stage"
            ? `<div style="margin-bottom:4px;">${U().formatTheatricalText(t.text)}</div>`
            : `<div style="margin-bottom:4px;"><strong style="color:var(--accent-gold); font-size:0.8em; text-transform:uppercase;">${U().escapeHtml(
                t.speaker
              )}:</strong> ${U().formatTheatricalText(t.text)}</div>`
        )
        .join("");
    }
    return U().formatTheatricalText(item.cue);
  }

  function renderCharacterBar(app) {
    const script = app.script;
    const data = app.data;
    const myChars = script.myCharacters && script.myCharacters.length > 0
      ? script.myCharacters
      : script.characters.map(c => c.id);

    const pills = myChars.map(cid => {
      const meta = E().getCharMeta(script, cid);
      const items = E().buildCueItems(script, [cid]);
      const masteredCount = items.filter(it => S().getLineProgress(script.id, it.id).mastery >= 75).length;
      const pct = items.length ? Math.round((masteredCount / items.length) * 100) : 0;
      const active = data.activeCharacterFilter === cid;
      const accent = COLOR_HEX[meta.color] || COLOR_HEX.amber;

      return `
        <button
          class="char-pill-btn ${active ? "active" : ""}"
          style="--char-accent:${accent};"
          data-action="select-char"
          data-char="${U().escapeHtml(cid)}"
        >
          <div class="char-pill-top">
            <span style="display:flex;align-items:center;gap:6px;min-width:0;">
              <span class="char-dot"></span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${U().escapeHtml(meta.name)}</span>
            </span>
            <span class="char-count-badge">${items.length}</span>
          </div>
          <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;">
            <span>${U().escapeHtml(meta.sceneLabel || meta.actor || "")}</span>
            <span>${pct}%</span>
          </div>
          <div class="char-mini-bar"><div class="char-mini-fill" style="width:${pct}%;"></div></div>
        </button>
      `;
    });

    if (myChars.length > 1) {
      const allItems = E().buildCueItems(script, myChars);
      const allMastered = allItems.filter(it => S().getLineProgress(script.id, it.id).mastery >= 75).length;
      const allPct = allItems.length ? Math.round((allMastered / allItems.length) * 100) : 0;
      const active = data.activeCharacterFilter === "ALL_MINE";

      pills.push(`
        <button
          class="char-pill-btn ${active ? "active" : ""}"
          style="--char-accent:#F59E0B;"
          data-action="select-char"
          data-char="ALL_MINE"
        >
          <div class="char-pill-top">
            <span style="display:flex;align-items:center;gap:6px;">
              <span class="char-dot"></span>
              <span>Todos mis papeles</span>
            </span>
            <span class="char-count-badge">${allItems.length}</span>
          </div>
          <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;">
            <span>Repertorio completo</span>
            <span>${allPct}%</span>
          </div>
          <div class="char-mini-bar"><div class="char-mini-fill" style="width:${allPct}%;"></div></div>
        </button>
      `);
    }

    return pills.join("");
  }

  // ================= VISTA 1: RUTA DUOLINGO =================
  function renderPathView(app) {
    const { script, data, allItems } = app;
    const profile = data.profile;
    const dailyPct = Math.min(100, Math.round((profile.dailyXp / (profile.dailyGoal || 60)) * 100));

    const doubtsCount = allItems.filter(it => S().getLineProgress(script.id, it.id).doubt).length;
    const masteredCount = allItems.filter(it => S().getLineProgress(script.id, it.id).mastery >= 75).length;
    const overallPct = allItems.length ? Math.round((masteredCount / allItems.length) * 100) : 0;

    // Agrupar items por escena y beat
    const beatsList = [];
    script.scenes.forEach(scene => {
      const sceneBeats = scene.beats || [];
      sceneBeats.forEach(beat => {
        const beatItems = allItems.filter(it => it.sceneId === scene.id && it.beatId === beat.id);
        if (beatItems.length > 0) {
          beatsList.push({ scene, beat, items: beatItems });
        }
      });
    });

    let foundNext = false;
    let lastSceneId = null;

    const nodesHtml = beatsList
      .map(({ scene, beat, items }, idx) => {
        const divider =
          scene.id !== lastSceneId
            ? `<div class="path-scene-divider"><span class="path-scene-pill">🎬 ${U().escapeHtml(scene.title)}</span></div>`
            : "";
        lastSceneId = scene.id;

        const avgMastery = Math.round(
          items.reduce((sum, it) => sum + S().getLineProgress(script.id, it.id).mastery, 0) / items.length
        );
        const stars = avgMastery >= 85 ? 3 : avgMastery >= 50 ? 2 : avgMastery >= 20 ? 1 : 0;
        const isNext = !foundNext && avgMastery < 85;
        if (isNext) foundNext = true;

        const firstItem = items[0];
        const lastItem = items[items.length - 1];
        const accent = COLOR_HEX[firstItem.color] || COLOR_HEX.amber;
        const r = 36;
        const circ = 2 * Math.PI * r;
        const dashOffset = circ - (avgMastery / 100) * circ;

        const starsStr = "★".repeat(stars) + "☆".repeat(3 - stars);

        return `
          ${divider}
          <div class="path-node-wrap ${isNext ? "is-next" : ""}">
            <button
              class="node-circle-btn"
              data-action="start-beat-lesson"
              data-scene-id="${U().escapeHtml(scene.id)}"
              data-beat-id="${U().escapeHtml(beat.id)}"
              title="Iniciar Lección Duolingo de este bloque"
            >
              <svg class="node-ring-svg" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="6" />
                <circle
                  cx="40" cy="40" r="${r}" fill="none"
                  stroke="${accent}" stroke-width="6" stroke-linecap="round"
                  stroke-dasharray="${circ.toFixed(1)}"
                  stroke-dashoffset="${dashOffset.toFixed(1)}"
                />
              </svg>
              <span style="font-size:15px;">${idx + 1}</span>
              <span class="node-stars" style="color:${stars > 0 ? "#FBBF24" : "var(--text-muted)"};">${starsStr}</span>
            </button>

            <div class="node-info">
              <div class="row-between" style="gap:6px;">
                <div class="node-title">${U().escapeHtml(beat.title)}</div>
                <span class="badge ${getBadgeClass(firstItem.color)}">#${firstItem.num}–#${lastItem.num}</span>
              </div>
              <div class="node-sub">${U().escapeHtml(beat.subtitle || `${items.length} intervenciones`)} · ${avgMastery}% dominado</div>
              <div class="node-actions">
                <button class="duo-btn duo-btn-gold duo-btn-sm" data-action="start-beat-lesson" data-scene-id="${U().escapeHtml(scene.id)}" data-beat-id="${U().escapeHtml(beat.id)}">
                  ▶ Lección Duolingo
                </button>
                <button class="mini-chip-btn" data-action="rehearse-beat" data-beat-id="${U().escapeHtml(beat.id)}">🎙️ Pies</button>
                <button class="mini-chip-btn" data-action="mode-beat" data-mode="cloze" data-beat-id="${U().escapeHtml(beat.id)}">🧩 Huecos</button>
                <button class="mini-chip-btn" data-action="mode-beat" data-mode="order" data-beat-id="${U().escapeHtml(beat.id)}">🔤 Ordenar</button>
                <button class="mini-chip-btn" data-action="mode-beat" data-mode="quiz-reply" data-beat-id="${U().escapeHtml(beat.id)}">🎯 Test</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <section class="surface-card dashboard-banner">
        <div style="flex:1;min-width:220px;">
          <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--accent-gold);">
            Meta diaria de ensayo
          </div>
          <div style="font-size:18px;font-weight:800;margin-top:2px;">
            ${profile.dailyXp} / ${profile.dailyGoal || 60} XP hoy
            <span style="font-size:13px;font-weight:600;color:var(--text-secondary);">· ${masteredCount}/${allItems.length} frases dominadas (${overallPct}%)</span>
          </div>
          <div class="daily-progress-track">
            <div class="daily-progress-fill" style="width:${dailyPct}%;"></div>
          </div>
        </div>

        <div class="flex-row">
          <button class="duo-btn duo-btn-green duo-btn-sm" data-action="start-smart-review">
            🧠 Repaso Inteligente ${doubtsCount > 0 ? `(${doubtsCount} dudosas)` : ""}
          </button>
          <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="go-rehearse">
            🎙️ Pie y Réplica
          </button>
        </div>
      </section>

      <div class="path-container">
        ${nodesHtml || `<div class="surface-card" style="padding:32px;text-align:center;">No hay frases asignadas a este personaje.</div>`}
      </div>
    `;
  }

  // ================= VISTA 2: ENSAYAR (Pie y Réplica + Voz + Manos Libres) =================
  function renderRehearseView(app) {
    const { script, allItems, rehearse } = app;

    // Construir lista filtrada según beat, dudosas y orden
    const deck = app.getRehearseDeck();
    const beatsOptions = [];
    script.scenes.forEach(sc => {
      (sc.beats || []).forEach(b => {
        if (allItems.some(it => it.beatId === b.id)) {
          beatsOptions.push({ id: b.id, label: `${sc.title} · ${b.title}` });
        }
      });
    });

    const toolbarHtml = `
      <div class="rehearsal-toolbar">
        <div class="flex-row">
          <select class="app-select" style="width:auto;min-width:190px;padding:7px 12px;font-size:12px;font-weight:700;" data-action="rehearse-beat-filter">
            <option value="ALL" ${rehearse.beatFilter === "ALL" ? "selected" : ""}>Todos los bloques (${allItems.length})</option>
            ${beatsOptions
              .map(
                b =>
                  `<option value="${U().escapeHtml(b.id)}" ${rehearse.beatFilter === b.id ? "selected" : ""}>${U().escapeHtml(
                    b.label
                  )}</option>`
              )
              .join("")}
          </select>

          <div class="segmented">
            <button class="seg-btn ${rehearse.order === "seq" ? "active" : ""}" data-action="rehearse-order" data-order="seq">Secuencial</button>
            <button class="seg-btn ${rehearse.order === "rand" ? "active" : ""}" data-action="rehearse-order" data-order="rand">Aleatorio</button>
          </div>
        </div>

        <div class="flex-row">
          <button class="duo-btn duo-btn-sm ${rehearse.onlyDoubts ? "duo-btn-gold" : "duo-btn-ghost"}" data-action="rehearse-toggle-doubts">
            ⭐ Dudosas
          </button>
          <button class="duo-btn duo-btn-sm ${rehearse.handsFreeActive ? "duo-btn-rose" : "duo-btn-sky"}" data-action="toggle-handsfree">
            ${rehearse.handsFreeActive ? "⏹ Parar Manos Libres" : "🎧 Manos Libres"}
          </button>
        </div>
      </div>
    `;

    if (deck.length === 0) {
      return `
        ${toolbarHtml}
        <div class="surface-card" style="padding:36px;text-align:center;">
          <div style="font-size:32px;margin-bottom:8px;">⭐</div>
          <h3 style="margin:0 0 6px;">No hay frases en este filtro</h3>
          <p style="margin:0 0 18px;color:var(--text-secondary);font-size:14px;">
            Marca alguna réplica como dudosa o desactiva el filtro para ver todo tu guion.
          </p>
          <button class="duo-btn duo-btn-gold" data-action="rehearse-clear-filters">Ver todas las réplicas</button>
        </div>
      `;
    }

    const idx = Math.min(rehearse.index, deck.length - 1);
    const item = deck[idx];
    const prog = S().getLineProgress(script.id, item.id);
    const pct = Math.round(((idx + 1) / deck.length) * 100);

    // Pista escalonada de la réplica
    let replyBodyHtml = "";
    if (rehearse.revealLevel === 0) {
      replyBodyHtml = `
        <div class="reply-hidden-box" data-action="rehearse-step-reveal">
          <button class="duo-btn duo-btn-gold" type="button">👁️ Mostrar mi réplica</button>
          <p style="margin:10px 0 0;font-size:12px;color:var(--text-secondary);">
            Dila en voz alta tras el pie y pulsa aquí (o barra espaciadora) · También puedes usar pistas abajo
          </p>
        </div>
      `;
    } else if (rehearse.revealLevel === 1) {
      // Solo iniciales
      const tokens = U().tokenizeDialogue(item.reply);
      const masked = tokens
        .map(t => {
          if (t.type === "tag") return `<span class="costume-tag">${U().escapeHtml(t.text.slice(1, -1))}</span>`;
          if (t.type === "dir") return `<span class="stage-dir">${U().escapeHtml(t.text)}</span>`;
          if (t.type === "word") {
            const dots = "•".repeat(Math.max(1, Math.min(5, t.text.length - 1)));
            return `<strong>${U().escapeHtml(t.text.charAt(0))}</strong><span style="color:var(--text-muted);">${dots}</span>`;
          }
          return U().escapeHtml(t.text);
        })
        .join("");
      replyBodyHtml = `
        <div class="reply-box">
          <div class="row-between" style="margin-bottom:8px;">
            <span class="badge badge-amber">Pista: Solo iniciales</span>
            <button class="mini-chip-btn" data-action="rehearse-set-reveal" data-level="3">Ver todo</button>
          </div>
          <div class="script-reply-text">${masked}</div>
        </div>
      `;
    } else if (rehearse.revealLevel === 2) {
      // 50% palabras visibles
      const tokens = U().tokenizeDialogue(item.reply);
      let wCount = 0;
      const half = tokens
        .map(t => {
          if (t.type === "tag") return `<span class="costume-tag">${U().escapeHtml(t.text.slice(1, -1))}</span>`;
          if (t.type === "dir") return `<span class="stage-dir">${U().escapeHtml(t.text)}</span>`;
          if (t.type === "word") {
            wCount++;
            if (wCount % 2 === 1) return U().escapeHtml(t.text);
            return `<span style="color:var(--accent-gold);border-bottom:2px dashed var(--border-strong);padding:0 4px;">${U().escapeHtml(
              t.text.charAt(0)
            )}___</span>`;
          }
          return U().escapeHtml(t.text);
        })
        .join("");
      replyBodyHtml = `
        <div class="reply-box">
          <div class="row-between" style="margin-bottom:8px;">
            <span class="badge badge-amber">Pista: 50% palabras</span>
            <button class="mini-chip-btn" data-action="rehearse-set-reveal" data-level="3">Ver todo</button>
          </div>
          <div class="script-reply-text">${half}</div>
        </div>
      `;
    } else {
      replyBodyHtml = `
        <div class="reply-box" style="border-color:${COLOR_HEX[item.color] || "var(--accent-gold)"};">
          <div class="row-between" style="margin-bottom:10px;">
            <span class="badge ${getBadgeClass(item.color)}">Tu réplica · ${U().escapeHtml(item.characterName)}</span>
            <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="speak-rehearse-reply">🔊 Escuchar</button>
          </div>
          <div class="script-reply-text" style="font-weight:600;">${U().formatTheatricalText(item.reply)}</div>
        </div>
      `;
    }

    const sttSupported = SP().isRecognitionSupported();
    const voiceEvalHtml = rehearse.voiceEval
      ? `
        <div style="margin-top:12px;padding:12px 14px;border-radius:14px;background:var(--bg-inset);border:1px solid var(--border-subtle);">
          <div class="row-between" style="margin-bottom:6px;">
            <span style="font-size:12px;font-weight:800;">Coincidencia vocal: <span style="color:${
              rehearse.voiceEval.scorePct >= 75 ? "var(--accent-green)" : "var(--accent-gold)"
            };">${rehearse.voiceEval.scorePct}%</span></span>
            <span style="font-size:11px;color:var(--text-secondary);">Dijiste: "${U().escapeHtml(rehearse.voiceTranscript || "")}"</span>
          </div>
          <div>
            ${rehearse.voiceEval.words
              .map(w => `<span class="word-eval-chip word-${w.status}">${U().escapeHtml(w.word)}</span>`)
              .join("")}
          </div>
        </div>
      `
      : rehearse.voiceTranscript
      ? `<div style="margin-top:10px;font-size:12px;color:var(--text-secondary);">🎙️ Escuchando: "${U().escapeHtml(
          rehearse.voiceTranscript
        )}"</div>`
      : "";

    const handsFreeBanner = rehearse.handsFreeActive
      ? `
        <div style="margin-bottom:14px;padding:12px 16px;border-radius:16px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);" class="row-between">
          <div>
            <strong style="font-size:13px;color:var(--accent-sky);">🎧 Ensayo Manos Libres activo</strong>
            <div style="font-size:12px;color:var(--text-secondary);">${U().escapeHtml(
              rehearse.handsFreeStatus || "Reproduciendo pie..."
            )}</div>
          </div>
          ${
            rehearse.handsFreeCountdown > 0
              ? `<span class="badge badge-sky" style="font-size:14px;padding:6px 12px;">⏱ ${rehearse.handsFreeCountdown}s</span>`
              : ""
          }
        </div>
      `
      : "";

    return `
      ${toolbarHtml}
      ${handsFreeBanner}

      <article class="surface-card" style="overflow:hidden;border-top:4px solid ${COLOR_HEX[item.color] || "var(--accent-gold)"};">
        <div style="height:5px;background:var(--bg-inset);">
          <div style="height:100%;width:${pct}%;background:${COLOR_HEX[item.color] || "var(--accent-gold)"};transition:width 0.25s;"></div>
        </div>

        <div style="padding:20px 22px;">
          <!-- Cabecera de tarjeta -->
          <div class="row-between" style="margin-bottom:14px;">
            <div class="flex-row">
              <span class="badge ${getBadgeClass(item.color)}">${U().escapeHtml(item.sceneTitle)} · ${U().escapeHtml(
      item.characterName
    )} #${item.num}</span>
              ${prog.mastery >= 75 ? `<span class="badge badge-green">✓ Dominada (${prog.mastery}%)</span>` : ""}
              ${prog.doubt ? `<span class="badge badge-amber">★ Dudosa</span>` : ""}
            </div>
            <span class="badge">${idx + 1} / ${deck.length}</span>
          </div>

          <!-- BLOQUE PIE -->
          <div class="cue-box">
            <div class="row-between" style="margin-bottom:10px;">
              <span style="font-size:11px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:var(--text-secondary);">
                🎯 Tu pie · ${U().escapeHtml(item.cueSpeaker)}
              </span>
              <div class="flex-row">
                <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:var(--text-secondary);cursor:pointer;">
                  <input type="checkbox" ${app.data.settings.autoSpeakCue ? "checked" : ""} data-action="toggle-auto-cue" />
                  Auto-pie
                </label>
                <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="speak-rehearse-cue">🔊 Escuchar pie</button>
              </div>
            </div>

            ${
              item.context
                ? `<div style="margin-bottom:10px;padding:8px 12px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.28);font-size:12px;font-weight:600;color:var(--accent-gold);">
                    🎬 ${U().escapeHtml(item.context)}
                  </div>`
                : ""
            }

            <div class="script-text">${formatCueHtml(item)}</div>
          </div>

          <!-- Selector de nivel de pista -->
          <div class="row-between" style="margin-bottom:12px;">
            <div class="segmented">
              <button class="seg-btn ${rehearse.revealLevel === 0 ? "active" : ""}" data-action="rehearse-set-reveal" data-level="0">Oculto</button>
              <button class="seg-btn ${rehearse.revealLevel === 1 ? "active" : ""}" data-action="rehearse-set-reveal" data-level="1">Iniciales</button>
              <button class="seg-btn ${rehearse.revealLevel === 2 ? "active" : ""}" data-action="rehearse-set-reveal" data-level="2">50% Pistas</button>
              <button class="seg-btn ${rehearse.revealLevel === 3 ? "active" : ""}" data-action="rehearse-set-reveal" data-level="3">Todo</button>
            </div>

            ${
              sttSupported
                ? `<button class="duo-btn duo-btn-sm ${rehearse.isListening ? "mic-listening" : "duo-btn-ghost"}" data-action="toggle-mic-check">
                    ${rehearse.isListening ? "⏹ Parar micro" : "🎤 Comprobar con voz"}
                  </button>`
                : ""
            }
          </div>

          ${replyBodyHtml}
          ${voiceEvalHtml}

          <!-- Nota actoral personal -->
          <div style="margin-top:14px;">
            <input
              type="text"
              class="app-input"
              style="font-size:12px;padding:8px 12px;"
              placeholder="📝 Nota actoral personal (ej. entrar por la derecha, tono irónico, pausa de 2s)..."
              value="${U().escapeHtml(prog.note || "")}"
              data-action="save-line-note"
              data-line-id="${U().escapeHtml(item.id)}"
            />
          </div>

          <!-- Autoevaluación -->
          <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:8px;margin-top:14px;">
            <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="rehearse-rate" data-rate="again">
              🔁 Otra vez
            </button>
            <button class="duo-btn ${prog.doubt ? "duo-btn-gold" : "duo-btn-ghost"} duo-btn-sm" data-action="rehearse-rate" data-rate="doubt">
              ⭐ Dudosa
            </button>
            <button class="duo-btn duo-btn-green duo-btn-sm" data-action="rehearse-rate" data-rate="mastered">
              ✓ ¡Clavada! (+10 XP)
            </button>
          </div>

          <!-- Navegación inferior -->
          <div class="row-between" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border-subtle);">
            <button class="duo-btn duo-btn-ghost duo-btn-sm" ${idx === 0 ? "disabled" : ""} data-action="rehearse-prev">
              ← Anterior
            </button>
            <button class="mini-chip-btn" data-action="rehearse-restart">Reiniciar ronda</button>
            <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="rehearse-next">
              Siguiente →
            </button>
          </div>
        </div>
      </article>
    `;
  }

  // ================= VISTA 3: MODOS DE ENTRENAMIENTO =================
  function renderModesView(app) {
    const { script, allItems, modesConfig } = app;
    const beatsOptions = [];
    script.scenes.forEach(sc => {
      (sc.beats || []).forEach(b => {
        if (allItems.some(it => it.beatId === b.id)) {
          beatsOptions.push({ id: b.id, label: `${sc.title} · ${b.title}` });
        }
      });
    });

    const filteredCount = app.getModesScopeItems().length;

    return `
      <section class="surface-card" style="padding:18px 20px;margin-bottom:18px;">
        <div class="row-between">
          <div>
            <h2 style="margin:0 0 4px;font-size:17px;font-weight:800;">Configura tu entrenamiento</h2>
            <p style="margin:0;font-size:12px;color:var(--text-secondary);">
              Alcance actual: <strong>${filteredCount}</strong> intervenciones seleccionadas
            </p>
          </div>

          <div class="flex-row">
            <select class="app-select" style="width:auto;min-width:190px;padding:8px 12px;font-size:12px;font-weight:700;" data-action="modes-beat-filter">
              <option value="ALL" ${modesConfig.beatFilter === "ALL" ? "selected" : ""}>Todo el personaje (${allItems.length})</option>
              <option value="DOUBTS" ${modesConfig.beatFilter === "DOUBTS" ? "selected" : ""}>Solo Dudosas ⭐</option>
              <option value="WEAK" ${modesConfig.beatFilter === "WEAK" ? "selected" : ""}>Las que peor llevo 🧠</option>
              ${beatsOptions
                .map(
                  b =>
                    `<option value="${U().escapeHtml(b.id)}" ${modesConfig.beatFilter === b.id ? "selected" : ""}>${U().escapeHtml(
                      b.label
                    )}</option>`
                )
                .join("")}
            </select>

            <select class="app-select" style="width:auto;padding:8px 12px;font-size:12px;font-weight:700;" data-action="modes-cloze-diff" title="Dificultad de huecos">
              <option value="easy" ${modesConfig.clozeDifficulty === "easy" ? "selected" : ""}>Huecos: Fácil (25%)</option>
              <option value="medium" ${modesConfig.clozeDifficulty === "medium" ? "selected" : ""}>Huecos: Medio (50%)</option>
              <option value="hard" ${modesConfig.clozeDifficulty === "hard" ? "selected" : ""}>Huecos: Difícil (75%)</option>
            </select>
          </div>
        </div>
      </section>

      <div class="modes-grid">
        <button class="mode-card" data-action="launch-mode" data-mode="mixed">
          <div class="mode-icon">🦉</div>
          <div>
            <div style="font-size:16px;font-weight:800;margin-bottom:4px;">Lección Mixta (Duolingo)</div>
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.45;">
              Combina test, completar huecos, ordenar frases e iniciales en una sesión guiada con racha y XP.
            </div>
          </div>
          <span class="badge badge-amber">Recomendado · 10-14 pasos</span>
        </button>

        <button class="mode-card" data-action="launch-mode" data-mode="cloze">
          <div class="mode-icon">🧩</div>
          <div>
            <div style="font-size:16px;font-weight:800;margin-bottom:4px;">Completar Huecos</div>
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.45;">
              Rellena las palabras clave que faltan en tu réplica usando el banco de palabras o escribiendo.
            </div>
          </div>
          <span class="badge badge-green">Memoria activa</span>
        </button>

        <button class="mode-card" data-action="launch-mode" data-mode="order">
          <div class="mode-icon">🔤</div>
          <div>
            <div style="font-size:16px;font-weight:800;margin-bottom:4px;">Ordenar la Frase</div>
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.45;">
              Construye tu intervención tocando las fichas de palabras o bloques en el orden exacto del guion.
            </div>
          </div>
          <span class="badge badge-sky">Estructura literal</span>
        </button>

        <button class="mode-card" data-action="launch-mode" data-mode="quiz-reply">
          <div class="mode-icon">🎯</div>
          <div>
            <div style="font-size:16px;font-weight:800;margin-bottom:4px;">Test: ¿Qué respondes?</div>
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.45;">
              Escucha o lee el pie del compañero y elige tu respuesta correcta entre 4 opciones del personaje.
            </div>
          </div>
          <span class="badge badge-rose">Reflejo rápido</span>
        </button>

        <button class="mode-card" data-action="launch-mode" data-mode="quiz-cue">
          <div class="mode-icon">🔄</div>
          <div>
            <div style="font-size:16px;font-weight:800;margin-bottom:4px;">Test Inverso: ¿Cuál es tu pie?</div>
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.45;">
              Ves tu propia frase y tienes que recordar qué dice tu compañero justo antes para darte pie.
            </div>
          </div>
          <span class="badge badge-violet">¡Clave para no perderte!</span>
        </button>

        <button class="mode-card" data-action="launch-mode" data-mode="first-letter">
          <div class="mode-icon">⌨️</div>
          <div>
            <div style="font-size:16px;font-weight:800;margin-bottom:4px;">Iniciales Rápidas / Memoria</div>
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.45;">
              Pulsa la primera letra de cada palabra para ir desbloqueando la frase completa palabra a palabra.
            </div>
          </div>
          <span class="badge badge-teal">Método profesional</span>
        </button>
      </div>
    `;
  }

  // ================= VISTA 4: LIBRETO COMPLETO + AUDIO ESCENA =================
  function renderScriptView(app) {
    const { script, libreto } = app;
    const scenes = script.scenes || [];
    const activeScene = scenes.find(s => s.id === libreto.sceneId) || scenes[0];
    if (!activeScene) return `<div class="surface-card" style="padding:32px;text-align:center;">Sin escenas.</div>`;

    const mySet = new Set(script.myCharacters || []);
    const q = (libreto.search || "").trim().toLowerCase();

    const turns = activeScene.turns.filter(turn => {
      if (libreto.onlyDoubts && turn.type === "line") {
        const prog = S().getLineProgress(script.id, turn.id);
        if (!prog.doubt) return false;
      }
      if (q) {
        const hay = `${turn.speaker} ${turn.text}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const turnsHtml = turns
      .map(turn => {
        if (turn.type === "stage") {
          return `
            <div class="libreto-turn ${libreto.playingTurnId === turn.id ? "is-playing" : ""}" style="background:var(--bg-inset);border-style:dashed;">
              <div class="script-text stage-dir">${U().escapeHtml(turn.text)}</div>
            </div>
          `;
        }

        const meta = E().getCharMeta(script, turn.speaker);
        const isMine = mySet.has(turn.speaker);
        const prog = S().getLineProgress(script.id, turn.id);
        const isBlurred = isMine && libreto.hideMine && !libreto.peekedIds.has(turn.id);
        const isPlaying = libreto.playingTurnId === turn.id;
        const accent = COLOR_HEX[meta.color] || COLOR_HEX.amber;

        return `
          <div
            class="libreto-turn ${isPlaying ? "is-playing" : ""}"
            style="${isMine ? `border-left:4px solid ${accent};` : ""}"
          >
            <div class="row-between" style="margin-bottom:8px;">
              <div class="flex-row">
                <span class="badge ${getBadgeClass(meta.color)}">${U().escapeHtml(meta.name)}${
          meta.actor ? ` (${U().escapeHtml(meta.actor)})` : ""
        }</span>
                ${isMine ? `<span class="badge badge-amber">Tu papel</span>` : ""}
                ${prog.doubt ? `<span class="badge badge-rose">★ Dudosa</span>` : ""}
              </div>

              <div class="flex-row">
                <button class="mini-chip-btn" data-action="libreto-speak-turn" data-turn-id="${U().escapeHtml(turn.id)}" title="Escuchar esta intervención">
                  🔊
                </button>
                ${
                  isMine
                    ? `
                    <button class="mini-chip-btn" data-action="libreto-toggle-doubt" data-turn-id="${U().escapeHtml(turn.id)}">
                      ${prog.doubt ? "★ Dudosa" : "☆ Marcar"}
                    </button>
                    <button class="mini-chip-btn" data-action="libreto-jump" data-turn-id="${U().escapeHtml(turn.id)}" data-char="${U().escapeHtml(
                        turn.speaker
                      )}">
                      🎙️ Ensayar aquí
                    </button>
                  `
                    : ""
                }
              </div>
            </div>

            <div
              class="script-text ${isBlurred ? "libreto-blur" : ""}"
              ${isBlurred ? `data-action="libreto-peek" data-turn-id="${U().escapeHtml(turn.id)}" title="Pulsa para ver tu réplica"` : ""}
            >
              ${U().formatTheatricalText(turn.text)}
            </div>

            ${
              prog.note
                ? `<div style="margin-top:8px;font-size:12px;color:var(--accent-gold);">📝 ${U().escapeHtml(prog.note)}</div>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    return `
      <section class="surface-card" style="padding:16px 18px;margin-bottom:14px;">
        <div class="row-between" style="margin-bottom:12px;">
          <div class="segmented">
            ${scenes
              .map(
                sc =>
                  `<button class="seg-btn ${sc.id === activeScene.id ? "active" : ""}" data-action="libreto-scene" data-scene-id="${U().escapeHtml(
                    sc.id
                  )}">${U().escapeHtml(sc.title)}</button>`
              )
              .join("")}
          </div>

          <div class="flex-row">
            <button class="duo-btn duo-btn-sm ${libreto.hideMine ? "duo-btn-gold" : "duo-btn-ghost"}" data-action="libreto-toggle-hide">
              ${libreto.hideMine ? "👁️ Mostrar mis réplicas" : "🙈 Tapar mis réplicas"}
            </button>
            <button class="duo-btn duo-btn-sm ${libreto.onlyDoubts ? "duo-btn-rose" : "duo-btn-ghost"}" data-action="libreto-toggle-doubts">
              ⭐ Solo dudosas
            </button>
          </div>
        </div>

        <div class="row-between" style="gap:10px;">
          <input
            type="search"
            id="libretoSearchInput"
            class="app-input"
            style="flex:1;min-width:200px;"
            placeholder="🔍 Buscar frase, palabra o personaje..."
            value="${U().escapeHtml(libreto.search)}"
            data-action="libreto-search"
          />

          <div class="flex-row">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-secondary);cursor:pointer;">
              <input type="checkbox" ${libreto.muteMineAudio ? "checked" : ""} data-action="libreto-toggle-mute-mine" />
              Solo pies (silenciar mis líneas)
            </label>
            ${
              libreto.isPlayingScene
                ? `<button class="duo-btn duo-btn-rose duo-btn-sm" data-action="libreto-stop-audio">⏹ Parar audio</button>`
                : `<button class="duo-btn duo-btn-sky duo-btn-sm" data-action="libreto-play-audio">▶ Reproducir escena</button>`
            }
          </div>
        </div>

        ${
          libreto.isPlayingScene && libreto.countdown > 0
            ? `<div style="margin-top:10px;padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.35);font-size:13px;font-weight:700;" class="row-between">
                <span>🎭 ¡Tu turno! Di tu réplica en voz alta...</span>
                <span class="badge badge-amber" style="font-size:13px;">⏱ ${libreto.countdown}s</span>
              </div>`
            : ""
        }
      </section>

      <div style="display:flex;flex-direction:column;gap:10px;">
        ${turnsHtml || `<div class="surface-card" style="padding:32px;text-align:center;color:var(--text-secondary);">No hay intervenciones con este filtro.</div>`}
      </div>
    `;
  }

  // ================= OVERLAY DE SESIÓN ACTIVA DUOLINGO =================
  function renderSessionOverlay(app) {
    const sess = app.session;
    if (!sess) return "";

    if (sess.finished) {
      const totalAnswered = sess.totalInitial;
      const accuracy = totalAnswered > 0 ? Math.max(0, Math.round(((totalAnswered - sess.wrongIds.length) / totalAnswered) * 100)) : 100;
      const wrongCount = sess.wrongIds.length;

      return `
        <div class="session-body" style="display:flex;align-items:center;justify-content:center;padding:24px;">
          <div class="surface-card" style="max-width:520px;width:100%;padding:34px 26px;text-align:center;">
            <div style="font-size:52px;margin-bottom:10px;">🏆</div>
            <div class="badge badge-amber" style="margin-bottom:10px;">${U().escapeHtml(sess.title)} completada</div>
            <h2 style="margin:0 0 8px;font-size:28px;font-weight:900;">¡Escena superada!</h2>
            <p style="margin:0 0 24px;color:var(--text-secondary);font-size:14px;">
              Has entrenado ${totalAnswered} intervenciones con una precisión del <strong>${accuracy}%</strong>.
            </p>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:24px;">
              <div style="padding:14px 8px;border-radius:16px;background:var(--bg-inset);border:1px solid var(--border-subtle);">
                <div style="font-size:20px;font-weight:900;color:var(--accent-gold);">+${sess.xpEarned}</div>
                <div style="font-size:11px;color:var(--text-secondary);font-weight:700;">XP Ganados</div>
              </div>
              <div style="padding:14px 8px;border-radius:16px;background:var(--bg-inset);border:1px solid var(--border-subtle);">
                <div style="font-size:20px;font-weight:900;color:var(--accent-green);">${accuracy}%</div>
                <div style="font-size:11px;color:var(--text-secondary);font-weight:700;">Precisión</div>
              </div>
              <div style="padding:14px 8px;border-radius:16px;background:var(--bg-inset);border:1px solid var(--border-subtle);">
                <div style="font-size:20px;font-weight:900;color:var(--accent-sky);">🔥 ${sess.bestCombo}</div>
                <div style="font-size:11px;color:var(--text-secondary);font-weight:700;">Mejor Racha</div>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              ${
                wrongCount > 0
                  ? `<button class="duo-btn duo-btn-rose" data-action="session-retry-wrong">🔁 Repasar las ${wrongCount} falladas</button>`
                  : ""
              }
              <button class="duo-btn duo-btn-green" data-action="session-close">Continuar</button>
            </div>
          </div>
        </div>
      `;
    }

    const ex = sess.queue[sess.index];
    const item = ex.item;
    const pct = Math.round((sess.index / sess.queue.length) * 100);
    const heartsHtml = app.data.settings.heartsEnabled
      ? `<span class="stat-pill" style="color:#FB7185;">❤️ ${sess.hearts}</span>`
      : "";

    let promptHtml = "";
    let bodyHtml = "";

    if (ex.type === "quiz-reply" || ex.type === "quiz-cue") {
      const isCueMode = ex.type === "quiz-cue";
      promptHtml = isCueMode
        ? `¿Qué frase de tu compañero te da pie para decir esto?`
        : `Elige tu réplica correcta tras este pie:`;

      const cueCard = isCueMode
        ? `
          <div class="cue-box" style="border-left:4px solid ${COLOR_HEX[item.color] || "var(--accent-gold)"};">
            <div style="font-size:11px;font-weight:800;color:var(--accent-gold);text-transform:uppercase;margin-bottom:6px;">
              Tu réplica · ${U().escapeHtml(item.characterName)} #${item.num}
            </div>
            <div class="script-reply-text">${U().formatTheatricalText(item.reply)}</div>
          </div>
        `
        : `
          <div class="cue-box">
            <div class="row-between" style="margin-bottom:8px;">
              <span style="font-size:11px;font-weight:800;color:var(--text-secondary);text-transform:uppercase;">
                🎯 Pie · ${U().escapeHtml(item.cueSpeaker)}
              </span>
              <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="session-speak-cue">🔊 Escuchar pie</button>
            </div>
            ${
              item.context
                ? `<div style="margin-bottom:8px;font-size:12px;color:var(--accent-gold);font-weight:600;">🎬 ${U().escapeHtml(
                    item.context
                  )}</div>`
                : ""
            }
            <div class="script-text">${formatCueHtml(item)}</div>
          </div>
        `;

      const letters = ["A", "B", "C", "D"];
      const optionsHtml = ex.options
        .map((opt, oIdx) => {
          let cls = "";
          if (sess.checked) {
            if (opt.isCorrect) cls = "correct";
            else if (sess.quizSelected === oIdx) cls = "wrong";
          } else if (sess.quizSelected === oIdx) {
            cls = "selected";
          }

          return `
            <button
              class="quiz-option-btn ${cls}"
              data-action="session-quiz-select"
              data-idx="${oIdx}"
              ${sess.checked ? "disabled" : ""}
            >
              <span class="quiz-letter">${letters[oIdx]}</span>
              <span class="script-text" style="line-height:1.45;">
                ${isCueMode ? `<strong style="font-size:0.8em;color:var(--text-secondary);margin-right:4px;">${U().escapeHtml(opt.speaker)}:</strong>` : ""}
                ${U().formatTheatricalText(opt.text)}
              </span>
            </button>
          `;
        })
        .join("");

      bodyHtml = `${cueCard}<div style="display:flex;flex-direction:column;gap:10px;">${optionsHtml}</div>`;
    } else if (ex.type === "cloze") {
      promptHtml = `Completa los huecos de tu réplica:`;
      const activeBlank = sess.clozeActiveBlank;

      const sentenceHtml = ex.segments
        .map(seg => {
          if (seg.type === "tag") return `<span class="costume-tag">${U().escapeHtml(seg.text.slice(1, -1))}</span>`;
          if (seg.type === "dir") return `<span class="stage-dir">${U().escapeHtml(seg.text)}</span>`;
          if (seg.type !== "blank") return U().escapeHtml(seg.text);

          const bi = seg.blankIndex;
          const userVal = sess.clozeAnswers[bi];
          if (sess.clozeTypingMode) {
            const isCorrect =
              sess.checked && U().normalizeForCompare(userVal || "") === seg.cleanAnswer;
            const style = sess.checked
              ? isCorrect
                ? "border-color:var(--accent-green);color:#34D399;"
                : "border-color:#F43F5E;color:#FDA4AF;"
              : "";
            return `<input
              type="text"
              class="cloze-inline-input"
              style="${style}"
              value="${U().escapeHtml(userVal || "")}"
              placeholder="..."
              data-action="cloze-type-input"
              data-blank-idx="${bi}"
              ${sess.checked ? "disabled" : ""}
            />`;
          }

          const chosenChip = userVal != null ? ex.bank.find(c => c.chipId === userVal) : null;
          let slotCls = chosenChip ? "filled" : "";
          if (!sess.checked && activeBlank === bi) slotCls += " active-slot";
          if (sess.checked) {
            const ok = chosenChip && chosenChip.clean === seg.cleanAnswer;
            slotCls += ok ? " correct" : " wrong";
          }

          return `<button
            type="button"
            class="cloze-slot ${slotCls}"
            data-action="cloze-slot-click"
            data-blank-idx="${bi}"
            ${sess.checked ? "disabled" : ""}
          >${chosenChip ? U().escapeHtml(chosenChip.text) : `____`}</button>`;
        })
        .join("");

      const usedChipIds = new Set(Object.values(sess.clozeAnswers || {}));
      const bankHtml = !sess.clozeTypingMode
        ? `
          <div class="tile-bank" style="margin-top:16px;">
            ${ex.bank
              .map(chip => {
                const isUsed = usedChipIds.has(chip.chipId);
                return `<button
                  type="button"
                  class="word-tile ${isUsed ? "used" : ""}"
                  data-action="cloze-chip-click"
                  data-chip-id="${U().escapeHtml(chip.chipId)}"
                  ${sess.checked || isUsed ? "disabled" : ""}
                >${U().escapeHtml(chip.text)}</button>`;
              })
              .join("")}
          </div>
        `
        : "";

      bodyHtml = `
        <div class="cue-box">
          <div class="row-between" style="margin-bottom:8px;">
            <span style="font-size:11px;font-weight:800;color:var(--text-secondary);text-transform:uppercase;">
              🎯 Pie · ${U().escapeHtml(item.cueSpeaker)}
            </span>
            <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="session-speak-cue">🔊 Escuchar pie</button>
          </div>
          <div class="script-text">${formatCueHtml(item)}</div>
        </div>

        <div class="surface-card" style="padding:18px 20px;">
          <div class="row-between" style="margin-bottom:12px;">
            <span class="badge ${getBadgeClass(item.color)}">${U().escapeHtml(item.characterName)} #${item.num}</span>
            <button class="mini-chip-btn" data-action="cloze-toggle-typing" ${sess.checked ? "disabled" : ""}>
              ${sess.clozeTypingMode ? "🧩 Usar banco de palabras" : "⌨️ Escribir palabras"}
            </button>
          </div>
          <div class="script-reply-text" style="line-height:2;">${sentenceHtml}</div>
          ${bankHtml}
        </div>
      `;
    } else if (ex.type === "order") {
      promptHtml = `Ordena los bloques para formar tu réplica exacta:`;
      const selectedIds = sess.orderSelected || [];
      const selectedTiles = selectedIds.map(id => ex.shuffledTiles.find(t => t.tileId === id)).filter(Boolean);
      const usedSet = new Set(selectedIds);

      const notesHtml =
        ex.stageNotes && ex.stageNotes.length > 0
          ? `<div style="margin-bottom:10px;font-size:12px;">${ex.stageNotes
              .map(n => (n.startsWith("[") ? `<span class="costume-tag">${U().escapeHtml(n.slice(1, -1))}</span>` : `<span class="stage-dir">${U().escapeHtml(n)}</span> `))
              .join(" ")}</div>`
          : "";

      bodyHtml = `
        <div class="cue-box">
          <div class="row-between" style="margin-bottom:8px;">
            <span style="font-size:11px;font-weight:800;color:var(--text-secondary);text-transform:uppercase;">
              🎯 Pie · ${U().escapeHtml(item.cueSpeaker)}
            </span>
            <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="session-speak-cue">🔊 Escuchar pie</button>
          </div>
          <div class="script-text">${formatCueHtml(item)}</div>
        </div>

        <div class="surface-card" style="padding:18px 20px;">
          <div class="row-between" style="margin-bottom:10px;">
            <span class="badge ${getBadgeClass(item.color)}">${U().escapeHtml(item.characterName)} #${item.num}</span>
            <button class="mini-chip-btn" data-action="order-clear" ${sess.checked ? "disabled" : ""}>↺ Vaciar</button>
          </div>
          ${notesHtml}

          <div class="tile-tray">
            ${
              selectedTiles.length === 0
                ? `<span style="color:var(--text-muted);font-size:13px;margin:auto;">Toca los bloques de abajo en orden...</span>`
                : selectedTiles
                    .map(
                      t => `<button type="button" class="word-tile" data-action="order-remove-tile" data-tile-id="${U().escapeHtml(
                        t.tileId
                      )}" ${sess.checked ? "disabled" : ""}>${U().escapeHtml(t.text)}</button>`
                    )
                    .join("")
            }
          </div>

          <div class="tile-bank">
            ${ex.shuffledTiles
              .map(
                t => `<button type="button" class="word-tile ${usedSet.has(t.tileId) ? "used" : ""}" data-action="order-add-tile" data-tile-id="${U().escapeHtml(
                  t.tileId
                )}" ${sess.checked || usedSet.has(t.tileId) ? "disabled" : ""}>${U().escapeHtml(t.text)}</button>`
              )
              .join("")}
          </div>
        </div>
      `;
    } else if (ex.type === "first-letter") {
      promptHtml = `Escribe la inicial de cada palabra para desbloquear tu réplica:`;
      const unlockedCount = sess.flUnlockedCount || 0;
      const totalWords = ex.words.length;

      const tokensHtml = ex.segments
        .map(seg => {
          if (seg.type === "tag") return `<span class="costume-tag">${U().escapeHtml(seg.text.slice(1, -1))}</span>`;
          if (seg.type === "dir") return `<span class="stage-dir">${U().escapeHtml(seg.text)}</span>`;
          if (seg.type !== "word") return U().escapeHtml(seg.text);

          const wi = seg.wordIndex;
          if (wi < unlockedCount) {
            return `<span class="letter-word unlocked">${U().escapeHtml(seg.full)}</span>`;
          }
          if (wi === unlockedCount && !sess.checked) {
            return `<span class="letter-word current">?${"·".repeat(Math.min(4, Math.max(0, seg.full.length - 1)))}</span>`;
          }
          return `<span class="letter-word locked">${"•".repeat(Math.min(5, seg.full.length))}</span>`;
        })
        .join("");

      const doneAll = unlockedCount >= totalWords;
      bodyHtml = `
        <div class="cue-box">
          <div class="row-between" style="margin-bottom:8px;">
            <span style="font-size:11px;font-weight:800;color:var(--text-secondary);text-transform:uppercase;">
              🎯 Pie · ${U().escapeHtml(item.cueSpeaker)}
            </span>
            <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="session-speak-cue">🔊 Escuchar pie</button>
          </div>
          <div class="script-text">${formatCueHtml(item)}</div>
        </div>

        <div class="surface-card" style="padding:18px 20px;">
          <div class="row-between" style="margin-bottom:10px;">
            <span class="badge ${getBadgeClass(item.color)}">${U().escapeHtml(item.characterName)} #${item.num}</span>
            <span class="badge">${unlockedCount} / ${totalWords} palabras (${sess.flMistakes || 0} pistas)</span>
          </div>

          <div class="script-reply-text" style="line-height:2.1;margin-bottom:16px;">${tokensHtml}</div>

          ${
            !doneAll && !sess.checked
              ? `
                <div class="flex-row">
                  <input
                    id="flInput"
                    type="text"
                    class="app-input"
                    style="flex:1;min-width:160px;"
                    placeholder="Teclea aquí las iniciales seguidas..."
                    autocomplete="off"
                    autocorrect="off"
                    spellcheck="false"
                    data-action="fl-input"
                  />
                  <button type="button" class="duo-btn duo-btn-ghost duo-btn-sm" data-action="fl-hint-word">💡 Pista palabra</button>
                </div>
              `
              : `<div class="badge badge-green">✓ ¡Frase completa desbloqueada!</div>`
          }
        </div>
      `;
    }

    // Determinar si se puede pulsar "Comprobar"
    let canCheck = false;
    if (ex.type === "quiz-reply" || ex.type === "quiz-cue") {
      canCheck = sess.quizSelected !== null;
    } else if (ex.type === "cloze") {
      canCheck = ex.blanks.every(b => Boolean((sess.clozeAnswers || {})[b.blankIndex]));
    } else if (ex.type === "order") {
      canCheck = (sess.orderSelected || []).length === ex.solutionTiles.length;
    } else if (ex.type === "first-letter") {
      canCheck = (sess.flUnlockedCount || 0) >= ex.words.length;
    }

    const footerClass = sess.checked ? (sess.lastCorrect ? "is-correct" : "is-wrong") : "";

    return `
      <div class="session-topbar">
        <button class="icon-btn" data-action="session-close" title="Salir de la lección">✕</button>
        <div class="session-progress-track">
          <div class="session-progress-fill" style="width:${pct}%;"></div>
        </div>
        ${sess.combo >= 2 ? `<span class="badge badge-amber">🔥 ${sess.combo}</span>` : ""}
        ${heartsHtml}
      </div>

      <div class="session-body">
        <div class="session-inner">
          <div class="row-between" style="margin-bottom:10px;">
            <h2 style="margin:0;font-size:17px;font-weight:800;">${U().escapeHtml(promptHtml)}</h2>
            <span class="badge">${sess.index + 1} / ${sess.queue.length}</span>
          </div>
          ${bodyHtml}
        </div>
      </div>

      <div class="session-footer ${footerClass}">
        <div class="session-footer-inner">
          ${
            !sess.checked
              ? `
                <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="session-skip">Saltar</button>
                <button class="duo-btn duo-btn-green" style="min-width:160px;" ${canCheck ? "" : "disabled"} data-action="session-check">
                  Comprobar
                </button>
              `
              : `
                <div style="flex:1;min-width:200px;">
                  <div style="font-size:15px;font-weight:900;color:${sess.lastCorrect ? "var(--accent-green)" : "#FDA4AF"};">
                    ${sess.lastCorrect ? "¡Clavada! +10 XP ⚡" : "Casi... Repasa la respuesta correcta:"}
                  </div>
                  ${
                    !sess.lastCorrect
                      ? `<div style="font-size:13px;margin-top:4px;color:var(--text-primary);">${U().formatTheatricalText(
                          ex.type === "quiz-cue" ? item.cue : item.reply
                        )}</div>`
                      : ""
                  }
                </div>
                <button class="duo-btn ${sess.lastCorrect ? "duo-btn-green" : "duo-btn-rose"}" style="min-width:160px;" data-action="session-next">
                  ${sess.index < sess.queue.length - 1 ? "Continuar →" : "Ver resultado 🏆"}
                </button>
              `
          }
        </div>
      </div>
    `;
  }

  // ================= MODAL GESTOR DE GUIONES UNIVERSALES =================
  function renderScriptsModal(app) {
    const { data, scriptsModal } = app;

    const savedListHtml = data.scripts
      .map(sc => {
        const isActive = sc.id === data.activeScriptId;
        const totalLines = sc.scenes.reduce((s, sn) => s + sn.turns.filter(t => t.type === "line").length, 0);
        const myNames = (sc.myCharacters || []).join(", ") || "Ninguno";

        return `
          <div style="padding:14px;border-radius:16px;background:var(--bg-inset);border:1px solid ${
            isActive ? "var(--accent-gold)" : "var(--border-subtle)"
          };">
            <div class="row-between">
              <div>
                <div style="font-size:15px;font-weight:800;">${U().escapeHtml(sc.title)} ${
          isActive ? `<span class="badge badge-amber">Activo</span>` : ""
        }</div>
                <div style="font-size:12px;color:var(--text-secondary);">
                  ${U().escapeHtml(sc.subtitle || "")} · ${sc.scenes.length} escena(s) · ${totalLines} intervenciones
                </div>
                <div style="font-size:11px;color:var(--accent-gold);margin-top:4px;">Mis personajes: ${U().escapeHtml(myNames)}</div>
              </div>

              <div class="flex-row">
                ${
                  !isActive
                    ? `<button class="duo-btn duo-btn-gold duo-btn-sm" data-action="script-activate" data-script-id="${U().escapeHtml(
                        sc.id
                      )}">Usar</button>`
                    : ""
                }
                <button class="mini-chip-btn" data-action="script-edit-chars" data-script-id="${U().escapeHtml(sc.id)}">
                  🎭 Mis personajes
                </button>
                ${
                  !sc.builtIn
                    ? `<button class="mini-chip-btn" style="color:#FDA4AF;" data-action="script-delete" data-script-id="${U().escapeHtml(
                        sc.id
                      )}">🗑️</button>`
                    : ""
                }
              </div>
            </div>

            ${
              scriptsModal.editingScriptId === sc.id
                ? `
                  <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-subtle);">
                    <div style="font-size:12px;font-weight:700;margin-bottom:8px;">Marca los personajes que quieres memorizar:</div>
                    <div class="flex-row" style="margin-bottom:10px;">
                      ${sc.characters
                        .map(
                          ch => `
                            <label style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;background:var(--bg-surface);border:1px solid var(--border-subtle);font-size:12px;cursor:pointer;">
                              <input type="checkbox" class="edit-char-cb" value="${U().escapeHtml(ch.id)}" ${
                            (sc.myCharacters || []).includes(ch.id) ? "checked" : ""
                          } />
                              <span>${U().escapeHtml(ch.name)}</span>
                            </label>
                          `
                        )
                        .join("")}
                    </div>
                    <button class="duo-btn duo-btn-green duo-btn-sm" data-action="script-save-chars" data-script-id="${U().escapeHtml(
                      sc.id
                    )}">Guardar personajes</button>
                  </div>
                `
                : ""
            }
          </div>
        `;
      })
      .join("");

    const previewHtml = scriptsModal.preview
      ? `
        <div style="margin-top:14px;padding:14px;border-radius:16px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.35);">
          <div style="font-size:13px;font-weight:800;color:var(--accent-green);margin-bottom:6px;">
            ✓ Guion detectado: "${U().escapeHtml(scriptsModal.preview.title)}" (${scriptsModal.preview.scenes.length} escenas)
          </div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;">
            Elige qué personaje(s) interpretas tú:
          </div>
          <div class="flex-row" style="margin-bottom:12px;">
            ${scriptsModal.preview.characters
              .map(
                ch => `
                  <label style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;background:var(--bg-surface);border:1px solid var(--border-subtle);font-size:12px;cursor:pointer;">
                    <input type="checkbox" class="preview-char-cb" value="${U().escapeHtml(ch.id)}" ${
                  scriptsModal.preview.myCharacters.includes(ch.id) ? "checked" : ""
                } />
                    <span><strong>${U().escapeHtml(ch.name)}</strong> (${ch.lineCount} frases)</span>
                  </label>
                `
              )
              .join("")}
          </div>
          <button class="duo-btn duo-btn-green" data-action="import-save-preview">💾 Guardar y empezar a ensayar</button>
        </div>
      `
      : "";

    return `
      <div class="modal-sheet">
        <div class="row-between" style="padding-bottom:14px;border-bottom:1px solid var(--border-subtle);margin-bottom:16px;">
          <div>
            <h2 style="margin:0;font-size:18px;font-weight:900;">📚 Mis Guiones (Modo Universal)</h2>
            <p style="margin:2px 0 0;font-size:12px;color:var(--text-secondary);">Cambia de obra o importa cualquier libreto nuevo</p>
          </div>
          <button class="icon-btn" data-action="close-scripts-modal">✕</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:22px;">
          ${savedListHtml}
        </div>

        <div style="padding-top:16px;border-top:1px solid var(--border-subtle);">
          <h3 style="margin:0 0 10px;font-size:15px;font-weight:800;">➕ Añadir nuevo guion</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
            <input id="importTitleInput" type="text" class="app-input" placeholder="Título de la obra (ej. Bodas de Sangre)" value="${U().escapeHtml(
              scriptsModal.titleInput || ""
            )}" />
            <label class="duo-btn duo-btn-ghost duo-btn-sm" style="cursor:pointer;text-align:center;">
              📄 Subir archivo .TXT o .PDF
              <input id="importFileInput" type="file" accept=".txt,.pdf,text/plain,application/pdf" class="hidden" data-action="import-file" />
            </label>
          </div>

          <textarea
            id="importTextArea"
            class="app-textarea"
            rows="6"
            placeholder="Pega aquí tu guion en formato teatral, por ejemplo:&#10;## ESCENA 1: LA DESPEDIDA&#10;JUAN: (Nervioso) Ya ha llegado la hora.&#10;MARÍA: No te vayas todavía..."
          >${U().escapeHtml(scriptsModal.rawText || "")}</textarea>

          <div class="row-between" style="margin-top:10px;">
            <button class="mini-chip-btn" data-action="import-fill-example">✨ Cargar ejemplo</button>
            <button class="duo-btn duo-btn-gold duo-btn-sm" data-action="import-analyze">🔍 Analizar guion</button>
          </div>

          ${
            scriptsModal.error
              ? `<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(244,63,94,0.15);color:#FDA4AF;font-size:12px;">${U().escapeHtml(
                  scriptsModal.error
                )}</div>`
              : ""
          }
          ${previewHtml}
        </div>

        <div style="margin-top:22px;padding-top:16px;border-top:1px solid var(--border-subtle);" class="row-between">
          <span style="font-size:12px;color:var(--text-secondary);font-weight:700;">Copia de seguridad (.json)</span>
          <div class="flex-row">
            <button class="mini-chip-btn" data-action="backup-export">⬇ Exportar todo</button>
            <label class="mini-chip-btn" style="cursor:pointer;">
              ⬆ Importar copia
              <input type="file" accept=".json,application/json" class="hidden" data-action="backup-import" />
            </label>
          </div>
        </div>
      </div>
    `;
  }

  // ================= MODAL AJUSTES =================
  function renderSettingsModal(app) {
    const { data, script } = app;
    const s = data.settings;
    const voices = SP().getVoices();

    return `
      <div class="modal-sheet">
        <div class="row-between" style="padding-bottom:14px;border-bottom:1px solid var(--border-subtle);margin-bottom:18px;">
          <h2 style="margin:0;font-size:18px;font-weight:900;">⚙️ Ajustes de Ensayo</h2>
          <button class="icon-btn" data-action="close-settings-modal">✕</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="row-between">
            <div>
              <div style="font-size:14px;font-weight:700;">Tema visual</div>
              <div style="font-size:12px;color:var(--text-secondary);">Oscuro (ideal ensayo) o Claro</div>
            </div>
            <div class="segmented">
              <button class="seg-btn ${s.theme === "dark" ? "active" : ""}" data-action="set-theme" data-theme="dark">🌙 Oscuro</button>
              <button class="seg-btn ${s.theme === "light" ? "active" : ""}" data-action="set-theme" data-theme="light">☀️ Claro</button>
            </div>
          </div>

          <div class="row-between">
            <div>
              <div style="font-size:14px;font-weight:700;">Tamaño de letra</div>
              <div style="font-size:12px;color:var(--text-secondary);">Escala de lectura del libreto</div>
            </div>
            <div class="flex-row">
              <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="font-down">A-</button>
              <span class="badge badge-amber">${Math.round((s.fontScale || 1) * 100)}%</span>
              <button class="duo-btn duo-btn-ghost duo-btn-sm" data-action="font-up">A+</button>
            </div>
          </div>

          <div class="row-between">
            <div>
              <div style="font-size:14px;font-weight:700;">Efectos de sonido</div>
              <div style="font-size:12px;color:var(--text-secondary);">Tonos al acertar o fallar</div>
            </div>
            <input type="checkbox" ${s.sfx ? "checked" : ""} data-action="setting-toggle" data-key="sfx" />
          </div>

          <div class="row-between">
            <div>
              <div style="font-size:14px;font-weight:700;">Modo Vidas (5 ❤️ por lección)</div>
              <div style="font-size:12px;color:var(--text-secondary);">Más reto tipo Duolingo clásico</div>
            </div>
            <input type="checkbox" ${s.heartsEnabled ? "checked" : ""} data-action="setting-toggle" data-key="heartsEnabled" />
          </div>

          <div class="row-between">
            <div>
              <div style="font-size:14px;font-weight:700;">Leer acotaciones en voz alta</div>
              <div style="font-size:12px;color:var(--text-secondary);">Incluir textos entre paréntesis al reproducir</div>
            </div>
            <input type="checkbox" ${s.readStageDirs ? "checked" : ""} data-action="setting-toggle" data-key="readStageDirs" />
          </div>

          <div class="row-between">
            <div>
              <div style="font-size:14px;font-weight:700;">Velocidad de voz (${Number(s.speechRate || 1).toFixed(2)}x)</div>
              <div style="font-size:12px;color:var(--text-secondary);">Ritmo al escuchar los pies</div>
            </div>
            <input type="range" min="0.7" max="1.35" step="0.05" value="${s.speechRate || 1}" data-action="setting-rate" />
          </div>

          <div class="row-between">
            <div>
              <div style="font-size:14px;font-weight:700;">Pausa en Manos Libres (${s.handsFreeDelay || 6}s base)</div>
              <div style="font-size:12px;color:var(--text-secondary);">Tiempo extra para decir tu réplica</div>
            </div>
            <input type="range" min="3" max="15" step="1" value="${s.handsFreeDelay || 6}" data-action="setting-hf-delay" />
          </div>

          ${
            voices.length > 0
              ? `
                <div style="padding-top:12px;border-top:1px solid var(--border-subtle);">
                  <div style="font-size:13px;font-weight:800;margin-bottom:8px;">🎙️ Voces por personaje (${U().escapeHtml(script.title)})</div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;">
                    ${script.characters
                      .map(ch => {
                        const selectedUri = (s.voiceMap || {})[ch.id] || "";
                        return `
                          <label style="font-size:12px;">
                            <span style="display:block;font-weight:700;margin-bottom:3px;">${U().escapeHtml(ch.name)}</span>
                            <select class="app-select" style="padding:6px 8px;font-size:12px;" data-action="setting-char-voice" data-char-id="${U().escapeHtml(
                              ch.id
                            )}">
                              <option value="">Automática (${U().escapeHtml(ch.voiceGender || "neutral")})</option>
                              ${voices
                                .map(
                                  v =>
                                    `<option value="${U().escapeHtml(v.voiceURI)}" ${selectedUri === v.voiceURI ? "selected" : ""}>${U().escapeHtml(
                                      v.name
                                    )}</option>`
                                )
                                .join("")}
                            </select>
                          </label>
                        `;
                      })
                      .join("")}
                  </div>
                </div>
              `
              : ""
          }

          <div style="padding-top:14px;border-top:1px solid var(--border-subtle);" class="row-between">
            <span style="font-size:12px;color:var(--text-secondary);">Progreso en esta obra</span>
            <button class="duo-btn duo-btn-rose duo-btn-sm" data-action="reset-script-progress">Reiniciar progreso</button>
          </div>
        </div>
      </div>
    `;
  }

  root.AppViews = {
    renderCharacterBar,
    renderPathView,
    renderRehearseView,
    renderModesView,
    renderScriptView,
    renderSessionOverlay,
    renderScriptsModal,
    renderSettingsModal
  };
})(window);
