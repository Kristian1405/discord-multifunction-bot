# Discord Multifunction Bot (Music + AI)

Node.js + discord.js v14 bot. Music (voice playback + queue) and AI chat. Guild-isolated state.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` and fill values.
3. Register slash commands (auto on ready if `CLIENT_ID` set, or manual): `npm run deploy`
4. Run: `npm start`

Required: `DISCORD_TOKEN`, `CLIENT_ID`. For fast guild-only registration set `GUILD_ID`.

## Music Commands
`/play <url|judul>` `/pause` `/resume` `/skip` `/stop` `/queue [page]` `/nowplaying` `/volume <1-100>` `/shuffle` `/loop <off|track|queue>` `/remove <pos>` `/leave`

- Accepts: direct audio URL (`.mp3/.ogg/.wav/.flac/.m4a/.aac/.webm`), local audio file path, generic radio/stream URL, YouTube URL/playlist (metadata), Spotify track/album/playlist URL (metadata), plain search text (YouTube Data API search).
- Queue is per-guild. Auto-next, idle auto-leave (`MUSIC_IDLE_TIMEOUT_MS`).
- Buttons: Pause/Resume, Skip, Stop, Queue (same-voice-channel users only).

## Source Behavior (important)
- **Direct/radio/local audio**: played directly (FFmpeg required).
- **YouTube**: metadata resolved via oEmbed (no key) or YouTube Data API v3 (`YOUTUBE_API_KEY`) for search/playlist/duration. **No unauthorized YouTube audio scraping/download/extraction.** Playback happens only when an authorized playable stream URL is available; otherwise bot returns a clear "metadata found, no authorized audio source" error.
- **Spotify**: metadata resolved via Spotify Web API (`SPOTIFY_CLIENT_ID`/`SPOTIFY_CLIENT_SECRET`, client credentials). **No Spotify audio extraction/DRM bypass.** Playback only if an authorized alternative audio source is resolved; otherwise clear error. Bot never claims Spotify is playing when only metadata was resolved.
- `src/music/adapters/AuthorizedCatalogAdapter.js` is the extension point for a licensed/authorized catalog lookup.

## AI Commands
`/ask <prompt>` `/chat <message>` `/clear` `/imagine` (placeholder until image provider configured)

- Providers: `openai` (default, needs `OPENAI_API_KEY`) or `gemini` (`GEMINI_API_KEY`). Set `AI_PROVIDER`, optional `AI_MODEL`.
- Memory per `guildId:userId`, trimmed to `AI_MAX_HISTORY`.

## Env Vars
See `.env.example`. Never commit `.env`.

## Structure
```text
src/index.js
src/commands/music/*  src/commands/ai/*
src/events/* (ready, interactionCreate, messageCreate)
src/music/{MusicManager,MusicPlayer,QueueManager,SourceResolver,ui}.js
src/music/adapters/{YouTubeAdapter,SpotifyAdapter,DirectAudioAdapter,AuthorizedCatalogAdapter}.js
src/music/utils/{formatDuration,validateSource}.js
src/ai/{AIManager,MemoryManager,PromptManager}.js  src/ai/providers/*
src/config/config.js  src/utils/{embeds,logger}.js
scripts/deploy-commands.js
```

## Hosting Notes
Needs persistent process + Discord gateway + voice UDP + FFmpeg + enough CPU/RAM. Many free hosts block voice UDP or lack FFmpeg; use a VPS/container (Railway worker/Fly/Render worker/VPS) for reliable voice. Spotify/YouTube metadata need outbound HTTPS.

## Manual Test Checklist
- `/play https://<direct>.mp3` (plays), pause/resume/skip/stop/queue/shuffle/loop/volume/remove/leave
- `/play https://youtube.com/watch?v=...` (metadata resolved; playback blocked without authorized source — expected by spec)
- `/play https://open.spotify.com/track/...` (needs Spotify creds; metadata then blocked without authorized source — expected by spec)
- `/play never gonna give you up` (needs `YOUTUBE_API_KEY` for search)
- two guilds: queues independent
- bot alone/idle timeout disconnect
