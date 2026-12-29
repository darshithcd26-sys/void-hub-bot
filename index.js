// index.js — Void Hub Discord Bot · Beyond the Limits · v1.6.1 (Unified: Sales + Full Moon + Resilience fixes)
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const express = require("express");
const Database = require("better-sqlite3");
const {
    Client, GatewayIntentBits, EmbedBuilder, StringSelectMenuBuilder,
    ActionRowBuilder, ButtonBuilder, ButtonStyle, REST, Routes,
    SlashCommandBuilder, ActivityType, ModalBuilder, TextInputBuilder,
    TextInputStyle, PermissionFlagsBits, ChannelType, MessageFlags
} = require("discord.js");

// ─────────────────────────── CONFIG ───────────────────────────
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID || null;
const PAYMENT_CHANNEL_ID = process.env.PAYMENT_CHANNEL_ID || "1586951241294946365";

const CUSTOMER_ROLE_ID = process.env.CUSTOMER_ROLE_ID || null;
const MEMBER_ROLE_ID = process.env.MEMBER_ROLE_ID || null;
const ADMIN_ROLE_ID = process.env.ADMIN_ROLE_ID || null;
const TICKET_CATEGORY_ID = process.env.TICKET_CATEGORY_ID || null;

const DASHBOARD_PORT = Number(process.env.DASHBOARD_PORT || process.env.PORT || 3001);
const DASHBOARD_USER = process.env.DASHBOARD_USER || "admin";
const DASHBOARD_PASS = process.env.DASHBOARD_PASS || "changeme";

// Moon
const MOON_API_BASE = (process.env.MOON_API_BASE || "https://blox-fruits-api-blji.onrender.com").replace(/\/+$/, "");
const MOON_API_URL_OVERRIDE = (process.env.MOON_API_URL || "").trim();
const MOON_POLL_INTERVAL_MS = Number(process.env.MOON_POLL_INTERVAL_MS || 30_000);
const MOON_API_TIMEOUT_MS = Number(process.env.MOON_API_TIMEOUT_MS || 15_000);
const MOON_DISCOVERY_TIMEOUT_MS = Number(process.env.MOON_DISCOVERY_TIMEOUT_MS || 45_000);
const MOON_ANNOUNCE_CHANNEL_ID = process.env.ANNOUNCE_CHANNEL_ID || null;
const MOON_PING_ROLE_ID = process.env.PING_ROLE_ID || null;

const EMBER = 0xE8503A;
const INK = 0x14110F;
const LIME = 0xA3FF12;
const KNOX = 0x22C55E;
const PANDA = 0xF59E0B;
const SILVER = 0xC0C0C0;
const GOLD = 0xFFD700;
const PLATINUM = 0x67E8F9;
const SKY = 0x38BDF8;

const VERSION = "v1.6.1";
const FOUNDER = "riely_doodle";
const DISCORD_INVITE = "https://discord.gg/EhMmF5Yafe";
const WEBSITE_URL = "https://darshithcd26-sys.github.io/reily_doodles.github.io/";
const RAW_URL = "https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN";
const PANDA_LIB_URL = "https://secure.pandauth.com/pv4/lib";
const PANDA_FALLBACK_URL = "https://ads.pandauth.com/getkey/voidhubofficiallimited";
const UPI_ID = "9535390468@fam";
const LOADSTRING = 'loadstring(game:HttpGet("https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN"))()';

const TICKET_INACTIVITY_MS = 24 * 60 * 60 * 1000;
const PAYMENT_COOLDOWN_MS = 60_000;
const COOLDOWN_MS = 3000;
const SERVERS_PER_PAGE = 8;

const PLANS = {
    silver: {
        id: "silver", name: "Silver", emoji: "🥈", color: SILVER,
        price: "₹10", amount: 10, duration: "2 Days (48 Hours)", days: "2 Days", durationDays: 2,
        accounts: "3 Accounts (HWID Slots)", summary: "₹10 · 2 Days · 3 Accounts",
        perks: ["Full Blox Fruits Hub", "Dynamic Common Hit Engine (241 / 109)", "Panda Auth PUSL-V4 + Knox HWID Lock", "Fruit Sniper + Auto Store", "Standard Support"]
    },
    gold: {
        id: "gold", name: "Gold", emoji: "🥇", color: GOLD,
        price: "₹30", amount: 30, duration: "7 Days (1 Week)", days: "7 Days", durationDays: 7,
        accounts: "5 Accounts (HWID Slots)", summary: "₹30 · 7 Days · 5 Accounts",
        perks: ["Everything in Silver", "7 Days Full Access", "5 HWID Account Slots", "Raid / Dungeon / Boss Combat Tools", "Early Updates + Priority Support"]
    },
    platinum: {
        id: "platinum", name: "Platinum", emoji: "💎", color: PLATINUM,
        price: "₹100", amount: 100, duration: "3 Weeks (21 Days)", days: "3 Weeks", durationDays: 21,
        accounts: "10 Accounts (HWID Slots)", summary: "₹100 · 3 Weeks · 10 Accounts",
        perks: ["Everything in Gold", "3 Weeks Full Access (21 Days)", "10 HWID Account Slots", "VIP Priority Support + Early Builds", "Leaked Key Replacement (Once via Ticket)"]
    }
};

const SCRIPTS = [{ label: "Blox Fruits", value: "blox_fruits", emoji: "🍇", desc: "Void Hub · Blox Fruits · v1.6.1" }];
const byValue = Object.fromEntries(SCRIPTS.map((s) => [s.value, s]));

// ─────────────────────────── SQLITE (Void Hub) ───────────────────────────
const DB_FILE = process.env.DB_PATH || path.join(__dirname, "voidhub.db");
const JSON_DB_PATH = path.join(__dirname, "data.json");
const sql = new Database(DB_FILE);
sql.pragma("journal_mode = WAL");
sql.pragma("foreign_keys = ON");

sql.exec(`
CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY, userId TEXT NOT NULL, userTag TEXT, guildId TEXT,
    planId TEXT NOT NULL, utr TEXT NOT NULL, roblox TEXT,
    status TEXT NOT NULL DEFAULT 'pending', createdAt INTEGER NOT NULL,
    reviewedBy TEXT, reviewedAt INTEGER, rejectReason TEXT,
    key TEXT, expiresAt INTEGER, channelId TEXT, messageId TEXT
);
CREATE TABLE IF NOT EXISTS keys (
    key TEXT PRIMARY KEY, userId TEXT NOT NULL, planId TEXT NOT NULL,
    issuedAt INTEGER NOT NULL, expiresAt INTEGER NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0, revokedBy TEXT, revokedAt INTEGER,
    revokeReason TEXT, paymentId TEXT, reminded INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS stats (name TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS tickets (
    channelId TEXT PRIMARY KEY, userId TEXT NOT NULL, guildId TEXT,
    createdAt INTEGER NOT NULL, lastActivity INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(userId);
CREATE INDEX IF NOT EXISTS idx_keys_user ON keys(userId);
CREATE INDEX IF NOT EXISTS idx_tickets_user ON tickets(userId);
`);

const st = {
    getPayment: sql.prepare("SELECT * FROM payments WHERE id = ?"),
    insertPayment: sql.prepare(`INSERT INTO payments (id, userId, userTag, guildId, planId, utr, roblox, status, createdAt) VALUES (@id, @userId, @userTag, @guildId, @planId, @utr, @roblox, 'pending', @createdAt)`),
    setPaymentMessage: sql.prepare("UPDATE payments SET channelId = ?, messageId = ? WHERE id = ?"),
    updatePayment: sql.prepare("UPDATE payments SET status = ?, key = ?, expiresAt = ?, reviewedBy = ?, reviewedAt = ?, rejectReason = ? WHERE id = ?"),
    listPending: sql.prepare("SELECT * FROM payments WHERE status = 'pending' ORDER BY createdAt ASC"),
    listPaymentsByUser: sql.prepare("SELECT * FROM payments WHERE userId = ? ORDER BY createdAt DESC LIMIT 20"),
    countPayments: sql.prepare("SELECT COUNT(*) AS c FROM payments"),
    getKey: sql.prepare("SELECT * FROM keys WHERE key = ?"),
    insertKey: sql.prepare(`INSERT INTO keys (key, userId, planId, issuedAt, expiresAt, paymentId, reminded) VALUES (@key, @userId, @planId, @issuedAt, @expiresAt, @paymentId, 0)`),
    listKeysByUser: sql.prepare("SELECT * FROM keys WHERE userId = ? ORDER BY issuedAt DESC"),
    listKeys: sql.prepare("SELECT * FROM keys ORDER BY issuedAt DESC LIMIT 500"),
    revokeKey: sql.prepare("UPDATE keys SET revoked = 1, revokedBy = ?, revokedAt = ?, revokeReason = ? WHERE key = ?"),
    markReminded: sql.prepare("UPDATE keys SET reminded = 1 WHERE key = ?"),
    activeKeyCount: sql.prepare("SELECT COUNT(*) AS c FROM keys WHERE revoked = 0 AND expiresAt > ?"),
    getStat: sql.prepare("SELECT value FROM stats WHERE name = ?"),
    incStat: sql.prepare("INSERT INTO stats (name, value) VALUES (?, 1) ON CONFLICT(name) DO UPDATE SET value = value + 1"),
    insertTicket: sql.prepare("INSERT INTO tickets (channelId, userId, guildId, createdAt, lastActivity) VALUES (@channelId, @userId, @guildId, @createdAt, @lastActivity)"),
    getTicket: sql.prepare("SELECT * FROM tickets WHERE channelId = ?"),
    getTicketByUser: sql.prepare("SELECT * FROM tickets WHERE userId = ? AND guildId = ?"),
    updateTicketActivity: sql.prepare("UPDATE tickets SET lastActivity = ? WHERE channelId = ?"),
    deleteTicket: sql.prepare("DELETE FROM tickets WHERE channelId = ?"),
    listTickets: sql.prepare("SELECT * FROM tickets"),
};
function incStat(name) { st.incStat.run(name); }
function getStat(name) { return st.getStat.get(name)?.value || 0; }
function nextPaymentId() { incStat("totalPayments"); return "P" + String(getStat("totalPayments")).padStart(4, "0"); }
function generateKey() { const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase(); return `VOID-${seg()}-${seg()}-${seg()}`; }

(function migrateFromJSON() {
    if (!fs.existsSync(JSON_DB_PATH)) return;
    if (st.countPayments.get().c > 0) return;
    try {
        const old = JSON.parse(fs.readFileSync(JSON_DB_PATH, "utf8"));
        const tx = sql.transaction(() => {
            for (const p of Object.values(old.payments || {})) {
                try {
                    st.insertPayment.run({ id: p.id, userId: p.userId, userTag: p.userTag || null, guildId: p.guildId || null, planId: p.planId, utr: p.utr, roblox: p.roblox || null, createdAt: p.createdAt || Date.now() });
                    if (p.status && p.status !== "pending") st.updatePayment.run(p.status, p.key || null, p.expiresAt || null, p.reviewedBy || null, p.reviewedAt || null, p.rejectReason || null, p.id);
                    if (p.channelId && p.messageId) st.setPaymentMessage.run(p.channelId, p.messageId, p.id);
                } catch (e) { console.warn("[migrate] payment skip:", e.message); }
            }
            for (const k of Object.values(old.keys || {})) {
                try {
                    st.insertKey.run({ key: k.key, userId: k.userId, planId: k.planId, issuedAt: k.issuedAt, expiresAt: k.expiresAt, paymentId: k.paymentId || null });
                    if (k.revoked) st.revokeKey.run(k.revokedBy || null, k.revokedAt || null, k.revokeReason || null, k.key);
                    if (k.reminded) st.markReminded.run(k.key);
                } catch (e) { console.warn("[migrate] key skip:", e.message); }
            }
            sql.prepare("INSERT OR REPLACE INTO stats (name, value) VALUES ('approved', ?)").run(old.stats?.approved || 0);
            sql.prepare("INSERT OR REPLACE INTO stats (name, value) VALUES ('rejected', ?)").run(old.stats?.rejected || 0);
            sql.prepare("INSERT OR REPLACE INTO stats (name, value) VALUES ('totalPayments', ?)").run(old.stats?.totalPayments || 0);
        });
        tx();
        fs.renameSync(JSON_DB_PATH, JSON_DB_PATH + ".migrated");
        console.log("[Void Hub] migrated data.json → voidhub.db");
    } catch (e) { console.error("[Void Hub] migration failed:", e); }
})();

