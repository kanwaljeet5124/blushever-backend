const mongoose = require('mongoose');

const NotificationTemplateSchema = new mongoose.Schema({
    title: { 
        type: String, 
        required: true 
    },
    body: { 
        type: String, 
        required: true 
    },
    time: { 
        type: String,
        default: null
    }, // Format: "HH:mm" (e.g., "19:00" for 7 PM)
    type: { 
        type: String, 
        enum: ['informational', 'promotional'], 
        default: 'informational' 
    },
    sentTo: {
        type: String,
        enum: ["all", "few"],
        default: "all"
    },
    item: { 
        type: mongoose.Schema.Types.ObjectId, 
        refPath: 'itemType',
        default: null
    },
    itemType: {
        type: String, 
        enum: ['Workouts', 'Recipes', 'Blogs'] 
    },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

const NotificationTemplate = mongoose.model("NotificationTemplate", NotificationTemplateSchema);

module.exports = {
    NotificationTemplate
};