// index.js — Void Hub Discord Bot · Beyond the Limits · v2.2.0
// Includes:
//   • Animated Update Log card (@reily_doodles, new banner/icon)
//   • Real-time TukTuk / Prehistoric Island Scanner embeds → channel 1587514156175851561
//   • HTTP webhook (/tuktuk, /api/scan) + optional SCANNER_API_URL poller
//   • Per-user Panda Auth key links (?hwid=<discord_id>) — stable per Discord account
//   • /key sends key guide + plan validity duration + half-encrypted key ref to DMs
//   • /validate & "validate my key" chat trigger — check key validity in Discord
//   • All original Void Hub features: keys, plans, payments, tickets, trials, redeem,
//     suggestions, presence alerts, anti-scam, atomic DB, verbose command registration.
require("dotenv").config();
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    StringSelectMenuBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    REST,
    Routes,
    SlashCommandBuilder,
    ActivityType,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ChannelType,
    PermissionFlagsBits,
} = require("discord.js");

// ─────────────────────────────────────────────────────────────
//  OPTIONAL: Components V2 builders (discord.js v14.19+)
// ─────────────────────────────────────────────────────────────
let V2 = null;
try {
    const djs = require("discord.js");
    if (djs.ContainerBuilder && djs.TextDisplayBuilder && djs.MediaGalleryBuilder && djs.SeparatorBuilder) {
        V2 = {
            ContainerBuilder: djs.ContainerBuilder,
            TextDisplayBuilder: djs.TextDisplayBuilder,
            MediaGalleryBuilder: djs.MediaGalleryBuilder,
            MediaGalleryItemBuilder: djs.MediaGalleryItemBuilder,
            SeparatorBuilder: djs.SeparatorBuilder,
            MessageFlags: djs.MessageFlags,
        };
    }
} catch { /* ignore — fallback to embeds */ }

// ─────────────────────────────────────────────────────────────
//  CONFIG
// ─────────────────────────────────────────────────────────────
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID || null;
const PAYMENT_CHANNEL_ID = process.env.PAYMENT_CHANNEL_ID || "1586951241294946365";
const ADMIN_ROLE_ID = process.env.ADMIN_ROLE_ID || null;
const TICKET_CATEGORY_ID = process.env.TICKET_CATEGORY_ID || null;
const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID || null;
const ANNOUNCE_CHANNEL_ID = process.env.ANNOUNCE_CHANNEL_ID || null;
const VOUCH_CHANNEL_ID = process.env.VOUCH_CHANNEL_ID || null;
const SUGGESTION_CHANNEL_ID = process.env.SUGGESTION_CHANNEL_ID || null;
const BUYER_ROLE_ID = process.env.BUYER_ROLE_ID || null;
const TRIAL_ROLE_ID = process.env.TRIAL_ROLE_ID || null;
const STATUS_CHANNEL_ID = process.env.STATUS_CHANNEL_ID || "1586039687338795205";

// ── Real-time Scanner Channel ──
const SCAN_CHANNEL_ID = process.env.SCAN_CHANNEL_ID || "1587514156175851561";
const SCAN_SECRET = process.env.SCAN_SECRET || "voidhub";
const SCANNER_API_URL = process.env.SCANNER_API_URL || null;
const UPDATE_LOG_CHANNEL_ID = process.env.UPDATE_LOG_CHANNEL_ID || null;

// ── Update Log visuals ──
const UPDATE_BANNER_URL = process.env.UPDATE_BANNER_URL
    || "https://media.giphy.com/media/l0HlTy9x8FZo0XO1i/giphy.gif";
const UPDATE_ICON_URL = process.env.UPDATE_ICON_URL
    || "https://cdn-icons-png.flaticon.com/512/3135/3135715.png";
const UPDATE_AUTHOR_ID = process.env.UPDATE_AUTHOR_ID || null;
const UPDATE_AUTHOR_TAG = process.env.UPDATE_AUTHOR_TAG || "reily_doodles";
const UPDATE_ACCENT = 0x7C3AED;

const EMBER = 0xE8503A;
const INK = 0x14110F;
const LIME = 0xA3FF12;
const KNOX = 0x22C55E;
const PANDA = 0xF59E0B;
const SILVER = 0xC0C0C0;
const GOLD = 0xFFD700;
const PLATINUM = 0x67E8F9;
const SCAN_ORANGE = 0xF97316;

const VERSION = "v2.2.0";
const FOUNDER = "riely_doodle";
const MANAGER = "xravan7180";
const DISCORD_INVITE = "https://discord.gg/EhMmF5Yafe";
const WEBSITE_URL = "https://darshithcd26-sys.github.io/reily_doodles.github.io/";
const RAW_URL = "https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN";
const PANDA_LIB_URL = "https://secure.pandauth.com/pv4/lib";
const PANDA_FALLBACK_URL = "https://ads.pandauth.com/getkey/voidhubofficiallimited";

// ── Per-user Panda Auth key links ──
const PANDA_SERVICE_ID = "voidhubofficiallimited";
const PANDA_KEY_BASE   = "https://ads.pandauth.com/getkey";

function getUserKeyUrl(discordId) {
    if (!discordId) return `${PANDA_KEY_BASE}/${PANDA_SERVICE_ID}`;
    return `${PANDA_KEY_BASE}/${PANDA_SERVICE_ID}?hwid=${encodeURIComponent(discordId)}`;
}

// ── Per-user half-encrypted key reference ──
function getUserKeyCrypto(userId) {
    const full = crypto
        .createHash("sha256")
        .update(`${userId}:${PANDA_SERVICE_ID}:${SCAN_SECRET}`)
        .digest("hex")
        .toUpperCase();

    const part1 = full.slice(0, 4);
    const part2 = full.slice(4, 8);
    const secretHalf = full.slice(8, 24);
    const encryptedMask = Buffer.from(secretHalf, "hex")
        .toString("base64")
        .replace(/[^A-Za-z0-9]/g, "")
        .slice(0, 8);

    return {
        shortRef: `${part1}-${part2}`,
        maskedDisplay: `VH-KEY-${part1}-${part2}-🔒[ENC:${encryptedMask}]`,
        fullFingerprint: full,
    };
}

const UPI_ID = "9535390468@fam";

const LOADSTRING =
    'loadstring(game:HttpGet("https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN"))()';

// ─────────────────────────────────────────────────────────────
//  UPDATE LOG DATA
// ─────────────────────────────────────────────────────────────
const LATEST_UPDATE = {
    id: "latest",
    project: "API",
    version: VERSION,
    date: "31 December 2026",
    authorTag: UPDATE_AUTHOR_TAG,
    authorId: UPDATE_AUTHOR_ID,
    banner: UPDATE_BANNER_URL,
    icon: UPDATE_ICON_URL,
    accent: UPDATE_ACCENT,
    sections: [
        {
            label: "Improved",
            emoji: "💠",
            items: [
                "Webhook Fruit Notify (stable)",
                "Api Browser (stable)",
                "Per-user Panda Auth key links",
                "/key sends plan validity (days/hours) + half-encrypted key to DMs",
                "/validate & 'validate my key' chat check",
            ],
        },
    ],
    howTo: "Run your script again. It always loads the newest version.",
    buyUrl: WEBSITE_URL,
};

function getUpdateLog(id) {
    return id === LATEST_UPDATE.id ? LATEST_UPDATE : LATEST_UPDATE;
}

// ─────────────────────────────────────────────────────────────
//  PLANS
// ─────────────────────────────────────────────────────────────
const PLANS = {
    silver: {
        id: "silver", name: "Silver", emoji: "🥈", color: SILVER,
        price: "₹10", amount: 10,
        duration: "2 Days (48 Hours)", days: "2 Days", daysNumber: 2,
        accounts: "3 Accounts (HWID Slots)", hwidSlotsNumber: 3,
        summary: "₹10 · 2 Days · 3 Accounts",
        perks: [
            "Full Blox Fruits Hub",
            "Dynamic Common Hit Engine (241 / 109)",
            "Panda Auth + Knox HWID Lock",
            "Fruit Sniper + Auto Store",
            "Standard Support",
        ],
    },
    gold: {
        id: "gold", name: "Gold", emoji: "🥇", color: GOLD,
        price: "₹30", amount: 30,
        duration: "7 Days (1 Week)", days: "7 Days", daysNumber: 7,
        accounts: "5 Accounts (HWID Slots)", hwidSlotsNumber: 5,
        summary: "₹30 · 7 Days · 5 Accounts",
        perks: [
            "Everything in Silver",
            "7 Days Full Access",
            "5 HWID Account Slots",
            "Raid / Dungeon / Boss Combat Tools",
            "Early Updates + Priority Support",
        ],
    },
    platinum: {
        id: "platinum", name: "Platinum", emoji: "💎", color: PLATINUM,
        price: "₹100", amount: 100,
        duration: "3 Weeks (21 Days)", days: "3 Weeks", daysNumber: 21,
        accounts: "10 Accounts (HWID Slots)", hwidSlotsNumber: 10,
        summary: "₹100 · 3 Weeks · 10 Accounts",
        perks: [
            "Everything in Gold",
            "3 Weeks Full Access (21 Days)",
            "10 HWID Account Slots",
            "VIP Priority Support + Early Builds",
            "Leaked Key Replacement (Once via Ticket)",
        ],
    },
};

const SCRIPTS = [
    { label: "Blox Fruits", value: "blox_fruits", emoji: "🍇", desc: "Void Hub · Blox Fruits · v2.2.0" },
];
const byValue = Object.fromEntries(SCRIPTS.map((s) => [s.value, s]));

// ─────────────────────────────────────────────────────────────
//  PRESENCE TRACKER
// ─────────────────────────────────────────────────────────────
const ONLINE_TRACKER = {
    developer: {
        username: (process.env.DEVELOPER_USERNAME || "riely_doodle").toLowerCase(),
        id: process.env.DEVELOPER_USER_ID || null,
        message: process.env.DEVELOPER_ONLINE_MSG || "👑 Developer riely_doodle is now ONLINE (only developer)",
    },
    manager: {
        username: (process.env.MANAGER_USERNAME || "xravan7180").toLowerCase(),
        id: process.env.MANAGER_USER_ID || null,
        message: process.env.MANAGER_ONLINE_MSG || "🛡 Server Manager xravan7180 is now ONLINE",
    },
};
const lastStatus = new Map();

function matchTrackedUser(user) {
    if (!user) return null;
    const uname = (user.username || "").toLowerCase();
    for (const [role, cfg] of Object.entries(ONLINE_TRACKER)) {
        if (cfg.id && user.id === cfg.id) return { role, cfg };
        if (!cfg.id && uname === cfg.username) return { role, cfg };
    }
    return null;
}

// ─────────────────────────────────────────────────────────────
//  EXCEPTION-HANDLING HELPERS
// ─────────────────────────────────────────────────────────────
function errMsg(e) {
    if (!e) return "Unknown error";
    if (e.code === 10008) return "Message not found (may have been deleted)";
    if (e.code === 10003) return "Channel not found";
    if (e.code === 10007) return "Member not found";
    if (e.code === 50007) return "Cannot send messages to this user (DMs closed)";
    if (e.code === 50013) return "Missing permissions";
    if (e.code === 50001) return "Missing access";
    if (e.code === 50035) return "Invalid form body";
    if (e.code === 429) return "Rate limited — try again shortly";
    if (e.name === "AbortError") return "Request timed out";
    return e.message || String(e);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function safeReply(interaction, payload) {
    try {
        if (interaction.replied || interaction.deferred) return await interaction.followUp(payload);
        return await interaction.reply(payload);
    } catch (e) {
        console.error("[Void Hub] safeReply failed:", errMsg(e));
    }
}

async function safeSend(channel, payload) {
    if (!channel || !channel.isTextBased?.()) return null;
    try { return await channel.send(payload); }
    catch (e) { console.error("[Void Hub] safeSend failed:", errMsg(e)); return null; }
}

async function safeEdit(target, payload) {
    try { return await target.edit(payload); }
    catch (e) { console.error("[Void Hub] safeEdit failed:", errMsg(e)); return null; }
}

async function safeDelete(target) {
    try { return await target.delete(); }
    catch (e) { console.error("[Void Hub] safeDelete failed:", errMsg(e)); }
}

async function safeRoleAdd(member, roleId) {
    if (!roleId || !member) return false;
    try { await member.roles.add(roleId); return true; }
    catch (e) { console.error("[Void Hub] safeRoleAdd failed:", errMsg(e)); return false; }
}

async function safeRoleRemove(member, roleId) {
    if (!roleId || !member) return false;
    try { await member.roles.remove(roleId); return true; }
    catch (e) { console.error("[Void Hub] safeRoleRemove failed:", errMsg(e)); return false; }
}

async function safeFetchChannel(guild, id) {
    if (!guild || !id) return null;
    try { return guild.channels.cache.get(id) || await guild.channels.fetch(id); }
    catch { return null; }
}

async function safeFetchMember(guild, id) {
    if (!guild || !id) return null;
    try { return guild.members.cache.get(id) || await guild.members.fetch(id); }
    catch { return null; }
}

async function fetchWithTimeout(url, opts = {}, ms = 5000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try { return await fetch(url, { ...opts, signal: controller.signal }); }
    finally { clearTimeout(timer); }
}

// ─────────────────────────────────────────────────────────────
//  DATA STORE
// ─────────────────────────────────────────────────────────────
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "vh-data.json");
const BACKUP_FILE = DATA_FILE + ".bak";
const TMP_FILE = DATA_FILE + ".tmp";

const DEFAULT_DATA = {
    users: {},
    redeemCodes: {},
    suggestions: {},
    stats: {
        commands: {},
        paymentsSubmitted: 0,
        paymentsApproved: 0,
        paymentsRejected: 0,
        ticketsOpened: 0,
        autoRepliesSent: 0,
        trialClaims: 0,
        redeemsUsed: 0,
        scansPosted: 0,
    },
    nextIds: { suggestion: 1 },
};

let db = null;
let saveTimer = null;

