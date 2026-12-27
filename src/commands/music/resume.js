const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('resume').setDescription('Lanjutkan lagu yang dijeda'),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player || !player.queue.current) return interaction.reply({ embeds: [embeds.warn('Resume', 'Tidak ada lagu yang sedang diputar.')], ephemeral: true });
    if (!interaction.member.voice?.channelId) return interaction.reply({ embeds: [embeds.error('Error', 'Kamu harus berada di voice channel.')], ephemeral: true });
    if (!player.isPaused()) return interaction.reply({ embeds: [embeds.warn('Resume', 'Lagu tidak sedang dijeda.')], ephemeral: true });
    player.resume();
    return interaction.reply({ embeds: [embeds.success('▶️ Resume', `**${player.queue.current.title}** dilanjutkan.`)] });
  },
};
