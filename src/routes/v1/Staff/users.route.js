const express = require('express');
// const validate = require('../../../middlewares/validate');
// const firebaseAuth = require('../../middlewares/firebaseAuth');
const {userController} = require("../../../controllers");
const { adminAuth } = require('../../../middlewares/adminAuth');

const router = express.Router();

router.get(
  '/',
  adminAuth,
  userController.getAllUsers
);

router.patch(
  '/toggle-status/:id',
  adminAuth,
  userController.updateUserStatus
);
module.exports = router;