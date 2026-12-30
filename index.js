// index.js — Void Hub Discord Bot · Beyond the Limits · v1.3.0 (Silver / Gold / Platinum)
// Merged with auto-support message handler (key question detection)
require("dotenv").config();
const http = require("http");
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

// FIX #1: version was stale ("v1.2.0") while header + changelog describe v1.3.0
const VERSION = "v1.3.0";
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
        id: "silver",
        name: "Silver",
        emoji: "🥈",
        color: SILVER,
        price: "₹10",
        amount: 10,
        duration: "2 Days (48 Hours)",
        days: "2 Days",
        accounts: "3 Accounts (HWID Slots)",
        summary: "₹10 · 2 Days · 3 Accounts",
        perks: [
            "Full Blox Fruits Hub",
            "Dynamic Common Hit Engine (241 / 109)",
            "Panda Auth PUSL-V4 + Knox HWID Lock",
            "Fruit Sniper + Auto Store",
            "Standard Support"
        ]
    },
    gold: {
        id: "gold",
        name: "Gold",
        emoji: "🥇",
        color: GOLD,
        price: "₹30",
        amount: 30,
        duration: "7 Days (1 Week)",
        days: "7 Days",
        accounts: "5 Accounts (HWID Slots)",
        summary: "₹30 · 7 Days · 5 Accounts",
        perks: [
            "Everything in Silver",
            "7 Days Full Access",
            "5 HWID Account Slots",
            "Raid / Dungeon / Boss Combat Tools",
            "Early Updates + Priority Support"
        ]
    },
    platinum: {
        id: "platinum",
        name: "Platinum",
        emoji: "💎",
        color: PLATINUM,
        price: "₹100",
        amount: 100,
        duration: "3 Weeks (21 Days)",
        days: "3 Weeks",
        accounts: "10 Accounts (HWID Slots)",
        summary: "₹100 · 3 Weeks · 10 Accounts",
        perks: [
            "Everything in Gold",
            "3 Weeks Full Access (21 Days)",
            "10 HWID Account Slots",
            "VIP Priority Support + Early Builds",
            "Leaked Key Replacement (Once via Ticket)"
        ]
    }
};

const SCRIPTS = [
    {
        label: "Blox Fruits",
        value: "blox_fruits",
        emoji: "🍇",
        desc: "Void Hub · Blox Fruits · v1.3.0",
    },
];

const byValue = Object.fromEntries(SCRIPTS.map((s) => [s.value, s]));

const endpointHealth = {
    raw: { ok: null, latency: null, checkedAt: 0, status: 0 },
    panda: { ok: null, latency: null, checkedAt: 0, status: 0 },
};

async function probeUrl(url) {
    const t0 = Date.now();
    try {
        const res = await fetch(url, { method: "GET" });
        return {
            ok: res.ok,
            status: res.status,
            latency: Date.now() - t0,
            checkedAt: Date.now(),
        };
    } catch (e) {
        return { ok: false, status: 0, latency: -1, checkedAt: Date.now() };
    }
}

async function refreshHealth() {
    const [raw, panda] = await Promise.all([
        probeUrl(RAW_URL),
        probeUrl(PANDA_LIB_URL),
    ]);
    endpointHealth.raw = raw;
    endpointHealth.panda = panda;
}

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
].map((c) => c.toJSON());

// FIX: added GuildMessages + MessageContent for the auto-support messageCreate handler
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

const cooldowns = new Map();
const COOLDOWN_MS = 3000;

// Cooldowns for auto-support replies (separate from slash command cooldowns)
const autoReplyCooldowns = new Map();
const AUTO_REPLY_COOLDOWN_MS = 15000; // 15s per user to prevent spam

function checkCooldown(userId) {
    const now = Date.now();
    const last = cooldowns.get(userId) || 0;
    if (now - last < COOLDOWN_MS) return false;
    cooldowns.set(userId, now);
    return true;
}