// ─────────────────────────── MOON JSON PERSISTENCE ───────────────────────────
const MOON_CONFIG_PATH = path.join(__dirname, "moon-config.json");
const MOON_STATE_PATH = path.join(__dirname, "moon-state.json");

let moonConfig = { guilds: {} };
let moonState = {
    lastIsFullMoon: false, lastAnnounceAt: 0, lastCheckedAt: 0,
    lastError: null, lastAnalysis: null, lastRawPreview: null,
    cachedApiUrl: null
};
let moonApiUrl = MOON_API_URL_OVERRIDE || null;

function loadMoonFiles() {
    try { if (fs.existsSync(MOON_CONFIG_PATH)) moonConfig = JSON.parse(fs.readFileSync(MOON_CONFIG_PATH, "utf8")); }
    catch (e) { console.error("[Moon] config load failed:", e.message); }
    moonConfig.guilds ||= {};

    try { if (fs.existsSync(MOON_STATE_PATH)) moonState = { ...moonState, ...JSON.parse(fs.readFileSync(MOON_STATE_PATH, "utf8")) }; }
    catch (e) { console.error("[Moon] state load failed:", e.message); }
}
let moonStateTimer = null;
function saveMoonState() {
    if (moonStateTimer) return;
    moonStateTimer = setTimeout(() => {
        moonStateTimer = null;
        try { fs.writeFileSync(MOON_STATE_PATH, JSON.stringify(moonState, null, 2)); }
        catch (e) { console.error("[Moon] state save failed:", e.message); }
    }, 300);
}
function saveMoonConfig() {
    try { fs.writeFileSync(MOON_CONFIG_PATH, JSON.stringify(moonConfig, null, 2)); }
    catch (e) { console.error("[Moon] config save failed:", e.message); }
}

// ─────────────────────────── HEALTH (Void Hub) ───────────────────────────
const endpointHealth = {
    raw: { ok: null, latency: null, checkedAt: 0, status: 0 },
    panda: { ok: null, latency: null, checkedAt: 0, status: 0 },
};
async function probeUrl(url) {
    const t0 = Date.now();
    try {
        const res = await fetch(url, { method: "GET" });
        return { ok: res.ok, status: res.status, latency: Date.now() - t0, checkedAt: Date.now() };
    } catch { return { ok: false, status: 0, latency: -1, checkedAt: Date.now() }; }
}
async function refreshHealth() {
    const [raw, panda] = await Promise.all([probeUrl(RAW_URL), probeUrl(PANDA_LIB_URL)]);
    endpointHealth.raw = raw; endpointHealth.panda = panda;
}

// ─────────────────────────── MOON PARSERS ───────────────────────────
const FULL_RE = /full[\s_-]*moon/i;

function parseBool(v) {
    if (typeof v === "boolean") return v;
    if (typeof v === "number") return v === 1 ? true : v === 0 ? false : null;
    if (typeof v === "string") {
        const s = v.trim().toLowerCase();
        if (!s) return null;
        if (FULL_RE.test(s) || s === "true" || s === "1" || s === "yes") return true;
        if (s === "false" || s === "0" || s === "no" || /new[\s_-]*moon/.test(s)) return false;
        return null;
    }
    return null;
}
function normalizeTs(v) {
    if (v == null) return null;
    if (typeof v === "number" && Number.isFinite(v)) return v < 1e12 ? Math.round(v * 1000) : Math.round(v);
    const s = String(v).trim();
    if (/^\d+$/.test(s)) return normalizeTs(Number(s));
    const d = Date.parse(s);
    return Number.isNaN(d) ? null : d;
}
function pickField(obj, names) {
    for (const k of Object.keys(obj)) if (names.includes(k.toLowerCase())) return obj[k];
    return undefined;
}
function pickId(obj) {
    const v = pickField(obj, ["jobid", "job_id", "serverid", "server_id", "id"]);
    if (v == null) return null;
    return typeof v === "string" || typeof v === "number" ? String(v) : null;
}
function hasMoonSignal(obj) { return Object.keys(obj).some((k) => /moon/i.test(k)); }
function looksLikeServerList(arr) {
    if (!Array.isArray(arr) || !arr.length) return false;
    const sample = arr.slice(0, 15).filter((x) => x && typeof x === "object" && !Array.isArray(x));
    if (!sample.length) return false;
    const hasId = sample.some((x) => pickId(x) !== null);
    const hasMoon = sample.some((x) => hasMoonSignal(x));
    const hasPlayers = sample.some((x) => pickField(x, ["players", "playercount", "currentplayers", "playing"]) !== undefined);
    return hasId && (hasMoon || hasPlayers);
}
function extractServer(obj) {
    const s = { id: pickId(obj), isFullMoon: null, phase: null, nextFullMoonAt: null, remainingSeconds: null, players: null, maxPlayers: null, region: null, uptime: null, version: null };
    for (const [rawKey, v] of Object.entries(obj)) {
        const k = rawKey.toLowerCase();
        if (/full[\s_-]*moon/.test(k) || k === "isfullmoon") { const b = parseBool(v); if (b !== null) s.isFullMoon ??= b; }
        if (/moon.*(phase|name)/.test(k) && typeof v === "string") { s.phase ??= v; if (FULL_RE.test(v)) s.isFullMoon ??= true; }
        if (/phase/.test(k) && typeof v === "string") { s.phase ??= v; if (FULL_RE.test(v)) s.isFullMoon ??= true; }
        if (/next.*full.*moon/.test(k)) { const ts = normalizeTs(v); if (ts) s.nextFullMoonAt ??= ts; }
        if (/(remaining|time.*(left|until)|seconds?.*(left|until))/.test(k)) { const n = Number(v); if (Number.isFinite(n)) s.remainingSeconds ??= n; }
        if (["players", "playercount", "currentplayers", "playing", "online"].includes(k)) { const n = Number(v); if (Number.isFinite(n)) s.players ??= n; }
        if (["maxplayers", "max_players", "playerlimit", "max"].includes(k)) { const n = Number(v); if (Number.isFinite(n)) s.maxPlayers ??= n; }
        if (["region", "location", "area", "serverlocation", "server_region"].includes(k) && typeof v === "string") s.region ??= v;
        if (["uptime", "uptimeseconds", "age"].includes(k)) { const n = Number(v); if (Number.isFinite(n)) s.uptime ??= n; }
        if (["version", "gameversion", "game_version"].includes(k) && typeof v === "string") s.version ??= v;
    }
    if (s.isFullMoon === null && s.phase) s.isFullMoon = FULL_RE.test(s.phase);
    return s;
}
function scanGlobalMoon(node, out, depth = 0) {
    if (!node || typeof node !== "object" || depth > 8) return;
    if (Array.isArray(node)) { if (looksLikeServerList(node)) return; for (const it of node) scanGlobalMoon(it, out, depth + 1); return; }
    for (const [rawKey, val] of Object.entries(node)) {
        const k = rawKey.toLowerCase();
        if (val && typeof val === "object") { if (Array.isArray(val) && looksLikeServerList(val)) continue; scanGlobalMoon(val, out, depth + 1); continue; }
        if (/full[\s_-]*moon|isfullmoon/.test(k)) { const b = parseBool(val); if (b !== null) out.isFullMoon ??= b; }
        if (/phase/.test(k) && typeof val === "string") { out.phase ??= val; if (FULL_RE.test(val)) out.isFullMoon ??= true; }
        if (/next.*full.*moon/.test(k)) { const ts = normalizeTs(val); if (ts) out.nextFullMoonAt ??= ts; }
        if (/(remaining|seconds?.*(left|until)|time.*(left|until))/.test(k)) { const n = Number(val); if (Number.isFinite(n)) out.remainingSeconds ??= n; }
    }
}
function extractServersMoon(node, out, depth = 0) {
    if (!node || typeof node !== "object" || depth > 8) return;
    if (Array.isArray(node)) {
        if (looksLikeServerList(node)) { for (const item of node) { const s = extractServer(item); if (s.id) out.servers.push(s); } return; }
        for (const it of node) extractServersMoon(it, out, depth + 1);
        return;
    }
    for (const v of Object.values(node)) if (v && typeof v === "object") extractServersMoon(v, out, depth + 1);
}
function analyzeMoonPayload(data) {
    const info = { isFullMoon: null, phase: null, nextFullMoonAt: null, remainingSeconds: null, servers: [] };
    scanGlobalMoon(data, info);
    const sOut = { servers: [] };
    extractServersMoon(data, sOut);
    info.servers = sOut.servers;
    const moonServers = info.servers.filter((s) => s.isFullMoon === true);
    if (moonServers.length > 0) info.isFullMoon = true;
    else if (info.isFullMoon === null) {
        if (info.servers.length) info.isFullMoon = false;
        else if (info.phase) info.isFullMoon = FULL_RE.test(info.phase);
    }
    const hasMoonData = info.isFullMoon !== null || !!info.phase || info.nextFullMoonAt !== null || info.servers.some((s) => s.isFullMoon !== null);
    return { ...info, moonServers, hasMoonData };
}

// ─────────────────────────── MOON HTTP ───────────────────────────
async function fetchMoonJson(url, timeoutMs = MOON_API_TIMEOUT_MS) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": "VoidHubMoon/1.6.1" } });
        const text = await res.text();
        if (!res.ok) return { ok: false, error: `HTTP ${res.status}`, status: res.status };
        let data;
        try { data = JSON.parse(text); } catch { return { ok: false, error: "Non-JSON response", status: res.status }; }
        return { ok: true, data, status: res.status };
    } catch (e) { return { ok: false, error: e.name === "AbortError" ? "API timeout" : e.message }; }
    finally { clearTimeout(timer); }
}
const moonSleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function fetchMoonJsonRetry(url, attempts = 2) {
    let last = { ok: false, error: "Unknown" };
    for (let i = 0; i < attempts; i++) {
        last = await fetchMoonJson(url);
        if (last.ok) return last;
        if (i < attempts - 1) await moonSleep(1500 + i * 1500);
    }
    return last;
}

const MOON_CANDIDATES = [
    MOON_API_URL_OVERRIDE,
    `${MOON_API_BASE}/fullmoon`, `${MOON_API_BASE}/api/fullmoon`, `${MOON_API_BASE}/full-moon`,
    `${MOON_API_BASE}/moon`, `${MOON_API_BASE}/api/moon`,
    `${MOON_API_BASE}/api/v1/fullmoon`, `${MOON_API_BASE}/v1/fullmoon`,
    `${MOON_API_BASE}/servers`, `${MOON_API_BASE}/api/servers`, `${MOON_API_BASE}/api/v1/servers`,
    `${MOON_API_BASE}/api/status`, `${MOON_API_BASE}/status`, `${MOON_API_BASE}/api`, `${MOON_API_BASE}/`
].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);

let moonDiscoveryPromise = null;

async function probeCandidatesParallel(candidates) {
    const results = await Promise.all(candidates.map(async (url) => {
        const r = await fetchMoonJson(url, MOON_DISCOVERY_TIMEOUT_MS);
        if (!r.ok) return { url, ok: false };
        const a = analyzeMoonPayload(r.data);
        return { url, ok: true, hasMoon: a.hasMoonData || a.servers.length > 0 };
    }));
    const best = results.find((r) => r.ok && r.hasMoon) || results.find((r) => r.ok);
    return best ? best.url : null;
}

