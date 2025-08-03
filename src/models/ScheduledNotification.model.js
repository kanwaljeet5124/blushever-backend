const mongoose = require('mongoose');

const ScheduledNotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  templateId: { type: mongoose.Schema.Types.ObjectId, ref: 'NotificationTemplate', required: true },
  scheduledAt: { type: Date, required: true }, // Pre-computed UTC time
  userTimezone: { type: String, required: true }, // e.g., "America/New_York"
  status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' }
});

// Index for faster querying
ScheduledNotificationSchema.index({ scheduledAt: 1, status: 1 });

module.exports = mongoose.model('ScheduledNotification', ScheduledNotificationSchema);