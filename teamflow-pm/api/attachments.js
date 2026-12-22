const crypto = require('node:crypto');
const { getDatabase } = require('../lib/mongodb');
const { requireUser, apiError } = require('../lib/auth');
const { canAccess, mimeOf, MAX_BYTES, validId } = require('../lib/attachment-permissions');
const { head, del } = require('@vercel/blob');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const db = await getDatabase();
    const coll = db.collection('attachments');
    if (req.method === 'GET') {
      const { linkedType, linkedId } = req.query || {};
      if (!await canAccess(user, linkedType, linkedId)) return res.status(403).json({ error: 'Access denied' });
      const items = await coll.find({ linkedType, linkedId }, { projection: { _id: 0, pathname: 0 } })
        .sort({ uploadedAt: -1 }).limit(200).toArray();
      return res.status(200).json({ ok: true, attachments: items });
    }
    if (req.method === 'POST') {
      const { linkedType, linkedId, pathname, fileName } = req.body || {};
      if (!await canAccess(user, linkedType, linkedId, true)) return res.status(403).json({ error: 'Access denied' });
      if (!validId(user.id) || typeof pathname !== 'string' || !pathname.startsWith(`attachments/${linkedType}/${linkedId}/${user.id}/`)
        || pathname.length > 350 || !mimeOf(fileName) || !mimeOf(pathname) || typeof fileName !== 'string' || fileName.length > 180)
        return res.status(400).json({ error: 'Invalid attachment' });
      const blob = await head(pathname);
      if (!blob || blob.size > MAX_BYTES || blob.size < 1 || blob.contentType !== mimeOf(pathname))
        return res.status(400).json({ error: 'Invalid file size or type' });
      const attachment = {
        id: crypto.randomUUID(), linkedType, linkedId, pathname, fileName,
        contentType: blob.contentType, size: blob.size, uploadedBy: user.id,
        uploadedAt: new Date().toISOString()
      };
      const outcome = await coll.updateOne({ pathname }, { $setOnInsert: attachment }, { upsert: true });
      const saved = outcome.upsertedCount ? attachment : await coll.findOne({ pathname });
      const { _id, pathname: hidden, ...safe } = saved;
      return res.status(200).json({ ok: true, attachment: safe });
    }
    if (req.method === 'DELETE') {
      const id = req.query?.id;
      if (!validId(id)) return res.status(400).json({ error: 'Invalid ID' });
      const item = await coll.findOne({ id });
      if (!item) return res.status(404).json({ error: 'File not found' });
      if (!await canAccess(user, item.linkedType, item.linkedId)) return res.status(403).json({ error: 'Access denied' });
      if (user.accessLevel !== 'Admin' && user.id !== item.uploadedBy)
        return res.status(403).json({ error: 'Only uploader or Admin may delete' });
      await del(item.pathname);
      await coll.deleteOne({ id });
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) { return apiError(res, error); }
};
