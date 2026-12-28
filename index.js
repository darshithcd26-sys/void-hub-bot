// index.js — Void Hub Discord Bot · Beyond the Limits · v1.2.0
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
const PAYMENT_CHANNEL_ID = process.env.PAYMENT_CHANNEL_ID || null;

const EMBER = 0xE8503A;
const INK = 0x14110F;
const LIME = 0xA3FF12;
const KNOX = 0x22C55E;
const PANDA = 0xF59E0B;
const BLURPLE = 0x5865F2;

const VERSION = "v1.2.0";
const FOUNDER = "riely_doodle";
const DISCORD_INVITE = "https://discord.gg/EhMmF5Yafe";
const WEBSITE_URL = "https://darshithcd26-sys.github.io/reily_doodles.github.io/";
const RAW_URL = "https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN";
const PANDA_LIB_URL = "https://secure.pandauth.com/pv4/lib";
const PANDA_FALLBACK_URL = "https://ads.pandauth.com/getkey/voidhubofficiallimited";

const UPI_ID = "9535390468@fam";
const PLAN_PRICE = "₹10";
const PLAN_DURATION = "2 Days (48 Hours)";
const PLAN_ACCOUNTS = "3 Accounts (HWID Slots)";

const LOADSTRING =
    'loadstring(game:HttpGet("https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN"))()';

const SCRIPTS = [
    {
        label: "Blox Fruits",
        value: "blox_fruits",
        emoji: "🍇",
        desc: "Void Hub · Blox Fruits · v1.2.0",
    },
];

const byValue = Object.fromEntries(SCRIPTS.map((s) => [s.value, s]));

// Live endpoint health cache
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
    new SlashCommandBuilder().setName("buy").setDescription("Buy a ₹10 Void Hub key (2 Days · 3 Accounts) via UPI"),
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

function paymentButtons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setLabel("Submit Payment")
            .setEmoji("🧾")
            .setStyle(ButtonStyle.Success)
            .setCustomId("open_payment_modal"),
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
    );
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

function buildPaymentModal() {
    const modal = new ModalBuilder()
        .setCustomId("payment_modal")
        .setTitle("Submit UPI Payment Proof");

    const utr = new TextInputBuilder()
        .setCustomId("utr")
        .setLabel("UTR / Transaction ID")
        .setStyle(TextInputStyle.Short)
        .setPlaceholder("Paste your UPI UTR / Txn ID")
        .setRequired(true);

    const plan = new TextInputBuilder()
        .setCustomId("plan")
        .setLabel("Plan")
        .setStyle(TextInputStyle.Short)
        .setValue(`${PLAN_PRICE} · ${PLAN_DURATION} · ${PLAN_ACCOUNTS}`)
        .setRequired(true);

    const roblox = new TextInputBuilder()
        .setCustomId("roblox")
        .setLabel("Roblox Username(s) / Note")
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder("Up to 3 accounts / usernames")
        .setRequired(false);

    modal.addComponents(
        new ActionRowBuilder().addComponents(utr),
        new ActionRowBuilder().addComponents(plan),
        new ActionRowBuilder().addComponents(roblox)
    );
    return modal;
}

async function registerCommands() {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    const route = GUILD_ID
        ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
        : Routes.applicationCommands(CLIENT_ID);
    await rest.put(route, { body: commands });
    console.log(`[Void Hub] slash commands registered ${GUILD_ID ? `to guild ${GUILD_ID}` : "globally"}`);
}

client.once("clientReady", async () => {
    console.log(`[Void Hub] online as ${client.user.tag} (${VERSION})`);
    client.user.setActivity(`Blox Fruits · Void Hub ${VERSION}`, { type: ActivityType.Watching });

    try {
        await registerCommands();
    } catch (e) {
        console.error("[Void Hub] command registration failed:", e);
    }

    await refreshHealth().catch(() => {});
    setInterval(() => refreshHealth().catch(() => {}), 5 * 60 * 1000);
});

