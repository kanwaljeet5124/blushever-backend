const mongoose = require('mongoose');

const userLogSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
      required: true
    },
    method: {
      type: String,
      required: true,
      enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
    },
    endpoint: {
      type: String,
      required: true
    },
    ipAddress: {
      type: String
    },
    userAgent: {
      type: String
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    responseTime: {
      type: Number // in milliseconds
    },
    requestBody: {
      type: mongoose.Schema.Types.Mixed
    },
    queryParams: {
      type: mongoose.Schema.Types.Mixed
    }
  },
  {
    timestamps: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

userLogSchema.index({ timestamp: -1 });
userLogSchema.index({ userId: 1 });
userLogSchema.index({ method: 1 });
userLogSchema.index({ endpoint: 1 });

userLogSchema.index(
  { timestamp: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60 }
);

const UserLog = mongoose.model('UserLog', userLogSchema);

module.exports = {UserLog};