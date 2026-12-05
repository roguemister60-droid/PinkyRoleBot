
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const command = new SlashCommandBuilder()
  .setName("createroles")
  .setDescription("Create multiple roles from a paragraph")
  .addStringOption(option =>
    option
      .setName("roles")
      .setDescription("Paste your role names, one per line")
      .setRequired(true)
  );

client.once("ready", async () => {
  console.log(`Logged in as ${client.user.tag}`);

  const rest = new REST({ version: "10" }).setToken(
    process.env.DISCORD_TOKEN
  );

  await rest.put(
    Routes.applicationGuildCommands(
      process.env.CLIENT_ID,
      process.env.GUILD_ID
    ),
    { body: [command.toJSON()] }
  );

  console.log("Slash commands registered!");
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "createroles") return;

  if (!interaction.memberPermissions.has(
    PermissionFlagsBits.ManageRoles
  )) {
    return interaction.reply({
      content: "You need Manage Roles permission!",
      ephemeral: true
    });
  }

  await interaction.deferReply({ ephemeral: true });

  const lines = interaction.options.getString("roles")
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);

  let created = 0;
  let skipped = 0;
  let failed = 0;

  for (const line of lines) {
    const match = line.match(/^(\p{Extended_Pictographic}(?:\uFE0F)?(?:\u200D\p{Extended_Pictographic})*)\s*(?:[-|:]\s*)?(.*)$/u);

    const emoji = match ? match[1] : "";
    const name = (match ? match[2] : line).trim();

    if (!name || name.length > 100) {
      failed++;
      continue;
    }

    if (interaction.guild.roles.cache.some(
      role => role.name.toLowerCase() === name.toLowerCase()
    )) {
      skipped++;
      continue;
    }

    try {
      await interaction.guild.roles.create({
        name: emoji ? `${emoji} ${name}` : name,
        reason: "PinkyRoleBot bulk role creation"
      });
      created++;
    } catch (error) {
      console.error(error);
      failed++;
    }
  }

  await interaction.editReply(
    `🏅 **Role creation complete!**\n\n` +
    `✅ Created: ${created}\n` +
    `⏭️ Already existed: ${skipped}\n` +
    `❌ Failed: ${failed}`
  );
});

client.login(process.env.DISCORD_TOKEN);
