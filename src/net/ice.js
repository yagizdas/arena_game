import { ICE_SERVERS, TURN_URL } from "./config.js";

const KEEP = 3 * 60 * 60 * 1e3;
const PATIENCE = 2e3;
let passes = null;
let askedAt = 0;

const isServer = (entry) => {
  const urls = [entry?.urls].flat();
  return urls.length > 0 && urls.every((url) => typeof url == "string" && /^(stun|turns?):/.test(url));
};

const ask = async () => {
  const answer = await fetch(TURN_URL, { signal: AbortSignal.timeout(PATIENCE) });
  const { iceServers } = await answer.json();
  return [iceServers]
    .flat()
    .filter(isServer)
    .slice(0, 4)
    .map(({ urls, username, credential }) => ({
      // browsers refuse port 53 and waste time on it
      urls: [urls].flat().filter((url) => !/:53(\?|$)/.test(url)),
      username,
      credential,
    }))
    .filter(({ urls }) => urls.length > 0);
};

/**
 * Where to look up our own address, plus a relay close by when one is set up (TURN_URL). The
 * browser itself takes the direct way whenever there is one. Without an answer it goes on without.
 */
export async function iceServers() {
  if (!TURN_URL) {
    return ICE_SERVERS;
  }
  if (!passes || Date.now() - askedAt > KEEP) {
    askedAt = Date.now();
    passes = ask().catch(() => {
      passes = null;
      return [];
    });
  }
  return [...ICE_SERVERS, ...(await passes)];
}
