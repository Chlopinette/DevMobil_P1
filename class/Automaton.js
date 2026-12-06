// gère la grille du terrain (this.grid avec rows et cols), 
// le remplissage aléatoire (randomize), les règles de l'automate cellulaire 
// (setRules, countLiveNeighbors, applyRule) et le dessin de la grille (draw) 
// où 1 représente une case libre et 0 un mur.

export default class Automaton {
  // Le constructeur initialise les dimensions de la grille (rows et cols),
  // la probabilité initiale, les ensembles birth et survival,
  // et fabrique une grille vide (this.grid) où chaque case vaut 0 (mur) au départ.
  constructor({rows, cols, aliveProbability = 0, birth = [3], survival = [2, 3]}) {
    this.rows = rows;
    this.cols = cols;
    this.aliveProbability = aliveProbability;

    this.birth = new Set(birth);
    this.survival = new Set(survival);

    this.grid = [];
    for (let row = 0; row < this.rows; row++) {
      this.grid[row] = [];
      for (let col = 0; col < this.cols; col++) {
        this.grid[row][col] = 0;
      }
    }
  }
  // Remplit la grille aléatoirement selon une probabilité (ex. 0.55) :
  // 1 = cellule libre, 0 = mur.
  randomize(probability = this.aliveProbability) {
    this.aliveProbability = probability;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        this.grid[row][col] = Math.random() < this.aliveProbability ? 1 : 0;
      }
    }
  }
  // Renvoie true si la case (row, col) est libre (vaut 1), sinon false (mur = 0).
  isAlive(row, col) {
    return this.grid[row][col] === 1;
  }

  // Inverse l'état d'une case : 1 devient 0, et 0 devient 1.
  switchState(row, col) {
    this.grid[row][col] = this.isAlive(row, col) ? 0 : 1;
  }

  // Lit une règle au format "B678/S345678" et met à jour les ensembles birth et survival.
  setRules(rules) {
    const [birth, survival] = rules.toUpperCase().split("/");
    this.birth = new Set([...birth.slice(1)].map(Number));
    this.survival = new Set([...survival.slice(1)].map(Number));
  }
  // Compte les voisins vivants (1) autour de (row, col), sans effet tore (bords ignorés).
  countLiveNeighbors(row, col) {
    let count = 0;
    for (let dRow = -1; dRow <= 1; dRow++) {
      for (let dCol = -1; dCol <= 1; dCol++) {
        if (dRow === 0 && dCol === 0) continue;
        const nRow = row + dRow;
        const nCol = col + dCol;
        if (nRow >= 0 && nRow < this.rows && nCol >= 0 && nCol < this.cols) {
          if (this.grid[nRow][nCol] === 1) {
            count++;
          }
        }
      }
    }
    return count;
  }

  // Calcule la génération suivante en deux temps : on mémorise d'abord les changements,
  // puis on les applique afin de ne pas fausser le comptage des cases voisines.
  applyRule() {
    const toSwitch = [];
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const nbAlive = this.countLiveNeighbors(row, col);
        const alive = this.isAlive(row, col);
        if ((alive && !this.survival.has(nbAlive)) || (!alive && this.birth.has(nbAlive))) {
          toSwitch.push([row, col]);
        }
      }
    }
    for (const [row, col] of toSwitch) {
      this.switchState(row, col);
    }
  }
  // Dessine la grille sur le contexte 2D du canvas :
  // - 1 (cellule libre) : walkableColor
  // - 0 (mur) : wallColor
  draw(ctx, cellSize, { walkableColor = "#e2e8f0", wallColor = "#1e293b" } = {}) {
    ctx.save();
    ctx.shadowBlur = 0;

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        ctx.fillStyle = this.grid[row][col] === 1 ? walkableColor : wallColor;
        ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
      }
    }

    ctx.restore();
  }
}