"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const ALUCINE_SCRIPT = require(path.join(rootDir, "data", "alucine.js"));
const AppUtils = require(path.join(rootDir, "js", "utils.js"));
const AppParser = require(path.join(rootDir, "js", "parser.js"));
const AppExercises = require(path.join(rootDir, "js", "exercises.js"));

// Make globals available for modules that check globalThis
globalThis.AppUtils = AppUtils;
globalThis.ALUCINE_SCRIPT = ALUCINE_SCRIPT;

console.log("1. Verificando estructura de ALUCINE_SCRIPT...");
assert.strictEqual(ALUCINE_SCRIPT.scenes.length, 2, "Debe haber 2 escenas");
const psicosis = ALUCINE_SCRIPT.scenes[0];
const titanic = ALUCINE_SCRIPT.scenes[1];

const normanTurns = psicosis.turns.filter(t => t.type === "line" && t.speaker === "NORMAN");
const jackTurns = titanic.turns.filter(t => t.type === "line" && t.speaker === "JACK");
assert.strictEqual(normanTurns.length, 38, "Norman debe tener 38 intervenciones");
assert.strictEqual(jackTurns.length, 56, "Jack debe tener 56 intervenciones");

const psiBeatIds = new Set(psicosis.beats.map(b => b.id));
const titBeatIds = new Set(titanic.beats.map(b => b.id));
normanTurns.forEach((t, idx) => {
  assert.strictEqual(t.id, `norman-${idx + 1}`);
  assert(t.text.trim().length > 0, `${t.id} sin texto`);
  assert(psiBeatIds.has(t.beatId), `${t.id} con beatId inválido: ${t.beatId}`);
});
jackTurns.forEach((t, idx) => {
  assert.strictEqual(t.id, `jack-${idx + 1}`);
  assert(t.text.trim().length > 0, `${t.id} sin texto`);
  assert(titBeatIds.has(t.beatId), `${t.id} con beatId inválido: ${t.beatId}`);
});

// Verificar corrección de jack-56 + cierre de Rose
const lastTwoTitanic = titanic.turns.slice(-2);
assert.strictEqual(lastTwoTitanic[0].id, "jack-56");
assert.strictEqual(lastTwoTitanic[0].text, "¡No creo que…!");
assert.strictEqual(lastTwoTitanic[1].speaker, "ROSE");
assert(lastTwoTitanic[1].text.includes("a tomar por culo"), "Debe incluir el cierre de Rose");

console.log("2. Verificando buildCueItems...");
const normanItems = AppExercises.buildCueItems(ALUCINE_SCRIPT, ["NORMAN"]);
const jackItems = AppExercises.buildCueItems(ALUCINE_SCRIPT, ["JACK"]);
const allItems = AppExercises.buildCueItems(ALUCINE_SCRIPT, ["NORMAN", "JACK"]);
assert.strictEqual(normanItems.length, 38);
assert.strictEqual(jackItems.length, 56);
assert.strictEqual(allItems.length, 94);

allItems.forEach(it => {
  assert(it.cue && it.cue.trim().length > 0, `Item ${it.id} sin pie`);
  assert(it.reply && it.reply.trim().length > 0, `Item ${it.id} sin réplica`);
  assert(it.cleanReply && it.cleanReply.trim().length > 0, `Item ${it.id} sin texto hablado`);
});

