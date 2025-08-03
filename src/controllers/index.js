exports.userController = require('./user.controller');
exports.authController = require('./auth.controller');
exports.appNotificationController = require('./appNotification.controller');

// Admin Controllers
exports.staffController = require('./staff/staff.controller');
exports.permissionModuleController = require('./staff/permission.module.controller');
exports.productsController = require('./staff/products.controller');
exports.categoryController = require('./staff/categories.controller');
exports.topicController = require('./staff/topics.controller');
exports.trainerController = require("./staff/trainers.controller");
exports.authorController = require("./staff/authors.controller");
exports.recipeController = require("./staff/recipes.controller");
exports.blogController = require("./staff/blogs.controller");
exports.playlistController = require("./staff/playlist.controller");
exports.usersController = require("./staff/users.controller");
exports.notificationController = require("./staff/notifications.controller");
exports.notificationTopicsController = require("./staff/NotificationTopics.controller");
exports.userReportController = require("./staff/userReport.controller");

// User Controllers
exports.userWorkoutController = require("./users/workouts.controller");
exports.userCategoryController = require("./users/categories.controller");
exports.userRecipeController = require("./users/recipes.controller");
exports.userBlogController = require("./users/blogs.controller");
exports.userFavorites = require("./users/favorites.controller");
exports.userNotificationsSubscription = require("./users/notification_subscriptions.controller");

// Global Controllers
exports.globalController = require("./users/global.controller");