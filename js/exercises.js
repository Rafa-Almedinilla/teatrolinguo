(function (root) {
  "use strict";

  function getUtils() {
    return root.AppUtils || require("./utils.js");
  }

  function getCharMeta(script, speakerId) {
    const chars = (script && script.characters) || [];
    return (
      chars.find(c => c.id === speakerId) || {
        id: speakerId,
        name: speakerId,
        actor: "",
        color: "amber",
        voiceGender: "neutral"
      }
    );
  }

  /**
   * Deriva las tarjetas de ensayo (pie -> réplica) a partir de las escenas completas del guion.
   */
  function buildCueItems(script, selectedCharIds) {
    if (!script || !Array.isArray(script.scenes)) return [];
    const utils = getUtils();
    const targets = new Set(
      Array.isArray(selectedCharIds) && selectedCharIds.length > 0
        ? selectedCharIds
        : script.myCharacters || []
    );

    const charCounters = {};
    const items = [];

    script.scenes.forEach(scene => {
      const beatMap = {};
      (scene.beats || []).forEach(b => {
        beatMap[b.id] = b;
      });

      let bufferTurns = [];
      let fullHistory = [];

      scene.turns.forEach(turn => {
        if (turn.type === "line" && targets.has(turn.speaker)) {
          charCounters[turn.speaker] = (charCounters[turn.speaker] || 0) + 1;
          const num = charCounters[turn.speaker];
          const meta = getCharMeta(script, turn.speaker);
          const beat = beatMap[turn.beatId] || { id: turn.beatId, title: scene.title };

          // Extraer los turnos inmediatos anteriores para construir el pie
          const lineCues = bufferTurns.filter(t => t.type === "line");
          let cueTurns = [];
          let cueSpeaker = "ACOTACIÓN DE ENTRADA";
          let cue = "";

          if (lineCues.length > 0) {
            // Tomar los últimos 1-2 parlamentos de compañeros y cualquier acotación entre medias
            const firstLineIdx = bufferTurns.findIndex(t => t.type === "line");
            const sliceFrom = Math.max(0, bufferTurns.length - 3);
            const relevant = bufferTurns.slice(Math.min(firstLineIdx, sliceFrom));
            cueTurns = relevant;

            const uniqueSpeakers = [];
            relevant.forEach(rt => {
              if (rt.type === "line" && !uniqueSpeakers.includes(rt.speaker)) {
                uniqueSpeakers.push(rt.speaker);
              }
            });
            cueSpeaker = uniqueSpeakers.join(" y ");

            if (relevant.length === 1) {
              cue = relevant[0].text;
            } else {
              cue = relevant
                .map(rt => (rt.type === "stage" ? rt.text : `${rt.speaker}: ${rt.text}`))
                .join(" ");
            }
          } else if (bufferTurns.length > 0) {
            cueTurns = [...bufferTurns];
            cueSpeaker = "ACOTACIÓN DE ENTRADA";
            cue = bufferTurns.map(t => t.text).join(" ");
          } else {
            cueSpeaker = "INICIO DE ESCENA";
            cue = `(${scene.title}: comienzas tú la escena)`;
          }

          const cleanReply = utils.stripStageDirections(turn.text);
          const sentences = cleanReply
            ? cleanReply
                .split(/(?<=[.!?…])\s+/)
                .map(s => s.trim())
                .filter(Boolean)
            : [];

          const isSong = Boolean(
            (turn.costumeTag && /canci[oó]n|playback/i.test(turn.costumeTag)) ||
              /\[canci[oó]n[^\]]*\]|playback/i.test(turn.text)
          );

          const cueCountInHistory = cueTurns.length;
          const prevEnd = Math.max(0, fullHistory.length - cueCountInHistory);
          const prevStart = Math.max(0, prevEnd - 2);
          const prevContextTurns = fullHistory.slice(prevStart, prevEnd);

          items.push({
            id: turn.id,
            scriptId: script.id,
            sceneId: scene.id,
            sceneTitle: scene.title,
            beatId: beat.id,
            beatTitle: beat.title,
            num,
            character: turn.speaker,
            characterName: meta.name || turn.speaker,
            actor: meta.actor || "",
            color: meta.color || "amber",
            cueSpeaker,
            cue,
            cueTurns,
            prevContextTurns,
            context: turn.cueContext || "",
            costumeTag: turn.costumeTag || "",
            isSong,
            sentences,
            reply: turn.text,
            cleanReply
          });

          bufferTurns = [];
        } else {
          bufferTurns.push(turn);
          if (bufferTurns.length > 4) {
            bufferTurns = bufferTurns.slice(-4);
          }
        }
        fullHistory.push(turn);
      });
    });

    return items;
  }

  /**
   * Genera ejercicio de Completar Huecos (Cloze) sin ocultar jamás acotaciones ni etiquetas.
   */
  function generateCloze(item, allCharItems, difficulty = "medium") {
    const utils = getUtils();
    const tokens = utils.tokenizeDialogue(item.reply);
    const wordIndices = [];
    tokens.forEach((tok, idx) => {
      if (tok.type === "word") wordIndices.push(idx);
    });

    const ratio = difficulty === "easy" ? 0.25 : difficulty === "hard" ? 0.7 : 0.45;
    const maxBlanks = difficulty === "easy" ? 4 : difficulty === "hard" ? 8 : 6;

    let targetCount = 0;
    if (wordIndices.length > 0) {
      targetCount = Math.min(maxBlanks, Math.max(1, Math.round(wordIndices.length * ratio)));
      if (wordIndices.length === 1) targetCount = 1;
    }

    // Priorizar palabras con contenido (>= 3 letras)
    const contentIndices = wordIndices.filter(i => tokens[i].clean.length >= 3);
    const fallbackIndices = wordIndices.filter(i => tokens[i].clean.length < 3);
    const prioritized = [...utils.shuffleArray(contentIndices), ...utils.shuffleArray(fallbackIndices)];
    const chosenSet = new Set(prioritized.slice(0, targetCount));

    let blankSeq = 0;
    const blanks = [];
    const segments = tokens.map((tok, idx) => {
      if (chosenSet.has(idx)) {
        const blank = {
          blankIndex: blankSeq++,
          answer: tok.text,
          cleanAnswer: tok.clean
        };
        blanks.push(blank);
        return { type: "blank", ...blank };
      }
      return tok;
    });

    // Banco de palabras: respuestas + 2-4 distractores del mismo personaje
    const usedClean = new Set(blanks.map(b => b.cleanAnswer));
    const distractorCandidates = [];
    const pool = (allCharItems || []).filter(other => other.id !== item.id);
    pool.forEach(other => {
      const otherWords = utils.tokenizeDialogue(other.reply).filter(
        t => t.type === "word" && t.clean.length >= 3 && !usedClean.has(t.clean)
      );
      otherWords.forEach(ow => {
        if (!usedClean.has(ow.clean)) {
          distractorCandidates.push(ow.text);
          usedClean.add(ow.clean);
        }
      });
    });

    const distractorCount = Math.min(4, Math.max(2, 6 - blanks.length));
    const distractors = utils.shuffleArray(distractorCandidates).slice(0, distractorCount);

    const bank = utils.shuffleArray([
      ...blanks.map((b, i) => ({
        chipId: `ans-${i}`,
        text: b.answer,
        clean: b.cleanAnswer
      })),
      ...distractors.map((d, i) => ({
        chipId: `dist-${i}`,
        text: d,
        clean: utils.normalizeForCompare(d)
      }))
    ]);

    return {
      type: "cloze",
      difficulty,
      item,
      segments,
      blanks,
      bank
    };
  }

  /**
   * Genera ejercicio de Ordenar la Frase (Word / Phrase Tiles).
   * Agrupa réplicas largas en bloques naturales (6-10 fichas) para que siga siendo ágil y divertido.
   */
  function generateWordOrder(item) {
    const utils = getUtils();
    const tokens = utils.tokenizeDialogue(item.reply);

    const stageNotes = tokens.filter(t => t.type === "dir" || t.type === "tag").map(t => t.text);

    // Construir lista de palabras uniendo puntuación adyacente para lectura natural
    const wordUnits = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.type === "word") {
        let display = tok.text;
        // Mirar atrás por signos de apertura (¡ ¿ ")
        if (wordUnits.length === 0 && i > 0 && tokens[i - 1].type === "punct") {
          const prevP = tokens[i - 1].text.trim();
          if (/^[¡¿"«']+$/.test(prevP)) {
            display = prevP + display;
          }
        }
        // Mirar adelante por puntuación de cierre pegada
        if (i + 1 < tokens.length && tokens[i + 1].type === "punct") {
          const nextP = tokens[i + 1].text.trim();
          if (/^[.,!?;:…"»']+$/.test(nextP)) {
            display += nextP;
          }
        }
        wordUnits.push({
          text: display,
          clean: tok.clean,
          endsClause: /[.,!?;:…]$/.test(display)
        });
      }
    }

    if (wordUnits.length < 3) {
      return {
        type: "order",
        eligible: false,
        item,
        stageNotes,
        solutionTiles: [],
        shuffledTiles: []
      };
    }

    let chunks = [];
    if (wordUnits.length <= 10) {
      chunks = wordUnits.map((u, idx) => ({
        tileId: `tile-${idx}`,
        text: u.text,
        clean: u.clean
      }));
    } else {
      // Agrupar en 6-9 bloques respetando comas/puntos cuando sea posible
      const targetChunks = Math.min(9, Math.max(6, Math.ceil(wordUnits.length / 4)));
      const idealSize = Math.ceil(wordUnits.length / targetChunks);
      let current = [];
      for (let i = 0; i < wordUnits.length; i++) {
        current.push(wordUnits[i]);
        const shouldBreak =
          current.length >= idealSize ||
          (current.length >= Math.max(2, idealSize - 1) && wordUnits[i].endsClause);
        if (shouldBreak && wordUnits.length - 1 - i >= 2) {
          chunks.push({
            tileId: `tile-${chunks.length}`,
            text: current.map(c => c.text).join(" "),
            clean: current.map(c => c.clean).join(" ")
          });
          current = [];
        }
      }
      if (current.length > 0) {
        chunks.push({
          tileId: `tile-${chunks.length}`,
          text: current.map(c => c.text).join(" "),
          clean: current.map(c => c.clean).join(" ")
        });
      }
    }

    let shuffled = utils.shuffleArray(chunks);
    // Garantizar que no salga ya ordenado idéntico
    if (chunks.length >= 2 && shuffled.every((t, i) => t.tileId === chunks[i].tileId)) {
      shuffled = [...shuffled.slice(1), shuffled[0]];
    }

    return {
      type: "order",
      eligible: true,
      item,
      stageNotes,
      solutionTiles: chunks,
      shuffledTiles: shuffled
    };
  }

  /**
   * Genera Test de opción múltiple (direction: 'reply' | 'cue').
   */
  function generateMultipleChoice(item, allCharItems, direction = "reply") {
    const utils = getUtils();
    const field = direction === "cue" ? "cue" : "reply";
    const expectedNorm = utils.normalizeForCompare(item[field]);

    const sameScenePool = (allCharItems || []).filter(
      o => o.id !== item.id && o.sceneId === item.sceneId && utils.normalizeForCompare(o[field]) !== expectedNorm
    );
    const otherPool = (allCharItems || []).filter(
      o => o.id !== item.id && o.sceneId !== item.sceneId && utils.normalizeForCompare(o[field]) !== expectedNorm
    );

    const seenTexts = new Set([expectedNorm]);
    const distractors = [];
    for (const cand of [...utils.shuffleArray(sameScenePool), ...utils.shuffleArray(otherPool)]) {
      const norm = utils.normalizeForCompare(cand[field]);
      if (!seenTexts.has(norm)) {
        seenTexts.add(norm);
        distractors.push(cand);
        if (distractors.length === 3) break;
      }
    }

    const options = utils.shuffleArray([item, ...distractors]).map((opt, idx) => ({
      optionIndex: idx,
      id: opt.id,
      text: opt[field],
      isCorrect: opt.id === item.id,
      speaker: opt.cueSpeaker
    }));

    return {
      type: direction === "cue" ? "quiz-cue" : "quiz-reply",
      direction,
      item,
      options
    };
  }

  /**
   * Genera el modo "Iniciales Rápidas / Escribir de Memoria".
   */
  function generateFirstLetterPrompt(item) {
    const utils = getUtils();
    const tokens = utils.tokenizeDialogue(item.reply);
    let wordPos = 0;
    const segments = tokens.map(tok => {
      if (tok.type === "word") {
        const firstChar = tok.text.charAt(0);
        const seg = {
          type: "word",
          wordIndex: wordPos++,
          full: tok.text,
          clean: tok.clean,
          firstChar,
          normalizedFirst: utils.normalizeForCompare(firstChar),
          rest: tok.text.slice(1)
        };
        return seg;
      }
      return tok;
    });

    const words = segments.filter(s => s.type === "word");
    return {
      type: "first-letter",
      item,
      segments,
      words
    };
  }

  /**
   * Construye una lección guiada estilo Duolingo (10-14 pasos variados) para un bloque del guion.
   */
  function buildDuolingoLesson(beatItems, allCharItems) {
    const utils = getUtils();
    if (!beatItems || beatItems.length === 0) return [];

    const pool = allCharItems && allCharItems.length > 0 ? allCharItems : beatItems;
    const exercises = [];

    // Pasada 1: Reconocimiento (Test + Huecos fáciles) en orden cronológico del bloque
    beatItems.forEach((item, idx) => {
      if (idx % 2 === 0) {
        exercises.push(generateMultipleChoice(item, pool, "reply"));
      } else {
        exercises.push(generateCloze(item, pool, "easy"));
      }
    });

    // Pasada 2: Construcción activa (Ordenar frase o Test inverso + Huecos medios)
    const activeSlice = utils.shuffleArray(beatItems).slice(0, Math.min(4, beatItems.length));
    activeSlice.forEach((item, idx) => {
      if (idx % 2 === 0) {
        const ord = generateWordOrder(item);
        if (ord.eligible) {
          exercises.push(ord);
        } else {
          exercises.push(generateMultipleChoice(item, pool, "cue"));
        }
      } else {
        exercises.push(generateCloze(item, pool, "medium"));
      }
    });

    // Pasada 3: Reto final de iniciales con 1-2 frases clave (las más ricas del bloque)
    const longest = [...beatItems]
      .sort((a, b) => b.cleanReply.length - a.cleanReply.length)
      .slice(0, Math.min(2, beatItems.length));
    longest.forEach(item => {
      exercises.push(generateFirstLetterPrompt(item));
    });

    return exercises.slice(0, 14);
  }

  function filterActiveItems(items, excludedIdsSet) {
    if (!excludedIdsSet || excludedIdsSet.size === 0) return items || [];
    return (items || []).filter(it => !excludedIdsSet.has(it.id));
  }

  function generateFreeRecall(item) {
    return {
      type: "free-recall",
      item
    };
  }

  function generateSpeedCue(item) {
    return {
      type: "speed-cue",
      item
    };
  }

  /**
   * Construye una sesión libre de cualquier modo específico.
   */
  function buildModeSession(mode, items, allCharItems, options = {}) {
    const list = items || [];
    const pool = allCharItems && allCharItems.length > 0 ? allCharItems : list;

    if (mode === "mixed") {
      return buildDuolingoLesson(list.slice(0, 10), pool);
    }

    const exercises = [];
    list.forEach(item => {
      if (mode === "cloze") {
        exercises.push(generateCloze(item, pool, options.difficulty || "medium"));
      } else if (mode === "order") {
        const ord = generateWordOrder(item);
        if (ord.eligible) exercises.push(ord);
      } else if (mode === "quiz-reply") {
        exercises.push(generateMultipleChoice(item, pool, "reply"));
      } else if (mode === "quiz-cue") {
        exercises.push(generateMultipleChoice(item, pool, "cue"));
      } else if (mode === "first-letter") {
        exercises.push(generateFirstLetterPrompt(item));
      } else if (mode === "free-recall") {
        exercises.push(generateFreeRecall(item));
      } else if (mode === "speed-cue") {
        exercises.push(generateSpeedCue(item));
      }
    });
    return exercises;
  }

  const AppExercises = {
    getCharMeta,
    buildCueItems,
    filterActiveItems,
    generateCloze,
    generateWordOrder,
    generateMultipleChoice,
    generateFirstLetterPrompt,
    generateFreeRecall,
    generateSpeedCue,
    buildDuolingoLesson,
    buildModeSession
  };

  root.AppExercises = AppExercises;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = AppExercises;
  }
})(typeof window !== "undefined" ? window : globalThis);
