const { onValueWritten } = require('firebase-functions/v2/database');
const { setGlobalOptions } = require('firebase-functions/v2');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');

admin.initializeApp();
setGlobalOptions({ region: 'asia-southeast1', maxInstances: 2 });

// Only this registered owner device receives online notifications.
// This is the anonymous Firebase UID created on the owner's phone.
const notificationOwnerUid = '7wvt4GUAizXKOkbVEUA4BsccAHI2';

// Send only when a presence session changes from not resting to resting.
// Heartbeat writes are ignored, so one visitor produces one notification.
exports.notifyRoomJoin = onValueWritten('/presence/{uid}/{session}', async event => {
  const before = event.data.before.val() || {};
  const after = event.data.after.val() || {};
  if (!after.joined || before.joined === true) return null;

  if (event.params.uid === notificationOwnerUid) return null;
  const tokenSnapshot = await admin.database().ref(`notificationTokens/${notificationOwnerUid}`).once('value');
  const recipients = [];
  tokenSnapshot.forEach(tokenSnapshotForDevice => {
    const token = tokenSnapshotForDevice.val();
    if (typeof token === 'string' && token.length > 0) {
      recipients.push({
        uid: notificationOwnerUid,
        key: tokenSnapshotForDevice.key,
        token
      });
    }
  });
  if (!recipients.length) return null;

  const name = String(after.name || '有人').slice(0, 80);
  const response = await admin.messaging().sendEachForMulticast({
    tokens: recipients.map(item => item.token),
    data: {
      title: '有人加入吸煙室',
      body: `${name} 加入了此刻的休息。`,
      url: 'https://muyunnnnn.github.io/FancyABurn/',
      type: 'room-join'
    }
  });

  const removals = [];
  response.responses.forEach((result, index) => {
    if (result.success) return;
    const code = result.error?.code || '';
    if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token')) {
      const stale = recipients[index];
      removals.push(admin.database().ref(`notificationTokens/${stale.uid}/${stale.key}`).remove());
    }
  });
  await Promise.all(removals);
  logger.info('Room join notification sent', { joinedUid: event.params.uid, sent: response.successCount });
  return null;
});
