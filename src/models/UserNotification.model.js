const mongoose = require('mongoose');

const UserNotificationSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    templateId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'NotificationTemplate', 
        required: true 
    },
    sentAt: {
        type: Date, 
        default: Date.now 
    },
    isRead: { 
        type: Boolean, 
        default: false 
    },
    readAt: {
        type: Date, 
        default: null 
    },
}, { timestamps: true });

const UserNotification = mongoose.model("UserNotification", UserNotificationSchema);

module.exports = {
    UserNotification
};