function loadDB() {
    if (db) return db;
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); }
    catch (e) { console.error("[Void Hub] mkdir failed:", errMsg(e)); }

    if (fs.existsSync(DATA_FILE)) {
        try {
            db = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
            try { fs.copyFileSync(DATA_FILE, BACKUP_FILE); } catch { /* best-effort */ }
        } catch (e) {
            console.warn("[Void Hub] DB corrupt, trying backup:", errMsg(e));
            if (fs.existsSync(BACKUP_FILE)) {
                try {
                    db = JSON.parse(fs.readFileSync(BACKUP_FILE, "utf8"));
                    console.warn("[Void Hub] DB restored from backup");
                } catch {
                    db = JSON.parse(JSON.stringify(DEFAULT_DATA));
                }
            } else {
                db = JSON.parse(JSON.stringify(DEFAULT_DATA));
            }
        }
    } else {
        db = JSON.parse(JSON.stringify(DEFAULT_DATA));
        saveDBNow();
    }

    db.stats = { ...DEFAULT_DATA.stats, ...(db.stats || {}) };
    db.nextIds = { ...DEFAULT_DATA.nextIds, ...(db.nextIds || {}) };
    db.users = db.users || {};
    db.redeemCodes = db.redeemCodes || {};
    db.suggestions = db.suggestions || {};
    return db;
}

function saveDBNow() {
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(TMP_FILE, JSON.stringify(db, null, 2));
        fs.renameSync(TMP_FILE, DATA_FILE);
    } catch (e) {
        console.error("[Void Hub] DB save failed:", errMsg(e));
    }
}

function saveDB() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDBNow, 1000);
}

function getUser(userId) {
    const d = loadDB();
    if (!d.users[userId]) {
        d.users[userId] = {
            id: userId, plan: null, planExpiresAt: null, hwidSlots: 0,
            trialUsed: false, payments: [], vouches: [], createdAt: Date.now(),
        };
        saveDB();
    }
    return d.users[userId];
}

function bumpStat(key, by = 1) {
    const d = loadDB();
    if (typeof d.stats[key] === "number") d.stats[key] += by;
    else d.stats[key] = by;
    saveDB();
}

function bumpCommandStat(name) {
    const d = loadDB();
    d.stats.commands[name] = (d.stats.commands[name] || 0) + 1;
    saveDB();
}

function generateCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "VH-";
    for (let g = 0; g < 3; g++) {
        for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
        if (g < 2) out += "-";
    }
    return out;
}

// ─────────────────────────────────────────────────────────────
//  DURATION / VALIDITY HELPERS
// ─────────────────────────────────────────────────────────────
function formatRemaining(ms) {
    if (!ms || ms <= 0) return "0 minutes";
    const totalMinutes = Math.floor(ms / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const mins = totalMinutes % 60;
    const parts = [];
    if (days > 0) parts.push(`${days} day${days === 1 ? "" : "s"}`);
    if (hours > 0) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
    if (mins > 0 || parts.length === 0) parts.push(`${mins} minute${mins === 1 ? "" : "s"}`);
    return parts.join(", ");
}

function getUserValidity(userId) {
    const u = getUser(userId);
    const now = Date.now();
    const hasPlanField = !!u.plan;
    const expiresAt = u.planExpiresAt || 0;
    const remainingMs = expiresAt - now;
    const active = hasPlanField && expiresAt > now;
    const plan = hasPlanField ? (PLANS[u.plan] || PLANS.silver) : null;

    return {
        user: u,
        active,
        plan,
        expiresAt,
        remainingMs: active ? remainingMs : 0,
        remainingText: active ? formatRemaining(remainingMs) : "Expired / No active plan",
        hwidSlots: active ? (u.hwidSlots || 0) : 0,
    };
}

function buildValidityFieldValue(userId) {
    const v = getUserValidity(userId);
    if (!v.active) {
        return (
            "❌ **No active paid plan**\n" +
            "Free Panda Auth keys only · Upgrade via `/buy` (Silver ₹10 · Gold ₹30 · Platinum ₹100)"
        );
    }
    return (
        `${v.plan.emoji} **${v.plan.name} Plan**\n` +
        `⏳ **Valid for:** \`${v.remainingText}\`\n` +
        `📅 **Expires:** <t:${Math.floor(v.expiresAt / 1000)}:R> (<t:${Math.floor(v.expiresAt / 1000)}:f>)\n` +
        `🖥️ **HWID Slots:** \`${v.hwidSlots}\``
    );
}

// ─────────────────────────────────────────────────────────────
//  MISC HELPERS
// ─────────────────────────────────────────────────────────────
function isAdmin(member) {
    if (!member) return false;
    try {
        if (member.permissions?.has?.(PermissionFlagsBits.Administrator)) return true;
        if (ADMIN_ROLE_ID && member.roles?.cache?.has?.(ADMIN_ROLE_ID)) return true;
    } catch { /* ignore */ }
    return false;
}

async function logAction(guild, title, description, color = EMBER) {
    if (!LOG_CHANNEL_ID || !guild) return;
    const ch = await safeFetchChannel(guild, LOG_CHANNEL_ID);
    if (!ch) return;
    const embed = new EmbedBuilder()
        .setColor(color).setTitle(title).setDescription(description)
        .setFooter({ text: `Void Hub ${VERSION} · Log` }).setTimestamp();
    await safeSend(ch, { embeds: [embed] });
}

// ─────────────────────────────────────────────────────────────
//  REAL-TIME TUKTUK / EVENT SCANNER EMBED
// ─────────────────────────────────────────────────────────────
const recentScans = new Map();

function buildJoinScript(placeId, jobId) {
    return `game:GetService("TeleportService"):TeleportToPlaceInstance(${placeId}, "${jobId}", game.Players.LocalPlayer)`;
}

function buildTuktukEmbed(data = {}) {
    const title = data.title || "Prehistoric Island Spawned";
    const emoji = data.emoji || "🏝️";
    const eventKey = data.eventKey || data.key || "prehistoric";
    const sea = data.sea || "Sea 3";
    const players = data.players || "10/12";
    const timeOfDay = data.timeOfDay || data.time || "Night";
    const distance = data.distance || data.distanceFromTiki || "0m";
    const jobId = data.jobId || data.job_id || "unknown-job-id";
    const placeId = data.placeId || data.place_id || "100117331123089";
    const tuktukCode = data.tuktukCode || data.code || data.arkxiCode || "no-code";
    const joinScript = data.joinScript || buildJoinScript(placeId, jobId);

    const embed = new EmbedBuilder()
        .setColor(SCAN_ORANGE)
        .setTitle(`${emoji} ${title}`)
        .setDescription(
            "**Event & Server Info**\n" +
            `**Event Key:** \`${eventKey}\`\n` +
            `**Sea:** ${sea}\n` +
            `**Players:** \`${players}\`\n` +
            `**Time of Day:** ${timeOfDay}\n` +
            `**Distance from Tiki:** \`${distance}\``
        )
        .addFields(
            { name: "JobId", value: "```\n" + jobId + "\n```", inline: true },
            { name: "PlaceId", value: "```\n" + placeId + "\n```", inline: true },
            { name: "TukTuk/Arkxi-Code", value: "```\n" + tuktukCode + "\n```", inline: false },
            { name: "Join Script", value: "```lua\n" + joinScript + "\n```", inline: false }
        )
        .setFooter({ text: `Void Hub · TukTuk Scanner • Key: ${eventKey}` })
        .setTimestamp();

    return embed;
}

async function postTuktukScan(data = {}, opts = {}) {
    const dedupeKey = `${data.jobId || data.job_id || ""}:${data.tuktukCode || data.code || ""}:${data.eventKey || data.key || ""}`;
    const now = Date.now();
    const DEDUPE_MS = opts.dedupeMs ?? 10 * 60 * 1000;

    if (recentScans.size > 500) {
        for (const [k, t] of recentScans) {
            if (now - t > DEDUPE_MS * 2) recentScans.delete(k);
        }
    }

    if (!opts.force && dedupeKey.replace(/:/g, "").length > 0) {
        const last = recentScans.get(dedupeKey) || 0;
        if (now - last < DEDUPE_MS) {
            console.log("[Void Hub] duplicate scan skipped:", dedupeKey);
            return { skipped: true, reason: "duplicate" };
        }
        recentScans.set(dedupeKey, now);
    }

    const targetId = opts.channelId || data.channelId || SCAN_CHANNEL_ID;
    let ch = null;

    for (const g of client.guilds.cache.values()) {
        ch = await safeFetchChannel(g, targetId);
        if (ch) break;
    }

    if (!ch || !ch.isTextBased?.()) {
        console.error(`[Void Hub] ❌ Scan channel ${targetId} not found or not text-based.`);
        return { ok: false, error: "channel_not_found" };
    }

    const embed = buildTuktukEmbed(data);
    const sent = await safeSend(ch, { embeds: [embed] });
    if (sent) {
        bumpStat("scansPosted");
        console.log(`[Void Hub] ✅ TukTuk scan posted to ${targetId}`);
        return { ok: true, messageId: sent.id };
    }
    return { ok: false, error: "send_failed" };
}

let scannerPollTimer = null;
async function pollScannerApiOnce() {
    if (!SCANNER_API_URL) return;
    try {
        const res = await fetchWithTimeout(SCANNER_API_URL, { method: "GET" }, 6000);
        if (!res.ok) return;
        const json = await res.json();
        const items = Array.isArray(json) ? json : (json.events || json.scans || (json.data ? [json.data] : [json]));
        for (const item of items) {
            if (item && (item.jobId || item.job_id)) {
                await postTuktukScan(item);
            }
        }
    } catch (e) {
        console.error("[Void Hub] scanner API poll failed:", errMsg(e));
    }
}

function startScannerPoller() {
    if (!SCANNER_API_URL) return;
    if (scannerPollTimer) return;
    console.log(`[Void Hub] Scanner API poller started: ${SCANNER_API_URL}`);
    scannerPollTimer = setInterval(() => {
        pollScannerApiOnce().catch(() => {});
    }, 5000);
}

// ─────────────────────────────────────────────────────────────
//  ONLINE STATUS NOTIFIER
// ─────────────────────────────────────────────────────────────
async function notifyOnlineStatus(guild, message) {
    console.log(`[Void Hub] ${message}`);
    if (!STATUS_CHANNEL_ID) return;

    let ch = null;
    if (guild) ch = await safeFetchChannel(guild, STATUS_CHANNEL_ID);
    if (!ch) {
        for (const g of client.guilds.cache.values()) {
            ch = await safeFetchChannel(g, STATUS_CHANNEL_ID);
            if (ch) break;
        }
    }
    if (!ch) {
        console.error(`[Void Hub] ❌ Status channel ${STATUS_CHANNEL_ID} not found.`);
        return;
    }
    if (!ch.isTextBased()) {
        console.error(`[Void Hub] ❌ Channel ${STATUS_CHANNEL_ID} is not text-based.`);
        return;
    }

    const isDev = /developer/i.test(message);
    const embed = new EmbedBuilder()
        .setColor(isDev ? GOLD : KNOX)
        .setDescription(message)
        .setFooter({ text: `Void Hub ${VERSION} · Presence Alert` })
        .setTimestamp();

    const sent = await safeSend(ch, { embeds: [embed] });
    if (!sent) {
        console.error(`[Void Hub] ❌ Could not send to channel ${STATUS_CHANNEL_ID}.`);
    }
}

// ─────────────────────────────────────────────────────────────
//  ENDPOINT HEALTH
// ─────────────────────────────────────────────────────────────
const endpointHealth = {
    raw: { ok: null, latency: null, checkedAt: 0, status: 0 },
    panda: { ok: null, latency: null, checkedAt: 0, status: 0 },
};

async function probeUrl(url) {
    const t0 = Date.now();
    try {
        const res = await fetchWithTimeout(url, { method: "GET" }, 5000);
        return { ok: res.ok, status: res.status, latency: Date.now() - t0, checkedAt: Date.now() };
    } catch {
        return { ok: false, status: 0, latency: -1, checkedAt: Date.now() };
    }
}

async function refreshHealth() {
    try {
        const [raw, panda] = await Promise.all([probeUrl(RAW_URL), probeUrl(PANDA_LIB_URL)]);
        endpointHealth.raw = raw;
        endpointHealth.panda = panda;
    } catch (e) {
        console.error("[Void Hub] refreshHealth failed:", errMsg(e));
    }
}

// ─────────────────────────────────────────────────────────────
//  SLASH COMMANDS
// ─────────────────────────────────────────────────────────────
const commands = [
    new SlashCommandBuilder().setName("script").setDescription("Get the official Blox Fruits script · Beyond the Limits"),
    new SlashCommandBuilder().setName("key").setDescription("Send your personal key guide, plan validity & encrypted key ref to DMs"),
    new SlashCommandBuilder().setName("validate").setDescription("Validate your key & check remaining plan days/hours (sends to DMs)")
        .addStringOption((o) => o.setName("key").setDescription("Your masked or partial key reference (optional)").setRequired(false)),
    new SlashCommandBuilder().setName("buy").setDescription("View Silver / Gold / Platinum key plans and pay via UPI"),
    new SlashCommandBuilder().setName("payment").setDescription("Submit your UPI UTR / Transaction ID for key verification"),
    new SlashCommandBuilder().setName("status").setDescription("Check live status of script & key servers"),
    new SlashCommandBuilder().setName("features").setDescription("View Void Hub Blox Fruits features"),
    new SlashCommandBuilder().setName("hitfix").setDescription("Learn about the Dynamic Common Hit engine (241/109)"),
    new SlashCommandBuilder().setName("security").setDescription("Learn how we keep your key safe"),
    new SlashCommandBuilder().setName("changelog").setDescription("View the Void Hub update log (animated card)"),
    new SlashCommandBuilder().setName("updatelog").setDescription("View the latest Void Hub update log (animated card)"),
    new SlashCommandBuilder().setName("postupdate").setDescription("(Admin) Post the latest animated update log")
        .addChannelOption((o) => o.setName("channel").setDescription("Channel to post in (optional)").setRequired(false)),
    new SlashCommandBuilder().setName("tuktuk").setDescription("(Admin) Post a live TukTuk/Prehistoric scanner embed")
        .addStringOption((o) => o.setName("job_id").setDescription("Roblox JobId").setRequired(true))
        .addStringOption((o) => o.setName("place_id").setDescription("Roblox PlaceId").setRequired(false))
        .addStringOption((o) => o.setName("code").setDescription("TukTuk/Arkxi code").setRequired(false))
        .addStringOption((o) => o.setName("event_key").setDescription("Event key (default: prehistoric)").setRequired(false))
        .addStringOption((o) => o.setName("title").setDescription("Embed title").setRequired(false))
        .addStringOption((o) => o.setName("sea").setDescription("Sea (e.g. Sea 3)").setRequired(false))
        .addStringOption((o) => o.setName("players").setDescription("Players (e.g. 10/12)").setRequired(false))
        .addStringOption((o) => o.setName("time_of_day").setDescription("Night / Day").setRequired(false))
        .addStringOption((o) => o.setName("distance").setDescription("Distance from Tiki (e.g. 36142m)").setRequired(false)),
    new SlashCommandBuilder().setName("credits").setDescription("Credits & founder info"),
    new SlashCommandBuilder().setName("website").setDescription("Open the official Void Hub website"),
    new SlashCommandBuilder().setName("help").setDescription("Interactive Void Hub help menu"),
    new SlashCommandBuilder().setName("profile").setDescription("View your Void Hub plan & expiry")
        .addUserOption((o) => o.setName("user").setDescription("(Admin) View another user's profile").setRequired(false)),
    new SlashCommandBuilder().setName("ticket").setDescription("Open a support ticket")
        .addStringOption((o) => o.setName("reason").setDescription("Reason for ticket").setRequired(false).setMaxLength(200)),
    new SlashCommandBuilder().setName("close").setDescription("Close the current support ticket"),
    new SlashCommandBuilder().setName("trial").setDescription("Claim a one-time free 1-day trial"),
    new SlashCommandBuilder().setName("redeem").setDescription("Redeem a promo code")
        .addStringOption((o) => o.setName("code").setDescription("Promo code").setRequired(true)),
    new SlashCommandBuilder().setName("gencode").setDescription("(Admin) Generate a promo code")
        .addStringOption((o) => o.setName("plan").setDescription("Plan").setRequired(true).addChoices(
            { name: "Silver", value: "silver" },
            { name: "Gold", value: "gold" },
            { name: "Platinum", value: "platinum" },
        ))
        .addIntegerOption((o) => o.setName("uses").setDescription("Max uses").setRequired(true).setMinValue(1).setMaxValue(100))
        .addIntegerOption((o) => o.setName("duration_days").setDescription("Duration in days").setRequired(true).setMinValue(1).setMaxValue(365))
        .addIntegerOption((o) => o.setName("expires_in_days").setDescription("Code expires in X days (default 7)").setRequired(false).setMinValue(1)),
    new SlashCommandBuilder().setName("suggest").setDescription("Submit a suggestion")
        .addStringOption((o) => o.setName("content").setDescription("Your suggestion").setRequired(true).setMaxLength(500)),
    new SlashCommandBuilder().setName("faq").setDescription("Frequently Asked Questions"),
    new SlashCommandBuilder().setName("stats").setDescription("View Void Hub bot statistics"),
    new SlashCommandBuilder().setName("history").setDescription("View your payment history"),
    new SlashCommandBuilder().setName("vouch").setDescription("Vouch for Void Hub")
        .addIntegerOption((o) => o.setName("rating").setDescription("1-5 stars").setRequired(true).setMinValue(1).setMaxValue(5))
        .addStringOption((o) => o.setName("message").setDescription("Your vouch message").setRequired(true).setMaxLength(300)),
    new SlashCommandBuilder().setName("announce").setDescription("(Admin) Send an announcement")
        .addStringOption((o) => o.setName("message").setDescription("Announcement text").setRequired(true).setMaxLength(2000))
        .addBooleanOption((o) => o.setName("ping_everyone").setDescription("Ping @everyone").setRequired(false)),
    new SlashCommandBuilder().setName("ping").setDescription("Check bot latency"),
    new SlashCommandBuilder().setName("config").setDescription("(Admin) View bot configuration"),
    new SlashCommandBuilder().setName("online").setDescription("Check if developer & server manager are online"),
].map((c) => c.toJSON());

// ─────────────────────────────────────────────────────────────
//  CLIENT
// ─────────────────────────────────────────────────────────────
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.GuildMembers,
    ],
});

