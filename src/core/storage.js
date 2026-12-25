const createStore = (getStorage) => ({
  get: (e) => {
    try {
      return getStorage().getItem("arena-game-" + e);
    } catch {
      return null;
    }
  },
  set: (e, t) => {
    try {
      if (t == null) {
        getStorage().removeItem("arena-game-" + e);
      } else {
        getStorage().setItem("arena-game-" + e, t);
      }
    } catch {}
  },
});

export const localStore = createStore(() => localStorage);
export const sessionStore = createStore(() => sessionStorage);

export const parseJson = (text) => {
  try {
    return JSON.parse(text || "null");
  } catch {
    return null;
  }
};
