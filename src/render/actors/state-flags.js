// Second flag word of a unit row in the match snapshot (engine/game.js writes it).
export const STATE = {
  hidden: 1, // in a bush, the other team cannot see it
  rifle: 2, // Bora charging with the rifle
  rush: 4, // Berkay at full speed
  driftLeft: 8,
  driftRight: 16,
  cheats: 32, // Kaan's ultimate
  examining: 64, // Cihan's ultimate, the doctor
  patient: 128, // Cihan's ultimate, the patient
  drip: 256,
  rebar: 512, // Mehmet
  xray: 1024,
  inhale: 2048, // Ozan
  turbo: 8192,
  large: 16384, // grown by an augment
  huge: 32768,
};
