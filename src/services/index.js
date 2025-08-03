exports.userService = require('./user.service');
exports.bodyMetricService = require('./bodyMetrics.service');
exports.authService = require('./auth.service');
exports.appNotificationService = require('./appNotification.service');
exports.adminService = require('./staff/admin.service');

exports.permissionModuleService = require("./staff/permission.modules.service");
exports.staffModulePermisssion = require("./staff/staff.permission.service");
exports.equipmentService = require("./staff/equipment.service");
exports.targetService = require("./staff/targets.service");
exports.categoryService = require('./staff/category.service');
exports.topicService = require('./staff/topics.service');
exports.trainerService = require("./staff/trainer.service");
exports.authorService = require("./staff/authors.service");
exports.productService = require("./staff/products.service");
exports.recipeService = require("./staff/recipe.service");
exports.blogService = require("./staff/blogs.service");
exports.notificationService = require("./staff/notification.service");
exports.userReportService = require("./staff/userReport.service");

// User related services
exports.userWorkoutService = require('./users/workouts.service');
exports.userTrainerService = require('./users/trainers.service');
exports.userCategories = require("./users/categories.service");
exports.userRecipeService = require("./users/recipes.service");
exports.favoriteService = require("./users/favorite.service");