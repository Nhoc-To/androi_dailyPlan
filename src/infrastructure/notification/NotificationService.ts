import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { Task } from '../../domain/entities/Task';
import { parseISO, subMinutes, setHours, setMinutes } from 'date-fns';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  } as any),
});

export const requestPermissionsAsync = async () => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.log('Không có quyền bật thông báo nhắc nhở!');
      return false;
    }
    return true;
  }
  return false;
};

export const scheduleDailyMorningReminder = async () => {
  // Cancel any previous daily reminders
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const notif of scheduled) {
    if (notif.identifier === 'daily_morning') {
      await Notifications.cancelScheduledNotificationAsync('daily_morning');
    }
  }

  await Notifications.scheduleNotificationAsync({
    identifier: 'daily_morning',
    content: {
      title: "🌅 Chào buổi sáng!",
      body: "Hãy xem bạn có tác vụ nào cần hoàn thành ngày hôm nay không nhé 🚀.",
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 7,
      minute: 0,
    },
  });
};

export const scheduleTaskReminder = async (task: Task) => {
  if (!task.startDate || !task.startTime || !task.reminder || task.reminder === "") {
    return;
  }

  // Parse khoảng thời gian lùi lại
  let offsetMinutes = 0;
  if (task.reminder.includes("phút")) {
    offsetMinutes = parseInt(task.reminder.replace(" phút", ""), 10);
  } else if (task.reminder.includes("giờ")) {
    offsetMinutes = parseInt(task.reminder.replace(" giờ", ""), 10) * 60;
  } else if (task.reminder.includes("ngày")) {
    offsetMinutes = parseInt(task.reminder.replace(" ngày", ""), 10) * 24 * 60;
  }

  if (isNaN(offsetMinutes)) return;

  try {
    const baseDate = parseISO(task.startDate);
    const timeParts = task.startTime.split(':'); // VD: "09:30"
    if (timeParts.length !== 2) return;

    let triggerDate = setHours(baseDate, parseInt(timeParts[0], 10));
    triggerDate = setMinutes(triggerDate, parseInt(timeParts[1], 10));
    triggerDate = subMinutes(triggerDate, offsetMinutes);

    // Chỉ hẹn báo thức nếu thời gian đó là thời gian trong tương lai (kiểm tra date hiện tại)
    if (triggerDate.getTime() > Date.now()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `task_${task.id}`,
        content: {
          title: "🕒 Nhắc nhở công việc",
          body: `Tác vụ "${task.title}" sẽ diễn ra sau ${task.reminder}!`,
          sound: true,
        },
        trigger: triggerDate as any,
      });
    }
  } catch (e) {
    console.error("Lỗi đặt lịch notification:", e);
  }
};
