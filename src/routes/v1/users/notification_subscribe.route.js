const express = require('express');
const {userNotificationsSubscription} = require('../../../controllers');
const firebaseAuth = require('../../../middlewares/firebaseAuth');

const router = express.Router();

router.post(
    "/subscribe",
    firebaseAuth('user'),
    userNotificationsSubscription.subscribeToTopic
);

router.post(
    "/unsubscribe",
    firebaseAuth('user'),
    userNotificationsSubscription.unsubscribeFromTopic
);

module.exports = router;