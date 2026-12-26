import ActivityLog from "@/models/ActivityLog";
import Reminder from "@/models/Reminder";

export function computeRemindAt(eventAtDate, offsetType, customRemindAt) {
  const eventMs = eventAtDate.getTime();
  switch (offsetType) {
    case "15m":
      return new Date(eventMs - 15 * 60 * 1000);
    case "1h":
      return new Date(eventMs - 60 * 60 * 1000);
    case "1d":
      return new Date(eventMs - 24 * 60 * 60 * 1000);
    case "custom": {
      if (!customRemindAt) return null;
      const parsed = new Date(customRemindAt);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    default:
      return new Date(eventMs - 60 * 60 * 1000);
  }
}

export async function logActivity({
  applicationId,
  roundId = null,
  eventType,
  details,
}) {
  try {
    await ActivityLog.create({
      applicationId,
      roundId: roundId || null,
      eventType,
      details,
      createdAt: new Date(),
    });
  } catch (err) {
    console.error("Failed to write activity log:", err.message);
  }
}

/**
 * Syncs automatic reminders for a scheduled hiring round:
 *  - 1 day before (eventAt - 24h)
 *  - On the day (9:00 AM same day if event is after 9:30 AM, else 1h before)
 * Removes auto reminders if the round has no scheduled date, is in the past,
 * or is Completed/Cancelled.
 */
export async function syncAutoRoundReminders({ application, round }) {
  if (!round?._id) return;

  // Always clear existing auto reminders for this round before recreating fresh ones
  await Reminder.deleteMany({ roundId: round._id, isAuto: true });

  const skipStatuses = new Set(["Cancelled", "Completed"]);
  const skipResults = new Set(["Cancelled", "Cleared", "Not Cleared"]);

  if (
    !round.scheduledAt ||
    skipStatuses.has(round.status) ||
    skipResults.has(round.result)
  ) {
    return;
  }

  const eventAt = new Date(round.scheduledAt);
  if (Number.isNaN(eventAt.getTime())) return;

  const now = Date.now();
  if (eventAt.getTime() <= now) return;

  const companyLabel = application?.companyName || "Placement";
  const toInsert = [];

  // 1. One day before
  const dayBefore = new Date(eventAt.getTime() - 24 * 60 * 60 * 1000);
  if (dayBefore.getTime() > now) {
    toInsert.push({
      applicationId: round.applicationId,
      roundId: round._id,
      title: `Tomorrow: ${round.name} — ${companyLabel}`,
      eventAt,
      remindAt: dayBefore,
      offsetType: "auto_day_before",
      status: "Pending",
      isAuto: true,
    });
  }

  // 2. On the day (9:00 AM same day if event is after 9:30 AM, else 1 hour before)
  const nineAm = new Date(eventAt);
  nineAm.setHours(9, 0, 0, 0);
  const thirtyMinAfterNine = nineAm.getTime() + 30 * 60 * 1000;

  let sameDayAt =
    eventAt.getTime() > thirtyMinAfterNine
      ? nineAm
      : new Date(eventAt.getTime() - 60 * 60 * 1000);

  // If that reminder time already passed today while the event is still upcoming,
  // remind right away (current time) so the user still gets the "on the day" reminder.
  const nowDate = new Date(now);
  const isSameDayAsNow =
    eventAt.getFullYear() === nowDate.getFullYear() &&
    eventAt.getMonth() === nowDate.getMonth() &&
    eventAt.getDate() === nowDate.getDate();

  if (sameDayAt.getTime() <= now && isSameDayAsNow) {
    sameDayAt = new Date(now + 5 * 1000);
  }

  if (sameDayAt.getTime() > now) {
    toInsert.push({
      applicationId: round.applicationId,
      roundId: round._id,
      title: `Today: ${round.name} — ${companyLabel}`,
      eventAt,
      remindAt: sameDayAt,
      offsetType: "auto_same_day",
      status: "Pending",
      isAuto: true,
    });
  }

  if (toInsert.length > 0) {
    await Reminder.insertMany(toInsert);
  }
}
