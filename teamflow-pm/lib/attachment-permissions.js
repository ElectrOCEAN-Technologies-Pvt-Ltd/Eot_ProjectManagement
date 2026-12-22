const { getDatabase } = require('./mongodb');

const EXT_MIME = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
};
const MAX_BYTES = 20 * 1024 * 1024;

function validId(id) { return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(id); }
function extension(filename) { return String(filename || '').split('.').pop().toLowerCase(); }
function mimeOf(filename) { return EXT_MIME[extension(filename)] || null; }

async function canAccess(user, linkedType, linkedId, write = false) {
  if (!['project', 'task'].includes(linkedType) || !validId(linkedId)) return false;
  const db = await getDatabase();
  if (linkedType === 'project') {
    if (!await db.collection('projects').findOne({ id: linkedId }, { projection: { id: 1 } })) return false;
    // Until project membership exists, Members can view project documents but only Admin/Manager upload.
    return !write || ['Admin', 'Manager'].includes(user.accessLevel);
  }
  const task = await db.collection('tasks').findOne({ id: linkedId }, { projection: { assigneeId: 1 } });
  if (!task) return false;
  if (!write) return user.accessLevel !== 'Viewer' || task.assigneeId === user.id;
  return ['Admin', 'Manager'].includes(user.accessLevel) || (user.accessLevel === 'Member' && task.assigneeId === user.id);
}

module.exports = { canAccess, mimeOf, MAX_BYTES, validId, EXT_MIME };
