const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('volume')
    .setDescription('Atur volume (1-100)')
    .addIntegerOption((opt) => opt.setName('level').setDescription('Level volume 1-100').setRequired(true).setMinValue(1).setMaxValue(100)),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player) return interaction.reply({ embeds: [embeds.warn('Volume', 'Tidak ada player aktif.')], ephemeral: true });
    if (!interaction.member.voice?.channelId) return interaction.reply({ embeds: [embeds.error('Error', 'Kamu harus berada di voice channel.')], ephemeral: true });
    const level = interaction.options.getInteger('level', true);
    const v = player.setVolume(level);
    return interaction.reply({ embeds: [embeds.success('🔊 Volume', `Volume diatur ke **${v}%**.`)] });
  },
};