// === Auto-support: detects variations & typos of "where/how to get key" ===
function isAskingForKey(rawContent) {
    const text = rawContent
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ") // remove punctuation like ?, !, .
        .replace(/\s+/g, " ")
        .trim();

    // Ignore very long messages (likely pasting logs/code, not asking a question)
    if (!text || text.length > 120) return false;

    // Must mention "key" (or common typos like "kye", "keys")
    const hasKeyWord = /\b(key|keys|kye|keey)\b/.test(text);
    if (!hasKeyWord) return false;

    // Question / intent words (including common typos)
    const intentPatterns = [
        /\b(where|wher|were|ware|whr)\b/,
        /\b(how|hw|hwo)\b/,
        /\b(get|gt|grab|obtain|find|fnd|receive|claim)\b/,
        /\b(need|want|pls|plz|please|help|link|url|site|website)\b/,
        /\b(expired|invalid|not working|doesnt work|broken)\b/,
    ];

    // Trigger if "key" appears with at least one intent/question word, OR the user just typed "key" / "get key"
    const isShortDirectAsk = /^(get\s*)?(the\s*)?(key|keys|kye)$/.test(text);
    const matchesIntent = intentPatterns.some((regex) => regex.test(text));

    return isShortDirectAsk || matchesIntent;
}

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
        new ButtonBuilder()
            .setLabel("Website")
            .setEmoji("🌐")
            .setStyle(ButtonStyle.Link)
            .setURL(WEBSITE_URL),
        new ButtonBuilder()
            .setLabel("Join Discord")
            .setEmoji("💬")
            .setStyle(ButtonStyle.Link)
            .setURL(DISCORD_INVITE),
        new ButtonBuilder()
            .setLabel("Raw Script")
            .setEmoji("⚡")
            .setStyle(ButtonStyle.Link)
            .setURL(RAW_URL)
    );
}

function planButtons() {
    return [
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel("Silver · ₹10")
                .setEmoji("🥈")
                .setStyle(ButtonStyle.Secondary)
                .setCustomId("pay_modal:silver"),
            new ButtonBuilder()
                .setLabel("Gold · ₹30")
                .setEmoji("🥇")
                .setStyle(ButtonStyle.Primary)
                .setCustomId("pay_modal:gold"),
            new ButtonBuilder()
                .setLabel("Platinum · ₹100")
                .setEmoji("💎")
                .setStyle(ButtonStyle.Success)
                .setCustomId("pay_modal:platinum")
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel("Join Discord Ticket")
                .setEmoji("💬")
                .setStyle(ButtonStyle.Link)
                .setURL(DISCORD_INVITE),
            new ButtonBuilder()
                .setLabel("Website")
                .setEmoji("🌐")
                .setStyle(ButtonStyle.Link)
                .setURL(WEBSITE_URL)
        )
    ];
}

function paymentPlanSelect() {
    const select = new StringSelectMenuBuilder()
        .setCustomId("pick_payment_plan")
        .setPlaceholder("💳 Select a plan to submit payment proof...")
        .addOptions(
            Object.values(PLANS).map((p) => ({
                label: `${p.name} — ${p.price} · ${p.days}`,
                value: p.id,
                description: `${p.accounts} · ${p.perks[0]}`,
                emoji: p.emoji,
            }))
        );
    return new ActionRowBuilder().addComponents(select);
}

function menu(customId, placeholder) {
    const select = new StringSelectMenuBuilder()
        .setCustomId(customId)
        .setPlaceholder(placeholder)
        .addOptions(
            SCRIPTS.map((s) => ({
                label: s.label,
                value: s.value,
                description: s.desc,
                emoji: s.emoji,
            }))
        );
    return new ActionRowBuilder().addComponents(select);
}

