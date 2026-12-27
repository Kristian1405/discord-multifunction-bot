const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('leave').setDescription('Keluarkan bot dari voice channel'),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player?.connection) return interaction.reply({ embeds: [embeds.warn('Leave', 'Bot tidak sedang di voice channel.')], ephemeral: true });
    player.destroy('Leave command');
    return interaction.reply({ embeds: [embeds.success('👋 Leave', 'Bot keluar dari voice channel.')] });
  },
};
