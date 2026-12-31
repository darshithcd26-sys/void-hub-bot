// index.js — Void Hub Discord Bot · Beyond the Limits · v2.2.1
// Includes:
//   • Animated Update Log card (@reily_doodles, new banner/icon)
//   • Real-time TukTuk / Prehistoric Island Scanner embeds → channel 1587514156175851561
//   • HTTP webhook (/tuktuk, /api/scan, /api/key-created) + optional SCANNER_API_URL poller
//   • Per-user Panda Auth key links (?hwid=<discord_id>) — stable per Discord account
//   • Auto-create key + DM the created key to user after creation / approval / trial / redeem
//   • /key & chat triggers ("where key", "kry", "/key") send key guide + created key to DMs
//   • /validate & "validate my key" chat trigger — check key validity in Discord
//   • Per-guild Disboard 2-hour bump reminder (persisted, restored on restart)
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
//  GLOBAL PROCESS EXCEPTION HANDLERS
// ─────────────────────────────────────────────────────────────
process.on("unhandledRejection", (reason) => {
    console.error("[Void Hub] Unhandled Rejection:", errMsg(reason));
});
process.on("uncaughtException", (err) => {
    console.error("[Void Hub] Uncaught Exception:", errMsg(err));
});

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
const HTTP_PORT = Number(process.env.PORT || 3000);

// ── Disboard Bump Reminder ──
const DISBOARD_BOT_ID = "302050872383242240";
const BUMP_REMINDER_CHANNEL_ID = process.env.BUMP_REMINDER_CHANNEL_ID || null;
const BUMP_ROLE_ID = process.env.BUMP_ROLE_ID || null;
const BUMP_COOLDOWN_MS = 2 * 60 * 60 * 1000; // 2 hours
const BUMP_GRACE_MS = 5 * 1000; // small safety buffer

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

const VERSION = "v2.2.1";
const FOUNDER = "riely_doodle";
const MANAGER = "xravan7180";
const DISCORD_INVITE = "https://discord.gg/EhMmF5Yafe";
const WEBSITE_URL = "https://darshithcd26-sys.github.io/reily_doodles.github.io/";
const RAW_URL = "https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN";
const PANDA_LIB_URL = "https://secure.pandauth.com/pv4/lib";
const PANDA_FALLBACK_URL = "https://ads.pandauth.com/getkey/voidhubofficiallimited";

// ── Per-user Panda Auth key links ──
const PANDA_SERVICE_ID = "voidhubofficiallimited";
const PANDA_KEY_BASE = "https://ads.pandauth.com/getkey";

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
                "Auto-create key + DM the created key immediately after creation/approval",
                "/key & chat triggers send created key + plan validity to DMs",
                "/validate & 'validate my key' chat check",
                "Per-guild Disboard 2-hour bump reminders",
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
    { label: "Blox Fruits", value: "blox_fruits", emoji: "🍇", desc: "Void Hub · Blox Fruits · v2.2.1" },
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
    const code = e.code ?? e.status ?? e.httpStatus;
    if (code === 10008) return "Message not found (may have been deleted)";
    if (code === 10003) return "Channel not found";
    if (code === 10004) return "Unknown guild";
    if (code === 10007) return "Member not found";
    if (code === 10011) return "Unknown user";
    if (code === 10062) return "Unknown interaction (expired)";
    if (code === 40060) return "Interaction already acknowledged";
    if (code === 50001) return "Missing access";
    if (code === 50006) return "Cannot send an empty message";
    if (code === 50007) return "Cannot send messages to this user (DMs closed)";
    if (code === 50013) return "Missing permissions";
    if (code === 50027) return "Invalid webhook token";
    if (code === 50035) return "Invalid form body";
    if (code === 429) return "Rate limited — try again shortly";
    if (e.name === "AbortError") return "Request timed out";
    if (e.name === "FetchError") return "Network fetch failed";
    return e.message || String(e);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function safeReply(interaction, payload) {
    if (!interaction) return null;
    try {
        if (interaction.replied || interaction.deferred) return await interaction.followUp(payload);
        return await interaction.reply(payload);
    } catch (e) {
        console.error("[Void Hub] safeReply failed:", errMsg(e));
        return null;
    }
}

async function safeDefer(interaction, options = { ephemeral: true }) {
    if (!interaction) return false;
    try {
        if (!interaction.deferred && !interaction.replied) {
            await interaction.deferReply(options);
        }
        return true;
    } catch (e) {
        console.error("[Void Hub] safeDefer failed:", errMsg(e));
        return false;
    }
}

async function safeUpdate(interaction, payload) {
    if (!interaction) return null;
    try {
        if (typeof interaction.update === "function") return await interaction.update(payload);
        return await safeReply(interaction, payload);
    } catch (e) {
        console.error("[Void Hub] safeUpdate failed:", errMsg(e));
        return null;
    }
}

async function safeSend(channel, payload) {
    if (!channel || typeof channel.isTextBased !== "function" || !channel.isTextBased()) return null;
    try {
        return await channel.send(payload);
    } catch (e) {
        console.error("[Void Hub] safeSend failed:", errMsg(e));
        return null;
    }
}

async function safeEdit(target, payload) {
    if (!target || typeof target.edit !== "function") return null;
    try {
        return await target.edit(payload);
    } catch (e) {
        console.error("[Void Hub] safeEdit failed:", errMsg(e));
        return null;
    }
}

async function safeDelete(target) {
    if (!target || typeof target.delete !== "function") return null;
    try {
        return await target.delete();
    } catch (e) {
        console.error("[Void Hub] safeDelete failed:", errMsg(e));
        return null;
    }
}

async function safeRoleAdd(member, roleId) {
    if (!roleId || !member || !member.roles) return false;
    try {
        await member.roles.add(roleId);
        return true;
    } catch (e) {
        console.error("[Void Hub] safeRoleAdd failed:", errMsg(e));
        return false;
    }
}

async function safeRoleRemove(member, roleId) {
    if (!roleId || !member || !member.roles) return false;
    try {
        await member.roles.remove(roleId);
        return true;
    } catch (e) {
        console.error("[Void Hub] safeRoleRemove failed:", errMsg(e));
        return false;
    }
}

async function safeFetchChannel(guild, id) {
    if (!guild || !id) return null;
    try {
        return guild.channels.cache.get(id) || await guild.channels.fetch(id);
    } catch {
        return null;
    }
}

async function safeFetchMember(guild, id) {
    if (!guild || !id) return null;
    try {
        return guild.members.cache.get(id) || await guild.members.fetch(id);
    } catch {
        return null;
    }
}

async function safeDM(user, payload) {
    if (!user || typeof user.send !== "function") return { ok: false, error: "no_user" };
    try {
        await user.send(payload);
        return { ok: true };
    } catch (e) {
        const msg = errMsg(e);
        console.warn("[Void Hub] safeDM failed:", msg);
        return { ok: false, error: msg };
    }
}

