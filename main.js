import Vector2D from "./class/Vector2D.js";
import AutomatonWithPathfinding from "./class/AutomatonWithPathfinding.js";
import Circle from "./class/Circle.js";
import Tweens from "./class/Tweens.js";

const THEMES = {
  starlight: {
    walkable: "#FFF8FA",
    wall: "#E88AA4",
    starFill: "#FCE9AB",
    starStroke: "#C42B34",
    trail: "#FC8A2D",
    glowColor: null,
    glowBlur: 0,
    hasHalo: false,
  },
  darkStar: {
    walkable: "#211C26",   // Near-Black
    wall: "#681F35",       // Oxblood
    starFill: "#F1E3CF",   // Candlelight
    starStroke: "#C7A56B", // Antique Gold
    trail: "#9D4058",      // Wine (avec pointes dorées via stroke/glow)
    glowColor: "#C7A56B",  // Antique Gold
    glowBlur: 14,
    hasHalo: true,
    haloRadius: 135,
    maxDimAlpha: 0.72,
  },
};

let currentMode = "starlight";

let starShake = null;
const STAR_SHAKE_DURATION = 220;
const STAR_SHAKE_AMPLITUDE = 4;

function triggerStarDeniedFeedback(now = performance.now()) {
  starShake = {
    startTime: now,
    duration: STAR_SHAKE_DURATION,
  };
}

function getStarShakeOffsetX(now = performance.now()) {
  if (!starShake) return 0;

  const elapsed = now - starShake.startTime;
  const progress = elapsed / starShake.duration;

  if (progress >= 1) {
    starShake = null;
    return 0;
  }

  const damping = 1 - progress;
  return Math.sin(progress * Math.PI * 4) * STAR_SHAKE_AMPLITUDE * damping;
}

function cellToCanvasCenter({ row, col }, cellSize) { // place étoile au milieu de la case
  return new Vector2D({
    x: (col + 0.5) * cellSize,
    y: (row + 0.5) * cellSize,
  });
}

function canvasToCell(x, y, cellSize) { // permet de savoir dans quelle case on se trouve après le clic
  return {
    row: Math.floor(y / cellSize),
    col: Math.floor(x / cellSize),
  };
}

function findFirstFreeCell(automaton) {  // trouve un endroit pour l étoile
  for (let row = 0; row < automaton.rows; row++) {
    for (let col = 0; col < automaton.cols; col++) {
      if (automaton.isAlive(row, col)) {
        return { row, col };
      }
    }
  }
  return null;
}

function generateTerrain(automaton) {
  automaton.setRules("B678/S345678");
  automaton.randomize(0.55);
  for (let i = 0; i < 8; i++) {
    automaton.applyRule();
  }
}

function drawThemedTerrain(ctx, automaton, size, palette, starPos) {
  for (let row = 0; row < automaton.rows; row++) {
    for (let col = 0; col < automaton.cols; col++) {
      const x = col * size;
      const y = row * size;

      ctx.fillStyle = automaton.isAlive(row, col) ? palette.walkable : palette.wall;
      ctx.fillRect(x, y, size, size);

      if (palette.hasHalo && starPos) {
        const centerX = x + size * 0.5;
        const centerY = y + size * 0.5;
        const dist = Math.hypot(centerX - starPos.x, centerY - starPos.y);
        const ratio = Math.min(Math.max((dist - size) / palette.haloRadius, 0), 1);
        const alpha = ratio * palette.maxDimAlpha;
        //calcule la distance de chaque case au centre de l'étoile pour poser un voile sombre progressif au-delà de la zone proche.

        if (alpha > 0.01) {
          ctx.fillStyle = `rgba(33, 28, 38, ${alpha.toFixed(3)})`;
          ctx.fillRect(x, y, size, size);
        }
      }
    }
  }
}

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const themeToggleBtn = document.getElementById("themeToggle");
const regenBtn = document.getElementById("regenBtn");
const hintEl = document.querySelector(".hint");

const cellSize = 20;
const cols = Math.floor(canvas.width / cellSize);
const rows = Math.floor(canvas.height / cellSize);

const terrain = new AutomatonWithPathfinding({
  rows,
  cols,
  aliveProbability: 0.55,
});

generateTerrain(terrain);

let currentCell = findFirstFreeCell(terrain);
while (!currentCell) { // relance tant qu il ny a pas de case libre pour l étoile
  generateTerrain(terrain);
  currentCell = findFirstFreeCell(terrain);
}

const initialPalette = THEMES[currentMode];
const player = new Circle({
  pos: cellToCanvasCenter(currentCell, cellSize),
  radius: cellSize * 0.4,
  fillColor: initialPalette.starFill,
  strokeColor: initialPalette.starStroke,
  trailColor: initialPalette.trail,
  glowColor: initialPalette.glowColor,
  glowBlur: initialPalette.glowBlur,
});

let currentPath = [];
let targetCell = null;

