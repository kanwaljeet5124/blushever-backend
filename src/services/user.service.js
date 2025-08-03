const {User} = require('../models');
const httpStatus = require('http-status');
const ApiError = require('../utils/ApiError');
const buildQuery = require('../utils/queryBuilder');

const userValidator = user => {
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User not found.');
  } else if (user.isDeleted) {
    throw new ApiError(httpStatus.FORBIDDEN, 'User account has been deleted.');
  } else if (user.isBlocked) {
    throw new ApiError(httpStatus.FORBIDDEN, 'User has been blocked.');
  }
};

async function getUserById(id) {
  const user = await User.findById(id);
  userValidator(user);
  return user;
}

async function getUsers(req) {
  const { page, skip, limit, sort, filters } = buildQuery(req);
    
  const [data, total] = await Promise.all([
      User.find(filters)
          .skip(skip)
          .limit(limit)
          .sort(sort)
          .lean(),
      User.countDocuments(filters), // Get total count
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
      data,
      pagination: {
          page,
          limit,
          total,
          totalPages,
          sent: data.length
      },
  };
}

async function updateUserById(id, newDetails) {
  const user = await User.findById(id);
  userValidator(user);
  let updates = {...newDetails};
  return await User.findByIdAndUpdate(id, updates, {new: true});
}

async function deleteUserById(id) {
  try {
    await User.findByIdAndDelete(id);
    return true;
  } catch (e) {
    console.log(e);
    throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Failed to delete the user');
  }
}

async function updatePreferencesById(id, newPrefs) {
  const user = await User.findById(id);
  user.preferences = {
    ...user.preferences,
    ...newPrefs,
  };
  // any other fields if you have
  await user.save();
  return user;
}

async function updateUserStatus(id, payload){
  return await User.findOneAndUpdate({_id: id}, payload, {new: true});
}

module.exports = {
  getUsers,
  getUserById,
  updateUserById,
  deleteUserById,
  updatePreferencesById,
  updateUserStatus
};