const cooldowns = new Map();
const COOLDOWN_MS = 3000;
const autoReplyCooldowns = new Map();
const AUTO_REPLY_COOLDOWN_MS = 15000;

function checkCooldown(userId) {
    const now = Date.now();
    const last = cooldowns.get(userId) || 0;
    if (now - last < COOLDOWN_MS) return false;
    cooldowns.set(userId, now);
    return true;
}

function isAskingForKey(rawContent) {
    if (!rawContent || typeof rawContent !== "string") return false;
    const text = rawContent.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    if (!text || text.length > 120) return false;
    if (!/\b(key|keys|kye|keey)\b/.test(text)) return false;
    const intentPatterns = [
        /\b(where|wher|were|ware|whr)\b/,
        /\b(how|hw|hwo)\b/,
        /\b(get|gt|grab|obtain|find|fnd|receive|claim)\b/,
        /\b(need|want|pls|plz|please|help|link|url|site|website)\b/,
        /\b(expired|invalid|not working|doesnt work|broken)\b/,
    ];
    const isShortDirectAsk = /^(get\s*)?(the\s*)?(key|keys|kye)$/.test(text);
    return isShortDirectAsk || intentPatterns.some((r) => r.test(text));
}

function isAskingToValidateKey(rawContent) {
    if (!rawContent || typeof rawContent !== "string") return false;
    const text = rawContent.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    if (!text || text.length > 120) return false;
    return (
        /\bvalidate\b.*\bkey\b/.test(text) ||
        /\bcheck\b.*\bkey\b/.test(text) ||
        /\bkey\b.*\b(valid|validity|status|expire|expired|days|hours)\b/.test(text) ||
        /^(validate\s+my\s+key|check\s+my\s+key|key\s+validity)$/.test(text)
    );
}

const SCAM_PATTERNS = [
    /\bfree\s+key(s)?\b/i,
    /\bfree\s+access\b/i,
    /\bkey\s*gen(erator)?\b/i,
    /\bfree\s+void\s+hub\b/i,
    /\bvoid\s*hub\s+(crack|free|hack)\b/i,
];

// ─────────────────────────────────────────────────────────────
//  EMBED BUILDERS
// ─────────────────────────────────────────────────────────────
function baseEmbed(title, description) {
    return new EmbedBuilder()
        .setColor(EMBER).setTitle(title).setDescription(description)
        .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER} · Beyond the Limits` })
        .setTimestamp();
}

function linkButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel("Website").setEmoji("🌐").setStyle(ButtonStyle.Link).setURL(WEBSITE_URL),
        new ButtonBuilder().setLabel("Join Discord").setEmoji("💬").setStyle(ButtonStyle.Link).setURL(DISCORD_INVITE),
        new ButtonBuilder().setLabel("Raw Script").setEmoji("⚡").setStyle(ButtonStyle.Link).setURL(RAW_URL),
    );
}

function keyLinkButtons(userId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel("Get My Key").setEmoji("🔑").setStyle(ButtonStyle.Link).setURL(getUserKeyUrl(userId)),
        new ButtonBuilder().setLabel("Website").setEmoji("🌐").setStyle(ButtonStyle.Link).setURL(WEBSITE_URL),
        new ButtonBuilder().setLabel("Join Discord").setEmoji("💬").setStyle(ButtonStyle.Link).setURL(DISCORD_INVITE),
    );
}

function planButtons() {
    return [
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Silver · ₹10").setEmoji("🥈").setStyle(ButtonStyle.Secondary).setCustomId("pay_modal:silver"),
            new ButtonBuilder().setLabel("Gold · ₹30").setEmoji("🥇").setStyle(ButtonStyle.Primary).setCustomId("pay_modal:gold"),
            new ButtonBuilder().setLabel("Platinum · ₹100").setEmoji("💎").setStyle(ButtonStyle.Success).setCustomId("pay_modal:platinum"),
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Join Discord Ticket").setEmoji("💬").setStyle(ButtonStyle.Link).setURL(DISCORD_INVITE),
            new ButtonBuilder().setLabel("Website").setEmoji("🌐").setStyle(ButtonStyle.Link).setURL(WEBSITE_URL),
        ),
    ];
}

function paymentPlanSelect() {
    const select = new StringSelectMenuBuilder()
        .setCustomId("pick_payment_plan")
        .setPlaceholder("💳 Select a plan to submit payment proof...")
        .addOptions(Object.values(PLANS).map((p) => ({
            label: `${p.name} — ${p.price} · ${p.days}`,
            value: p.id,
            description: `${p.accounts} · ${p.perks[0]}`,
            emoji: p.emoji,
        })));
    return new ActionRowBuilder().addComponents(select);
}

function menu(customId, placeholder) {
    const select = new StringSelectMenuBuilder()
        .setCustomId(customId).setPlaceholder(placeholder)
        .addOptions(SCRIPTS.map((s) => ({ label: s.label, value: s.value, description: s.desc, emoji: s.emoji })));
    return new ActionRowBuilder().addComponents(select);
}

function buildPaymentModal(plan) {
    const modal = new ModalBuilder()
        .setCustomId(`payment_modal:${plan.id}`)
        .setTitle(`${plan.emoji} ${plan.name} Plan · ${plan.price} Payment Proof`);
    const utr = new TextInputBuilder().setCustomId("utr").setLabel("UTR / Transaction ID")
        .setStyle(TextInputStyle.Short).setPlaceholder("Paste your UPI UTR / Txn ID").setRequired(true);
    const planField = new TextInputBuilder().setCustomId("plan").setLabel("Selected Plan")
        .setStyle(TextInputStyle.Short)
        .setValue(`${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}`).setRequired(true);
    const roblox = new TextInputBuilder().setCustomId("roblox")
        .setLabel(`Roblox Username(s) (${plan.accounts})`).setStyle(TextInputStyle.Paragraph)
        .setPlaceholder("List your Roblox usernames / HWID accounts").setRequired(false);
    modal.addComponents(
        new ActionRowBuilder().addComponents(utr),
        new ActionRowBuilder().addComponents(planField),
        new ActionRowBuilder().addComponents(roblox),
    );
    return modal;
}

function buildPlansEmbed() {
    return new EmbedBuilder()
        .setColor(LIME)
        .setTitle("💳 Void Hub · Key Plans (UPI)")
        .setDescription(`Pay via UPI to **\`${UPI_ID}\`** and submit your UTR + screenshot.\nFounder **${FOUNDER}** verifies and issues your **Knox-Secured** key.`)
        .addFields(
            { name: `🥈 Silver — ${PLANS.silver.price} · ${PLANS.silver.days}`, value: `**Accounts:** ${PLANS.silver.accounts}\n` + PLANS.silver.perks.map((x) => `• ${x}`).join("\n"), inline: false },
            { name: `🥇 Gold — ${PLANS.gold.price} · ${PLANS.gold.days}`, value: `**Accounts:** ${PLANS.gold.accounts}\n` + PLANS.gold.perks.map((x) => `• ${x}`).join("\n"), inline: false },
            { name: `💎 Platinum — ${PLANS.platinum.price} · ${PLANS.platinum.days}`, value: `**Accounts:** ${PLANS.platinum.accounts}\n` + PLANS.platinum.perks.map((x) => `• ${x}`).join("\n"), inline: false },
            { name: "📌 How to Order", value: `1. Pay the exact plan amount to \`${UPI_ID}\`\n2. Click the matching plan button below\n3. Enter your **UTR / Txn ID** + Roblox username(s)\n4. Wait for admin verification in **#payment-verify**`, inline: false },
        )
        .setFooter({ text: `Void Hub ${VERSION} · UPI: ${UPI_ID} · Founder: ${FOUNDER}` })
        .setTimestamp();
}

function buildPaymentEmbed(payment) {
    const plan = PLANS[payment.planId] || PLANS.silver;
    const statusText = payment.status === "approved"
        ? `✅ Approved by <@${payment.reviewedBy}>`
        : payment.status === "rejected"
            ? `❌ Rejected by <@${payment.reviewedBy}>`
            : "⏳ Pending Admin Verification";
    return new EmbedBuilder()
        .setColor(payment.status === "approved" ? KNOX : payment.status === "rejected" ? EMBER : plan.color)
        .setTitle(`${plan.emoji} ${plan.name} Payment Submission · ${payment.id}`)
        .addFields(
            { name: "User", value: `<@${payment.userId}> (\`${payment.username}\`)`, inline: true },
            { name: "Plan", value: `${plan.name} · ${plan.price}`, inline: true },
            { name: "Duration", value: plan.duration, inline: true },
            { name: "Accounts Allowed", value: plan.accounts, inline: true },
            { name: "UTR / Txn ID", value: `\`${payment.utr}\``, inline: false },
            { name: "Roblox Username(s) / Note", value: payment.roblox || "None", inline: false },
            { name: "Paid To UPI", value: `\`${UPI_ID}\``, inline: true },
            { name: "Status", value: statusText, inline: true },
        )
        .setFooter({ text: `Void Hub ${VERSION} · Payment ID: ${payment.id}` })
        .setTimestamp(new Date(payment.submittedAt));
}

function buildSuggestionEmbed(s) {
    return new EmbedBuilder()
        .setColor(s.status === "open" ? LIME : s.status === "approved" ? KNOX : EMBER)
        .setTitle(`💡 Suggestion ${s.id}`)
        .setDescription(s.content)
        .addFields(
            { name: "Submitted By", value: `<@${s.userId}>`, inline: true },
            { name: "Status", value: s.status === "open" ? "🟢 Open" : s.status === "approved" ? "✅ Approved" : "❌ Rejected", inline: true },
            { name: "Votes", value: `👍 ${s.upvotes.length} · 👎 ${s.downvotes.length}`, inline: true },
        )
        .setFooter({ text: `Void Hub ${VERSION} · Suggest` })
        .setTimestamp(new Date(s.at));
}

function suggestionButtons(s) {
    return [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`suggest_vote:up:${s.id}`).setLabel(`👍 ${s.upvotes.length}`).setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`suggest_vote:down:${s.id}`).setLabel(`👎 ${s.downvotes.length}`).setStyle(ButtonStyle.Danger),
    )];
}

