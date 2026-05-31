export class TimeStepper {
  private currentTime: number = 0;
  private targetTime: number = 0;
  private playSpeed: number = 1;
  private isPlaying: boolean = false;
  private lastFrameTime: number = 0;
  private maxYear: number = 1000;
  private minYear: number = 0;
  private timeScale: number = 1;

  constructor(initialYear: number = 0) {
    this.currentTime = initialYear;
    this.targetTime = initialYear;
  }

  start(): void {
    this.isPlaying = true;
    this.lastFrameTime = performance.now();
  }

  stop(): void {
    this.isPlaying = false;
  }

  toggle(): boolean {
    this.isPlaying = !this.isPlaying;
    if (this.isPlaying) {
      this.lastFrameTime = performance.now();
    }
    return this.isPlaying;
  }

  setCurrentTime(year: number): void {
    this.currentTime = Math.max(this.minYear, Math.min(this.maxYear, year));
    this.targetTime = this.currentTime;
  }

  setTargetTime(year: number): void {
    this.targetTime = Math.max(this.minYear, Math.min(this.maxYear, year));
  }

  setPlaySpeed(speed: number): void {
    this.playSpeed = Math.max(0.1, Math.min(10, speed));
  }

  setTimeScale(scale: number): void {
    this.timeScale = scale;
  }

  setYearRange(min: number, max: number): void {
    this.minYear = min;
    this.maxYear = max;
    this.currentTime = Math.max(min, Math.min(max, this.currentTime));
    this.targetTime = Math.max(min, Math.min(max, this.targetTime));
  }

  update(): { deltaTime: number; currentYear: number; reachedTarget: boolean } {
    const now = performance.now();
    const deltaTime = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;

    if (this.isPlaying) {
      const yearIncrement = deltaTime * this.playSpeed * this.timeScale * 10;
      this.currentTime += yearIncrement;

      if (this.currentTime >= this.maxYear) {
        this.currentTime = this.maxYear;
        this.isPlaying = false;
      }

      this.targetTime = this.currentTime;
    } else if (Math.abs(this.currentTime - this.targetTime) > 0.1) {
      const direction = this.targetTime > this.currentTime ? 1 : -1;
      const jumpSpeed = deltaTime * this.playSpeed * 50;
      const diff = Math.abs(this.targetTime - this.currentTime);

      if (diff <= jumpSpeed) {
        this.currentTime = this.targetTime;
      } else {
        this.currentTime += direction * jumpSpeed;
      }
    }

    const reachedTarget = Math.abs(this.currentTime - this.targetTime) < 0.1;

    return {
      deltaTime,
      currentYear: this.currentTime,
      reachedTarget,
    };
  }

  getCurrentYear(): number {
    return this.currentTime;
  }

  getTargetYear(): number {
    return this.targetTime;
  }

  getPlaySpeed(): number {
    return this.playSpeed;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  reset(): void {
    this.currentTime = 0;
    this.targetTime = 0;
    this.isPlaying = false;
  }

  getYearRange(): { min: number; max: number } {
    return { min: this.minYear, max: this.maxYear };
  }

  getProgress(): number {
    return (this.currentTime - this.minYear) / (this.maxYear - this.minYear);
  }
}
