import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

const CHANNEL = "li-reminders";
/** Schedules one local notification at a time (or a repeating one: daily, or weekly with a weekday, 1 = Sunday). Returns false when it cannot (not the app, or permission refused). */
export async function scheduleNote(id: number, title: string, body: string, at: Date, repeat: boolean | { weekday: number } = false): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    let p = await LocalNotifications.checkPermissions();
    if (p.display !== "granted") p = await LocalNotifications.requestPermissions();
    if (p.display !== "granted") return false;
    await LocalNotifications.createChannel({ id: CHANNEL, name: "Reminders", importance: 4, visibility: 1 });
    await LocalNotifications.cancel({ notifications: [{ id }] }).catch(() => {});
    await LocalNotifications.schedule({ notifications: [{ id, title, body, schedule: typeof repeat === "object" ? { on: { weekday: repeat.weekday, hour: at.getHours(), minute: at.getMinutes() }, allowWhileIdle: true } : repeat ? { on: { hour: at.getHours(), minute: at.getMinutes() }, allowWhileIdle: true } : { at, allowWhileIdle: true }, smallIcon: "ic_stat_icon", channelId: CHANNEL }] });
    return true;
  } catch { return false; }
}
export const cancelNote = (id: number) => LocalNotifications.cancel({ notifications: [{ id }] }).catch(() => {});
