const axios = require('axios');
const config = require('../../config/config');

async function getAccessToken() {
  const res = await axios.post('https://accounts.spotify.com/api/token', null, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(`${config.SPOTIFY_CLIENT_ID}:${config.SPOTIFY_CLIENT_SECRET}`).toString('base64')
    },
    params: { grant_type: 'client_credentials' }
  });
  return res.data.access_token;
}

const fetchCompletePlaylist = async (playlistId) => {
  try {
    const token = await getAccessToken();
    const url = `https://api.spotify.com/v1/playlists/${playlistId}`;
    console.log("Requesting:", url);

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const playlist = response.data;
    const trackItems = playlist.tracks.items;

    let totalDurationMs = 0;

    const tracks = trackItems
      .filter(item => item.track) // safety check
      .map(item => {
        const track = item.track;
        totalDurationMs += track.duration_ms;

        return {
          name: track.name,
          artists: track.artists.map(artist => artist.name).join(', '),
          duration_ms: track.duration_ms,
          spotify_url: track.external_urls.spotify,
          image: track.album.images?.[0]?.url || null
        };
      });

    const totalDurationMin = Math.round(totalDurationMs / 60000);

    return {
      spotifyPlaylistId: playlistId,
      name: playlist.name,
      description: playlist.description,
      totalTracks: tracks.length,
      totalDurationMs: totalDurationMs,
      totalDurationMin: totalDurationMin,
      tracks
    };
  } catch (error) {
    console.error("Error fetching playlist:", error.response?.data || error.message);
    throw error;
  }
};

module.exports = {
  fetchCompletePlaylist
};
