// index.js — Void Hub Discord Bot · Beyond the Limits · v1.4.0
// Extended Edition: tickets, trials, redeem codes, suggestions, payments approval,
// anti-scam, logging, persistent DB, profiles, stats, vouches, announcements.
require("dotenv").config();
const http = require("http");
const fs = require("fs");
const path = require("path");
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

const EMBER = 0xE8503A;
const INK = 0x14110F;
const LIME = 0xA3FF12;
const KNOX = 0x22C55E;
const PANDA = 0xF59E0B;
const SILVER = 0xC0C0C0;
const GOLD = 0xFFD700;
const PLATINUM = 0x67E8F9;

const VERSION = "v1.4.0";
const FOUNDER = "riely_doodle";
const DISCORD_INVITE = "https://discord.gg/EhMmF5Yafe";
const WEBSITE_URL = "https://darshithcd26-sys.github.io/reily_doodles.github.io/";
const RAW_URL = "https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN";
const PANDA_LIB_URL = "https://secure.pandauth.com/pv4/lib";
const PANDA_FALLBACK_URL = "https://ads.pandauth.com/getkey/voidhubofficiallimited";

const UPI_ID = "9535390468@fam";

const LOADSTRING =
    'loadstring(game:HttpGet("https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN"))()';

// ─────────────────────────────────────────────────────────────
//  PLANS (added daysNumber + hwidSlotsNumber)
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
            "Panda Auth PUSL-V4 + Knox HWID Lock",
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
    { label: "Blox Fruits", value: "blox_fruits", emoji: "🍇", desc: "Void Hub · Blox Fruits · v1.4.0" },
];
const byValue = Object.fromEntries(SCRIPTS.map((s) => [s.value, s]));

// ─────────────────────────────────────────────────────────────
//  DATA STORE (JSON persistence)
// ─────────────────────────────────────────────────────────────
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "vh-data.json");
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
    },
    nextIds: { suggestion: 1 },
};

let db = null;
let saveTimer = null;

function loadDB() {
    if (db) return db;
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        if (fs.existsSync(DATA_FILE)) {
            db = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
            db.stats = { ...DEFAULT_DATA.stats, ...(db.stats || {}) };
            db.nextIds = { ...DEFAULT_DATA.nextIds, ...(db.nextIds || {}) };
            db.users = db.users || {};
            db.redeemCodes = db.redeemCodes || {};
            db.suggestions = db.suggestions || {};
        } else {
            db = JSON.parse(JSON.stringify(DEFAULT_DATA));
            saveDBNow();
        }
    } catch (e) {
        console.error("[Void Hub] DB load failed:", e);
        db = JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
    return db;
}
function saveDBNow() {
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
    } catch (e) {
        console.error("[Void Hub] DB save failed:", e);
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
    return out; // VH-XXXX-XXXX-XXXX
}

// ─────────────────────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────────────────────
function isAdmin(member) {
    if (!member) return false;
    if (member.permissions?.has?.(PermissionFlagsBits.Administrator)) return true;
    if (ADMIN_ROLE_ID && member.roles?.cache?.has?.(ADMIN_ROLE_ID)) return true;
    return false;
}

async function logAction(guild, title, description, color = EMBER) {
    if (!LOG_CHANNEL_ID || !guild) return;
    const ch = guild.channels.cache.get(LOG_CHANNEL_ID)
        || await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
    if (!ch || !ch.isTextBased()) return;
    const embed = new EmbedBuilder()
        .setColor(color).setTitle(title).setDescription(description)
        .setFooter({ text: `Void Hub ${VERSION} · Log` }).setTimestamp();
    await ch.send({ embeds: [embed] }).catch(() => {});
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
        const res = await fetch(url, { method: "GET" });
        return { ok: res.ok, status: res.status, latency: Date.now() - t0, checkedAt: Date.now() };
    } catch (e) {
        return { ok: false, status: 0, latency: -1, checkedAt: Date.now() };
    }
}
async function refreshHealth() {
    const [raw, panda] = await Promise.all([probeUrl(RAW_URL), probeUrl(PANDA_LIB_URL)]);
    endpointHealth.raw = raw;
    endpointHealth.panda = panda;
}

// ─────────────────────────────────────────────────────────────
//  SLASH COMMANDS
// ─────────────────────────────────────────────────────────────
const commands = [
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
    // ── NEW ──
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
].map((c) => c.toJSON());

// ─────────────────────────────────────────────────────────────
//  CLIENT
// ─────────────────────────────────────────────────────────────
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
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
    const text = rawContent.toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ").trim();
    if (!text || text.length > 120) return false;
    const hasKeyWord = /\b(key|keys|kye|keey)\b/.test(text);
    if (!hasKeyWord) return false;
    const intentPatterns = [
        /\b(where|wher|were|ware|whr)\b/,
        /\b(how|hw|hwo)\b/,
        /\b(get|gt|grab|obtain|find|fnd|receive|claim)\b/,
        /\b(need|want|pls|plz|please|help|link|url|site|website)\b/,
        /\b(expired|invalid|not working|doesnt work|broken)\b/,
    ];
    const isShortDirectAsk = /^(get\s*)?(the\s*)?(key|keys|kye)$/.test(text);
    const matchesIntent = intentPatterns.some((r) => r.test(text));
    return isShortDirectAsk || matchesIntent;
}

const SCAM_PATTERNS = [
    /\bfree\s+key(s)?\b/i,
    /\bfree\s+access\b/i,
    /\bkey\s*gen(erator)?\b/i,
    /\bfree\s+void\s+hub\b/i,
    /\bvoid\s*hub\s+(crack|free|hack)\b/i,
];

