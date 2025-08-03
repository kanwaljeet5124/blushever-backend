// models/Topic.model.js
const mongoose = require('mongoose');

const TopicSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    unique: true,
    match: /^[a-zA-Z0-9_-]+$/
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const NotificationTopics = mongoose.model('NotificationTopic', TopicSchema);

module.exports = {NotificationTopics};