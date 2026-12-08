export class InputController {
  constructor(targetEl) {
    this.targetEl = targetEl;
    this.isHolding = false;
    this.onHoldStart = null;
    this.onHoldEnd = null;
  }

  attach() {
    this.targetEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (this.isHolding) return;
      this.isHolding = true;
      if (this.onHoldStart) this.onHoldStart();
    });
    this.targetEl.addEventListener("pointerup", () => {
      if (!this.isHolding) return;
      this.isHolding = false;
      if (this.onHoldEnd) this.onHoldEnd();
    });
    this.targetEl.addEventListener("pointercancel", () => {
      if (!this.isHolding) return;
      this.isHolding = false;
      if (this.onHoldEnd) this.onHoldEnd();
    });
    this.targetEl.addEventListener("pointerleave", () => {
      if (!this.isHolding) return;
      this.isHolding = false;
      if (this.onHoldEnd) this.onHoldEnd();
    });
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        if (this.isHolding) return;
        this.isHolding = true;
        if (this.onHoldStart) this.onHoldStart();
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        if (!this.isHolding) return;
        this.isHolding = false;
        if (this.onHoldEnd) this.onHoldEnd();
      }
    });
  }
}
