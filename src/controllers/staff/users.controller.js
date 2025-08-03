const {Playlist, User} = require("../../models")
const {fileUploaderService} = require('../../microservices')
const { fetchCompletePlaylist } = require('../../services/staff/spotify.service');
const buildQuery = require("../../utils/queryBuilder");

const getPlaylistById = async (req, res) => {
  const id = req.params.id;
  try {
    const playlist = await Playlist.findOne({ _id: id });

    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found in DB' });
    }

    return res.status(200).json({
      status: true,
      data: playlist
    });
  } catch (err) {
    console.error('Error fetching playlist from DB:', err.message);
    return res.status(500).json({ status: false, error: 'Failed to fetch playlist' });
  }
};

const getAllUsers = async (req, res) => {
    try {
        const { page, skip, limit, sort, filters } = buildQuery(req);
    
        const [data, total] = await Promise.all([
            User.find(filters)
                .skip(skip)
                .limit(limit)
                .sort(sort)
                .lean(),
            User.countDocuments(filters),
        ]);

        const totalPages = Math.ceil(total / limit);

        return res.status(200).json({
            status: true,
            data,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                sent: data.length
            },
        });
      } catch (err) {
        console.error('Error fetching users from DB:', err.message);
        return res.status(500).json({ 
          status: false,
          message: "Something went wrong while fetching all users",
          error: err.message
         });
      }
}

const updatePlaylist = async (req, res) => {
  const playlistId = req.params.id;
  const { name, description, isActive } = req.body;
  try {
      const playlist = await Playlist.findById(playlistId);
      if (!playlist) {
          return res.status(404).json({
              status: false,
              message: "Playlist not found",
          });
      }

      const spotifyData = await fetchCompletePlaylist(playlist.spotifyPlaylistId);

      // Update name/description if provided
      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (isActive !== undefined) updateData.isActive = isActive;
      updateData.tracks= spotifyData.tracks;
      updateData.totalTracks= spotifyData.totalTracks;
      updateData.duration= spotifyData.totalDurationMs;
      updateData.lastFetched= new Date();
      // Handle image replacement
      if (req.file) {
          if (playlist.image) {
              const oldKeys = Object.values(playlist.image).map((img) => img.key);
              await fileUploaderService.deleteFromSpaces(oldKeys);
          }

          const folderName = `playlist/${playlist.name}/${playlist._id}`;
          const uploadedImages = await fileUploaderService.uploadToSpaces(
              req.file,
              "playlist",
              playlist.name,
              folderName
          );
          updateData.image = uploadedImages;
      }

      const updated = await Playlist.findOneAndUpdate({_id: playlistId}, updateData, { upsert: true, new: true });

      return res.status(200).json({
          status: true,
          message: "Playlist updated successfully",
          data: updated,
      });
  } catch (err) {
      console.error("Error updating playlist:", err.message);
      return res.status(500).json({
          status: false,
          message: "Failed to update playlist",
          error: err.message,
      });
  }
};

const refreshPlaylist = async (req, res) => {
  const playlistId = req.params.id;
  try {
      const playlist = await Playlist.findById(playlistId);
      if (!playlist) {
          return res.status(404).json({
              status: false,
              message: "Playlist not found",
          });
      }

      const spotifyData = await fetchCompletePlaylist(playlist.spotifyPlaylistId);

      // Update name/description if provided
      const updateData = {};
      updateData.tracks= spotifyData.tracks;
      updateData.totalTracks= spotifyData.totalTracks;
      updateData.duration= spotifyData.totalDurationMs;
      updateData.lastFetched= new Date();

      const updated = await Playlist.findOneAndUpdate({_id: playlistId}, updateData, { upsert: true, new: true });

      return res.status(200).json({
          status: true,
          message: "Playlist refreshed successfully",
          data: updated,
      });
  } catch (err) {
    console.error("Error updating playlist:", err.message);
    return res.status(500).json({
        status: false,
        message: "Failed to refreshed playlist",
        error: err.message,
    });
  }
};

const deletePlaylist = async (req, res) => {
  const playlistId = req.params.id;

  try {
    const playlist = await Playlist.findById(playlistId);

    if (!playlist) {
      return res.status(404).json({
        status: false,
        message: "Playlist not found",
      });
    }

    // Delete associated images if any
    if (playlist.image) {
      const keysToDelete = Object.values(playlist.image).map(img => img.key);
      await fileUploaderService.deleteFromSpaces(keysToDelete);
    }

    // Delete the playlist
    await Playlist.deleteOne({ _id: playlistId });

    return res.status(200).json({
      status: true,
      message: "Playlist deleted successfully",
    });
  } catch (err) {
    console.error("Error deleting playlist:", err.message);
    return res.status(500).json({
      status: false,
      message: "Failed to delete playlist",
      error: err.message,
    });
  }
};

module.exports = {
    getAllUsers,
    getPlaylistById,
    updatePlaylist,
    refreshPlaylist,
    deletePlaylist
};
