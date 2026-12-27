const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('skip').setDescription('Lewati lagu saat ini'),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player || !player.queue.current) return interaction.reply({ embeds: [embeds.warn('Skip', 'Tidak ada lagu untuk dilewati.')], ephemeral: true });
    if (!interaction.member.voice?.channelId) return interaction.reply({ embeds: [embeds.error('Error', 'Kamu harus berada di voice channel.')], ephemeral: true });
    const title = player.queue.current.title;
    player.skip();
    return interaction.reply({ embeds: [embeds.success('⏭️ Skip', `**${title}** dilewati.`)] });
  },
};
