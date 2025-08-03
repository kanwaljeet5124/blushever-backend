const httpStatus = require('http-status');
const ApiError = require('../utils/ApiError');
const catchAsync = require('../utils/catchAsync');
const {userService, bodyMetricService} = require('../services');
const { validateAndFormatDOB } = require('../utils/dateHelpers');
const { fileUploaderService } = require('../microservices');

const updateUser = catchAsync(async (req, res) => {
  const userId = req.user?._id;
  if (!userId) {
    return res.status(401).json({ status: 401, message: 'Unauthorized. User not found.' });
  }

  const file = req.file;
  let updateObj = {
    ...req.body,
  };

  try {
    if (req.body.dob) {
      updateObj.dob = validateAndFormatDOB(req.body.dob);
    }
  } catch (error) {
    return res.status(400).json({
      status: false,
      message: error.message,
    });
  }

  let updatedUser = await userService.updateUserById(userId, updateObj);
  let updatedBodyMatrics = null;
  if (file) {
    const folderName = `users/${updatedUser._id}/profile`;
    
    if(updatedUser.profilePic){
      const imageKeys = Object.values(updatedUser.profilePic).map((variant) => variant.key);
      await fileUploaderService.deleteFromSpaces(imageKeys);
      await fileUploaderService.deleteFolderFromSpaces(folderName);
      console.log("Files deleted successfully.");
    }

    const uploadedImage = await fileUploaderService.uploadToSpaces(
      file,
      'users',
      updatedUser.name || 'profile-pic',
      folderName
    );

    updatedUser = await userService.updateUserById(userId, {
      profilePic: uploadedImage,
    });
  }

  const bodyMetric = req.body.bodyMetric
  ? typeof req.body.bodyMetric === 'string'
  ? JSON.parse(req.body.bodyMetric)
  : req.body.bodyMetric
  : null;
  
  console.log(bodyMetric);
  console.log(typeof bodyMetric);

  if (bodyMetric) {
    const metricData = {
      ...bodyMetric,
    };
    console.log(metricData);
    updatedBodyMatrics = await bodyMetricService.updateBodyMetricByUser(updatedUser._id, metricData);
  }

  res.status(200).json({
    status: true,
    data: {
      user: updatedUser,
      bodyMetric: updatedBodyMatrics
    },
    message: 'User updated successfully.',
  });
});

const softDeleteUser = catchAsync(async (req, res) => {
  const {userId} = req.params;
  if (req.user.__t !== 'Admin' && userId !== req.user._id.toString()) {
    throw new ApiError(httpStatus.UNAUTHORIZED, 'Sorry, you are not authorized to do this');
  }
  await userService.markUserAsDeletedById(req.params.userId);
  res.status(200).send({
    message: 'User has been removed successfully.',
  });
});

const deleteUser = catchAsync(async (req, res) => {
  await userService.deleteUserById(req.params.userId);
  res.status(200).send({message: 'The user deletion process has been completed successfully.'});
});

const getAllUsers = catchAsync(async (req, res) => {
  try{
      const {data, pagination} =  await userService.getUsers(req);
      res.status(200).send({
          status: true,
          data,
          pagination,
          message: "Workouts fetched successfully."
      });
  }
  catch(e){
      console.log(e);
      res.status(500).send({
          status: false,
          message: "Error while fetching the workouts."
      });
  }
});

const updateUserStatus = catchAsync(async (req, res) => {
  try{

    const userId = req.params.id;
    const {isActive} = req.body;
    if (!userId) {
      return res.status(400).json({ status: 401, message: 'Please provide the valid user id.' });
    }
    
    let updatedUser = await userService.updateUserStatus(userId, {isActive: isActive});
    
    res.status(200).json({
      status: true,
      data: updatedUser,
      message: 'User updated successfully.',
    });
  }
  catch(e){
    res.status(500).json({
      status: false,
      message: 'something went wrong.',
      error: e.message
    });
  }
});

module.exports = {
  deleteUser,
  updateUser,
  softDeleteUser,
  getAllUsers,
  updateUserStatus
};