client.on("interactionCreate", async (interaction) => {
    try {
        // Button to open payment modal
        if (interaction.isButton() && interaction.customId === "open_payment_modal") {
            return interaction.showModal(buildPaymentModal());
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
                            `Pick a script from the dropdown below.\n**Founder:** \`${FOUNDER}\`\n**Security:** Knox Security + Panda Auth\n**Beyond the Limits.**`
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
                            "Pick a script below to see the step-by-step **Panda Authentication (PUSL-V4)** + **Knox Security** key flow.\n\nNeed a paid key? Run `/buy` for the ₹10 · 2 Days · 3 Accounts UPI plan."
                        ),
                    ],
                    components: [menu("pick_key", "🔑 Select a script...")],
                });
            }

            if (interaction.commandName === "buy") {
                const embed = new EmbedBuilder()
                    .setColor(LIME)
                    .setTitle("💳 Void Hub · Paid Key Plan")
                    .setDescription(
                        "**Get a Knox-Secured Key via UPI**\n\n" +
                        `**UPI ID:** \`${UPI_ID}\`\n` +
                        `**Amount:** ${PLAN_PRICE}\n` +
                        `**Duration:** ${PLAN_DURATION}\n` +
                        `**Accounts Allowed:** ${PLAN_ACCOUNTS}\n\n` +
                        "**Benefits Included:**\n" +
                        "• Full Blox Fruits Hub + Dynamic Common Hit (`241` / `109`)\n" +
                        "• Panda Auth PUSL-V4 + Knox Security HWID lock\n" +
                        "• Fruit Sniper + Auto Store\n" +
                        "• Raid / Dungeon / Boss Combat tools\n" +
                        "• Priority Support + Early Updates\n" +
                        "• Leaked Key Replacement (once via ticket)\n\n" +
                        "**How to Order:**\n" +
                        "1. Pay **₹10** to `9535390468@fam` via GPay / PhonePe / Paytm\n" +
                        "2. Click **Submit Payment** below or run `/payment`\n" +
                        "3. Enter your **UTR / Transaction ID** + up to 3 Roblox usernames\n" +
                        "4. Founder **riely_doodle** verifies and issues your 2-Day key\n\n" +
                        "⚠️ UPI payments are manually verified via ticket."
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();

                return interaction.reply({
                    embeds: [embed],
                    components: [paymentButtons()],
                    ephemeral: true,
                });
            }

            if (interaction.commandName === "payment") {
                return interaction.showModal(buildPaymentModal());
            }

            if (interaction.commandName === "status") {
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
                            name: "💳 Paid Plan",
                            value: `${PLAN_PRICE} · ${PLAN_DURATION} · ${PLAN_ACCOUNTS} — UPI: \`${UPI_ID}\``,
                            inline: false,
                        }
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();

                return interaction.reply({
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
                    .setTitle("⚙ Void Hub v1.2.0 · Dynamic Common Hit Fix")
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
                        { name: "💳 Paid Plan", value: `${PLAN_PRICE} · ${PLAN_DURATION} · ${PLAN_ACCOUNTS} — UPI: \`${UPI_ID}\``, inline: false },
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
                        "**v1.2.0 — Dynamic Common Hit Engine**\n" +
                        "• Added rotating `ReplicatedStorage.Common` (`241` / `109`) capture via `__namecall`\n" +
                        "• Updated 6-argument hit packet + 8-char token sync\n" +
                        "• `RE/RegisterAttack(1, 4)` + `RE/RegisterHit` fallback\n" +
                        "• Removed truncated Base64 watermark block\n" +
                        "• Added Panda Auth PUSL-V4 + Knox Security messaging\n" +
                        "• Added ₹10 · 2 Days · 3 Accounts UPI payment flow\n\n" +
                        "**v1.1.1**\n" +
                        "• Stabilized MobDatabase quest flow and ESP\n\n" +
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
                        `**Paid Plan:** ${PLAN_PRICE} · ${PLAN_DURATION} · ${PLAN_ACCOUNTS}`
                    )
                    .setFooter({ text: "Void Hub · Beyond the Limits" })
                    .setTimestamp();

                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }

            if (interaction.commandName === "website") {
                const embed = new EmbedBuilder()
                    .setColor(EMBER)
                    .setTitle("🌐 Void Hub Official Website")
                    .setDescription(`Visit the site for keys, features, security, and credits:\n**${WEBSITE_URL}**`)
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
                        "`/buy` — Buy ₹10 key (2 Days · 3 Accounts) via UPI\n" +
                        "`/payment` — Submit UPI UTR / Transaction ID\n" +
                        "`/status` — Live endpoint health\n" +
                        "`/features` — Blox Fruits module list\n" +
                        "`/hitfix` — Dynamic Common Hit (241/109) info\n" +
                        "`/security` — Knox Security & Panda Auth\n" +
                        "`/changelog` — Version history\n" +
                        "`/credits` — Founder & credits\n" +
                        "`/website` — Official website link"
                    )
                    .setFooter({ text: `Void Hub ${VERSION} · Founder: ${FOUNDER}` })
                    .setTimestamp();

                return interaction.reply({ embeds: [embed], components: [linkButtons()] });
            }
        }

        if (interaction.isModalSubmit() && interaction.customId === "payment_modal") {
            const utr = interaction.fields.getTextInputValue("utr");
            const plan = interaction.fields.getTextInputValue("plan");
            const roblox = interaction.fields.getTextInputValue("roblox") || "None";

            const embed = new EmbedBuilder()
                .setColor(PANDA)
                .setTitle("🧾 New Key Payment Submission")
                .addFields(
                    { name: "User", value: `<@${interaction.user.id}> (\`${interaction.user.tag}\`)`, inline: true },
                    { name: "Plan", value: plan, inline: true },
                    { name: "UTR / Txn ID", value: `\`${utr}\``, inline: false },
                    { name: "Roblox Username(s) / Note", value: roblox, inline: false },
                    { name: "Paid To UPI", value: `\`${UPI_ID}\``, inline: true },
                    { name: "Amount", value: PLAN_PRICE, inline: true },
                    { name: "Duration", value: PLAN_DURATION, inline: true },
                    { name: "Accounts", value: PLAN_ACCOUNTS, inline: true },
                    { name: "Status", value: "⏳ Pending Admin Verification", inline: false }
                )
                .setFooter({ text: "Void Hub · Verify screenshot in Discord ticket" })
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
                    `✅ Payment submitted!\n` +
                    `**Plan:** ${plan}\n` +
                    `**UTR:** \`${utr}\`\n` +
                    (sentToVerify
                        ? "Our admins will verify your payment in **#payment-verify** and issue your 3-account key shortly."
                        : `Admins could not auto-post to #payment-verify. Please paste this UTR in a ticket at ${DISCORD_INVITE}`),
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
                        { name: "💳 Paid Key", value: `${PLAN_PRICE} · ${PLAN_DURATION} · ${PLAN_ACCOUNTS} — use \`/buy\``, inline: false }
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
                        `💳 **Want 2 Days + 3 Accounts?** Pay **${PLAN_PRICE}** to \`${UPI_ID}\` and run \`/payment\`.`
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
        if (interaction.isRepliable() && !interaction.replied) {
            interaction.reply({ content: "❌ Something broke. Try again.", ephemeral: true }).catch(() => {});
        }
    }
});

if (process.env.PORT) {
    http.createServer((req, res) => {
        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end(`Void Hub bot alive · ${VERSION} · Knox Security / Panda Auth · UPI ${UPI_ID}`);
    }).listen(process.env.PORT, "0.0.0.0", () => {
        console.log(`[Void Hub] HTTP health server on port ${process.env.PORT}`);
    });
}

process.on("SIGTERM", () => client.destroy());
process.on("SIGINT", () => client.destroy());
process.on("unhandledRejection", (err) => console.error("[Void Hub] Unhandled rejection:", err));

client.login(TOKEN);
