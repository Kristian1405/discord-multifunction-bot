const { detectSource, isHttpUrl } = require('./utils/validateSource');
const { YouTubeAdapter } = require('./adapters/YouTubeAdapter');
const { SpotifyAdapter } = require('./adapters/SpotifyAdapter');
const { DirectAudioAdapter } = require('./adapters/DirectAudioAdapter');
const { AuthorizedCatalogAdapter } = require('./adapters/AuthorizedCatalogAdapter');

class SourceResolver {
  constructor() {
    this.youtube = new YouTubeAdapter();
    this.spotify = new SpotifyAdapter();
    this.direct = new DirectAudioAdapter();
    this.catalog = new AuthorizedCatalogAdapter();
  }

  /**
   * Resolve input into playable track objects.
   * Returns { tracks, warnings }.
   */
  async resolve(input, requestedBy) {
    input = String(input || '').trim();
    if (!input) throw new Error('Masukkan URL atau judul lagu.');
    const kind = detectSource(input);
    let tracks = [];

    if (kind === 'youtube') {
      tracks = await this.youtube.resolve(input, requestedBy);
    } else if (kind === 'spotify') {
      tracks = await this.spotify.resolve(input, requestedBy);
    } else if (kind === 'direct') {
      tracks = await this.direct.resolve(input, requestedBy);
    } else if (kind === 'url') {
      // Generic http(s) URL: try as direct/radio stream.
      tracks = [{
        title: this._nameFromUrl(input),
        artist: 'External Stream',
        duration: null,
        thumbnail: null,
        source: 'url',
        sourceUrl: input,
        streamUrl: input,
        requestedBy,
      }];
    } else {
      // Plain text search: try YouTube search for metadata (requires YOUTUBE_API_KEY).
      tracks = await this.youtube.search(input, requestedBy, 1);
      if (!tracks.length) {
        throw new Error(`Tidak ada hasil untuk "${input}". Coba pakai URL langsung (MP3/radio) atau URL YouTube/Spotify.`);
      }
    }

    if (!tracks.length) throw new Error('Tidak ada track yang bisa di-resolve.');

    // Attach authorized playable stream when possible.
    const playable = [];
    const unresolved = [];
    for (const t of tracks) {
      if (t.streamUrl && isHttpUrl(t.streamUrl)) {
        playable.push(t);
        continue;
      }
      // For local files, streamUrl is a path (not http)
      if (t.streamUrl && !isHttpUrl(t.streamUrl)) {
        playable.push(t);
        continue;
      }
      const found = await this.catalog.findPlayableStream(t);
      if (found) {
        t.streamUrl = found;
        playable.push(t);
      } else {
        unresolved.push(t);
      }
    }

    if (!playable.length) {
      // Build a clear, honest message.
      const sample = unresolved[0];
      const src = sample?.source || kind;
      if (src === 'spotify') {
        throw new Error(
          `Metadata Spotify ditemukan ("${sample.title}" - ${sample.artist}), tapi audio tidak bisa diputar. ` +
          'Spotify tidak menyediakan stream audio untuk bot, dan tidak ada katalog audio resmi yang dikonfigurasi. ' +
          'Gunakan URL audio langsung (MP3/stream) yang diizinkan, atau konfigurasi katalog audio resmi.'
        );
      }
      if (src === 'youtube') {
        throw new Error(
          `Metadata YouTube ditemukan ("${sample.title}" - ${sample.artist}), tapi audio tidak bisa diputar. ` +
          'Bot ini tidak melakukan ekstraksi/download audio YouTube yang tidak diizinkan. ' +
          'Gunakan URL audio langsung (MP3/radio) yang diizinkan, atau sediakan sumber audio resmi.'
        );
      }
      throw new Error('Sumber audio tidak tersedia atau tidak diizinkan untuk diputar.');
    }

    const warnings = [];
    if (unresolved.length) {
      warnings.push(`${unresolved.length} track dilewati karena sumber audio tidak tersedia/diizinkan.`);
    }
    return { tracks: playable, warnings, unresolvedCount: unresolved.length };
  }

  _nameFromUrl(input) {
    try {
      const u = new URL(input);
      const last = decodeURIComponent(u.pathname.split('/').pop() || '');
      return last.replace(/\.[^.]+$/, '') || u.hostname;
    } catch {
      return 'External Audio';
    }
  }
}

module.exports = { SourceResolver };
