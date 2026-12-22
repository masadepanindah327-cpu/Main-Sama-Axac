// Online rooms. The anon key is public by design: the tables are locked, and the
// browser can only call the room functions, which validate every input.

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://eyfxgzyzykeikpisrhzs.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_1MTjgISic0FUAuieN8LdNA_nvsSBVcM";
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };

const SAFE_NAME = /^[\p{L}\p{N} _.-]{1,14}$/u;
export const cleanName = (name) => String(name || "").replace(/\s+/g, " ").trim();
export const validName = (name) => SAFE_NAME.test(cleanName(name));
export const cleanCode = (code) => String(code || "").trim().toUpperCase();
export const validCode = (code) => /^[A-HJ-NP-Z2-9]{5}$/.test(cleanCode(code));

async function rpc(fn, args) {
  let res;
  try {
    res = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(args) });
  } catch {
    throw new Error("Tidak bisa terhubung. Cek internetmu.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message || "Server menolak permintaan");
  return body;
}

export const createRoom = (name) => rpc("create_room", { p_name: cleanName(name) });
export const joinRoom = (code, name) => rpc("join_room", { p_code: cleanCode(code), p_name: cleanName(name) });
export const roomState = (code) => rpc("room_state", { p_code: cleanCode(code) });
export const castVote = (token, game) => rpc("cast_vote", { p_token: token, p_game: game });
export const hostSet = (token, status, game = null) => rpc("host_set", { p_token: token, p_status: status, p_game: game });
// A random secret lives only on this device. The server ties a leaderboard name to the first secret that used it,
// so nobody else can add to or overwrite that name's score.
export function deviceSecret() {
  try {
    let v = localStorage.getItem("rahasia");
    if (!v) { v = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => (crypto.getRandomValues(new Uint8Array(1))[0] & 15).toString(16)); localStorage.setItem("rahasia", v); }
    return v;
  } catch { return null; }
}
// A result only counts against a play ticket the server issued at least 12 seconds earlier, and a ticket works once.
export const startPlay = (game) => {
  const secret = deviceSecret();
  if (!secret) return Promise.resolve(null);
  return rpc("start_play", { p_game: game, p_secret: secret }).catch(() => null);
};
export const submitResult = async (name, game, result, ticket) => {
  const secret = deviceSecret();
  const play = await ticket;
  if (!secret || !play) return;
  return rpc("submit_result", { p_name: cleanName(name), p_game: game, p_result: result, p_secret: secret, p_play: play });
};
export const topPlayers = () => rpc("top_players", {});
export const topGames = () => rpc("top_games", {});
export const leaveRoom = (token) => rpc("leave_room", { p_token: token }).catch(() => {});

// This device's seat in a room lives in sessionStorage, so a reload keeps it.
const SEAT = "kursi";
export function saveSeat(seat) { try { sessionStorage.setItem(SEAT, JSON.stringify(seat)); } catch {} }
export function readSeat() { try { return JSON.parse(sessionStorage.getItem(SEAT)); } catch { return null; } }
export function clearSeat() { try { sessionStorage.removeItem(SEAT); } catch {} }

// The most voted game wins, a tie is drawn at random. With no votes, anything goes.
export function pickGame(players, options, random = Math.random) {
  const tally = new Map(options.map((id) => [id, 0]));
  for (const p of players) if (tally.has(p.vote)) tally.set(p.vote, tally.get(p.vote) + 1);
  const best = Math.max(...tally.values());
  const top = [...tally].filter(([, n]) => n === best).map(([id]) => id);
  return top[Math.floor(random() * top.length)];
}

// Moves travel over a Realtime broadcast channel. Messages that arrive before a
// round's board is ready are kept and replayed, so a slow device never misses one.
export function openNet(seat, onGone, load = () => import("@supabase/supabase-js")) {
  // The Supabase client is 120 KB, so it loads only when someone actually plays online.
  let client = null, channel = null, closed = false;
  let round = 0, listener = null, buffer = [];
  const outbox = [];
  load().then(({ createClient }) => {
    if (closed) return;
    client = createClient(URL, KEY, { realtime: { params: { eventsPerSecond: 20 } } });
    channel = client.channel(`room:${seat.chan || seat.code}`, { config: { broadcast: { self: false } } });
    channel.on("broadcast", { event: "move" }, ({ payload }) => {
      if (!payload || typeof payload.r !== "number") return;
      if (payload.r === round && listener) listener(payload.m);
      else if (payload.r >= round) buffer.push(payload);
    });
    channel.subscribe();
    outbox.splice(0).forEach((m) => channel.send(m));
  });
  return {
    slot: seat.slot,
    send(m) {
      const msg = { type: "broadcast", event: "move", payload: { r: round, m } };
      if (channel) channel.send(msg); else outbox.push(msg);
    },
    // A board announces which round it is; it receives that round's moves from now on.
    listen(r, fn) {
      round = r; listener = fn;
      const ready = buffer.filter((p) => p.r === r);
      buffer = buffer.filter((p) => p.r > r);
      ready.forEach((p) => fn(p.m));
      return () => { if (listener === fn) listener = null; };
    },
    close() { closed = true; listener = null; if (client && channel) client.removeChannel(channel); onGone?.(); },
  };
}
