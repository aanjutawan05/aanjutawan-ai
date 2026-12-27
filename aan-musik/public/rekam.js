// AudioWorklet: kirim suara mikrofon mentah beserta nomor frame supaya letaknya di lagu tepat.
registerProcessor('rekam', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(2048); this.i = 0; this.f = 0; }
  process([masuk]) {
    const d = masuk[0];
    if (d) {
      if (!this.i) this.f = currentFrame;
      this.b.set(d, this.i); this.i += d.length;
      if (this.i >= 2048) { this.port.postMessage({ d: this.b, f: this.f }); this.b = new Float32Array(2048); this.i = 0; }
    }
    return true;
  }
});
