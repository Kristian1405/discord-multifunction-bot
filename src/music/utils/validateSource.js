const { URL } = require('url');

const ALLOWED_AUDIO_EXT = ['.mp3', '.ogg', '.wav', '.flac', '.m4a', '.aac', '.webm'];
const ALLOWED_PROTOCOLS = ['http:', 'https:'];

function isHttpUrl(value) {
  try {
    const u = new URL(value);
    return ALLOWED_PROTOCOLS.includes(u.protocol);
  } catch {
    return false;
  }
}

function isDirectAudioUrl(value) {
  if (!isHttpUrl(value)) return false;
  try {
    const u = new URL(value);
    const path = u.pathname.toLowerCase();
    return ALLOWED_AUDIO_EXT.some((ext) => path.endsWith(ext));
  } catch {
    return false;
  }
}

function isYouTubeUrl(value) {
  if (!isHttpUrl(value)) return false;
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    return ['youtube.com', 'music.youtube.com', 'youtu.be'].includes(host);
  } catch {
    return false;
  }
}

function isSpotifyUrl(value) {
  if (!isHttpUrl(value)) return false;
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    return host === 'open.spotify.com' || host === 'play.spotify.com';
  } catch {
    return false;
  }
}

function detectSource(value) {
  if (isYouTubeUrl(value)) return 'youtube';
  if (isSpotifyUrl(value)) return 'spotify';
  if (isDirectAudioUrl(value)) return 'direct';
  if (isHttpUrl(value)) return 'url'; // maybe radio/stream; resolver will validate
  return 'search';
}

module.exports = {
  isHttpUrl,
  isDirectAudioUrl,
  isYouTubeUrl,
  isSpotifyUrl,
  detectSource,
  ALLOWED_AUDIO_EXT,
};
