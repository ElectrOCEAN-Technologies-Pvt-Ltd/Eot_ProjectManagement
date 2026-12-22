/* Built into js/attachments.js via npm run build:attachments */
const { upload } = require('@vercel/blob/client');
const { renderAsync } = require('docx-preview');

(function () {
  const MAX = 20 * 1024 * 1024;
  const allowed = /\.(pdf|doc|docx|ppt|pptx)$/i;

  function markup(linkedType, linkedId) {
    return `<section class="attachments-box" data-attach-type="${UI.esc(linkedType)}" data-attach-id="${UI.esc(linkedId)}">
      <div class="attachments-head"><strong>${linkedType === 'project' ? 'Project Documents' : 'Task Attachments'}</strong>
        <label class="btn btn-outline btn-sm attach-upload-label">Upload File
          <input type="file" class="attach-picker hidden" accept=".pdf,.doc,.docx,.ppt,.pptx" />
        </label></div>
      <p class="muted attach-help">PDF, Word or PowerPoint · Max 20 MB</p>
      <div class="attachments-list muted">Loading documents...</div>
    </section>`;
  }


  async function previewFile(file) {
    const ext = file.fileName.split('.').pop().toLowerCase();

    if (!['pdf', 'docx'].includes(ext)) {
      UI.toast('Preview is not available for this format. Use Download.');
      return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'attachment-preview-overlay';

    const panel = document.createElement('div');
    panel.className = 'attachment-preview-panel';

    const header = document.createElement('div');
    header.className = 'attachment-preview-header';

    const title = document.createElement('strong');
    title.textContent = file.fileName;

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-outline btn-sm';
    close.textContent = 'Close';

    const content = document.createElement('div');
    content.className = 'attachment-preview-content';
    content.textContent = 'Loading document...';

    let objectUrl = null;

    function closePreview() {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      overlay.remove();
    }

    close.onclick = closePreview;

    header.append(title, close);
    panel.append(header, content);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    try {
      const response = await fetch(
        `/api/file?id=${encodeURIComponent(file.id)}`,
        {
          credentials: 'same-origin',
          cache: 'no-store'
        }
      );

      if (!response.ok) {
        throw new Error(`Unable to load document (HTTP ${response.status})`);
      }

      const blob = await response.blob();
      if (!overlay.isConnected) return;

      content.textContent = '';

      if (ext === 'pdf') {
        objectUrl = URL.createObjectURL(blob);

        const frame = document.createElement('iframe');
        frame.src = objectUrl;
        frame.title = file.fileName;
        frame.style.width = '100%';
        frame.style.height = '100%';
        frame.style.border = 'none';

        content.appendChild(frame);
      }

      if (ext === 'docx') {
        await renderAsync(blob, content, undefined, {
          inWrapper: true,
          breakPages: true
        });
      }

    } catch (error) {
      if (overlay.isConnected) {
        content.textContent = `Preview failed: ${error.message}`;
      }
    }
  }

  async function api(url, options) {
    const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json;
  }
  function mount(body, linkedType, linkedId) {
    const section = body.querySelector('.attachments-box');
    if (!section) return;
    const list = section.querySelector('.attachments-list');
    const input = section.querySelector('.attach-picker');
    const user = PMStore.getMember(PMStore.getState().currentUserId);
    const task = linkedType === 'task' ? PMStore.getTask(linkedId) : null;
    const writable = linkedType === 'project'
      ? ['Admin', 'Manager'].includes(user?.accessLevel)
      : ['Admin', 'Manager'].includes(user?.accessLevel) || (user?.accessLevel === 'Member' && task?.assigneeId === user?.id);
    if (!writable) section.querySelector('.attach-upload-label').remove();

    async function refresh() {
      try {
        const data = await api(`/api/attachments?linkedType=${encodeURIComponent(linkedType)}&linkedId=${encodeURIComponent(linkedId)}`);
        list.innerHTML = '';
        if (!data.attachments.length) { list.textContent = 'No documents uploaded yet.'; return; }
        for (const file of data.attachments) {
          const row = document.createElement('div');
          row.className = 'attachment-item';
          const label = document.createElement('div');
          label.className = 'attachment-label';
          const title = document.createElement('strong'); title.textContent = file.fileName;
          const meta = document.createElement('small');
          const uploader = PMStore.getMember(file.uploadedBy)?.name || 'Member';
          meta.textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB · ${uploader} · ${new Date(file.uploadedAt).toLocaleDateString()}`;
          label.append(title, meta);
          const actions = document.createElement('div'); actions.className = 'attachment-actions';
          function link(text, download) {
            const a = document.createElement('a'); a.className = 'btn btn-outline btn-sm';
            a.textContent = text;
            a.href = `/api/file?id=${encodeURIComponent(file.id)}${download ? '&download=1' : ''}`;
            a.target = '_blank'; a.rel = 'noopener noreferrer';
            return a;
          }
          
          const ext = file.fileName.split('.').pop().toLowerCase();

          if (['pdf', 'docx'].includes(ext)) {
            const viewBtn = document.createElement('button');
            viewBtn.type = 'button';
            viewBtn.className = 'btn btn-primary btn-sm';
            viewBtn.textContent = 'View';
            viewBtn.onclick = () => previewFile(file);
            actions.append(viewBtn);
          }

          actions.append(link('Download', true));

          if (user?.accessLevel === 'Admin' || user?.id === file.uploadedBy) {
            const del = document.createElement('button'); del.className = 'btn btn-outline btn-sm';
            del.textContent = 'Delete'; del.onclick = async () => {
              if (!confirm(`Delete ${file.fileName}?`)) return;
              try { await api(`/api/attachments?id=${encodeURIComponent(file.id)}`, { method: 'DELETE' }); await refresh(); }
              catch (e) { UI.toast(e.message); }
            };
            actions.append(del);
          }
          row.append(label, actions); list.append(row);
        }
      } catch (error) { list.textContent = `Documents unavailable: ${error.message}`; }
    }
    if (writable) input.onchange = async () => {
      const file = input.files?.[0]; input.value = '';
      if (!file) return;
      if (!allowed.test(file.name) || file.size > MAX || file.size === 0) {
        UI.toast('Only PDF/DOC/DOCX/PPT/PPTX up to 20 MB are allowed'); return;
      }
      const name = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(-150);
      const filename = `${crypto.randomUUID()}-${name}`;
      const uid = user.id;
      const pathname = `attachments/${linkedType}/${linkedId}/${uid}/${filename}`;
      list.textContent = 'Uploading document...';
      try {
        const blob = await upload(pathname, file, {
          access: 'private',
          handleUploadUrl: '/api/upload',
          contentType: ({pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})[file.name.split('.').pop().toLowerCase()],
          clientPayload: JSON.stringify({ linkedType, linkedId, fileName: file.name })
        });
        await api('/api/attachments', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ linkedType, linkedId, pathname: blob.pathname, fileName: file.name }) });
        UI.toast('Document uploaded'); await refresh();
      } catch (error) { UI.toast(`Upload failed: ${error.message}`); await refresh(); }
    };
    refresh();
  }
  window.PMAttachments = { mount, markup };
})();