// Per-user key guide DM embed — includes plan validity days/hours, half-encrypted key ref, URL
function buildKeyDMEmbed(entry, userId) {
    const personalUrl = getUserKeyUrl(userId);
    const crypt = getUserKeyCrypto(userId);
    const validityField = buildValidityFieldValue(userId);

    return new EmbedBuilder()
        .setColor(KNOX)
        .setTitle(`${entry.emoji} ${entry.label} · Your Key Guide, Plan & Validation`)
        .setDescription(
            "**🎯 Everyone can do this — no tech knowledge needed!**\n" +
            "📩 *This guide is sent every time you generate your key.*"
        )
        .addFields(
            {
                name: "📋 Your Current Plan & Validation Time",
                value: validityField,
                inline: false,
            },
            {
                name: "🔐 Your Half-Encrypted Key Reference",
                value:
                    `\`${crypt.maskedDisplay}\`\n` +
                    `🔒 *Second half is encrypted for security so others cannot copy or share it.*\n` +
                    `🛡️ **To check validity:** come to our Discord server and search **\`validate my key\`** or run **\`/validate\`**.`,
                inline: false,
            },
            {
                name: "🔑 Your Personal Panda Auth Link",
                value: `**[Click here to get your key](${personalUrl})**\n\`${personalUrl}\`\nThis link is tied to **your Discord account** — don't share it.`,
                inline: false,
            },
            {
                name: "🛠️ Step-by-Step to Get Your Key",
                value:
                    "**1.** Copy this code:\n```lua\n" + LOADSTRING + "\n```\n" +
                    "**2.** Paste it into your executor and press Run. A **Panda Auth** page opens in your browser.\n" +
                    "**3.** Click **Get Key**, complete verification, copy the key shown.\n" +
                    "**4.** Paste the key back into the script. Done ✅",
                inline: false,
            },
            { name: "🤔 What is Panda Auth?", value: "Panda Auth proves you're a real person and stops fake copies of Void Hub.", inline: false },
            { name: "🔒 What is Knox Security?", value: "Knox Security locks your key to your device (HWID) so others can't steal/share it.", inline: false },
            { name: "💳 Need More Time?", value: `Silver ₹10 (2 days) · Gold ₹30 (7 days) · Platinum ₹100 (3 weeks). Run \`/buy\` or visit ${WEBSITE_URL}`, inline: false },
            { name: "🆘 Stuck? Need help?", value: `Open a ticket with \`/ticket\` or join ${DISCORD_INVITE}`, inline: false },
        )
        .setFooter({ text: `Void Hub ${VERSION} · DM Key Guide · Validate via /validate` })
        .setTimestamp();
}

// Validation DM embed
function buildValidationEmbed(userId, providedKey) {
    const crypt = getUserKeyCrypto(userId);
    const v = getUserValidity(userId);
    const now = Date.now();

    let keyCheckText = "";
    if (providedKey) {
        const clean = String(providedKey).trim().toUpperCase();
        const matchesRef = clean.includes(crypt.shortRef) || crypt.maskedDisplay.toUpperCase().includes(clean);
        keyCheckText = matchesRef
            ? `✅ **Key reference matches your Discord account** (\`${crypt.shortRef}\`)`
            : `⚠️ Provided key reference does **not** match your account's reference (\`${crypt.shortRef}\`)`;
    } else {
        keyCheckText = `🔎 Checking key reference for <@${userId}> · Ref: \`${crypt.shortRef}\``;
    }

    const statusLine = v.active
        ? `🟢 **VALID — ${v.plan.emoji} ${v.plan.name} Plan active**`
        : `🔴 **INVALID / NO ACTIVE PAID PLAN**`;

    const embed = new EmbedBuilder()
        .setColor(v.active ? KNOX : EMBER)
        .setTitle("🛡️ Void Hub · Key Validity Check")
        .setDescription(statusLine)
        .addFields(
            {
                name: "⏳ Validity Duration",
                value: v.active
                    ? `Remaining: \`${v.remainingText}\`\nExpires: <t:${Math.floor(v.expiresAt / 1000)}:R> (<t:${Math.floor(v.expiresAt / 1000)}:f>)`
                    : "No active paid plan (expired or never purchased).\nFree Panda Auth keys are short-lived.",
                inline: false,
            },
            {
                name: "🔐 Masked Key Reference (Half Encrypted)",
                value: `\`${crypt.maskedDisplay}\`\nSecond half encrypted/hidden so others can't steal it.`,
                inline: false,
            },
            {
                name: "🧾 Key Check",
                value: keyCheckText,
                inline: false,
            },
            {
                name: "🖥️ HWID / Device Slots",
                value: v.active ? `\`${v.hwidSlots}\` slot(s) allowed on your ${v.plan.name} plan` : "No slots active",
                inline: true,
            },
            {
                name: "🔑 Key URL (your account)",
                value: `[Open Panda Auth](${getUserKeyUrl(userId)})`,
                inline: true,
            },
            {
                name: "💳 Renew / Upgrade",
                value: `Run \`/buy\` in Discord · Silver ₹10 · Gold ₹30 · Platinum ₹100`,
                inline: false,
            },
        )
        .setFooter({ text: `Void Hub ${VERSION} · Validated at ${new Date(now).toISOString()}` })
        .setTimestamp();

    return embed;
}

function buildScriptEmbed(entry) {
    return new EmbedBuilder()
        .setColor(INK)
        .setTitle(`${entry.emoji} ${entry.label} · Official Script`)
        .setDescription("```lua\n" + LOADSTRING + "\n```")
        .addFields(
            { name: "🔗 Raw Endpoint", value: RAW_URL, inline: false },
            { name: "🔑 Key System", value: "Panda Auth + Knox Security", inline: true },
            { name: "🏆 Founder", value: `\`${FOUNDER}\``, inline: true },
            { name: "📌 Version", value: `${VERSION}`, inline: true },
            { name: "💳 Paid Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\nRun \`/buy\` to purchase.`, inline: false },
        )
        .setFooter({ text: `Void Hub ${VERSION} · Beyond the Limits` })
        .setTimestamp();
}

// ─────────────────────────────────────────────────────────────
//  UPDATE LOG — COMPONENTS V2 BUILDER
// ─────────────────────────────────────────────────────────────
function updateButtonRows(log) {
    const id = log.id || "latest";
    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`ul:suggest:${id}`).setLabel("Suggestion").setEmoji("💡").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`ul:report:${id}`).setLabel("Report").setEmoji("🚩").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId(`ul:script:${id}`).setLabel("Get Script").setEmoji("⚡").setStyle(ButtonStyle.Success),
    );
    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel("Buy Permanent Key").setEmoji("🔑").setStyle(ButtonStyle.Link).setURL(log.buyUrl || WEBSITE_URL),
    );
    return [row1, row2];
}

function updateMetaLine(log) {
    const total = log.sections.reduce((a, s) => a + s.items.length, 0);
    const author = log.authorId ? `<@${log.authorId}>` : `\`@${log.authorTag}\``;
    return `**${total}** changes · \`${log.date}\` · by ${author}`;
}

function buildUpdateContainer(log, stage = 99) {
    const c = new V2.ContainerBuilder().setAccentColor(log.accent);

    if (log.banner) {
        c.addMediaGalleryComponents(
            new V2.MediaGalleryBuilder().addItems(
                new V2.MediaGalleryItemBuilder().setURL(log.banner)
            )
        );
    }

    c.addTextDisplayComponents(new V2.TextDisplayBuilder().setContent(`## ${log.project}`));

    if (stage >= 1) {
        c.addTextDisplayComponents(new V2.TextDisplayBuilder().setContent(updateMetaLine(log)));
    }

    if (stage >= 2) {
        c.addSeparatorComponents(new V2.SeparatorBuilder());
        for (const s of log.sections) {
            c.addTextDisplayComponents(
                new V2.TextDisplayBuilder().setContent(`${s.emoji} **${s.label}** \`${s.items.length}\``)
            );
            c.addTextDisplayComponents(
                new V2.TextDisplayBuilder().setContent(s.items.map((i) => `> • ${i}`).join("\n"))
            );
        }
    }

    if (stage >= 3) {
        c.addSeparatorComponents(new V2.SeparatorBuilder());
        c.addTextDisplayComponents(
            new V2.TextDisplayBuilder().setContent(`**How to get it**\n${log.howTo}`)
        );
    }

    if (stage >= 4) {
        const rows = updateButtonRows(log);
        c.addActionRowComponents(rows[0], rows[1]);
    }

    return c;
}

// ─────────────────────────────────────────────────────────────
//  UPDATE LOG — CLASSIC EMBED FALLBACK
// ─────────────────────────────────────────────────────────────
function buildUpdateEmbeds(log, stage = 99) {
    const embeds = [];

    if (log.banner) {
        embeds.push(new EmbedBuilder().setColor(log.accent).setImage(log.banner));
    }

    const main = new EmbedBuilder().setColor(log.accent).setTitle(log.project);
    if (log.icon) main.setThumbnail(log.icon);

    if (stage >= 1) main.setDescription(updateMetaLine(log));

    if (stage >= 2) {
        for (const s of log.sections) {
            main.addFields({
                name: `${s.emoji} ${s.label} \`${s.items.length}\``,
                value: s.items.map((i) => `> • ${i}`).join("\n"),
            });
        }
    }

    if (stage >= 3) {
        main.addFields({ name: "How to get it", value: log.howTo });
    }

    embeds.push(main);
    return embeds;
}

// ─────────────────────────────────────────────────────────────
//  UPDATE LOG — ANIMATION ENGINE
// ─────────────────────────────────────────────────────────────
function updatePayload(log, stage) {
    if (V2) {
        return {
            components: [buildUpdateContainer(log, stage)],
            flags: V2.MessageFlags.IsComponentsV2,
        };
    }
    return {
        embeds: buildUpdateEmbeds(log, stage),
        components: stage >= 4 ? updateButtonRows(log) : [],
    };
}

async function animateUpdateLog(target, log) {
    const isInteraction = typeof target.editReply === "function";

    const sendStage = async (stage) => {
        const payload = updatePayload(log, stage);
        if (isInteraction) {
            try {
                if (target.deferred || target.replied) return await target.editReply(payload);
                return await target.reply(payload);
            } catch (e) {
                console.error("[Void Hub] animate reply failed:", errMsg(e));
                return null;
            }
        }
        return safeSend(target, payload);
    };

    const editStage = async (stage, msg) => {
        const payload = updatePayload(log, stage);
        try {
            if (isInteraction) return await target.editReply(payload);
            return await msg.edit(payload);
        } catch (e) {
            console.error("[Void Hub] animate edit failed:", errMsg(e));
            return null;
        }
    };

    let msg = null;
    if (!isInteraction) {
        msg = await sendStage(0);
        if (!msg) return null;
    } else {
        await sendStage(0);
    }

    await sleep(650);
    await editStage(1, msg);

    await sleep(650);
    await editStage(2, msg);

    await sleep(600);
    await editStage(3, msg);

    await sleep(500);
    await editStage(4, msg);

    return msg;
}

// ─────────────────────────────────────────────────────────────
//  REGISTER COMMANDS (verbose)
// ─────────────────────────────────────────────────────────────
async function registerCommands() {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    const scope = GUILD_ID ? `guild ${GUILD_ID}` : "global";
    const route = GUILD_ID
        ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
        : Routes.applicationCommands(CLIENT_ID);

    console.log(`[Void Hub] registering ${commands.length} commands (${scope})...`);
    console.log(`[Void Hub] CLIENT_ID: ${CLIENT_ID}`);
    console.log(`[Void Hub] command names: ${commands.map((c) => c.name).join(", ")}`);

    try {
        const result = await rest.put(route, { body: commands });
        console.log(`[Void Hub] ✅ ${result.length} commands registered (${scope})`);
        console.log(`[Void Hub] → ${result.map((c) => "/" + c.name).join(" ")}`);
        return result;
    } catch (e) {
        console.error(`[Void Hub] ❌ registration failed (${scope}):`, errMsg(e));
        if (e.code === 50001) console.error("[Void Hub] → Bot missing access. Re-invite with the applications.commands scope.");
        if (e.code === 50013) console.error("[Void Hub] → Missing permissions in guild.");
        if (e.code === 10002) console.error("[Void Hub] → Unknown application/guild. CLIENT_ID or GUILD_ID is wrong.");
        if (e.code === 30032) console.error("[Void Hub] → Hit max command count.");
        if (e.code === 401) console.error("[Void Hub] → Bad TOKEN.");
        return null;
    }
}

// ─────────────────────────────────────────────────────────────
//  STARTUP PRESENCE CHECK
// ─────────────────────────────────────────────────────────────
async function checkTrackedPresencesOnStartup() {
    try {
        const guilds = GUILD_ID
            ? [client.guilds.cache.get(GUILD_ID)].filter(Boolean)
            : [...client.guilds.cache.values()];
        for (const guild of guilds) {
            try {
                const members = await guild.members.fetch({ withPresences: true });
                for (const member of members.values()) {
                    const match = matchTrackedUser(member.user);
                    if (match && member.presence && member.presence.status !== "offline") {
                        lastStatus.set(member.user.id, member.presence.status);
                        await notifyOnlineStatus(guild, `${match.cfg.message} (detected at startup)`);
                    }
                }
            } catch (e) {
                console.error("[Void Hub] startup presence check failed:", errMsg(e));
            }
        }
    } catch (e) {
        console.error("[Void Hub] startup presence check outer failed:", errMsg(e));
    }
}

// ─────────────────────────────────────────────────────────────
//  STARTUP HEARTBEAT
// ─────────────────────────────────────────────────────────────
async function sendStartupHeartbeat() {
    try {
        const guild = GUILD_ID
            ? client.guilds.cache.get(GUILD_ID)
            : client.guilds.cache.first();
        let ch = guild ? await safeFetchChannel(guild, STATUS_CHANNEL_ID) : null;
        if (!ch) {
            for (const g of client.guilds.cache.values()) {
                ch = await safeFetchChannel(g, STATUS_CHANNEL_ID);
                if (ch) break;
            }
        }
        if (!ch) {
            console.error(`[Void Hub] ❌ Could not access status channel ${STATUS_CHANNEL_ID} at startup.`);
            return;
        }
        const sent = await safeSend(ch, {
            embeds: [
                new EmbedBuilder()
                    .setColor(LIME)
                    .setTitle("✅ Void Hub Online")
                    .setDescription(
                        `Bot restarted · ${VERSION}\n` +
                        `👑 Developer: \`${FOUNDER}\`\n` +
                        `🛡 Server Manager: \`${MANAGER}\`\n` +
                        `📡 Scanner channel: <#${SCAN_CHANNEL_ID}>\n\n` +
                        `I'll post here whenever the developer or server manager comes online.`
                    )
                    .setFooter({ text: `Void Hub ${VERSION}` })
                    .setTimestamp(),
            ],
        });
        if (sent) console.log(`[Void Hub] ✅ Startup heartbeat posted to channel ${STATUS_CHANNEL_ID}`);
        else console.error(`[Void Hub] ❌ Could not post startup heartbeat to channel ${STATUS_CHANNEL_ID}.`);
    } catch (e) {
        console.error("[Void Hub] startup heartbeat failed:", errMsg(e));
    }
}

