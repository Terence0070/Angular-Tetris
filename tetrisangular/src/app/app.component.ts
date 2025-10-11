import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

// Type pour représenter un tétromino : 4 rotations, chacune avec 4 positions de blocs
type Tetromino = number[][];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'Tetris Angular';

  // Dimensions de la grille
  readonly width = 10;  // 10 colonnes
  readonly height = 20; // 20 lignes
  gridSize = this.width * this.height; // Total : 200 cellules

  // Tableau représentant chaque cellule de la grille (vide, active, taken, ghost)
  cells: string[] = [];

  /**
   * Définition de tous les tétrominos avec leurs 4 rotations
   * Chaque nombre représente un décalage depuis la position actuelle
   * Par exemple : 0 = position actuelle, 1 = une case à droite, width = une ligne en dessous
   */
  tetrominoes: Tetromino[] = [
    // L - Pièce en forme de L
    [
      [0, this.width, this.width * 2, this.width * 2 + 1],        // Rotation 0°
      [this.width, this.width + 1, this.width + 2, this.width * 2], // Rotation 90°
      [0, 1, this.width + 1, this.width * 2 + 1],                 // Rotation 180°
      [this.width + 2, this.width * 2, this.width * 2 + 1, this.width * 2 + 2] // Rotation 270°
    ],
    // Z - Pièce en forme de Z
    [
      [0, 1, this.width + 1, this.width + 2],
      [1, this.width, this.width + 1, this.width * 2],
      [0, 1, this.width + 1, this.width + 2],
      [1, this.width, this.width + 1, this.width * 2]
    ],
    // T - Pièce en forme de T
    [
      [1, this.width, this.width + 1, this.width + 2],
      [1, this.width + 1, this.width + 2, this.width * 2 + 1],
      [this.width, this.width + 1, this.width + 2, this.width * 2 + 1],
      [1, this.width, this.width + 1, this.width * 2 + 1]
    ],
    // O - Pièce carrée (même forme pour toutes les rotations)
    [
      [0, 1, this.width, this.width + 1],
      [0, 1, this.width, this.width + 1],
      [0, 1, this.width, this.width + 1],
      [0, 1, this.width, this.width + 1]
    ],
    // I - Pièce en ligne droite
    [
      [1, this.width + 1, this.width * 2 + 1, this.width * 3 + 1], // Verticale
      [this.width, this.width + 1, this.width + 2, this.width + 3], // Horizontale
      [1, this.width + 1, this.width * 2 + 1, this.width * 3 + 1],
      [this.width, this.width + 1, this.width + 2, this.width + 3]
    ],
    // S - Pièce en forme de S
    [
      [0, this.width, this.width + 1, this.width * 2 + 1],
      [this.width + 1, this.width + 2, this.width * 2, this.width * 2 + 1],
      [0, this.width, this.width + 1, this.width * 2 + 1],
      [this.width + 1, this.width + 2, this.width * 2, this.width * 2 + 1]
    ],
    // J - Pièce en forme de J (L inversé)
    [
      [1, this.width + 1, this.width * 2 + 1, 2],
      [this.width, this.width + 1, this.width + 2, this.width * 2 + 2],
      [1, this.width + 1, this.width * 2 + 1, this.width * 2],
      [this.width, this.width * 2, this.width * 2 + 1, this.width * 2 + 2]
    ],
  ];

  // Couleurs associées à chaque type de tétromino
  colors = ['cyan', 'orange', 'red', 'purple', 'yellow', 'green', 'blue'];

  // État de la pièce actuelle
  currentRotation = 0;           // Rotation actuelle (0-3)
  currentTetromino!: number[];   // Forme actuelle (tableau de positions)
  currentTetrominoIndex = 0;     // Index du type de pièce (0-6)
  currentPosition = 4;           // Position de départ (milieu du haut)
  
  // File d'attente des 3 prochaines pièces
  nextQueue: number[] = [];
  
  // Système de Hold (sauvegarder une pièce)
  holdTetrominoIndex: number | null = null; // Pièce sauvegardée (null si aucune)
  canHold = true;                           // Peut-on utiliser Hold ? (une fois par pièce)

  // Timer et vitesse du jeu
  timer: any = null;            // Référence au setInterval
  baseInterval = 1000;          // Vitesse de base (1 seconde)
  interval = this.baseInterval; // Vitesse actuelle (diminue avec le niveau)
  
  // Statistiques du jeu
  score = 0;            // Score total
  level = 1;            // Niveau actuel (augmente tous les 10 lignes)
  linesCleared = 0;     // Nombre total de lignes effacées
  
  // État du jeu
  isGameOver = false;       // Le jeu est-il terminé ?
  isRunning = false;        // Le jeu est-il en cours ?
  actionMessage = '';       // Message d'action (SINGLE, DOUBLE, TRIPLE, TETRIS)
  warningZone = false;      // Y a-t-il des blocs dans les 8 premières lignes ?
  dangerZone = false;       // Y a-t-il des blocs dans les 4 premières lignes ?

  /**
   * Initialisation au démarrage du composant
   */
  ngOnInit() {
    this.initGrid();        // Créer la grille vide
    this.initQueue();       // Remplir la file d'attente des prochaines pièces
    this.spawnTetromino();  // Faire apparaître la première pièce
  }

  /**
   * Nettoyage à la destruction du composant
   */
  ngOnDestroy() {
    this.stopLoop(); // Arrêter le timer pour éviter les fuites mémoire
  }

  /**
   * Initialise la grille avec des cellules vides
   */
  initGrid() {
    this.cells = new Array(this.gridSize).fill('');
  }

  /**
   * Remplit la file d'attente avec 3 pièces aléatoires
   */
  initQueue() {
    this.nextQueue = [];
    for (let i = 0; i < 3; i++) {
      this.nextQueue.push(Math.floor(Math.random() * this.tetrominoes.length));
    }
  }

  /**
   * Démarre le jeu (ou le redémarre s'il était terminé)
   */
  start() {
    if (this.isGameOver) this.reset(); // Si game over, réinitialiser d'abord
    if (!this.isRunning) {
      this.isRunning = true;
      // Lancer le timer qui fait descendre les pièces automatiquement
      this.timer = setInterval(() => this.moveDown(), this.interval);
    }
  }

  /**
   * Met le jeu en pause
   */
  pause() {
    this.stopLoop();
    this.isRunning = false;
  }

  /**
   * Arrête le timer de descente automatique
   */
  stopLoop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Réinitialise complètement le jeu
   */
  reset() {
    this.isRunning = false;
    this.stopLoop();                     // Arrêter le timer
    this.initGrid();                     // Recréer une grille vide
    this.score = 0;                      // Remettre le score à 0
    this.level = 1;                      // Revenir au niveau 1
    this.linesCleared = 0;               // Remettre les lignes à 0
    this.isGameOver = false;             // Réactiver le jeu
    this.currentPosition = 4;            // Position de départ
    this.currentRotation = 0;            // Rotation initiale
    this.holdTetrominoIndex = null;      // Vider le Hold
    this.canHold = true;                 // Réautoriser le Hold
    this.interval = this.baseInterval;   // Revenir à la vitesse de base
    this.initQueue();                    // Régénérer la file d'attente
    this.spawnTetromino();               // Faire apparaître une nouvelle pièce
  }

  /**
   * Fait apparaître une nouvelle pièce en haut de la grille
   */
  spawnTetromino() {
    // Prendre la première pièce de la file et en ajouter une nouvelle à la fin
    this.currentTetrominoIndex = this.nextQueue.shift()!;
    this.nextQueue.push(Math.floor(Math.random() * this.tetrominoes.length));
    
    // Réinitialiser la rotation et la position
    this.currentRotation = 0;
    this.currentTetromino = this.tetrominoes[this.currentTetrominoIndex][this.currentRotation];
    this.currentPosition = 4; // Milieu de la ligne du haut
    this.canHold = true;      // Réautoriser le Hold pour cette pièce

    // Vérifier si la pièce peut apparaître (sinon c'est game over)
    if (this.collision(this.currentPosition, this.currentTetromino)) {
      this.isGameOver = true;
      this.stopLoop();
      this.isRunning = false;
    }

    this.draw(); // Dessiner la nouvelle pièce
  }

  /**
   * Système de Hold : sauvegarder la pièce actuelle pour plus tard
   */
  hold() {
    if (!this.canHold) return; // On ne peut Hold qu'une fois par pièce

    this.clearActive(); // Effacer la pièce actuelle de la grille
    
    if (this.holdTetrominoIndex === null) {
      // Si le Hold est vide, y mettre la pièce actuelle et en spawner une nouvelle
      this.holdTetrominoIndex = this.currentTetrominoIndex;
      this.spawnTetromino();
    } else {
      // Sinon, échanger la pièce actuelle avec celle en Hold
      const temp = this.holdTetrominoIndex;
      this.holdTetrominoIndex = this.currentTetrominoIndex;
      this.currentTetrominoIndex = temp;
      this.currentRotation = 0;
      this.currentTetromino = this.tetrominoes[this.currentTetrominoIndex][this.currentRotation];
      this.currentPosition = 4;
      
      // Si la pièce ne peut pas apparaître à la position 4, essayer position 3
      if (this.collision(this.currentPosition, this.currentTetromino)) {
        this.currentPosition = 3;
      }
      
      this.draw();
    }
    
    this.canHold = false; // Interdire le Hold jusqu'à la prochaine pièce
  }

  /**
   * Dessine la pièce actuelle et son fantôme sur la grille
   */
  draw() {
    this.clearActive();   // Effacer les pièces actives/fantômes précédentes
    this.drawGhost();     // Dessiner l'aperçu fantôme
    
    // Dessiner la pièce actuelle
    for (let i of this.currentTetromino) {
      const idx = this.currentPosition + i;
      if (idx >= 0 && idx < this.gridSize) {
        this.cells[idx] = `active ${this.colors[this.currentTetrominoIndex]}`;
      }
    }
    
    this.checkDangerZone(); // Vérifier si on est en zone dangereuse
  }

  /**
   * Dessine un aperçu fantôme de où la pièce va atterrir
   */
  drawGhost() {
    // Calculer où la pièce atterrirait si on la faisait descendre tout de suite
    let ghostPosition = this.currentPosition;
    while (!this.collision(ghostPosition + this.width, this.currentTetromino)) {
      ghostPosition += this.width;
    }
    
    // Ne dessiner le fantôme que s'il est différent de la position actuelle
    if (ghostPosition !== this.currentPosition) {
      for (let i of this.currentTetromino) {
        const idx = ghostPosition + i;
        // Ne dessiner que sur les cases vides (pas sur les blocs déjà posés)
        if (idx >= 0 && idx < this.gridSize && !this.cells[idx].startsWith('taken')) {
          this.cells[idx] = `ghost ${this.colors[this.currentTetrominoIndex]}`;
        }
      }
    }
  }

  /**
   * Vérifie si des blocs atteignent les 8 premières lignes (zone d'attention)
   */
  checkWarningZone() {
    const warningLine = this.width * 8; // 8 premières lignes = 80 premières cellules
    for (let i = 0; i < warningLine; i++) {
      if (this.cells[i].startsWith('taken')) {
        this.warningZone = true;
        return;
      }
    }
    this.warningZone = false;
  }

  /**
   * Vérifie si des blocs atteignent les 4 premières lignes (zone de danger)
   */
  checkDangerZone() {
    this.checkWarningZone(); // Vérifier d'abord la warning zone
    
    const dangerLine = this.width * 4; // 4 premières lignes = 40 premières cellules
    for (let i = 0; i < dangerLine; i++) {
      if (this.cells[i].startsWith('taken')) {
        this.dangerZone = true;
        return;
      }
    }
    this.dangerZone = false;
  }

  /**
   * Efface toutes les cellules actives (pièce en mouvement) et fantômes de la grille
   */
  clearActive() {
    for (let i = 0; i < this.gridSize; i++) {
      if (this.cells[i].startsWith('active') || this.cells[i].startsWith('ghost')) {
        this.cells[i] = '';
      }
    }
  }

  /**
   * Fige la pièce actuelle (la transforme en blocs "taken")
   * et vérifie s'il y a des lignes complètes
   */
  freeze() {
    // Marquer tous les blocs de la pièce comme "taken" (définitifs)
    for (let i of this.currentTetromino) {
      const idx = this.currentPosition + i;
      if (idx >= 0 && idx < this.gridSize) {
        this.cells[idx] = `taken ${this.colors[this.currentTetrominoIndex]}`;
      }
    }
    
    this.clearLines();      // Vérifier et effacer les lignes complètes
    this.spawnTetromino();  // Faire apparaître la prochaine pièce
  }

  /**
   * Fait descendre la pièce d'une ligne (appelé automatiquement par le timer)
   */
  moveDown() {
    if (this.isGameOver) return; // Ne rien faire si le jeu est terminé
    
    this.clearActive(); // Effacer l'affichage actuel
    
    // Vérifier si on peut descendre
    if (!this.collision(this.currentPosition + this.width, this.currentTetromino)) {
      this.currentPosition += this.width; // Descendre d'une ligne
      this.draw();
    } else {
      // Si on ne peut pas descendre, figer la pièce
      this.draw();
      this.freeze();
    }
  }

  /**
   * Déplace la pièce vers la gauche
   */
  moveLeft() {
    this.clearActive();
    // Vérifier qu'on ne sort pas des bords et qu'il n'y a pas de collision
    if (!this.edgeCollision(-1) && !this.collision(this.currentPosition - 1, this.currentTetromino)) {
      this.currentPosition -= 1;
    }
    this.draw();
  }

  /**
   * Déplace la pièce vers la droite
   */
  moveRight() {
    this.clearActive();
    // Vérifier qu'on ne sort pas des bords et qu'il n'y a pas de collision
    if (!this.edgeCollision(1) && !this.collision(this.currentPosition + 1, this.currentTetromino)) {
      this.currentPosition += 1;
    }
    this.draw();
  }

  /**
   * Fait tourner la pièce de 90° dans le sens horaire
   */
  rotateRight() {
    this.clearActive();
    
    // Calculer la prochaine rotation (0->1->2->3->0)
    const nextRotation = (this.currentRotation + 1) % 4;
    const next = this.tetrominoes[this.currentTetrominoIndex][nextRotation];

    // Vérifier que la rotation ne fait pas sortir la pièce de la grille
    const posX = this.currentPosition % this.width;
    const maxX = Math.max(...next.map(i => (this.currentPosition + i) % this.width));
    const minX = Math.min(...next.map(i => (this.currentPosition + i) % this.width));

    if (posX + (maxX - minX) >= this.width || posX + minX < 0) {
      this.draw();
      return; // Rotation impossible, on abandonne
    }

    // Système de "wall kicks" : essayer de décaler la pièce si la rotation simple ne marche pas
    const kicks = [0, -1, 1]; // Essayer : position actuelle, 1 case à gauche, 1 case à droite
    for (let k of kicks) {
      if (!this.collision(this.currentPosition + k, next)) {
        this.currentRotation = nextRotation;
        this.currentTetromino = next;
        this.currentPosition += k;
        break; // Rotation réussie, on sort de la boucle
      }
    }

    this.draw();
  }

  /**
   * Fait tourner la pièce de 90° dans le sens horaire
   */
  rotateLeft() {
    this.clearActive();
    
    // Calculer la prochaine rotation (4->3->2->1->0)
    const nextRotation = (this.currentRotation - 1 + 4) % 4;
    const next = this.tetrominoes[this.currentTetrominoIndex][nextRotation];

    // Vérifier que la rotation ne fait pas sortir la pièce de la grille
    const posX = this.currentPosition % this.width;
    const maxX = Math.max(...next.map(i => (this.currentPosition + i) % this.width));
    const minX = Math.min(...next.map(i => (this.currentPosition + i) % this.width));

    if (posX + (maxX - minX) >= this.width || posX + minX < 0) {
      this.draw();
      return; // Rotation impossible, on abandonne
    }

    // Système de "wall kicks" : essayer de décaler la pièce si la rotation simple ne marche pas
    const kicks = [0, -1, 1]; // Essayer : position actuelle, 1 case à gauche, 1 case à droite
    for (let k of kicks) {
      if (!this.collision(this.currentPosition + k, next)) {
        this.currentRotation = nextRotation;
        this.currentTetromino = next;
        this.currentPosition += k;
        break; // Rotation réussie, on sort de la boucle
      }
    }

    this.draw();
  }

  /**
   * Vérifie si un mouvement horizontal ferait sortir la pièce des bords
   * @param direction -1 pour gauche, +1 pour droite
   */
  edgeCollision(direction: number, pos = this.currentPosition, shape = this.currentTetromino) {
    for (let i of shape) {
      const idx = pos + i;
      const x = idx % this.width; // Position X dans la grille
      // Vérifier si on sort à gauche (x < 0) ou à droite (x >= width)
      if (x + direction < 0 || x + direction >= this.width) return true;
    }
    return false;
  }

  /**
   * Vérifie s'il y a une collision avec le bas de la grille ou des blocs déjà posés
   * @param pos Position à tester
   * @param shape Forme de la pièce à tester
   */
  collision(pos: number, shape: number[]) {
    for (let i of shape) {
      const idx = pos + i;
      // Collision avec le bas de la grille
      if (idx >= this.gridSize) return true;
      // Collision avec un bloc déjà posé
      if (idx >= 0 && this.cells[idx].startsWith('taken')) return true;
    }
    return false;
  }

  /**
   * Vérifie et efface les lignes complètes, met à jour le score et le niveau
   */
  clearLines() {
    let clearedCount = 0;
    
    // Parcourir toutes les lignes de bas en haut
    for (let row = this.height - 1; row >= 0; row--) {
      const rowStart = row * this.width;
      const rowIndices = Array.from({length: this.width}, (_, i) => rowStart + i);
      
      // Si toutes les cellules de la ligne sont occupées
      if (rowIndices.every(i => this.cells[i].startsWith('taken'))) {
        // Supprimer cette ligne et ajouter une ligne vide en haut
        this.cells.splice(rowStart, this.width);
        this.cells = new Array(this.width).fill('').concat(this.cells);
        clearedCount++;
        row++; // Revérifier la même ligne (car tout a descendu)
      }
    }

    // Si au moins une ligne a été effacée
    if (clearedCount > 0) {
      // Afficher le message correspondant
      const messages = ['', 'SINGLE!', 'DOUBLE!!', 'TRIPLE!!!', 'TETRIS!!!!'];
      this.actionMessage = messages[clearedCount];
      
      // Faire disparaître le message après 2 secondes
      setTimeout(() => {
        this.actionMessage = '';
      }, 2500);

      // Calculer et ajouter les points (avec multiplicateur de niveau)
      const baseScores = [0, 10, 40, 90, 160];
      const earnedScore = baseScores[clearedCount] * this.level;
      this.score += earnedScore;
      
      // Mettre à jour le compteur de lignes
      this.linesCleared += clearedCount;
      
      // Augmenter le niveau tous les 10 lignes
      const newLevel = Math.floor(this.linesCleared / 10) + 1;
      if (newLevel > this.level) {
        this.level = newLevel;
        this.updateSpeed(); // Accélérer le jeu
      }
    }
    
    this.checkDangerZone(); // Revérifier les zones de danger et d'attention
  }

  /**
   * Met à jour la vitesse du jeu en fonction du niveau
   */
  updateSpeed() {
    // Calculer le nouvel intervalle (plus rapide à chaque niveau, minimum 100ms)
    this.interval = Math.max(100, this.baseInterval - (this.level - 1) * 80);
    
    // Si le jeu est en cours, redémarrer le timer avec la nouvelle vitesse
    if (this.isRunning) {
      this.stopLoop();
      this.timer = setInterval(() => this.moveDown(), this.interval);
    }
  }

  /**
   * Génère l'aperçu d'une pièce pour l'affichage (Hold ou Next)
   * @param tetrominoIndex Index du type de pièce
   * @returns Tableau de 16 cellules (grille 4x4) avec les couleurs
   */
  getPreviewCells(tetrominoIndex: number): string[] {
    const previewSize = 16; // Grille 4x4
    const preview = new Array(previewSize).fill('');
    const shape = this.tetrominoes[tetrominoIndex][0]; // Toujours la première rotation
    
    // Convertir les positions de la grille 10x20 vers une grille 4x4
    for (let i of shape) {
      const row = Math.floor(i / this.width);  // Calculer la ligne
      const col = i % this.width;              // Calculer la colonne
      const previewIndex = row * 4 + col;      // Position dans la grille 4x4
      if (previewIndex < previewSize) {
        preview[previewIndex] = this.colors[tetrominoIndex];
      }
    }
    
    return preview;
  }

  /**
   * Génère l'aperçu de la pièce en Hold
   */
  getHoldPreviewCells(): string[] {
    if (this.holdTetrominoIndex === null) {
      return new Array(16).fill(''); // Grille vide si pas de Hold
    }
    return this.getPreviewCells(this.holdTetrominoIndex);
  }

  /**
   * Gestion des touches du clavier
   */
  @HostListener('window:keydown', ['$event'])
  handleKey(event: KeyboardEvent) {
    if (this.isGameOver) return; // Ne rien faire si le jeu est terminé
    
    switch (event.key) {
      case 'q':
      case 'ArrowLeft':
        if (this.isRunning) {
          this.moveLeft();
        }
        break;
      
      case 'd':
      case 'ArrowRight':
        if (this.isRunning) {
          this.moveRight();
        }
        break;
      
      case 's':
      case 'ArrowDown':
        if (this.isRunning) {
          this.moveDown();
        }
        break;
      
      case 'm':
      case 'x':
        if (this.isRunning) {
          this.rotateRight();
        }
        break;

      case 'l':
      case 'w':
        if (this.isRunning) {
          this.rotateLeft();
        }
        break;
      
      case ' ':
      case 'z':
      case 'ArrowUp':
        event.preventDefault(); // Empêcher le scroll de la page
        if (this.isRunning) {
        // Descendre jusqu'en bas
        while (!this.collision(this.currentPosition + this.width, this.currentTetromino)) {
          this.currentPosition += this.width;
        }
        this.draw();
        this.freeze();
        }
        break;
      
      case 'c':
      case 'Shift':
      case ' ':
        if (this.isRunning) {
          this.hold();
        }
        break;
      
      case 'p': // Pause/Reprendre
        this.isRunning ? this.pause() : this.start();
        break;
    }
  }
}