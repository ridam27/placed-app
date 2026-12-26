import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Application from "@/models/Application";
import Round from "@/models/Round";
import Reminder from "@/models/Reminder";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();

    const now = new Date();

    const [statusAgg, archivedCount, recentApplications, activeApps] = await Promise.all([
      Application.aggregate([
        { $match: { archivedAt: null } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Application.countDocuments({ archivedAt: { $ne: null } }),
      Application.find({ archivedAt: null })
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
      Application.find({ archivedAt: null })
        .select("_id companyName jobRole")
        .lean(),
    ]);

    const recentIds = recentApplications.map((a) => a._id);
    const recentRounds =
      recentIds.length > 0
        ? await Round.find({ applicationId: { $in: recentIds } })
            .sort({ order: 1, createdAt: 1 })
            .select("_id applicationId name order status result scheduledAt")
            .lean()
        : [];

    const recentRoundsMap = recentRounds.reduce((map, r) => {
      const key = r.applicationId.toString();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
      return map;
    }, new Map());

    const hydratedRecent = recentApplications.map((app) => ({
      ...app,
      rounds: recentRoundsMap.get(app._id.toString()) || [],
    }));

    const activeMap = new Map(activeApps.map((a) => [a._id.toString(), a]));
    const activeIds = activeApps.map((a) => a._id);

    const [upcomingRounds, upcomingReminders] =
      activeIds.length > 0
        ? await Promise.all([
            Round.find({
              applicationId: { $in: activeIds },
              scheduledAt: { $gte: now },
              status: { $nin: ["Cancelled", "Completed"] },
              result: { $ne: "Cancelled" },
            })
              .sort({ scheduledAt: 1 })
              .limit(6)
              .select("_id applicationId name status result scheduledAt mode")
              .lean(),
            Reminder.find({
              applicationId: { $in: activeIds },
              remindAt: { $gte: new Date(now - 24 * 60 * 60 * 1000) },
            })
              .sort({ remindAt: 1 })
              .limit(6)
              .select("_id applicationId title eventAt remindAt status isAuto offsetType")
              .lean(),
          ])
        : [[], []];

    const roundEvents = upcomingRounds.map((round) => {
      const app = activeMap.get(round.applicationId.toString());
      return {
        _id: `round-${round._id}`,
        type: "round",
        applicationId: round.applicationId,
        companyName: app?.companyName || "Unknown company",
        jobRole: app?.jobRole || "",
        title: round.name,
        eventAt: round.scheduledAt,
        status: round.status,
        mode: round.mode,
      };
    });

    const reminderEvents = upcomingReminders.map((rem) => {
      const app = activeMap.get(rem.applicationId.toString());
      return {
        _id: `rem-${rem._id}`,
        type: "reminder",
        applicationId: rem.applicationId,
        companyName: app?.companyName || "Unknown company",
        jobRole: app?.jobRole || "",
        title: rem.title,
        eventAt: rem.remindAt,
        status: rem.status,
        isAuto: rem.isAuto,
      };
    });

    const upcomingEvents = [...reminderEvents, ...roundEvents]
      .sort((a, b) => new Date(a.eventAt).getTime() - new Date(b.eventAt).getTime())
      .slice(0, 8);

    const counts = {
      Applied: 0,
      "In Progress": 0,
      "Awaiting Response": 0,
      Selected: 0,
      Rejected: 0,
      Withdrawn: 0,
    };

    let total = 0;
    for (const row of statusAgg) {
      if (row._id in counts) {
        counts[row._id] = row.count;
      }
      total += row.count;
    }

    const summary = {
      total,
      ongoing: counts.Applied + counts["In Progress"],
      awaitingResponse: counts["Awaiting Response"],
      completed: counts.Selected,
      rejected: counts.Rejected,
      withdrawn: counts.Withdrawn,
      archived: archivedCount,
    };

    return NextResponse.json({
      summary,
      statusBreakdown: counts,
      recentApplications: hydratedRecent,
      upcomingEvents,
    });
  } catch (error) {
    if (error.code === "MONGO_NOT_CONFIGURED") {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: error.message || "Failed to load dashboard data" },
      { status: 500 }
    );
  }
}
