const { SlashCommandBuilder } = require('discord.js');
const { aiManager } = require('../../ai/AIManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('clear').setDescription('Hapus riwayat percakapan AI kamu di server ini'),
  async execute(interaction) {
    aiManager.clear(interaction.guildId, interaction.user.id);
    return interaction.reply({ embeds: [embeds.success('AI Memory', 'Riwayat percakapan kamu sudah dihapus.')], ephemeral: true });
  },
};