async function fetchWithTimeout(url, opts = {}, ms = 5000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
        return await fetch(url, { ...opts, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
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
    bumpReminders: {},
    bumpConfig: {},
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
        bumpsDetected: 0,
        keysCreated: 0,
        keysDMed: 0,
    },
    nextIds: { suggestion: 1 },
};

let db = null;
let saveTimer = null;

function loadDB() {
    if (db) return db;
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch (e) {
        console.error("[Void Hub] mkdir failed:", errMsg(e));
    }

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
    db.bumpReminders = db.bumpReminders || {};
    db.bumpConfig = db.bumpConfig || {};
    return db;
}

function saveDBNow() {
    if (!db) return;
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
            key: null, keyCreatedAt: null,
        };
        saveDB();
    }
    if (!Array.isArray(d.users[userId].payments)) d.users[userId].payments = [];
    if (!Array.isArray(d.users[userId].vouches)) d.users[userId].vouches = [];
    if (typeof d.users[userId].key === "undefined") d.users[userId].key = null;
    if (typeof d.users[userId].keyCreatedAt === "undefined") d.users[userId].keyCreatedAt = null;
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
//  KEY CREATION + AUTO-DM HELPERS
// ─────────────────────────────────────────────────────────────
function createUserKey(userId, opts = {}) {
    const u = getUser(userId);
    if (u.key && !opts.force && !opts.key) return u.key;

    if (opts.key) {
        u.key = String(opts.key).trim();
        u.keyCreatedAt = Date.now();
        saveDB();
        return u.key;
    }

    const full = crypto
        .createHash("sha256")
        .update(`${userId}:${PANDA_SERVICE_ID}:${SCAN_SECRET}:${opts.force ? Date.now() + Math.random() : "stable"}`)
        .digest("hex")
        .toUpperCase();

    const p1 = full.slice(0, 4);
    const p2 = full.slice(4, 8);
    const p3 = full.slice(8, 12);
    const p4 = full.slice(12, 16);
    const key = `VH-KEY-${p1}-${p2}-${p3}-${p4}`;

    u.key = key;
    u.keyCreatedAt = Date.now();
    saveDB();
    bumpStat("keysCreated");
    return key;
}

