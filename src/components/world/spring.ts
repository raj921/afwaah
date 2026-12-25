/** A damped spring. Stiffness sets how eager it is, damping how soon it settles; under 2*sqrt(stiffness) it overshoots. */
export class Spring {
  velocity = 0
  constructor(public value: number, private stiffness = 90, private damping = 11) {}
  to(target: number, dt: number) {
    // Small fixed steps keep it stable when a frame arrives late.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120)
      this.velocity += ((target - this.value) * this.stiffness - this.velocity * this.damping) * h
      this.value += this.velocity * h
    }
    return this.value
  }
  jump(value: number) {
    this.value = value
    this.velocity = 0
    return value
  }
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
