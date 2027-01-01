import { Expo } from 'expo-server-sdk';

let expo = new Expo();

/** Resolves to true only if Expo accepted the notification */
export const sendPushNotification = async (pushToken, title, body, data = {}) => {
  if (!Expo.isExpoPushToken(pushToken)) {
    if (process.env.NODE_ENV !== "production") console.error(`Push token ${pushToken} is not a valid Expo push token`);
    // Optionally clean up invalid token: prisma.user.updateMany where pushToken
    return false;
  }

  const messages = [];
  messages.push({
    to: pushToken,
    sound: 'default',
    title: title,
    body: body,
    data: data,
  });

  let chunks = expo.chunkPushNotifications(messages);
  let tickets = [];
  
  for (let chunk of chunks) {
    try {
      let ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    } catch (error) {
      console.error(error);
    }
  }
  
  return tickets.some((t) => t.status === 'ok');
};
