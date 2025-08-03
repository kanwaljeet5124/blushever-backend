const express = require('express');
const {userCategoryController} = require('../../../controllers');
const router = express.Router();

router.get(
    "/",
    userCategoryController.getAllCategories
);

module.exports = router