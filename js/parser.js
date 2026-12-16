(function (root) {
  "use strict";

  const PALETTE = ["rose", "sky", "violet", "amber", "teal", "pink", "emerald", "indigo"];

  function slugify(str) {
    return String(str || "guion")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "guion";
  }

  function normalizeSpeakerKey(raw) {
    return String(raw || "")
      .trim()
      .replace(/\s+/g, " ")
      .toUpperCase();
  }

  function toTitleCase(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/(^|\s)\S/g, m => m.toUpperCase());
  }

  function isNoiseLine(line) {
    const trimmed = line.trim();
    if (!trimmed) return false;
    // Números de página sueltos: "8", "- 8 -", "( 8 )", "{ 8 }"
    if (/^[-({\[\s]*\d{1,3}[\s\]}) -]*$/.test(trimmed)) return true;
    // Palabra suelta FIN / TELÓN
    if (/^(FIN|TEL[ÓO]N)$/i.test(trimmed)) return true;
    return false;
  }

  /**
   * Parsea un guion teatral en texto plano a la estructura universal compatible con ALUCINE_SCRIPT.
   */
  function parsePlainTextScript(rawText, options = {}) {
    const lines = String(rawText || "").replace(/\r\n?/g, "\n").split("\n");
    let title = (options.title || "").trim();
    let subtitle = (options.subtitle || "").trim();

    const castActors = {};
    const scenes = [];
    let currentScene = null;
    let lastTurn = null;
    let turnCounter = 0;

    function ensureScene(sceneTitle) {
      const cleanTitle = (sceneTitle || "Escena 1").trim();
      const scene = {
        id: `${slugify(cleanTitle)}-${scenes.length + 1}`,
        title: cleanTitle,
        beats: [],
        turns: []
      };
      scenes.push(scene);
      currentScene = scene;
      lastTurn = null;
      return scene;
    }

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      if (!trimmed) {
        lastTurn = null;
        continue;
      }

      // Metadatos opcionales al inicio
      const obraMatch = trimmed.match(/^#\s*(?:OBRA|T[ÍI]TULO)\s*:\s*(.+)$/i);
      if (obraMatch) {
        if (!title) title = obraMatch[1].trim();
        continue;
      }
      const subMatch = trimmed.match(/^#\s*(?:COMPA[ÑN][ÍI]A|SUBT[ÍI]TULO|AUTOR)\s*:\s*(.+)$/i);
      if (subMatch) {
        if (!subtitle) subtitle = subMatch[1].trim();
        continue;
      }

      if (isNoiseLine(trimmed)) continue;

      // Encabezado explícito de escena o acto
      const explicitScene =
        trimmed.match(/^##\s*(?:ESCENA|ACTO|CUADRO)?\s*:?\s*(.+)$/i) ||
        trimmed.match(/^(ESCENA|ACTO|CUADRO)\s+([IVXLC0-9]+(?:\s*[:.\-–]\s*.+)?|[A-ZÁÉÍÓÚÑ0-9\s]{2,40})$/);
      if (explicitScene) {
        const heading = explicitScene[2]
          ? `${explicitScene[1]} ${explicitScene[2]}`.trim()
          : explicitScene[1].trim();
        ensureScene(heading);
        continue;
      }

      // Línea de reparto: "• NORMAN: RAFA" o "- MARION: LOLI"
      const castMatch = trimmed.match(/^[•\-*]\s*([A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .+'-]+?)\s*:\s*(.+)$/);
      if (castMatch) {
        const spk = normalizeSpeakerKey(castMatch[1]);
        const actor = castMatch[2].trim();
        if (spk && actor) {
          castActors[spk] = actor;
        }
        continue;
      }

      // Acotación independiente entre paréntesis o corchetes
      if (
        (trimmed.startsWith("(") && trimmed.endsWith(")") && trimmed.indexOf(")") === trimmed.length - 1) ||
        (trimmed.startsWith("[") && trimmed.endsWith("]") && trimmed.indexOf("]") === trimmed.length - 1)
      ) {
        if (!currentScene) ensureScene("Escena 1");
        turnCounter++;
        const turn = {
          id: `turn-${turnCounter}`,
          type: "stage",
          speaker: "ACOTACIÓN",
          text: trimmed,
          beatId: "beat-1"
        };
        currentScene.turns.push(turn);
        lastTurn = null;
        continue;
      }

      // Diálogo: "PERSONAJE: texto" o "PERSONAJE (acotación): texto"
      const dialogueMatch = trimmed.match(
        /^([A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9][A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .+'+\-]{0,28}?)(?:\s*(\([^)]+\)))?\s*:\s*(.*)$/
      );

      if (dialogueMatch) {
        const rawSpeaker = dialogueMatch[1].trim();
        const inlineDir = dialogueMatch[2] ? dialogueMatch[2].trim() : "";
        const body = dialogueMatch[3].trim();

        // Evitar falsos positivos como "http:" o frases largas con ":"
        const wordCount = rawSpeaker.split(/\s+/).length;
        const looksLikeUrl = /^https?$/i.test(rawSpeaker);
        const isUppercaseOrTitle =
          rawSpeaker === rawSpeaker.toUpperCase() || /^[A-ZÁÉÍÓÚÜÑ]/.test(rawSpeaker);

        if (!looksLikeUrl && wordCount <= 4 && isUppercaseOrTitle && (body.length > 0 || inlineDir.length > 0)) {
          if (!currentScene) ensureScene("Escena 1");
          const speakerKey = normalizeSpeakerKey(rawSpeaker);
          turnCounter++;
          const fullText = inlineDir ? `${inlineDir} ${body}`.trim() : body;
          const turn = {
            id: `turn-${turnCounter}`,
            type: "line",
            speaker: speakerKey,
            text: fullText,
            beatId: "beat-1"
          };
          currentScene.turns.push(turn);
          lastTurn = turn;
          continue;
        }
      }

      // Línea de continuación de la réplica anterior
      if (lastTurn && lastTurn.type === "line") {
        lastTurn.text = `${lastTurn.text} ${trimmed}`.trim();
      } else {
        // Si aparece texto suelto antes del primer diálogo, podría ser título de escena corto en mayúsculas
        if (
          trimmed.length >= 3 &&
          trimmed.length <= 45 &&
          trimmed === trimmed.toUpperCase() &&
          /[A-ZÁÉÍÓÚÜÑ]/.test(trimmed) &&
          (!currentScene || currentScene.turns.length > 0)
        ) {
          ensureScene(toTitleCase(trimmed));
        } else {
          if (!currentScene) ensureScene("Escena 1");
          turnCounter++;
          const turn = {
            id: `turn-${turnCounter}`,
            type: "stage",
            speaker: "ACOTACIÓN",
            text: trimmed.startsWith("(") ? trimmed : `(${trimmed})`,
            beatId: "beat-1"
          };
          currentScene.turns.push(turn);
        }
      }
    }

    // Filtrar escenas vacías
    const nonEmptyScenes = scenes.filter(s => s.turns.some(t => t.type === "line"));
    if (nonEmptyScenes.length === 0) {
      throw new Error(
        "No se detectaron diálogos con formato 'PERSONAJE: texto'. Revisa el texto e inténtalo de nuevo."
      );
    }

    // Construir beats automáticos (~8 líneas de diálogo por bloque) y recuento de personajes
    const charCounts = {};
    nonEmptyScenes.forEach(scene => {
      const lineTurns = scene.turns.filter(t => t.type === "line");
      lineTurns.forEach(t => {
        charCounts[t.speaker] = (charCounts[t.speaker] || 0) + 1;
      });

      const chunkSize = 8;
      const totalBeats = Math.max(1, Math.ceil(lineTurns.length / chunkSize));
      scene.beats = [];
      for (let b = 0; b < totalBeats; b++) {
        const beatId = `${scene.id}-b${b + 1}`;
        const startNum = b * chunkSize + 1;
        const endNum = Math.min(lineTurns.length, (b + 1) * chunkSize);
        scene.beats.push({
          id: beatId,
          title: totalBeats === 1 ? scene.title : `Bloque ${b + 1} (${startNum}–${endNum})`,
          subtitle: `${scene.title} · Intervenciones ${startNum} a ${endNum}`
        });
      }

      let lineIdx = 0;
      scene.turns.forEach(t => {
        const beatIndex = Math.min(scene.beats.length - 1, Math.floor(lineIdx / chunkSize));
        t.beatId = scene.beats[beatIndex].id;
        if (t.type === "line") lineIdx++;
      });
    });

    const characters = Object.keys(charCounts)
      .sort((a, b) => charCounts[b] - charCounts[a])
      .map((spk, idx) => ({
        id: spk,
        name: toTitleCase(spk),
        actor: castActors[spk] || "",
        color: PALETTE[idx % PALETTE.length],
        voiceGender: "neutral",
        lineCount: charCounts[spk]
      }));

    const finalTitle = title || "Guion Importado";
    const id = `${slugify(finalTitle)}-${Date.now().toString(36)}`;
    const defaultMine =
      Array.isArray(options.myCharacters) && options.myCharacters.length > 0
        ? options.myCharacters
        : characters.length > 0
        ? [characters[0].id]
        : [];

    return {
      id,
      title: finalTitle,
      subtitle: subtitle || `${nonEmptyScenes.length} escena(s) · ${characters.length} personajes`,
      builtIn: false,
      myCharacters: defaultMine,
      characters,
      scenes: nonEmptyScenes
    };
  }

  /**
   * Extrae texto de un archivo .pdf en el navegador usando PDF.js desde CDN si hay conexión.
   */
  async function extractTextFromPdfFile(file) {
    try {
      const pdfjsLib = await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.min.mjs");
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.worker.min.mjs";

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const pages = [];

      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        let lastY = null;
        let pageText = "";
        for (const item of content.items) {
          const y = item.transform ? item.transform[5] : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
            pageText += "\n";
          } else if (pageText && !pageText.endsWith("\n") && !pageText.endsWith(" ")) {
            pageText += " ";
          }
          pageText += item.str;
          lastY = y;
        }
        pages.push(pageText);
      }

      return pages.join("\n\n");
    } catch (err) {
      throw new Error(
        "No se pudo leer el PDF automáticamente (sin conexión o bloqueado por el navegador). " +
          "Copia el texto del PDF y pégalo aquí, o sube un archivo .txt."
      );
    }
  }

  const AppParser = {
    parsePlainTextScript,
    extractTextFromPdfFile
  };

  root.AppParser = AppParser;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = AppParser;
  }
})(typeof window !== "undefined" ? window : globalThis);
