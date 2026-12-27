const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const { trackEmbed, musicButtons } = require('../../music/ui');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Putar lagu dari URL YouTube/Spotify/audio langsung atau judul lagu')
    .addStringOption((opt) =>
      opt.setName('query').setDescription('URL atau judul lagu').setRequired(true)
    ),
  async execute(interaction) {
    const query = interaction.options.getString('query', true);
    await interaction.deferReply();

    try {
      const result = await musicManager.play(interaction, query);
      const { added, startedNow, player, warnings } = result;
      const track = startedNow ? result.started : added[added.length - 1];
      const isPlaylist = added.length > 1;

      if (startedNow) {
        const embed = trackEmbed(track, { titlePrefix: '▶️ Now Playing', volume: player.volume });
        const content = warnings.length ? `⚠️ ${warnings.join(' ')}` : null;
        await interaction.editReply({ content, embeds: [embed], components: [musicButtons(interaction.guildId)] });
      } else {
        const embed = trackEmbed(track, {
          titlePrefix: isPlaylist ? `✅ ${added.length} lagu ditambahkan` : '✅ Ditambahkan ke Queue',
          queuePosition: player.queue.size(),
          volume: player.volume,
        });
        const content = warnings.length ? `⚠️ ${warnings.join(' ')}` : null;
        await interaction.editReply({ content, embeds: [embed] });
      }
    } catch (err) {
      const msg = err.message || 'Gagal memutar lagu.';
      await interaction.editReply({ embeds: [embeds.error('Tidak bisa memutar', msg)] });
    }
  },
};
