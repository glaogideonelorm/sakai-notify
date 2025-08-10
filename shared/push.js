const webpush = require('web-push');

/**
 * Initialize VAPID configuration
 */
function initVapid() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:noreply@example.com';
  
  if (!publicKey || !privateKey) {
    throw new Error('VAPID keys are required: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY');
  }
  
  webpush.setVapidDetails(subject, publicKey, privateKey);
}

/**
 * Send push notification to a subscription
 * @param {object} subscription - Push subscription object
 * @param {object} payload - Notification payload
 */
async function sendPush(subscription, payload) {
  try {
    initVapid();
    
    const result = await webpush.sendNotification(
      subscription,
      JSON.stringify(payload)
    );
    
    console.log('Push notification sent successfully:', {
      statusCode: result.statusCode,
      endpoint: subscription.endpoint.substring(0, 50) + '...'
    });
    
    return { success: true, result };
  } catch (error) {
    console.error('Failed to send push notification:', {
      error: error.message,
      statusCode: error.statusCode,
      endpoint: subscription.endpoint?.substring(0, 50) + '...'
    });
    
    // Handle specific error cases
    if (error.statusCode === 410 || error.statusCode === 404) {
      // Subscription is no longer valid
      return { success: false, expired: true, error };
    }
    
    return { success: false, expired: false, error };
  }
}

/**
 * Create notification payload for different alert types
 * @param {string} type - 'new' | 'due-24h' | 'due-1h' | 'date-changed'
 * @param {object} item - Assignment/test item
 * @returns {object} notification payload
 */
function createNotificationPayload(type, item) {
  const basePayload = {
    type,
    url: item.url || '/',
    data: {
      itemId: item.id,
      fingerprint: item.fingerprint,
      type
    }
  };
  
  switch (type) {
    case 'new':
      return {
        ...basePayload,
        title: '📚 New Assignment',
        body: `${item.course_code || 'Course'} — ${item.title}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-72.png',
        tag: `new-${item.fingerprint}`,
        actions: [
          { action: 'view', title: 'View Assignment', icon: '/icons/view.png' },
          { action: 'dismiss', title: 'Dismiss' }
        ]
      };
      
    case 'due-24h':
      return {
        ...basePayload,
        title: '⏰ Due Tomorrow',
        body: `${item.course_code || 'Course'} — ${item.title}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-72.png',
        tag: `due24h-${item.fingerprint}`,
        requireInteraction: true,
        actions: [
          { action: 'view', title: 'Open Assignment', icon: '/icons/view.png' },
          { action: 'snooze', title: 'Remind in 1h' }
        ]
      };
      
    case 'due-1h':
      return {
        ...basePayload,
        title: '🚨 Due in 1 Hour!',
        body: `${item.course_code || 'Course'} — ${item.title}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-72.png',
        tag: `due1h-${item.fingerprint}`,
        requireInteraction: true,
        vibrate: [100, 50, 100],
        actions: [
          { action: 'view', title: 'Open Now!', icon: '/icons/urgent.png' }
        ]
      };
      
    case 'date-changed':
      const dueText = item.due_at 
        ? new Date(item.due_at).toLocaleDateString()
        : 'No due date';
        
      return {
        ...basePayload,
        title: '📅 Due Date Changed',
        body: `${item.course_code || 'Course'} — ${item.title}\nNew due date: ${dueText}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-72.png',
        tag: `changed-${item.fingerprint}`,
        actions: [
          { action: 'view', title: 'View Details', icon: '/icons/view.png' }
        ]
      };
      
    default:
      return {
        ...basePayload,
        title: '📚 DueSoon',
        body: `${item.course_code || 'Course'} — ${item.title}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-72.png'
      };
  }
}

/**
 * Send a test push notification
 * @param {object} subscription 
 */
async function sendTestPush(subscription) {
  const payload = {
    title: '🧪 Test Notification',
    body: 'DueSoon push notifications are working!',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    tag: 'test',
    data: { type: 'test' }
  };
  
  return await sendPush(subscription, payload);
}

module.exports = {
  sendPush,
  createNotificationPayload,
  sendTestPush
};