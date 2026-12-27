const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder().setName('stop').setDescription('Hentikan musik dan bersihkan queue'),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player) return interaction.reply({ embeds: [embeds.warn('Stop', 'Tidak ada player aktif.')], ephemeral: true });
    if (!interaction.member.voice?.channelId) return interaction.reply({ embeds: [embeds.error('Error', 'Kamu harus berada di voice channel.')], ephemeral: true });
    player.stop();
    player.destroy('Stop command');
    return interaction.reply({ embeds: [embeds.success('⏹️ Stop', 'Playback dihentikan, queue dibersihkan, bot keluar.')] });
  },
};
