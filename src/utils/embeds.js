const { EmbedBuilder } = require('discord.js');

const COLORS = {
  primary: 0x5865f2,
  success: 0x57f287,
  warning: 0xfee75c,
  error: 0xed4245,
  music: 0xa855f7,
};

function base(color = COLORS.primary) {
  return new EmbedBuilder().setColor(color).setTimestamp();
}

function info(title, description) {
  return base(COLORS.primary).setTitle(title).setDescription(description);
}

function success(title, description) {
  return base(COLORS.success).setTitle(title).setDescription(description);
}

function warn(title, description) {
  return base(COLORS.warning).setTitle(title).setDescription(description);
}

function error(title, description) {
  return base(COLORS.error).setTitle(title).setDescription(description);
}

function music(title, description) {
  return base(COLORS.music).setTitle(title).setDescription(description);
}

module.exports = { COLORS, base, info, success, warn, error, music };
