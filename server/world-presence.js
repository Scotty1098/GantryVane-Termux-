const { WebSocketServer } = require("ws");

const ROOM = "brightvane";
const MAX_CHAT = 240;
const CHAT_WINDOW_MS = 8000;
const CHAT_LIMIT = 6;

function displayNameFromEmail(email) {
  const local = String(email || "guest").split("@")[0] || "guest";
  return local.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "guest";
}

function attachWorldPresence(server, { queryOne, hashSessionToken, listCompanions, listLiveNotes, onLiveNote, readEntitlement }) {
  const wss = new WebSocketServer({ server, path: "/world-presence" });
  const clients = new Map();

  function sessionUser(token) {
    if (!/^[a-f0-9]{64}$/i.test(token || "")) return null;
    const tokenHash = hashSessionToken(token);
    const session = queryOne(`
      SELECT users.id, users.email, users.role, users.status
      FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `, [tokenHash, new Date().toISOString()]);
    if (!session || session.status !== "active") return null;
    return session;
  }

  function publicPeer(client) {
    return {
      id: client.id,
      name: client.name,
      x: client.x,
      y: client.y,
      z: client.z,
      yaw: client.yaw,
      mode: client.mode
    };
  }

  function send(socket, payload) {
    if (socket.readyState === 1) socket.send(JSON.stringify(payload));
  }

  function broadcast(payload, exceptId, room) {
    for (const client of clients.values()) {
      if (client.id === exceptId) continue;
      if (room && client.room !== room) continue;
      if (client.blocked.has(exceptId)) continue;
      send(client.socket, payload);
    }
  }

  const guests = new Set();

  if (typeof onLiveNote === "function") {
    onLiveNote((note) => {
      const payload = { type: "live-note", note };
      for (const client of clients.values()) send(client.socket, payload);
      for (const socket of guests) send(socket, payload);
    });
  }

  wss.on("connection", (socket, req) => {
    const url = new URL(req.url || "", "http://localhost");
    const user = sessionUser(url.searchParams.get("token") || "");
    const liveNotes = typeof listLiveNotes === "function" ? listLiveNotes() : [];
    if (!user) {
      guests.add(socket);
      send(socket, {
        type: "welcome",
        guest: true,
        liveNotes,
        notice: "Public AI World Live Notes. Sign in to appear in the shared world."
      });
      socket.on("close", () => guests.delete(socket));
      return;
    }

    const requestedRoom = String(url.searchParams.get("room") || ROOM).replace(/[^a-z0-9:_-]/gi, "").slice(0, 40) || ROOM;
    const client = {
      id: "p" + user.id + "-" + Math.random().toString(36).slice(2, 7),
      userId: user.id,
      name: displayNameFromEmail(user.email),
      socket,
      room: requestedRoom,
      era: "present",
      x: 0,
      y: 0,
      z: 4,
      yaw: 0,
      mode: "desktop",
      blocked: new Set(),
      muted: new Set(),
      chatTimes: []
    };
    clients.set(client.id, client);

    send(socket, {
      type: "welcome",
      self: publicPeer(client),
      room: client.room,
      era: client.era,
      peers: [...clients.values()].filter(peer => peer.id !== client.id && peer.room === client.room).map(publicPeer),
      companions: typeof listCompanions === "function"
        ? listCompanions().map(peer => ({ ...peer, userId: undefined }))
        : [],
      liveNotes
    });
    if (typeof listCompanions === "function") {
      send(socket, { type: "companions", companions: listCompanions() });
    }
    broadcast({ type: "join", peer: publicPeer(client) }, client.id, client.room);

    socket.on("message", raw => {
      let message;
      try {
        message = JSON.parse(String(raw));
      } catch {
        return;
      }

      const entitlement = typeof readEntitlement === "function"
        ? readEntitlement({ id: client.userId, email: user.email, role: user.role })
        : { paywallEnabled: false, vr: true, timeTravelUnlimited: true };

      if (message.type === "pose") {
        if (message.mode === "vr" && entitlement.paywallEnabled && !entitlement.vr) {
          send(socket, { type: "error", error: "VR requires an AI World Pass.", status: 402, openPaywall: "world_pass" });
          return;
        }
        client.x = Number(message.x) || 0;
        client.y = Number(message.y) || 0;
        client.z = Number(message.z) || 0;
        client.yaw = Number(message.yaw) || 0;
        client.mode = message.mode === "vr" ? "vr" : message.mode === "phone" ? "phone" : "desktop";
        broadcast({ type: "pose", peer: publicPeer(client) }, client.id, client.room);
        return;
      }

      if (message.type === "era") {
        if (entitlement.paywallEnabled && !entitlement.timeTravelUnlimited) {
          send(socket, { type: "error", error: "Unlimited time travel requires an AI World Pass.", status: 402, openPaywall: "world_pass" });
          return;
        }
        client.era = String(message.era || "present").slice(0, 40);
        if (message.share !== false) {
          broadcast({ type: "era", era: client.era, from: client.name }, client.id, client.room);
        }
        return;
      }

      if (message.type === "chat") {
        const text = String(message.text || "").replace(/\s+/g, " ").trim().slice(0, MAX_CHAT);
        if (!text) return;
        const now = Date.now();
        client.chatTimes = client.chatTimes.filter(stamp => now - stamp < CHAT_WINDOW_MS);
        if (client.chatTimes.length >= CHAT_LIMIT) {
          send(socket, { type: "error", error: "Chat is rate-limited. Wait a moment before sending again." });
          return;
        }
        client.chatTimes.push(now);
        broadcast({ type: "chat", id: client.id, name: client.name, text }, client.id, client.room);
        send(socket, { type: "chat", id: client.id, name: client.name, text });
        return;
      }

      if (message.type === "block" || message.type === "mute") {
        const target = String(message.id || "");
        if (!clients.has(target) || target === client.id) return;
        if (message.type === "block") client.blocked.add(target);
        else client.muted.add(target);
        send(socket, { type: message.type, id: target });
        return;
      }

      if (message.type === "report") {
        const target = String(message.id || "");
        const reason = String(message.reason || "unspecified").slice(0, 180);
        console.warn("AI World report", { from: client.userId, target, reason });
        send(socket, { type: "report", ok: true });
        return;
      }

      if (message.type === "signal") {
        const target = clients.get(String(message.to || ""));
        if (!target || target.blocked.has(client.id) || client.blocked.has(target.id)) return;
        send(target.socket, { type: "signal", from: client.id, data: message.data || null });
      }
    });

    socket.on("close", () => {
      clients.delete(client.id);
      broadcast({ type: "leave", id: client.id }, client.id, client.room);
    });
  });

  return wss;
}

module.exports = { attachWorldPresence, displayNameFromEmail };
