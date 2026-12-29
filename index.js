// index.js — Void Hub Discord Bot · Beyond the Limits · v1.4.0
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
    TextInputStyle
} = require("discord.js");

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID || null;
const PAYMENT_CHANNEL_ID = process.env.PAYMENT_CHANNEL_ID || "1586951241294946365";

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

const SCRIPTS = [{ label: "Blox Fruits", value: "blox_fruits", emoji: "🍇", desc: "Void Hub · Blox Fruits · v1.4.0" }];
const byValue = Object.fromEntries(SCRIPTS.map((s) => [s.value, s]));

// ─────────────────────────── DATABASE ───────────────────────────
const DB_PATH = path.join(__dirname, "data.json");
let db = { payments: {}, keys: {}, stats: { approved: 0, rejected: 0, totalPayments: 0 } };

function loadDB() {
    try {
        if (fs.existsSync(DB_PATH)) db = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
        db.payments ||= {};
        db.keys ||= {};
        db.stats ||= { approved: 0, rejected: 0, totalPayments: 0 };
    } catch (e) { console.error("[Void Hub] DB load failed:", e); }
}
let saveTimer = null;
function saveDB() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
        saveTimer = null;
        try { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2)); }
        catch (e) { console.error("[Void Hub] DB save failed:", e); }
    }, 250);
}

function nextPaymentId() {
    db.stats.totalPayments = (db.stats.totalPayments || 0) + 1;
    return "P" + String(db.stats.totalPayments).padStart(4, "0");
}
function generateKey() {
    const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase();
    return `VOID-${seg()}-${seg()}-${seg()}`;
}
function isAdmin(interaction) {
    if (!interaction.guild) return false;
    const perms = interaction.memberPermissions;
    return !!(perms && (perms.has("Administrator") || perms.has("ManageGuild")));
}

// ─────────────────────────── HEALTH ───────────────────────────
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
    endpointHealth.raw = raw;
    endpointHealth.panda = panda;
}

// ─────────────────────────── SLASH COMMANDS ───────────────────────────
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
    // NEW
    new SlashCommandBuilder().setName("mykeys").setDescription("View your Void Hub keys and expiry"),
    new SlashCommandBuilder()
        .setName("verify")
        .setDescription("Admin: re-show a payment submission with approve/reject buttons")
        .addStringOption((o) => o.setName("payment_id").setDescription("Payment ID (e.g., P0001)").setRequired(true)),
    new SlashCommandBuilder().setName("pending").setDescription("Admin: list pending payment submissions"),
    new SlashCommandBuilder()
        .setName("revoke")
        .setDescription("Admin: revoke a key")
        .addStringOption((o) => o.setName("key").setDescription("Key to revoke").setRequired(true))
        .addStringOption((o) => o.setName("reason").setDescription("Reason").setRequired(false)),
    new SlashCommandBuilder().setName("stats").setDescription("Admin: Void Hub bot stats"),
].map((c) => c.toJSON());

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const cooldowns = new Map();
const COOLDOWN_MS = 3000;
function checkCooldown(userId) {
    const now = Date.now();
    const last = cooldowns.get(userId) || 0;
    if (now - last < COOLDOWN_MS) return false;
    cooldowns.set(userId, now);
    return true;
}
const paymentCooldowns = new Map();
const PAYMENT_COOLDOWN_MS = 60_000;

