const { handleUpload } = require('@vercel/blob/client');
const { requireUser, apiError } = require('../lib/auth');
const { canAccess, mimeOf, MAX_BYTES, validId, EXT_MIME } = require('../lib/attachment-permissions');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const result = await handleUpload({
      request: req,
      body: req.body,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await requireUser(req, res);
        if (!user) throw new Error('Sign in required');
        const details = JSON.parse(clientPayload || '{}');
        const { linkedType, linkedId, fileName } = details;
        if (!validId(user.id) || !await canAccess(user, linkedType, linkedId, true)) throw new Error('Upload not permitted');
        const prefix = `attachments/${linkedType}/${linkedId}/${user.id}/`;
        if (!pathname.startsWith(prefix) || pathname.length > 350 || !mimeOf(pathname) || !mimeOf(fileName) ||
            pathname.slice(pathname.lastIndexOf('.') + 1).toLowerCase() !== fileName.split('.').pop().toLowerCase()) {
          throw new Error('Invalid attachment pathname or format');
        }
        return {
          allowedContentTypes: Object.values(EXT_MIME),
          maximumSizeInBytes: MAX_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId: user.id, linkedType, linkedId })
        };
      },
      onUploadCompleted: async () => {
        // Metadata is recorded by the authenticated finalize request.
        // The upload-complete webhook intentionally has no browser session.
      }
    });
    return res.status(200).json(result);
  } catch (error) { if (!res.headersSent) return apiError(res, error); }
};
