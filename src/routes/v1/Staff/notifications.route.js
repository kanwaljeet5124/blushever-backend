const express = require('express');
const {notificationController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');

const router = express.Router();

router.post(
    "/create",
    adminAuth,
    notificationController.createTemplate
);

router.get(
    "/templates",
    adminAuth,
    notificationController.getTemplates
);

router.get(
    "/templates/:id",
    adminAuth,
    notificationController.getTemplates
);
router.get(
    "/",
    adminAuth,
    notificationController.getUserNotifications
);

// router.patch(
//     "/:id",
//     adminAuth,
//     fileUploaderService.upload.single('image'),
//     notificationController.updatePlaylist
// );

module.exports = router;