// ─────────────────────────── EMBED BUILDERS ───────────────────────────
function baseEmbed(title, description) {
    return new EmbedBuilder()
        .setColor(EMBER)
        .setTitle(title)
        .setDescription(description)
        .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER} · Beyond the Limits` })
        .setTimestamp();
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
        .setCustomId(customId)
        .setPlaceholder(placeholder)
        .addOptions(SCRIPTS.map((s) => ({ label: s.label, value: s.value, description: s.desc, emoji: s.emoji })));
    return new ActionRowBuilder().addComponents(select);
}

function buildPaymentModal(plan) {
    const modal = new ModalBuilder()
        .setCustomId(`payment_modal:${plan.id}`)
        .setTitle(`${plan.emoji} ${plan.name} Plan · ${plan.price} Payment Proof`);

    const utr = new TextInputBuilder()
        .setCustomId("utr").setLabel("UTR / Transaction ID")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("Paste your UPI UTR / Txn ID")
        .setRequired(true);

    const planField = new TextInputBuilder()
        .setCustomId("plan").setLabel("Selected Plan")
        .setStyle(TextInputStyle.Short)
        .setValue(`${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}`)
        .setRequired(true);

    const roblox = new TextInputBuilder()
        .setCustomId("roblox").setLabel(`Roblox Username(s) (${plan.accounts})`)
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder("List your Roblox usernames / HWID accounts")
        .setRequired(false);

    modal.addComponents(
        new ActionRowBuilder().addComponents(utr),
        new ActionRowBuilder().addComponents(planField),
        new ActionRowBuilder().addComponents(roblox)
    );
    return modal;
}

// ─────────────────────────── PAYMENT EMBED + ACTIONS ───────────────────────────
function buildPaymentEmbed(payment) {
    const plan = PLANS[payment.planId] || PLANS.silver;
    const statusLine = payment.status === "pending"
        ? "⏳ Pending Admin Verification"
        : payment.status === "approved"
            ? `✅ Approved by <@${payment.reviewedBy}>`
            : `❌ Rejected by <@${payment.reviewedBy}>${payment.rejectReason ? ` · ${payment.rejectReason}` : ""}`;

    const embed = new EmbedBuilder()
        .setColor(payment.status === "approved" ? KNOX : payment.status === "rejected" ? EMBER : plan.color)
        .setTitle(`${plan.emoji} ${plan.name} Payment · #${payment.id}`)
        .addFields(
            { name: "User", value: `<@${payment.userId}> (\`${payment.userTag}\`)`, inline: true },
            { name: "Plan", value: `${plan.name} · ${plan.price}`, inline: true },
            { name: "Duration", value: plan.duration, inline: true },
            { name: "Accounts Allowed", value: plan.accounts, inline: true },
            { name: "UTR / Txn ID", value: `\`${payment.utr}\``, inline: false },
            { name: "Roblox Username(s) / Note", value: payment.roblox || "None", inline: false },
            { name: "Paid To UPI", value: `\`${UPI_ID}\``, inline: true },
            { name: "Status", value: statusLine, inline: false }
        )
        .setFooter({ text: `Void Hub ${VERSION} · Payment #${payment.id}` })
        .setTimestamp();

    if (payment.key) {
        embed.addFields({ name: "🔑 Issued Key", value: `\`${payment.key}\``, inline: false });
        if (payment.expiresAt) {
            embed.addFields({ name: "⏳ Key Expires", value: `<t:${Math.floor(payment.expiresAt / 1000)}:R>`, inline: true });
        }
    }
    return embed;
}

function paymentActionButtons(payment) {
    if (payment.status !== "pending") return [];
    return [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`pay_approve:${payment.id}`).setLabel("Approve & Issue Key").setEmoji("✅").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`pay_reject:${payment.id}`).setLabel("Reject").setEmoji("❌").setStyle(ButtonStyle.Danger)
    )];
}

