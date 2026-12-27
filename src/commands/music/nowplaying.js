const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const { trackEmbed, musicButtons } = require('../../music/ui');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('nowplaying').setDescription('Lihat lagu yang sedang diputar'),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player || !player.queue.current) {
      return interaction.reply({ embeds: [embeds.warn('Now Playing', 'Tidak ada lagu yang sedang diputar.')], ephemeral: true });
    }
    const status = player.isPaused() ? '⏸️ Paused' : '▶️ Playing';
    const embed = trackEmbed(player.queue.current, { titlePrefix: `${status} - Now Playing`, volume: player.volume });
    embed.addFields({ name: 'Loop', value: player.queue.loopMode, inline: true });
    return interaction.reply({ embeds: [embed], components: [musicButtons(interaction.guildId)] });
  },
};
