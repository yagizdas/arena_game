import { settings } from "../client/state.js";

let sharedContext = null;

export const updateMasterVolume = () => {
  if (sharedContext) {
    sharedContext.vol.gain.value = Math.pow(settings.vol / 100, 1.6) * 1.5;
  }
};

if (window.AudioContext) {
  const A = window.AudioContext;
  window.AudioContext = class extends A {
    constructor(e) {
      if (sharedContext) {
        return sharedContext;
      }
      super(e);
      sharedContext = this;
      this.vol = this.createGain();
      this.vol.connect(super.destination);
      updateMasterVolume();
    }
    get destination() {
      return this.vol || super.destination;
    }
    close() {
      return Promise.resolve();
    }
  };
}
