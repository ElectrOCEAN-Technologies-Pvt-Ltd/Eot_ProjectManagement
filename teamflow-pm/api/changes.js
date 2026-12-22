// Each mutation writes its own MongoDB document. Optimistic versions prevent silent overwrites.
const { getDatabase } = require('../lib/mongodb');
const { requireUser, apiError, bcrypt } = require('../lib/auth');
const ALLOWED = new Set(['projects', 'members', 'tasks', 'sprints', 'timeLogs', 'activities', 'ecrs', 'ecns']);
const PROTECTED = new Set(['members']);
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const user = await requireUser(req, res); if (!user) return;
    const { changes } = req.body || {};
    if (!Array.isArray(changes) || changes.length < 1 || changes.length > 120) return res.status(400).json({ error: 'Invalid changes' });
    const db = await getDatabase();
    const result = [];
    for (const change of changes) {
      const { collection, action, id, expectedVersion, record } = change || {};
      if (!ALLOWED.has(collection) || !['upsert', 'delete'].includes(action) || typeof id !== 'string' || !id || id.length > 120 || !Number.isSafeInteger(expectedVersion) || expectedVersion < 0)
        return res.status(400).json({ error: 'Invalid change', applied: result });
      if (PROTECTED.has(collection) && user.accessLevel !== 'Admin') return res.status(403).json({ error: 'Only Admin can manage members', applied: result });
      if (user.accessLevel === 'Viewer') return res.status(403).json({ error: 'Viewer cannot modify records', applied: result });
      const coll = db.collection(collection);
      const current = await coll.findOne({ id });
      const version = current?._version || 0;
      if ((current && version !== expectedVersion) || (!current && expectedVersion !== 0))
        return res.status(409).json({ error: `Conflict on ${collection}/${id}. Reload and retry.`, applied: result });

      // A Member can update only their own assigned tasks, log their own time,
      // and create their own activity entries. Team-wide mutations require Admin/Manager.
      if (user.accessLevel === 'Member') {
        const deny = msg => res.status(403).json({ error: msg, applied: result });

        if (collection === 'tasks') {
          if (action !== 'upsert' || !record) {
            return deny('Members cannot delete tasks');
          }


          if (current) {
            // Member can edit only tasks assigned to them.
            if (current.assigneeId !== user.id) {
              return deny(
                'You can edit only your own assigned tasks'
              );
            }
          }
          else {
            // New task: Member may create only a task assigned to themselves.
            if (
              record.assigneeId !== user.id ||
              record.reporterId !== user.id ||
              typeof record.projectId !== 'string'
            ) {
              return deny(
                'Members can create only tasks assigned to themselves'
              );
            }

            const project = await db.collection('projects').findOne({
              id: record.projectId
            });

            if (!project) {
              return res.status(400).json({
                error: 'Invalid project',
                applied: result
              });
            }
          }
        }
        else if (collection === 'timeLogs') {
          if (action === 'upsert' && (!record || record.memberId !== user.id))
            return deny('Members can only log their own time');
          if (current && current.memberId !== user.id)
            return deny('Members cannot change another user time log');
          if (record?.taskId) {
            const task = await db.collection('tasks').findOne({ id: record.taskId });
            if (!task || task.assigneeId !== user.id) return deny('Time log task is not assigned to you');
          }
        } else if (collection === 'activities') {
          if (action !== 'upsert' || current || !record || record.actorId !== user.id)
            return deny('Members can only create their own activity entries');
        } else {
          return deny('Only Admin or Manager may change this collection');
        }
      }

      if (action === 'delete') {
        if (collection === 'members' && (user.id === id || (current?.accessLevel === 'Admin' && await coll.countDocuments({ accessLevel: 'Admin' }) <= 1)))
          return res.status(403).json({ error: 'Cannot delete yourself or the last admin', applied: result });
        if (current) {
          const filter = version ? { id, _version: version } : { id, $or: [{ _version: 0 }, { _version: { $exists: false } }] };
          if (!(await coll.deleteOne(filter)).deletedCount) return res.status(409).json({ error: 'Concurrent change; refresh', applied: result });
        }
        result.push({ collection, id, action });
        continue;
      }
      if (!record || typeof record !== 'object' || Array.isArray(record) || record.id !== id) return res.status(400).json({ error: 'Invalid record', applied: result });
      const { _id, _version, passwordHash, ...clean } = record;

      // Members cannot change task ownership or project.
      // if (
      //   collection === 'tasks' &&
      //   user.accessLevel === 'Member' &&
      //   current
      // ) {
      //   clean.assigneeId = current.assigneeId;
      //   clean.reporterId = current.reporterId;
      //   if (collection === 'tasks' && clean.projectId !== current?.projectId) {
      //     const projectExists = await db.collection('projects').findOne({
      //       id: clean.projectId
      //     });

      //     if (!projectExists) {
      //       return res.status(400).json({
      //         error: 'Selected project does not exist',
      //         applied: result
      //       });
      //     }
      //   }

      // Member can edit their own task, including its project.
      // Only Admin/Manager can change the assignee.
      if (
        collection === 'tasks' &&
        user.accessLevel === 'Member' &&
        current
      ) {
        clean.assigneeId = current.assigneeId;
        clean.reporterId = current.reporterId;
      }

      // Check that the selected project exists.
      if (
        collection === 'tasks' &&
        clean.projectId !== current?.projectId
      ) {
        const projectExists = await db.collection('projects').findOne({
          id: clean.projectId
        });

        if (!projectExists) {
          return res.status(400).json({
            error: 'Selected project does not exist',
            applied: result
          });
        }
      }


        if (collection === 'members') {
          const pass = clean.password;
          delete clean.password;
          if (pass !== undefined && pass !== '') {
            if (typeof pass !== 'string' || pass.length < 8 || pass.length > 128) return res.status(400).json({ error: 'Password must have 8–128 characters', applied: result });
            clean.passwordHash = await bcrypt.hash(pass, 12);
          } else if (current?.passwordHash) clean.passwordHash = current.passwordHash;
          else return res.status(400).json({ error: 'New member needs a password', applied: result });
          if (typeof clean.username !== 'string' || !/^[a-z0-9_]{2,40}$/.test(clean.username)) return res.status(400).json({ error: 'Invalid username', applied: result });
          const duplicate = await coll.findOne({ username: clean.username, id: { $ne: id } });
          if (duplicate) return res.status(409).json({ error: 'Username already used', applied: result });
          if (current?.accessLevel === 'Admin' && clean.accessLevel !== 'Admin' && await coll.countDocuments({ accessLevel: 'Admin' }) <= 1)
            return res.status(403).json({ error: 'Cannot remove last admin role', applied: result });
        } else { delete clean.password; }
        if (JSON.stringify(clean).length > 100000) return res.status(413).json({ error: 'Record too large', applied: result });
        clean._version = version + 1;
        if (!current) {
          try { await coll.insertOne(clean); } catch (e) { if (e.code === 11000) return res.status(409).json({ error: 'Duplicate ID', applied: result }); throw e; }
        } else {
          const filter = version ? { id, _version: version } : { id, $or: [{ _version: 0 }, { _version: { $exists: false } }] };
          const replaced = await coll.replaceOne(filter, clean);
          if (!replaced.matchedCount) return res.status(409).json({ error: 'Concurrent change; refresh', applied: result });
        }

        // Create notification when a task is assigned or reassigned.
        if (
          collection === "tasks" &&
          clean.assigneeId &&
          (
            !current ||
            current.assigneeId !== clean.assigneeId
          )
        ) {
          try {
            const recipient = await db.collection("members").findOne({
              id: clean.assigneeId
            });

            if (recipient) {
              const isReassignment = Boolean(
                current && current.assigneeId
              );

              const notificationId =
                `task:${id}:${clean._version}:${recipient.id}`;

              await db.collection("notifications").updateOne(
                { id: notificationId },
                {
                  $setOnInsert: {
                    id: notificationId,
                    recipientId: recipient.id,
                    actorId: user.id,
                    taskId: id,
                    type: isReassignment
                      ? "task_reassigned"
                      : "task_assigned",
                    title: isReassignment
                      ? "Task Reassigned"
                      : "New Task Assigned",
                    message: `${user.name || user.username} assigned you ${id} — ${clean.title}`,
                    isRead: false,
                    createdAt: new Date().toISOString()
                  }
                },
                { upsert: true }
              );
            }
          } catch (notificationError) {
            console.error(
              "Task saved but notification creation failed:",
              notificationError
            );
          }
        }

        result.push({ collection, id, action, version: clean._version });
      }
      return res.status(200).json({ ok: true, applied: result });
    } catch (e) { return apiError(res, e); }
  };