function applyTheme(mode) { // changement de thème
  currentMode = mode;
  const palette = THEMES[currentMode];
  const isDark = currentMode === "darkStar";

  document.body.classList.toggle("dark-mode", isDark);
  if (themeToggleBtn) {
    themeToggleBtn.textContent = isDark ? "Mode : Starlight (D)" : "Mode : Dark Star (D)";
  }

  if (hintEl) {
  hintEl.textContent =
    mode === "darkStar"
      ? "Cliquez sur une case sombre pour déplacer l'étoile"
      : "Cliquez sur une case claire pour déplacer l'étoile";
}

  player.fillColor = palette.starFill;
  player.strokeColor = palette.starStroke;
  player.trailColor = palette.trail;
  player.glowColor = palette.glowColor;
  player.glowBlur = palette.glowBlur;
}

function regenerateWorld() {
  tweens.deleteAll();
  isMoving = false;
  currentPath = [];
  targetCell = null;
  player.clearTrail();

  generateTerrain(terrain);

  let freeCell = findFirstFreeCell(terrain);
  while (!freeCell) {
    generateTerrain(terrain);
    freeCell = findFirstFreeCell(terrain);
  }

  currentCell = freeCell;
  player.pos = cellToCanvasCenter(currentCell, cellSize);
}

function renderScene() {
  drawThemedTerrain(ctx, terrain, cellSize, THEMES[currentMode], player.pos);

  const originalX = player.pos.x;
  player.pos.x = originalX + getStarShakeOffsetX();
  player.draw(ctx);
  player.pos.x = originalX;
}

function buildPathFromFlowMap(startCell, destCell) {
  if (!startCell || !destCell) return [];
  if (startCell.row === destCell.row && startCell.col === destCell.col) {
    return [];
  }

  const path = [];
  let cursor = { row: startCell.row, col: startCell.col };
  const visited = new Set([`${cursor.row},${cursor.col}`]);

  while (cursor && !(cursor.row === destCell.row && cursor.col === destCell.col)) {
    const next = terrain.flowMap[cursor.row]?.[cursor.col];
    if (!next) {
      return [];
    } //on ajoute la position courant indiquée par flowmap  au tableau path
    // si pas de position next, renvoie chein vide
    const key = `${next.row},${next.col}`;
    if (visited.has(key)) break; // si on a déjà visité cette case, on sort de la boucle pour éviter une boucle infinie
    visited.add(key);

    path.push({ row: next.row, col: next.col });
    cursor = next;
  }

  return path;
}

const tweens = new Tweens(); // créé gestionnaire d'animations (glissement de l'étoile)
let isMoving = false; // pour la trainée

function stepToNextCell() {
  if (currentPath.length === 0) { // si vide c'est que l étoile est arrivée
    isMoving = false;
    player.clearTrail(); // on efface la trainée
    return;
  }

  isMoving = true;
  const fromCell = { row: currentCell.row, col: currentCell.col }; //mémoriser départ
  const nextCell = currentPath.shift(); //prend la 1re case suivante de la liste et la retire de currentPath car on va la parcourir mtn
  const startPos = cellToCanvasCenter(fromCell, cellSize);
  const endPos = cellToCanvasCenter(nextCell, cellSize);

  tweens.create({
    dur: currentMode === "darkStar" ? 145 : 120,
    from: 0,
    to: 1,
    ease: "quadOut", // démarre vite et ralentit à l'arrivée
    animate: (t) => {
      player.pos = startPos.clone().lerp(endPos, t);
    }, // à chaque image, calcule la pos. intermédiaire  entre startPos et endPos selon t (0 à 1) et clone protège startPos pour ne pas l altérer
    onComplete: () => {
      currentCell = { row: nextCell.row, col: nextCell.col };
      stepToNextCell();
    },
  });
}

canvas.addEventListener("pointerdown", (event) => { 
  const { row, col } = canvasToCell(event.offsetX, event.offsetY, cellSize); //transforme px en num de ligne et colonne

  if (row < 0 || row >= terrain.rows || col < 0 || col >= terrain.cols) return;
  if (!terrain.isAlive(row, col)) { //vrai si praticable
    triggerStarDeniedFeedback(); //si faux, étoile et stop
    return;
  }

  tweens.deleteAll();
  targetCell = { row, col };
  terrain.flowFieldTo(targetCell.row, targetCell.col);
  currentPath = buildPathFromFlowMap(currentCell, targetCell);

  if (currentPath.length === 0) {
    triggerStarDeniedFeedback();
    return;
  }

  stepToNextCell();
});

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    applyTheme(currentMode === "starlight" ? "darkStar" : "starlight");
  });
}

if (regenBtn) {
  regenBtn.addEventListener("click", regenerateWorld);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "r") {
    regenerateWorld();
  } else if (key === "d") {
    applyTheme(currentMode === "starlight" ? "darkStar" : "starlight");
  }
});

let lastTime = performance.now();

function loop(now) {
  const dt = now - lastTime;
  lastTime = now;

  tweens.update(dt); //fait avancer animation en cours, déplace player.pos
  if (isMoving) {
    player.recordTrail(); //enregistre nvlle positions pour la trainée
  }
  renderScene(); //redessine terrain (avec halo si actif) puis étoile

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);