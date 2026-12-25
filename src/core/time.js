export const now = () => performance.now();
export const sleep = (ms) => new Promise((e) => setTimeout(e, ms));
