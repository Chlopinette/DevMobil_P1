import Automaton from "./Automaton.js";

export default class AutomatonWithPathfinding extends Automaton {

  constructor(options) {
    super(options);
    this.flowMap = [];
  }
  // Retourne les cases voisines accessibles (8 directions sans effet tore).
  // Pour une diagonale, les deux cases adjacentes doivent aussi être libres.
  getWalkableNeighbors({ row, col }) {
    const neighbors = [];

    for (let dRow = -1; dRow <= 1; dRow++) {
      for (let dCol = -1; dCol <= 1; dCol++) {
        if (dRow === 0 && dCol === 0) continue;

        const nRow = row + dRow;
        const nCol = col + dCol;

        if (nRow < 0 || nRow >= this.rows || nCol < 0 || nCol >= this.cols) {
          continue;
        }

        if (!this.isAlive(nRow, nCol)) {
          continue;
        }

        if (dRow !== 0 && dCol !== 0) {
          const side1Free = this.isAlive(row + dRow, col);
          const side2Free = this.isAlive(row, col + dCol);
          if (!side1Free || !side2Free) {
            continue;
          }
        }

        neighbors.push({ row: nRow, col: nCol });
      }
    }

    return neighbors;
  }
  // Initialise flowMap avec la même taille que la grille (rows x cols),
  // en mettant false dans chaque case (aucun chemin calculé pour l'instant).
  initFlowMap() {
    this.flowMap = [];
    for (let row = 0; row < this.rows; row++) {
      this.flowMap[row] = [];
      for (let col = 0; col < this.cols; col++) {
        this.flowMap[row][col] = false;
      }
    }
  }

  // Calcule le flot (BFS) vers la cellule destination (row, col).
  // Chaque case accessible reçoit la cellule voisine suivante à rejoindre.
  flowFieldTo(row, col) {
    this.initFlowMap();
    const frontier = [];
    frontier.push({ row, col });
    this.flowMap[row][col] = { row, col };

    while (frontier.length > 0) {
      const cell = frontier.shift();
      this.getWalkableNeighbors(cell).forEach(next => {
        if (this.flowMap[next.row][next.col] === false) {
          frontier.push(next);
          this.flowMap[next.row][next.col] = cell;
        }
      });
    }

    this.flowMap[row][col] = false;
  }
}