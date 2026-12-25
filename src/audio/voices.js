export const soundVoices = new Map();

export const playVoice = (owner, name, x, y, z, gain = 1, extra) => {
  const a = soundVoices.get(owner);
  if (a) {
    a(name, x, y, z, gain, extra);
  }
};
