const mongoose = require('mongoose');

const playlistSchema = new mongoose.Schema({
    spotifyPlaylistId: { 
        type: String, 
        required: true, 
        unique: true 
    },
    name: String,
    description: {
        type: String,
        default: null
    },
    image: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    tracks: [mongoose.Schema.Types.Mixed],
    totalTracks: {
        type: Number,
        default: 0
    },
    duration: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: false
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    order:{
        type: Number,
        default: 1
    },
    lastFetched: Date,
});

const Playlist = mongoose.model("Playlist", playlistSchema);
module.exports = { Playlist };
