const { Ytdl } = require('@distube/ytdl-core');
const { isHttpUrl, isYouTubeUrl } = require('../utils/validateSource');

let ytdl = null;
function getYtdl() {
  if (!ytdl) ytdl = new Ytdl();
  return ytdl;
}

function makeYoutubeStream(url) {
  return async () => {
    const client = getYtdl();
    // Resolve info upfront so ytdl errors/retries surface instead of hanging AudioPlayer buffering.
    const info = await client.getInfo(url);
    return client.download(info, {
      filter: { hasAudio: true, hasVideo: false },
      quality: 'highestaudio',
    });
  };
}

/**
 * Attaches a playable stream for metadata-only tracks.
 * Uses @distube/ytdl-core (YouTube stream / YouTube search for Spotify metadata).
 */
class AuthorizedCatalogAdapter {
  constructor() {
    this.name = 'authorized-catalog';
  }

  async attachPlayable(track) {
    if (track.streamUrl && isHttpUrl(track.streamUrl)) return true;
    if (typeof track.createStream === 'function') return true;

    try {
      if (track.source === 'youtube' && track.sourceUrl && isYouTubeUrl(track.sourceUrl)) {
        track.createStream = makeYoutubeStream(track.sourceUrl);
        track.playbackSource = 'youtube';
        return true;
      }

      if (track.source === 'spotify' || (track.source === 'youtube' && !track.streamUrl)) {
        const query = [track.artist, track.title].filter(Boolean).join(' - ').slice(0, 200);
        if (!query) return false;
        const results = await getYtdl().search(query, { limit: 1 }).catch(() => []);
        const hit = results && results[0];
        if (hit && hit.url) {
          track.createStream = makeYoutubeStream(hit.url);
          track.playbackSource = 'youtube-search';
          track.playbackUrl = hit.url;
          return true;
        }
      }
    } catch {
      return false;
    }
    return false;
  }

  async findPlayableStream(track) {
    // legacy compat
    const ok = await this.attachPlayable(track);
    return ok ? (track.streamUrl || 'stream') : null;
  }
}

module.exports = { AuthorizedCatalogAdapter };