async function discoverMoonEndpoint() {
    if (moonApiUrl) return moonApiUrl;
    if (moonDiscoveryPromise) return moonDiscoveryPromise;

    moonDiscoveryPromise = (async () => {
        if (MOON_API_URL_OVERRIDE) {
            const r = await fetchMoonJson(MOON_API_URL_OVERRIDE, MOON_DISCOVERY_TIMEOUT_MS);
            if (r.ok) {
                moonApiUrl = MOON_API_URL_OVERRIDE;
                moonState.cachedApiUrl = moonApiUrl;
                saveMoonState();
                console.log(`[Moon] using pinned endpoint: ${moonApiUrl}`);
                return moonApiUrl;
            }
            console.warn(`[Moon] pinned endpoint failed (${r.error}), trying candidates...`);
        }

        if (moonState.cachedApiUrl) {
            const r = await fetchMoonJson(moonState.cachedApiUrl, MOON_DISCOVERY_TIMEOUT_MS);
            if (r.ok) {
                const a = analyzeMoonPayload(r.data);
                if (a.hasMoonData || a.servers.length > 0) {
                    moonApiUrl = moonState.cachedApiUrl;
                    console.log(`[Moon] using cached endpoint: ${moonApiUrl}`);
                    return moonApiUrl;
                }
            }
            console.warn("[Moon] cached endpoint failed, re-discovering...");
        }

        const found = await probeCandidatesParallel(MOON_CANDIDATES);
        if (found) {
            moonApiUrl = found;
            moonState.cachedApiUrl = found;
            saveMoonState();
            console.log(`[Moon] discovered endpoint: ${found}`);
            return found;
        }

        console.warn("[Moon] no API endpoint found. Set MOON_API_URL.");
        return null;
    })().finally(() => { moonDiscoveryPromise = null; });

    return moonDiscoveryPromise;
}

// ─────────────────────────── MOON FORMATTERS ───────────────────────────
function fmtDuration(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const p = [];
    if (d) p.push(`${d}d`); if (h) p.push(`${h}h`); if (m) p.push(`${m}m`);
    if (!p.length) p.push(`${sec}s`);
    return p.join(" ");
}
function regionFlag(region) {
    if (!region) return "";
    const r = String(region).toLowerCase();
    if (/(singapore|sg)/.test(r)) return "🇸🇬 ";
    if (/(us|united.?states|america|texas|california|ohio|virginia)/.test(r)) return "🇺🇸 ";
    if (/(eu|europe|germany|frankfurt|netherlands|amsterdam|london|uk)/.test(r)) return "🇪🇺 ";
    if (/(japan|tokyo|jp)/.test(r)) return "🇯🇵 ";
    if (/(australia|sydney|au)/.test(r)) return "🇦🇺 ";
    if (/(india|mumbai|in)/.test(r)) return "🇮🇳 ";
    if (/(brazil|sa|south.?america)/.test(r)) return "🇧🇷 ";
    return "🌐 ";
}
function moonIcon(s) { return s.isFullMoon === true ? "🌕" : s.isFullMoon === false ? "🌑" : "❔"; }
function serverLine(s, opts = {}) {
    const parts = [`${moonIcon(s)} \`${s.id}\``];
    if (s.players != null) parts.push(`👥 ${s.players}${s.maxPlayers != null ? `/${s.maxPlayers}` : ""}`);
    if (s.region) parts.push(`${regionFlag(s.region)}${s.region}`);
    if (opts.showPhase && s.phase) parts.push(`· ${s.phase}`);
    if (s.uptime != null) parts.push(`· ⏱ ${fmtDuration(s.uptime * 1000)}`);
    return parts.join(" · ");
}
function moonFreshnessField() {
    if (!moonState.lastCheckedAt) return { name: "Updated", value: "Never", inline: true };
    return { name: "Updated", value: `<t:${Math.floor(moonState.lastCheckedAt / 1000)}:R>`, inline: true };
}
function buildMoonStatusEmbed(a) {
    const active = a.isFullMoon === true;
    const embed = new EmbedBuilder().setColor(active ? GOLD : INK)
        .setTitle(active ? "🌕 Full Moon ACTIVE" : "🌑 No Full Moon right now")
        .setFooter({ text: `Void Hub ${VERSION} · Live Moon` }).setTimestamp();
    const fields = [];
    fields.push({ name: "Status", value: active ? "🟢 Active" : "🔴 Inactive", inline: true });
    fields.push(moonFreshnessField());
    if (a.phase) fields.push({ name: "Phase", value: String(a.phase), inline: true });
    if (a.remainingSeconds != null && active) fields.push({ name: "Time Remaining", value: fmtDuration(a.remainingSeconds * 1000), inline: true });
    if (a.nextFullMoonAt) { const ts = Math.floor(a.nextFullMoonAt / 1000); fields.push({ name: "Next Full Moon", value: `<t:${ts}:F> (<t:${ts}:R>)`, inline: false }); }
    if (a.servers.length) {
        fields.push({ name: "Servers Tracked", value: `${a.servers.length} total · **${a.moonServers.length}** in Full Moon`, inline: false });
        if (a.moonServers.length) {
            const list = a.moonServers.slice(0, 12).map((s) => serverLine(s)).join("\n");
            fields.push({ name: "🌕 Full Moon Servers (job IDs)", value: list + (a.moonServers.length > 12 ? `\n…and ${a.moonServers.length - 12} more — use \`/servers\`` : "") });
        }
    }
    embed.addFields(fields.length ? fields : [{ name: "Status", value: "API returned no moon fields." }]);
    return embed;
}
function buildServersPage(a, page, filter) {
    let list = a.servers;
    if (filter === "moon") list = list.filter((s) => s.isFullMoon === true);
    else if (filter === "no") list = list.filter((s) => s.isFullMoon === false);
    const totalPages = Math.max(1, Math.ceil(list.length / SERVERS_PER_PAGE));
    page = Math.max(0, Math.min(page, totalPages - 1));
    const slice = list.slice(page * SERVERS_PER_PAGE, page * SERVERS_PER_PAGE + SERVERS_PER_PAGE);
    const lines = slice.length ? slice.map((s) => serverLine(s, { showPhase: true })).join("\n") : "No servers to display.";
    const filterLabel = filter === "moon" ? "🌕 Full Moon only" : filter === "no" ? "🌑 No Full Moon" : "🌐 All";
    const embed = new EmbedBuilder().setColor(filter === "moon" ? GOLD : SKY)
        .setTitle(`🖥 Blox Fruits Servers · ${filterLabel}`)
        .setDescription(lines)
        .addFields(
            { name: "Showing", value: `${page * SERVERS_PER_PAGE + 1}–${Math.min((page + 1) * SERVERS_PER_PAGE, list.length)} of **${list.length}**`, inline: true },
            moonFreshnessField(),
            { name: "Page", value: `${page + 1} / ${totalPages}`, inline: true }
        )
        .setFooter({ text: `Void Hub ${VERSION} · Click a job ID to copy` }).setTimestamp();
    return { embed, page, totalPages, list };
}
function serversNavButtons(page, totalPages, filter) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`srv:${filter}:${page - 1}`).setLabel("◀ Prev").setStyle(ButtonStyle.Secondary).setDisabled(page <= 0),
        new ButtonBuilder().setCustomId(`srv:refresh:${filter}`).setLabel("🔄 Refresh").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`srv:${filter}:${page + 1}`).setLabel("Next ▶").setStyle(ButtonStyle.Secondary).setDisabled(page >= totalPages - 1)
    );
}
function buildMoonAnnounceEmbed(a) {
    const fields = [];
    if (a.phase) fields.push({ name: "Phase", value: String(a.phase), inline: true });
    if (a.remainingSeconds != null) fields.push({ name: "Remaining", value: fmtDuration(a.remainingSeconds * 1000), inline: true });
    if (a.nextFullMoonAt) fields.push({ name: "Next", value: `<t:${Math.floor(a.nextFullMoonAt / 1000)}:R>`, inline: true });
    if (a.moonServers.length) {
        fields.push({ name: `🌕 Join these servers (${a.moonServers.length})`, value: a.moonServers.slice(0, 15).map((s) => serverLine(s)).join("\n") + (a.moonServers.length > 15 ? `\n…and ${a.moonServers.length - 15} more` : "") });
    }
    return new EmbedBuilder().setColor(GOLD).setTitle("🌕 FULL MOON IS ACTIVE")
        .setDescription("A Full Moon has started in Blox Fruits. Join one of the servers below!")
        .addFields(fields.length ? fields : [{ name: "Status", value: "Full Moon detected." }])
        .setFooter({ text: `Void Hub ${VERSION} · Full Moon` }).setTimestamp();
}
function buildLiveBoardEmbed(a) {
    const active = a.isFullMoon === true;
    const waiting = !moonState.lastCheckedAt && !a.servers.length;
    const embed = new EmbedBuilder().setColor(active ? GOLD : INK)
        .setTitle(waiting ? "🛰 LIVE · Connecting to moon API..." : active ? "🌕 LIVE · Full Moon ACTIVE" : "🌑 LIVE · No Full Moon")
        .setFooter({ text: `Void Hub Live Board · ${VERSION}` }).setTimestamp();
    const fields = [];
    fields.push({ name: "Status", value: waiting ? "⏳ Waiting for API data" : active ? "🟢 Active" : "🔴 Inactive", inline: true });
    fields.push(moonFreshnessField());
    if (a.remainingSeconds != null && active) fields.push({ name: "Remaining", value: fmtDuration(a.remainingSeconds * 1000), inline: true });
    if (a.nextFullMoonAt) fields.push({ name: "Next Full Moon", value: `<t:${Math.floor(a.nextFullMoonAt / 1000)}:R>`, inline: true });
    if (a.servers.length) {
        fields.push({ name: "Servers Online", value: `**${a.servers.length}** total · **${a.moonServers.length}** in Full Moon`, inline: false });
        if (a.moonServers.length) {
            fields.push({ name: "🌕 Full Moon Servers", value: a.moonServers.slice(0, 10).map((s) => serverLine(s)).join("\n") + (a.moonServers.length > 10 ? `\n…and ${a.moonServers.length - 10} more` : "") });
        }
    }
    embed.addFields(fields.length ? fields : [{ name: "Status", value: "Waiting for moon API data..." }]);
    return embed;
}

// ─────────────────────────── SLASH COMMANDS ───────────────────────────
const commands = [
    // Void Hub
    new SlashCommandBuilder().setName("script").setDescription("Get the official Blox Fruits script · Beyond the Limits"),
    new SlashCommandBuilder().setName("key").setDescription("How to get your Knox-secured key via Panda Auth"),
    new SlashCommandBuilder().setName("buy").setDescription("View Silver / Gold / Platinum key plans and pay via UPI"),
    new SlashCommandBuilder().setName("payment").setDescription("Submit your UPI UTR / Transaction ID for key verification"),
    new SlashCommandBuilder().setName("status").setDescription("Check live status of script & Panda Auth endpoints"),
    new SlashCommandBuilder().setName("features").setDescription("View Void Hub Blox Fruits features"),
    new SlashCommandBuilder().setName("hitfix").setDescription("Learn about the Dynamic Common Hit engine (241/109)"),
    new SlashCommandBuilder().setName("security").setDescription("Learn about Knox Security & Panda Authentication"),
    new SlashCommandBuilder().setName("changelog").setDescription("View Void Hub version changelog"),
    new SlashCommandBuilder().setName("credits").setDescription("Credits & founder info"),
    new SlashCommandBuilder().setName("website").setDescription("Open the official Void Hub website"),
    new SlashCommandBuilder().setName("help").setDescription("Interactive Void Hub help menu"),
    new SlashCommandBuilder().setName("mykeys").setDescription("View your Void Hub keys and expiry"),
    new SlashCommandBuilder().setName("ticket").setDescription("Open a private support ticket"),
    new SlashCommandBuilder().setName("close").setDescription("Close the current ticket"),
    new SlashCommandBuilder().setName("verify").setDescription("Admin: re-show a payment submission with approve/reject buttons")
        .addStringOption((o) => o.setName("payment_id").setDescription("Payment ID (e.g., P0001)").setRequired(true)),
    new SlashCommandBuilder().setName("pending").setDescription("Admin: list pending payment submissions"),
    new SlashCommandBuilder().setName("revoke").setDescription("Admin: revoke a key")
        .addStringOption((o) => o.setName("key").setDescription("Key to revoke").setRequired(true))
        .addStringOption((o) => o.setName("reason").setDescription("Reason").setRequired(false)),
    new SlashCommandBuilder().setName("stats").setDescription("Admin: Void Hub bot stats"),
    // Moon
    new SlashCommandBuilder().setName("fullmoon").setDescription("Live: is a Full Moon active, and which servers have it"),
    new SlashCommandBuilder().setName("servers").setDescription("List Blox Fruits servers with job IDs and moon status")
        .addStringOption((o) => o.setName("filter").setDescription("Filter servers").addChoices(
            { name: "All servers", value: "all" },
            { name: "Full Moon only", value: "moon" },
            { name: "No Full Moon", value: "no" }
        )),
    new SlashCommandBuilder().setName("nextfullmoon").setDescription("When is the next Full Moon"),
    new SlashCommandBuilder().setName("moontrack").setDescription("Admin: create a live-updating server board in a channel")
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand((s) => s.setName("start").setDescription("Start the live board")
            .addChannelOption((o) => o.setName("channel").setDescription("Where to post the live board").addChannelTypes(ChannelType.GuildText).setRequired(true))
            .addRoleOption((o) => o.setName("role").setDescription("Role to ping when a Full Moon starts").setRequired(false)))
        .addSubcommand((s) => s.setName("stop").setDescription("Stop the live board")),
    new SlashCommandBuilder().setName("moonwatch").setDescription("Admin: ping a channel when a Full Moon starts")
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addChannelOption((o) => o.setName("channel").setDescription("Announcement channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addRoleOption((o) => o.setName("role").setDescription("Role to ping").setRequired(false)),
    new SlashCommandBuilder().setName("moonunwatch").setDescription("Admin: disable Full Moon pings")
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    new SlashCommandBuilder().setName("moonstatus").setDescription("Show moon API endpoint and last check"),
].map((c) => c.toJSON());

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
    ]
});

