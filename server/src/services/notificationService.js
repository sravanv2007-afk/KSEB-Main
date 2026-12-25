const { pool } = require('../db/pool');
const config = require('../config/env');

/**
 * Modular stub for Firebase Cloud Messaging (FCM).
 * Replace body with firebase-admin messaging().send(...) when credentials are configured.
 */
async function sendFcmStub({ userId, complaintId, message }) {
  const payload = {
    provider: 'FCM_STUB',
    configured: Boolean(config.notifications.fcmServerKey),
    userId,
    complaintId,
    title: 'KSEB Complaint Update',
    body: message,
    timestamp: new Date().toISOString(),
  };
  console.log('[FCM STUB]', JSON.stringify(payload));
  return { delivered: true, stubbed: true };
}

/**
 * Modular stub for SMS gateway (e.g., CDAC/NIC Kerala SMS, MSG91, Twilio).
 * Replace body with HTTP POST to provider endpoint when SMS_GATEWAY_API_KEY is configured.
 */
async function sendSmsStub({ userId, phone, complaintId, message }) {
  const payload = {
    provider: 'SMS_STUB',
    senderId: config.notifications.smsSenderId,
    configured: Boolean(config.notifications.smsGatewayApiKey),
    userId,
    to: phone || 'unknown',
    complaintId,
    text: message,
    timestamp: new Date().toISOString(),
  };
  console.log('[SMS STUB]', JSON.stringify(payload));
  return { delivered: true, stubbed: true };
}

/**
 * Persists notifications to MySQL and dispatches enabled stubbed external channels.
 * Never throws outward to avoid breaking primary workflows on secondary delivery errors.
 */
async function notifyUser({
  userId,
  phone = null,
  complaintId = null,
  message,
  channels = ['in_app', 'fcm', 'sms'],
  connection = null,
}) {
  const db = connection || pool;
  const activeChannels = channels.filter((channel) => {
    if (channel === 'in_app') return true;
    if (channel === 'fcm') return config.notifications.enableFcmStub;
    if (channel === 'sms') return config.notifications.enableSmsStub;
    return false;
  });

  if (activeChannels.length === 0) return [];

  const values = activeChannels.map((channel) => [userId, complaintId, channel, message]);
  await db.query(
    `INSERT INTO notifications (user_id, complaint_id, channel, message) VALUES ?`,
    [values]
  );

  // Fire external provider stubs asynchronously (logged immediately, non-blocking)
  if (activeChannels.includes('fcm')) {
    await sendFcmStub({ userId, complaintId, message }).catch((err) => {
      console.error('[FCM STUB ERROR]', err.message);
    });
  }
  if (activeChannels.includes('sms')) {
    await sendSmsStub({ userId, phone, complaintId, message }).catch((err) => {
      console.error('[SMS STUB ERROR]', err.message);
    });
  }

  return activeChannels;
}

async function notifyRole({ role, complaintId = null, message, channels = ['in_app'], connection = null }) {
  const db = connection || pool;
  const [users] = await db.query(`SELECT id, phone FROM users WHERE role = ?`, [role]);
  for (const user of users) {
    await notifyUser({
      userId: user.id,
      phone: user.phone,
      complaintId,
      message,
      channels,
      connection: db,
    });
  }
}

async function notifySectionOffice({
  sectionOfficeId,
  complaintId = null,
  message,
  channels = ['in_app'],
  connection = null,
}) {
  const db = connection || pool;
  const [users] = await db.query(
    `SELECT id, phone FROM users WHERE role = 'section_office' AND section_office_id = ?`,
    [sectionOfficeId]
  );
  for (const user of users) {
    await notifyUser({
      userId: user.id,
      phone: user.phone,
      complaintId,
      message,
      channels,
      connection: db,
    });
  }
}

module.exports = {
  notifyUser,
  notifyRole,
  notifySectionOffice,
  sendFcmStub,
  sendSmsStub,
};
