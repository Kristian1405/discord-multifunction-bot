const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('shuffle').setDescription('Acak antrean lagu'),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player || player.queue.isEmpty()) return interaction.reply({ embeds: [embeds.warn('Shuffle', 'Queue kosong, tidak ada yang diacak.')], ephemeral: true });
    if (!interaction.member.voice?.channelId) return interaction.reply({ embeds: [embeds.error('Error', 'Kamu harus berada di voice channel.')], ephemeral: true });
    player.queue.shuffle();
    return interaction.reply({ embeds: [embeds.success('🔀 Shuffle', `Antrean diacak (${player.queue.size()} lagu).`)] });
  },
};