// ─────────────────────────────────────────────────────────────
//  EMBED / COMPONENT BUILDERS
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

// ─────────────────────────────────────────────────────────────
//  REGISTER COMMANDS
// ─────────────────────────────────────────────────────────────
async function registerCommands() {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    const route = GUILD_ID
        ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
        : Routes.applicationCommands(CLIENT_ID);
    await rest.put(route, { body: commands });
    console.log(`[Void Hub] slash commands registered ${GUILD_ID ? `to guild ${GUILD_ID}` : "globally"}`);
}

// ─────────────────────────────────────────────────────────────
//  READY
// ─────────────────────────────────────────────────────────────
client.once("ready", async () => {
    console.log(`[Void Hub] online as ${client.user.tag} (${VERSION})`);
    client.user.setActivity(`Blox Fruits · Void Hub ${VERSION} · Silver/Gold/Platinum`, { type: ActivityType.Watching });
    try { await registerCommands(); } catch (e) { console.error("[Void Hub] command registration failed:", e); }
    await refreshHealth().catch(() => {});
    setInterval(() => refreshHealth().catch(() => {}), 5 * 60 * 1000);
    loadDB();
    // Auto-expire sweep: hourly
    setInterval(async () => {
        try {
            const d = loadDB();
            const now = Date.now();
            let changed = false;
            for (const u of Object.values(d.users)) {
                if (u.plan && u.planExpiresAt && u.planExpiresAt < now) {
                    u.plan = null; u.planExpiresAt = null; u.hwidSlots = 0;
                    changed = true;
                    if (BUYER_ROLE_ID) {
                        for (const guild of client.guilds.cache.values()) {
                            const member = await guild.members.fetch(u.id).catch(() => null);
                            if (member) await member.roles.remove(BUYER_ROLE_ID).catch(() => {});
                        }
                    }
                }
            }
            if (changed) saveDB();
        } catch (e) { /* swallow */ }
    }, 60 * 60 * 1000);
});

