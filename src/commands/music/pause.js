const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('pause').setDescription('Jeda lagu yang sedang diputar'),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player || !player.queue.current) return interaction.reply({ embeds: [embeds.warn('Pause', 'Tidak ada lagu yang sedang diputar.')], ephemeral: true });
    if (!interaction.member.voice?.channelId) return interaction.reply({ embeds: [embeds.error('Error', 'Kamu harus berada di voice channel.')], ephemeral: true });
    if (player.isPaused()) return interaction.reply({ embeds: [embeds.warn('Pause', 'Lagu sudah dijeda. Gunakan /resume.')], ephemeral: true });
    player.pause();
    return interaction.reply({ embeds: [embeds.success('⏸️ Pause', `**${player.queue.current.title}** dijeda.`)] });
  },
};
