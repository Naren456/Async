export type Assignment = {
  id: string;
  title: string;
  subject: string;
  isoDate: string; // "" when there is no due date
  link: string;
  Completed: boolean;
};

export type AssignmentSection<T = Assignment> = { key: string; title: string; items: T[] };

const DAY_MS = 24 * 60 * 60 * 1000;
const DUE_SOON_MS = 2 * DAY_MS;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** API response ({ [date]: items }) -> flat list, soonest first, undated last */
export const flattenAssignments = (grouped: any): Assignment[] => {
  const list = (Object.values(grouped || {}) as any[][]).flat().map((a) => ({
    id: a.id,
    title: a.title,
    subject: a.subject?.name || a.subject?.code || "Subject",
    link: a.link || "",
    isoDate: a.dueDate ? new Date(a.dueDate).toISOString() : "",
    Completed: a.Completed || false,
  }));
  return list.sort((a, b) => {
    if (!a.isoDate || !b.isoDate) return a.isoDate ? -1 : b.isoDate ? 1 : 0;
    return a.isoDate.localeCompare(b.isoDate);
  });
};

export const isPast = (a: Assignment) => !!a.isoDate && new Date(a.isoDate).getTime() < Date.now();

export const isUpcoming = (a: Assignment) => !!a.isoDate && !isPast(a);

export const isDueSoon = (a: Assignment) =>
  isUpcoming(a) && new Date(a.isoDate).getTime() - Date.now() < DUE_SOON_MS;

// Days are compared in the device's timezone: the API's date keys use the server's (UTC)
const dayKey = (iso: string) => (iso ? new Date(iso).toDateString() : "");

/** Every assignment due on the nearest upcoming date */
export const getNextDeadline = (list: Assignment[]): Assignment[] => {
  const upcoming = list.filter(isUpcoming);
  return upcoming.filter((a) => dayKey(a.isoDate) === dayKey(upcoming[0].isoDate));
};

export const groupByDay = <T extends { isoDate: string }>(list: T[]): AssignmentSection<T>[] => {
  const sections = new Map<string, AssignmentSection<T>>();
  for (const a of list) {
    const key = dayKey(a.isoDate) || "none";
    if (!sections.has(key)) {
      sections.set(key, { key, title: a.isoDate ? formatDay(a.isoDate) : "No due date", items: [] });
    }
    sections.get(key)!.items.push(a);
  }
  return [...sections.values()];
};

/** "15 Jan", or "15 Jan 2025" when it is more than ~6 months away */
export const formatDay = (iso: string) => {
  const d = new Date(iso);
  const short = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return Math.abs(d.getTime() - Date.now()) > 180 * DAY_MS ? `${short} ${d.getFullYear()}` : short;
};

export const formatWeekday = (iso: string) => WEEKDAYS[new Date(iso).getDay()];

export const formatTime = (iso: string) => {
  if (!iso) return "No due date";
  const d = new Date(iso);
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${d.getHours() % 12 || 12}:${minutes} ${d.getHours() < 12 ? "AM" : "PM"}`;
};

/** "15 Jan, 5:30 PM" */
export const formatDateTime = (iso: string) => (iso ? `${formatDay(iso)}, ${formatTime(iso)}` : "No due date");

export const daysLeftLabel = (iso: string) => {
  const due = new Date(iso);
  const now = new Date();
  const days = Math.round(
    (new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / DAY_MS
  );
  if (days <= 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `${days} days left`;
};
