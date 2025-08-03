const express = require('express');
// const validate = require('../../../middlewares/validate');
// const firebaseAuth = require('../../middlewares/firebaseAuth');
const {notificationTopicsController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');

const router = express.Router();

router.post(
    "/",
    adminAuth,
    notificationTopicsController.createTopic
);

router.get(
    "/",
    adminAuth,
    notificationTopicsController.getAllTopics
);

router.get(
    "/:id",
    adminAuth,
    notificationTopicsController.getSingleTopics
);

module.exports = router;