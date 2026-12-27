# ADDITIONAL SPECIFICATION — YOUTUBE & SPOTIFY INTEGRATION

## 1. Supported Music Input

The `/play` command must accept:

- YouTube video URLs.
- YouTube playlist URLs, subject to supported playback and applicable terms.
- Spotify track URLs.
- Spotify album URLs.
- Spotify playlist URLs.
- Plain song titles.
- Artist and song title combinations.
- Supported direct audio URLs.

## 2. YouTube Integration

Implement a dedicated YouTube metadata and playback adapter.

Requirements:
- Recognize YouTube URLs.
- Validate supported URL formats.
- Retrieve metadata through an authorized and compliant integration.
- Support title, artist/channel, thumbnail, and duration metadata.
- Add valid tracks to the music queue.
- Respect applicable YouTube API and platform terms.

Do not implement unauthorized extraction or downloading of YouTube audio.

## 3. Spotify Integration

Implement a dedicated Spotify metadata adapter using the official Spotify Web API where available.

Requirements:
- Recognize Spotify track URLs.
- Recognize Spotify album URLs.
- Recognize Spotify playlist URLs.
- Retrieve track title, artist, album, and duration.
- Support playlist and album metadata resolution when permitted by the API.

IMPORTANT:
Spotify metadata access does not provide unrestricted audio streaming.

Never attempt to extract protected Spotify audio or bypass Spotify access restrictions.

If a Spotify track is submitted:
1. Resolve its metadata.
2. Identify the track and artist.
3. Search an authorized alternative audio catalog or supported source.
4. Verify that the alternative audio is a legitimate playable source.
5. Add it to the queue only after successful resolution.
6. Inform the user if no valid audio source is available.

## 4. Audio Source Architecture

Create separate adapters:

- YouTubeAdapter.js
- SpotifyAdapter.js
- DirectAudioAdapter.js
- AuthorizedCatalogAdapter.js

Use a unified track object:

```js
{
  title: "Track Title",
  artist: "Artist Name",
  duration: 180000,
  thumbnail: null,
  source: "youtube",
  sourceUrl: "https://...",
  streamUrl: null,
  requestedBy: {
    id: "DISCORD_USER_ID",
    username: "Username"
  }
}
```

Never expose protected stream URLs or credentials in Discord messages or logs.

## 5. Playback Validation

Before adding a track:
- Verify that its audio source is accessible.
- Verify that playback is authorized.
- Verify that the audio format is supported.
- Handle unavailable and restricted content.
- Never enqueue a track that cannot actually be played.

## 6. User Experience

Examples:

/play Never Gonna Give You Up

/play https://www.youtube.com/watch?v=...

/play https://open.spotify.com/track/...

Expected behavior:
- Automatically identify the submitted source.
- Resolve metadata.
- Resolve an authorized playable audio source.
- Add the track to the queue.
- Display the actual source and playback status.

Do not claim that Spotify or YouTube audio is playing if only metadata was retrieved.