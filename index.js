// index.js — Void Hub Discord Bot · Beyond the Limits
require("dotenv").config();
const http = require("http");
const {
    Client, GatewayIntentBits, EmbedBuilder, StringSelectMenuBuilder,
    ActionRowBuilder, REST, Routes, SlashCommandBuilder
} = require("discord.js");

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID || null;

const EMBER = 0xE8503A;
const INK = 0x14110F;

const LOADSTRING = 'loadstring(game:HttpGet("https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN"))()';

const SCRIPTS = [
    {
        label: "Blox Fruits",
        value: "blox_fruits",
        emoji: "🍇",
        desc: "Void Hub · Blox Fruits",
    },
    {
        label: "Arsenal",
        value: "arsenal",
        emoji: "🔫",
        desc: "Void Hub · Arsenal",
    },
    {
        label: "Doors",
        value: "doors",
        emoji: "🚪",
        desc: "Void Hub · Doors",
    },
    {
        label: "Pet Simulator 99",
        value: "ps99",
        emoji: "🐾",
        desc: "Void Hub · PS99",
    },
];

const byValue = Object.fromEntries(SCRIPTS.map(s => [s.value, s]));

const commands = [
    new SlashCommandBuilder().setName("script").setDescription("Get the script · Beyond the Limits"),
    new SlashCommandBuilder().setName("key").setDescription("Get the key · Beyond the Limits"),
].map(c => c.toJSON());

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

function baseEmbed(title, description) {
    return new EmbedBuilder()
        .setColor(EMBER)
        .setTitle(title)
        .setDescription(description)
        .setFooter({ text: "Void Hub · Beyond the Limits" })
        .setTimestamp();
}

function menu(customId, placeholder) {
    const select = new StringSelectMenuBuilder()
        .setCustomId(customId)
        .setPlaceholder(placeholder)
        .addOptions(SCRIPTS.map(s => ({
            label: s.label,
            value: s.value,
            description: s.desc,
            emoji: s.emoji,
        })));
    return new ActionRowBuilder().addComponents(select);
}

async function registerCommands() {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    const route = GUILD_ID
        ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
        : Routes.applicationCommands(CLIENT_ID);
    await rest.put(route, { body: commands });
    console.log(`[Void Hub] slash commands registered ${GUILD_ID ? `to guild ${GUILD_ID}` : "globally"}`);
}

client.once("ready", async () => {
    console.log(`[Void Hub] online as ${client.user.tag}`);
    try {
        await registerCommands();
    } catch (e) {
        console.error("[Void Hub] command registration failed:", e);
    }
});

client.on("interactionCreate", async (interaction) => {
    try {
        if (interaction.isChatInputCommand()) {
            if (interaction.commandName === "script") {
                return interaction.reply({
                    embeds: [baseEmbed(
                        "⚡ Void Hub · Script",
                        "Pick a script from the dropdown below.\n**Beyond the Limits.**"
                    )],
                    components: [menu("pick_script", "⚡ Select a script...")],
                });
            }

            if (interaction.commandName === "key") {
                return interaction.reply({
                    embeds: [baseEmbed(
                        "🔑 Void Hub · Key",
                        "Pick a script from the dropdown to see how to get its key.\n**Beyond the Limits.**"
                    )],
                    components: [menu("pick_key", "🔑 Select a script...")],
                });
            }
        }

        if (interaction.isStringSelectMenu()) {
            const entry = byValue[interaction.values[0]];
            if (!entry) return interaction.reply({ content: "❌ Unknown selection.", ephemeral: true });

            if (interaction.customId === "pick_script") {
                const embed = new EmbedBuilder()
                    .setColor(INK)
                    .setTitle(`${entry.emoji} ${entry.label} · Script`)
                    .setDescription("```lua\n" + LOADSTRING + "\n```")
                    .addFields(
                        { name: "🔗 Source", value: "https://raw.githubusercontent.com/darshithcd26-sys/VOID-HUB/refs/heads/main/MAIN" },
                        { name: "🔑 Key", value: "Run `/key` — the key is provided inside the script", inline: true },
                    )
                    .setFooter({ text: "Void Hub · Beyond the Limits" })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
            }

            if (interaction.customId === "pick_key") {
                const embed = new EmbedBuilder()
                    .setColor(INK)
                    .setTitle(`${entry.emoji} ${entry.label} · Key`)
                    .setDescription(
                        "**The key is provided inside the script.**\n\n" +
                        "Run `/script`, execute it, and the key gate will show the key.\n\n" +
                        "```lua\n" + LOADSTRING + "\n```"
                    )
                    .setFooter({ text: "Void Hub · Beyond the Limits" })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed], ephemeral: true });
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
        res.end("Void Hub bot alive");
    }).listen(process.env.PORT, "0.0.0.0", () => {
        console.log(`[Void Hub] HTTP health server on port ${process.env.PORT}`);
    });
}

process.on("SIGTERM", () => client.destroy());
client.login(TOKEN);
