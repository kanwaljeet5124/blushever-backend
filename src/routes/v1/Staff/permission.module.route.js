const express = require('express');
const validate = require('../../../middlewares/validate');
// const firebaseAuth = require('../../middlewares/firebaseAuth');
const {permissionModuleController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');

const router = express.Router();

router.get(
    "/",
    adminAuth,
    permissionModuleController.getPermissionModules
);

router.get(
    "/:moduleId",
    adminAuth,
    permissionModuleController.getOnePermissionModule
);

router.post(
    "/",
    adminAuth,
    permissionModuleController.addPermissionModule
);

module.exports = router;