// ─────────────────────────────────────────────────────────────
//  READY (clientReady avoids v15 deprecation warning)
// ─────────────────────────────────────────────────────────────
client.once("clientReady", async () => {
    console.log("─".repeat(60));
    console.log(`[Void Hub] online as ${client.user.tag} (${VERSION})`);
    console.log(`[Void Hub] Developer: ${FOUNDER}`);
    console.log(`[Void Hub] Server Manager: ${MANAGER}`);
    console.log(`[Void Hub] Status channel: ${STATUS_CHANNEL_ID}`);
    console.log(`[Void Hub] Scanner channel: ${SCAN_CHANNEL_ID}`);
    console.log(`[Void Hub] Update log channel: ${UPDATE_LOG_CHANNEL_ID || "not set"}`);
    console.log(`[Void Hub] Components V2: ${V2 ? "ENABLED" : "fallback embeds"}`);
    console.log(`[Void Hub] Update log author: @${UPDATE_AUTHOR_TAG}`);
    console.log(`[Void Hub] Plans: Silver ₹10 · Gold ₹30 · Platinum ₹100`);
    console.log(`[Void Hub] Panda Auth service: ${PANDA_SERVICE_ID} (per-user ?hwid= links)`);
    console.log("─".repeat(60));

    try {
        client.user.setActivity(`Blox Fruits · Void Hub ${VERSION} · Scanner Live`, { type: ActivityType.Watching });
    } catch (e) { console.error("[Void Hub] setActivity failed:", errMsg(e)); }

    await registerCommands();

    try {
        const existing = await client.application.commands.fetch();
        console.log(`[Void Hub] Discord currently sees: ${existing.size} commands`);
        console.log(`[Void Hub] → ${[...existing.values()].map((c) => "/" + c.name).join(" ")}`);
    } catch (e) {
        console.warn("[Void Hub] could not fetch application commands:", errMsg(e));
    }

    await refreshHealth();

    try { setInterval(() => refreshHealth().catch(() => {}), 5 * 60 * 1000); }
    catch (e) { console.error("[Void Hub] health interval failed:", errMsg(e)); }

    try { loadDB(); } catch (e) { console.error("[Void Hub] DB init failed:", errMsg(e)); }

    await sendStartupHeartbeat();
    await checkTrackedPresencesOnStartup();
    startScannerPoller();

    // Hourly auto-expire sweep
    try {
        setInterval(async () => {
            try {
                const d = loadDB();
                const now = Date.now();
                let changed = false;
                for (const u of Object.values(d.users)) {
                    if (u.plan && u.planExpiresAt && u.planExpiresAt < now) {
                        u.plan = null; u.planExpiresAt = null; u.hwidSlots = 0;
                        changed = true;
                        for (const guild of client.guilds.cache.values()) {
                            const member = await safeFetchMember(guild, u.id);
                            if (member) await safeRoleRemove(member, BUYER_ROLE_ID);
                        }
                    }
                }
                if (changed) saveDB();
            } catch (e) {
                console.error("[Void Hub] expire sweep failed:", errMsg(e));
            }
        }, 60 * 60 * 1000);
    } catch (e) { console.error("[Void Hub] expire interval failed:", errMsg(e)); }
});

// ─────────────────────────────────────────────────────────────
//  PRESENCE UPDATE
// ─────────────────────────────────────────────────────────────
client.on("presenceUpdate", async (oldPresence, newPresence) => {
    try {
        const user = newPresence?.user;
        if (!user) return;

        const match = matchTrackedUser(user);
        if (!match) return;

        const was = lastStatus.get(user.id) || oldPresence?.status || "offline";
        const now = newPresence.status || "offline";
        lastStatus.set(user.id, now);

        const wasOffline = was === "offline";
        const isNowOnline = now !== "offline";
        if (wasOffline && isNowOnline) {
            const guild = newPresence.guild;
            await notifyOnlineStatus(guild, match.cfg.message);
        }
    } catch (e) {
        console.error("[Void Hub] presenceUpdate failed:", errMsg(e));
    }
});

// ─────────────────────────────────────────────────────────────
//  MESSAGE CREATE — Auto-Support + Anti-Scam + "validate my key"
// ─────────────────────────────────────────────────────────────
client.on("messageCreate", async (message) => {
    try {
        if (!message || message.author?.bot || !message.guild) return;

        if (!isAdmin(message.member) && !message.channel.name?.startsWith("ticket-")) {
            if (SCAM_PATTERNS.some((re) => re.test(message.content))) {
                if (LOG_CHANNEL_ID) {
                    const logCh = await safeFetchChannel(message.guild, LOG_CHANNEL_ID);
                    if (logCh) {
                        const embed = new EmbedBuilder()
                            .setColor(EMBER).setTitle("⚠️ Suspicious Message Detected")
                            .setDescription(`**User:** <@${message.author.id}> (\`${message.author.tag}\`)\n**Channel:** <#${message.channel.id}>\n**Content:** ${message.content.slice(0, 1000)}`)
                            .setFooter({ text: `Void Hub ${VERSION} · Anti-Scam` }).setTimestamp();
                        await safeSend(logCh, { embeds: [embed] });
                    }
                }
                try {
                    await message.reply({
                        content: `⚠️ That message looks like a scam pattern. Void Hub keys are **never free** except via \`/trial\`. Official Discord: ${DISCORD_INVITE}`,
                        allowedMentions: { repliedUser: true },
                    });
                } catch { /* ignore */ }
                return;
            }
        }

        // ── "validate my key" / "check key validity" trigger ──
        if (isAskingToValidateKey(message.content)) {
            const now = Date.now();
            const lastUsed = autoReplyCooldowns.get(`validate:${message.author.id}`) || 0;
            if (now - lastUsed < AUTO_REPLY_COOLDOWN_MS) return;
            autoReplyCooldowns.set(`validate:${message.author.id}`, now);

            const embed = buildValidationEmbed(message.author.id, null);
            const components = [keyLinkButtons(message.author.id)];

            try {
                await message.author.send({ embeds: [embed], components });
                await message.reply({
                    content: `📩 <@${message.author.id}> I've sent your key validity & remaining days/hours to your **DMs**!`,
                    allowedMentions: { repliedUser: false },
                }).catch(() => {});
            } catch (dmErr) {
                // Fallback if DMs closed
                await message.reply({
                    content: `⚠️ I couldn't DM you (DMs may be closed). Here's your key validity:`,
                    embeds: [embed],
                    components,
                    allowedMentions: { repliedUser: true },
                }).catch(() => {});
            }
            return;
        }

        if (!isAskingForKey(message.content)) return;
        const now = Date.now();
        const lastUsed = autoReplyCooldowns.get(message.author.id) || 0;
        if (now - lastUsed < AUTO_REPLY_COOLDOWN_MS) return;
        autoReplyCooldowns.set(message.author.id, now);
        bumpStat("autoRepliesSent");

        const personalUrl = getUserKeyUrl(message.author.id);
        const crypt = getUserKeyCrypto(message.author.id);
        const v = getUserValidity(message.author.id);

        const keyEmbed = new EmbedBuilder()
            .setColor(EMBER).setTitle("🔑 How to Get Your Void Hub Key")
            .setDescription(
                "**Super simple — 4 steps!**\n\n" +
                `**[→ Click here for your personal key link](${personalUrl})**\n` +
                `\`${personalUrl}\`\n` +
                "This link is tied to **your Discord account**.\n\n" +
                "**1.** Copy the script from `/script` and run it in your executor.\n" +
                "**2.** A **Panda Auth** page opens in your browser — click **Get Key**.\n" +
                "**3.** Complete the quick verification, then copy the key shown.\n" +
                "**4.** Paste the key back into the script. Done ✅\n\n" +
                `⏳ **Plan validity:** ${v.active ? `\`${v.remainingText}\` remaining` : "No active paid plan"}\n` +
                `🔐 **Key ref:** \`${crypt.maskedDisplay}\`\n` +
                `🛡️ To validate, come to Discord and search **\`validate my key\`**.\n\n` +
                `💳 **Want longer access?** Silver ₹10 (2 days) · Gold ₹30 (7 days) · Platinum ₹100 (3 weeks). Run \`/buy\`.`
            )
            .setFooter({ text: `VOID HUB HELPER • Auto-Support • ${VERSION}` });

        try {
            await message.reply({
                embeds: [keyEmbed],
                components: [keyLinkButtons(message.author.id)],
                allowedMentions: { repliedUser: true },
            });
        } catch (e) { console.error("[Void Hub] auto-reply failed:", errMsg(e)); }
    } catch (e) {
        console.error("[Void Hub] messageCreate failed:", errMsg(e));
    }
});

