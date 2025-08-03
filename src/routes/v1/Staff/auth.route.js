const express = require('express');

// const validate = require('../../../middlewares/validate');
const {adminAuth} = require('../../../middlewares/adminAuth');
// const {authValidation} = require('../../validations');

const { staffController } = require('../../../controllers');

const router = express.Router();

// Register User 
router.post(
  '/register',
  adminAuth,
  staffController.registerStaffMember
);

router.post(
  '/login',
  staffController.loginStaffMember
);

router.get(
  '/staff-members',
  adminAuth,
  staffController.getAllStaffMembers
);

router.patch(
  '/staff-members/:id',
  adminAuth,
  staffController.updateStaffMembers
);

router.get(
  '/staff-members/:id',
  adminAuth,
  staffController.getSingleStaffMember
);

router.get(
  '/getPermissions',
  adminAuth,
  staffController.getPermissions
);

module.exports = router;
