const express = require('express');
const validate = require('../../../middlewares/validate');
// const firebaseAuth = require('../../middlewares/firebaseAuth');
const {topicController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');
const {fileUploaderService} = require('../../../microservices');

const router = express.Router();

router.post(
    "/",
    adminAuth,
    topicController.addTopic
);

router.get(
    "/",
    adminAuth,
    topicController.getAllTopics
);

router.get(
    "/:topicId",
    adminAuth,
    topicController.getOneTopic
);

router.delete(
    "/:topicId",
    adminAuth,
    topicController.deleteTopic
);

router.patch(
    "/:topicId",
    adminAuth,
    topicController.updateTopic
);

module.exports = router;