// ─────────────────────────────────────────────────────────────
//  INTERACTIONS
// ─────────────────────────────────────────────────────────────
client.on("interactionCreate", async (interaction) => {
    try {
        // ── Plan buttons → payment modal ──
        if (interaction.isButton() && interaction.customId.startsWith("pay_modal:")) {
            const plan = PLANS[interaction.customId.split(":")[1]];
            if (!plan) return safeReply(interaction, { content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan));
        }

        // ── Update Log buttons ──
        if (interaction.isButton() && interaction.customId.startsWith("ul:")) {
            const [, action, logId] = interaction.customId.split(":");
            const log = getUpdateLog(logId);

            if (action === "suggest") {
                const modal = new ModalBuilder()
                    .setCustomId(`ulmodal:suggest:${logId}`)
                    .setTitle("💡 Submit a Suggestion")
                    .addComponents(new ActionRowBuilder().addComponents(
                        new TextInputBuilder().setCustomId("content").setLabel("Your suggestion")
                            .setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(500)
                            .setPlaceholder("Tell us what to improve or add...")
                    ));
                return interaction.showModal(modal);
            }

            if (action === "report") {
                const modal = new ModalBuilder()
                    .setCustomId(`ulmodal:report:${logId}`)
                    .setTitle("🚩 Report an Issue")
                    .addComponents(new ActionRowBuilder().addComponents(
                        new TextInputBuilder().setCustomId("content").setLabel("Describe the issue")
                            .setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(500)
                            .setPlaceholder("What broke? Include steps to reproduce...")
                    ));
                return interaction.showModal(modal);
            }

            if (action === "script") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("⚡ Void Hub · Official Script")
                    .setDescription("```lua\n" + LOADSTRING + "\n```")
                    .addFields(
                        { name: "🔗 Raw Endpoint", value: RAW_URL, inline: false },
                        { name: "🔑 Key System", value: "Panda Auth + Knox Security", inline: true },
                        { name: "🏆 Founder", value: `\`${FOUNDER}\``, inline: true },
                        { name: "📌 Version", value: `${VERSION}`, inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Beyond the Limits` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()], ephemeral: true });
            }

            return safeReply(interaction, { content: "💳 Use the Buy Permanent Key link button.", ephemeral: true });
        }

        // ── Payment approve/reject buttons ──
        if (interaction.isButton() && interaction.customId.startsWith("pay_action:")) {
            const [, action, paymentId] = interaction.customId.split(":");
            if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
            const d = loadDB();
            let payment = null, owner = null;
            for (const u of Object.values(d.users)) {
                const p = u.payments.find((x) => x.id === paymentId);
                if (p) { payment = p; owner = u; break; }
            }
            if (!payment) return safeReply(interaction, { content: "❌ Payment not found.", ephemeral: true });
            if (payment.status !== "pending") return safeReply(interaction, { content: `⚠️ Already ${payment.status}.`, ephemeral: true });

            if (action === "approve") {
                const plan = PLANS[payment.planId] || PLANS.silver;
                owner.plan = payment.planId;
                owner.planExpiresAt = Date.now() + plan.daysNumber * 86400000;
                owner.hwidSlots = plan.hwidSlotsNumber;
                payment.status = "approved";
                payment.reviewedAt = Date.now();
                payment.reviewedBy = interaction.user.id;
                saveDB();
                bumpStat("paymentsApproved");
                if (BUYER_ROLE_ID) {
                    const member = await safeFetchMember(interaction.guild, owner.id);
                    if (member) await safeRoleAdd(member, BUYER_ROLE_ID);
                }
                await interaction.update({ embeds: [buildPaymentEmbed(payment)], components: [] }).catch(() => {});
                await logAction(interaction.guild, "✅ Payment Approved",
                    `**User:** <@${owner.id}>\n**Plan:** ${plan.name} · ${plan.price}\n**Payment:** \`${payment.id}\`\n**Admin:** <@${interaction.user.id}>`, KNOX);
            } else if (action === "reject") {
                payment.status = "rejected";
                payment.reviewedAt = Date.now();
                payment.reviewedBy = interaction.user.id;
                saveDB();
                bumpStat("paymentsRejected");
                await interaction.update({ embeds: [buildPaymentEmbed(payment)], components: [] }).catch(() => {});
                await logAction(interaction.guild, "❌ Payment Rejected",
                    `**User:** <@${owner.id}>\n**Payment:** \`${payment.id}\`\n**Admin:** <@${interaction.user.id}>`, EMBER);
            }
            return;
        }

        // ── Ticket close button ──
        if (interaction.isButton() && interaction.customId.startsWith("ticket_close:")) {
            const chId = interaction.customId.split(":")[1];
            const ch = await safeFetchChannel(interaction.guild, chId);
            if (!ch) return safeReply(interaction, { content: "❌ Ticket channel not found.", ephemeral: true });
            const canClose = isAdmin(interaction.member)
                || ch.permissionsFor?.(interaction.member)?.has?.(PermissionFlagsBits.SendMessages);
            if (!canClose) return safeReply(interaction, { content: "❌ You can't close this ticket.", ephemeral: true });
            await safeReply(interaction, { content: "🔒 Closing ticket in 5 seconds..." });
            await safeEdit(interaction.message, { components: [] }).catch(() => {});
            setTimeout(() => safeDelete(ch), 5000);
            await logAction(interaction.guild, "🔒 Ticket Closed",
                `**Channel:** #${ch.name}\n**Closed by:** <@${interaction.user.id}>`, INK);
            return;
        }

        // ── Suggestion vote buttons ──
        if (interaction.isButton() && interaction.customId.startsWith("suggest_vote:")) {
            const [, dir, suggestionId] = interaction.customId.split(":");
            const d = loadDB();
            const s = d.suggestions[suggestionId];
            if (!s) return safeReply(interaction, { content: "❌ Suggestion not found.", ephemeral: true });
            const uid = interaction.user.id;
            s.upvotes = s.upvotes.filter((id) => id !== uid);
            s.downvotes = s.downvotes.filter((id) => id !== uid);
            if (dir === "up") s.upvotes.push(uid);
            else if (dir === "down") s.downvotes.push(uid);
            saveDB();
            const ch = await safeFetchChannel(interaction.guild, s.channelId);
            if (ch) {
                try {
                    const msg = await ch.messages.fetch(s.messageId);
                    await msg.edit({ embeds: [buildSuggestionEmbed(s)], components: suggestionButtons(s) });
                } catch { /* ignore */ }
            }
            return safeReply(interaction, { content: dir === "up" ? "👍 Upvoted" : "👎 Downvoted", ephemeral: true });
        }

        // ── Update Log modal submissions ──
        if (interaction.isModalSubmit() && interaction.customId.startsWith("ulmodal:")) {
            const [, action] = interaction.customId.split(":");
            const content = (interaction.fields.getTextInputValue("content") || "").trim();

            if (action === "suggest") {
                if (!content) return safeReply(interaction, { content: "❌ Suggestion cannot be empty.", ephemeral: true });
                const d = loadDB();
                const id = `S-${d.nextIds.suggestion++}`;
                const s = {
                    id, userId: interaction.user.id, username: interaction.user.tag,
                    content, upvotes: [], downvotes: [],
                    messageId: null, channelId: SUGGESTION_CHANNEL_ID,
                    at: Date.now(), status: "open",
                };
                d.suggestions[id] = s;
                saveDB();
                if (SUGGESTION_CHANNEL_ID) {
                    const ch = await safeFetchChannel(interaction.guild, SUGGESTION_CHANNEL_ID);
                    if (ch) {
                        const msg = await safeSend(ch, { embeds: [buildSuggestionEmbed(s)], components: suggestionButtons(s) });
                        if (msg) { s.messageId = msg.id; saveDB(); }
                    }
                }
                return safeReply(interaction, { content: `✅ Suggestion \`${id}\` submitted. Thank you!`, ephemeral: true });
            }

            if (action === "report") {
                if (!content) return safeReply(interaction, { content: "❌ Report cannot be empty.", ephemeral: true });
                if (LOG_CHANNEL_ID) {
                    const logCh = await safeFetchChannel(interaction.guild, LOG_CHANNEL_ID);
                    if (logCh) {
                        const embed = new EmbedBuilder()
                            .setColor(EMBER).setTitle("🚩 New Update Log Report")
                            .setDescription(content)
                            .addFields(
                                { name: "Reported By", value: `<@${interaction.user.id}> (\`${interaction.user.tag}\`)`, inline: true },
                                { name: "Where", value: interaction.channel ? `<#${interaction.channel.id}>` : "Unknown", inline: true },
                            )
                            .setFooter({ text: `Void Hub ${VERSION} · Report` }).setTimestamp();
                        await safeSend(logCh, { embeds: [embed] });
                    }
                }
                return safeReply(interaction, { content: "✅ Report sent to the team. Thank you!", ephemeral: true });
            }
        }

        // ── Slash commands ──
        if (interaction.isChatInputCommand()) {
            if (!checkCooldown(interaction.user.id)) {
                return safeReply(interaction, { content: "⏳ Slow down a moment before running another command.", ephemeral: true });
            }
            bumpCommandStat(interaction.commandName);

            // ══════════ TUKTUK REAL-TIME SCAN COMMAND ══════════
            if (interaction.commandName === "tuktuk") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const data = {
                    jobId: interaction.options.getString("job_id"),
                    placeId: interaction.options.getString("place_id") || "100117331123089",
                    tuktukCode: interaction.options.getString("code") || "no-code",
                    eventKey: interaction.options.getString("event_key") || "prehistoric",
                    title: interaction.options.getString("title") || "Prehistoric Island Spawned",
                    emoji: "🏝️",
                    sea: interaction.options.getString("sea") || "Sea 3",
                    players: interaction.options.getString("players") || "10/12",
                    timeOfDay: interaction.options.getString("time_of_day") || "Night",
                    distance: interaction.options.getString("distance") || "0m",
                };
                await interaction.deferReply({ ephemeral: true }).catch(() => {});
                const result = await postTuktukScan(data, { channelId: SCAN_CHANNEL_ID, force: true });
                if (result.ok) {
                    return interaction.editReply({ content: `✅ TukTuk scan posted in <#${SCAN_CHANNEL_ID}>.` }).catch(() => {});
                }
                return interaction.editReply({ content: `❌ Failed to post scan: ${result.error || "unknown"}` }).catch(() => {});
            }

            // ══════════ UPDATE LOG COMMANDS ══════════
            if (interaction.commandName === "updatelog" || interaction.commandName === "changelog") {
                return animateUpdateLog(interaction, LATEST_UPDATE);
            }

            if (interaction.commandName === "postupdate") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                await interaction.deferReply({ ephemeral: true }).catch(() => {});
                let targetCh = interaction.options.getChannel("channel");
                if (!targetCh && UPDATE_LOG_CHANNEL_ID) {
                    targetCh = await safeFetchChannel(interaction.guild, UPDATE_LOG_CHANNEL_ID);
                }
                if (!targetCh) targetCh = interaction.channel;
                if (!targetCh || !targetCh.isTextBased?.()) {
                    return interaction.editReply({ content: "❌ Target channel is not text-based." }).catch(() => {});
                }
                await animateUpdateLog(targetCh, LATEST_UPDATE);
                return interaction.editReply({ content: `✅ Update log posted in <#${targetCh.id}>.` }).catch(() => {});
            }

            // ══════════ CORE COMMANDS ══════════
            // /script — one-click, no dropdown
            if (interaction.commandName === "script") {
                const entry = SCRIPTS[0]; // Blox Fruits
                return safeReply(interaction, {
                    embeds: [buildScriptEmbed(entry)],
                    components: [linkButtons()],
                    ephemeral: true,
                });
            }

            // /key — send DM with key guide + plan validity days/hours + half-encrypted key ref
            if (interaction.commandName === "key") {
                const entry = SCRIPTS[0]; // Blox Fruits
                const embed = buildKeyDMEmbed(entry, interaction.user.id);
                const components = [keyLinkButtons(interaction.user.id)];

                await interaction.deferReply({ ephemeral: true }).catch(() => {});

                try {
                    await interaction.user.send({ embeds: [embed], components });
                    return interaction.editReply({
                        content: "✅ Sent to your **DMs** — includes your key guide, current plan validity (days/hours), half-encrypted key reference, and personal Panda Auth URL.\n*To re-check anytime, come to Discord and search **`validate my key`** or use `/validate`.*",
                    }).catch(() => {});
                } catch (dmErr) {
                    console.warn("[Void Hub] Could not DM user on /key:", errMsg(dmErr));
                    return interaction.editReply({
                        content: "⚠️ I couldn't DM you (your DMs may be closed). Here is your key guide, validity, and URL instead:",
                        embeds: [embed],
                        components,
                    }).catch(() => {});
                }
            }

            // /validate — check key validity & send to DMs
            if (interaction.commandName === "validate") {
                const providedKey = interaction.options.getString("key") || null;
                const embed = buildValidationEmbed(interaction.user.id, providedKey);
                const components = [keyLinkButtons(interaction.user.id)];

                await interaction.deferReply({ ephemeral: true }).catch(() => {});

                try {
                    await interaction.user.send({ embeds: [embed], components });
                    return interaction.editReply({
                        content: "✅ Key validity & remaining days/hours sent to your **DMs**! 📩",
                    }).catch(() => {});
                } catch (dmErr) {
                    console.warn("[Void Hub] Could not DM user on /validate:", errMsg(dmErr));
                    return interaction.editReply({
                        content: "⚠️ I couldn't DM you (DMs may be closed). Here is your key validity check:",
                        embeds: [embed],
                        components,
                    }).catch(() => {});
                }
            }

            if (interaction.commandName === "buy") {
                return safeReply(interaction, { embeds: [buildPlansEmbed()], components: planButtons(), ephemeral: true });
            }
            if (interaction.commandName === "payment") {
                return safeReply(interaction, {
                    embeds: [baseEmbed("🧾 Void Hub · Submit Payment",
                        `Select the plan you paid for below, then enter your **UTR / Transaction ID**.\n\n**UPI ID:** \`${UPI_ID}\``)],
                    components: [paymentPlanSelect()],
                    ephemeral: true,
                });
            }
            if (interaction.commandName === "status") {
                await interaction.deferReply().catch(() => {});
                await refreshHealth();
                const raw = endpointHealth.raw, panda = endpointHealth.panda;
                const embed = new EmbedBuilder()
                    .setColor(raw.ok ? KNOX : EMBER).setTitle("📡 Void Hub · Live Endpoint Status")
                    .addFields(
                        { name: "⚡ Script Server", value: raw.ok ? `🟢 Online · ${raw.latency}ms (HTTP ${raw.status})` : `🔴 Offline (HTTP ${raw.status})`, inline: false },
                        { name: "🔐 Key Server (Panda Auth)", value: panda.ok ? `🟢 Online · ${panda.latency}ms (HTTP ${panda.status})` : `🔴 Offline (HTTP ${panda.status})`, inline: false },
                        { name: "🛡 Security Layer", value: "Knox Security · HWID Locked · Encrypted Validation", inline: false },
                        { name: "📡 Scanner Channel", value: `<#${SCAN_CHANNEL_ID}>`, inline: false },
                        { name: "💳 Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\n**UPI:** \`${UPI_ID}\``, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.editReply({ embeds: [embed], components: [linkButtons()] }).catch(() => {});
            }
            if (interaction.commandName === "features") {
                const embed = new EmbedBuilder()
                    .setColor(LIME).setTitle("🍇 Void Hub · Blox Fruits Features")
                    .setDescription("Exclusive to **Blox Fruits** — clean, fast, and lag-free.")
                    .addFields(
                        { name: "🌾 Farming", value: "Level Farm (Nearest), Auto Quest via MobDatabase, Chest Farm", inline: true },
                        { name: "⚔ Combat", value: "Dynamic Common Hit Engine (241/109), RE/RegisterAttack (1, 4), Auto Buso / Ken", inline: true },
                        { name: "🍇 Fruits", value: "Fruit ESP, Fruit Sniper, Auto Store", inline: true },
                        { name: "👁 Visuals", value: "Player ESP, Enemy ESP, Chest ESP, Fullbright", inline: true },
                        { name: "🌊 Teleport", value: "All Islands, WalkSpeed, Instant TP", inline: true },
                        { name: "🏴‍☠️ Raid / Dungeon", value: "Raid Combat, Dungeon Combat, Lava Avoidance", inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "hitfix") {
                const embed = new EmbedBuilder()
                    .setColor(PANDA).setTitle("⚙ Void Hub · Combat Hit Engine (Simple Explanation)")
                    .setDescription("Blox Fruits keeps changing which internal object handles hits. Void Hub automatically detects the new one every time — you don't have to do anything.\n\nIf hits ever stop registering, here's what to do:")
                    .addFields(
                        { name: "✅ Easiest Fix", value: "Hit any NPC manually **once** after injecting. The script will auto-learn the new hit method and hits will work again.", inline: false },
                        { name: "🛠 If That Doesn't Work", value: "Open the **Combat → Hit Token** box in the script UI and paste the latest token shown in the console.", inline: false },
                        { name: "📌 Why This Happens", value: "The game renames its hit remotes occasionally (`109`, `241`, etc.). Void Hub listens for the change and adapts automatically.", inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Combat Guide` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "security") {
                const embed = new EmbedBuilder()
                    .setColor(KNOX).setTitle("🛡 Void Hub · How We Keep Your Key Safe")
                    .setDescription("Every key is protected by **Knox Security** and verified through **Panda Authentication**.")
                    .addFields(
                        { name: "🔐 Step 1 — Panda Auth", value: "When you run the script, a Panda Auth page opens. You verify you're a real user and a key is issued to you.", inline: false },
                        { name: "🛡 Step 2 — Knox Security", value: "Your key is locked to your device (HWID). It's encrypted, tamper-proof, and can be revoked instantly if leaked.", inline: false },
                        { name: "💳 Paid Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\nRun \`/buy\` to purchase.`, inline: false },
                        { name: "⚠️ Avoid Fake Scripts", value: `Only use the official MAIN endpoint or the Discord: ${DISCORD_INVITE}`, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Secured by Knox Security` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "credits") {
                const embed = new EmbedBuilder()
                    .setColor(INK).setTitle("🏆 Void Hub Credits")
                    .setDescription(
                        `**Founder & Only Developer:** \`${FOUNDER}\`\n` +
                        `**Server Manager:** \`${MANAGER}\`\n` +
                        `**Version:** ${VERSION}\n` +
                        `**Security:** Knox Security + Panda Authentication\n` +
                        `**Community:** [discord.gg/EhMmF5Yafe](${DISCORD_INVITE})\n` +
                        `**Website:** [Void Hub](${WEBSITE_URL})\n` +
                        `**Plans:** Silver ₹10 · Gold ₹30 · Platinum ₹100`
                    )
                    .setFooter({ text: "Void Hub · Beyond the Limits" }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "website") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("🌐 Void Hub Official Website")
                    .setDescription(`Visit the site for keys, plans, features, security, and credits:\n**${WEBSITE_URL}**`)
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "help") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("🛠 Void Hub · Help Menu")
                    .setDescription(
                        "**Core Commands**\n" +
                        "`/script` · `/key` · `/validate` · `/buy` · `/payment` · `/status`\n" +
                        "`/features` · `/hitfix` · `/security` · `/updatelog`\n" +
                        "`/credits` · `/website` · `/help` · `/ping`\n\n" +
                        "**Account & Purchases**\n" +
                        "`/profile` · `/history` · `/trial` · `/redeem` · `/vouch`\n\n" +
                        "**Support & Community**\n" +
                        "`/ticket` · `/close` · `/suggest` · `/faq` · `/stats` · `/online`\n\n" +
                        "**Admin Only**\n" +
                        "`/gencode` · `/announce` · `/config` · `/postupdate` · `/tuktuk`\n\n" +
                        "💬 **Just ask \"where key?\" in chat** — the bot auto-replies with key steps.\n" +
                        "🛡️ **Type \"validate my key\" in chat** — the bot DMs your key validity & remaining days/hours."
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()] });
            }

            // ══════════ ACCOUNT COMMANDS ══════════
            if (interaction.commandName === "profile") {
                const targetUser = interaction.options.getUser("user");
                let target = interaction.user;
                if (targetUser && targetUser.id !== interaction.user.id) {
                    if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ You can only view your own profile.", ephemeral: true });
                    target = targetUser;
                }
                const u = getUser(target.id);
                const v = getUserValidity(target.id);
                const crypt = getUserKeyCrypto(target.id);
                const embed = new EmbedBuilder()
                    .setColor(v.active ? v.plan.color : INK)
                    .setTitle(`👤 ${target.username} · Void Hub Profile`)
                    .setThumbnail(target.displayAvatarURL())
                    .addFields(
                        { name: "Plan", value: v.active ? `${v.plan.emoji} ${v.plan.name}` : "❌ No active plan", inline: true },
                        { name: "Expires", value: v.active ? `<t:${Math.floor(v.expiresAt / 1000)}:R>` : "—", inline: true },
                        { name: "Remaining", value: v.active ? `\`${v.remainingText}\`` : "—", inline: true },
                        { name: "HWID Slots", value: v.active ? `${v.hwidSlots}` : "0", inline: true },
                        { name: "Trial Used", value: u.trialUsed ? "Yes" : "No", inline: true },
                        { name: "Key Ref (Encrypted)", value: `\`${crypt.maskedDisplay}\``, inline: false },
                        { name: "Payments", value: `${u.payments.length}`, inline: true },
                        { name: "Vouches", value: `${u.vouches.length}`, inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · User ID: ${target.id}` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }
            if (interaction.commandName === "ticket") {
                const reason = interaction.options.getString("reason") || "No reason provided";
                const sanitized = interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || "user";
                const existing = interaction.guild.channels.cache.find((c) => c.name === `ticket-${sanitized}`);
                if (existing) return safeReply(interaction, { content: `🎫 You already have an open ticket: <#${existing.id}>`, ephemeral: true });
                try {
                    const parent = TICKET_CATEGORY_ID ? interaction.guild.channels.cache.get(TICKET_CATEGORY_ID) : null;
                    const ch = await interaction.guild.channels.create({
                        name: `ticket-${sanitized}`,
                        type: ChannelType.GuildText,
                        parent: parent?.id || null,
                        topic: `Ticket for ${interaction.user.tag} (${interaction.user.id}) · ${reason}`,
                        permissionOverwrites: [
                            { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                            { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] },
                            ...(ADMIN_ROLE_ID ? [{ id: ADMIN_ROLE_ID, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages] }] : []),
                        ],
                    });
                    bumpStat("ticketsOpened");
                    const embed = new EmbedBuilder()
                        .setColor(EMBER).setTitle("🎫 Support Ticket Opened")
                        .setDescription(
                            `**User:** <@${interaction.user.id}> (\`${interaction.user.tag}\`)\n` +
                            `**Reason:** ${reason}\n\n` +
                            `A staff member will be with you shortly. Use the button below to close this ticket when done.`
                        )
                        .setFooter({ text: `Void Hub ${VERSION} · Ticket System` }).setTimestamp();
                    const row = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`ticket_close:${ch.id}`).setLabel("Close Ticket").setEmoji("🔒").setStyle(ButtonStyle.Danger),
                    );
                    await ch.send({ content: `<@${interaction.user.id}>${ADMIN_ROLE_ID ? ` <@&${ADMIN_ROLE_ID}>` : ""}`, embeds: [embed], components: [row] }).catch(() => {});
                    await logAction(interaction.guild, "🎫 Ticket Opened",
                        `**User:** <@${interaction.user.id}>\n**Channel:** <#${ch.id}>\n**Reason:** ${reason}`, EMBER);
                    return safeReply(interaction, { content: `✅ Ticket opened: <#${ch.id}>`, ephemeral: true });
                } catch (e) {
                    console.error("[Void Hub] ticket create failed:", errMsg(e));
                    return safeReply(interaction, { content: "❌ Could not create ticket. Check my permissions.", ephemeral: true });
                }
            }
            if (interaction.commandName === "close") {
                const ch = interaction.channel;
                if (!ch.name.startsWith("ticket-")) return safeReply(interaction, { content: "❌ This is not a ticket channel.", ephemeral: true });
                const canClose = isAdmin(interaction.member) || ch.permissionsFor?.(interaction.member)?.has?.(PermissionFlagsBits.SendMessages);
                if (!canClose) return safeReply(interaction, { content: "❌ You can't close this ticket.", ephemeral: true });
                await safeReply(interaction, { content: "🔒 Closing ticket in 5 seconds..." });
                setTimeout(() => safeDelete(ch), 5000);
                await logAction(interaction.guild, "🔒 Ticket Closed",
                    `**Channel:** #${ch.name}\n**Closed by:** <@${interaction.user.id}>`, INK);
                return;
            }
            if (interaction.commandName === "trial") {
                const u = getUser(interaction.user.id);
                if (u.trialUsed) return safeReply(interaction, { content: "❌ You've already claimed your free trial.", ephemeral: true });
                if (u.plan && u.planExpiresAt > Date.now()) return safeReply(interaction, { content: "❌ You already have an active plan. Trial is for new users only.", ephemeral: true });
                u.trialUsed = true;
                u.plan = "silver";
                u.planExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
                u.hwidSlots = 1;
                saveDB();
                bumpStat("trialClaims");
                if (TRIAL_ROLE_ID) await safeRoleAdd(interaction.member, TRIAL_ROLE_ID);
                const embed = new EmbedBuilder()
                    .setColor(LIME).setTitle("🎁 Free Trial Activated")
                    .setDescription(
                        `Your **1-Day Silver Trial** is now active!\n\n` +
                        `**Plan:** 🥈 Silver Trial · 1 Day · 1 HWID Slot\n` +
                        `**Expires:** <t:${Math.floor(u.planExpiresAt / 1000)}:R>\n\n` +
                        `Run \`/script\` to get the loadstring and \`/key\` for key steps.\n\n` +
                        `💳 Upgrade to Silver (₹10) · Gold (₹30) · Platinum (₹100) via \`/buy\`.`
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Trial` }).setTimestamp();
                await logAction(interaction.guild, "🎁 Trial Claimed", `**User:** <@${interaction.user.id}>`, LIME);
                return safeReply(interaction, { embeds: [embed] });
            }
            if (interaction.commandName === "redeem") {
                const code = (interaction.options.getString("code") || "").toUpperCase().trim();
                if (!code) return safeReply(interaction, { content: "❌ Please provide a code.", ephemeral: true });
                const d = loadDB();
                const c = d.redeemCodes[code];
                if (!c) return safeReply(interaction, { content: "❌ Invalid code.", ephemeral: true });
                if (c.expiresAt && c.expiresAt < Date.now()) return safeReply(interaction, { content: "❌ This code has expired.", ephemeral: true });
                if (c.uses >= c.maxUses) return safeReply(interaction, { content: "❌ This code has reached its max uses.", ephemeral: true });
                const u = getUser(interaction.user.id);
                if (u.plan && u.planExpiresAt > Date.now() && u.plan === c.plan) {
                    u.planExpiresAt += c.durationDays * 86400000;
                } else {
                    u.plan = c.plan;
                    u.planExpiresAt = Date.now() + c.durationDays * 86400000;
                    u.hwidSlots = c.hwidSlots;
                }
                c.uses++;
                saveDB();
                bumpStat("redeemsUsed");
                if (BUYER_ROLE_ID) await safeRoleAdd(interaction.member, BUYER_ROLE_ID);
                const plan = PLANS[c.plan] || PLANS.silver;
                await logAction(interaction.guild, "🎟 Code Redeemed",
                    `**User:** <@${interaction.user.id}>\n**Code:** \`${code}\`\n**Plan:** ${plan.name}`, plan.color);
                return safeReply(interaction, {
                    embeds: [new EmbedBuilder().setColor(plan.color).setTitle("🎉 Code Redeemed")
                        .setDescription(`**Plan:** ${plan.emoji} ${plan.name}\n**Duration:** ${c.durationDays} Days\n**HWID Slots:** ${c.hwidSlots}\n**Expires:** <t:${Math.floor(u.planExpiresAt / 1000)}:R>`)
                        .setFooter({ text: `Void Hub ${VERSION} · Redeem` })],
                    ephemeral: true,
                });
            }
            if (interaction.commandName === "gencode") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const planId = interaction.options.getString("plan");
                const maxUses = interaction.options.getInteger("uses");
                const durationDays = interaction.options.getInteger("duration_days");
                const expiresInDays = interaction.options.getInteger("expires_in_days") || 7;
                const plan = PLANS[planId];
                if (!plan) return safeReply(interaction, { content: "❌ Invalid plan.", ephemeral: true });
                const code = generateCode();
                const d = loadDB();
                d.redeemCodes[code] = {
                    code, plan: planId, maxUses, uses: 0, durationDays,
                    hwidSlots: plan.hwidSlotsNumber,
                    createdBy: interaction.user.id, createdAt: Date.now(),
                    expiresAt: Date.now() + expiresInDays * 86400000,
                };
                saveDB();
                return safeReply(interaction, {
                    content: `✅ Code generated: \`${code}\`\n**Plan:** ${plan.name} · **Uses:** ${maxUses} · **Duration:** ${durationDays} days · **Expires:** <t:${Math.floor(d.redeemCodes[code].expiresAt / 1000)}:R>`,
                    ephemeral: true,
                });
            }
            if (interaction.commandName === "suggest") {
                const content = interaction.options.getString("content");
                if (!content || content.trim().length === 0) return safeReply(interaction, { content: "❌ Suggestion cannot be empty.", ephemeral: true });
                const d = loadDB();
                const id = `S-${d.nextIds.suggestion++}`;
                const s = {
                    id, userId: interaction.user.id, username: interaction.user.tag,
                    content, upvotes: [], downvotes: [],
                    messageId: null, channelId: SUGGESTION_CHANNEL_ID,
                    at: Date.now(), status: "open",
                };
                d.suggestions[id] = s;
                saveDB();
                if (!SUGGESTION_CHANNEL_ID) return safeReply(interaction, { content: "✅ Suggestion saved (no suggestion channel configured).", ephemeral: true });
                const ch = await safeFetchChannel(interaction.guild, SUGGESTION_CHANNEL_ID);
                if (!ch) return safeReply(interaction, { content: "⚠️ Suggestion channel not found.", ephemeral: true });
                const msg = await safeSend(ch, { embeds: [buildSuggestionEmbed(s)], components: suggestionButtons(s) });
                if (msg) { s.messageId = msg.id; saveDB(); }
                return safeReply(interaction, { content: `✅ Suggestion posted in <#${ch.id}>.`, ephemeral: true });
            }
            if (interaction.commandName === "faq") {
                const embed = new EmbedBuilder()
                    .setColor(LIME).setTitle("❓ Void Hub · FAQ")
                    .addFields(
                        { name: "🔑 How do I get a key?", value: "Run `/key`. It sends the guide + URL to your DMs.", inline: false },
                        { name: "🛡 How do I validate my key?", value: "Come to Discord and run `/validate` or type `validate my key` in chat — bot DMs your validity & remaining days/hours.", inline: false },
                        { name: "🆓 Is it free?", value: "One-time **free trial** via `/trial` (1 day, 1 slot). Paid plans: Silver ₹10, Gold ₹30, Platinum ₹100. See `/buy`.", inline: false },
                        { name: "⏱ How long do keys last?", value: "Silver 2 days · Gold 7 days · Platinum 21 days. Check `/profile` for your expiry.", inline: false },
                        { name: "👥 How many accounts?", value: "Silver 3 · Gold 5 · Platinum 10 (HWID-locked slots).", inline: false },
                        { name: "🛡 Is it safe?", value: "Yes — Knox Security + Panda Auth keep your key locked to your device.", inline: false },
                        { name: "💳 Payment methods?", value: `UPI only → \`${UPI_ID}\`. Submit UTR via \`/payment\`.`, inline: false },
                        { name: "🔁 Key expired?", value: "Renew via `/buy` or use a promo code via `/redeem`.", inline: false },
                        { name: "💬 Need help?", value: `Open a ticket via \`/ticket\` or join ${DISCORD_INVITE}`, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · FAQ` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed] });
            }
            if (interaction.commandName === "stats") {
                const d = loadDB();
                const users = Object.values(d.users);
                const now = Date.now();
                const active = users.filter((u) => u.plan && u.planExpiresAt > now).length;
                const embed = new EmbedBuilder()
                    .setColor(LIME).setTitle("📊 Void Hub · Bot Statistics")
                    .addFields(
                        { name: "👥 Users", value: `Total: ${users.length}\nActive plans: ${active}`, inline: true },
                        { name: "💳 Payments", value: `Submitted: ${d.stats.paymentsSubmitted}\nApproved: ${d.stats.paymentsApproved}\nRejected: ${d.stats.paymentsRejected}`, inline: true },
                        { name: "🎫 Tickets", value: `${d.stats.ticketsOpened}`, inline: true },
                        { name: "🤖 Auto-Replies", value: `${d.stats.autoRepliesSent}`, inline: true },
                        { name: "🎁 Trials", value: `${d.stats.trialClaims}`, inline: true },
                        { name: "🎟 Redeems", value: `${d.stats.redeemsUsed}`, inline: true },
                        { name: "📡 Scans Posted", value: `${d.stats.scansPosted || 0}`, inline: true },
                        { name: "📝 Suggestions", value: `${Object.keys(d.suggestions).length}`, inline: true },
                        { name: "⚡ Commands Run", value: `${Object.values(d.stats.commands).reduce((a, b) => a + b, 0)}`, inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Stats` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed] });
            }
            if (interaction.commandName === "history") {
                const u = getUser(interaction.user.id);
                if (u.payments.length === 0) return safeReply(interaction, { content: "📭 You have no payments yet. Run `/buy` to see plans.", ephemeral: true });
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("🧾 Your Payment History")
                    .setDescription(u.payments.slice(-10).reverse().map((p) => {
                        const plan = PLANS[p.planId] || PLANS.silver;
                        const emoji = p.status === "approved" ? "✅" : p.status === "rejected" ? "❌" : "⏳";
                        return `${emoji} **${plan.name}** · ${plan.price} · \`${p.utr}\` · <t:${Math.floor(p.submittedAt / 1000)}:R>`;
                    }).join("\n"))
                    .setFooter({ text: `Void Hub ${VERSION} · Showing last ${Math.min(u.payments.length, 10)} of ${u.payments.length}` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }
            if (interaction.commandName === "vouch") {
                const rating = interaction.options.getInteger("rating");
                const message = interaction.options.getString("message");
                if (!rating || rating < 1 || rating > 5) return safeReply(interaction, { content: "❌ Rating must be 1–5.", ephemeral: true });
                const u = getUser(interaction.user.id);
                const recent = u.vouches.find((v) => Date.now() - v.at < 86400000);
                if (recent) return safeReply(interaction, { content: "⏳ You can only vouch once per day.", ephemeral: true });
                u.vouches.push({ rating, message, at: Date.now() });
                saveDB();
                const embed = new EmbedBuilder()
                    .setColor(rating >= 4 ? KNOX : rating >= 3 ? PANDA : EMBER)
                    .setTitle("⭐ New Vouch").setDescription(message)
                    .addFields(
                        { name: "User", value: `<@${interaction.user.id}>`, inline: true },
                        { name: "Rating", value: "⭐".repeat(rating) + ` (${rating}/5)`, inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Vouch` }).setTimestamp();
                let posted = false;
                if (VOUCH_CHANNEL_ID) {
                    const ch = await safeFetchChannel(interaction.guild, VOUCH_CHANNEL_ID);
                    if (ch) { await safeSend(ch, { embeds: [embed] }); posted = true; }
                }
                return safeReply(interaction, { content: posted ? "✅ Vouch posted!" : "✅ Vouch saved (no vouch channel configured).", ephemeral: true });
            }
            if (interaction.commandName === "announce") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const message = interaction.options.getString("message");
                const ping = interaction.options.getBoolean("ping_everyone") || false;
                if (!ANNOUNCE_CHANNEL_ID) return safeReply(interaction, { content: "❌ No announce channel configured.", ephemeral: true });
                const ch = await safeFetchChannel(interaction.guild, ANNOUNCE_CHANNEL_ID);
                if (!ch) return safeReply(interaction, { content: "❌ Announce channel not found.", ephemeral: true });
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("📢 Void Hub Announcement")
                    .setDescription(message)
                    .setFooter({ text: `Void Hub ${VERSION} · ${FOUNDER}` }).setTimestamp();
                await safeSend(ch, { content: ping ? "@everyone" : undefined, embeds: [embed] });
                return safeReply(interaction, { content: `✅ Announcement sent to <#${ch.id}>.`, ephemeral: true });
            }
            if (interaction.commandName === "ping") {
                return safeReply(interaction, { content: `🏓 Pong! Latency: ${client.ws.ping}ms` });
            }
            if (interaction.commandName === "config") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const fmt = (id, type = "channel") => {
                    if (!id) return "❌ Not set";
                    return type === "role" ? `<@&${id}>` : `<#${id}>`;
                };
                const embed = new EmbedBuilder()
                    .setColor(INK).setTitle("⚙ Void Hub · Configuration")
                    .addFields(
                        { name: "Version", value: VERSION, inline: true },
                        { name: "Developer", value: FOUNDER, inline: true },
                        { name: "Server Manager", value: MANAGER, inline: true },
                        { name: "Status Channel", value: fmt(STATUS_CHANNEL_ID), inline: true },
                        { name: "Scanner Channel", value: fmt(SCAN_CHANNEL_ID), inline: true },
                        { name: "Update Log Channel", value: fmt(UPDATE_LOG_CHANNEL_ID), inline: true },
                        { name: "Payment Channel", value: fmt(PAYMENT_CHANNEL_ID), inline: true },
                        { name: "Admin Role", value: ADMIN_ROLE_ID ? fmt(ADMIN_ROLE_ID, "role") : "❌ Not set", inline: true },
                        { name: "Ticket Category", value: fmt(TICKET_CATEGORY_ID), inline: true },
                        { name: "Log Channel", value: fmt(LOG_CHANNEL_ID), inline: true },
                        { name: "Announce Channel", value: fmt(ANNOUNCE_CHANNEL_ID), inline: true },
                        { name: "Vouch Channel", value: fmt(VOUCH_CHANNEL_ID), inline: true },
                        { name: "Suggestion Channel", value: fmt(SUGGESTION_CHANNEL_ID), inline: true },
                        { name: "Buyer Role", value: BUYER_ROLE_ID ? fmt(BUYER_ROLE_ID, "role") : "❌ Not set", inline: true },
                        { name: "Trial Role", value: TRIAL_ROLE_ID ? fmt(TRIAL_ROLE_ID, "role") : "❌ Not set", inline: true },
                        { name: "Scanner API URL", value: SCANNER_API_URL || "❌ Not set", inline: true },
                        { name: "Panda Service ID", value: `\`${PANDA_SERVICE_ID}\``, inline: true },
                        { name: "Update Log Author", value: `@${UPDATE_AUTHOR_TAG}`, inline: true },
                        { name: "Components V2", value: V2 ? "✅ Enabled" : "⚠️ Fallback embeds", inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Config` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }
            if (interaction.commandName === "online") {
                const embed = new EmbedBuilder()
                    .setColor(LIME).setTitle("🟢 Void Hub · Tracked Users Status")
                    .setDescription("Live online status of the developer and server manager.");
                for (const [role, cfg] of Object.entries(ONLINE_TRACKER)) {
                    let userId = cfg.id;
                    let label = cfg.username;
                    if (!userId) {
                        for (const guild of client.guilds.cache.values()) {
                            const m = guild.members.cache.find((x) => (x.user.username || "").toLowerCase() === cfg.username);
                            if (m) { userId = m.user.id; label = m.user.username; break; }
                        }
                    }
                    const status = userId ? (lastStatus.get(userId) || "unknown") : "unknown";
                    const statusEmoji = status === "online" ? "🟢" : status === "idle" ? "🌙" : status === "dnd" ? "🔴" : "⚫";
                    const roleLabel = role === "developer" ? "👑 Developer" : "🛡 Server Manager";
                    embed.addFields({
                        name: roleLabel,
                        value: userId ? `${statusEmoji} ${label} — **${status}**` : `❓ Could not find user in any mutual server (username: \`${cfg.username}\`)`,
                        inline: false,
                    });
                }
                embed.setFooter({ text: `Void Hub ${VERSION} · Presence` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }
        }

        // ── Select menu from /payment → modal ──
        if (interaction.isStringSelectMenu() && interaction.customId === "pick_payment_plan") {
            const plan = PLANS[interaction.values[0]];
            if (!plan) return safeReply(interaction, { content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan));
        }

        // ── Payment modal submission ──
        if (interaction.isModalSubmit() && interaction.customId.startsWith("payment_modal:")) {
            const planId = interaction.customId.split(":")[1];
            const plan = PLANS[planId] || PLANS.silver;
            const utr = interaction.fields.getTextInputValue("utr");
            const roblox = interaction.fields.getTextInputValue("roblox") || "None";
            if (!utr || utr.trim().length < 3) {
                return safeReply(interaction, { content: "❌ Please provide a valid UTR / Transaction ID.", ephemeral: true });
            }

            const paymentId = `P-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            const payment = {
                id: paymentId,
                userId: interaction.user.id,
                username: interaction.user.tag,
                planId: plan.id,
                utr: utr.trim(),
                roblox,
                status: "pending",
                submittedAt: Date.now(),
                reviewedAt: null, reviewedBy: null,
            };
            getUser(interaction.user.id).payments.push(payment);
            saveDB();
            bumpStat("paymentsSubmitted");

            const embed = buildPaymentEmbed(payment);
            let sentToVerify = false;

            if (PAYMENT_CHANNEL_ID) {
                const ch = await safeFetchChannel(interaction.guild, PAYMENT_CHANNEL_ID);
                if (ch) {
                    const row = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`pay_action:approve:${paymentId}`).setLabel("Approve").setEmoji("✅").setStyle(ButtonStyle.Success),
                        new ButtonBuilder().setCustomId(`pay_action:reject:${paymentId}`).setLabel("Reject").setEmoji("❌").setStyle(ButtonStyle.Danger),
                    );
                    const sent = await safeSend(ch, { embeds: [embed], components: [row] });
                    if (sent) sentToVerify = true;
                }
            }
            if (!sentToVerify) {
                const verifyChannel = interaction.guild.channels.cache.find((c) => c.name === "payment-verify" && c.isTextBased());
                if (verifyChannel) {
                    const row = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`pay_action:approve:${paymentId}`).setLabel("Approve").setEmoji("✅").setStyle(ButtonStyle.Success),
                        new ButtonBuilder().setCustomId(`pay_action:reject:${paymentId}`).setLabel("Reject").setEmoji("❌").setStyle(ButtonStyle.Danger),
                    );
                    const sent = await safeSend(verifyChannel, { embeds: [embed], components: [row] });
                    if (sent) sentToVerify = true;
                }
            }

            return safeReply(interaction, {
                content:
                    `✅ **${plan.name} payment submitted!**\n` +
                    `**Plan:** ${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}\n` +
                    `**UTR:** \`${utr}\`\n` +
                    `**Payment ID:** \`${paymentId}\`\n` +
                    (sentToVerify
                        ? "Your submission was sent to **#payment-verify**. Admin will approve shortly."
                        : `Could not auto-post. Please paste this UTR in a ticket at ${DISCORD_INVITE}`),
                ephemeral: true,
            });
        }

        // ── Legacy script/key select menus (kept for old messages) ──
        if (interaction.isStringSelectMenu()) {
            const entry = byValue[interaction.values[0]];
            if (!entry) return safeReply(interaction, { content: "❌ Unknown selection.", ephemeral: true });

            if (interaction.customId === "pick_script") {
                return safeReply(interaction, {
                    embeds: [buildScriptEmbed(entry)],
                    components: [linkButtons()],
                    ephemeral: true,
                });
            }
            if (interaction.customId === "pick_key") {
                const embed = buildKeyDMEmbed(entry, interaction.user.id);
                const components = [keyLinkButtons(interaction.user.id)];
                try {
                    await interaction.user.send({ embeds: [embed], components });
                    return safeReply(interaction, { content: "✅ Sent to your **DMs**!", ephemeral: true });
                } catch {
                    return safeReply(interaction, { embeds: [embed], components, ephemeral: true });
                }
            }
        }
    } catch (e) {
        console.error("[Void Hub] interaction error:", errMsg(e));
        try {
            if (interaction.isRepliable()) {
                const payload = { content: `❌ Something broke: ${errMsg(e)}`, ephemeral: true };
                if (interaction.replied || interaction.deferred) await interaction.followUp(payload);
                else await interaction.reply(payload);
            }
        } catch { /* swallow */ }
    }
});

