const { SlashCommandBuilder } = require('discord.js');
const { musicManager } = require('../../music/MusicManager');
const embeds = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('loop')
    .setDescription('Atur mode pengulangan')
    .addStringOption((opt) =>
      opt.setName('mode').setDescription('Mode loop').setRequired(true)
        .addChoices(
          { name: 'off', value: 'off' },
          { name: 'track', value: 'track' },
          { name: 'queue', value: 'queue' },
        )
    ),
  async execute(interaction) {
    const player = musicManager.get(interaction.guildId);
    if (!player) return interaction.reply({ embeds: [embeds.warn('Loop', 'Tidak ada player aktif.')], ephemeral: true });
    if (!interaction.member.voice?.channelId) return interaction.reply({ embeds: [embeds.error('Error', 'Kamu harus berada di voice channel.')], ephemeral: true });
    const mode = interaction.options.getString('mode', true);
    player.queue.setLoop(mode);
    const label = { off: 'mati', track: 'satu lagu', queue: 'seluruh queue' }[mode];
    return interaction.reply({ embeds: [embeds.success('🔁 Loop', `Mode loop: **${label}**.`)] });
  },
};
