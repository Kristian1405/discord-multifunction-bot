const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { music } = require('../utils/embeds');
const { formatDuration } = require('./utils/formatDuration');

function trackEmbed(track, { titlePrefix = 'Now Playing', queuePosition = null, volume = null } = {}) {
  const desc = [
    `**${track.title}**`,
    `Artis: ${track.artist || 'Unknown'}`,
    `Durasi: ${formatDuration(track.duration)}`,
    `Sumber: ${track.source || 'unknown'}`,
    `Diminta oleh: ${track.requestedBy?.username ? `<@${track.requestedBy.id}>` : 'Unknown'}`,
    queuePosition ? `Posisi antrean: ${queuePosition}` : null,
    volume !== null ? `Volume: ${volume}%` : null,
  ].filter(Boolean).join('\n');

  const embed = music(titlePrefix, desc);
  if (track.thumbnail) embed.setThumbnail(track.thumbnail);
  if (track.sourceUrl) embed.setURL(track.sourceUrl);
  return embed;
}

function musicButtons(guildId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`music:pause:${guildId}`).setLabel('Pause/Resume').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`music:skip:${guildId}`).setLabel('Skip').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`music:stop:${guildId}`).setLabel('Stop').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId(`music:queue:${guildId}`).setLabel('Queue').setStyle(ButtonStyle.Secondary),
  );
}

module.exports = { trackEmbed, musicButtons };
