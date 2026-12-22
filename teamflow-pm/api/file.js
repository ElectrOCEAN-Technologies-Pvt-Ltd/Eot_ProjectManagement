const { Readable } = require('node:stream');
const { get } = require('@vercel/blob');
const { getDatabase } = require('../lib/mongodb');
const { requireUser, apiError } = require('../lib/auth');
const { canAccess, validId } = require('../lib/attachment-permissions');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    if (!validId(req.query?.id)) return res.status(400).json({ error: 'Invalid file ID' });
    const db = await getDatabase();
    const item = await db.collection('attachments').findOne({ id: req.query.id });
    if (!item || !await canAccess(user, item.linkedType, item.linkedId)) return res.status(404).json({ error: 'File not found' });
    const file = await get(item.pathname, { access: 'private', useCache: false });
    if (!file || file.statusCode !== 200) return res.status(404).json({ error: 'Blob missing' });
    const filename = item.fileName.replace(/[\r\n"\\]/g, '_');
    const inline = item.contentType === 'application/pdf' && req.query?.download !== '1';
    res.setHeader('Content-Type', item.contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${filename}"`);
    Readable.fromWeb(file.stream).on('error', () => res.destroy()).pipe(res);
  } catch (error) { if (!res.headersSent) return apiError(res, error); res.destroy(error); }
};