function buildPaymentModal(plan) {
    const modal = new ModalBuilder()
        .setCustomId(`payment_modal:${plan.id}`)
        .setTitle(`${plan.emoji} ${plan.name} Plan · ${plan.price} Payment Proof`);

    const utr = new TextInputBuilder()
        .setCustomId("utr")
        .setLabel("UTR / Transaction ID")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("Paste your UPI UTR / Txn ID")
        .setRequired(true);

    const planField = new TextInputBuilder()
        .setCustomId("plan")
        .setLabel("Selected Plan")
        .setStyle(TextInputStyle.Short)
        .setValue(`${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}`)
        .setRequired(true);

    const roblox = new TextInputBuilder()
        .setCustomId("roblox")
        .setLabel(`Roblox Username(s) (${plan.accounts})`)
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

function buildPlansEmbed() {
    const embed = new EmbedBuilder()
        .setColor(LIME)
        .setTitle("💳 Void Hub · Key Plans (UPI)")
        .setDescription(
            `Pay via UPI to **\`${UPI_ID}\`** and submit your UTR + screenshot.\n` +
            `Founder **${FOUNDER}** verifies and issues your **Knox-Secured** key.`
        )
        .addFields(
            {
                name: `🥈 Silver — ${PLANS.silver.price} · ${PLANS.silver.days}`,
                value: `**Accounts:** ${PLANS.silver.accounts}\n` +
                    PLANS.silver.perks.map((x) => `• ${x}`).join("\n"),
                inline: false,
            },
            {
                name: `🥇 Gold — ${PLANS.gold.price} · ${PLANS.gold.days}`,
                value: `**Accounts:** ${PLANS.gold.accounts}\n` +
                    PLANS.gold.perks.map((x) => `• ${x}`).join("\n"),
                inline: false,
            },
            {
                name: `💎 Platinum — ${PLANS.platinum.price} · ${PLANS.platinum.days}`,
                value: `**Accounts:** ${PLANS.platinum.accounts}\n` +
                    PLANS.platinum.perks.map((x) => `• ${x}`).join("\n"),
                inline: false,
            },
            {
                name: "📌 How to Order",
                value:
                    "1. Pay the exact plan amount to `9535390468@fam`\n" +
                    "2. Click the matching plan button below\n" +
                    "3. Enter your **UTR / Txn ID** + Roblox username(s)\n" +
                    "4. Wait for admin verification in **#payment-verify**",
                inline: false,
            }
        )
        .setFooter({ text: `Void Hub ${VERSION} · UPI: ${UPI_ID} · Founder: ${FOUNDER}` })
        .setTimestamp();
    return embed;
}

async function registerCommands() {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    const route = GUILD_ID
        ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
        : Routes.applicationCommands(CLIENT_ID);
    await rest.put(route, { body: commands });
    console.log(`[Void Hub] slash commands registered ${GUILD_ID ? `to guild ${GUILD_ID}` : "globally"}`);
}

// FIX #2: `clientReady` only exists in discord.js >= v14.16.
// `ready` works in every v14 version (deprecation warning only).
client.once("ready", async () => {
    console.log(`[Void Hub] online as ${client.user.tag} (${VERSION})`);
    client.user.setActivity(`Blox Fruits · Void Hub ${VERSION} · Silver/Gold/Platinum`, {
        type: ActivityType.Watching,
    });

    try {
        await registerCommands();
    } catch (e) {
        console.error("[Void Hub] command registration failed:", e);
    }

    await refreshHealth().catch(() => {});
    setInterval(() => refreshHealth().catch(() => {}), 5 * 60 * 1000);
});

// === Auto-support: reply when users ask how/where to get a key ===
client.on("messageCreate", async (message) => {
    // Ignore bots and DMs
    if (message.author.bot || !message.guild) return;

    if (!isAskingForKey(message.content)) return;

    // Cooldown check (per-user, 15s)
    const now = Date.now();
    const lastUsed = autoReplyCooldowns.get(message.author.id) || 0;
    if (now - lastUsed < AUTO_REPLY_COOLDOWN_MS) return;
    autoReplyCooldowns.set(message.author.id, now);

    const keyEmbed = new EmbedBuilder()
        .setColor(EMBER)
        .setTitle("🔑 How to Get Your Void Hub Key")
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
        await message.reply({
            embeds: [keyEmbed],
            allowedMentions: { repliedUser: true },
        });
    } catch (e) {
        console.error("[Void Hub] auto-reply failed:", e);
    }
});

