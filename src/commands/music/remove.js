const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('remove')
    .setDescription('Hapus lagu dari queue')
    .addIntegerOption((opt) => opt.setName('position').setDescription('Posisi lagu di queue').setRequired(true).setMinValue(1)),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player || player.queue.isEmpty()) return interaction.reply({ embeds: [embeds.warn('Remove', 'Queue kosong.')], ephemeral: true });
    if (!interaction.member.voice?.channelId) return interaction.reply({ embeds: [embeds.error('Error', 'Kamu harus berada di voice channel.')], ephemeral: true });
    const pos = interaction.options.getInteger('position', true);
    const removed = player.queue.remove(pos);
    if (!removed) return interaction.reply({ embeds: [embeds.error('Remove', 'Posisi tidak valid.')], ephemeral: true });
    return interaction.reply({ embeds: [embeds.success('🗑️ Remove', `Dihapus: **${removed.title}**`)] });
  },
};
