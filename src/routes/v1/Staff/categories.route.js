const express = require('express');
// const validate = require('../../../middlewares/validate');
// const firebaseAuth = require('../../middlewares/firebaseAuth');
const {categoryController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');
const {fileUploaderService} = require('../../../microservices');

const router = express.Router();

router.post(
    "/",
    adminAuth,
    fileUploaderService.upload.single('image'),
    categoryController.addCategory
);

router.get(
    "/",
    adminAuth,
    categoryController.getAllCategories
);

router.get(
    "/:categoryId",
    adminAuth,
    categoryController.getOneCategory
);




router.patch(
    "/:id",
    adminAuth,
    fileUploaderService.upload.single('image'),
    categoryController.updateCategory
);

router.delete(
    "/:categoryId",
    adminAuth,
    categoryController.deleteCategory
)
module.exports = router;