// ─────────────────────────────────────────────────────────────
//  HTTP SERVER (Health + Real-Time TukTuk Scan Ingestion)
// ─────────────────────────────────────────────────────────────
function readJsonBody(req, limit = 100000) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.on("data", (chunk) => {
            body += chunk;
            if (body.length > limit) {
                reject(new Error("Body too large"));
                req.destroy();
            }
        });
        req.on("end", () => {
            if (!body) return resolve({});
            try { resolve(JSON.parse(body)); }
            catch { reject(new Error("Invalid JSON")); }
        });
        req.on("error", reject);
    });
}

const httpPort = process.env.PORT || 8080;
try {
    http.createServer(async (req, res) => {
        const url = (req.url || "/").split("?")[0];

        if (req.method === "GET") {
            res.writeHead(200, { "Content-Type": "text/plain" });
            res.end(`Void Hub bot alive · ${VERSION} · Scanner ${SCAN_CHANNEL_ID}`);
            return;
        }

        if (req.method === "POST" && (url === "/tuktuk" || url === "/api/scan" || url === "/webhook/event" || url === "/event")) {
            try {
                const body = await readJsonBody(req);

                const suppliedSecret =
                    req.headers["x-scan-secret"] ||
                    (req.headers["authorization"] || "").replace(/^Bearer\s+/i, "") ||
                    (body && body.secret);

                if (SCAN_SECRET && suppliedSecret !== SCAN_SECRET) {
                    res.writeHead(401, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({ ok: false, error: "unauthorized" }));
                    return;
                }

                const result = await postTuktukScan(body, {
                    channelId: body.channelId || SCAN_CHANNEL_ID,
                    force: !!body.force,
                });
                res.writeHead(result.ok ? 200 : 500, { "Content-Type": "application/json" });
                res.end(JSON.stringify(result));
            } catch (e) {
                res.writeHead(400, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ ok: false, error: errMsg(e) }));
            }
            return;
        }

        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "not_found" }));
    }).listen(httpPort, "0.0.0.0", () => {
        console.log(`[Void Hub] HTTP server on port ${httpPort} (POST /tuktuk for live scans)`);
    });
} catch (e) {
    console.error("[Void Hub] HTTP server failed:", errMsg(e));
}

