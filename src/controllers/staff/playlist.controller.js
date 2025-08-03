const {Playlist} = require("../../models")
const {fileUploaderService} = require('../../microservices')
const { fetchCompletePlaylist } = require('../../services/staff/spotify.service');
const buildQuery = require("../../utils/queryBuilder");
const mongoose = require('mongoose');

const createPlaylist = async (req, res) => {
    const { spotifyPlaylistId, name, description } = req.body;
  
    if (!spotifyPlaylistId || !name) {
      return res.status(400).json({
        status: false,
        message: 'Please provide all required fields'
      });
    }
  
    try {
        // Check if already exists
        const existing = await Playlist.findOne({ spotifyPlaylistId });
        if (existing) {
            return res.status(409).json({
            status: false,
            message: 'Playlist with this Spotify ID already exists'
            });
        }
    
        
        // Fetch tracks from Spotify
        const spotifyData = await fetchCompletePlaylist(spotifyPlaylistId);
    
        // Create new playlist using your name/description but Spotify tracks
        let newPlaylist = await Playlist.create({
            spotifyPlaylistId,
            name,
            description,
            tracks: spotifyData.tracks,
            totalTracks: spotifyData.totalTracks,
            duration: spotifyData.totalDurationMs,
            lastFetched: new Date()
        });
  
        if(req.file){
            const folderName = `playlist/${name}/${newPlaylist._id}`;
            const uploadedImages  = await fileUploaderService.uploadToSpaces(req.file, "playlist", newPlaylist.name, folderName);
            const updatedCategory = await Playlist.findOneAndUpdate({_id: newPlaylist._id}, {
                image: uploadedImages,
            }, {new: true});
        
            newPlaylist = updatedCategory;
        }
        return res.status(201).json({
            status: true,
            message: 'Playlist created successfully',
            data: newPlaylist
        });
    } catch (err) {
      console.error('Error creating playlist:', err.message);
      return res.status(500).json({
        status: false,
        message: 'Failed to create playlist',
        error: err.message
      });
    }
};

const getPlaylistById = async (req, res) => {
  const id = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).send({
        status: false,
        message: "Invalid playlist ID format"
    });
  }
  try {
    const playlist = await Playlist.findOne({ _id: id, isDeleted: false });

    if (!playlist) {
      return res.status(404).json({ status: false, message: 'Playlist not found' });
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

const getPlaylistByIdOnUserSide = async (req, res) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).send({
        status: false,
        message: "Invalid playlist ID format"
    });
  }
  try {
    const playlist = await Playlist.findOne({ _id: id, isActive: true, isDeleted: false });

    if (!playlist) {
      return res.status(404).json({ status: false, message: 'Playlist not found' });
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
const getAllPlaylists = async (req, res) => {
    try {
        const { page, skip, limit, sort, filters } = buildQuery(req);
    
        const [data, total] = await Promise.all([
            Playlist.find({...filters, isDeleted: false})
                .skip(skip)
                .limit(limit)
                .sort(sort)
                .lean(),
            Playlist.countDocuments(filters),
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
        console.error('Error fetching playlist from DB:', err.message);
        return res.status(500).json({ 
          status: false,
          message: "Something went wrong while fetching all playlists",
          error: 'Failed to fetch playlists'
         });
      }
}

const getAllUserPlaylists = async (req, res) => {
    try {
        const { page, skip, limit, sort, filters } = buildQuery(req);
    
        const [data, total] = await Promise.all([
            Playlist.find({isActive: true, isDeleted: false, ...filters})
                .skip(skip)
                .limit(limit)
                .sort(sort)
                .lean(),
            Playlist.countDocuments({isActive: true, isDeleted: false, ...filters}),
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
        console.error('Error fetching playlist from DB:', err.message);
        return res.status(500).json({ 
          status: false,
          message: "Something went wrong while fetching all playlists",
          error: 'Failed to fetch playlists'
         });
      }
}

const updatePlaylist = async (req, res) => {
  const playlistId = req.params.id;
  const { name, description, isActive, order, hasImage } = req.body;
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
      if (order !== undefined) updateData.order = order;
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
      else if(hasImage.toLowerCase() === "false"){
        if (playlist.image) {
          const oldKeys = Object.values(playlist.image).map((img) => img.key);
          await fileUploaderService.deleteFromSpaces(oldKeys);
        }
        updateData.image = null;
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

    // // Delete associated images if any
    // if (playlist.image) {
    //   const keysToDelete = Object.values(playlist.image).map(img => img.key);
    //   await fileUploaderService.deleteFromSpaces(keysToDelete);
    // }

    // Delete the playlist
    await Playlist.updateOne({ _id: playlistId }, {isDeleted: !playlist.isDeleted});

    return res.status(200).json({
      status: true,
      message: "Playlist moved to trash.",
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

const advancedNameSearchPlaylist = async (req) => {
  const { page = 1, skip = 0, limit = 10, sort = { createdAt: -1 } } = buildQuery(req);
  const searchTerm = req.query.keyword?.trim();
  let data = [];
  if (!searchTerm) {
    const [playlists] = await Promise.all([
      Playlist.find()
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .select("name _id image duration")
        .lean()
    ]);
    data=playlists;
  }
  else{
    const startsWithFilter = {
      name: new RegExp(`^${escapeRegex(searchTerm)}`, 'i')
    };
    
    const [startsWithData] = await Promise.all([
      Playlist.find(startsWithFilter)
        .skip(skip)
        .limit(limit)
        .sort(sort)
        .select("name _id image duration")
        .lean()
    ]);
    
    data = startsWithData;
    
    if (data.length < limit) {
      const remainingLimit = limit - data.length;
      
      const containsFilter = {
        $and: [
          { name: new RegExp(escapeRegex(searchTerm), 'i') },
          { name: { $not: new RegExp(`^${escapeRegex(searchTerm)}`, 'i') } }
        ]
      };
      
      const [containsData] = await Promise.all([
        Playlist.find(containsFilter)
          .skip(0)
          .limit(remainingLimit)
          .sort(sort)
          .select("name _id image duration")
          .lean()
      ]);
      
      data = [...data, ...containsData];
    }
  }
  return {
    playlists: data
  };
};

function escapeRegex(string) {
  return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}

module.exports = {
    createPlaylist,
    getPlaylistById,
    getAllPlaylists,
    updatePlaylist,
    refreshPlaylist,
    deletePlaylist,
    getAllUserPlaylists,
    advancedNameSearchPlaylist,
    getPlaylistByIdOnUserSide
};
