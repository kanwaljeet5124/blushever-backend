const express = require('express');
const {productsController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');
const {fileUploaderService} = require('../../../microservices');

const router = express.Router();

router.get(
    "/",
    adminAuth,
    productsController.getAllProducts
);

router.get(
    "/:productId",
    adminAuth,
    productsController.getOneProduct
);

router.delete(
    "/:productId",
    adminAuth,
    productsController.softDeleteProduct
);

router.post(
    "/",
    adminAuth,
    fileUploaderService.upload.array("images"),
    productsController.addProduct
);

router.patch(
    "/:id",
    adminAuth,
    fileUploaderService.upload.single("image"),
    productsController.editProduct
);

module.exports = router;