const express = require('express');
const {notificationController, userNotificationsSubscription} = require('../../../controllers');
const firebaseAuth = require('../../../middlewares/firebaseAuth');

const router = express.Router();

router.get(
    "/",
    firebaseAuth('user'),
    notificationController.getNotificationByUser
);

router.get(
    "/unread",
    firebaseAuth('user'),
    notificationController.getCountOfUnreadNotifications
);

router.patch(
    "/mark-all-read",
    firebaseAuth('user'),
    notificationController.markAllNotificationsRead
);


router.post(
    "/subscribe",
    firebaseAuth('user'),
    userNotificationsSubscription.subscribeToActiveTopics
);

router.post(
    "/unsubscribe",
    firebaseAuth('user'),
    userNotificationsSubscription.unsubscribeFromTopic
);
// router.get(
//     "/getFavoritesIds",
//     firebaseAuth('user'),
//     userFavorites.getFavoriteItemIdsByType
// );

module.exports = router;