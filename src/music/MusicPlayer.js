const fs = require('fs');
const path = require('path');
const { Transform } = require('stream');
const {
  createAudioPlayer,
  createAudioResource,
  joinVoiceChannel,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  NoSubscriberBehavior,
} = require('@discordjs/voice');
const { QueueManager } = require('./QueueManager');
const logger = require('../utils/logger');

try {
  const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
  if (ffmpegInstaller?.path) {
    try { fs.chmodSync(ffmpegInstaller.path, 0o755); } catch {}
    const dir = path.dirname(ffmpegInstaller.path);
    if (!(process.env.PATH || '').includes(dir)) {
      process.env.PATH = `${dir}${path.delimiter}${process.env.PATH || ''}`;
    }
    logger.info('FFmpeg binary configured', { path: ffmpegInstaller.path });
  }
} catch (err) {
  logger.warn('FFmpeg installer not available', { message: err.message });
}

class MusicPlayer {
  constructor({ guild, textChannelId, maxQueueSize, defaultVolume, idleTimeoutMs }) {
    this.guild = guild;
    this.guildId = guild.id;
    this.textChannelId = textChannelId;
    this.queue = new QueueManager({ maxSize: maxQueueSize });
    this.volume = defaultVolume;
    this.idleTimeoutMs = idleTimeoutMs;
    this.connection = null;
    this.player = createAudioPlayer({
      behaviors: { noSubscriber: NoSubscriberBehavior.Pause },
    });
    this.idleTimer = null;
    this.stoppedManually = false;
    this.nowPlayingMessageId = null;

    this.player.on(AudioPlayerStatus.Idle, () => {
      void this._onIdle();
    });
    this.player.on('stateChange', (oldState, newState) => {
      logger.info('AudioPlayer state', { guildId: this.guildId, from: oldState.status, to: newState.status });
    });
    this.player.on('error', (err) => {
      logger.error('Audio player error', { guildId: this.guildId, message: err.message });
      // try to advance so queue doesn't get stuck
      void this._onIdle(true);
    });
  }

  bindConnection(connection) {
    this.connection = connection;
    this.connection.subscribe(this.player);

    this.connection.on('stateChange', (oldState, newState) => {
      logger.info('VoiceConnection state', { guildId: this.guildId, from: oldState.status, to: newState.status });
    });
    this.connection.on('error', (err) => {
      logger.error('VoiceConnection error', { guildId: this.guildId, message: err.message });
    });

    this.connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(this.connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(this.connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
        // reconnecting automatically
      } catch {
        this.destroy('Koneksi voice terputus.');
      }
    });

