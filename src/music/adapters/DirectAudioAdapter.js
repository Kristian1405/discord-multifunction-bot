const fs = require('fs');
const path = require('path');
const { isHttpUrl, isDirectAudioUrl } = require('../utils/validateSource');

class DirectAudioAdapter {
  constructor() {
    this.name = 'direct';
  }

  supports(input) {
    if (isDirectAudioUrl(input)) return true;
    // local file path
    if (!isHttpUrl(input) && /\.(mp3|ogg|wav|flac|m4a|aac|webm)$/i.test(input)) {
      return fs.existsSync(path.resolve(input));
    }
    return false;
  }

  async resolve(input, requestedBy) {
    if (isDirectAudioUrl(input)) {
      const name = decodeURIComponent(new URL(input).pathname.split('/').pop() || 'Audio');
      return [{
        title: name.replace(/\.[^.]+$/, '') || 'Direct Audio',
        artist: 'Direct URL',
        duration: null,
        thumbnail: null,
        source: 'direct',
        sourceUrl: input,
        streamUrl: input,
        requestedBy,
      }];
    }
    // local file
    const resolved = path.resolve(input);
    if (!fs.existsSync(resolved)) throw new Error('File audio lokal tidak ditemukan.');
    const name = path.basename(resolved);
    return [{
      title: name.replace(/\.[^.]+$/, ''),
      artist: 'Local File',
      duration: null,
      thumbnail: null,
      source: 'local',
      sourceUrl: resolved,
      streamUrl: resolved,
      requestedBy,
    }];
  }
}

module.exports = { DirectAudioAdapter };