async function sendKeyDMToUser(userOrId, opts = {}) {
    let user = userOrId;
    if (typeof userOrId === "string") {
        try {
            user = await client.users.fetch(userOrId);
        } catch (e) {
            console.error("[Void Hub] sendKeyDMToUser fetch failed:", errMsg(e));
            return { ok: false, error: "user_not_found" };
        }
    }
    if (!user) return { ok: false, error: "no_user" };

    const createdKey = opts.key || createUserKey(user.id, { force: !!opts.force });
    const entry = SCRIPTS[0];
    const embed = buildKeyDMEmbed(entry, user.id, createdKey);
    const components = [keyLinkButtons(user.id)];

    const dm = await safeDM(user, { embeds: [embed], components });
    if (dm.ok) bumpStat("keysDMed");
    return { ok: dm.ok, key: createdKey, error: dm.error };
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
            "🌿 Free Panda Auth keys only · Upgrade anytime via `/buy` (Silver ₹10 · Gold ₹30 · Platinum ₹100)"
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
//  DISBOARD BUMP REMINDER (per-guild, 2h)
// ─────────────────────────────────────────────────────────────
const bumpTimers = new Map();

function clearBumpTimer(guildId) {
    const t = bumpTimers.get(guildId);
    if (t) {
        clearTimeout(t);
        bumpTimers.delete(guildId);
    }
}

function isDisboardBumpMessage(message) {
    if (!message || message.author?.id !== DISBOARD_BOT_ID) return false;
    const txt =
        (message.content || "") + " " +
        (message.embeds?.[0]?.title || "") + " " +
        (message.embeds?.[0]?.description || "");
    return /bump\s*(done|success|successful)|bumped\s+successfully|server\s+bumped/i.test(txt);
}

function scheduleBumpReminder(guildId, channelId, readyAt) {
    clearBumpTimer(guildId);
    const delay = Math.max(0, readyAt - Date.now()) + BUMP_GRACE_MS;

    const timer = setTimeout(async () => {
        try {
            const guild = client.guilds.cache.get(guildId);
            if (!guild) return;

            const d = loadDB();
            const configured = d.bumpConfig?.[guildId]?.channelId;
            const targetId = configured || channelId || BUMP_REMINDER_CHANNEL_ID;
            const ch = targetId ? await safeFetchChannel(guild, targetId) : null;

            if (ch?.isTextBased?.()) {
                const ping = BUMP_ROLE_ID ? `<@&${BUMP_ROLE_ID}> ` : "";
                await safeSend(ch, {
                    content: `${ping}⏰ **Bump time!** Run \`/bump\` to bump this server.`,
                    allowedMentions: { roles: BUMP_ROLE_ID ? [BUMP_ROLE_ID] : [] },
                });
            }

            const latest = loadDB();
            if (latest.bumpReminders?.[guildId]) {
                delete latest.bumpReminders[guildId];
                saveDB();
            }
        } catch (e) {
            console.error("[Void Hub] bump reminder failed:", errMsg(e));
        } finally {
            bumpTimers.delete(guildId);
        }
    }, delay);

    bumpTimers.set(guildId, timer);
}

function restoreBumpTimers() {
    const d = loadDB();
    const reminders = d.bumpReminders || {};
    let restored = 0;
    for (const [guildId, info] of Object.entries(reminders)) {
        if (!info?.readyAt) continue;
        const readyAt = info.readyAt > Date.now() ? info.readyAt : Date.now() + 1000;
        scheduleBumpReminder(guildId, info.channelId, readyAt);
        restored++;
    }
    console.log(`[Void Hub] restored ${restored} bump reminder(s)`);
}

function recordBump(guildId, channelId) {
    const readyAt = Date.now() + BUMP_COOLDOWN_MS;
    const d = loadDB();
    d.bumpReminders = d.bumpReminders || {};
    d.bumpReminders[guildId] = { channelId, readyAt };
    saveDB();
    scheduleBumpReminder(guildId, channelId, readyAt);
    bumpStat("bumpsDetected");
    console.log(`[Void Hub] bump detected · guild=${guildId} · next=${new Date(readyAt).toISOString()}`);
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

    return new EmbedBuilder()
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
//  HTTP WEBHOOK SERVER (/tuktuk, /api/scan, /api/key-created, /health)
// ─────────────────────────────────────────────────────────────
let httpServer = null;

function startHttpServer() {
    if (httpServer) return;
    httpServer = http.createServer((req, res) => {
        const sendJson = (status, obj) => {
            try {
                res.writeHead(status, { "Content-Type": "application/json" });
                res.end(JSON.stringify(obj));
            } catch (e) {
                console.error("[Void Hub] HTTP respond failed:", errMsg(e));
            }
        };

        try {
            const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
            const pathname = urlObj.pathname;

            if (req.method === "GET" && pathname === "/health") {
                return sendJson(200, { ok: true, version: VERSION, uptime: process.uptime() });
            }

            // ── Key Created Webhook: Panda Auth / external generator posts created key ──
            if (req.method === "POST" && (pathname === "/api/key-created" || pathname === "/key-created")) {
                const headerSecret = req.headers["x-scan-secret"];
                const querySecret = urlObj.searchParams.get("secret");

                let body = "";
                req.on("data", (chunk) => {
                    body += chunk;
                    if (body.length > 1_000_000) req.destroy();
                });
                req.on("error", (err) => {
                    console.error("[Void Hub] HTTP key-created req error:", errMsg(err));
                    sendJson(400, { ok: false, error: "request_error" });
                });
                req.on("end", async () => {
                    try {
                        const data = body ? JSON.parse(body) : {};
                        if (
                            headerSecret !== SCAN_SECRET &&
                            querySecret !== SCAN_SECRET &&
                            data.secret !== SCAN_SECRET
                        ) {
                            return sendJson(401, { ok: false, error: "unauthorized" });
                        }

                        const userId = data.userId || data.discordId || data.discord_id || data.hwid;
                        if (!userId) {
                            return sendJson(400, { ok: false, error: "missing_userId_or_hwid" });
                        }

                        const createdKey = data.key || data.createdKey || data.pandaKey || null;
                        if (data.plan && PLANS[data.plan]) {
                            const u = getUser(String(userId));
                            const plan = PLANS[data.plan];
                            u.plan = plan.id;
                            u.planExpiresAt = Date.now() + (data.durationDays || plan.daysNumber) * 86400000;
                            u.hwidSlots = data.hwidSlots || plan.hwidSlotsNumber;
                            saveDB();
                        }

                        const storedKey = createUserKey(String(userId), { key: createdKey || undefined, force: !createdKey });
                        const dm = await sendKeyDMToUser(String(userId), { key: storedKey });

                        console.log(`[Void Hub] 🔑 Key created for ${userId} → DM ok=${dm.ok}`);
                        return sendJson(200, {
                            ok: true,
                            userId: String(userId),
                            key: storedKey,
                            dmSent: dm.ok,
                            dmError: dm.error || null,
                        });
                    } catch (e) {
                        console.error("[Void Hub] HTTP key-created parse failed:", errMsg(e));
                        return sendJson(400, { ok: false, error: errMsg(e) });
                    }
                });
                return;
            }

            if (req.method === "POST" && (pathname === "/tuktuk" || pathname === "/api/scan")) {
                const headerSecret = req.headers["x-scan-secret"];
                const querySecret = urlObj.searchParams.get("secret");
                if (headerSecret !== SCAN_SECRET && querySecret !== SCAN_SECRET) {
                    return sendJson(401, { ok: false, error: "unauthorized" });
                }

                let body = "";
                req.on("data", (chunk) => {
                    body += chunk;
                    if (body.length > 1_000_000) req.destroy();
                });
                req.on("error", (err) => {
                    console.error("[Void Hub] HTTP req error:", errMsg(err));
                    sendJson(400, { ok: false, error: "request_error" });
                });
                req.on("end", async () => {
                    try {
                        const data = body ? JSON.parse(body) : {};
                        if (data.secret && data.secret !== SCAN_SECRET) {
                            return sendJson(401, { ok: false, error: "unauthorized" });
                        }
                        const result = await postTuktukScan(data, { force: !!data.force });
                        return sendJson(result.ok ? 200 : 400, result);
                    } catch (e) {
                        console.error("[Void Hub] HTTP scan parse failed:", errMsg(e));
                        return sendJson(400, { ok: false, error: errMsg(e) });
                    }
                });
                return;
            }

            sendJson(404, { ok: false, error: "not_found" });
        } catch (e) {
            console.error("[Void Hub] HTTP server error:", errMsg(e));
            sendJson(500, { ok: false, error: "internal_error" });
        }
    });

    httpServer.on("error", (e) => {
        console.error("[Void Hub] HTTP server listen error:", errMsg(e));
    });

    httpServer.listen(HTTP_PORT, () => {
        console.log(`[Void Hub] HTTP webhook listening on port ${HTTP_PORT}`);
    });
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
    if (!ch || !ch.isTextBased()) {
        console.error(`[Void Hub] ❌ Status channel ${STATUS_CHANNEL_ID} not found or not text-based.`);
        return;
    }

    const isDev = /developer/i.test(message);
    const embed = new EmbedBuilder()
        .setColor(isDev ? GOLD : KNOX)
        .setDescription(message)
        .setFooter({ text: `Void Hub ${VERSION} · Presence Alert` })
        .setTimestamp();

    const sent = await safeSend(ch, { embeds: [embed] });
    if (!sent) console.error(`[Void Hub] ❌ Could not send to channel ${STATUS_CHANNEL_ID}.`);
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
    new SlashCommandBuilder().setName("key").setDescription("Create/send your key, guide, plan validity & encrypted ref to DMs"),
    new SlashCommandBuilder().setName("createkey").setDescription("(Admin) Create a key for a user and DM it to them")
        .addUserOption((o) => o.setName("user").setDescription("User to create key for").setRequired(true))
        .addBooleanOption((o) => o.setName("force").setDescription("Force a new key even if one exists").setRequired(false)),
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
    new SlashCommandBuilder().setName("bumpreminder").setDescription("(Admin) Set the channel where Disboard bump reminders are sent")
        .addChannelOption((o) => o.setName("channel").setDescription("Channel for bump reminders").setRequired(true)),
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

client.on("error", (e) => console.error("[Void Hub] Client error:", errMsg(e)));
client.on("warn", (w) => console.warn("[Void Hub] Client warn:", w));
client.on("shardError", (e) => console.error("[Void Hub] Shard error:", errMsg(e)));
client.on("shardDisconnect", (e, id) => console.warn(`[Void Hub] Shard ${id} disconnected:`, errMsg(e)));
client.on("shardReconnecting", (id) => console.log(`[Void Hub] Shard ${id} reconnecting...`));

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
    if (!/\b(key|keys|kry|ky|kye|keey)\b/.test(text)) return false;
    const intentPatterns = [
        /\b(where|wher|were|ware|whr)\b/,
        /\b(how|hw|hwo)\b/,
        /\b(get|gt|grab|obtain|find|fnd|receive|claim)\b/,
        /\b(need|want|pls|plz|please|help|link|url|site|website)\b/,
        /\b(expired|invalid|not working|doesnt work|broken)\b/,
        /\b(is|the)\b/,
    ];
    const isShortDirectAsk = /^(get\s*)?(the\s*)?(key|keys|kry)$/.test(text);
    const isSlashKeyTyped = rawContent.trim().toLowerCase() === "/key";
    return isSlashKeyTyped || isShortDirectAsk || intentPatterns.some((r) => r.test(text));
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
    /\bvoid\s+hub\s+(crack|free|hack)\b/i,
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

function paymentReviewButtons(paymentId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`pay_action:approve:${paymentId}`).setLabel("Approve").setEmoji("✅").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`pay_action:reject:${paymentId}`).setLabel("Reject").setEmoji("❌").setStyle(ButtonStyle.Danger),
    );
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

// ─────────────────────────────────────────────────────────────
//  DM KEY GUIDE — INCLUDES CREATED KEY AT TOP
//  1. Key Link & Created Key  2. How to Complete  3. Script
//  4. Info & Validation       5. Plans
// ─────────────────────────────────────────────────────────────
function buildKeyDMEmbed(entry, userId, createdKey = null) {
    const personalUrl = getUserKeyUrl(userId);
    const crypt = getUserKeyCrypto(userId);
    const validityField = buildValidityFieldValue(userId);
    const u = getUser(userId);
    const activeKey = createdKey || u.key || null;

    const keyLinkValue = activeKey
        ? `🔑 **Your Created Key:**\n\`\`\`\n${activeKey}\n\`\`\`\n` +
          `🌐 **Personal Link:** [✨ Click here to get your key ✨](${personalUrl})\n` +
          `\`${personalUrl}\`\n` +
          `🔒 *This key & link are tied to **your Discord account** — keep them safe and don't share.*`
        : `**[✨ Click here to get your key ✨](${personalUrl})**\n` +
          `\`${personalUrl}\`\n` +
          `🔒 *This link is tied to **your Discord account** — please keep it safe and don't share it.*`;

    return new EmbedBuilder()
        .setColor(KNOX)
        .setTitle(`${entry.emoji} ${entry.label} · Your Key Guide, Plan & Validation`)
        .setDescription(
            "🌿 **Take a deep breath — your key is ready!** No tech knowledge needed.\n" +
            "📩 *This guide is sent every time your key is created or generated.*"
        )
        .addFields(
            {
                name: "🔗 Your Key Link & Created Key",
                value: keyLinkValue,
                inline: false,
            },
            {
                name: "🌱 How to Complete It (Step-by-Step)",
                value:
                    "**1️⃣ Use your key:** Copy your created key above (or open the personal link if you need a fresh key).\n" +
                    "**2️⃣ Copy the script below:** Grab the code from the Script section.\n" +
                    "**3️⃣ Run & enjoy:** Paste the script into your executor, enter your key if prompted, and you're ready to go!",
                inline: false,
            },
            {
                name: "🛠️ Your Script",
                value: "Copy this code:\n```lua\n" + LOADSTRING + "\n```",
                inline: false,
            },
            {
                name: "🛡️ Your Key Info & Validation",
                value:
                    `🔐 **Half-Encrypted Key Reference:**\n\`${crypt.maskedDisplay}\`\n` +
                    `*The second half is encrypted for your security so others cannot copy or share it.*\n\n` +
                    `📋 **Current Plan:**\n${validityField}\n\n` +
                    `✅ **To check validity:** Come to our Discord server and search **\`validate my key\`** or run **\`/validate\`**.`,
                inline: false,
            },
            {
                name: "📋 Plans & Upgrades",
                value:
                    `🥈 **Silver** — ₹10 (2 Days · 3 Accounts)\n` +
                    `🥇 **Gold** — ₹30 (7 Days · 5 Accounts)\n` +
                    `💎 **Platinum** — ₹100 (3 Weeks · 10 Accounts)\n` +
                    `✨ Upgrade anytime via \`/buy\` or visit ${WEBSITE_URL}`,
                inline: false,
            },
            {
                name: "💡 Good to Know & Support",
                value:
                    `🤔 **Panda Auth:** Proves you're a real person and stops fake copies of Void Hub.\n` +
                    `🔒 **Knox Security:** Locks your key to your device (HWID) so others can't steal/share it.\n` +
                    `🆘 **Stuck?** Open a ticket with \`/ticket\` or join ${DISCORD_INVITE} — we're happy to help!`,
                inline: false,
            },
        )
        .setFooter({ text: `Void Hub ${VERSION} · DM Key Guide · Validate via /validate` })
        .setTimestamp();
}

// Validation DM embed
function buildValidationEmbed(userId, providedKey) {
    const crypt = getUserKeyCrypto(userId);
    const v = getUserValidity(userId);
    const u = v.user;
    const now = Date.now();

    let keyCheckText = "";
    if (providedKey) {
        const clean = String(providedKey).trim().toUpperCase();
        const matchesCreated = u.key && u.key.toUpperCase() === clean;
        const matchesRef = clean.includes(crypt.shortRef) || crypt.maskedDisplay.toUpperCase().includes(clean);
        keyCheckText = (matchesCreated || matchesRef)
            ? `✅ **Key reference matches your Discord account** (\`${crypt.shortRef}\`)`
            : `⚠️ Provided key reference does **not** match your account's reference (\`${crypt.shortRef}\`)`;
    } else {
        keyCheckText = `🔎 Checking key reference for <@${userId}> · Ref: \`${crypt.shortRef}\``;
    }

    const statusLine = v.active
        ? `🟢 **VALID — ${v.plan.emoji} ${v.plan.name} Plan active**`
        : `🔴 **INVALID / NO ACTIVE PAID PLAN**`;

    return new EmbedBuilder()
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
                name: "🔑 Created Key",
                value: u.key ? `\`${u.key}\`` : "No key created yet — run `/key` to create & receive one.",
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
//  READY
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
    } catch (e) {
        console.error("[Void Hub] setActivity failed:", errMsg(e));
    }

    await registerCommands();

    try {
        const existing = await client.application.commands.fetch();
        console.log(`[Void Hub] Discord currently sees: ${existing.size} commands`);
        console.log(`[Void Hub] → ${[...existing.values()].map((c) => "/" + c.name).join(" ")}`);
    } catch (e) {
        console.warn("[Void Hub] could not fetch application commands:", errMsg(e));
    }

    await refreshHealth();

    try {
        setInterval(() => refreshHealth().catch(() => {}), 5 * 60 * 1000);
    } catch (e) {
        console.error("[Void Hub] health interval failed:", errMsg(e));
    }

    try {
        loadDB();
        restoreBumpTimers();
    } catch (e) {
        console.error("[Void Hub] DB/bump init failed:", errMsg(e));
    }

    startHttpServer();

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
                        u.plan = null;
                        u.planExpiresAt = null;
                        u.hwidSlots = 0;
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
    } catch (e) {
        console.error("[Void Hub] expire interval failed:", errMsg(e));
    }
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
//  MESSAGE CREATE — Bump + Auto-Support (DM) + Anti-Scam
// ─────────────────────────────────────────────────────────────
client.on("messageCreate", async (message) => {
    try {
        if (!message || !message.guild) return;

        // ── Disboard bump detection ──
        if (isDisboardBumpMessage(message)) {
            recordBump(message.guild.id, message.channel.id);
            return;
        }

        if (message.author?.bot) return;

        // Anti-scam check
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

            const dm = await safeDM(message.author, { embeds: [embed], components });
            if (dm.ok) {
                await message.reply({
                    content: `📩 <@${message.author.id}> I've sent your key validity & remaining days/hours to your **DMs**!`,
                    allowedMentions: { repliedUser: false },
                }).catch(() => {});
            } else {
                await message.reply({
                    content: `⚠️ I couldn't DM you (DMs may be closed). Please enable Direct Messages and try again, or run \`/validate\`.`,
                    allowedMentions: { repliedUser: true },
                }).catch(() => {});
            }
            return;
        }

        // ── "where key" / "kry" / "/key" trigger → create key + DM ──
        if (!isAskingForKey(message.content)) return;
        const now = Date.now();
        const lastUsed = autoReplyCooldowns.get(message.author.id) || 0;
        if (now - lastUsed < AUTO_REPLY_COOLDOWN_MS) return;
        autoReplyCooldowns.set(message.author.id, now);
        bumpStat("autoRepliesSent");

        const dmResult = await sendKeyDMToUser(message.author, {});
        if (dmResult.ok) {
            await message.reply({
                content: `📩 <@${message.author.id}> Your key has been created and sent to your **DMs** along with the script & steps!`,
                allowedMentions: { repliedUser: false },
            }).catch(() => {});
        } else {
            await message.reply({
                content: `⚠️ I couldn't DM you (your DMs may be closed). Please enable Direct Messages and try again, or run \`/key\`.`,
                allowedMentions: { repliedUser: true },
            }).catch(() => {});
        }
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
            return interaction.showModal(buildPaymentModal(plan)).catch((e) => {
                console.error("[Void Hub] showModal failed:", errMsg(e));
            });
        }

        // ── Payment plan select menu → payment modal ──
        if (interaction.isStringSelectMenu() && interaction.customId === "pick_payment_plan") {
            const plan = PLANS[interaction.values?.[0]];
            if (!plan) return safeReply(interaction, { content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan)).catch((e) => {
                console.error("[Void Hub] showModal failed:", errMsg(e));
            });
        }

        // ── Payment modal submission ──
        if (interaction.isModalSubmit() && interaction.customId.startsWith("payment_modal:")) {
            const planId = interaction.customId.split(":")[1];
            const plan = PLANS[planId];
            if (!plan) return safeReply(interaction, { content: "❌ Unknown plan.", ephemeral: true });

            const utr = (interaction.fields.getTextInputValue("utr") || "").trim();
            const roblox = (interaction.fields.getTextInputValue("roblox") || "").trim();
            if (!utr) return safeReply(interaction, { content: "❌ UTR / Transaction ID is required.", ephemeral: true });

            const u = getUser(interaction.user.id);
            const paymentId = `PAY-${Date.now().toString(36).toUpperCase()}`;
            const payment = {
                id: paymentId,
                planId,
                utr,
                roblox,
                status: "pending",
                submittedAt: Date.now(),
                userId: interaction.user.id,
                username: interaction.user.tag,
            };
            u.payments.push(payment);
            bumpStat("paymentsSubmitted");
            saveDB();

            let payCh = null;
            if (PAYMENT_CHANNEL_ID) {
                for (const g of client.guilds.cache.values()) {
                    payCh = await safeFetchChannel(g, PAYMENT_CHANNEL_ID);
                    if (payCh) break;
                }
            }

            const embed = buildPaymentEmbed(payment);
            const row = paymentReviewButtons(paymentId);
            if (payCh?.isTextBased?.()) {
                await safeSend(payCh, { embeds: [embed], components: [row] });
            } else {
                console.warn(`[Void Hub] Payment channel ${PAYMENT_CHANNEL_ID} not found.`);
            }

            await logAction(interaction.guild, "🧾 Payment Submitted",
                `**User:** <@${interaction.user.id}>\n**Plan:** ${plan.name} · ${plan.price}\n**UTR:** \`${utr}\`\n**Payment ID:** \`${paymentId}\``, plan.color);

            return safeReply(interaction, {
                content: `✅ Payment submitted! Payment ID: \`${paymentId}\`\nAn admin will verify your UTR shortly. Once approved, your key will be created and sent to your DMs automatically.`,
                ephemeral: true,
            });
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
                return interaction.showModal(modal).catch((e) => console.error("[Void Hub] showModal failed:", errMsg(e)));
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
                return interaction.showModal(modal).catch((e) => console.error("[Void Hub] showModal failed:", errMsg(e)));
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
                const p = (u.payments || []).find((x) => x.id === paymentId);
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

                // Create the key and send it to the user's DM immediately
                const createdKey = createUserKey(owner.id, { force: true });
                const dmRes = await sendKeyDMToUser(owner.id, { key: createdKey });

                await safeUpdate(interaction, { embeds: [buildPaymentEmbed(payment)], components: [] });
                await logAction(interaction.guild, "✅ Payment Approved",
                    `**User:** <@${owner.id}>\n**Plan:** ${plan.name} · ${plan.price}\n**Payment:** \`${payment.id}\`\n**Key Created:** \`${createdKey}\`\n**DM Sent:** ${dmRes.ok ? "✅ Yes" : `❌ No (${dmRes.error})`}\n**Admin:** <@${interaction.user.id}>`, KNOX);
            } else if (action === "reject") {
                payment.status = "rejected";
                payment.reviewedAt = Date.now();
                payment.reviewedBy = interaction.user.id;
                saveDB();
                bumpStat("paymentsRejected");
                await safeUpdate(interaction, { embeds: [buildPaymentEmbed(payment)], components: [] });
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
            setTimeout(() => safeDelete(ch).catch(() => {}), 5000);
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
            s.upvotes = (s.upvotes || []).filter((id) => id !== uid);
            s.downvotes = (s.downvotes || []).filter((id) => id !== uid);
            if (dir === "up") s.upvotes.push(uid);
            else if (dir === "down") s.downvotes.push(uid);
            saveDB();
            const ch = await safeFetchChannel(interaction.guild, s.channelId);
            if (ch && s.messageId) {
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

            // ══════════ BUMP REMINDER CONFIG ══════════
            if (interaction.commandName === "bumpreminder") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const ch = interaction.options.getChannel("channel");
                if (!ch || !ch.isTextBased?.()) {
                    return safeReply(interaction, { content: "❌ Please pick a text channel.", ephemeral: true });
                }
                const d = loadDB();
                d.bumpConfig = d.bumpConfig || {};
                d.bumpConfig[interaction.guild.id] = { channelId: ch.id };
                saveDB();
                return safeReply(interaction, {
                    content: `✅ Bump reminders for this server will be sent to <#${ch.id}>.`,
                    ephemeral: true,
                });
            }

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
                await safeDefer(interaction, { ephemeral: true });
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
                await safeDefer(interaction, { ephemeral: true });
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
            if (interaction.commandName === "script") {
                const entry = SCRIPTS[0];
                return safeReply(interaction, {
                    embeds: [buildScriptEmbed(entry)],
                    components: [linkButtons()],
                    ephemeral: true,
                });
            }

            // ══════════ CREATE KEY (ADMIN) + DM USER ══════════
            if (interaction.commandName === "createkey") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const target = interaction.options.getUser("user");
                const force = interaction.options.getBoolean("force") || false;
                await safeDefer(interaction, { ephemeral: true });

                const createdKey = createUserKey(target.id, { force });
                const dm = await sendKeyDMToUser(target, { key: createdKey });

                await logAction(interaction.guild, "🔑 Key Created",
                    `**User:** <@${target.id}>\n**Key:** \`${createdKey}\`\n**DM Sent:** ${dm.ok ? "✅ Yes" : `❌ No (${dm.error})`}\n**Admin:** <@${interaction.user.id}>`, KNOX);

                return interaction.editReply({
                    content: dm.ok
                        ? `✅ Key created for <@${target.id}> and sent to their **DMs**: \`${createdKey}\``
                        : `⚠️ Key created for <@${target.id}> (\`${createdKey}\`), but DM failed: **${dm.error}**`,
                }).catch(() => {});
            }

            if (interaction.commandName === "key") {
                await safeDefer(interaction, { ephemeral: true });
                const dm = await sendKeyDMToUser(interaction.user, {});

                if (dm.ok) {
                    return interaction.editReply({
                        content: `✅ Your key has been created and sent to your **DMs**!\n\`${dm.key}\`\n*Includes your key guide, steps, script, validation info, and plans.*`,
                    }).catch(() => {});
                }
                return interaction.editReply({
                    content: "⚠️ I couldn't DM you (your DMs may be closed). Please enable Direct Messages and try `/key` again.",
                }).catch(() => {});
            }

            if (interaction.commandName === "validate") {
                const providedKey = interaction.options.getString("key") || null;
                const embed = buildValidationEmbed(interaction.user.id, providedKey);
                const components = [keyLinkButtons(interaction.user.id)];

                await safeDefer(interaction, { ephemeral: true });
                const dm = await safeDM(interaction.user, { embeds: [embed], components });

                if (dm.ok) {
                    return interaction.editReply({
                        content: "✅ Key validity & remaining days/hours sent to your **DMs**! 📩",
                    }).catch(() => {});
                }
                return interaction.editReply({
                    content: "⚠️ I couldn't DM you (DMs may be closed). Please enable Direct Messages and try `/validate` again.",
                }).catch(() => {});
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
                await safeDefer(interaction);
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
                        "`/createkey` · `/gencode` · `/announce` · `/config` · `/postupdate` · `/tuktuk` · `/bumpreminder`\n\n" +
                        "💬 **Just ask \"where key?\" / \"kry\" in chat** — the bot creates your key and DMs it.\n" +
                        "🛡️ **Type \"validate my key\" in chat** — the bot DMs your key validity & remaining days/hours."
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()] });
            }

            // ══════════ ACCOUNT COMMANDS ══════════
            if (interaction.commandName === "profile") {
                const targetUser = interaction.options.getUser("user");
                let target = interaction.user;
                if (targetUser) {
                    if (!isAdmin(interaction.member)) {
                        return safeReply(interaction, { content: "❌ Admin only to view other profiles.", ephemeral: true });
                    }
                    target = targetUser;
                }
                const v = getUserValidity(target.id);
                const crypt = getUserKeyCrypto(target.id);
                const u = v.user;

                const embed = new EmbedBuilder()
                    .setColor(v.active ? (v.plan?.color || KNOX) : INK)
                    .setTitle(`👤 Void Hub Profile · ${target.username}`)
                    .setThumbnail(target.displayAvatarURL?.() || null)
                    .addFields(
                        {
                            name: "📋 Plan Status",
                            value: v.active
                                ? `${v.plan.emoji} **${v.plan.name} Plan**\n⏳ Remaining: \`${v.remainingText}\`\n📅 Expires: <t:${Math.floor(v.expiresAt / 1000)}:R>`
                                : "❌ No active paid plan",
                            inline: false,
                        },
                        { name: "🔑 Created Key", value: u.key ? `\`${u.key}\`` : "None", inline: false },
                        { name: "🖥️ HWID Slots", value: v.active ? `\`${v.hwidSlots}\`` : "`0`", inline: true },
                        { name: "🎁 Trial Used", value: u.trialUsed ? "✅ Yes" : "❌ No", inline: true },
                        { name: "🧾 Payments", value: `\`${(u.payments || []).length}\``, inline: true },
                        { name: "⭐ Vouches", value: `\`${(u.vouches || []).length}\``, inline: true },
                        { name: "🔐 Key Ref", value: `\`${crypt.maskedDisplay}\``, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Profile` })
                    .setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }

            if (interaction.commandName === "ticket") {
                const reason = interaction.options.getString("reason") || "No reason provided";
                const existing = interaction.guild.channels.cache.find(
                    (c) => c.name === `ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, "")}`
                );
                if (existing) {
                    return safeReply(interaction, { content: `🎫 You already have a ticket open: <#${existing.id}>`, ephemeral: true });
                }

                await safeDefer(interaction, { ephemeral: true });
                try {
                    const ch = await interaction.guild.channels.create({
                        name: `ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, "")}`.slice(0, 90),
                        type: ChannelType.GuildText,
                        parent: TICKET_CATEGORY_ID || null,
                        permissionOverwrites: [
                            { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                            {
                                id: interaction.user.id,
                                allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
                            },
                            ...(ADMIN_ROLE_ID
                                ? [{
                                    id: ADMIN_ROLE_ID,
                                    allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
                                }]
                                : []),
                        ],
                    });

                    const closeBtn = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`ticket_close:${ch.id}`).setLabel("Close Ticket").setEmoji("🔒").setStyle(ButtonStyle.Danger)
                    );
                    const embed = new EmbedBuilder()
                        .setColor(LIME)
                        .setTitle("🎫 Support Ticket Opened")
                        .setDescription(`Hello <@${interaction.user.id}>! Our team will be with you shortly.\n\n**Reason:** ${reason}`)
                        .setFooter({ text: `Void Hub ${VERSION} · Ticket` })
                        .setTimestamp();
                    await safeSend(ch, { content: `<@${interaction.user.id}>`, embeds: [embed], components: [closeBtn] });
                    bumpStat("ticketsOpened");
                    await logAction(interaction.guild, "🎫 Ticket Opened",
                        `**User:** <@${interaction.user.id}>\n**Channel:** <#${ch.id}>\n**Reason:** ${reason}`, LIME);
                    return interaction.editReply({ content: `✅ Ticket created: <#${ch.id}>` }).catch(() => {});
                } catch (e) {
                    console.error("[Void Hub] ticket create failed:", errMsg(e));
                    return interaction.editReply({ content: `❌ Could not create ticket: ${errMsg(e)}` }).catch(() => {});
                }
            }

            if (interaction.commandName === "close") {
                const ch = interaction.channel;
                if (!ch?.name?.startsWith("ticket-") && !isAdmin(interaction.member)) {
                    return safeReply(interaction, { content: "❌ This is not a ticket channel.", ephemeral: true });
                }
                await safeReply(interaction, { content: "🔒 Closing ticket in 5 seconds..." });
                setTimeout(() => safeDelete(ch).catch(() => {}), 5000);
                await logAction(interaction.guild, "🔒 Ticket Closed",
                    `**Channel:** #${ch.name}\n**Closed by:** <@${interaction.user.id}>`, INK);
                return;
            }

            if (interaction.commandName === "trial") {
                const u = getUser(interaction.user.id);
                if (u.trialUsed) {
                    return safeReply(interaction, { content: "❌ You have already claimed your one-time free trial.", ephemeral: true });
                }
                if (u.plan && u.planExpiresAt > Date.now()) {
                    return safeReply(interaction, { content: "⚠️ You already have an active paid plan.", ephemeral: true });
                }
                u.trialUsed = true;
                u.plan = "silver";
                u.planExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
                u.hwidSlots = 1;
                saveDB();
                bumpStat("trialClaims");

                if (TRIAL_ROLE_ID) {
                    const member = interaction.member || await safeFetchMember(interaction.guild, interaction.user.id);
                    if (member) await safeRoleAdd(member, TRIAL_ROLE_ID);
                }

                // Create key and DM the user
                await safeDefer(interaction, { ephemeral: true });
                const createdKey = createUserKey(interaction.user.id, { force: true });
                const dmRes = await sendKeyDMToUser(interaction.user, { key: createdKey });

                await logAction(interaction.guild, "🎁 Trial Claimed",
                    `**User:** <@${interaction.user.id}> · 1-day trial activated\n**Key:** \`${createdKey}\`\n**DM Sent:** ${dmRes.ok ? "✅ Yes" : `❌ No (${dmRes.error})`}`, PANDA);

                return interaction.editReply({
                    content: dmRes.ok
                        ? `🎁 **Free 1-Day Trial Activated!**\nYour key \`${createdKey}\` and guide have been sent to your **DMs**.`
                        : `🎁 **Free 1-Day Trial Activated!**\nKey: \`${createdKey}\` (couldn't DM you: ${dmRes.error})`,
                }).catch(() => {});
            }

            if (interaction.commandName === "redeem") {
                const code = (interaction.options.getString("code") || "").trim().toUpperCase();
                const d = loadDB();
                const entry = d.redeemCodes[code];
                if (!entry) {
                    return safeReply(interaction, { content: "❌ Invalid promo code.", ephemeral: true });
                }
                if (entry.expiresAt && entry.expiresAt < Date.now()) {
                    return safeReply(interaction, { content: "⚠️ This promo code has expired.", ephemeral: true });
                }
                if (entry.usesLeft <= 0) {
                    return safeReply(interaction, { content: "⚠️ This promo code has reached its maximum uses.", ephemeral: true });
                }
                if ((entry.usedBy || []).includes(interaction.user.id)) {
                    return safeReply(interaction, { content: "⚠️ You have already redeemed this code.", ephemeral: true });
                }
                const plan = PLANS[entry.plan] || PLANS.silver;
                const u = getUser(interaction.user.id);
                const days = entry.durationDays || plan.daysNumber;
                u.plan = plan.id;
                u.planExpiresAt = Date.now() + days * 86400000;
                u.hwidSlots = plan.hwidSlotsNumber;
                entry.usesLeft -= 1;
                entry.usedBy = entry.usedBy || [];
                entry.usedBy.push(interaction.user.id);
                saveDB();
                bumpStat("redeemsUsed");

                if (BUYER_ROLE_ID) {
                    const member = interaction.member || await safeFetchMember(interaction.guild, interaction.user.id);
                    if (member) await safeRoleAdd(member, BUYER_ROLE_ID);
                }

                // Create key and DM user
                await safeDefer(interaction, { ephemeral: true });
                const createdKey = createUserKey(interaction.user.id, { force: true });
                const dmRes = await sendKeyDMToUser(interaction.user, { key: createdKey });

                return interaction.editReply({
                    content: dmRes.ok
                        ? `✅ Promo code redeemed! **${plan.emoji} ${plan.name}** for **${days} day(s)**.\nYour key \`${createdKey}\` has been sent to your **DMs**.`
                        : `✅ Promo code redeemed! **${plan.emoji} ${plan.name}** for **${days} day(s)**.\nKey: \`${createdKey}\` (couldn't DM: ${dmRes.error})`,
                }).catch(() => {});
            }

            if (interaction.commandName === "gencode") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const planId = interaction.options.getString("plan");
                const uses = interaction.options.getInteger("uses");
                const durationDays = interaction.options.getInteger("duration_days");
                const expiresInDays = interaction.options.getInteger("expires_in_days") || 7;

                const code = generateCode();
                const d = loadDB();
                d.redeemCodes[code] = {
                    code,
                    plan: planId,
                    usesLeft: uses,
                    durationDays,
                    expiresAt: Date.now() + expiresInDays * 86400000,
                    usedBy: [],
                    createdAt: Date.now(),
                    createdBy: interaction.user.id,
                };
                saveDB();
                return safeReply(interaction, {
                    content: `✅ Promo code generated:\n\`${code}\`\n**Plan:** ${PLANS[planId].name} · **Uses:** ${uses} · **Duration:** ${durationDays}d · **Expires in:** ${expiresInDays}d`,
                    ephemeral: true,
                });
            }

            if (interaction.commandName === "suggest") {
                const content = interaction.options.getString("content").trim();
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

            if (interaction.commandName === "faq") {
                const embed = new EmbedBuilder()
                    .setColor(PANDA)
                    .setTitle("❓ Void Hub · Frequently Asked Questions")
                    .addFields(
                        { name: "How do I get my key?", value: "Run `/key` or simply ask in chat (e.g., \"where key?\") — the bot creates your key and sends it to your DMs.", inline: false },
                        { name: "Why is my key half-encrypted?", value: "For your protection — the second half is hidden so others cannot steal or share your reference.", inline: false },
                        { name: "How do I check validity?", value: "Run `/validate` or type \"validate my key\" in chat.", inline: false },
                        { name: "Are keys free?", value: "Free Panda Auth keys are short-lived. Paid plans via `/buy` give longer access + more HWID slots.", inline: false },
                        { name: "Hits stopped working?", value: "Run `/hitfix` for the quick 1-step fix.", inline: false },
                        { name: "Need help?", value: `Open a ticket with \`/ticket\` or join ${DISCORD_INVITE}`, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · FAQ` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "stats") {
                const d = loadDB();
                const totalUsers = Object.keys(d.users).length;
                const activeUsers = Object.values(d.users).filter((u) => u.plan && u.planExpiresAt > Date.now()).length;
                const embed = new EmbedBuilder()
                    .setColor(LIME)
                    .setTitle("📊 Void Hub · Bot Statistics")
                    .addFields(
                        { name: "👥 Users", value: `Total: \`${totalUsers}\` · Active Paid: \`${activeUsers}\``, inline: false },
                        { name: "🔑 Keys", value: `Created: \`${d.stats.keysCreated || 0}\` · DMed: \`${d.stats.keysDMed || 0}\``, inline: false },
                        { name: "💳 Payments", value: `Submitted: \`${d.stats.paymentsSubmitted}\` · Approved: \`${d.stats.paymentsApproved}\` · Rejected: \`${d.stats.paymentsRejected}\``, inline: false },
                        { name: "🎫 Tickets / Trials / Redeems", value: `Tickets: \`${d.stats.ticketsOpened}\` · Trials: \`${d.stats.trialClaims}\` · Redeems: \`${d.stats.redeemsUsed}\``, inline: false },
                        { name: "📡 Scanner / Bumps", value: `Scans: \`${d.stats.scansPosted}\` · Bumps: \`${d.stats.bumpsDetected}\``, inline: false },
                        { name: "⏱️ Uptime", value: `\`${formatRemaining(process.uptime() * 1000)}\``, inline: true },
                        { name: "📌 Version", value: `\`${VERSION}\``, inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Stats` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }

            if (interaction.commandName === "history") {
                const u = getUser(interaction.user.id);
                const payments = (u.payments || []).slice(-10).reverse();
                if (!payments.length) {
                    return safeReply(interaction, { content: "📭 You have no payment history yet.", ephemeral: true });
                }
                const lines = payments.map((p) => {
                    const pl = PLANS[p.planId] || PLANS.silver;
                    const icon = p.status === "approved" ? "✅" : p.status === "rejected" ? "❌" : "⏳";
                    return `${icon} \`${p.id}\` · ${pl.emoji} ${pl.name} (${pl.price}) · UTR: \`${p.utr}\` · <t:${Math.floor(p.submittedAt / 1000)}:R>`;
                });
                const embed = new EmbedBuilder()
                    .setColor(EMBER)
                    .setTitle("🧾 Your Payment History")
                    .setDescription(lines.join("\n"))
                    .setFooter({ text: `Void Hub ${VERSION} · History` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }

            if (interaction.commandName === "vouch") {
                const rating = interaction.options.getInteger("rating");
                const msg = interaction.options.getString("message").trim();
                const u = getUser(interaction.user.id);
                const vouch = { rating, message: msg, at: Date.now() };
                u.vouches.push(vouch);
                saveDB();

                const stars = "⭐".repeat(Math.max(1, Math.min(5, rating)));
                const embed = new EmbedBuilder()
                    .setColor(GOLD)
                    .setTitle("🌟 New Void Hub Vouch")
                    .setDescription(`> ${msg}`)
                    .addFields(
                        { name: "User", value: `<@${interaction.user.id}>`, inline: true },
                        { name: "Rating", value: stars, inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Vouch` }).setTimestamp();

                if (VOUCH_CHANNEL_ID) {
                    const ch = await safeFetchChannel(interaction.guild, VOUCH_CHANNEL_ID);
                    if (ch) await safeSend(ch, { embeds: [embed] });
                }
                return safeReply(interaction, { content: "✅ Thank you for your vouch! ❤️", ephemeral: true });
            }

            if (interaction.commandName === "announce") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const text = interaction.options.getString("message");
                const pingEveryone = interaction.options.getBoolean("ping_everyone") || false;

                let targetCh = null;
                if (ANNOUNCE_CHANNEL_ID) targetCh = await safeFetchChannel(interaction.guild, ANNOUNCE_CHANNEL_ID);
                if (!targetCh) targetCh = interaction.channel;

                const embed = new EmbedBuilder()
                    .setColor(EMBER)
                    .setTitle("📢 Void Hub Announcement")
                    .setDescription(text)
                    .setFooter({ text: `Void Hub ${VERSION} · Announcement` }).setTimestamp();

                await safeSend(targetCh, {
                    content: pingEveryone ? "@everyone" : undefined,
                    embeds: [embed],
                    allowedMentions: { parse: pingEveryone ? ["everyone"] : [] },
                });
                return safeReply(interaction, { content: `✅ Announcement sent to <#${targetCh.id}>.`, ephemeral: true });
            }

            if (interaction.commandName === "ping") {
                const wsPing = client.ws.ping;
                const embed = new EmbedBuilder()
                    .setColor(wsPing < 150 ? KNOX : PANDA)
                    .setTitle("🏓 Pong!")
                    .setDescription(`WebSocket Latency: \`${wsPing}ms\`\nRoundtrip: calculating...`)
                    .setFooter({ text: `Void Hub ${VERSION}` });
                const sent = await safeReply(interaction, { embeds: [embed], ephemeral: true });
                const rt = sent ? Math.max(0, Date.now() - sent.createdTimestamp) : 0;
                embed.setDescription(`WebSocket Latency: \`${wsPing}ms\`\nRoundtrip: \`${rt}ms\``);
                await safeEdit(sent, { embeds: [embed] }).catch(() => {});
                return;
            }

            if (interaction.commandName === "config") {
                if (!isAdmin(interaction.member)) return safeReply(interaction, { content: "❌ Admin only.", ephemeral: true });
                const embed = new EmbedBuilder()
                    .setColor(INK)
                    .setTitle("⚙️ Void Hub · Configuration")
                    .addFields(
                        { name: "Version / Founder", value: `${VERSION} · \`${FOUNDER}\` · Manager \`${MANAGER}\``, inline: false },
                        { name: "Channels", value: `Payment: <#${PAYMENT_CHANNEL_ID}>\nScanner: <#${SCAN_CHANNEL_ID}>\nStatus: <#${STATUS_CHANNEL_ID}>\nLogs: ${LOG_CHANNEL_ID ? `<#${LOG_CHANNEL_ID}>` : "Not set"}`, inline: false },
                        { name: "Roles", value: `Admin: ${ADMIN_ROLE_ID ? `<@&${ADMIN_ROLE_ID}>` : "Perm-based"}\nBuyer: ${BUYER_ROLE_ID ? `<@&${BUYER_ROLE_ID}>` : "Not set"}\nTrial: ${TRIAL_ROLE_ID ? `<@&${TRIAL_ROLE_ID}>` : "Not set"}\nBump: ${BUMP_ROLE_ID ? `<@&${BUMP_ROLE_ID}>` : "Not set"}`, inline: false },
                        { name: "Services", value: `Panda Service: \`${PANDA_SERVICE_ID}\`\nHTTP Port: \`${HTTP_PORT}\`\nScanner Poller: ${SCANNER_API_URL ? "Enabled" : "Disabled"}`, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Config` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }

            if (interaction.commandName === "online") {
                const devCfg = ONLINE_TRACKER.developer;
                const mgrCfg = ONLINE_TRACKER.manager;
                const findStatus = (cfg) => {
                    for (const g of client.guilds.cache.values()) {
                        const m = g.members.cache.find((x) =>
                            (cfg.id && x.id === cfg.id) || x.user.username.toLowerCase() === cfg.username
                        );
                        if (m) return m.presence?.status || lastStatus.get(m.id) || "offline";
                    }
                    return "offline";
                };
                const devSt = findStatus(devCfg);
                const mgrSt = findStatus(mgrCfg);
                const fmt = (s) => (s === "offline" ? "🔴 Offline" : `🟢 Online (${s})`);
                const embed = new EmbedBuilder()
                    .setColor(devSt !== "offline" ? GOLD : INK)
                    .setTitle("👀 Staff Presence")
                    .addFields(
                        { name: "👑 Developer", value: `\`${FOUNDER}\` — ${fmt(devSt)}`, inline: false },
                        { name: "🛡 Server Manager", value: `\`${MANAGER}\` — ${fmt(mgrSt)}`, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Presence` }).setTimestamp();
                return safeReply(interaction, { embeds: [embed], ephemeral: true });
            }
        }
    } catch (e) {
        console.error("[Void Hub] interactionCreate failed:", errMsg(e));
        if (interaction?.isRepliable?.()) {
            await safeReply(interaction, { content: `❌ Something went wrong: ${errMsg(e)}`, ephemeral: true }).catch(() => {});
        }
    }
});

// ─────────────────────────────────────────────────────────────
//  LOGIN
// ─────────────────────────────────────────────────────────────
if (!TOKEN) {
    console.error("[Void Hub] ❌ TOKEN is missing in environment (.env)");
    process.exit(1);
}
client.login(TOKEN).catch((e) => {
    console.error("[Void Hub] ❌ Login failed:", errMsg(e));
    process.exit(1);
});
