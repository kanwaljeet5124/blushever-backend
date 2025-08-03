const express = require('express');
const {userBlogController} = require('../../../controllers');
const router = express.Router();

router.get(
    "/page-data",
    userBlogController.getWorkoutPageData
);

router.get(
    "/",
    userBlogController.getAllBlogs
);

router.get(
    "/:blogId",
    userBlogController.getOneBlog
);



module.exports = router