const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');
const { formatDuration } = require('../../music/utils/formatDuration');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('queue')
    .setDescription('Lihat antrean lagu')
    .addIntegerOption((opt) => opt.setName('page').setDescription('Halaman').setMinValue(1)),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player || (!player.queue.current && player.queue.isEmpty())) {
      return interaction.reply({ embeds: [embeds.warn('Queue', 'Queue kosong.')], ephemeral: true });
    }
    const page = (interaction.options.getInteger('page') || 1) - 1;
    const perPage = 10;
    const start = page * perPage;
    const items = player.queue.toArray(perPage, start);
    const total = player.queue.size();
    const totalPages = Math.max(1, Math.ceil(total / perPage));

    const lines = items.map((t, i) => `**${start + i + 1}.** ${t.title} — ${t.artist} (${formatDuration(t.duration)}) • <@${t.requestedBy.id}>`);
    const now = player.queue.current
      ? `**Now Playing:** ${player.queue.current.title} (${formatDuration(player.queue.current.duration)})\nLoop: ${player.queue.loopMode} | Volume: ${player.volume}%\n\n`
      : '';
    const desc = now + (lines.join('\n') || 'Tidak ada lagu berikutnya.') + `\n\nHalaman ${page + 1}/${totalPages} • Total antrean: ${total}`;
    return interaction.reply({ embeds: [embeds.music('📜 Queue', desc)] });
  },
};
