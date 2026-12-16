(function (root) {
  "use strict";

  function getUtils() {
    return root.AppUtils || require("./utils.js");
  }

  let cachedVoices = [];
  let sequenceToken = 0;
  let countdownTimer = null;
  let activeRecognition = null;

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
    if (isTtsSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  function speak(rawText, options = {}) {
    const utils = getUtils();
    const {
      speakerId = "",
      characterMeta = null,
      settings = {},
      readStageDirs = false,
      rate = 1.0,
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

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (onEnd) onEnd();
    };

    utter.onstart = () => {
      if (onStart) onStart();
    };
    utter.onend = finishOnce;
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
        if (onComplete) onComplete();
        return;
      }

      const turn = turns[index];
      if (onTurnStart) onTurnStart(turn, index);

      if (muteMine && turn.isMine) {
        const utils = getUtils();
        const words = utils.stripStageDirections(turn.text).split(/\s+/).filter(Boolean).length;
        const baseSec = Number(settings.handsFreeDelay) || 5;
        const totalSec = Math.max(3, Math.min(22, Math.round(baseSec + words * 0.28)));
        let remaining = totalSec;

        if (onCountdownTick) onCountdownTick(remaining, totalSec, turn);
        countdownTimer = setInterval(() => {
          if (token !== sequenceToken) {
            clearInterval(countdownTimer);
            countdownTimer = null;
            return;
          }
          remaining--;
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
        onEnd: () => {
          if (token !== sequenceToken) return;
          index++;
          setTimeout(runNext, 260);
        }
      });
    }

    runNext();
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
    speak,
    speakSequence,
    stop,
    startListening,
    stopListening
  };

  root.AppSpeech = AppSpeech;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = AppSpeech;
  }
})(typeof window !== "undefined" ? window : globalThis);