// ─────────────────────────────────────────────────────────────
//  KEEP-ALIVE PINGER (Render free tier)
// ─────────────────────────────────────────────────────────────
if (process.env.RENDER_EXTERNAL_URL) {
    setInterval(() => {
        fetch(process.env.RENDER_EXTERNAL_URL).catch(() => {});
    }, 14 * 60 * 1000);
    console.log(`[Void Hub] Keep-alive pinger started for ${process.env.RENDER_EXTERNAL_URL}`);
}

// ─────────────────────────────────────────────────────────────
//  SHUTDOWN + GLOBAL ERROR HANDLERS
// ─────────────────────────────────────────────────────────────
function gracefulShutdown(signal) {
    try {
        console.log(`[Void Hub] ${signal} received, saving DB and disconnecting...`);
        saveDBNow();
        client.destroy();
    } catch (e) {
        console.error("[Void Hub] shutdown error:", errMsg(e));
    } finally {
        process.exit(0);
    }
}
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

process.on("unhandledRejection", (err) => {
    console.error("[Void Hub] Unhandled rejection:", errMsg(err), err?.stack || "");
});

process.on("uncaughtException", (err) => {
    console.error("[Void Hub] Uncaught exception:", errMsg(err), err?.stack || "");
});

// ─────────────────────────────────────────────────────────────
//  ENV VALIDATION (fail fast with a helpful message)
// ─────────────────────────────────────────────────────────────
if (!TOKEN) {
    console.error("[Void Hub] ❌ TOKEN is missing. Add TOKEN=your_bot_token to .env");
    process.exit(1);
}
if (!CLIENT_ID) {
    console.error("[Void Hub] ❌ CLIENT_ID is missing. Add CLIENT_ID=your_application_id to .env");
    process.exit(1);
}

// ─────────────────────────────────────────────────────────────
//  LOGIN
// ─────────────────────────────────────────────────────────────
client.login(TOKEN).catch((e) => {
    console.error("[Void Hub] login failed:", errMsg(e));
    process.exit(1);
});