client.on("interactionCreate", async (interaction) => {
    try {
        // Plan buttons -> open prefilled payment modal
        if (interaction.isButton() && interaction.customId.startsWith("pay_modal:")) {
            const planId = interaction.customId.split(":")[1];
            const plan = PLANS[planId];
            if (!plan) {
                return interaction.reply({ content: "❌ Unknown plan.", ephemeral: true });
            }
            return interaction.showModal(buildPaymentModal(plan));
        }

        if (interaction.isChatInputCommand()) {
            if (!checkCooldown(interaction.user.id)) {
                return interaction.reply({
                    content: "⏳ Slow down a moment before running another command.",
                    ephemeral: true,
                });
            }

            if (interaction.commandName === "script") {
                return interaction.reply({
                    embeds: [
                        baseEmbed(
                            "⚡ Void Hub · Script",
                            `Pick a script from the dropdown below.\n**Founder:** \`${FOUNDER}\`\n**Security:** Knox Security + Panda Auth\n**Plans:** Silver ₹10 · Gold ₹30 · Platinum ₹100\n**Beyond the Limits.**`
                        ),
                    ],
                    components: [menu("pick_script", "⚡ Select a script...")],
                });
            }

            if (interaction.commandName === "key") {
                return interaction.reply({
                    embeds: [
                        baseEmbed(
                            "🔑 Void Hub · Panda Auth Key Flow",
                            "Pick a script below to see the step-by-step **Panda Authentication (PUSL-V4)** + **Knox Security** key flow.\n\nWant 2–21 days access? Run `/buy` for Silver, Gold, or Platinum plans."
                        ),
                    ],
                    components: [menu("pick_key", "🔑 Select a script...")],
                });
            }

            if (interaction.commandName === "buy") {
                return interaction.reply({
                    embeds: [buildPlansEmbed()],
                    components: planButtons(),
                    ephemeral: true,
                });
            }

            if (interaction.commandName === "payment") {
                return interaction.reply({
                    embeds: [
                        baseEmbed(
                            "🧾 Void Hub · Submit Payment",
                            `Select the plan you paid for below, then enter your **UTR / Transaction ID**.\n\n**UPI ID:** \`${UPI_ID}\``
                        ),
                    ],
                    components: [paymentPlanSelect()],
                    ephemeral: true,
                });
            }

            // FIX #4: deferReply first so network probes can't blow Discord's 3s timeout
            if (interaction.commandName === "status") {
                await interaction.deferReply();
                await refreshHealth();
                const raw = endpointHealth.raw;
                const panda = endpointHealth.panda;
                const embed = new EmbedBuilder()
                    .setColor(raw.ok ? KNOX : EMBER)
                    .setTitle("📡 Void Hub · Live Endpoint Status")
                    .addFields(
                        {
                            name: "⚡ GitHub MAIN Script",
                            value: raw.ok
                                ? `🟢 ONLINE · ${raw.latency}ms (HTTP ${raw.status})`
                                : `🔴 OFFLINE (HTTP ${raw.status})`,
                            inline: false,
                        },
                        {
                            name: "🔐 Panda Auth PUSL-V4 Library",
                            value: panda.ok
                                ? `🟢 ONLINE · ${panda.latency}ms (HTTP ${panda.status})`
                                : `🔴 OFFLINE (HTTP ${panda.status})`,
                            inline: false,
                        },
                        {
                            name: "🛡 Security Layer",
                            value: "Knox Security · HWID Locked · Encrypted Validation",
                            inline: false,
                        },
                        {
                            name: "💳 Plans",
                            value:
                                `🥈 Silver: ${PLANS.silver.summary}\n` +
                                `🥇 Gold: ${PLANS.gold.summary}\n` +
                                `💎 Platinum: ${PLANS.platinum.summary}\n` +
                                `**UPI:** \`${UPI_ID}\``,
                            inline: false,
                        }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();

                return interaction.editReply({
                    embeds: [embed],
                    components: [linkButtons()],
                });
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
                    .setTitle("⚙ Void Hub v1.3.0 · Dynamic Common Hit Fix")
                    .setDescription(
                        "Madium's latest Blox Fruits update rotates hit remotes under `ReplicatedStorage.Common` (`109`, `241`, etc.) with a 6-argument packet.\n\n" +
                        "Void Hub hooks `__namecall` to auto-capture the live remote, encrypted string, seed, and token."
                    )
                    .addFields(
                        {
                            name: "📦 Captured Packet Shape",
                            value:
                                "```lua\nCommon[currentRemote]:FireServer(\n  \"ZM'Zmoa{|mz@a|\", -- enc\n  15986365,            -- seed\n  targetPart,          -- LeftHand / RightHand / HRP\n  {},                  -- arg4\n  nil,                 -- arg5\n  \"232948a0\"           -- 8-char token\n)\n```",
                        },
                        {
                            name: "⚔ Attack Trigger",
                            value: "`Modules.Net[\"RE/RegisterAttack\"]:FireServer(1, 4)` + fallback `RE/RegisterHit`",
                        },
                        {
                            name: "💡 Tip",
                            value: "Hit one NPC manually after injecting so the hook captures the newest token, or paste the current token in **Combat → Hit Token**.",
                        }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();

                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "security") {
                const embed = new EmbedBuilder()
                    .setColor(KNOX)
                    .setTitle("🛡 Void Hub · Knox Security & Panda Auth")
                    .setDescription(
                        "Every key is protected by **Knox Security** and verified through **Panda Authentication (PUSL-V4)**."
                    )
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
                        "**v1.3.0 — Silver / Gold / Platinum Plans + Payment Verify**\n" +
                        "• Added ₹10 Silver (2 Days · 3 Accounts)\n" +
                        "• Added ₹30 Gold (7 Days · 5 Accounts)\n" +
                        "• Added ₹100 Platinum (3 Weeks · 10 Accounts)\n" +
                        "• Auto payment verify channel: `1586951241294946365`\n" +
                        "• Added auto-support auto-reply for key questions\n\n" +
                        "**v1.2.0 — Dynamic Common Hit Engine**\n" +
                        "• Rotating `ReplicatedStorage.Common` (`241` / `109`) capture via `__namecall`\n" +
                        "• 6-argument hit packet + 8-char token sync\n" +
                        "• `RE/RegisterAttack(1, 4)` + `RE/RegisterHit` fallback\n\n" +
                        "**v1.0.0**\n" +
                        "• Initial Blox Fruits release by riely_doodle"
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
                        "`/status` — Live endpoint health\n" +
                        "`/features` — Blox Fruits module list\n" +
                        "`/hitfix` — Dynamic Common Hit (241/109) info\n" +
                        "`/security` — Knox Security & Panda Auth\n" +
                        "`/changelog` — Version history\n" +
                        "`/credits` — Founder & credits\n" +
                        "`/website` — Official website link\n\n" +
                        "💬 **Just ask \"where key?\" in chat** — the bot auto-replies with key steps."
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();

                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
        }

        // Select menu from /payment -> open modal for chosen plan
        if (interaction.isStringSelectMenu() && interaction.customId === "pick_payment_plan") {
            const plan = PLANS[interaction.values[0]];
            if (!plan) {
                return interaction.reply({ content: "❌ Unknown plan.", ephemeral: true });
            }
            return interaction.showModal(buildPaymentModal(plan));
        }

        // Modal submission for any plan
        if (interaction.isModalSubmit() && interaction.customId.startsWith("payment_modal:")) {
            const planId = interaction.customId.split(":")[1];
            const plan = PLANS[planId] || PLANS.silver;
            const utr = interaction.fields.getTextInputValue("utr");
            const planText = interaction.fields.getTextInputValue("plan");
            const roblox = interaction.fields.getTextInputValue("roblox") || "None";

            const embed = new EmbedBuilder()
                .setColor(plan.color)
                .setTitle(`${plan.emoji} New ${plan.name} Payment Submission`)
                .addFields(
                    { name: "User", value: `<@${interaction.user.id}> (\`${interaction.user.tag}\`)`, inline: true },
                    { name: "Plan", value: planText, inline: true },
                    { name: "Price", value: plan.price, inline: true },
                    { name: "Duration", value: plan.duration, inline: true },
                    { name: "Accounts Allowed", value: plan.accounts, inline: true },
                    { name: "UTR / Txn ID", value: `\`${utr}\``, inline: false },
                    { name: "Roblox Username(s) / Note", value: roblox, inline: false },
                    { name: "Paid To UPI", value: `\`${UPI_ID}\``, inline: true },
                    { name: "Status", value: "⏳ Pending Admin Verification", inline: true }
                )
                .setFooter({ text: `Void Hub ${VERSION} · Verify UTR + screenshot` })
                .setTimestamp();

            let sentToVerify = false;

            if (PAYMENT_CHANNEL_ID && interaction.guild) {
                const ch = interaction.guild.channels.cache.get(PAYMENT_CHANNEL_ID)
                    || await interaction.guild.channels.fetch(PAYMENT_CHANNEL_ID).catch(() => null);
                if (ch && ch.isTextBased()) {
                    await ch.send({ embeds: [embed] }).catch(() => {});
                    sentToVerify = true;
                }
            }

            if (!sentToVerify && interaction.guild) {
                const verifyChannel = interaction.guild.channels.cache.find(
                    (c) => c.name === "payment-verify" && c.isTextBased()
                );
                if (verifyChannel) {
                    await verifyChannel.send({ embeds: [embed] }).catch(() => {});
                    sentToVerify = true;
                }
            }

            return interaction.reply({
                content:
                    `✅ **${plan.name} payment submitted!**\n` +
                    `**Plan:** ${plan.name} · ${plan.price} · ${plan.duration} · ${plan.accounts}\n` +
                    `**UTR:** \`${utr}\`\n` +
                    (sentToVerify
                        ? "Your submission was sent to **#payment-verify**. Please also attach your payment screenshot in a ticket if asked."
                        : `Could not auto-post to payment-verify channel. Please paste this UTR in a ticket at ${DISCORD_INVITE}`),
                ephemeral: true,
            });
        }

        if (interaction.isStringSelectMenu()) {
            const entry = byValue[interaction.values[0]];
            if (!entry) {
                return interaction.reply({ content: "❌ Unknown selection.", ephemeral: true });
            }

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
                        {
                            name: "💳 Paid Plans",
                            value:
                                `🥈 Silver: ${PLANS.silver.summary}\n` +
                                `🥇 Gold: ${PLANS.gold.summary}\n` +
                                `💎 Platinum: ${PLANS.platinum.summary}\n` +
                                `Run \`/buy\` to purchase.`,
                            inline: false,
                        }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Beyond the Limits` })
                    .setTimestamp();

                return interaction.reply({
                    embeds: [embed],
                    components: [linkButtons()],
                    ephemeral: true,
                });
            }

            if (interaction.customId === "pick_key") {
                const embed = new EmbedBuilder()
                    .setColor(KNOX)
                    .setTitle(`${entry.emoji} ${entry.label} · How to Get Your Key`)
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
                        { name: "🛡 Security", value: "Knox Security · Encrypted validation · Anti-tamper", inline: false }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Secured by Knox Security` })
                    .setTimestamp();

                return interaction.reply({
                    embeds: [embed],
                    components: [linkButtons()],
                    ephemeral: true,
                });
            }
        }
    } catch (e) {
        console.error("[Void Hub] interaction error:", e);
        // FIX #3: handle deferred-but-not-replied state correctly
        if (interaction.isRepliable()) {
            const payload = { content: "❌ Something broke. Try again.", ephemeral: true };
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(payload);
                } else {
                    await interaction.reply(payload);
                }
            } catch { /* swallow */ }
        }
    }
});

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
