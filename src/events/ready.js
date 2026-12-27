const { Events, REST, Routes } = require('discord.js');
const config = require('../config/config');
const logger = require('../utils/logger');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    logger.info(`Bot ready sebagai ${client.user.tag}`);
    client.user.setActivity('/play | /ask', { type: 2 }); // Listening

    // Register slash commands
    try {
      const commands = [...client.commands.values()].map((c) => c.data.toJSON());
      const rest = new REST({ version: '10' }).setToken(config.discord.token);
      if (config.discord.guildId && config.discord.clientId) {
        await rest.put(Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId), { body: commands });
        logger.info(`Registered ${commands.length} guild commands.`, { guildId: config.discord.guildId });
      } else if (config.discord.clientId) {
        await rest.put(Routes.applicationCommands(config.discord.clientId), { body: commands });
        logger.info(`Registered ${commands.length} global commands (may take up to 1h).`);
      } else {
        logger.warn('CLIENT_ID kosong; skip command registration. Set CLIENT_ID untuk auto-register.');
      }
    } catch (err) {
      logger.error('Gagal register commands', { message: err.message });
    }
  },
};
