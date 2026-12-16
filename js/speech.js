(function (root) {
  "use strict";

  function getUtils() {
    return root.AppUtils || require("./utils.js");
  }

  let cachedVoices = [];
  let sequenceToken = 0;
  let countdownTimer = null;
  let stepTimeout = null;
  let activeRecognition = null;
  let speakingState = { active: false, label: "" };
  const statusListeners = new Set();

  function emitStatus(active, label = "") {
    speakingState = { active: Boolean(active), label: active ? label : "" };
    statusListeners.forEach(fn => {
      try {
        fn(speakingState.active, speakingState.label);
      } catch (_) {}
    });
  }

  function onStatusChange(fn) {
    if (typeof fn !== "function") return () => {};
    statusListeners.add(fn);
    return () => statusListeners.delete(fn);
  }

  function isSpeaking() {
    return speakingState.active;
  }

  function refreshVoices() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    const esEs = all.filter(v => /^es[-_]ES$/i.test(v.lang));
    const esOther = all.filter(v => /^es/i.test(v.lang) && !/^es[-_]ES$/i.test(v.lang));
    cachedVoices = [...esEs, ...esOther];
    if (cachedVoices.length === 0) {
      cachedVoices = all;
    }
    return cachedVoices;
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    refreshVoices();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
    } else {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function getVoices() {
    if (cachedVoices.length === 0) refreshVoices();
    return cachedVoices;
  }

  function isTtsSupported() {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  function isRecognitionSupported() {
    return (
      typeof window !== "undefined" &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
    );
  }

  function pickVoiceAndPitch(speakerId, characterMeta, settings) {
    const voices = getVoices();
    const voiceMap = (settings && settings.voiceMap) || {};
    const wantedUri = voiceMap[speakerId];
    let voice = wantedUri ? voices.find(v => v.voiceURI === wantedUri) : null;

    const gender = (characterMeta && characterMeta.voiceGender) || "neutral";
    let pitch = 1.0;

    if (!voice && voices.length > 0) {
      if (gender === "female") {
        voice =
          voices.find(v => /helena|laura|monica|mónica|lucia|lucía|elena|paloma|paulina|sabina|female/i.test(v.name)) ||
          voices[0];
        pitch = 1.1;
      } else if (gender === "male") {
        voice =
          voices.find(v => /pablo|jorge|alvaro|álvaro|diego|raul|raúl|carlos|enrique|male/i.test(v.name)) ||
          voices[voices.length > 1 ? 1 : 0];
        pitch = 0.92;
      } else {
        voice = voices[0];
      }
    } else if (voice) {
      pitch = gender === "female" ? 1.05 : gender === "male" ? 0.95 : 1.0;
    }

    return { voice, pitch };
  }

  function stop() {
    sequenceToken++;
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    if (stepTimeout) {
      clearTimeout(stepTimeout);
      stepTimeout = null;
    }
    if (isTtsSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    emitStatus(false, "");
  }

  function speak(rawText, options = {}) {
    const utils = getUtils();
    const {
      speakerId = "",
      characterMeta = null,
      settings = {},
      readStageDirs = false,
      rate = 1.0,
      keepStatusOnEnd = false,
      statusLabel = "",
      onStart,
      onEnd,
      onEmpty
    } = options;

    if (!isTtsSupported()) {
      if (onEmpty) onEmpty("Tu navegador no admite lectura en voz alta");
      if (onEnd) onEnd();
      return;
    }

    const clean = readStageDirs
      ? String(rawText || "").replace(/\[|\]/g, " ").replace(/\s+/g, " ").trim()
      : utils.stripStageDirections(rawText);

    if (!clean) {
      if (onEmpty) onEmpty("Esta entrada es solo acción escénica");
      if (!keepStatusOnEnd) emitStatus(false, "");
      if (onEnd) onEnd();
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch (_) {}

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "es-ES";
    utter.rate = Math.max(0.65, Math.min(1.5, Number(rate) || 1.0));

    const { voice, pitch } = pickVoiceAndPitch(speakerId, characterMeta, settings);
    if (voice) utter.voice = voice;
    utter.pitch = pitch;

    const myToken = sequenceToken;
    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (!keepStatusOnEnd && myToken === sequenceToken) {
        emitStatus(false, "");
      }
      if (onEnd) onEnd();
    };

    emitStatus(true, statusLabel || (speakerId ? `Reproduciendo: ${speakerId}` : "Reproduciendo audio"));

    utter.onstart = () => {
      if (onStart) onStart();
    };
    utter.onerror = finishOnce;

    // Respaldo de seguridad por si algún navegador móvil no dispara onend
    const estimatedMs = Math.max(3500, Math.round((clean.length / 10) * 1000 * (1 / utter.rate)) + 2500);
    const guardTimer = setTimeout(finishOnce, estimatedMs);
    utter.onend = () => {
      clearTimeout(guardTimer);
      finishOnce();
    };

    window.speechSynthesis.speak(utter);
  }

  /**
   * Reproduce en secuencia una lista de turnos { speakerId, characterMeta, text, isMine, pauseSeconds }.
   * Si muteMine = true, en los turnos del usuario hace una cuenta atrás visual sin leerlos.
   */
  function speakSequence(turns, options = {}) {
    stop();
    const token = sequenceToken;
    const {
      settings = {},
      muteMine = false,
      onTurnStart,
      onCountdownTick,
      onComplete
    } = options;

    let index = 0;

    function runNext() {
      if (token !== sequenceToken) return;
      if (index >= turns.length) {
        emitStatus(false, "");
        if (onComplete) onComplete();
        return;
      }

      const turn = turns[index];
      emitStatus(true, `Escena · ${turn.speakerId || "TURNO"}`);
      if (onTurnStart) onTurnStart(turn, index);

      if (muteMine && turn.isMine) {
        const utils = getUtils();
        const words = utils.stripStageDirections(turn.text).split(/\s+/).filter(Boolean).length;
        const baseSec = Number(settings.handsFreeDelay) || 5;
        const totalSec = Math.max(3, Math.min(22, Math.round(baseSec + words * 0.28)));
        let remaining = totalSec;

        emitStatus(true, `¡Tu turno! (${remaining}s)`);
        if (onCountdownTick) onCountdownTick(remaining, totalSec, turn);
        countdownTimer = setInterval(() => {
          if (token !== sequenceToken) {
            clearInterval(countdownTimer);
            countdownTimer = null;
            return;
          }
          remaining--;
          emitStatus(true, `¡Tu turno! (${Math.max(0, remaining)}s)`);
          if (onCountdownTick) onCountdownTick(remaining, totalSec, turn);
          if (remaining <= 0) {
            clearInterval(countdownTimer);
            countdownTimer = null;
            index++;
            runNext();
          }
        }, 1000);
        return;
      }

      speak(turn.text, {
        speakerId: turn.speakerId,
        characterMeta: turn.characterMeta,
        settings,
        readStageDirs: Boolean(settings.readStageDirs),
        rate: Number(settings.speechRate) || 1.0,
        keepStatusOnEnd: true,
        statusLabel: `Escena · ${turn.speakerId || "TURNO"}`,
        onEnd: () => {
          if (token !== sequenceToken) return;
          index++;
          stepTimeout = setTimeout(runNext, 260);
        }
      });
    }

    runNext();
    return () => {
      if (token === sequenceToken) stop();
    };
  }

  /**
   * Bucle de ensayo "Escuchar y Repetir" (Echo / Shadowing).
   * pattern: 'cue-pause-reply' | 'reply-pause' | 'reply-only'
   */
  function speakEchoLoop(items, options = {}) {
    stop();
    if (!items || items.length === 0) return () => {};

    const token = sequenceToken;
    const utils = getUtils();
    const {
      startIndex = 0,
      pattern = "cue-pause-reply",
      repeatsPerLine = 1,
      loopSingle = false,
      pauseSec = 5,
      rate = 1.0,
      settings = {},
      getCharacterMeta = () => null,
      onPhase,
      onComplete
    } = options;

    let itemIndex = Math.max(0, Math.min(items.length - 1, startIndex));
    let repeatNum = 1;

    function runPause(totalSec, item, nextFn) {
      let remaining = totalSec;
      emitStatus(true, `Repite en voz alta (${remaining}s)`);
      if (onPhase) {
        onPhase({
          itemIndex,
          repeatNum,
          totalRepeats: loopSingle ? 0 : repeatsPerLine,
          phase: "pause",
          countdown: remaining,
          totalCountdown: totalSec
        });
      }

      countdownTimer = setInterval(() => {
        if (token !== sequenceToken) {
          clearInterval(countdownTimer);
          countdownTimer = null;
          return;
        }
        remaining--;
        emitStatus(true, `Repite en voz alta (${Math.max(0, remaining)}s)`);
        if (onPhase) {
          onPhase({
            itemIndex,
            repeatNum,
            totalRepeats: loopSingle ? 0 : repeatsPerLine,
            phase: "pause",
            countdown: Math.max(0, remaining),
            totalCountdown: totalSec
          });
        }
        if (remaining <= 0) {
          clearInterval(countdownTimer);
          countdownTimer = null;
          nextFn();
        }
      }, 1000);
    }

    function advanceAfterRepeat() {
      if (token !== sequenceToken) return;
      if (loopSingle) {
        repeatNum++;
        stepTimeout = setTimeout(runStep, 450);
        return;
      }
      if (repeatNum < repeatsPerLine) {
        repeatNum++;
        stepTimeout = setTimeout(runStep, 450);
      } else if (itemIndex < items.length - 1) {
        itemIndex++;
        repeatNum = 1;
        stepTimeout = setTimeout(runStep, 550);
      } else {
        emitStatus(false, "");
        if (onComplete) onComplete();
      }
    }

    function calcPause(item) {
      const words = utils.stripStageDirections(item.reply).split(/\s+/).filter(Boolean).length;
      const base = Math.max(2, Math.min(15, Number(pauseSec) || 5));
      return Math.max(2, Math.min(22, Math.round(base + words * 0.25)));
    }

    function speakReplyPhase(item, afterFn) {
      if (token !== sequenceToken) return;
      emitStatus(true, `Tu réplica · ${item.characterName || item.character} #${item.num}`);
      if (onPhase) {
        onPhase({
          itemIndex,
          repeatNum,
          totalRepeats: loopSingle ? 0 : repeatsPerLine,
          phase: "reply",
          countdown: 0,
          totalCountdown: 0
        });
      }
      speak(item.reply, {
        speakerId: item.character,
        characterMeta: getCharacterMeta(item.character),
        settings,
        readStageDirs: Boolean(settings.readStageDirs),
        rate,
        keepStatusOnEnd: true,
        statusLabel: `Tu réplica · #${item.num}`,
        onEnd: () => {
          if (token !== sequenceToken) return;
          afterFn();
        }
      });
    }

    function runStep() {
      if (token !== sequenceToken) return;
      const item = items[itemIndex];
      if (!item) {
        emitStatus(false, "");
        if (onComplete) onComplete();
        return;
      }

      if (pattern === "reply-only") {
        speakReplyPhase(item, advanceAfterRepeat);
        return;
      }

      if (pattern === "reply-pause") {
        speakReplyPhase(item, () => {
          if (token !== sequenceToken) return;
          runPause(calcPause(item), item, advanceAfterRepeat);
        });
        return;
      }

      // cue-pause-reply (por defecto)
      emitStatus(true, `Pie de ${item.cueSpeaker} · #${item.num}`);
      if (onPhase) {
        onPhase({
          itemIndex,
          repeatNum,
          totalRepeats: loopSingle ? 0 : repeatsPerLine,
          phase: "cue",
          countdown: 0,
          totalCountdown: 0
        });
      }
      speak(item.cue, {
        speakerId: item.cueSpeaker,
        characterMeta: getCharacterMeta(item.cueSpeaker),
        settings,
        readStageDirs: Boolean(settings.readStageDirs),
        rate,
        keepStatusOnEnd: true,
        statusLabel: `Pie · ${item.cueSpeaker}`,
        onEnd: () => {
          if (token !== sequenceToken) return;
          runPause(calcPause(item), item, () => {
            if (token !== sequenceToken) return;
            speakReplyPhase(item, advanceAfterRepeat);
          });
        }
      });
    }

    runStep();
    return () => {
      if (token === sequenceToken) stop();
    };
  }

  function startListening(callbacks = {}) {
    if (!isRecognitionSupported()) {
      if (callbacks.onError) callbacks.onError("Tu navegador no admite reconocimiento de voz.");
      return null;
    }
    stopListening();
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new Rec();
    rec.lang = "es-ES";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalTranscript = "";

    rec.onresult = event => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const txt = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += (finalTranscript ? " " : "") + txt;
        } else {
          interim += txt;
        }
      }
      if (callbacks.onInterim) {
        callbacks.onInterim((finalTranscript + " " + interim).trim());
      }
    };

    rec.onerror = event => {
      activeRecognition = null;
      if (callbacks.onError) {
        const msg =
          event.error === "not-allowed"
            ? "Permiso de micrófono denegado."
            : event.error === "no-speech"
            ? "No se detectó voz. Intenta acercarte al micrófono."
            : `Error de micrófono (${event.error}).`;
        callbacks.onError(msg);
      }
    };

    rec.onend = () => {
      activeRecognition = null;
      if (callbacks.onFinal && finalTranscript.trim()) {
        callbacks.onFinal(finalTranscript.trim());
      }
      if (callbacks.onEnd) callbacks.onEnd(finalTranscript.trim());
    };

    activeRecognition = rec;
    try {
      rec.start();
    } catch (err) {
      activeRecognition = null;
      if (callbacks.onError) callbacks.onError("No se pudo iniciar el micrófono.");
    }
    return rec;
  }

  function stopListening() {
    if (activeRecognition) {
      try {
        activeRecognition.stop();
      } catch (_) {}
      activeRecognition = null;
    }
  }

  const AppSpeech = {
    getVoices,
    isTtsSupported,
    isRecognitionSupported,
    isSpeaking,
    onStatusChange,
    speak,
    speakSequence,
    speakEchoLoop,
    stop,
    startListening,
    stopListening
  };

  root.AppSpeech = AppSpeech;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = AppSpeech;
  }
})(typeof window !== "undefined" ? window : globalThis);
