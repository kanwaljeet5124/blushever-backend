const express = require('express');
// const validate = require('../../../middlewares/validate');
// const firebaseAuth = require('../../middlewares/firebaseAuth');
const {blogController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');
const {fileUploaderService} = require('../../../microservices');

const router = express.Router();

router.post(
    "/",
    adminAuth,
    fileUploaderService.upload.single('image'),
    blogController.addBlog
);

router.get(
    "/",
    adminAuth,
    blogController.getAllBlogs
);

router.get(
    "/:blogId",
    adminAuth,
    blogController.getSingleBlog
);

router.patch(
    "/:blogId",
    adminAuth,
    fileUploaderService.upload.single('image'),
    blogController.updateBlog
);

router.delete(
    "/:blogId",
    adminAuth,
    blogController.deleteBlog
);

module.exports = router;