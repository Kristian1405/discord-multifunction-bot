const { PermissionsBitField } = require('discord.js');
const { MusicPlayer } = require('./MusicPlayer');
const { SourceResolver } = require('./SourceResolver');
const config = require('../config/config');
const logger = require('../utils/logger');

class MusicManager {
  constructor() {
    this.players = new Map(); // guildId -> MusicPlayer
    this.resolver = new SourceResolver();
  }

  get(guildId) {
    return this.players.get(guildId) || null;
  }

  getOrCreate(guild) {
    let player = this.players.get(guild.id);
    if (player) return player;
    player = new MusicPlayer({
      guild,
      textChannelId: null,
      maxQueueSize: config.music.maxQueueSize,
      defaultVolume: config.music.defaultVolume,
      idleTimeoutMs: config.music.idleTimeoutMs,
    });
    player.onDestroy = (reason) => {
      logger.info('Music player destroyed', { guildId: guild.id, reason });
      this.players.delete(guild.id);
    };
    this.players.set(guild.id, player);
    return player;
  }

  async ensureVoice(interaction) {
    const member = interaction.member;
    const voiceChannel = member?.voice?.channel;
    if (!voiceChannel) {
      const err = new Error('Kamu harus berada di voice channel dulu.');
      err.code = 'NO_VOICE';
      throw err;
    }

    const me = interaction.guild.members.me;
    const perms = voiceChannel.permissionsFor(me);
    if (!perms?.has(PermissionsBitField.Flags.Connect) || !perms?.has(PermissionsBitField.Flags.Speak)) {
      const err = new Error('Bot tidak punya izin Connect/Speak di voice channel itu.');
      err.code = 'NO_PERMS';
      throw err;
    }

    const existing = this.get(interaction.guildId);
    if (existing?.connection && existing.connection.joinConfig.channelId !== voiceChannel.id) {
      // if bot is in a different voice channel, block unless bot is idle/alone
      const botChannelId = existing.connection.joinConfig.channelId;
      const botChannel = interaction.guild.channels.cache.get(botChannelId);
      const humanCount = botChannel ? botChannel.members.filter((m) => !m.user.bot).size : 0;
      if (humanCount > 0) {
        const err = new Error('Bot sedang dipakai di voice channel lain di server ini.');
        err.code = 'DIFFERENT_CHANNEL';
        throw err;
      }
      // move: drop old connection only, keep queue/player state
      try { existing.connection.destroy(); } catch {}
      existing.connection = null;
    }

    return voiceChannel;
  }

  /**
   * Main /play entry: resolve, connect, enqueue, start if idle.
   */
  async play(interaction, query) {
    const voiceChannel = await this.ensureVoice(interaction);
    const requestedBy = { id: interaction.user.id, username: interaction.user.username };
    const { tracks, warnings, unresolvedCount } = await this.resolver.resolve(query, requestedBy);

    const player = this.getOrCreate(interaction.guild);
    player.textChannelId = interaction.channelId;

    if (!player.connection) {
      await player.connect(voiceChannel);
    }

    const wasIdle = !player.queue.current && !player.isPlaying() && !player.isPaused();
    const added = player.queue.addMany(tracks);
    let started = null;
    if (wasIdle && added.length > 0) {
      // pull first added track into current and play
      started = player.queue.next();
      await player.start(started);
    }

    return {
      player,
      added,
      started: started || player.queue.current,
      startedNow: Boolean(started),
      warnings,
      unresolvedCount,
    };
  }

  destroyGuild(guildId, reason = 'Stop') {
    const player = this.players.get(guildId);
    if (player) player.destroy(reason);
    this.players.delete(guildId);
  }
}

const musicManager = new MusicManager();
module.exports = { musicManager, MusicManager };
