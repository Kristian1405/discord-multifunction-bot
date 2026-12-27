const { Events, MessageFlags } = require('discord.js');
const { musicManager } = require('../music/MusicManager');
const embeds = require('../utils/embeds');
const logger = require('../utils/logger');

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction, client) {
    try {
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;
        await command.execute(interaction, client);
        return;
      }

      if (interaction.isButton()) {
        await handleMusicButton(interaction);
        return;
      }
    } catch (err) {
      logger.error('Interaction error', { command: interaction.commandName, message: err.message });
      const msg = err.code === 'NO_VOICE' || err.code === 'NO_PERMS' || err.code === 'DIFFERENT_CHANNEL'
        ? err.message
        : `Terjadi error: ${err.message || 'unknown'}`;
      const payload = { embeds: [embeds.error('Error', msg)], ephemeral: true };
      if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => {});
      else await interaction.reply(payload).catch(() => {});
    }
  },
};

async function handleMusicButton(interaction) {
  const id = interaction.customId || '';
  if (!id.startsWith('music:')) return;

  const [, action, guildId] = id.split(':');
  if (guildId !== interaction.guildId) {
    return interaction.reply({ embeds: [embeds.error('Error', 'Button ini bukan untuk server ini.')], ephemeral: true });
  }

  // only users in same voice channel can control
  const memberVoice = interaction.member?.voice?.channelId;
  const botVoice = interaction.guild.members.me?.voice?.channelId;
  if (!memberVoice || (botVoice && memberVoice !== botVoice)) {
    return interaction.reply({ embeds: [embeds.error('Ditolak', 'Kamu harus berada di voice channel yang sama dengan bot untuk mengontrol musik.')], ephemeral: true });
  }

  const player = musicManager.get(interaction.guildId);
  if (!player) {
    return interaction.reply({ embeds: [embeds.warn('Tidak ada musik', 'Tidak ada player aktif di server ini.')], ephemeral: true });
  }

  switch (action) {
    case 'pause': {
      if (player.isPaused()) {
        player.resume();
        return interaction.reply({ embeds: [embeds.success('Resume', 'Playback dilanjutkan.')], ephemeral: true });
      }
      if (player.isPlaying()) {
        player.pause();
        return interaction.reply({ embeds: [embeds.success('Pause', 'Playback dijeda.')], ephemeral: true });
      }
      return interaction.reply({ embeds: [embeds.warn('Info', 'Tidak ada lagu yang sedang diputar.')], ephemeral: true });
    }
    case 'skip': {
      if (!player.queue.current) return interaction.reply({ embeds: [embeds.warn('Info', 'Tidak ada lagu untuk di-skip.')], ephemeral: true });
      player.skip();
      return interaction.reply({ embeds: [embeds.success('Skip', 'Lagu dilewati.')], ephemeral: true });
    }
    case 'stop': {
      player.stop();
      player.destroy('Dihentikan lewat tombol.');
      return interaction.reply({ embeds: [embeds.success('Stop', 'Playback dihentikan dan bot keluar.')], ephemeral: true });
    }
    case 'queue': {
      const { formatDuration } = require('../music/utils/formatDuration');
      const lines = player.queue.toArray(10, 0).map((t, i) => `${i + 1}. **${t.title}** (${formatDuration(t.duration)})`);
      const desc = (player.queue.current ? `**Now:** ${player.queue.current.title}\n\n` : '') + (lines.join('\n') || 'Queue kosong.');
      return interaction.reply({ embeds: [embeds.music('Queue', desc)], ephemeral: true });
    }
    default:
      return interaction.reply({ embeds: [embeds.warn('Info', 'Aksi tidak dikenal.')], ephemeral: true });
  }
}
