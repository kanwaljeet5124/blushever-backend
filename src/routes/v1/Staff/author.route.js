const express = require('express');
const validate = require('../../../middlewares/validate');
// const firebaseAuth = require('../../middlewares/firebaseAuth');
const {authorController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');
const {fileUploaderService} = require('../../../microservices');

const router = express.Router();

router.post(
    "/",
    adminAuth,
    fileUploaderService.upload.fields([
        {name: 'image', maxCount: 1},
        // {name: 'bannerImage', maxCount: 1}
    ]),
    authorController.addAuthor
);

router.get(
    "/",
    adminAuth,
    authorController.getAllAuthors
);

router.get(
    "/:authorId",
    adminAuth,
    authorController.getOneAuthor
);

router.delete(
    "/:authorId",
    adminAuth,
    authorController.deleteAuthor
);

router.patch(
    "/:id",
    adminAuth,
    fileUploaderService.upload.fields([
        {name: 'image', maxCount: 1},
        // {name: 'bannerImage', maxCount: 1}
    ]),
    authorController.editAuthor
);

module.exports = router;