const cooldowns = new Map();
function checkCooldown(userId) {
    const now = Date.now();
    const last = cooldowns.get(userId) || 0;
    if (now - last < COOLDOWN_MS) return false;
    cooldowns.set(userId, now);
    return true;
}
const paymentCooldowns = new Map();

// ─────────────────────────── ROLE GATING ───────────────────────────
function isAdmin(interaction) {
    if (!interaction.guild) return false;
    const p = interaction.memberPermissions;
    return !!(p && (p.has(PermissionFlagsBits.Administrator) || p.has(PermissionFlagsBits.ManageGuild)));
}
function hasCustomerRole(interaction) {
    if (isAdmin(interaction)) return true;
    if (!CUSTOMER_ROLE_ID) return true;
    return !!(interaction.member?.roles?.cache?.has(CUSTOMER_ROLE_ID));
}

// ─────────────────────────── VOID HUB EMBEDS ───────────────────────────
function baseEmbed(title, description) {
    return new EmbedBuilder().setColor(EMBER).setTitle(title).setDescription(description)
        .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER} · Beyond the Limits` }).setTimestamp();
}
function linkButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel("Website").setEmoji("🌐").setStyle(ButtonStyle.Link).setURL(WEBSITE_URL),
        new ButtonBuilder().setLabel("Join Discord").setEmoji("💬").setStyle(ButtonStyle.Link).setURL(DISCORD_INVITE),
        new ButtonBuilder().setLabel("Raw Script").setEmoji("⚡").setStyle(ButtonStyle.Link).setURL(RAW_URL)
    );
}
function planButtons() {
    return [
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Silver · ₹10").setEmoji("🥈").setStyle(ButtonStyle.Secondary).setCustomId("pay_modal:silver"),
            new ButtonBuilder().setLabel("Gold · ₹30").setEmoji("🥇").setStyle(ButtonStyle.Primary).setCustomId("pay_modal:gold"),
            new ButtonBuilder().setLabel("Platinum · ₹100").setEmoji("💎").setStyle(ButtonStyle.Success).setCustomId("pay_modal:platinum")
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Join Discord Ticket").setEmoji("💬").setStyle(ButtonStyle.Link).setURL(DISCORD_INVITE),
            new ButtonBuilder().setLabel("Website").setEmoji("🌐").setStyle(ButtonStyle.Link).setURL(WEBSITE_URL)
        )
    ];
}
function paymentPlanSelect() {
    const select = new StringSelectMenuBuilder().setCustomId("pick_payment_plan")
        .setPlaceholder("💳 Select a plan to submit payment proof...")
        .addOptions(Object.values(PLANS).map((p) => ({
            label: `${p.name} — ${p.price} · ${p.days}`, value: p.id,
            description: `${p.accounts} · ${p.perks[0]}`, emoji: p.emoji,
        })));
    return new ActionRowBuilder().addComponents(select);
}
function menu(customId, placeholder) {
    const select = new StringSelectMenuBuilder().setCustomId(customId).setPlaceholder(placeholder)
        .addOptions(SCRIPTS.map((s) => ({ label: s.label, value: s.value, description: s.desc, emoji: s.emoji })));
    return new ActionRowBuilder().addComponents(select);
}
function buildPaymentModal(plan) {
    const modal = new ModalBuilder().setCustomId(`payment_modal:${plan.id}`)
        .setTitle(`${plan.emoji} ${plan.name} Plan · ${plan.price} Payment Proof`);
    modal.addComponents(
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("utr").setLabel("UTR / Transaction ID").setStyle(TextInputStyle.Short).setPlaceholder("Paste your UPI UTR / Txn ID").setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("plan").setLabel("Selected Plan").setStyle(TextInputStyle.Short).setValue(`${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}`).setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("roblox").setLabel(`Roblox Username(s) (${plan.accounts})`).setStyle(TextInputStyle.Paragraph).setPlaceholder("List your Roblox usernames / HWID accounts").setRequired(false))
    );
    return modal;
}
function buildPlansEmbed() {
    return new EmbedBuilder().setColor(LIME).setTitle("💳 Void Hub · Key Plans (UPI)")
        .setDescription(`Pay via UPI to **\`${UPI_ID}\`** and submit your UTR + screenshot.\nFounder **${FOUNDER}** verifies and issues your **Knox-Secured** key.`)
        .addFields(
            { name: `🥈 Silver — ${PLANS.silver.price} · ${PLANS.silver.days}`, value: `**Accounts:** ${PLANS.silver.accounts}\n` + PLANS.silver.perks.map((x) => `• ${x}`).join("\n") },
            { name: `🥇 Gold — ${PLANS.gold.price} · ${PLANS.gold.days}`, value: `**Accounts:** ${PLANS.gold.accounts}\n` + PLANS.gold.perks.map((x) => `• ${x}`).join("\n") },
            { name: `💎 Platinum — ${PLANS.platinum.price} · ${PLANS.platinum.days}`, value: `**Accounts:** ${PLANS.platinum.accounts}\n` + PLANS.platinum.perks.map((x) => `• ${x}`).join("\n") },
            { name: "📌 How to Order", value: "1. Pay the exact plan amount to `9535390468@fam`\n2. Click the matching plan button below\n3. Enter your **UTR / Txn ID** + Roblox username(s)\n4. Wait for admin verification in **#payment-verify**" }
        )
        .setFooter({ text: `Void Hub ${VERSION} · UPI: ${UPI_ID} · Founder: ${FOUNDER}` }).setTimestamp();
}
function buildPaymentEmbed(p) {
    const plan = PLANS[p.planId] || PLANS.silver;
    const statusLine = p.status === "pending" ? "⏳ Pending Admin Verification"
        : p.status === "approved" ? `✅ Approved by ${p.reviewedBy === "web-dashboard" ? "Web Dashboard" : `<@${p.reviewedBy}>`}`
        : `❌ Rejected by ${p.reviewedBy === "web-dashboard" ? "Web Dashboard" : `<@${p.reviewedBy}>`}${p.rejectReason ? ` · ${p.rejectReason}` : ""}`;
    const embed = new EmbedBuilder()
        .setColor(p.status === "approved" ? KNOX : p.status === "rejected" ? EMBER : plan.color)
        .setTitle(`${plan.emoji} ${plan.name} Payment · #${p.id}`)
        .addFields(
            { name: "User", value: `<@${p.userId}> (\`${p.userTag || "unknown"}\`)`, inline: true },
            { name: "Plan", value: `${plan.name} · ${plan.price}`, inline: true },
            { name: "Duration", value: plan.duration, inline: true },
            { name: "Accounts Allowed", value: plan.accounts, inline: true },
            { name: "UTR / Txn ID", value: `\`${p.utr}\`` },
            { name: "Roblox Username(s) / Note", value: p.roblox || "None" },
            { name: "Paid To UPI", value: `\`${UPI_ID}\``, inline: true },
            { name: "Status", value: statusLine }
        ).setFooter({ text: `Void Hub ${VERSION} · Payment #${p.id}` }).setTimestamp();
    if (p.key) embed.addFields({ name: "🔑 Issued Key", value: `\`${p.key}\`` });
    if (p.expiresAt) embed.addFields({ name: "⏳ Key Expires", value: `<t:${Math.floor(p.expiresAt / 1000)}:R>`, inline: true });
    return embed;
}
function paymentActionButtons(p) {
    if (p.status !== "pending") return [];
    return [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`pay_approve:${p.id}`).setLabel("Approve & Issue Key").setEmoji("✅").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`pay_reject:${p.id}`).setLabel("Reject").setEmoji("❌").setStyle(ButtonStyle.Danger)
    )];
}

// ─────────────────────────── APPROVE / REJECT ───────────────────────────
async function approvePayment(paymentId, adminId) {
    const p = st.getPayment.get(paymentId);
    if (!p) return { ok: false, error: "Payment not found" };
    if (p.status !== "pending") return { ok: false, error: `Already ${p.status}` };
    const plan = PLANS[p.planId] || PLANS.silver;
    const key = generateKey();
    const issuedAt = Date.now();
    const expiresAt = issuedAt + (plan.durationDays || 2) * 86400000;
    st.insertKey.run({ key, userId: p.userId, planId: plan.id, issuedAt, expiresAt, paymentId: p.id });
    st.updatePayment.run("approved", key, expiresAt, adminId, Date.now(), null, p.id);
    incStat("approved");
    const updated = st.getPayment.get(p.id);
    try {
        const ch = await client.channels.fetch(p.channelId).catch(() => null);
        if (ch) { const msg = await ch.messages.fetch(p.messageId).catch(() => null); if (msg) await msg.edit({ embeds: [buildPaymentEmbed(updated)], components: [] }); }
    } catch {}
    if (CUSTOMER_ROLE_ID && p.guildId) {
        try { const guild = await client.guilds.fetch(p.guildId); const member = await guild.members.fetch(p.userId); await member.roles.add(CUSTOMER_ROLE_ID).catch(() => {}); } catch {}
    }
    try {
        const user = await client.users.fetch(p.userId);
        await user.send({ embeds: [new EmbedBuilder().setColor(KNOX).setTitle("✅ Payment Approved · Your Void Hub Key")
            .setDescription(`Your **${plan.name}** plan payment has been approved!`)
            .addFields(
                { name: "🔑 Your Key", value: `\`${key}\`` },
                { name: "📦 Plan", value: `${plan.name} · ${plan.price} · ${plan.duration}`, inline: true },
                { name: "🖥 Accounts", value: plan.accounts, inline: true },
                { name: "⏳ Expires", value: `<t:${Math.floor(expiresAt / 1000)}:F> (<t:${Math.floor(expiresAt / 1000)}:R>)` },
                { name: "📖 How to Use", value: `Run the script in Blox Fruits, paste this key into the Panda Auth prompt. You now have the **Customer** role and can use \`/script\` and \`/mykeys\`.` }
            )
            .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp()] }).catch(() => {});
    } catch {}
    return { ok: true, key, payment: updated };
}
async function rejectPayment(paymentId, adminId, reason) {
    const p = st.getPayment.get(paymentId);
    if (!p) return { ok: false, error: "Payment not found" };
    if (p.status !== "pending") return { ok: false, error: `Already ${p.status}` };
    st.updatePayment.run("rejected", null, null, adminId, Date.now(), reason, p.id);
    incStat("rejected");
    const updated = st.getPayment.get(p.id);
    try {
        const ch = await client.channels.fetch(p.channelId).catch(() => null);
        if (ch) { const msg = await ch.messages.fetch(p.messageId).catch(() => null); if (msg) await msg.edit({ embeds: [buildPaymentEmbed(updated)], components: [] }); }
    } catch {}
    try {
        const user = await client.users.fetch(p.userId);
        const plan = PLANS[p.planId] || PLANS.silver;
        await user.send({ embeds: [new EmbedBuilder().setColor(EMBER).setTitle("❌ Payment Rejected")
            .setDescription(`Your **${plan.name}** submission (#${p.id}) was rejected.`)
            .addFields(
                { name: "Reason", value: reason || "No reason provided" },
                { name: "Next Steps", value: `Open a ticket with \`/ticket\` or join ${DISCORD_INVITE}` }
            )
            .setFooter({ text: `Void Hub ${VERSION}` }).setTimestamp()] }).catch(() => {});
    } catch {}
    return { ok: true, payment: updated };
}

