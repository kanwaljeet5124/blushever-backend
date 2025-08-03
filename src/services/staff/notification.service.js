const mongoose = require('mongoose');
const { 
  NotificationTemplate, 
  UserNotification, 
  User 
} = require('../../models');
const buildQuery = require('../../utils/queryBuilder');

const createTemplate = async (payload) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const template = await NotificationTemplate.create([payload], { session });
    await session.commitTransaction();
    return template[0];
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

const createInAppNotificationsForAllUsers = async (templateId) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const template = await NotificationTemplate.findById(templateId).session(session);
    if (!template || !template.isActive) {
      throw new Error('Invalid or inactive template');
    }

    const users = await User.find({ isActive: true }).select('_id').session(session);

    const notifications = users.map(user => ({
      userId: user._id,
      templateId: template._id,
    }));

    await UserNotification.insertMany(notifications, { session });
    await session.commitTransaction();
    
    return notifications.length;
  } catch (error) {
    await session.abortTransaction();
    console.error('Transaction aborted:', error);
    throw error;
  } finally {
    session.endSession();
  }
};

const getAllNotificationTemplates = async (req) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
    
    const [data, total] = await Promise.all([
        NotificationTemplate.find(filters)
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate({
                path: 'item',
                select: 'name _id',
            })
            .lean(),
        NotificationTemplate.countDocuments(filters), // Get total count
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

const getSingleNotificationTemplate = async (id) => {
    return await NotificationTemplate.findOne({_id: id}).populate("item").lean();
}

const getAllUserNotifications = async (req) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
    
    const [data, total] = await Promise.all([
        UserNotification.find(filters)
            .skip(skip)
            .limit(limit)
            .sort(sort)
            .populate([{
                path: 'userId',
                select: 'name email phone _id',
              },
              {
                path: 'templateId',
                select: 'body title type item itemType',
                populate: {
                  path: 'item',  // assuming 'item' is a field inside 'templateId'
                  select: 'name title _id'  // optional: select specific fields
                }
              }
            ])
            .lean(),
        UserNotification.countDocuments(filters), // Get total count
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

const getSingleUserNotifications = async (req, user) => {
    const { page, skip, limit, sort, filters } = buildQuery(req);
    
    const [data, total] = await Promise.all([
        UserNotification.find({...filters, userId: user})
            .skip(skip)
            .limit(limit)
            .sort({
              isRead: 1,
              createdAt: -1
            })
            .populate([{
                path: 'userId',
                select: 'name email phone _id',
              },
              {
                path: 'templateId',
                select: 'body title type item itemType',
                populate: {
                  path: 'item',  // assuming 'item' is a field inside 'templateId'
                  select: 'name title _id'  // optional: select specific fields
                }
              }
            ])
            .lean(),
        UserNotification.countDocuments(filters), // Get total count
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

const getUnreadCount = async (user) => {
  const count = UserNotification.countDocuments({isRead: false, userId: user});
  return count;
}

const markAllNotificationsRead = async (userId) => {
  const result = await UserNotification.updateMany(
    {
      userId,
      isRead: false 
    },
    {
      $set: { 
        isRead: true,
        readAt: new Date()
      }
    }
  );

  return {
    modifiedCount: result.modifiedCount
  };
};

module.exports = {
  createTemplate,
  createInAppNotificationsForAllUsers,
  getAllNotificationTemplates,
  getSingleNotificationTemplate,
  getAllUserNotifications,
  getSingleUserNotifications,
  getUnreadCount,
  markAllNotificationsRead
};