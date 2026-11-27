const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      recipient: req.user._id,
      ...(req.workspace ? { workspace: req.workspace._id } : {}),
    })
      .sort({ createdAt: -1 })
      .limit(50);

    return successResponse(res, 200, 'Notifications retrieved', notifications);
  } catch (error) {
    next(error);
  }
};

const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
      ...(req.workspace ? { workspace: req.workspace._id } : {}),
    });

    return successResponse(res, 200, 'Unread count retrieved', { unreadCount: count });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return errorResponse(res, 404, 'Notification not found');
    }

    if (notification.recipient.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Permission denied: Cannot modify another user\'s notification');
    }

    notification.isRead = true;
    await notification.save();

    return successResponse(res, 200, 'Notification marked as read', notification);
  } catch (error) {
    next(error);
  }
};

const markAsUnread = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return errorResponse(res, 404, 'Notification not found');
    }

    if (notification.recipient.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Permission denied: Cannot modify another user\'s notification');
    }

    notification.isRead = false;
    await notification.save();

    return successResponse(res, 200, 'Notification marked as unread', notification);
  } catch (error) {
    next(error);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        recipient: req.user._id,
        isRead: false,
        ...(req.workspace ? { workspace: req.workspace._id } : {}),
      },
      { $set: { isRead: true } }
    );

    return successResponse(res, 200, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAsUnread,
  markAllAsRead,
};

