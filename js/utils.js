(function (root) {
  "use strict";

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatTheatricalText(raw) {
    let safe = escapeHtml(raw || "");
    safe = safe.replace(/\[([^\]]+)\]/g, '<span class="costume-tag">$1</span>');
    safe = safe.replace(/\(([^)]+)\)/g, '<span class="stage-dir">($1)</span>');
    return safe;
  }

  function stripStageDirections(raw) {
    if (!raw) return "";
    return String(raw)
      .replace(/\[[^\]]+\]/g, " ")
      .replace(/\([^)]+\)/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeForCompare(str) {
    if (!str) return "";
    return String(str)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[¡!¿?.,;:"'«»“”‘’…—–\-()\[\]]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Tokeniza una réplica teatral preservando intactas las acotaciones (...) y etiquetas [...].
   * Devuelve segmentos { type: 'tag' | 'dir' | 'word' | 'punct' | 'space', text, clean }.
   */
  function tokenizeDialogue(raw) {
    const str = String(raw || "");
    const tokens = [];
    // Empareja [tag], (acotación), espacios, palabras (incluyendo números/letras españolas) o puntuación.
    const regex = /(\[[^\]]+\]|\([^)]+\)|\s+|[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+|[^\sA-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\[\]()]+)/g;
    let match;
    while ((match = regex.exec(str)) !== null) {
      const part = match[0];
      if (part.startsWith("[") && part.endsWith("]")) {
        tokens.push({ type: "tag", text: part, clean: part });
      } else if (part.startsWith("(") && part.endsWith(")")) {
        tokens.push({ type: "dir", text: part, clean: part });
      } else if (/^\s+$/.test(part)) {
        tokens.push({ type: "space", text: part, clean: " " });
      } else if (/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+$/.test(part)) {
        tokens.push({ type: "word", text: part, clean: normalizeForCompare(part) });
      } else {
        tokens.push({ type: "punct", text: part, clean: part });
      }
    }
    return tokens;
  }

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  /**
   * Compara el texto hablado o escrito contra la réplica esperada palabra a palabra (LCS).
   */
  function compareSpokenText(expectedRaw, actualRaw) {
    const cleanExpected = stripStageDirections(expectedRaw);
    const expectedTokens = tokenizeDialogue(cleanExpected).filter(t => t.type === "word");
    const actualNormWords = normalizeForCompare(actualRaw).split(" ").filter(Boolean);

    if (expectedTokens.length === 0) {
      return { scorePct: 100, hitCount: 0, totalWords: 0, words: [] };
    }

    const expNorm = expectedTokens.map(t => t.clean);
    const m = expNorm.length;
    const n = actualNormWords.length;

    // Programación dinámica para LCS flexible (exacto o muy parecido)
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const isMatch = expNorm[i - 1] === actualNormWords[j - 1];
        if (isMatch) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }

    const matchedExpIdx = new Set();
    let i = m;
    let j = n;
    while (i > 0 && j > 0) {
      if (expNorm[i - 1] === actualNormWords[j - 1]) {
        matchedExpIdx.add(i - 1);
        i--;
        j--;
      } else if (dp[i - 1][j] >= dp[i][j - 1]) {
        i--;
      } else {
        j--;
      }
    }

    // Segunda pasada: marcar "close" si una palabra no emparejada aparece cerca en actualNormWords
    const words = expectedTokens.map((tok, idx) => {
      if (matchedExpIdx.has(idx)) {
        return { word: tok.text, status: "hit" };
      }
      const close = actualNormWords.some(aw => {
        if (Math.abs(aw.length - tok.clean.length) > 2) return false;
        const dist = levenshtein(aw, tok.clean);
        return tok.clean.length >= 4 && dist <= 1;
      });
      return { word: tok.text, status: close ? "close" : "miss" };
    });

    const hitPoints = words.reduce((acc, w) => acc + (w.status === "hit" ? 1 : w.status === "close" ? 0.65 : 0), 0);
    const scorePct = Math.round((hitPoints / expectedTokens.length) * 100);
    return {
      scorePct,
      hitCount: words.filter(w => w.status === "hit").length,
      totalWords: expectedTokens.length,
      words
    };
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function todayKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return todayKey(d);
  }

  let audioCtx = null;
  function playTone(type, enabled = true) {
    if (!enabled || typeof window === "undefined") return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const now = audioCtx.currentTime;
      const playNote = (freq, startOffset, duration, oscType, gainVal) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = oscType;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(gainVal, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration);
      };

      if (type === "success") {
        playNote(523.25, 0, 0.14, "sine", 0.08);
        playNote(659.25, 0.08, 0.18, "sine", 0.09);
      } else if (type === "error") {
        playNote(230, 0, 0.14, "triangle", 0.08);
        playNote(180, 0.1, 0.18, "triangle", 0.08);
      } else if (type === "flip") {
        playNote(410, 0, 0.08, "sine", 0.04);
      } else if (type === "tap") {
        playNote(580, 0, 0.05, "sine", 0.03);
      } else if (type === "fanfare") {
        playNote(523.25, 0, 0.14, "sine", 0.08);
        playNote(659.25, 0.09, 0.14, "sine", 0.08);
        playNote(783.99, 0.18, 0.16, "sine", 0.09);
        playNote(1046.5, 0.28, 0.34, "sine", 0.1);
      }
    } catch (_) {
      // Ignorar si el navegador bloquea el audio sin interacción previa
    }
  }

  function getColorClasses(color) {
    const map = {
      rose: {
        badge: "bg-rose-500/15 text-rose-300 border-rose-500/35",
        solid: "bg-rose-500 text-white",
        border: "border-rose-500",
        text: "text-rose-400",
        soft: "bg-rose-500/10"
      },
      sky: {
        badge: "bg-sky-500/15 text-sky-300 border-sky-400/35",
        solid: "bg-sky-500 text-slate-950",
        border: "border-sky-400",
        text: "text-sky-400",
        soft: "bg-sky-500/10"
      },
      amber: {
        badge: "bg-amber-500/15 text-amber-300 border-amber-500/35",
        solid: "bg-amber-500 text-slate-950",
        border: "border-amber-400",
        text: "text-amber-400",
        soft: "bg-amber-500/10"
      },
      violet: {
        badge: "bg-violet-500/15 text-violet-300 border-violet-500/35",
        solid: "bg-violet-500 text-white",
        border: "border-violet-400",
        text: "text-violet-400",
        soft: "bg-violet-500/10"
      },
      teal: {
        badge: "bg-teal-500/15 text-teal-300 border-teal-500/35",
        solid: "bg-teal-500 text-slate-950",
        border: "border-teal-400",
        text: "text-teal-400",
        soft: "bg-teal-500/10"
      },
      pink: {
        badge: "bg-pink-500/15 text-pink-300 border-pink-500/35",
        solid: "bg-pink-500 text-white",
        border: "border-pink-400",
        text: "text-pink-400",
        soft: "bg-pink-500/10"
      },
      emerald: {
        badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
        solid: "bg-emerald-500 text-slate-950",
        border: "border-emerald-400",
        text: "text-emerald-400",
        soft: "bg-emerald-500/10"
      },
      indigo: {
        badge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/35",
        solid: "bg-indigo-500 text-white",
        border: "border-indigo-400",
        text: "text-indigo-400",
        soft: "bg-indigo-500/10"
      }
    };
    return map[color] || map.amber;
  }

  const AppUtils = {
    escapeHtml,
    formatTheatricalText,
    stripStageDirections,
    normalizeForCompare,
    tokenizeDialogue,
    compareSpokenText,
    shuffleArray,
    todayKey,
    yesterdayKey,
    playTone,
    getColorClasses
  };

  root.AppUtils = AppUtils;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = AppUtils;
  }
})(typeof window !== "undefined" ? window : globalThis);
