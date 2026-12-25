const tickCallbacks = new Set();
let tickerStarted = false;

export function onTick(callback) {
  tickCallbacks.add(callback);
  if (!tickerStarted) {
    tickerStarted = true;
    const e = () => {
      for (const t of [...tickCallbacks]) {
        t();
      }
    };
    try {
      const t = new Worker(
        URL.createObjectURL(
          new Blob([`setInterval(()=>postMessage(0),${33.333333333333336})`], {
            type: "text/javascript",
          }),
        ),
      );
      t.onmessage = e;
      t.onerror = () => setInterval(e, 1e3 / 30);
    } catch {
      setInterval(e, 1e3 / 30);
    }
  }
  return () => tickCallbacks.delete(callback);
}
