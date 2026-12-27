const config = require('../../config/config');
const { isYouTubeUrl } = require('../utils/validateSource');

const YT_HOSTS = ['youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtube.com', 'm.youtube.com'];

function parseId(urlStr) {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1) || null;
    if (host.endsWith('youtube.com')) {
      if (u.pathname === '/watch') return u.searchParams.get('v');
      if (u.pathname.startsWith('/shorts/')) return u.pathname.split('/')[2] || null;
      if (u.pathname.startsWith('/embed/')) return u.pathname.split('/')[2] || null;
    }
    return null;
  } catch {
    return null;
  }
}

function parsePlaylistId(urlStr) {
  try {
    const u = new URL(urlStr);
    return u.searchParams.get('list');
  } catch {
    return null;
  }
}

function parseIsoDuration(iso) {
  // PT#H#M#S
  const m = iso && iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return null;
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const s = Number(m[3] || 0);
  return ((h * 3600) + (min * 60) + s) * 1000;
}

class YouTubeAdapter {
  constructor() {
    this.name = 'youtube';
  }

  supports(input) {
    return isYouTubeUrl(input);
  }

  async resolve(input, requestedBy) {
    const playlistId = parsePlaylistId(input);
    const videoId = parseId(input);

    // Playlist (needs API key)
    if (playlistId && !videoId) {
      return this._resolvePlaylist(playlistId, requestedBy);
    }
    if (playlistId && videoId) {
      // URL has both; prefer the single video but keep playlist info available via explicit playlist URL
      // If user pasted a playlist link, they may want the playlist; check path
      try {
        const u = new URL(input);
        if (u.pathname === '/playlist') return this._resolvePlaylist(playlistId, requestedBy);
      } catch {}
    }

    if (!videoId) throw new Error('URL YouTube tidak valid atau video ID tidak ditemukan.');
    return [await this._resolveVideo(videoId, input, requestedBy)];
  }

  async search(query, requestedBy, limit = 1) {
    if (!config.music.youtubeApiKey) {
      const err = new Error('Pencarian YouTube butuh YOUTUBE_API_KEY (YouTube Data API v3). Tambahkan key atau gunakan URL langsung.');
      err.code = 'YOUTUBE_KEY_MISSING';
      throw err;
    }
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('type', 'video');
    url.searchParams.set('maxResults', String(limit));
    url.searchParams.set('q', query);
    url.searchParams.set('key', config.music.youtubeApiKey);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`YouTube API error (${res.status}).`);
    const data = await res.json();
    const ids = (data.items || []).map((it) => it.id && it.id.videoId).filter(Boolean);
    if (!ids.length) return [];
    // fetch details for duration
    const details = await this._fetchVideoDetails(ids);
    return ids.map((id) => {
      const d = details.get(id);
      return this._trackFromDetails(id, d, requestedBy);
    }).filter(Boolean);
  }

  async _resolveVideo(videoId, sourceUrl, requestedBy) {
    if (config.music.youtubeApiKey) {
      const details = await this._fetchVideoDetails([videoId]);
      const d = details.get(videoId);
      if (d) return this._trackFromDetails(videoId, d, requestedBy);
    }
    // Fallback: oEmbed (no key, no duration)
    const oembed = new URL('https://www.youtube.com/oembed');
    oembed.searchParams.set('url', `https://www.youtube.com/watch?v=${videoId}`);
    oembed.searchParams.set('format', 'json');
    const res = await fetch(oembed);
    if (!res.ok) throw new Error('Video YouTube tidak ditemukan atau tidak bisa diakses.');
    const data = await res.json();
    return {
      title: data.title || 'YouTube Video',
      artist: data.author_name || 'Unknown',
      duration: null,
      thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      source: 'youtube',
      sourceUrl: `https://www.youtube.com/watch?v=${videoId}`,
      streamUrl: null, // no unauthorized extraction
      requestedBy,
    };
  }

  async _fetchVideoDetails(ids) {
    const url = new URL('https://www.googleapis.com/youtube/v3/videos');
    url.searchParams.set('part', 'snippet,contentDetails,status');
    url.searchParams.set('id', ids.join(','));
    url.searchParams.set('key', config.music.youtubeApiKey);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`YouTube API error (${res.status}).`);
    const data = await res.json();
    const map = new Map();
    for (const it of data.items || []) map.set(it.id, it);
    return map;
  }

  _trackFromDetails(id, d, requestedBy) {
    if (!d) return null;
    return {
      title: d.snippet?.title || 'YouTube Video',
      artist: d.snippet?.channelTitle || 'Unknown',
      duration: parseIsoDuration(d.contentDetails?.duration),
      thumbnail: d.snippet?.thumbnails?.high?.url || d.snippet?.thumbnails?.default?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      source: 'youtube',
      sourceUrl: `https://www.youtube.com/watch?v=${id}`,
      streamUrl: null, // no unauthorized extraction
      requestedBy,
    };
  }

  async _resolvePlaylist(playlistId, requestedBy) {
    if (!config.music.youtubeApiKey) {
      const err = new Error('Playlist YouTube butuh YOUTUBE_API_KEY untuk membaca metadata. Tambahkan key ke .env.');
      err.code = 'YOUTUBE_KEY_MISSING';
      throw err;
    }
    const tracks = [];
    let pageToken = '';
    while (tracks.length < config.music.maxQueueSize) {
      const url = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
      url.searchParams.set('part', 'snippet,contentDetails');
      url.searchParams.set('maxResults', '50');
      url.searchParams.set('playlistId', playlistId);
      url.searchParams.set('key', config.music.youtubeApiKey);
      if (pageToken) url.searchParams.set('pageToken', pageToken);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`YouTube API error (${res.status}).`);
      const data = await res.json();
      const ids = (data.items || []).map((it) => it.contentDetails?.videoId).filter(Boolean);
      if (ids.length) {
        const details = await this._fetchVideoDetails(ids);
        for (const id of ids) {
          const t = this._trackFromDetails(id, details.get(id), requestedBy);
          if (t) tracks.push(t);
          if (tracks.length >= config.music.maxQueueSize) break;
        }
      }
      pageToken = data.nextPageToken;
      if (!pageToken) break;
    }
    if (!tracks.length) throw new Error('Playlist YouTube kosong atau tidak bisa diakses.');
    return tracks;
  }
}

module.exports = { YouTubeAdapter };
