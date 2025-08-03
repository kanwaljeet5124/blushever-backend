const { BodyMetric } = require('../models');

async function createBodyMetric(data) {
  return BodyMetric.create(data);
}

async function getBodyMetric(id) {
  return BodyMetric.findById(id);
}

async function getBodyMetricsByUser(userId) {
  return BodyMetric.findOne({ user: userId });
}

async function deleteBodyMetric(id) {
  return BodyMetric.deleteOne({ _id: id });
}

async function deleteBodyMetricByUser(userId) {
  return BodyMetric.deleteOne({ user: userId });
}

async function updateBodyMetricByUser(userId, updateData) {
    return BodyMetric.findOneAndUpdate(
      { user: userId },
      { $set: updateData },
      { new: true, upsert: true } // create if not found
    );
}

  
module.exports = {
  createBodyMetric,
  getBodyMetric,
  getBodyMetricsByUser,
  deleteBodyMetric,
  deleteBodyMetricByUser,
  updateBodyMetricByUser
};