    this.connection.on(VoiceConnectionStatus.Destroyed, () => {
      this._clearIdle();
    });
  }

  async connect(voiceChannel) {
    const connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: voiceChannel.guild.id,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator,
      selfDeaf: true,
    });
    this.bindConnection(connection);
    await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    this.textChannelId = this.textChannelId || voiceChannel.id;
    return connection;
  }

  async playNext() {
    const track = this.queue.next();
    if (!track) {
      this.queue.current = null;
      this._armIdle();
      return null;
    }
    return this._playTrack(track);
  }

  async _playTrack(track) {
    this._clearIdle();
    this.stoppedManually = false;
    if (!track.streamUrl && typeof track.createStream !== 'function') {
      throw new Error('Track tidak memiliki sumber audio yang bisa diputar.');
    }

    let source = track.streamUrl;
    let inputType;
    if (!source && typeof track.createStream === 'function') {
      const s = await track.createStream(); // { stream, type } or stream
      if (s && s.stream) { source = s.stream; inputType = s.type; }
      else source = s;
    }

    let sourceBytes = 0;
    let resourceInput = source;
    if (source && typeof source.pipe === 'function') {
      const tap = new Transform({
        transform(chunk, _enc, cb) {
          sourceBytes += chunk.length;
          cb(null, chunk);
        },
      });
      source.on('error', (err) => {
        logger.error('Audio source stream error', {
          guildId: this.guildId,
          message: err.message,
          code: err.code,
          cause: err.cause?.message,
        });
        tap.destroy(err);
      });
      tap.on('close', () => {
        if (typeof source.destroy === 'function' && !source.destroyed) source.destroy();
      });
      source.pipe(tap);
      resourceInput = tap;
    }

    const opts = { inlineVolume: true };
    if (inputType) opts.inputType = inputType;
    const resource = createAudioResource(resourceInput, opts);
    if (resource.volume) resource.volume.setVolume(this.volume / 100);

    this.player.play(resource);
    this.queue.current = track;

    try {
      await new Promise((resolve, reject) => {
        const cleanup = () => {
          clearTimeout(timer);
          this.player.off('stateChange', onState);
          this.player.off('error', onErr);
        };
        const timer = setTimeout(() => {
          cleanup();
          const detail = `player=${this.player.state.status}, voice=${this.connection?.state?.status || 'none'}, streamBytes=${sourceBytes}`;
          logger.error('Audio buffering timeout', { guildId: this.guildId, detail });
          reject(new Error(`Audio tidak mulai dalam 15 detik (${detail}).`));
        }, 15_000);
        const onState = (_old, next) => {
          if (next.status === AudioPlayerStatus.Playing) { cleanup(); resolve(); }
        };
        const onErr = (err) => { cleanup(); reject(err); };
        this.player.on('stateChange', onState);
        this.player.on('error', onErr);
      });
    } catch (err) {
      this.stoppedManually = true;
      try { this.player.stop(true); } catch {}
      this.queue.current = null;
      throw err;
    }

    return track;
  }

  async start(track) {
    // play immediately (used when nothing is playing)
    this.queue.current = track;
    return this._playTrack(track);
  }

  pause() {
    return this.player.pause(true);
  }

  resume() {
    return this.player.unpause();
  }

  skip() {
    // stopping forces Idle; Idle handler advances
    this.stoppedManually = false;
    return this.player.stop(true);
  }

  stop() {
    this.stoppedManually = true;
    this.queue.clear();
    this.player.stop(true);
    this._armIdle();
  }

  setVolume(level) {
    this.volume = Math.min(100, Math.max(1, Math.round(level)));
    const resource = this.player.state && this.player.state.resource;
    if (resource && resource.volume) resource.volume.setVolume(this.volume / 100);
    return this.volume;
  }

  async _onIdle(fromError = false) {
    if (this.stoppedManually) {
      this.stoppedManually = false;
      return;
    }
    const next = this.queue.next();
    if (!next) {
      this.queue.current = null;
      this._armIdle();
      return;
    }
    try {
      await this._playTrack(next);
      // notify via callback hook
      if (this.onTrackStart) this.onTrackStart(next, { fromError });
    } catch (err) {
      logger.error('Gagal memutar track berikutnya', { guildId: this.guildId, message: err.message });
      if (this.onTrackError) this.onTrackError(next, err);
      // try next track to avoid dead queue
      if (!this.queue.isEmpty()) {
        void this._onIdle(true);
      } else {
        this.queue.current = null;
        this._armIdle();
      }
    }
  }

  _armIdle() {
    this._clearIdle();
    if (!this.idleTimeoutMs) return;
    this.idleTimer = setTimeout(() => {
      this.destroy('Timeout idle: bot keluar otomatis.');
    }, this.idleTimeoutMs);
    if (this.idleTimer.unref) this.idleTimer.unref();
  }

  _clearIdle() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }

  destroy(reason) {
    this._clearIdle();
    this.queue.clear();
    try {
      this.player.stop(true);
    } catch {}
    try {
      if (this.connection) this.connection.destroy();
    } catch {}
    this.connection = null;
    if (this.onDestroy) this.onDestroy(reason);
  }

  get status() {
    return this.player.state.status;
  }

  isPlaying() {
    return this.player.state.status === AudioPlayerStatus.Playing;
  }

  isPaused() {
    return this.player.state.status === AudioPlayerStatus.Paused;
  }
}

module.exports = { MusicPlayer };