// ─────────────────────────────────────────────────────────────
//  MESSAGE CREATE — Auto-Support + Anti-Scam
// ─────────────────────────────────────────────────────────────
client.on("messageCreate", async (message) => {
    if (message.author.bot || !message.guild) return;

    // Anti-scam detection (skip admins, skip ticket channels)
    if (!isAdmin(message.member) && !message.channel.name.startsWith("ticket-")) {
        if (SCAM_PATTERNS.some((re) => re.test(message.content))) {
            if (LOG_CHANNEL_ID) {
                const logCh = message.guild.channels.cache.get(LOG_CHANNEL_ID)
                    || await message.guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
                if (logCh && logCh.isTextBased()) {
                    const embed = new EmbedBuilder()
                        .setColor(EMBER).setTitle("⚠️ Suspicious Message Detected")
                        .setDescription(`**User:** <@${message.author.id}> (\`${message.author.tag}\`)\n**Channel:** <#${message.channel.id}>\n**Content:** ${message.content.slice(0, 1000)}`)
                        .setFooter({ text: `Void Hub ${VERSION} · Anti-Scam` }).setTimestamp();
                    await logCh.send({ embeds: [embed] }).catch(() => {});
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

    // Auto-support: key question detector
    if (!isAskingForKey(message.content)) return;
    const now = Date.now();
    const lastUsed = autoReplyCooldowns.get(message.author.id) || 0;
    if (now - lastUsed < AUTO_REPLY_COOLDOWN_MS) return;
    autoReplyCooldowns.set(message.author.id, now);
    bumpStat("autoRepliesSent");

    const keyEmbed = new EmbedBuilder()
        .setColor(EMBER).setTitle("🔑 How to Get Your Void Hub Key")
        .setDescription(
            "Follow these steps to generate and activate your key:\n\n" +
            "**1.** Execute/load the **loadstring** in your executor.\n" +
            "**2.** The **Panda Authentication (PUSL-V4)** gate appears — copy the key link.\n" +
            "**3.** Complete the verification steps in your browser to receive your key.\n" +
            "**4.** Paste the generated key back into the script — **Knox Security** validates it (HWID locked).\n\n" +
            `💳 **Want 2–21 Days + Multi-Account Slots?** Pay to \`${UPI_ID}\` and run \`/buy\` or \`/payment\`.`
        )
        .setFooter({ text: `VOID HUB HELPER • Auto-Support • ${VERSION}` });
    try {
        await message.reply({ embeds: [keyEmbed], allowedMentions: { repliedUser: true } });
    } catch (e) { console.error("[Void Hub] auto-reply failed:", e); }
});

// ─────────────────────────────────────────────────────────────
//  INTERACTIONS
// ─────────────────────────────────────────────────────────────
client.on("interactionCreate", async (interaction) => {
    try {
        // ── Plan buttons → payment modal ──
        if (interaction.isButton() && interaction.customId.startsWith("pay_modal:")) {
            const plan = PLANS[interaction.customId.split(":")[1]];
            if (!plan) return interaction.reply({ content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan));
        }

        // ── Payment approve/reject buttons (in verify channel) ──
        if (interaction.isButton() && interaction.customId.startsWith("pay_action:")) {
            const [, action, paymentId] = interaction.customId.split(":");
            if (!isAdmin(interaction.member)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
            const d = loadDB();
            let payment = null, owner = null;
            for (const u of Object.values(d.users)) {
                const p = u.payments.find((x) => x.id === paymentId);
                if (p) { payment = p; owner = u; break; }
            }
            if (!payment) return interaction.reply({ content: "❌ Payment not found.", ephemeral: true });
            if (payment.status !== "pending") return interaction.reply({ content: `⚠️ Already ${payment.status}.`, ephemeral: true });

            if (action === "approve") {
                const plan = PLANS[payment.planId];
                owner.plan = payment.planId;
                owner.planExpiresAt = Date.now() + plan.daysNumber * 86400000;
                owner.hwidSlots = plan.hwidSlotsNumber;
                payment.status = "approved";
                payment.reviewedAt = Date.now();
                payment.reviewedBy = interaction.user.id;
                saveDB();
                bumpStat("paymentsApproved");
                if (BUYER_ROLE_ID) {
                    const member = await interaction.guild.members.fetch(owner.id).catch(() => null);
                    if (member) await member.roles.add(BUYER_ROLE_ID).catch(() => {});
                }
                await interaction.update({ embeds: [buildPaymentEmbed(payment)], components: [] });
                await logAction(interaction.guild, "✅ Payment Approved",
                    `**User:** <@${owner.id}>\n**Plan:** ${plan.name} · ${plan.price}\n**Payment:** \`${payment.id}\`\n**Admin:** <@${interaction.user.id}>`, KNOX);
            } else if (action === "reject") {
                payment.status = "rejected";
                payment.reviewedAt = Date.now();
                payment.reviewedBy = interaction.user.id;
                saveDB();
                bumpStat("paymentsRejected");
                await interaction.update({ embeds: [buildPaymentEmbed(payment)], components: [] });
                await logAction(interaction.guild, "❌ Payment Rejected",
                    `**User:** <@${owner.id}>\n**Payment:** \`${payment.id}\`\n**Admin:** <@${interaction.user.id}>`, EMBER);
            }
            return;
        }

        // ── Ticket close button ──
        if (interaction.isButton() && interaction.customId.startsWith("ticket_close:")) {
            const chId = interaction.customId.split(":")[1];
            const ch = interaction.guild.channels.cache.get(chId)
                || await interaction.guild.channels.fetch(chId).catch(() => null);
            if (!ch) return interaction.reply({ content: "❌ Ticket channel not found.", ephemeral: true });
            const canClose = isAdmin(interaction.member)
                || ch.permissionsFor(interaction.member)?.has(PermissionFlagsBits.SendMessages);
            if (!canClose) return interaction.reply({ content: "❌ You can't close this ticket.", ephemeral: true });
            await interaction.reply({ content: "🔒 Closing ticket in 5 seconds..." });
            await interaction.message.edit({ components: [] }).catch(() => {});
            setTimeout(() => ch.delete().catch(() => {}), 5000);
            await logAction(interaction.guild, "🔒 Ticket Closed",
                `**Channel:** #${ch.name}\n**Closed by:** <@${interaction.user.id}>`, INK);
            return;
        }

        // ── Suggestion vote buttons ──
        if (interaction.isButton() && interaction.customId.startsWith("suggest_vote:")) {
            const [, dir, suggestionId] = interaction.customId.split(":");
            const d = loadDB();
            const s = d.suggestions[suggestionId];
            if (!s) return interaction.reply({ content: "❌ Suggestion not found.", ephemeral: true });
            const uid = interaction.user.id;
            s.upvotes = s.upvotes.filter((id) => id !== uid);
            s.downvotes = s.downvotes.filter((id) => id !== uid);
            if (dir === "up") s.upvotes.push(uid);
            else if (dir === "down") s.downvotes.push(uid);
            saveDB();
            const ch = interaction.guild.channels.cache.get(s.channelId)
                || await interaction.guild.channels.fetch(s.channelId).catch(() => null);
            if (ch) {
                const msg = await ch.messages.fetch(s.messageId).catch(() => null);
                if (msg) await msg.edit({ embeds: [buildSuggestionEmbed(s)], components: suggestionButtons(s) }).catch(() => {});
            }
            return interaction.reply({ content: dir === "up" ? "👍 Upvoted" : "👎 Downvoted", ephemeral: true });
        }

        // ── Slash commands ──
        if (interaction.isChatInputCommand()) {
            if (!checkCooldown(interaction.user.id)) {
                return interaction.reply({ content: "⏳ Slow down a moment before running another command.", ephemeral: true });
            }
            bumpCommandStat(interaction.commandName);

            // ══════════ EXISTING COMMANDS ══════════
            if (interaction.commandName === "script") {
                return interaction.reply({
                    embeds: [baseEmbed("⚡ Void Hub · Script",
                        `Pick a script from the dropdown below.\n**Founder:** \`${FOUNDER}\`\n**Security:** Knox Security + Panda Auth\n**Plans:** Silver ₹10 · Gold ₹30 · Platinum ₹100\n**Beyond the Limits.**`)],
                    components: [menu("pick_script", "⚡ Select a script...")],
                });
            }
            if (interaction.commandName === "key") {
                return interaction.reply({
                    embeds: [baseEmbed("🔑 Void Hub · Panda Auth Key Flow",
                        "Pick a script below to see the step-by-step **Panda Authentication (PUSL-V4)** + **Knox Security** key flow.\n\nWant 2–21 days access? Run `/buy` for Silver, Gold, or Platinum plans.")],
                    components: [menu("pick_key", "🔑 Select a script...")],
                });
            }
            if (interaction.commandName === "buy") {
                return interaction.reply({ embeds: [buildPlansEmbed()], components: planButtons(), ephemeral: true });
            }
            if (interaction.commandName === "payment") {
                return interaction.reply({
                    embeds: [baseEmbed("🧾 Void Hub · Submit Payment",
                        `Select the plan you paid for below, then enter your **UTR / Transaction ID**.\n\n**UPI ID:** \`${UPI_ID}\``)],
                    components: [paymentPlanSelect()],
                    ephemeral: true,
                });
            }
            if (interaction.commandName === "status") {
                await interaction.deferReply();
                await refreshHealth();
                const raw = endpointHealth.raw, panda = endpointHealth.panda;
                const embed = new EmbedBuilder()
                    .setColor(raw.ok ? KNOX : EMBER).setTitle("📡 Void Hub · Live Endpoint Status")
                    .addFields(
                        { name: "⚡ GitHub MAIN Script", value: raw.ok ? `🟢 ONLINE · ${raw.latency}ms (HTTP ${raw.status})` : `🔴 OFFLINE (HTTP ${raw.status})`, inline: false },
                        { name: "🔐 Panda Auth PUSL-V4 Library", value: panda.ok ? `🟢 ONLINE · ${panda.latency}ms (HTTP ${panda.status})` : `🔴 OFFLINE (HTTP ${panda.status})`, inline: false },
                        { name: "🛡 Security Layer", value: "Knox Security · HWID Locked · Encrypted Validation", inline: false },
                        { name: "💳 Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\n**UPI:** \`${UPI_ID}\``, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.editReply({ embeds: [embed], components: [linkButtons()] });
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
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "hitfix") {
                const embed = new EmbedBuilder()
                    .setColor(PANDA).setTitle("⚙ Void Hub v1.4.0 · Dynamic Common Hit Fix")
                    .setDescription("Madium's latest Blox Fruits update rotates hit remotes under `ReplicatedStorage.Common` (`109`, `241`, etc.) with a 6-argument packet.\n\nVoid Hub hooks `__namecall` to auto-capture the live remote, encrypted string, seed, and token.")
                    .addFields(
                        { name: "📦 Captured Packet Shape", value: "```lua\nCommon[currentRemote]:FireServer(\n  \"ZM'Zmoa{|mz@a|\", -- enc\n  15986365,            -- seed\n  targetPart,          -- LeftHand / RightHand / HRP\n  {},                  -- arg4\n  nil,                 -- arg5\n  \"232948a0\"           -- 8-char token\n)\n```" },
                        { name: "⚔ Attack Trigger", value: "`Modules.Net[\"RE/RegisterAttack\"]:FireServer(1, 4)` + fallback `RE/RegisterHit`" },
                        { name: "💡 Tip", value: "Hit one NPC manually after injecting so the hook captures the newest token, or paste the current token in **Combat → Hit Token**." },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "security") {
                const embed = new EmbedBuilder()
                    .setColor(KNOX).setTitle("🛡 Void Hub · Knox Security & Panda Auth")
                    .setDescription("Every key is protected by **Knox Security** and verified through **Panda Authentication (PUSL-V4)**.")
                    .addFields(
                        { name: "🔐 Panda Auth Flow", value: "Load script → Panda Auth link appears → complete verification → key issued", inline: false },
                        { name: "🛡 Knox Security", value: "HWID locking · Encrypted key validation · Anti-tamper · Real-time revocation of leaked keys", inline: false },
                        { name: "💳 Plans", value: `🥈 Silver ${PLANS.silver.summary}\n🥇 Gold ${PLANS.gold.summary}\n💎 Platinum ${PLANS.platinum.summary}`, inline: false },
                        { name: "⚠️ Avoid Fake Scripts", value: `Only use the official MAIN endpoint or the Discord: ${DISCORD_INVITE}`, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Secured by Knox Security` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "changelog") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle(`📜 Void Hub Changelog · ${VERSION}`)
                    .setDescription(
                        "**v1.4.0 — Extended Edition**\n" +
                        "• Persistent JSON data store (`data/vh-data.json`)\n" +
                        "• `/profile`, `/ticket`, `/close`, `/trial`, `/redeem`, `/gencode`\n" +
                        "• `/suggest` with live voting · `/faq` · `/stats` · `/history`\n" +
                        "• `/vouch`, `/announce`, `/ping`, `/config`\n" +
                        "• Admin payment **Approve / Reject** workflow with auto-role\n" +
                        "• Auto-expire plans (hourly sweep)\n" +
                        "• Anti-scam message detection + audit logging\n\n" +
                        "**v1.3.0 — Silver / Gold / Platinum Plans + Payment Verify**\n" +
                        "• Added ₹10 Silver (2 Days · 3 Accounts)\n" +
                        "• Added ₹30 Gold (7 Days · 5 Accounts)\n" +
                        "• Added ₹100 Platinum (3 Weeks · 10 Accounts)\n" +
                        "• Auto payment verify channel: `1586951241294946365`\n\n" +
                        "**v1.2.0 — Dynamic Common Hit Engine**\n" +
                        "• Rotating `ReplicatedStorage.Common` (`241` / `109`) capture via `__namecall`\n" +
                        "• 6-argument hit packet + 8-char token sync\n" +
                        "• `RE/RegisterAttack(1, 4)` + `RE/RegisterHit` fallback\n\n" +
                        "**v1.0.0**\n• Initial Blox Fruits release by riely_doodle"
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "credits") {
                const embed = new EmbedBuilder()
                    .setColor(INK).setTitle("🏆 Void Hub Credits")
                    .setDescription(
                        `**Founder & Lead Developer:** \`${FOUNDER}\`\n` +
                        `**Version:** ${VERSION}\n` +
                        `**Security:** Knox Security + Panda Authentication\n` +
                        `**Community:** [discord.gg/EhMmF5Yafe](${DISCORD_INVITE})\n` +
                        `**Website:** [Void Hub](${WEBSITE_URL})\n` +
                        `**Plans:** Silver ₹10 · Gold ₹30 · Platinum ₹100`
                    )
                    .setFooter({ text: "Void Hub · Beyond the Limits" }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "website") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("🌐 Void Hub Official Website")
                    .setDescription(`Visit the site for keys, plans, features, security, and credits:\n**${WEBSITE_URL}**`)
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
            if (interaction.commandName === "help") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("🛠 Void Hub · Help Menu")
                    .setDescription(
                        "**Core Commands**\n" +
                        "`/script` · `/key` · `/buy` · `/payment` · `/status`\n" +
                        "`/features` · `/hitfix` · `/security` · `/changelog`\n" +
                        "`/credits` · `/website` · `/help` · `/ping`\n\n" +
                        "**Account & Purchases**\n" +
                        "`/profile` — your plan & expiry\n" +
                        "`/history` — your payment history\n" +
                        "`/trial` — one-time 1-day free trial\n" +
                        "`/redeem` — redeem a promo code\n" +
                        "`/vouch` — leave a vouch\n\n" +
                        "**Support & Community**\n" +
                        "`/ticket` — open support ticket\n" +
                        "`/close` — close current ticket\n" +
                        "`/suggest` — submit a suggestion\n" +
                        "`/faq` — frequently asked questions\n" +
                        "`/stats` — bot statistics\n\n" +
                        "**Admin Only**\n" +
                        "`/gencode` · `/announce` · `/config`\n\n" +
                        "💬 **Just ask \"where key?\" in chat** — the bot auto-replies with key steps."
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            // ══════════ NEW COMMANDS ══════════
            if (interaction.commandName === "profile") {
                const targetUser = interaction.options.getUser("user");
                let target = interaction.user;
                if (targetUser && targetUser.id !== interaction.user.id) {
                    if (!isAdmin(interaction.member)) return interaction.reply({ content: "❌ You can only view your own profile.", ephemeral: true });
                    target = targetUser;
                }
                const u = getUser(target.id);
                const now = Date.now();
                const active = u.plan && u.planExpiresAt && u.planExpiresAt > now;
                const plan = active ? PLANS[u.plan] : null;
                const embed = new EmbedBuilder()
                    .setColor(active ? plan.color : INK)
                    .setTitle(`👤 ${target.username} · Void Hub Profile`)
                    .setThumbnail(target.displayAvatarURL())
                    .addFields(
                        { name: "Plan", value: active ? `${plan.emoji} ${plan.name}` : "❌ No active plan", inline: true },
                        { name: "Expires", value: active ? `<t:${Math.floor(u.planExpiresAt / 1000)}:R>` : "—", inline: true },
                        { name: "HWID Slots", value: active ? `${u.hwidSlots}` : "0", inline: true },
                        { name: "Trial Used", value: u.trialUsed ? "Yes" : "No", inline: true },
                        { name: "Payments", value: `${u.payments.length}`, inline: true },
                        { name: "Vouches", value: `${u.vouches.length}`, inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · User ID: ${target.id}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            if (interaction.commandName === "ticket") {
                const reason = interaction.options.getString("reason") || "No reason provided";
                const sanitized = interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || "user";
                const existing = interaction.guild.channels.cache.find((c) => c.name === `ticket-${sanitized}`);
                if (existing) return interaction.reply({ content: `🎫 You already have an open ticket: <#${existing.id}>`, ephemeral: true });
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
                    await ch.send({ content: `<@${interaction.user.id}>${ADMIN_ROLE_ID ? ` <@&${ADMIN_ROLE_ID}>` : ""}`, embeds: [embed], components: [row] });
                    await logAction(interaction.guild, "🎫 Ticket Opened",
                        `**User:** <@${interaction.user.id}>\n**Channel:** <#${ch.id}>\n**Reason:** ${reason}`, EMBER);
                    return interaction.reply({ content: `✅ Ticket opened: <#${ch.id}>`, ephemeral: true });
                } catch (e) {
                    console.error("[Void Hub] ticket create failed:", e);
                    return interaction.reply({ content: "❌ Could not create ticket. Check my permissions.", ephemeral: true });
                }
            }

            if (interaction.commandName === "close") {
                const ch = interaction.channel;
                if (!ch.name.startsWith("ticket-")) return interaction.reply({ content: "❌ This is not a ticket channel.", ephemeral: true });
                const canClose = isAdmin(interaction.member) || ch.permissionsFor(interaction.member)?.has(PermissionFlagsBits.SendMessages);
                if (!canClose) return interaction.reply({ content: "❌ You can't close this ticket.", ephemeral: true });
                await interaction.reply({ content: "🔒 Closing ticket in 5 seconds..." });
                setTimeout(() => ch.delete().catch(() => {}), 5000);
                await logAction(interaction.guild, "🔒 Ticket Closed",
                    `**Channel:** #${ch.name}\n**Closed by:** <@${interaction.user.id}>`, INK);
                return;
            }

            if (interaction.commandName === "trial") {
                const u = getUser(interaction.user.id);
                if (u.trialUsed) return interaction.reply({ content: "❌ You've already claimed your free trial.", ephemeral: true });
                if (u.plan && u.planExpiresAt > Date.now()) return interaction.reply({ content: "❌ You already have an active plan. Trial is for new users only.", ephemeral: true });
                u.trialUsed = true;
                u.plan = "silver";
                u.planExpiresAt = Date.now() + 24 * 60 * 60 * 1000;
                u.hwidSlots = 1;
                saveDB();
                bumpStat("trialClaims");
                if (TRIAL_ROLE_ID) await interaction.member.roles.add(TRIAL_ROLE_ID).catch(() => {});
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
                return interaction.reply({ embeds: [embed] });
            }

            if (interaction.commandName === "redeem") {
                const code = interaction.options.getString("code").toUpperCase().trim();
                const d = loadDB();
                const c = d.redeemCodes[code];
                if (!c) return interaction.reply({ content: "❌ Invalid code.", ephemeral: true });
                if (c.expiresAt && c.expiresAt < Date.now()) return interaction.reply({ content: "❌ This code has expired.", ephemeral: true });
                if (c.uses >= c.maxUses) return interaction.reply({ content: "❌ This code has reached its max uses.", ephemeral: true });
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
                if (BUYER_ROLE_ID) await interaction.member.roles.add(BUYER_ROLE_ID).catch(() => {});
                const plan = PLANS[c.plan];
                await logAction(interaction.guild, "🎟 Code Redeemed",
                    `**User:** <@${interaction.user.id}>\n**Code:** \`${code}\`\n**Plan:** ${plan.name}`, plan.color);
                return interaction.reply({
                    embeds: [new EmbedBuilder().setColor(plan.color).setTitle("🎉 Code Redeemed")
                        .setDescription(`**Plan:** ${plan.emoji} ${plan.name}\n**Duration:** ${c.durationDays} Days\n**HWID Slots:** ${c.hwidSlots}\n**Expires:** <t:${Math.floor(u.planExpiresAt / 1000)}:R>`)
                        .setFooter({ text: `Void Hub ${VERSION} · Redeem` })],
                    ephemeral: true,
                });
            }

            if (interaction.commandName === "gencode") {
                if (!isAdmin(interaction.member)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const planId = interaction.options.getString("plan");
                const maxUses = interaction.options.getInteger("uses");
                const durationDays = interaction.options.getInteger("duration_days");
                const expiresInDays = interaction.options.getInteger("expires_in_days") || 7;
                const plan = PLANS[planId];
                if (!plan) return interaction.reply({ content: "❌ Invalid plan.", ephemeral: true });
                const code = generateCode();
                const d = loadDB();
                d.redeemCodes[code] = {
                    code, plan: planId, maxUses, uses: 0, durationDays,
                    hwidSlots: plan.hwidSlotsNumber,
                    createdBy: interaction.user.id, createdAt: Date.now(),
                    expiresAt: Date.now() + expiresInDays * 86400000,
                };
                saveDB();
                return interaction.reply({
                    content: `✅ Code generated: \`${code}\`\n**Plan:** ${plan.name} · **Uses:** ${maxUses} · **Duration:** ${durationDays} days · **Expires:** <t:${Math.floor(d.redeemCodes[code].expiresAt / 1000)}:R>`,
                    ephemeral: true,
                });
            }

            if (interaction.commandName === "suggest") {
                const content = interaction.options.getString("content");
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
                if (!SUGGESTION_CHANNEL_ID) return interaction.reply({ content: "✅ Suggestion saved (no suggestion channel configured).", ephemeral: true });
                const ch = interaction.guild.channels.cache.get(SUGGESTION_CHANNEL_ID)
                    || await interaction.guild.channels.fetch(SUGGESTION_CHANNEL_ID).catch(() => null);
                if (!ch) return interaction.reply({ content: "⚠️ Suggestion channel not found.", ephemeral: true });
                const msg = await ch.send({ embeds: [buildSuggestionEmbed(s)], components: suggestionButtons(s) });
                s.messageId = msg.id;
                saveDB();
                return interaction.reply({ content: `✅ Suggestion posted in <#${ch.id}>.`, ephemeral: true });
            }

            if (interaction.commandName === "faq") {
                const embed = new EmbedBuilder()
                    .setColor(LIME).setTitle("❓ Void Hub · FAQ")
                    .addFields(
                        { name: "🔑 How do I get a key?", value: "Run `/script`, copy the loadstring, execute it. Panda Auth gate appears → complete verification → key issued.", inline: false },
                        { name: "🆓 Is it free?", value: "One-time **free trial** via `/trial` (1 day, 1 slot). Paid plans: Silver ₹10, Gold ₹30, Platinum ₹100. See `/buy`.", inline: false },
                        { name: "⏱ How long do keys last?", value: "Silver 2 days · Gold 7 days · Platinum 21 days. Expiry shown in `/profile`.", inline: false },
                        { name: "👥 How many accounts?", value: "Silver 3 · Gold 5 · Platinum 10 (HWID-locked slots).", inline: false },
                        { name: "🛡 Is it safe?", value: "Knox Security + Panda Auth PUSL-V4. HWID locked, encrypted, anti-tamper.", inline: false },
                        { name: "💳 Payment methods?", value: `UPI only → \`${UPI_ID}\`. Submit UTR via \`/payment\`.`, inline: false },
                        { name: "🔁 Key expired?", value: "Renew via `/buy` or use a promo code via `/redeem`.", inline: false },
                        { name: "💬 Need help?", value: `Open a ticket via \`/ticket\` or join ${DISCORD_INVITE}`, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · FAQ` }).setTimestamp();
                return interaction.reply({ embeds: [embed] });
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
                        { name: "📝 Suggestions", value: `${Object.keys(d.suggestions).length}`, inline: true },
                        { name: "⚡ Commands Run", value: `${Object.values(d.stats.commands).reduce((a, b) => a + b, 0)}`, inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Stats` }).setTimestamp();
                return interaction.reply({ embeds: [embed] });
            }

            if (interaction.commandName === "history") {
                const u = getUser(interaction.user.id);
                if (u.payments.length === 0) return interaction.reply({ content: "📭 You have no payments yet. Run `/buy` to see plans.", ephemeral: true });
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("🧾 Your Payment History")
                    .setDescription(u.payments.slice(-10).reverse().map((p) => {
                        const plan = PLANS[p.planId] || PLANS.silver;
                        const emoji = p.status === "approved" ? "✅" : p.status === "rejected" ? "❌" : "⏳";
                        return `${emoji} **${plan.name}** · ${plan.price} · \`${p.utr}\` · <t:${Math.floor(p.submittedAt / 1000)}:R>`;
                    }).join("\n"))
                    .setFooter({ text: `Void Hub ${VERSION} · Showing last ${Math.min(u.payments.length, 10)} of ${u.payments.length}` }).setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            if (interaction.commandName === "vouch") {
                const rating = interaction.options.getInteger("rating");
                const message = interaction.options.getString("message");
                const u = getUser(interaction.user.id);
                const recent = u.vouches.find((v) => Date.now() - v.at < 86400000);
                if (recent) return interaction.reply({ content: "⏳ You can only vouch once per day.", ephemeral: true });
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
                if (VOUCH_CHANNEL_ID && interaction.guild) {
                    const ch = interaction.guild.channels.cache.get(VOUCH_CHANNEL_ID)
                        || await interaction.guild.channels.fetch(VOUCH_CHANNEL_ID).catch(() => null);
                    if (ch && ch.isTextBased()) { await ch.send({ embeds: [embed] }).catch(() => {}); posted = true; }
                }
                return interaction.reply({ content: posted ? "✅ Vouch posted!" : "✅ Vouch saved (no vouch channel configured).", ephemeral: true });
            }

            if (interaction.commandName === "announce") {
                if (!isAdmin(interaction.member)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const message = interaction.options.getString("message");
                const ping = interaction.options.getBoolean("ping_everyone") || false;
                if (!ANNOUNCE_CHANNEL_ID) return interaction.reply({ content: "❌ No announce channel configured.", ephemeral: true });
                const ch = interaction.guild.channels.cache.get(ANNOUNCE_CHANNEL_ID)
                    || await interaction.guild.channels.fetch(ANNOUNCE_CHANNEL_ID).catch(() => null);
                if (!ch) return interaction.reply({ content: "❌ Announce channel not found.", ephemeral: true });
                const embed = new EmbedBuilder()
                    .setColor(EMBER).setTitle("📢 Void Hub Announcement")
                    .setDescription(message)
                    .setFooter({ text: `Void Hub ${VERSION} · ${FOUNDER}` }).setTimestamp();
                await ch.send({ content: ping ? "@everyone" : undefined, embeds: [embed] });
                return interaction.reply({ content: `✅ Announcement sent to <#${ch.id}>.`, ephemeral: true });
            }

            if (interaction.commandName === "ping") {
                return interaction.reply({ content: `🏓 Pong! Latency: ${client.ws.ping}ms` });
            }

            if (interaction.commandName === "config") {
                if (!isAdmin(interaction.member)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const fmt = (id, type = "channel") => {
                    if (!id) return "❌ Not set";
                    return type === "role" ? `<@&${id}>` : `<#${id}>`;
                };
                const embed = new EmbedBuilder()
                    .setColor(INK).setTitle("⚙ Void Hub · Configuration")
                    .addFields(
                        { name: "Version", value: VERSION, inline: true },
                        { name: "Founder", value: FOUNDER, inline: true },
                        { name: "Payment Channel", value: fmt(PAYMENT_CHANNEL_ID), inline: true },
                        { name: "Admin Role", value: ADMIN_ROLE_ID ? fmt(ADMIN_ROLE_ID, "role") : "❌ Not set (using Discord Administrator)", inline: true },
                        { name: "Ticket Category", value: fmt(TICKET_CATEGORY_ID), inline: true },
                        { name: "Log Channel", value: fmt(LOG_CHANNEL_ID), inline: true },
                        { name: "Announce Channel", value: fmt(ANNOUNCE_CHANNEL_ID), inline: true },
                        { name: "Vouch Channel", value: fmt(VOUCH_CHANNEL_ID), inline: true },
                        { name: "Suggestion Channel", value: fmt(SUGGESTION_CHANNEL_ID), inline: true },
                        { name: "Buyer Role", value: BUYER_ROLE_ID ? fmt(BUYER_ROLE_ID, "role") : "❌ Not set", inline: true },
                        { name: "Trial Role", value: TRIAL_ROLE_ID ? fmt(TRIAL_ROLE_ID, "role") : "❌ Not set", inline: true },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Config` }).setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
        }

        // ── Select menu from /payment → modal ──
        if (interaction.isStringSelectMenu() && interaction.customId === "pick_payment_plan") {
            const plan = PLANS[interaction.values[0]];
            if (!plan) return interaction.reply({ content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan));
        }

        // ── Payment modal submission ──
        if (interaction.isModalSubmit() && interaction.customId.startsWith("payment_modal:")) {
            const planId = interaction.customId.split(":")[1];
            const plan = PLANS[planId] || PLANS.silver;
            const utr = interaction.fields.getTextInputValue("utr");
            const roblox = interaction.fields.getTextInputValue("roblox") || "None";

            const paymentId = `P-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            const payment = {
                id: paymentId,
                userId: interaction.user.id,
                username: interaction.user.tag,
                planId: plan.id,
                utr, roblox,
                status: "pending",
                submittedAt: Date.now(),
                reviewedAt: null, reviewedBy: null,
            };
            getUser(interaction.user.id).payments.push(payment);
            saveDB();
            bumpStat("paymentsSubmitted");

            const embed = buildPaymentEmbed(payment);
            let sentToVerify = false;

            if (PAYMENT_CHANNEL_ID && interaction.guild) {
                const ch = interaction.guild.channels.cache.get(PAYMENT_CHANNEL_ID)
                    || await interaction.guild.channels.fetch(PAYMENT_CHANNEL_ID).catch(() => null);
                if (ch && ch.isTextBased()) {
                    const row = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`pay_action:approve:${paymentId}`).setLabel("Approve").setEmoji("✅").setStyle(ButtonStyle.Success),
                        new ButtonBuilder().setCustomId(`pay_action:reject:${paymentId}`).setLabel("Reject").setEmoji("❌").setStyle(ButtonStyle.Danger),
                    );
                    await ch.send({ embeds: [embed], components: [row] }).catch(() => {});
                    sentToVerify = true;
                }
            }
            if (!sentToVerify && interaction.guild) {
                const verifyChannel = interaction.guild.channels.cache.find((c) => c.name === "payment-verify" && c.isTextBased());
                if (verifyChannel) {
                    const row = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`pay_action:approve:${paymentId}`).setLabel("Approve").setEmoji("✅").setStyle(ButtonStyle.Success),
                        new ButtonBuilder().setCustomId(`pay_action:reject:${paymentId}`).setLabel("Reject").setEmoji("❌").setStyle(ButtonStyle.Danger),
                    );
                    await verifyChannel.send({ embeds: [embed], components: [row] }).catch(() => {});
                    sentToVerify = true;
                }
            }

            return interaction.reply({
                content:
                    `✅ **${plan.name} payment submitted!**\n` +
                    `**Plan:** ${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}\n` +
                    `**UTR:** \`${utr}\`\n` +
                    `**Payment ID:** \`${paymentId}\`\n` +
                    (sentToVerify
                        ? "Your submission was sent to **#payment-verify**. Admin will approve shortly."
                        : `Could not auto-post to payment-verify channel. Please paste this UTR in a ticket at ${DISCORD_INVITE}`),
                ephemeral: true,
            });
        }

        // ── Script / key select menus ──
        if (interaction.isStringSelectMenu()) {
            const entry = byValue[interaction.values[0]];
            if (!entry) return interaction.reply({ content: "❌ Unknown selection.", ephemeral: true });

            if (interaction.customId === "pick_script") {
                const embed = new EmbedBuilder()
                    .setColor(INK).setTitle(`${entry.emoji} ${entry.label} · Official Script`)
                    .setDescription("```lua\n" + LOADSTRING + "\n```")
                    .addFields(
                        { name: "🔗 Raw Endpoint", value: RAW_URL, inline: false },
                        { name: "🔑 Key System", value: "Panda Authentication (PUSL-V4) + Knox Security", inline: true },
                        { name: "🏆 Founder", value: `\`${FOUNDER}\``, inline: true },
                        { name: "📌 Version", value: `${VERSION} · Dynamic Common Hit Fix`, inline: true },
                        { name: "💳 Paid Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\nRun \`/buy\` to purchase.`, inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Beyond the Limits` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()], ephemeral: true });
            }
            if (interaction.customId === "pick_key") {
                const embed = new EmbedBuilder()
                    .setColor(KNOX).setTitle(`${entry.emoji} ${entry.label} · How to Get Your Key`)
                    .setDescription(
                        "**Step 1 — Copy & run the official script in Blox Fruits:**\n" +
                        "```lua\n" + LOADSTRING + "\n```\n" +
                        "**Step 2 — Panda Auth Gate appears**\n" +
                        "The script automatically generates a **Panda Authentication** link.\n\n" +
                        "**Step 3 — Click Get Key & complete verification**\n" +
                        "Your key is issued and validated by **Knox Security** (HWID locked).\n\n" +
                        "**Step 4 — Paste the key & unlock Void Hub**\n\n" +
                        `💳 **Want 2–21 Days + Multi-Account Slots?**\nPay to \`${UPI_ID}\` and run \`/payment\` or \`/buy\`.`
                    )
                    .addFields(
                        { name: "🔐 Panda Auth Fallback", value: PANDA_FALLBACK_URL, inline: false },
                        { name: "🛡 Security", value: "Knox Security · Encrypted validation · Anti-tamper", inline: false },
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Secured by Knox Security` }).setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()], ephemeral: true });
            }
        }
    } catch (e) {
        console.error("[Void Hub] interaction error:", e);
        if (interaction.isRepliable()) {
            const payload = { content: "❌ Something broke. Try again.", ephemeral: true };
            try {
                if (interaction.replied || interaction.deferred) await interaction.followUp(payload);
                else await interaction.reply(payload);
            } catch { /* swallow */ }
        }
    }
});

// ─────────────────────────────────────────────────────────────
//  HTTP HEALTH SERVER
// ─────────────────────────────────────────────────────────────
if (process.env.PORT) {
    http.createServer((req, res) => {
        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end(`Void Hub bot alive · ${VERSION} · Silver/Gold/Platinum · Verify channel ${PAYMENT_CHANNEL_ID}`);
    }).listen(process.env.PORT, "0.0.0.0", () => {
        console.log(`[Void Hub] HTTP health server on port ${process.env.PORT}`);
    });
}

process.on("SIGTERM", () => client.destroy());
process.on("SIGINT", () => client.destroy());
process.on("unhandledRejection", (err) => console.error("[Void Hub] Unhandled rejection:", err));

client.login(TOKEN);