// ─────────────────────────── TICKET SYSTEM ───────────────────────────
async function createTicket(guild, user) {
    const existing = st.getTicketByUser.get(user.id, guild.id);
    if (existing) {
        const ch = guild.channels.cache.get(existing.channelId);
        if (ch) return { ok: false, error: `You already have an open ticket: <#${ch.id}>` };
        st.deleteTicket.run(existing.channelId);
    }
    const baseName = (user.username || "user").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || user.id;
    let name = `ticket-${baseName}`;
    if (guild.channels.cache.some((c) => c.name === name)) name = `ticket-${baseName}-${Date.now().toString().slice(-4)}`;
    const overwrites = [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
        { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
    ];
    if (ADMIN_ROLE_ID) overwrites.push({ id: ADMIN_ROLE_ID, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory] });
    const channel = await guild.channels.create({ name, type: ChannelType.GuildText, parent: TICKET_CATEGORY_ID || undefined, permissionOverwrites: overwrites, topic: `Ticket for ${user.tag} · ID ${user.id}` });
    st.insertTicket.run({ channelId: channel.id, userId: user.id, guildId: guild.id, createdAt: Date.now(), lastActivity: Date.now() });
    const embed = new EmbedBuilder().setColor(LIME).setTitle("🎟 Ticket Opened")
        .setDescription(`Hi <@${user.id}>, a staff member will be with you shortly.\nPlease describe your issue and attach screenshots.\n\nUse \`/close\` when you're done.`)
        .setFooter({ text: `Void Hub ${VERSION}` }).setTimestamp();
    const content = ADMIN_ROLE_ID ? `<@&${ADMIN_ROLE_ID}> — new ticket from <@${user.id}>` : `New ticket from <@${user.id}>`;
    await channel.send({ content, embeds: [embed] });
    return { ok: true, channel };
}
async function closeTicket(channelId, reason) {
    const t = st.getTicket.get(channelId);
    if (!t) return false;
    try {
        const ch = await client.channels.fetch(channelId).catch(() => null);
        if (ch) { await ch.send({ content: `🔒 Closing ticket: ${reason}` }).catch(() => {}); setTimeout(() => ch.delete().catch(() => {}), 5000); }
    } catch {}
    st.deleteTicket.run(channelId);
    return true;
}

// ─────────────────────────── MOON ANNOUNCE / LIVE BOARD ───────────────────────────
function findRoleForMoonChannel(channelId) {
    for (const g of Object.values(moonConfig.guilds)) if (g.channelId === channelId && g.roleId) return g.roleId;
    return MOON_PING_ROLE_ID || null;
}
async function announceFullMoon(a) {
    const targets = new Set();
    if (MOON_ANNOUNCE_CHANNEL_ID) targets.add(MOON_ANNOUNCE_CHANNEL_ID);
    for (const g of Object.values(moonConfig.guilds)) if (g.channelId) targets.add(g.channelId);
    let sent = 0;
    for (const channelId of targets) {
        const ch = await client.channels.fetch(channelId).catch(() => null);
        if (!ch || !ch.isTextBased()) continue;
        const roleId = findRoleForMoonChannel(channelId);
        const content = roleId ? `<@&${roleId}> 🌕 **FULL MOON IS ACTIVE!**` : "🌕 **FULL MOON IS ACTIVE!**";
        const ok = await ch.send({ content, embeds: [buildMoonAnnounceEmbed(a)] }).then(() => true).catch(() => false);
        if (ok) sent++;
    }
    if (sent) { moonState.lastAnnounceAt = Date.now(); saveMoonState(); console.log(`[Moon] announced to ${sent} channel(s)`); }
}
async function updateLiveBoard(guildId) {
    const g = moonConfig.guilds[guildId];
    if (!g || !g.boardChannelId || !g.boardMessageId) return;
    const a = moonState.lastAnalysis;
    if (!a) return;
    const ch = await client.channels.fetch(g.boardChannelId).catch(() => null);
    if (!ch || !ch.isTextBased()) return;
    const msg = await ch.messages.fetch(g.boardMessageId).catch(() => null);
    if (msg) await msg.edit({ embeds: [buildLiveBoardEmbed(a)] }).catch(() => {});
    else {
        const newMsg = await ch.send({ embeds: [buildLiveBoardEmbed(a)] }).catch(() => null);
        if (newMsg) { g.boardMessageId = newMsg.id; saveMoonConfig(); }
    }
}
async function updateAllLiveBoards() {
    for (const guildId of Object.keys(moonConfig.guilds)) {
        if (moonConfig.guilds[guildId].boardChannelId) await updateLiveBoard(guildId).catch((e) => console.error("[Moon] board:", e.message));
    }
}

// ─────────────────────────── MOON REFRESH ───────────────────────────
let moonRefreshing = null;
async function doMoonRefresh() {
    if (!moonApiUrl) await discoverMoonEndpoint();
    if (!moonApiUrl) { moonState.lastError = "No API endpoint"; saveMoonState(); return { ok: false, error: moonState.lastError }; }
    const r = await fetchMoonJsonRetry(moonApiUrl);
    moonState.lastCheckedAt = Date.now();
    if (!r.ok) { moonState.lastError = r.error; saveMoonState(); return { ok: false, error: r.error }; }
    const analysis = analyzeMoonPayload(r.data);
    moonState.lastError = null;
    moonState.lastAnalysis = analysis;
    moonState.lastRawPreview = JSON.stringify(r.data).slice(0, 500);
    const wasFull = moonState.lastIsFullMoon === true;
    const isFull = analysis.isFullMoon === true;
    moonState.lastIsFullMoon = isFull;
    if (isFull && !wasFull && Date.now() - (moonState.lastAnnounceAt || 0) > 5 * 60 * 1000) await announceFullMoon(analysis);
    await updateAllLiveBoards();
    saveMoonState();
    return { ok: true, analysis };
}
function refreshMoonNow() {
    if (moonRefreshing) return moonRefreshing;
    moonRefreshing = doMoonRefresh().finally(() => { moonRefreshing = null; });
    return moonRefreshing;
}
async function moonPollLoop() {
    try { await refreshMoonNow(); } catch (e) { console.error("[Moon] poll:", e.message); }
}