// ─────────────────────────── INTERACTION HANDLER ───────────────────────────
client.on("interactionCreate", async (interaction) => {
    try {
        // ===== Admin: Approve Payment =====
        if (interaction.isButton() && interaction.customId.startsWith("pay_approve:")) {
            if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
            const pid = interaction.customId.split(":")[1];
            const p = db.payments[pid];
            if (!p) return interaction.reply({ content: "❌ Payment not found.", ephemeral: true });
            if (p.status !== "pending") return interaction.reply({ content: `Already ${p.status}.`, ephemeral: true });

            const plan = PLANS[p.planId] || PLANS.silver;
            const key = generateKey();
            const issuedAt = Date.now();
            const expiresAt = issuedAt + (plan.durationDays || 2) * 86400000;

            db.keys[key] = {
                key, userId: p.userId, planId: plan.id, issuedAt, expiresAt,
                revoked: false, paymentId: p.id, reminded: false
            };
            p.status = "approved";
            p.key = key;
            p.expiresAt = expiresAt;
            p.reviewedBy = interaction.user.id;
            p.reviewedAt = Date.now();
            db.stats.approved = (db.stats.approved || 0) + 1;
            saveDB();

            // Update original payment message
            try {
                const ch = await interaction.client.channels.fetch(p.channelId);
                const msg = await ch.messages.fetch(p.messageId);
                await msg.edit({ embeds: [buildPaymentEmbed(p)], components: [] });
            } catch {}

            // DM the user
            try {
                const user = await interaction.client.users.fetch(p.userId);
                await user.send({
                    embeds: [new EmbedBuilder()
                        .setColor(KNOX)
                        .setTitle("✅ Payment Approved · Your Void Hub Key")
                        .setDescription(`Your **${plan.name}** plan payment has been approved!`)
                        .addFields(
                            { name: "🔑 Your Key", value: `\`${key}\``, inline: false },
                            { name: "📦 Plan", value: `${plan.name} · ${plan.price} · ${plan.duration}`, inline: true },
                            { name: "🖥 Accounts", value: plan.accounts, inline: true },
                            { name: "⏳ Expires", value: `<t:${Math.floor(expiresAt / 1000)}:F> (<t:${Math.floor(expiresAt / 1000)}:R>)`, inline: false },
                            { name: "📖 How to Use", value: "Run the script in Blox Fruits, paste this key into the Panda Auth prompt, and unlock Void Hub." }
                        )
                        .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                        .setTimestamp()]
                }).catch(() => {});
            } catch {}

            return interaction.reply({ content: `✅ Approved **#${p.id}**. Key \`${key}\` issued and DM'd to <@${p.userId}>.`, ephemeral: true });
        }

        // ===== Admin: Reject Payment (opens modal) =====
        if (interaction.isButton() && interaction.customId.startsWith("pay_reject:")) {
            if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
            const pid = interaction.customId.split(":")[1];
            const p = db.payments[pid];
            if (!p) return interaction.reply({ content: "❌ Payment not found.", ephemeral: true });
            if (p.status !== "pending") return interaction.reply({ content: `Already ${p.status}.`, ephemeral: true });

            const modal = new ModalBuilder().setCustomId(`reject_modal:${pid}`).setTitle(`Reject Payment #${pid}`);
            modal.addComponents(new ActionRowBuilder().addComponents(
                new TextInputBuilder().setCustomId("reason").setLabel("Rejection Reason").setStyle(TextInputStyle.Paragraph).setRequired(true)
            ));
            return interaction.showModal(modal);
        }

        // ===== Plan buttons -> open payment modal =====
        if (interaction.isButton() && interaction.customId.startsWith("pay_modal:")) {
            const planId = interaction.customId.split(":")[1];
            const plan = PLANS[planId];
            if (!plan) return interaction.reply({ content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan));
        }

        // ===== Slash commands =====
        if (interaction.isChatInputCommand()) {
            if (!checkCooldown(interaction.user.id)) {
                return interaction.reply({ content: "⏳ Slow down a moment before running another command.", ephemeral: true });
            }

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
                await refreshHealth();
                const raw = endpointHealth.raw;
                const panda = endpointHealth.panda;
                const embed = new EmbedBuilder()
                    .setColor(raw.ok ? KNOX : EMBER)
                    .setTitle("📡 Void Hub · Live Endpoint Status")
                    .addFields(
                        { name: "⚡ GitHub MAIN Script", value: raw.ok ? `🟢 ONLINE · ${raw.latency}ms (HTTP ${raw.status})` : `🔴 OFFLINE (HTTP ${raw.status})`, inline: false },
                        { name: "🔐 Panda Auth PUSL-V4 Library", value: panda.ok ? `🟢 ONLINE · ${panda.latency}ms (HTTP ${panda.status})` : `🔴 OFFLINE (HTTP ${panda.status})`, inline: false },
                        { name: "🛡 Security Layer", value: "Knox Security · HWID Locked · Encrypted Validation", inline: false },
                        { name: "💳 Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\n**UPI:** \`${UPI_ID}\``, inline: false }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "features") {
                const embed = new EmbedBuilder()
                    .setColor(LIME)
                    .setTitle("🍇 Void Hub · Blox Fruits Features")
                    .setDescription("Exclusive to **Blox Fruits** — clean, fast, and lag-free.")
                    .addFields(
                        { name: "🌾 Farming", value: "Level Farm (Nearest), Auto Quest via MobDatabase, Chest Farm", inline: true },
                        { name: "⚔ Combat", value: "Dynamic Common Hit Engine (241/109), RE/RegisterAttack (1, 4), Auto Buso / Ken", inline: true },
                        { name: "🍇 Fruits", value: "Fruit ESP, Fruit Sniper, Auto Store", inline: true },
                        { name: "👁 Visuals", value: "Player ESP, Enemy ESP, Chest ESP, Fullbright", inline: true },
                        { name: "🌊 Teleport", value: "All Islands, WalkSpeed, Instant TP", inline: true },
                        { name: "🏴‍☠️ Raid / Dungeon", value: "Raid Combat, Dungeon Combat, Lava Avoidance", inline: true }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "hitfix") {
                const embed = new EmbedBuilder()
                    .setColor(PANDA)
                    .setTitle("⚙ Void Hub · Dynamic Common Hit Fix")
                    .setDescription(
                        "Madium's latest Blox Fruits update rotates hit remotes under `ReplicatedStorage.Common` (`109`, `241`, etc.) with a 6-argument packet.\n\n" +
                        "Void Hub hooks `__namecall` to auto-capture the live remote, encrypted string, seed, and token."
                    )
                    .addFields(
                        { name: "📦 Captured Packet Shape", value: "```lua\nCommon[currentRemote]:FireServer(\n  \"ZM'Zmoa{|mz@a|\", -- enc\n  15986365,            -- seed\n  targetPart,          -- LeftHand / RightHand / HRP\n  {},                  -- arg4\n  nil,                 -- arg5\n  \"232948a0\"           -- 8-char token\n)\n```" },
                        { name: "⚔ Attack Trigger", value: "`Modules.Net[\"RE/RegisterAttack\"]:FireServer(1, 4)` + fallback `RE/RegisterHit`" },
                        { name: "💡 Tip", value: "Hit one NPC manually after injecting so the hook captures the newest token, or paste the current token in **Combat → Hit Token**." }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "security") {
                const embed = new EmbedBuilder()
                    .setColor(KNOX)
                    .setTitle("🛡 Void Hub · Knox Security & Panda Auth")
                    .setDescription("Every key is protected by **Knox Security** and verified through **Panda Authentication (PUSL-V4)**.")
                    .addFields(
                        { name: "🔐 Panda Auth Flow", value: "Load script → Panda Auth link appears → complete verification → key issued", inline: false },
                        { name: "🛡 Knox Security", value: "HWID locking · Encrypted key validation · Anti-tamper · Real-time revocation of leaked keys", inline: false },
                        { name: "💳 Plans", value: `🥈 Silver ${PLANS.silver.summary}\n🥇 Gold ${PLANS.gold.summary}\n💎 Platinum ${PLANS.platinum.summary}`, inline: false },
                        { name: "⚠️ Avoid Fake Scripts", value: `Only use the official MAIN endpoint or the Discord: ${DISCORD_INVITE}`, inline: false }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Secured by Knox Security` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "changelog") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER)
                    .setTitle(`📜 Void Hub Changelog · ${VERSION}`)
                    .setDescription(
                        "**v1.4.0 — Payment Verify + Key Delivery**\n" +
                        "• Approve/Reject buttons on payment embeds\n" +
                        "• Auto key generation + DM on approval\n" +
                        "• Persistent storage (`data.json`)\n" +
                        "• `/mykeys`, `/verify`, `/pending`, `/revoke`, `/stats`\n" +
                        "• Expiry reminder DMs\n\n" +
                        "**v1.3.0 — Silver / Gold / Platinum Plans + Payment Verify**\n" +
                        "• Added ₹10 Silver (2 Days · 3 Accounts)\n" +
                        "• Added ₹30 Gold (7 Days · 5 Accounts)\n" +
                        "• Added ₹100 Platinum (3 Weeks · 10 Accounts)\n\n" +
                        "**v1.2.0 — Dynamic Common Hit Engine**\n" +
                        "• Rotating `ReplicatedStorage.Common` (`241` / `109`) capture via `__namecall`\n" +
                        "• 6-argument hit packet + 8-char token sync\n" +
                        "• `RE/RegisterAttack(1, 4)` + `RE/RegisterHit` fallback\n\n" +
                        "**v1.0.0**\n• Initial Blox Fruits release by riely_doodle"
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "credits") {
                const embed = new EmbedBuilder()
                    .setColor(INK)
                    .setTitle("🏆 Void Hub Credits")
                    .setDescription(
                        `**Founder & Lead Developer:** \`${FOUNDER}\`\n` +
                        `**Version:** ${VERSION}\n` +
                        `**Security:** Knox Security + Panda Authentication\n` +
                        `**Community:** [discord.gg/EhMmF5Yafe](${DISCORD_INVITE})\n` +
                        `**Website:** [Void Hub](${WEBSITE_URL})\n` +
                        `**Plans:** Silver ₹10 · Gold ₹30 · Platinum ₹100`
                    )
                    .setFooter({ text: "Void Hub · Beyond the Limits" })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "website") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER)
                    .setTitle("🌐 Void Hub Official Website")
                    .setDescription(`Visit the site for keys, plans, features, security, and credits:\n**${WEBSITE_URL}**`)
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "help") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER)
                    .setTitle("🛠 Void Hub · Help Menu")
                    .setDescription(
                        "`/script` — Get the Blox Fruits loadstring\n" +
                        "`/key` — Panda Auth key instructions\n" +
                        "`/buy` — View Silver / Gold / Platinum UPI plans\n" +
                        "`/payment` — Submit UPI UTR / Transaction ID\n" +
                        "`/mykeys` — View your issued keys & expiry\n" +
                        "`/status` — Live endpoint health\n" +
                        "`/features` — Blox Fruits module list\n" +
                        "`/hitfix` — Dynamic Common Hit (241/109) info\n" +
                        "`/security` — Knox Security & Panda Auth\n" +
                        "`/changelog` — Version history\n" +
                        "`/credits` — Founder & credits\n" +
                        "`/website` — Official website link\n\n" +
                        "**Admin:** `/pending`, `/verify`, `/revoke`, `/stats`"
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            // ===== NEW: /mykeys =====
            if (interaction.commandName === "mykeys") {
                const keys = Object.values(db.keys)
                    .filter((k) => k.userId === interaction.user.id)
                    .sort((a, b) => b.issuedAt - a.issuedAt);
                if (!keys.length) {
                    return interaction.reply({ content: "You have no keys yet. Run `/buy` to purchase a plan.", ephemeral: true });
                }
                const lines = keys.slice(0, 15).map((k) => {
                    const plan = PLANS[k.planId] || PLANS.silver;
                    const expired = Date.now() > k.expiresAt;
                    const status = k.revoked ? "🚫 Revoked" : expired ? "⌛ Expired" : "🟢 Active";
                    return `\`${k.key}\` · ${plan.emoji} ${plan.name} · **${status}** · Expires <t:${Math.floor(k.expiresAt / 1000)}:R>`;
                });
                const embed = new EmbedBuilder()
                    .setColor(LIME)
                    .setTitle("🔑 Your Void Hub Keys")
                    .setDescription(lines.join("\n"))
                    .setFooter({ text: `Void Hub ${VERSION} · ${keys.length} key(s)` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            // ===== NEW: /verify =====
            if (interaction.commandName === "verify") {
                if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const pid = interaction.options.getString("payment_id").trim();
                const p = db.payments[pid];
                if (!p) return interaction.reply({ content: `❌ Payment \`${pid}\` not found.`, ephemeral: true });
                return interaction.reply({ embeds: [buildPaymentEmbed(p)], components: paymentActionButtons(p), ephemeral: true });
            }

            // ===== NEW: /pending =====
            if (interaction.commandName === "pending") {
                if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const pending = Object.values(db.payments)
                    .filter((p) => p.status === "pending")
                    .sort((a, b) => a.createdAt - b.createdAt);
                if (!pending.length) return interaction.reply({ content: "✅ No pending payments.", ephemeral: true });
                const lines = pending.slice(0, 25).map((p) => {
                    const plan = PLANS[p.planId] || PLANS.silver;
                    return `**#${p.id}** · ${plan.emoji} ${plan.name} · <@${p.userId}> · UTR \`${p.utr}\` · <t:${Math.floor(p.createdAt / 1000)}:R>`;
                });
                const embed = new EmbedBuilder()
                    .setColor(EMBER)
                    .setTitle(`⏳ Pending Payments (${pending.length})`)
                    .setDescription(lines.join("\n"))
                    .setFooter({ text: `Void Hub ${VERSION} · Use /verify <id> to action` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            // ===== NEW: /revoke =====
            if (interaction.commandName === "revoke") {
                if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const key = interaction.options.getString("key").trim();
                const reason = interaction.options.getString("reason") || "No reason provided";
                const rec = db.keys[key];
                if (!rec) return interaction.reply({ content: "❌ Key not found.", ephemeral: true });
                rec.revoked = true;
                rec.revokedBy = interaction.user.id;
                rec.revokedAt = Date.now();
                rec.revokeReason = reason;
                for (const p of Object.values(db.payments)) {
                    if (p.key === key) {
                        p.status = "rejected";
                        p.rejectReason = `Key revoked: ${reason}`;
                        p.reviewedBy = interaction.user.id;
                        p.reviewedAt = Date.now();
                    }
                }
                saveDB();
                try {
                    const user = await interaction.client.users.fetch(rec.userId);
                    await user.send({
                        embeds: [new EmbedBuilder()
                            .setColor(EMBER)
                            .setTitle("🚫 Key Revoked")
                            .setDescription(`Your key \`${key}\` has been revoked.`)
                            .addFields({ name: "Reason", value: reason })
                            .setFooter({ text: `Void Hub ${VERSION}` })]
                    }).catch(() => {});
                } catch {}
                return interaction.reply({ content: `🚫 Revoked \`${key}\`.`, ephemeral: true });
            }

            // ===== NEW: /stats =====
            if (interaction.commandName === "stats") {
                if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
                const total = Object.keys(db.keys).length;
                const active = Object.values(db.keys).filter((k) => !k.revoked && Date.now() < k.expiresAt).length;
                const pending = Object.values(db.payments).filter((p) => p.status === "pending").length;
                const embed = new EmbedBuilder()
                    .setColor(EMBER)
                    .setTitle("📊 Void Hub · Stats")
                    .addFields(
                        { name: "Keys Issued", value: String(total), inline: true },
                        { name: "Active Keys", value: String(active), inline: true },
                        { name: "Pending Payments", value: String(pending), inline: true },
                        { name: "Approved", value: String(db.stats.approved || 0), inline: true },
                        { name: "Rejected", value: String(db.stats.rejected || 0), inline: true },
                        { name: "Total Payments", value: String(db.stats.totalPayments || 0), inline: true }
                    )
                    .setFooter({ text: `Void Hub ${VERSION}` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }
        }

        // ===== Select menu: /payment plan picker =====
        if (interaction.isStringSelectMenu() && interaction.customId === "pick_payment_plan") {
            const plan = PLANS[interaction.values[0]];
            if (!plan) return interaction.reply({ content: "❌ Unknown plan.", ephemeral: true });
            return interaction.showModal(buildPaymentModal(plan));
        }

        // ===== Modal: reject payment =====
        if (interaction.isModalSubmit() && interaction.customId.startsWith("reject_modal:")) {
            if (!isAdmin(interaction)) return interaction.reply({ content: "❌ Admin only.", ephemeral: true });
            const pid = interaction.customId.split(":")[1];
            const p = db.payments[pid];
            if (!p) return interaction.reply({ content: "❌ Payment not found.", ephemeral: true });
            const reason = interaction.fields.getTextInputValue("reason");
            p.status = "rejected";
            p.rejectReason = reason;
            p.reviewedBy = interaction.user.id;
            p.reviewedAt = Date.now();
            db.stats.rejected = (db.stats.rejected || 0) + 1;
            saveDB();

            try {
                const ch = await interaction.client.channels.fetch(p.channelId);
                const msg = await ch.messages.fetch(p.messageId);
                await msg.edit({ embeds: [buildPaymentEmbed(p)], components: [] });
            } catch {}

            try {
                const user = await interaction.client.users.fetch(p.userId);
                const plan = PLANS[p.planId] || PLANS.silver;
                await user.send({
                    embeds: [new EmbedBuilder()
                        .setColor(EMBER)
                        .setTitle("❌ Payment Rejected")
                        .setDescription(`Your **${plan.name}** submission (#${p.id}) was rejected.`)
                        .addFields(
                            { name: "Reason", value: reason },
                            { name: "Next Steps", value: `Open a ticket in ${DISCORD_INVITE}` }
                        )
                        .setFooter({ text: `Void Hub ${VERSION}` })]
                }).catch(() => {});
            } catch {}
            return interaction.reply({ content: `❌ Rejected **#${p.id}**. User notified.`, ephemeral: true });
        }

        // ===== Modal: payment submission =====
        if (interaction.isModalSubmit() && interaction.customId.startsWith("payment_modal:")) {
            const planId = interaction.customId.split(":")[1];
            const plan = PLANS[planId] || PLANS.silver;
            const utr = interaction.fields.getTextInputValue("utr").trim();
            const roblox = (interaction.fields.getTextInputValue("roblox") || "").trim() || "None";
            if (!utr) return interaction.reply({ content: "❌ UTR is required.", ephemeral: true });

            const now = Date.now();
            const lastPay = paymentCooldowns.get(interaction.user.id) || 0;
            if (now - lastPay < PAYMENT_COOLDOWN_MS) {
                return interaction.reply({ content: "⏳ Please wait a minute before submitting another payment.", ephemeral: true });
            }
            paymentCooldowns.set(interaction.user.id, now);

            const pid = nextPaymentId();
            const payment = {
                id: pid, userId: interaction.user.id, userTag: interaction.user.tag,
                planId: plan.id, utr, roblox, status: "pending",
                createdAt: now, channelId: null, messageId: null,
            };
            db.payments[pid] = payment;

            const embed = buildPaymentEmbed(payment);
            const btns = paymentActionButtons(payment);

            let sentChannel = null;
            if (PAYMENT_CHANNEL_ID && interaction.guild) {
                sentChannel = interaction.guild.channels.cache.get(PAYMENT_CHANNEL_ID)
                    || await interaction.guild.channels.fetch(PAYMENT_CHANNEL_ID).catch(() => null);
                if (sentChannel && !sentChannel.isTextBased()) sentChannel = null;
            }
            if (!sentChannel && interaction.guild) {
                sentChannel = interaction.guild.channels.cache.find((c) => c.name === "payment-verify" && c.isTextBased()) || null;
            }

            let sentMsg = null;
            if (sentChannel) {
                sentMsg = await sentChannel.send({ embeds: [embed], components: btns }).catch(() => null);
            }
            if (sentMsg) {
                payment.channelId = sentChannel.id;
                payment.messageId = sentMsg.id;
            }
            saveDB();

            return interaction.reply({
                content:
                    `✅ **${plan.name} payment submitted!** (Ref **#${pid}**)\n` +
                    `**Plan:** ${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}\n` +
                    `**UTR:** \`${utr}\`\n` +
                    (sentMsg
                        ? "Your submission was sent to **#payment-verify**. An admin will approve/reject shortly — you'll receive your key by **DM**."
                        : `Could not auto-post to payment-verify channel. Please paste this UTR in a ticket at ${DISCORD_INVITE}`),
                ephemeral: true,
            });
        }

        // ===== Script / key select menus =====
        if (interaction.isStringSelectMenu()) {
            const entry = byValue[interaction.values[0]];
            if (!entry) return interaction.reply({ content: "❌ Unknown selection.", ephemeral: true });

            if (interaction.customId === "pick_script") {
                const embed = new EmbedBuilder()
                    .setColor(INK)
                    .setTitle(`${entry.emoji} ${entry.label} · Official Script`)
                    .setDescription("```lua\n" + LOADSTRING + "\n```")
                    .addFields(
                        { name: "🔗 Raw Endpoint", value: RAW_URL, inline: false },
                        { name: "🔑 Key System", value: "Panda Authentication (PUSL-V4) + Knox Security", inline: true },
                        { name: "🏆 Founder", value: `\`${FOUNDER}\``, inline: true },
                        { name: "📌 Version", value: `${VERSION} · Dynamic Common Hit Fix`, inline: true },
                        { name: "💳 Paid Plans", value: `🥈 Silver: ${PLANS.silver.summary}\n🥇 Gold: ${PLANS.gold.summary}\n💎 Platinum: ${PLANS.platinum.summary}\nRun \`/buy\` to purchase.`, inline: false }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Beyond the Limits` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()], ephemeral: true });
            }

            if (interaction.customId === "pick_key") {
                const embed = new EmbedBuilder()
                    .setColor(KNOX)
                    .setTitle(`${entry.emoji} ${entry.label} · How to Get Your Key`)
                    .setDescription(
                        "**Step 1 — Copy & run the official script in Blox Fruits:**\n" +
                        "```lua\n" + LOADSTRING + "\n```\n" +
                        "**Step 2 — Panda Auth Gate appears**\nThe script automatically generates a **Panda Authentication** link.\n\n" +
                        "**Step 3 — Click Get Key & complete verification**\nYour key is issued and validated by **Knox Security** (HWID locked).\n\n" +
                        "**Step 4 — Paste the key & unlock Void Hub**\n\n" +
                        `💳 **Want 2–21 Days + Multi-Account Slots?**\nPay to \`${UPI_ID}\` and run \`/payment\` or \`/buy\`.`
                    )
                    .addFields(
                        { name: "🔐 Panda Auth Fallback", value: PANDA_FALLBACK_URL, inline: false },
                        { name: "🛡 Security", value: "Knox Security · Encrypted validation · Anti-tamper", inline: false }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Secured by Knox Security` })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], components: [linkButtons()], ephemeral: true });
            }
        }
    } catch (e) {
        console.error("[Void Hub] interaction error:", e);
        if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
            interaction.reply({ content: "❌ Something broke. Try again.", ephemeral: true }).catch(() => {});
        }
    }
});

// ─────────────────────────── READY / LIFECYCLE ───────────────────────────
async function registerCommands() {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    const route = GUILD_ID
        ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
        : Routes.applicationCommands(CLIENT_ID);
    await rest.put(route, { body: commands });
    console.log(`[Void Hub] slash commands registered ${GUILD_ID ? `to guild ${GUILD_ID}` : "globally"}`);
}

client.once("clientReady", async () => {
    loadDB();
    console.log(`[Void Hub] online as ${client.user.tag} (${VERSION})`);
    client.user.setActivity(`Blox Fruits · Void Hub ${VERSION} · Silver/Gold/Platinum`, { type: ActivityType.Watching });

    try { await registerCommands(); }
    catch (e) { console.error("[Void Hub] command registration failed:", e); }

    await refreshHealth().catch(() => {});
    setInterval(() => refreshHealth().catch(() => {}), 5 * 60 * 1000);

    // Expiry reminder every 6h
    setInterval(async () => {
        try {
            const now = Date.now();
            for (const k of Object.values(db.keys)) {
                if (k.revoked || k.reminded) continue;
                const until = k.expiresAt - now;
                if (until > 0 && until <= 24 * 60 * 60 * 1000) {
                    try {
                        const user = await client.users.fetch(k.userId);
                        const plan = PLANS[k.planId] || PLANS.silver;
                        await user.send({
                            embeds: [new EmbedBuilder()
                                .setColor(PANDA)
                                .setTitle("⏳ Your Void Hub Key Expires Soon")
                                .setDescription(`Your **${plan.name}** key \`${k.key}\` will expire <t:${Math.floor(k.expiresAt / 1000)}:R>.`)
                                .addFields({ name: "Renew", value: `Run \`/buy\` or pay to \`${UPI_ID}\`.` })
                                .setFooter({ text: `Void Hub ${VERSION}` })]
                        }).catch(() => {});
                    } catch {}
                    k.reminded = true;
                    saveDB();
                }
            }
        } catch (e) { console.error("[Void Hub] reminder error:", e); }
    }, 6 * 60 * 60 * 1000);
});

if (process.env.PORT) {
    http.createServer((req, res) => {
        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end(`Void Hub bot alive · ${VERSION} · Silver/Gold/Platinum · Verify channel ${PAYMENT_CHANNEL_ID}`);
    }).listen(process.env.PORT, "0.0.0.0", () => {
        console.log(`[Void Hub] HTTP health server on port ${process.env.PORT}`);
    });
}

process.on("SIGTERM", () => { saveDB(); client.destroy(); });
process.on("SIGINT", () => { saveDB(); client.destroy(); });
process.on("unhandledRejection", (err) => console.error("[Void Hub] Unhandled rejection:", err));

client.login(TOKEN);
