const { notificationService } = require('../../services');
const admin = require('../../config/firebase.config');

const createTemplate = async (req, res) => {
  try {
    // Validate required fields first
    const { title, body } = req.body;
    if (!title || !body) {
      return res.status(400).json({ status: false, message: 'Title and body are required'});
    }

    // Start the full operation
    const template = await notificationService.createTemplate(req.body);
    console.log(template);
    const count = await notificationService.createInAppNotificationsForAllUsers(template._id);
    
    // Convert template to string-only values for FCM data
    const fcmData = {};
    for (const [key, value] of Object.entries(template)) {
      if (value !== null && value !== undefined) {
        fcmData[key] = String(value);
      }
    }

    const message = {
      notification: {
        title: title,
        body: body
      },
      data: fcmData, // Use the converted data
      topic: template.type
    };

    await admin.messaging().send(message);
    res.status(201).json({
        status: true,
        data: template, 
        message: `Notification sent to ${count} users.`
    });

  } catch (error) {
    console.log(error)
    res.status(400).json({ 
        status: false,
        message: 'Something went wrong the notification has not been sent',
        error: error.message,
        stack: error 
    });
  }
};

const getTemplates = async (req, res) => {
    try{
        const {data, pagination} =  await notificationService.getAllNotificationTemplates(req);
        res.status(200).send({
            status: true,
            data,
            pagination,
            message: "Templates fetched successfully."
        });
    }
    catch(e){
        res.status(500).send({
            status: false,
            message: "Error while fetching the notifications.",
            error: e
        });
    }
};

const getSingleTemplates = async (req, res) => {
    try{
        const templateId = req.params.id;
        const data =  await notificationService.getSingleNotificationTemplate(templateId);
        res.status(200).send({
            status: true,
            data,
            message: "Templates fetched successfully."
        });
    }
    catch(e){
        res.status(500).send({
            status: false,
            message: "Error while fetching the notifications.",
            error: e
        });
    }
};

const getUserNotifications = async (req, res) => {
    try{
        const {data, pagination} =  await notificationService.getAllUserNotifications(req);
        res.status(200).send({
            status: true,
            data,
            pagination,
            message: "Notifications fetched successfully."
        });
    }
    catch(e){
        res.status(500).send({
            status: false,
            message: "Error while fetching the notifications.",
            error: e.message
        });
    }
};

const getNotificationByUser = async (req, res) => {
    try{
        const userId = req.user.id;
        const {data, pagination} =  await notificationService.getSingleUserNotifications(req, userId);
        res.status(200).send({
            status: true,
            data,
            pagination,
            message: "Notifications fetched successfully."
        });
    }
    catch(e){
        res.status(500).send({
            status: false,
            message: "Error while fetching the notifications.",
            error: e.message
        });
    }
}

const getCountOfUnreadNotifications = async (req, res) => {
    try{
        const userId = req.user.id;
        const count =  await notificationService.getUnreadCount(userId);
        res.status(200).send({
            status: true,
            data: {
                count
            },
            message: "Count fetched successfully."
        });
    }
    catch(e){
        res.status(500).send({
            status: false,
            message: "Error while fetching the unread notifications count.",
            error: e.message
        });
    }
}

const markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.user._id;
    
    const { modifiedCount } = await notificationService.markAllNotificationsRead(userId);

    res.status(200).json({
      status: true,
      message: `${modifiedCount} notifications marked as read`
    });
    
  } catch (error) {
    res.status(500).json({
      status: false,
      message: "Failed to mark notifications as read",
      error: error.message
    });
  }
};

module.exports = {
    createTemplate,
    getTemplates,
    getSingleTemplates,
    getUserNotifications,
    getNotificationByUser,
    getCountOfUnreadNotifications,
    markAllNotificationsRead
}