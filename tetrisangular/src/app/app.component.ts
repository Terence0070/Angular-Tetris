import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

type Tetromino = number[][]; // Premier élément -> La rotation. Le second élément -> La position de chaque bloc

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'Tetris Angular';

  readonly width = 10;
  readonly height = 20;
  gridSize = this.width * this.height;

  cells: string[] = [];

  tetrominoes: Tetromino[] = [
    // L
    [
      [1, this.width + 1, this.width * 2 + 1, 2],
      [this.width, this.width + 1, this.width + 2, this.width * 2 + 2],
      [1, this.width + 1, this.width * 2 + 1, this.width * 2],
      [this.width, this.width * 2, this.width * 2 + 1, this.width * 2 + 2]
    ],
    // Z
    [
      [0, this.width, this.width + 1, this.width * 2 + 1],
      [this.width + 1, this.width + 2, this.width * 2, this.width * 2 + 1],
      [0, this.width, this.width + 1, this.width * 2 + 1],
      [this.width + 1, this.width + 2, this.width * 2, this.width * 2 + 1]
    ],
    // T
    [
      [1, this.width, this.width + 1, this.width + 2],
      [1, this.width + 1, this.width + 2, this.width * 2 + 1],
      [this.width, this.width + 1, this.width + 2, this.width * 2 + 1],
      [1, this.width, this.width + 1, this.width * 2 + 1]
    ],
    // O
    [
      [0, 1, this.width, this.width + 1],
      [0, 1, this.width, this.width + 1],
      [0, 1, this.width, this.width + 1],
      [0, 1, this.width, this.width + 1]
    ],
    // I
    [
      [1, this.width + 1, this.width * 2 + 1, this.width * 3 + 1],
      [this.width, this.width + 1, this.width + 2, this.width + 3],
      [1, this.width + 1, this.width * 2 + 1, this.width * 3 + 1],
      [this.width, this.width + 1, this.width + 2, this.width + 3]
    ],
    // S
    [
      [0, 1, this.width + 1, this.width + 2],
      [1, this.width, this.width + 1, this.width * 2],
      [0, 1, this.width + 1, this.width + 2],
      [1, this.width, this.width + 1, this.width * 2]
    ],
    // J
    [
      [0, this.width, this.width * 2, this.width * 2 + 1],
      [this.width, this.width + 1, this.width + 2, this.width * 2],
      [0, 1, this.width + 1, this.width * 2 + 1],
      [this.width + 2, this.width * 2, this.width * 2 + 1, this.width * 2 + 2]
    ]
  ];



  colors = ['cyan','orange','red','purple','yellow', 'green','blue'];

  currentRotation = 0;
  currentTetromino!: number[];
  currentTetrominoIndex = 0;
  currentPosition = 4;
  nextTetrominoIndex = 0;

  timer: any = null;
  interval = 600;
  score = 0;
  isGameOver = false;
  isRunning = false;

  ngOnInit() {
    this.initGrid();
    this.spawnTetromino();
  }

  ngOnDestroy() {
    this.stopLoop();
  }

  initGrid() {
    this.cells = new Array(this.gridSize).fill('');
  }

  start() {
    if (this.isGameOver) this.reset();
    if (!this.isRunning) {
      this.isRunning = true;
      this.timer = setInterval(() => this.moveDown(), this.interval);
    }
  }

  pause() {
    this.stopLoop();
    this.isRunning = false;
  }

  stopLoop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  reset() {
    this.stopLoop();
    this.initGrid();
    this.score = 0;
    this.isGameOver = false;
    this.currentPosition = 4;
    this.currentRotation = 0;
    this.nextTetrominoIndex = Math.floor(Math.random() * this.tetrominoes.length);
    this.spawnTetromino();
  }

  spawnTetromino() {
    this.currentTetrominoIndex = this.nextTetrominoIndex || Math.floor(Math.random() * this.tetrominoes.length);
    this.nextTetrominoIndex = Math.floor(Math.random() * this.tetrominoes.length);
    this.currentRotation = 0;
    this.currentTetromino = this.tetrominoes[this.currentTetrominoIndex][this.currentRotation];
    this.currentPosition = 4;

    if (this.collision(this.currentPosition, this.currentTetromino)) {
      this.isGameOver = true;
      this.stopLoop();
      this.isRunning = false;
    }

    this.draw();
  }

  draw() {
    this.clearActive();
    for (let i of this.currentTetromino) {
      const idx = this.currentPosition + i;
      if (idx >= 0 && idx < this.gridSize) this.cells[idx] = `active ${this.colors[this.currentTetrominoIndex]}`;
    }
  }

  clearActive() {
    for (let i = 0; i < this.gridSize; i++) {
      if (this.cells[i].startsWith('active')) this.cells[i] = '';
    }
  }

  freeze() {
    for (let i of this.currentTetromino) {
      const idx = this.currentPosition + i;
      if (idx >= 0 && idx < this.gridSize) this.cells[idx] = `taken ${this.colors[this.currentTetrominoIndex]}`;
    }
    this.clearLines();
    this.spawnTetromino();
  }

  moveDown() {
    if (this.isGameOver) return;
    this.clearActive();
    if (!this.collision(this.currentPosition + this.width, this.currentTetromino)) {
      this.currentPosition += this.width;
      this.draw();
    } else {
      this.draw();
      this.freeze();
    }
  }

  moveLeft() {
    this.clearActive();
    if (!this.edgeCollision(-1) && !this.collision(this.currentPosition - 1, this.currentTetromino)) this.currentPosition -= 1;
    this.draw();
  }

  moveRight() {
    this.clearActive();
    if (!this.edgeCollision(1) && !this.collision(this.currentPosition + 1, this.currentTetromino)) this.currentPosition += 1;
    this.draw();
  }

  rotate() {
    this.clearActive();
    const nextRotation = (this.currentRotation + 1) % 4;
    const next = this.tetrominoes[this.currentTetrominoIndex][nextRotation];

    const posX = this.currentPosition % this.width;
    const maxX = Math.max(...next.map(i => (this.currentPosition + i) % this.width));
    const minX = Math.min(...next.map(i => (this.currentPosition + i) % this.width));

    if (posX + (maxX - minX) >= this.width || posX + minX < 0) {
      this.draw();
      return;
    }

    const kicks = [0, -1, 1];
    for (let k of kicks) {
      if (!this.collision(this.currentPosition + k, next)) {
        this.currentRotation = nextRotation;
        this.currentTetromino = next;
        this.currentPosition += k;
        break;
      }
    }

    this.draw();
  }


  edgeCollision(direction: number, pos = this.currentPosition, shape = this.currentTetromino) {
    for (let i of shape) {
      const idx = pos + i;
      const x = idx % this.width;
      if (x + direction < 0 || x + direction >= this.width) return true;
    }
    return false;
  }

  collision(pos: number, shape: number[]) {
    for (let i of shape) {
      const idx = pos + i;
      if (idx >= this.gridSize) return true;
      if (idx >= 0 && this.cells[idx].startsWith('taken')) return true;
    }
    return false;
  }

  clearLines() {
    for (let row = 0; row < this.height; row++) {
      const rowStart = row * this.width;
      const rowIndices = Array.from({length: this.width}, (_, i) => rowStart + i);
      if (rowIndices.every(i => this.cells[i].startsWith('taken'))) {
        this.cells.splice(rowStart, this.width);
        this.cells = new Array(this.width).fill('').concat(this.cells);
        this.score += 10;
      }
    }
  }

  @HostListener('window:keydown', ['$event'])
  handleKey(event: KeyboardEvent) {
    if (this.isGameOver) return;
    switch (event.key) {
      case 'q': this.moveLeft(); break;
      case 'd': this.moveRight(); break;
      case 's': this.moveDown(); break;
      case 'z':
      case 'm': this.rotate(); break;
      case ' ': 
        event.preventDefault();
        while (!this.collision(this.currentPosition + this.width, this.currentTetromino)) this.currentPosition += this.width;
        this.draw(); this.freeze();
        break;
      case 'p': this.isRunning ? this.pause() : this.start(); break;
    }
  }
}
