// Cloudflare Worker: hands short-lived passes for the nearest Cloudflare relay to the game.
// Needs two secrets: TURN_KEY_ID and TURN_KEY_API_TOKEN. How to set it up: README.md, "Yakın aktarma".
const PAGES = ["https://yagizdas.github.io", "http://localhost:8080"];
const SECONDS = 6 * 60 * 60;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = {
      "Access-Control-Allow-Origin": PAGES.includes(origin) ? origin : PAGES[0],
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
      Vary: "Origin",
    };
    if (request.method !== "GET" || !PAGES.includes(origin)) {
      return new Response("{}", { status: 403, headers });
    }
    const answer = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ttl: SECONDS }),
      },
    );
    return new Response(answer.ok ? await answer.text() : "{}", { status: answer.ok ? 200 : 502, headers });
  },
};
