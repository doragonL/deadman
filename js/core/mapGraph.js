// 方角: 0=北(上), 1=東(右), 2=南(下), 3=西(左)
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

export class TaCorridorMap {
  constructor() {
    this.width = 3;
    this.height = 3;
    this.startNode = { x: 0, y: 2 };
    this.exitNode = { x: 2, y: 0 };
    this.reset();
  }

  reset() {
    this.node = { ...this.startNode };
    this.dir = 0; // 北向き開始
    this.progress = 0; // 0..100（現在の廊下の進捗）
    this.depth = 1; // 踏破した廊下数（深度）
    this.lastSafeNode = { ...this.startNode };
    this.lastSafeDir = 0;
  }

  // 捕まったとき「少し手前から静かにやり直し」
  rewindSlightly() {
    if (this.progress > 25) {
      this.progress = Math.max(0, this.progress - 38);
    } else {
      this.node = { ...this.lastSafeNode };
      this.dir = this.lastSafeDir;
      this.progress = 10;
    }
  }

  inBounds(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  getNextNode(x, y, dir) {
    const nx = x + DX[dir];
    const ny = y + DY[dir];
    return this.inBounds(nx, ny) ? { x: nx, y: ny } : null;
  }

  // 現在いるノードから、進行方向基準で「左・まっすぐ・右」に進めるか返す
  getTurnOptions() {
    const leftDir = (this.dir + 3) % 4;
    const straightDir = this.dir;
    const rightDir = (this.dir + 1) % 4;

    const options = {
      left: Boolean(this.getNextNode(this.node.x, this.node.y, leftDir)),
      straight: Boolean(this.getNextNode(this.node.x, this.node.y, straightDir)),
      right: Boolean(this.getNextNode(this.node.x, this.node.y, rightDir)),
    };

    // 行き止まり（角で3方向とも不可になるケースは田の字では起きないが念のため）
    if (!options.left && !options.straight && !options.right) {
      options.left = true;
    }
    return options;
  }

  // 角の正面に「大きな窓（夜の校庭・向かいの校舎）」があるか
  // 進行方向まっすぐが外周（壁）の場合に大きな正面窓となる
  hasFrontWindowAtCorner() {
    return !this.getNextNode(this.node.x, this.node.y, this.dir);
  }

  // 方向選択を確定して次の廊下へ入る
  applyTurn(choice) {
    this.lastSafeNode = { ...this.node };
    this.lastSafeDir = this.dir;

    if (choice === 'left') this.dir = (this.dir + 3) % 4;
    else if (choice === 'right') this.dir = (this.dir + 1) % 4;

    this.progress = 0;
  }

  // 前進して次のノードへ到達したか判定
  advance(deltaDistance, segmentLength) {
    const target = this.getNextNode(this.node.x, this.node.y, this.dir);
    if (!target) {
      return { reachedNode: true, reachedExit: false };
    }

    this.progress += deltaDistance;
    if (this.progress >= segmentLength) {
      this.lastSafeNode = { ...this.node };
      this.lastSafeDir = this.dir;
      this.node = target;
      this.progress = 0;
      this.depth += 1;

      const reachedExit =
        this.node.x === this.exitNode.x && this.node.y === this.exitNode.y;
      return { reachedNode: true, reachedExit };
    }
    return { reachedNode: false, reachedExit: false };
  }

  // 出口までのマンハッタン距離（演出の緊張感や案内ヒントに利用）
  distanceToExit() {
    return (
      Math.abs(this.node.x - this.exitNode.x) +
      Math.abs(this.node.y - this.exitNode.y)
    );
  }

  // 次のノードが出口かどうか
  isFacingExitCorridor() {
    const next = this.getNextNode(this.node.x, this.node.y, this.dir);
    return Boolean(
      next && next.x === this.exitNode.x && next.y === this.exitNode.y
    );
  }

  // 田の字のノード間マンハッタン距離
  static distanceBetween(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  // 指定ノードの隣接ノード一覧
  getNeighbors(node) {
    const list = [];
    for (let d = 0; d < 4; d += 1) {
      const n = this.getNextNode(node.x, node.y, d);
      if (n) list.push(n);
    }
    return list;
  }
}
