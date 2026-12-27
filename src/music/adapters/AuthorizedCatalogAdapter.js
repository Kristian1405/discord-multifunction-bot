const { isHttpUrl } = require('../utils/validateSource');

/**
 * Resolves a playable streamUrl for a metadata-only track (e.g. Spotify).
 * Only attaches streams that are already authorized/accessible URLs.
 * This does NOT scrape or bypass platform restrictions.
 */
class AuthorizedCatalogAdapter {
  constructor() {
    this.name = 'authorized-catalog';
  }

  async findPlayableStream(track) {
    // If track already has a valid http(s) stream URL (e.g. direct/radio), accept it.
    if (track.streamUrl && isHttpUrl(track.streamUrl)) {
      return track.streamUrl;
    }
    // No authorized catalog lookup configured. Extend here with a licensed catalog API if available.
    return null;
  }
}

module.exports = { AuthorizedCatalogAdapter };
