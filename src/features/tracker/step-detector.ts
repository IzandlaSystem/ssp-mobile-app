/**
 * Client-side mirror of the firmware's hysteresis peak detector
 * (sport_detector_module.c, and tools/ble_test.py's LiveStepDetector) run
 * against the live IMU stream, so steps show up in the UI in real time
 * instead of only after a session list/download. This is an estimate for
 * live feedback — the authoritative count is the one the firmware patches
 * into the session (StoredSessionInfo.totalSteps / ParsedFirmwareSession.totalSteps).
 */
export class LiveStepDetector {
  static readonly RISE_THRESHOLD_MG = 150;
  static readonly FALL_THRESHOLD_MG = -80;
  static readonly REFRACTORY_SAMPLES = 12;
  static readonly BASELINE_ALPHA = 0.02;

  private baselineMg = 1000;
  private armed = false;
  private lastIndex = -LiveStepDetector.REFRACTORY_SAMPLES;
  private sampleIndex = 0;
  private _total = 0;

  get total() {
    return this._total;
  }

  reset() {
    this.baselineMg = 1000;
    this.armed = false;
    this.lastIndex = -LiveStepDetector.REFRACTORY_SAMPLES;
    this.sampleIndex = 0;
    this._total = 0;
  }

  /** Returns true if this sample completed a step. */
  feed(ax: number, ay: number, az: number): boolean {
    const magnitude = Math.hypot(ax, ay, az);
    this.baselineMg += LiveStepDetector.BASELINE_ALPHA * (magnitude - this.baselineMg);
    const deviation = magnitude - this.baselineMg;
    this.sampleIndex += 1;

    if (!this.armed) {
      if (deviation > LiveStepDetector.RISE_THRESHOLD_MG) this.armed = true;
      return false;
    }

    if (deviation < LiveStepDetector.FALL_THRESHOLD_MG) {
      this.armed = false;
      if (this.sampleIndex - this.lastIndex >= LiveStepDetector.REFRACTORY_SAMPLES) {
        this.lastIndex = this.sampleIndex;
        this._total += 1;
        return true;
      }
    }
    return false;
  }
}