// ─────────────────────────── INTERACTION HANDLER ───────────────────────────
client.on("interactionCreate", async (interaction) => {
    try {
        // ============ MOON: server nav buttons ============
        if (interaction.isButton() && interaction.customId.startsWith("srv:")) {
            const [, filter, pageStr] = interaction.customId.split(":");
            if (!moonState.lastAnalysis) return interaction.reply({ content: "No data yet — try `/servers` again.", flags: MessageFlags.Ephemeral });
            if (filter === "refresh") {
                await interaction.deferUpdate();
                await refreshMoonNow();
                const { embed, page, totalPages } = buildServersPage(moonState.lastAnalysis, 0, "all");
                return interaction.editReply({ embeds: [embed], components: [serversNavButtons(page, totalPages, "all")] });
            }
            const page = Number(pageStr) || 0;
            const { embed, totalPages, page: cur } = buildServersPage(moonState.lastAnalysis, page, filter);
            return interaction.update({ embeds: [embed], components: [serversNavButtons(cur, totalPages, filter)] });
        }

        // ============ VOID HUB: approve button ============
        if (interaction.isButton() && interaction.customId.startsWith("pay_approve:")) {
            if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
            const pid = interaction.customId.split(":")[1];
            const result = await approvePayment(pid, interaction.user.id);
            if (!result.ok) return interaction.reply({ content: `❌ ${result.error}`, ephemeral: true });
            return interaction.reply({ content: `✅ Approved **#${pid}**. Key \`${result.key}\` issued and DM'd.`, ephemeral: true });
        }

        // ============ VOID HUB: reject button ============
        if (interaction.isButton() && interaction.customId.startsWith("pay_reject:")) {
            if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
            const pid = interaction.customId.split(":")[1];
            const p = st.getPayment.get(pid);
            if (!p) return interaction.reply({ content: "❌ Payment not found.", ephemeral: true });
            if (p.status !== "pending") return interaction.reply({ content: `Already ${p.status}.`, ephemeral: true });
            const modal = new ModalBuilder().setCustomId(`reject_modal:${pid}`).setTitle(`Reject Payment #${pid}`);
            modal.addComponents(new ActionRowBuilder().addComponents(
                new TextInputBuilder().setCustomId("reason").setLabel("Rejection Reason").setStyle(TextInputStyle.Paragraph).setRequired(true)
            ));
            return interaction.showModal(modal);
        }

        // ============ VOID HUB: plan buttons ============
        if (interaction.isButton() && interaction.customId.startsWith("pay_modal:")) {
            const plan = PLANS[interaction.customId.split(":")[1]];
            if (!plan) return interaction.reply({ content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan));
        }

        // ============ SLASH COMMANDS ============
        if (interaction.isChatInputCommand()) {
            if (!checkCooldown(interaction.user.id)) return interaction.reply({ content: "⏳ Slow down a moment before running another command.", ephemeral: true });

            // ---------- VOID HUB COMMANDS ----------
            if (interaction.commandName === "script") {
                if (!hasCustomerRole(interaction)) return interaction.reply({ content: `🔒 You need the **Customer** role to use this.\nPurchase a plan with \`/buy\` — after admin approval you'll get the role and the script.`, ephemeral: true });
                return interaction.reply({
                    embeds: [baseEmbed("⚡ Void Hub · Script", `Pick a script from the dropdown below.\n**Founder:** \`${FOUNDER}\`\n**Security:** Knox Security + Panda Auth\n**Plans:** Silver ₹10 · Gold ₹30 · Platinum ₹100\n**Beyond the Limits.**`)],
                    components: [menu("pick_script", "⚡ Select a script...")],
                });
            }
            if (interaction.commandName === "key") {
                return interaction.reply({
                    embeds: [baseEmbed("🔑 Void Hub · Panda Auth Key Flow", "Pick a script below to see the step-by-step **Panda Authentication (PUSL-V4)** + **Knox Security** key flow.\n\nWant 2–21 days access? Run `/buy` for Silver, Gold, or Platinum plans.")],
                    components: [menu("pick_key", "🔑 Select a script...")],
                });
            }
            if (interaction.commandName === "buy") return interaction.reply({ embeds: [buildPlansEmbed()], components: planButtons(), ephemeral: true });
            if (interaction.commandName === "payment") return interaction.reply({ embeds: [baseEmbed("🧾 Void Hub · Submit Payment", `Select the plan you paid for below, then enter your **UTR / Transaction ID**.\n\n**UPI ID:** \`${UPI_ID}\``)], components: [paymentPlanSelect()], ephemeral: true });
            if (interaction.commandName === "status") {
                await refreshHealth();
                const raw = endpointHealth.raw, panda = endpointHealth.panda;
                const embed = new EmbedBuilder().setColor(raw.ok ? KNOX : EMBER).setTitle("📡 Void Hub · Live Endpoint Status")
                    .addFields(
                        { name: "⚡ GitHub MAIN Script", value: raw.ok ? `🟢 ONLINE · ${raw.latency}ms (HTTP ${raw.status})` : `🔴 OFFLINE (HTTP ${raw.status})` },
                        { name: "🔐 Panda Auth PUSL-V4 Library", value: panda.ok ? `🟢 ONLINE · ${panda.latency}ms (HTTP ${panda.status})` : `🔴 OFFLINE (HTTP ${panda.status})` },
                        { name: "🛡 Security Layer", value: "Knox Security · HWID Locked · Encrypted Validation" },
                        { name: "💳 Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\n**UPI:** \`${UPI_ID}\`` }
                    ).setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "features") {
                const embed = new EmbedBuilder().setColor(LIME).setTitle("🍇 Void Hub · Blox Fruits Features")
                    .setDescription("Exclusive to **Blox Fruits** — clean, fast, and lag-free.")
                    .addFields(
                        { name: "🌾 Farming", value: "Level Farm (Nearest), Auto Quest via MobDatabase, Chest Farm", inline: true },
                        { name: "⚔ Combat", value: "Dynamic Common Hit Engine (241/109), RE/RegisterAttack (1, 4), Auto Buso / Ken", inline: true },
                        { name: "🍇 Fruits", value: "Fruit ESP, Fruit Sniper, Auto Store", inline: true },
                        { name: "👁 Visuals", value: "Player ESP, Enemy ESP, Chest ESP, Fullbright", inline: true },
                        { name: "🌊 Teleport", value: "All Islands, WalkSpeed, Instant TP", inline: true },
                        { name: "🏴‍☠️ Raid / Dungeon", value: "Raid Combat, Dungeon Combat, Lava Avoidance", inline: true }
                    ).setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "hitfix") {
                const embed = new EmbedBuilder().setColor(PANDA).setTitle("⚙ Void Hub · Dynamic Common Hit Fix")
                    .setDescription("Madium's latest Blox Fruits update rotates hit remotes under `ReplicatedStorage.Common` (`109`, `241`, etc.) with a 6-argument packet.\n\nVoid Hub hooks `__namecall` to auto-capture the live remote, encrypted string, seed, and token.")
                    .addFields(
                        { name: "📦 Captured Packet Shape", value: "```lua\nCommon[currentRemote]:FireServer(\n  \"ZM'Zmoa{|mz@a|\", -- enc\n  15986365,            -- seed\n  targetPart,          -- LeftHand / RightHand / HRP\n  {},                  -- arg4\n  nil,                 -- arg5\n  \"232948a0\"           -- 8-char token\n)\n```" },
                        { name: "⚔ Attack Trigger", value: "`Modules.Net[\"RE/RegisterAttack\"]:FireServer(1, 4)` + fallback `RE/RegisterHit`" },
                        { name: "💡 Tip", value: "Hit one NPC manually after injecting so the hook captures the newest token, or paste the current token in **Combat → Hit Token**." }
                    ).setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "security") {
                const embed = new EmbedBuilder().setColor(KNOX).setTitle("🛡 Void Hub · Knox Security & Panda Auth")
                    .setDescription("Every key is protected by **Knox Security** and verified through **Panda Authentication (PUSL-V4)**.")
                    .addFields(
                        { name: "🔐 Panda Auth Flow", value: "Load script → Panda Auth link appears → complete verification → key issued" },
                        { name: "🛡 Knox Security", value: "HWID locking · Encrypted key validation · Anti-tamper · Real-time revocation of leaked keys" },
                        { name: "💳 Plans", value: `🥈 Silver ${PLANS.silver.summary}\n🥇 Gold ${PLANS.gold.summary}\n💎 Platinum ${PLANS.platinum.summary}` },
                        { name: "⚠️ Avoid Fake Scripts", value: `Only use the official MAIN endpoint or the Discord: ${DISCORD_INVITE}` }
                    ).setFooter({ text: `Void Hub ${VERSION} · Secured by Knox Security` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "changelog") {
                const embed = new EmbedBuilder().setColor(EMBER).setTitle(`📜 Void Hub Changelog · ${VERSION}`)
                    .setDescription(
                        "**v1.6.1 — Stability fixes**\n" +
                        "• `/moontrack` defers first (no 3s timeout)\n" +
                        "• Parallel moon endpoint discovery + cached endpoint\n" +
                        "• Dashboard starts before moon API wakes up\n" +
                        "• Live board shows \"Connecting…\" while waiting\n" +
                        "• 15s moon API timeout, 2 retries\n\n" +
                        "**v1.6.0 — Unified**\n• Merged Void Hub + Full Moon bot\n• `/fullmoon`, `/servers`, `/nextfullmoon`, `/moontrack`, `/moonwatch`, `/moonunwatch`, `/moonstatus`\n\n" +
                        "**v1.5.0**\n• Ticket system, role gating, auto-role, SQLite, web dashboard\n\n" +
                        "**v1.4.0**\n• Approve/Reject + key delivery\n\n" +
                        "**v1.3.0**\n• Silver / Gold / Platinum plans\n\n" +
                        "**v1.2.0**\n• Dynamic Common Hit Engine\n\n" +
                        "**v1.0.0**\n• Initial release"
                    ).setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "credits") {
                const embed = new EmbedBuilder().setColor(INK).setTitle("🏆 Void Hub Credits")
                    .setDescription(`**Founder & Lead Developer:** \`${FOUNDER}\`\n**Version:** ${VERSION}\n**Security:** Knox Security + Panda Authentication\n**Community:** [discord.gg/EhMmF5Yafe](${DISCORD_INVITE})\n**Website:** [Void Hub](${WEBSITE_URL})\n**Plans:** Silver ₹10 · Gold ₹30 · Platinum ₹100`)
                    .setFooter({ text: "Void Hub · Beyond the Limits" }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "website") {
                const embed = new EmbedBuilder().setColor(EMBER).setTitle("🌐 Void Hub Official Website")
                    .setDescription(`Visit the site for keys, plans, features, security, and credits:\n**${WEBSITE_URL}**`)
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "help") {
                const embed = new EmbedBuilder().setColor(EMBER).setTitle("🛠 Void Hub · Help Menu")
                    .setDescription(
                        "**Void Hub**\n" +
                        "`/script` — Get the Blox Fruits loadstring *(Customer role)*\n" +
                        "`/key` — Panda Auth key instructions\n" +
                        "`/buy` — View Silver / Gold / Platinum UPI plans\n" +
                        "`/payment` — Submit UPI UTR / Transaction ID\n" +
                        "`/mykeys` — View your issued keys & expiry *(Customer role)*\n" +
                        "`/ticket` — Open a private support ticket\n" +
                        "`/close` — Close the current ticket\n" +
                        "`/status` — Live endpoint health\n" +
                        "`/features` — Blox Fruits module list\n" +
                        "`/hitfix` — Dynamic Common Hit (241/109) info\n" +
                        "`/security` — Knox Security & Panda Auth\n" +
                        "`/changelog` — Version history\n" +
                        "`/credits` — Founder & credits\n" +
                        "`/website` — Official website link\n\n" +
                        "**Full Moon Tracker**\n" +
                        "`/fullmoon` — Is a Full Moon active right now\n" +
                        "`/servers` — List all servers with job IDs\n" +
                        "`/nextfullmoon` — When is the next Full Moon\n" +
                        "`/moonstatus` — Moon API status\n\n" +
                        "**Admin:** `/pending`, `/verify`, `/revoke`, `/stats`, `/moontrack`, `/moonwatch`, `/moonunwatch`"
                    ).setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "mykeys") {
                if (!hasCustomerRole(interaction)) return interaction.reply({ content: `🔒 You need the **Customer** role to view your keys.\nPurchase a plan with \`/buy\` — after admin approval the role is assigned automatically.`, ephemeral: true });
                const keys = st.listKeysByUser.all(interaction.user.id);
                if (!keys.length) return interaction.reply({ content: "You have no keys yet. Run `/buy` to purchase a plan.", ephemeral: true });
                const lines = keys.slice(0, 15).map((k) => {
                    const plan = PLANS[k.planId] || PLANS.silver;
                    const expired = Date.now() > k.expiresAt;
                    const status = k.revoked ? "🚫 Revoked" : expired ? "⌛ Expired" : "🟢 Active";
                    return `\`${k.key}\` · ${plan.emoji} ${plan.name} · **${status}** · Expires <t:${Math.floor(k.expiresAt / 1000)}:R>`;
                });
                const embed = new EmbedBuilder().setColor(LIME).setTitle("🔑 Your Void Hub Keys").setDescription(lines.join("\n"))
                    .setFooter({ text: `Void Hub ${VERSION} · ${keys.length} key(s)` }).setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
            if (interaction.commandName === "ticket") {
                if (!interaction.guild) return interaction.reply({ content: "❌ Tickets only work in servers.", ephemeral: true });
                const result = await createTicket(interaction.guild, interaction.user);
                if (!result.ok) return interaction.reply({ content: `❌ ${result.error}`, ephemeral: true });
                return interaction.reply({ content: `🎟 Ticket opened: <#${result.channel.id}>`, ephemeral: true });
            }
            if (interaction.commandName === "close") {
                const t = st.getTicket.get(interaction.channel.id);
                if (!t) return interaction.reply({ content: "❌ This is not a ticket channel.", ephemeral: true });
                if (t.userId !== interaction.user.id && !isAdmin(interaction)) return interaction.reply({ content: "❌ Only the ticket owner or admins can close this.", ephemeral: true });
                await interaction.reply({ content: "🔒 Closing ticket..." });
                await closeTicket(interaction.channel.id, `Closed by ${interaction.user.tag}`);
                return;
            }
            if (interaction.commandName === "verify") {
                if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const pid = interaction.options.getString("payment_id").trim();
                const p = st.getPayment.get(pid);
                if (!p) return interaction.reply({ content: `❌ Payment \`${pid}\` not found.`, ephemeral: true });
                return interaction.reply({ embeds: [buildPaymentEmbed(p)], components: paymentActionButtons(p), ephemeral: true });
            }
            if (interaction.commandName === "pending") {
                if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const pending = st.listPending.all();
                if (!pending.length) return interaction.reply({ content: "✅ No pending payments.", ephemeral: true });
                const lines = pending.slice(0, 25).map((p) => {
                    const plan = PLANS[p.planId] || PLANS.silver;
                    return `**#${p.id}** · ${plan.emoji} ${plan.name} · <@${p.userId}> · UTR \`${p.utr}\` · <t:${Math.floor(p.createdAt / 1000)}:R>`;
                });
                const embed = new EmbedBuilder().setColor(EMBER).setTitle(`⏳ Pending Payments (${pending.length})`).setDescription(lines.join("\n"))
                    .setFooter({ text: `Void Hub ${VERSION} · Use /verify <id>` }).setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
            if (interaction.commandName === "revoke") {
                if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const key = interaction.options.getString("key").trim();
                const reason = interaction.options.getString("reason") || "No reason provided";
                const rec = st.getKey.get(key);
                if (!rec) return interaction.reply({ content: "❌ Key not found.", ephemeral: true });
                st.revokeKey.run(interaction.user.id, Date.now(), reason, key);
                sql.prepare("UPDATE payments SET status = 'rejected', rejectReason = ?, reviewedBy = ?, reviewedAt = ? WHERE key = ?").run(`Key revoked: ${reason}`, interaction.user.id, Date.now(), key);
                try {
                    const user = await interaction.client.users.fetch(rec.userId);
                    await user.send({ embeds: [new EmbedBuilder().setColor(EMBER).setTitle("🚫 Key Revoked")
                        .setDescription(`Your key \`${key}\` has been revoked.`).addFields({ name: "Reason", value: reason })
                        .setFooter({ text: `Void Hub ${VERSION}` })] }).catch(() => {});
                } catch {}
                return interaction.reply({ content: `🚫 Revoked \`${key}\`.`, ephemeral: true });
            }
            if (interaction.commandName === "stats") {
                if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const total = sql.prepare("SELECT COUNT(*) AS c FROM keys").get().c;
                const active = st.activeKeyCount.get(Date.now()).c;
                const pending = st.listPending.all().length;
                const embed = new EmbedBuilder().setColor(EMBER).setTitle("📊 Void Hub · Stats")
                    .addFields(
                        { name: "Keys Issued", value: String(total), inline: true },
                        { name: "Active Keys", value: String(active), inline: true },
                        { name: "Pending Payments", value: String(pending), inline: true },
                        { name: "Approved", value: String(getStat("approved")), inline: true },
                        { name: "Rejected", value: String(getStat("rejected")), inline: true },
                        { name: "Total Payments", value: String(getStat("totalPayments")), inline: true }
                    ).setFooter({ text: `Void Hub ${VERSION}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            // ---------- MOON COMMANDS ----------
            if (interaction.commandName === "fullmoon") {
                await interaction.deferReply();
                const r = await refreshMoonNow();
                if (!r.ok) {
                    const e = moonState.lastAnalysis ? buildMoonStatusEmbed(moonState.lastAnalysis)
                        : new EmbedBuilder().setColor(EMBER).setTitle("❌ API unavailable")
                              .setDescription(`**Error:** \`${r.error}\`\n**Endpoint:** ${moonApiUrl || "not discovered"}`);
                    return interaction.editReply({ embeds: [e] });
                }
                return interaction.editReply({ embeds: [buildMoonStatusEmbed(r.analysis)] });
            }
            if (interaction.commandName === "servers") {
                await interaction.deferReply();
                const r = await refreshMoonNow();
                if (!r.ok) return interaction.editReply({ content: `❌ API unavailable: ${r.error}` });
                const filter = interaction.options.getString("filter") || "all";
                const { embed, page, totalPages } = buildServersPage(r.analysis, 0, filter);
                return interaction.editReply({ embeds: [embed], components: [serversNavButtons(page, totalPages, filter)] });
            }
            if (interaction.commandName === "nextfullmoon") {
                await interaction.deferReply();
                const r = await refreshMoonNow();
                if (!r.ok) return interaction.editReply({ content: `❌ API unavailable: ${r.error}` });
                const a = r.analysis;
                if (!a.nextFullMoonAt && a.remainingSeconds == null) return interaction.editReply({ content: "API did not return a next Full Moon timestamp. Try `/fullmoon`.", flags: MessageFlags.Ephemeral });
                const embed = new EmbedBuilder().setColor(GOLD).setTitle("🌕 Next Full Moon")
                    .setFooter({ text: `Void Hub ${VERSION} · Full Moon` }).setTimestamp();
                if (a.nextFullMoonAt) { const ts = Math.floor(a.nextFullMoonAt / 1000); embed.addFields({ name: "Expected", value: `<t:${ts}:F>\n<t:${ts}:R>` }); }
                if (a.remainingSeconds != null) embed.addFields({ name: "Countdown", value: fmtDuration(a.remainingSeconds * 1000), inline: true });
                if (a.phase) embed.addFields({ name: "Current Phase", value: String(a.phase), inline: true });
                return interaction.editReply({ embeds: [embed] });
            }
            if (interaction.commandName === "moontrack") {
                if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
                    return interaction.reply({ content: "❌ You need **Manage Server**.", flags: MessageFlags.Ephemeral });
                }
                const sub = interaction.options.getSubcommand();
                await interaction.deferReply({ flags: MessageFlags.Ephemeral });
                const g = moonConfig.guilds[interaction.guildId] || {};

                if (sub === "start") {
                    const ch = interaction.options.getChannel("channel");
                    const role = interaction.options.getRole("role");

                    const analysis = moonState.lastAnalysis || analyzeMoonPayload({});
                    const msg = await ch.send({ embeds: [buildLiveBoardEmbed(analysis)] }).catch((e) => ({ error: e }));

                    if (!msg || msg.error) {
                        console.error("[Moon] board send failed:", msg?.error?.message || msg?.error);
                        return interaction.editReply({
                            content: `❌ Could not post in <#${ch.id}>.\nMake sure the bot has **View Channel**, **Send Messages**, and **Embed Links** in that channel.`
                        });
                    }

                    g.boardChannelId = ch.id;
                    g.boardMessageId = msg.id;
                    g.boardRoleId = role?.id || null;
                    moonConfig.guilds[interaction.guildId] = g;
                    saveMoonConfig();

                    refreshMoonNow().catch(() => {});

                    return interaction.editReply({
                        content: `✅ Live server board created in <#${ch.id}> — it auto-updates every ${Math.round(MOON_POLL_INTERVAL_MS / 1000)}s. If it says "Connecting…", the moon API is still waking up (Render cold start).`
                    });
                }

                if (sub === "stop") {
                    if (g.boardMessageId && g.boardChannelId) {
                        const ch = await client.channels.fetch(g.boardChannelId).catch(() => null);
                        const msg = ch ? await ch.messages.fetch(g.boardMessageId).catch(() => null) : null;
                        if (msg) await msg.delete().catch(() => {});
                    }
                    delete g.boardChannelId; delete g.boardMessageId; delete g.boardRoleId;
                    moonConfig.guilds[interaction.guildId] = g;
                    saveMoonConfig();
                    return interaction.editReply({ content: "✅ Live board stopped." });
                }
            }
            if (interaction.commandName === "moonwatch") {
                if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: "❌ You need **Manage Server**.", flags: MessageFlags.Ephemeral });
                const ch = interaction.options.getChannel("channel");
                const role = interaction.options.getRole("role");
                const g = moonConfig.guilds[interaction.guildId] || {};
                g.channelId = ch.id; g.roleId = role?.id || null;
                moonConfig.guilds[interaction.guildId] = g;
                saveMoonConfig();
                return interaction.reply({ content: `✅ Full Moon pings → <#${ch.id}>${role ? ` · ping <@&${role.id}>` : ""}.`, flags: MessageFlags.Ephemeral });
            }
            if (interaction.commandName === "moonunwatch") {
                if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: "❌ You need **Manage Server**.", flags: MessageFlags.Ephemeral });
                const g = moonConfig.guilds[interaction.guildId] || {};
                delete g.channelId; delete g.roleId;
                moonConfig.guilds[interaction.guildId] = g;
                saveMoonConfig();
                return interaction.reply({ content: "✅ Full Moon pings disabled.", flags: MessageFlags.Ephemeral });
            }
            if (interaction.commandName === "moonstatus") {
                const embed = new EmbedBuilder().setColor(LIME).setTitle("🛰 Moon API Status")
                    .addFields(
                        { name: "Endpoint", value: moonApiUrl ? `\`${moonApiUrl}\`` : "❌ Not discovered" },
                        { name: "Last Check", value: moonState.lastCheckedAt ? `<t:${Math.floor(moonState.lastCheckedAt / 1000)}:R>` : "Never", inline: true },
                        { name: "Last Result", value: moonState.lastError ? `❌ ${moonState.lastError}` : "🟢 OK", inline: true },
                        { name: "Servers Tracked", value: String(moonState.lastAnalysis?.servers?.length ?? 0), inline: true },
                        { name: "Full Moon", value: moonState.lastIsFullMoon ? "🌕 Active" : "🌑 Inactive", inline: true }
                    ).setFooter({ text: `Void Hub ${VERSION} · Full Moon` }).setTimestamp();
                if (moonState.lastRawPreview) embed.addFields({ name: "Raw Preview", value: "```json\n" + moonState.lastRawPreview.replace(/```/g, "'''") + "\n```" });
                return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
            }
        }

        // ============ VOID HUB: select plan ============
        if (interaction.isStringSelectMenu() && interaction.customId === "pick_payment_plan") {
            const plan = PLANS[interaction.values[0]];
            if (!plan) return interaction.reply({ content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan));
        }

        // ============ VOID HUB: reject modal ============
        if (interaction.isModalSubmit() && interaction.customId.startsWith("reject_modal:")) {
            if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
            const pid = interaction.customId.split(":")[1];
            const reason = interaction.fields.getTextInputValue("reason");
            const result = await rejectPayment(pid, interaction.user.id, reason);
            if (!result.ok) return interaction.reply({ content: `❌ ${result.error}`, ephemeral: true });
            return interaction.reply({ content: `❌ Rejected **#${pid}**. User notified.`, ephemeral: true });
        }

        // ============ VOID HUB: payment modal ============
        if (interaction.isModalSubmit() && interaction.customId.startsWith("payment_modal:")) {
            const plan = PLANS[interaction.customId.split(":")[1]] || PLANS.silver;
            const utr = interaction.fields.getTextInputValue("utr").trim();
            const roblox = (interaction.fields.getTextInputValue("roblox") || "").trim() || "None";
            if (!utr) return interaction.reply({ content: "❌ UTR is required.", ephemeral: true });
            const now = Date.now();
            const lastPay = paymentCooldowns.get(interaction.user.id) || 0;
            if (now - lastPay < PAYMENT_COOLDOWN_MS) return interaction.reply({ content: "⏳ Please wait a minute before submitting another payment.", ephemeral: true });
            paymentCooldowns.set(interaction.user.id, now);
            const pid = nextPaymentId();
            st.insertPayment.run({ id: pid, userId: interaction.user.id, userTag: interaction.user.tag, guildId: interaction.guild?.id || null, planId: plan.id, utr, roblox, createdAt: now });
            const payment = st.getPayment.get(pid);
            let sentChannel = null;
            if (PAYMENT_CHANNEL_ID && interaction.guild) {
                sentChannel = interaction.guild.channels.cache.get(PAYMENT_CHANNEL_ID) || await interaction.guild.channels.fetch(PAYMENT_CHANNEL_ID).catch(() => null);
                if (sentChannel && !sentChannel.isTextBased()) sentChannel = null;
            }
            if (!sentChannel && interaction.guild) sentChannel = interaction.guild.channels.cache.find((c) => c.name === "payment-verify" && c.isTextBased()) || null;
            let sentMsg = null;
            if (sentChannel) sentMsg = await sentChannel.send({ embeds: [buildPaymentEmbed(payment)], components: paymentActionButtons(payment) }).catch(() => null);
            if (sentMsg) st.setPaymentMessage.run(sentChannel.id, sentMsg.id, pid);
            return interaction.reply({
                content:
                    `✅ **${plan.name} payment submitted!** (Ref **#${pid}**)\n` +
                    `**Plan:** ${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}\n` +
                    `**UTR:** \`${utr}\`\n` +
                    (sentMsg ? "Your submission was sent to **#payment-verify**. An admin will approve/reject shortly — you'll receive your key by **DM** and unlock the **Customer** role."
                              : `Could not auto-post to payment-verify. Please paste this UTR in a ticket (\`/ticket\`) or join ${DISCORD_INVITE}`),
                ephemeral: true,
            });
        }

        // ============ VOID HUB: script/key select ============
        if (interaction.isStringSelectMenu()) {
            const entry = byValue[interaction.values[0]];
            if (!entry) return interaction.reply({ content: "❌ Unknown selection.", ephemeral: true });
            if (interaction.customId === "pick_script") {
                const embed = new EmbedBuilder().setColor(INK).setTitle(`${entry.emoji} ${entry.label} · Official Script`)
                    .setDescription("```lua\n" + LOADSTRING + "\n```")
                    .addFields(
                        { name: "🔗 Raw Endpoint", value: RAW_URL },
                        { name: "🔑 Key System", value: "Panda Authentication (PUSL-V4) + Knox Security", inline: true },
                        { name: "🏆 Founder", value: `\`${FOUNDER}\``, inline: true },
                        { name: "📌 Version", value: `${VERSION} · Dynamic Common Hit Fix`, inline: true },
                        { name: "💳 Paid Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\nRun \`/buy\` to purchase.` }
                    ).setFooter({ text: `Void Hub ${VERSION} · Beyond the Limits` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()], ephemeral: true });
            }
            if (interaction.customId === "pick_key") {
                const embed = new EmbedBuilder().setColor(KNOX).setTitle(`${entry.emoji} ${entry.label} · How to Get Your Key`)
                    .setDescription(
                        "**Step 1 — Copy & run the official script in Blox Fruits:**\n" +
                        "```lua\n" + LOADSTRING + "\n```\n" +
                        "**Step 2 — Panda Auth Gate appears**\nThe script automatically generates a **Panda Authentication** link.\n\n" +
                        "**Step 3 — Click Get Key & complete verification**\nYour key is issued and validated by **Knox Security** (HWID locked).\n\n" +
                        "**Step 4 — Paste the key & unlock Void Hub**\n\n" +
                        `💳 **Want 2–21 Days + Multi-Account Slots?**\nPay to \`${UPI_ID}\` and run \`/payment\` or \`/buy\`.`
                    )
                    .addFields(
                        { name: "🔐 Panda Auth Fallback", value: PANDA_FALLBACK_URL },
                        { name: "🛡 Security", value: "Knox Security · Encrypted validation · Anti-tamper" }
                    ).setFooter({ text: `Void Hub ${VERSION} · Secured by Knox Security` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()], ephemeral: true });
            }
        }
    } catch (e) {
        console.error("[Void Hub] interaction error:", e);
        if (!interaction.isRepliable()) return;
        try {
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: "❌ Something broke. Try again." }).catch(() => {});
            } else {
                await interaction.reply({ content: "❌ Something broke. Try again.", ephemeral: true }).catch(() => {});
            }
        } catch {}
    }
});

