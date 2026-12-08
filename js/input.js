export class InputController {
  constructor(targetEl) {
    this.targetEl = targetEl;
    this.isHolding = false;
    this.idleSec = 0;
    this.onFirstInteract = null;
    this._interacted = false;

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);

    targetEl.addEventListener("pointerdown", this._onPointerDown, { passive: false });
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("pointercancel", this._onPointerUp);
    window.addEventListener("blur", this._onPointerUp);
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
  }

  _notifyFirstInteract() {
    if (!this._interacted) {
      this._interacted = true;
      if (this.onFirstInteract) this.onFirstInteract();
    }
  }

  _handlePointerDown(e) {
    if (e.target.closest("button") || e.target.closest(".overlay:not(.hidden)")) {
      return;
    }
    e.preventDefault();
    this.isHolding = true;
    this.idleSec = 0;
    this._notifyFirstInteract();
  }

  _handlePointerUp() {
    this.isHolding = false;
  }

  _handleKeyDown(e) {
    if (e.code === "Space" && !e.repeat) {
      e.preventDefault();
      this.isHolding = true;
      this.idleSec = 0;
      this._notifyFirstInteract();
    }
  }

  _handleKeyUp(e) {
    if (e.code === "Space") {
      this.isHolding = false;
    }
  }

  reset() {
    this.isHolding = false;
    this.idleSec = 0;
  }

  update(dt) {
    if (this.isHolding) {
      this.idleSec = 0;
    } else {
      this.idleSec += dt;
    }
  }
}