console.log("3. Verificando todos los motores de ejercicios sobre las 94 frases...");
allItems.forEach(item => {
  const charPool = item.character === "NORMAN" ? normanItems : jackItems;

  ["easy", "medium", "hard"].forEach(diff => {
    const cloze = AppExercises.generateCloze(item, charPool, diff);
    assert(cloze.blanks.length >= 1, `Cloze sin huecos en ${item.id} (${diff})`);
    const bankIds = new Set(cloze.bank.map(c => c.clean));
    cloze.blanks.forEach(b => {
      assert(bankIds.has(b.cleanAnswer), `Falta respuesta "${b.answer}" en banco de ${item.id}`);
    });
    // Verificar que las acotaciones permanecen intactas como 'dir' o 'tag'
    const origDirs = (item.reply.match(/\([^)]+\)/g) || []).length;
    const segDirs = cloze.segments.filter(s => s.type === "dir").length;
    assert.strictEqual(segDirs, origDirs, `Acotaciones alteradas en ${item.id}`);
  });

  const order = AppExercises.generateWordOrder(item);
  if (order.eligible) {
    assert(order.solutionTiles.length >= 3);
    assert.strictEqual(order.shuffledTiles.length, order.solutionTiles.length);
    const sameOrder = order.shuffledTiles.every((t, i) => t.tileId === order.solutionTiles[i].tileId);
    assert(!sameOrder, `Ordenar frase no mezclado en ${item.id}`);
  }

  ["reply", "cue"].forEach(dir => {
    const q = AppExercises.generateMultipleChoice(item, charPool, dir);
    assert.strictEqual(q.options.length, 4, `Quiz debe tener 4 opciones en ${item.id}`);
    assert.strictEqual(q.options.filter(o => o.isCorrect).length, 1);
  });

  const fl = AppExercises.generateFirstLetterPrompt(item);
  assert(fl.words.length >= 1, `First-letter sin palabras en ${item.id}`);
  fl.words.forEach(w => {
    assert(w.normalizedFirst.length >= 1, `Inicial vacía en ${item.id}`);
  });
});

console.log("4. Verificando Lecciones Duolingo en los 11 bloques...");
ALUCINE_SCRIPT.scenes.forEach(sc => {
  sc.beats.forEach(b => {
    const beatItems = allItems.filter(it => it.beatId === b.id);
    assert(beatItems.length > 0, `Bloque vacío: ${b.id}`);
    const lesson = AppExercises.buildDuolingoLesson(beatItems, allItems);
    assert(lesson.length >= beatItems.length && lesson.length <= 14, `Lección fuera de rango en ${b.id}`);
  });
});

console.log("5. Verificando comparación vocal/escrita...");
const cmp = AppUtils.compareSpokenText(
  "(Sonriendo) Bueno señorita Marion, bienvenida al Motel Bates.",
  "bueno senorita marion bienvenida al motel bates"
);
assert.strictEqual(cmp.scorePct, 100, "Comparación exacta normalizada debe dar 100%");

console.log("6. Verificando parser universal con guion-alucine.txt y un guion personalizado...");
const rawAlucineTxt = fs.readFileSync(path.join(rootDir, "guion-alucine.txt"), "utf8");
const parsedAlucine = AppParser.parsePlainTextScript(rawAlucineTxt);
assert.strictEqual(parsedAlucine.scenes.length, 2, "guion-alucine.txt debe detectar 2 escenas");
const parsedNorman = parsedAlucine.scenes[0].turns.filter(t => t.type === "line" && t.speaker === "NORMAN");
const parsedJack = parsedAlucine.scenes[1].turns.filter(t => t.type === "line" && t.speaker === "JACK");
assert.strictEqual(parsedNorman.length, 38, "Parser debe detectar 38 líneas de NORMAN");
assert.strictEqual(parsedJack.length, 56, "Parser debe detectar 56 líneas de JACK");

const customParsed = AppParser.parsePlainTextScript(
  `# OBRA: ENSAYO DE PRUEBA\n## ESCENA 1: EL PARQUE\n• ANA: LAURA\n• LUIS: PEDRO\n\nANA: (Mirando el reloj) Llegas tarde otra vez.\nLUIS: Había mucho tráfico en la avenida.`
);
assert.strictEqual(customParsed.title, "ENSAYO DE PRUEBA");
assert.strictEqual(customParsed.scenes.length, 1);
assert.strictEqual(customParsed.characters.length, 2);
assert.strictEqual(customParsed.characters[0].actor, "LAURA");

console.log("TODAS LAS VERIFICACIONES PASARON CORRECTAMENTE (94 réplicas, 11 bloques, parser universal).");
