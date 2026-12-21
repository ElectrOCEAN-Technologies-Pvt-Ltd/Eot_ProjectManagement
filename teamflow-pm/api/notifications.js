
const { getDatabase } = require("../lib/mongodb");
const { requireUser, apiError } = require("../lib/auth");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    const db = await getDatabase();
    const collection = db.collection("notifications");

    if (req.method === "GET") {
      const notifications = await collection
        .find(
          { recipientId: user.id },
          { projection: { _id: 0 } }
        )
        .sort({ createdAt: -1 })
        .limit(100)
        .toArray();

      return res.status(200).json({
        ok: true,
        notifications
      });
    }

    if (req.method === "POST") {
      const { action, notificationId } = req.body || {};

      if (action === "markAllRead") {
        await collection.updateMany(
          { recipientId: user.id, isRead: false },
          { $set: { isRead: true } }
        );

        return res.status(200).json({ ok: true });
      }

      if (action === "markRead") {
        if (
          typeof notificationId !== "string" ||
          !notificationId ||
          notificationId.length > 200
        ) {
          return res.status(400).json({
            error: "Invalid notification ID"
          });
        }

        await collection.updateOne(
          {
            id: notificationId,
            recipientId: user.id
          },
          {
            $set: { isRead: true }
          }
        );

        return res.status(200).json({ ok: true });
      }

      return res.status(400).json({
        error: "Invalid notification action"
      });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({
      error: "Method not allowed"
    });

  } catch (error) {
    return apiError(res, error);
  }
};
