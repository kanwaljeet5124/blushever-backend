const express = require('express');
const firebaseAuth = require('../../middlewares/firebaseAuth');
const {userController} = require('../../controllers');
const {fileUploaderService} = require('../../microservices');

const router = express.Router();

// for updating userDetails
router.patch(
  '/updateDetails',
  fileUploaderService.upload.single('profilePic'),
  firebaseAuth('All'),
  userController.updateUser
);

// for updating specific user preferences
// router.patch(
//   '/updatePreferences',
//   validate(userValidation.updateUserPreferences),
//   firebaseAuth('All'),
//   userController.updatePreferences
// );

// for deleting a user
// router.delete('/:userId', validate(userValidation.deleteUser), firebaseAuth('Admin'), userController.deleteUser);

// to soft delete a user
// router.post('/delete/:userId', validate(userValidation.deleteUser), firebaseAuth('All'), userController.softDeleteUser);

module.exports = router;
