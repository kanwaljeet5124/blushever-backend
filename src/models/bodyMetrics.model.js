const mongoose = require('mongoose');

const bodyMetricSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    weight: {
      value: {
        type: Number,
        required: true,
        min: 0,
        max: 999
      },
      unit: {
        type: String,
        enum: ['kg', 'pound'],
        default: 'kg'
      },
    },
    height: {
      value: {
        type: Number,
        required: true,
        min: 0,
      },
      unit: {
        type: String,
        enum: ['cm', 'feet'],
        default: 'cm'
      },
    },
  },
  { timestamps: true }
);

const BodyMetric = mongoose.model('BodyMetric', bodyMetricSchema);

module.exports = {
  BodyMetric
};
