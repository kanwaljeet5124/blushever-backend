const express = require('express');
// const {fileUploadService, fileUploaderService} = require('../../microservices');

const userRoute = require('./user.route');
const authRoute = require('./auth.route');
const staffAuthRoute = require('./Staff/auth.route');
const permissionModulesRoute = require('./Staff/permission.module.route'); 
const categoriesRoute = require('./Staff/categories.route');
const blogsRoute = require('./Staff/blogs.route');
const topicsRoute = require('./Staff/topics.route');
const authorsRoute = require('./Staff/author.route');
const adminUsersRoute = require('./Staff/users.route');

const userCategoryRoute = require('./users/categories.route');
const userBlogRoute = require('./users/blogs.route');

// const globalRoutes = require('./users/global.route');
const router = express.Router();

router.use('/auth', authRoute);
router.use('/users', userRoute);

router.use('/admin/auth', staffAuthRoute);
router.use('/admin/permission-modules', permissionModulesRoute);
router.use('/admin/categories',categoriesRoute);
router.use('/admin/topics', topicsRoute);
router.use('/admin/authors', authorsRoute);
router.use('/admin/blogs', blogsRoute); 
router.use('/admin/users', adminUsersRoute);

router.use('/users/categories', userCategoryRoute);
router.use('/users/blogs', userBlogRoute);

module.exports = router;
