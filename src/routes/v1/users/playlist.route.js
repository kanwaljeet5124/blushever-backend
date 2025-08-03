const express = require('express');
const {playlistController} = require('../../../controllers');
const router = express.Router();

// router.get(
//     "/page-data",
//     playlistController.getRecipePageData
// );

router.get(
    "/:id",
    playlistController.getPlaylistByIdOnUserSide
);

router.get(
    "/",
    playlistController.getAllUserPlaylists
);

// router.get(
//     "/filter-options",
//     playlistController.getFilterOptions
// );

module.exports = router;