// ─────────────────────────── AUTO-ROLE ON JOIN ───────────────────────────
client.on("guildMemberAdd", async (member) => {
    if (!MEMBER_ROLE_ID) return;
    try { await member.roles.add(MEMBER_ROLE_ID); }
    catch (e) { console.error("[Void Hub] auto-role failed:", e.message); }
});

// ─────────────────────────── TICKET ACTIVITY ───────────────────────────
client.on("messageCreate", (message) => {
    if (!message.guild || message.author.bot) return;
    try { const t = st.getTicket.get(message.channel.id); if (t) st.updateTicketActivity.run(Date.now(), message.channel.id); } catch {}
});

// ─────────────────────────── REGISTER + READY ───────────────────────────
async function registerCommands() {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    const route = GUILD_ID ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID) : Routes.applicationCommands(CLIENT_ID);
    await rest.put(route, { body: commands });
    console.log(`[Void Hub] slash commands registered ${GUILD_ID ? `to guild ${GUILD_ID}` : "globally"}`);
}

client.once("clientReady", async () => {
    loadMoonFiles();
    console.log(`[Void Hub] online as ${client.user.tag} (${VERSION})`);
    client.user.setActivity(`Blox Fruits · Void Hub ${VERSION} · Full Moon Live`, { type: ActivityType.Watching });

    try { await registerCommands(); }
    catch (e) { console.error("[Void Hub] command registration failed:", e); }

    // Start web server FIRST so host health checks pass while the moon API wakes up
    startDashboard();

    // Void Hub health polling
    refreshHealth().catch(() => {});
    setInterval(() => refreshHealth().catch(() => {}), 5 * 60 * 1000);

    // Moon API discovery + polling in background — never block startup
    discoverMoonEndpoint()
        .then(() => { if (moonApiUrl) return moonPollLoop(); })
        .catch((e) => console.error("[Moon] startup discovery:", e.message));
    setInterval(moonPollLoop, MOON_POLL_INTERVAL_MS);

    // Key expiry reminders (every 6h)
    setInterval(async () => {
        try {
            const now = Date.now();
            const rows = st.listKeys.all().filter((k) => !k.revoked && !k.reminded);
            for (const k of rows) {
                const until = k.expiresAt - now;
                if (until > 0 && until <= 24 * 60 * 60 * 1000) {
                    try {
                        const user = await client.users.fetch(k.userId);
                        const plan = PLANS[k.planId] || PLANS.silver;
                        await user.send({ embeds: [new EmbedBuilder().setColor(PANDA).setTitle("⏳ Your Void Hub Key Expires Soon")
                            .setDescription(`Your **${plan.name}** key \`${k.key}\` will expire <t:${Math.floor(k.expiresAt / 1000)}:R>.`)
                            .addFields({ name: "Renew", value: `Run \`/buy\` or pay to \`${UPI_ID}\`.` })
                            .setFooter({ text: `Void Hub ${VERSION}` })] }).catch(() => {});
                    } catch {}
                    st.markReminded.run(k.key);
                }
            }
        } catch (e) { console.error("[Void Hub] reminder error:", e); }
    }, 6 * 60 * 60 * 1000);

    // Ticket auto-close (every 30 min)
    setInterval(async () => {
        try {
            const tickets = st.listTickets.all();
            const now = Date.now();
            for (const t of tickets) if (now - t.lastActivity > TICKET_INACTIVITY_MS) await closeTicket(t.channelId, "Auto-closed after 24h inactivity");
        } catch (e) { console.error("[Void Hub] ticket auto-close error:", e); }
    }, 30 * 60 * 1000);
});

