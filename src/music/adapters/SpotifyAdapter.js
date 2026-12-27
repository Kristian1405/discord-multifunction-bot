const config = require('../../config/config');
const { isSpotifyUrl } = require('../utils/validateSource');

class SpotifyAdapter {
  constructor() {
    this.name = 'spotify';
    this._token = null;
    this._tokenExp = 0;
  }

  supports(input) {
    return isSpotifyUrl(input);
  }

  _parse(input) {
    // supports open.spotify.com/{type}/{id} and spotify:{type}:{id}
    try {
      const u = new URL(input);
      const parts = u.pathname.split('/').filter(Boolean); // [track, id]
      if (parts.length >= 2) return { type: parts[0], id: parts[1].split('?')[0] };
    } catch {}
    const m = input.match(/spotify:(track|album|playlist):([A-Za-z0-9]+)/);
    if (m) return { type: m[1], id: m[2] };
    return null;
  }

  async _getToken() {
    if (this._token && Date.now() < this._tokenExp - 30_000) return this._token;
    const { spotifyClientId, spotifyClientSecret } = config.music;
    if (!spotifyClientId || !spotifyClientSecret) {
      const err = new Error('Spotify butuh SPOTIFY_CLIENT_ID dan SPOTIFY_CLIENT_SECRET di .env.');
      err.code = 'SPOTIFY_CREDENTIALS_MISSING';
      throw err;
    }
    const auth = Buffer.from(`${spotifyClientId}:${spotifyClientSecret}`).toString('base64');
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ grant_type: 'client_credentials' }),
    });
    if (!res.ok) throw new Error(`Spotify auth gagal (${res.status}). Cek client ID/secret.`);
    const data = await res.json();
    this._token = data.access_token;
    this._tokenExp = Date.now() + (data.expires_in || 3600) * 1000;
    return this._token;
  }

  async _api(path) {
    const token = await this._getToken();
    const res = await fetch(`https://api.spotify.com/v1${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Spotify API error (${res.status}). ${text.includes('not found') ? 'Item tidak ditemukan.' : ''}`.trim());
    }
    return res.json();
  }

  async resolve(input, requestedBy) {
    const ref = this._parse(input);
    if (!ref) throw new Error('URL Spotify tidak valid.');
    if (ref.type === 'track') return [await this._resolveTrack(ref.id, requestedBy)];
    if (ref.type === 'album') return this._resolveAlbum(ref.id, requestedBy);
    if (ref.type === 'playlist') return this._resolvePlaylist(ref.id, requestedBy);
    throw new Error(`Tipe Spotify "${ref.type}" belum didukung.`);
  }

  _trackFromApi(t, requestedBy) {
    if (!t) return null;
    return {
      title: t.name || 'Unknown Track',
      artist: (t.artists || []).map((a) => a.name).join(', ') || 'Unknown Artist',
      duration: t.duration_ms || null,
      thumbnail: (t.album && t.album.images && t.album.images[0] && t.album.images[0].url) || null,
      source: 'spotify',
      sourceUrl: (t.external_urls && t.external_urls.spotify) || null,
      streamUrl: null, // Spotify does not provide bot-playable audio
      requestedBy,
    };
  }

  async _resolveTrack(id, requestedBy) {
    const t = await this._api(`/tracks/${encodeURIComponent(id)}`);
    const track = this._trackFromApi(t, requestedBy);
    if (!track) throw new Error('Track Spotify tidak ditemukan.');
    return track;
  }

  async _resolveAlbum(id, requestedBy) {
    const album = await this._api(`/albums/${encodeURIComponent(id)}?limit=50`);
    const tracks = [];
    let items = album.tracks?.items || [];
    // first page
    for (const t of items) {
      tracks.push({
        title: t.name || 'Unknown Track',
        artist: (t.artists || []).map((a) => a.name).join(', ') || 'Unknown Artist',
        duration: t.duration_ms || null,
        thumbnail: (album.images && album.images[0] && album.images[0].url) || null,
        source: 'spotify',
        sourceUrl: (t.external_urls && t.external_urls.spotify) || null,
        streamUrl: null,
        requestedBy,
      });
      if (tracks.length >= config.music.maxQueueSize) break;
    }
    // paginate remaining
    let next = album.tracks?.next;
    while (next && tracks.length < config.music.maxQueueSize) {
      const token = await this._getToken();
      const res = await fetch(next, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) break;
      const page = await res.json();
      for (const t of page.items || []) {
        tracks.push({
          title: t.name || 'Unknown Track',
          artist: (t.artists || []).map((a) => a.name).join(', ') || 'Unknown Artist',
          duration: t.duration_ms || null,
          thumbnail: (album.images && album.images[0] && album.images[0].url) || null,
          source: 'spotify',
          sourceUrl: (t.external_urls && t.external_urls.spotify) || null,
          streamUrl: null,
          requestedBy,
        });
        if (tracks.length >= config.music.maxQueueSize) break;
      }
      next = page.next;
    }
    if (!tracks.length) throw new Error('Album Spotify kosong atau tidak bisa diakses.');
    return tracks;
  }

  async _resolvePlaylist(id, requestedBy) {
    const tracks = [];
    let next = `https://api.spotify.com/v1/playlists/${encodeURIComponent(id)}/tracks?limit=100`;
    while (next && tracks.length < config.music.maxQueueSize) {
      const token = await this._getToken();
      const res = await fetch(next, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(`Spotify API error (${res.status}).`);
      const page = await res.json();
      for (const item of page.items || []) {
        const t = item.track;
        if (!t) continue;
        const track = this._trackFromApi(t, requestedBy);
        if (track) tracks.push(track);
        if (tracks.length >= config.music.maxQueueSize) break;
      }
      next = page.next;
    }
    if (!tracks.length) throw new Error('Playlist Spotify kosong atau tidak bisa diakses.');
    return tracks;
  }
}

module.exports = { SpotifyAdapter };
