import Notification from '../models/Notification.js';

const createNotification = (recipient, title, message, type, resourceType = '', resourceId = null) =>
  Notification.create({
    recipient,
    title,
    message,
    type,
    relatedResourceType: resourceType,
    relatedResourceId: resourceId
  });

export default createNotification;