// ─────────────────────────── WEB DASHBOARD ───────────────────────────
function startDashboard() {
    const app = express();
    app.use(express.urlencoded({ extended: true }));

    app.get("/health", (_req, res) => {
        res.type("text/plain").send(
            `Void Hub ${VERSION} · ${client.user?.tag || "starting"} · ` +
            `servers=${moonState.lastAnalysis?.servers?.length ?? 0} · ` +
            `fullMoon=${moonState.lastIsFullMoon} · ` +
            `moonApi=${moonApiUrl || "none"}`
        );
    });

    app.use((req, res, next) => {
        const auth = req.headers.authorization || "";
        if (!auth.startsWith("Basic ")) {
            res.setHeader("WWW-Authenticate", 'Basic realm="Void Hub Dashboard"');
            return res.status(401).send("Auth required");
        }
        const [user, pass] = Buffer.from(auth.slice(6), "base64").toString().split(":");
        if (user !== DASHBOARD_USER || pass !== DASHBOARD_PASS) {
            res.setHeader("WWW-Authenticate", 'Basic realm="Void Hub Dashboard"');
            return res.status(401).send("Bad credentials");
        }
        next();
    });

    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

    app.get("/", (req, res) => {
        const pending = st.listPending.all();
        const totalKeys = sql.prepare("SELECT COUNT(*) AS c FROM keys").get().c;
        const activeKeys = st.activeKeyCount.get(Date.now()).c;
        const moonActive = moonState.lastIsFullMoon === true;
        const moonServers = moonState.lastAnalysis?.moonServers?.length ?? 0;

        const rows = pending.length ? pending.map((p) => {
            const plan = PLANS[p.planId] || PLANS.silver;
            return `<tr>
                <td>#${esc(p.id)}</td>
                <td><span class="plan">${plan.emoji} ${esc(plan.name)} · ${esc(plan.price)}</span></td>
                <td><@${esc(p.userId)}><br><small>${esc(p.userTag || "")}</small></td>
                <td><code>${esc(p.utr)}</code></td>
                <td>${esc(p.roblox || "—")}</td>
                <td>${new Date(p.createdAt).toLocaleString()}</td>
                <td>
                    <form method="POST" action="/approve/${esc(p.id)}" style="display:inline"><button class="ok" type="submit">✅ Approve</button></form>
                    <form method="POST" action="/reject/${esc(p.id)}" style="display:inline"><input name="reason" placeholder="Reason" required><button class="bad" type="submit">❌ Reject</button></form>
                </td>
            </tr>`;
        }).join("") : `<tr><td colspan="7" style="text-align:center;color:#888;padding:24px">No pending payments 🎉</td></tr>`;

        res.send(`<!doctype html>
<html><head><meta charset="utf-8"><title>Void Hub Dashboard</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0f0d0c;color:#eee;margin:0;padding:24px}
h1{margin:0 0 8px;color:#E8503A}
.sub{color:#888;margin-bottom:20px}
.stats{display:flex;gap:16px;margin-bottom:24px;flex-wrap:wrap}
.stat{background:#1a1716;padding:12px 18px;border-radius:8px;min-width:100px}
.stat b{display:block;font-size:24px;color:#A3FF12}
.stat.moon b{color:#FFD700}
table{width:100%;border-collapse:collapse;background:#1a1716;border-radius:8px;overflow:hidden}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #2a2622;font-size:14px}
th{background:#222;color:#888;font-weight:600;text-transform:uppercase;font-size:12px;letter-spacing:0.5px}
code{background:#000;padding:2px 6px;border-radius:4px;color:#A3FF12}
input{padding:6px 8px;border:1px solid #444;border-radius:6px;background:#000;color:#eee;width:120px}
button{padding:6px 12px;border:none;border-radius:6px;cursor:pointer;font-weight:600;margin-left:4px}
.ok{background:#22C55E;color:#fff}.bad{background:#E8503A;color:#fff}
.plan{color:#FFD700}.notice{padding:12px;border-radius:6px;margin-bottom:16px}
.notice.ok{background:rgba(34,197,94,0.15);color:#22C55E;display:block}
.notice.err{background:rgba(232,80,58,0.15);color:#E8503A;display:block}
.moonbox{background:#1a1716;border-radius:8px;padding:16px;margin-bottom:24px}
</style></head><body>
<h1>Void Hub Dashboard</h1><div class="sub">${VERSION} · ${client.user?.tag || ""}</div>
${req.query.ok ? `<div class="notice ok">✅ ${esc(req.query.ok)}</div>` : ""}
${req.query.err ? `<div class="notice err">❌ ${esc(req.query.err)}</div>` : ""}
<div class="stats">
  <div class="stat"><b>${pending.length}</b>Pending</div>
  <div class="stat"><b>${totalKeys}</b>Keys issued</div>
  <div class="stat"><b>${activeKeys}</b>Active keys</div>
  <div class="stat"><b>${getStat("approved")}</b>Approved</div>
  <div class="stat"><b>${getStat("rejected")}</b>Rejected</div>
  <div class="stat moon"><b>${moonActive ? "🌕" : "🌑"}</b>Full Moon</div>
  <div class="stat moon"><b>${moonServers}</b>Moon servers</div>
</div>
<div class="moonbox">
  <b>Moon API:</b> ${moonApiUrl ? `<code>${esc(moonApiUrl)}</code>` : "not discovered"} ·
  <b>Last check:</b> ${moonState.lastCheckedAt ? new Date(moonState.lastCheckedAt).toLocaleString() : "never"} ·
  <b>Servers tracked:</b> ${moonState.lastAnalysis?.servers?.length ?? 0}
</div>
<table>
<thead><tr><th>ID</th><th>Plan</th><th>User</th><th>UTR</th><th>Roblox</th><th>Submitted</th><th>Action</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</body></html>`);
    });

    app.post("/approve/:id", async (req, res) => {
        const result = await approvePayment(req.params.id, "web-dashboard");
        const q = result.ok ? `?ok=${encodeURIComponent(`Approved #${req.params.id} · key ${result.key}`)}` : `?err=${encodeURIComponent(result.error)}`;
        res.redirect("/" + q);
    });
    app.post("/reject/:id", async (req, res) => {
        const reason = (req.body.reason || "No reason").toString().slice(0, 400);
        const result = await rejectPayment(req.params.id, "web-dashboard", reason);
        const q = result.ok ? `?ok=${encodeURIComponent(`Rejected #${req.params.id}`)}` : `?err=${encodeURIComponent(result.error)}`;
        res.redirect("/" + q);
    });

    app.listen(DASHBOARD_PORT, "0.0.0.0", () => {
        console.log(`[Void Hub] dashboard on http://0.0.0.0:${DASHBOARD_PORT} (user: ${DASHBOARD_USER})`);
        if (DASHBOARD_PASS === "changeme") console.warn("[Void Hub] ⚠️  DASHBOARD_PASS is default 'changeme' — change it!");
    });
}

// ─────────────────────────── LIFECYCLE ───────────────────────────
process.on("SIGTERM", () => { try { sql.close(); } catch {} client.destroy(); });
process.on("SIGINT", () => { try { sql.close(); } catch {} client.destroy(); });
process.on("unhandledRejection", (err) => console.error("[Void Hub] Unhandled rejection:", err));

client.login(TOKEN);
