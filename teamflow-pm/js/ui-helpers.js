/* TeamFlow PM — Shared UI Helpers & Modals */
(function () {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initials(name) {
    return String(name || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }

  function avatarHTML(member, small = false) {
    if (!member) {
      return `<span class="avatar ${small ? 'avatar-sm' : ''}" style="background:#94a3b8" title="Unassigned">?</span>`;
    }
    return `<span class="avatar ${small ? 'avatar-sm' : ''}" style="background:${esc(member.avatarColor)}" title="${esc(member.name)}">${esc(initials(member.name))}</span>`;
  }

  function priorityBadge(priority) {
    const map = {
      Critical: 'badge-danger',
      High: 'badge-warning',
      Medium: 'badge-info',
      Low: 'badge-neutral'
    };
    return `<span class="badge ${map[priority] || 'badge-neutral'}">${esc(priority)}</span>`;
  }

  function statusBadge(status) {
    const map = {
      'To Do': 'badge-neutral',
      'In Progress': 'badge-primary',
      Review: 'badge-info',
      Blocked: 'badge-danger',
      Done: 'badge-success',
      Active: 'badge-success',
      Planning: 'badge-info',
      'On Hold': 'badge-warning',
      Completed: 'badge-primary',
      Online: 'badge-success',
      Busy: 'badge-warning',
      Away: 'badge-neutral'
    };
    return `<span class="badge ${map[status] || 'badge-neutral'}">${esc(status)}</span>`;
  }

  function toast(msg) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function openModal(title, html, onMount) {
    document.getElementById('modal-title').textContent = title;
    const body = document.getElementById('modal-body');
    body.innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    if (typeof onMount === 'function') onMount(body);
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }

  function openTaskModal(taskId = null, defaultStatus = 'To Do') {
    const state = PMStore.getState();
    const task = taskId ? PMStore.getTask(taskId) : null;
    const isEdit = Boolean(task);

    const projectOptions = state.projects
      .map((p) => `<option value="${esc(p.id)}" ${(task ? task.projectId : (state.selectedProjectId !== 'all' ? state.selectedProjectId : state.projects[0]?.id)) === p.id ? 'selected' : ''}>${esc(p.key)} — ${esc(p.name)}</option>`)
      .join('');

    const memberOptions = `<option value="">Unassigned</option>` + state.members
      .map((m) => `<option value="${esc(m.id)}" ${task?.assigneeId === m.id ? 'selected' : ''}>${esc(m.name)} (${esc(m.role)})</option>`)
      .join('');

    const statuses = ['To Do', 'In Progress', 'Review', 'Blocked', 'Done'];
    const priorities = ['Low', 'Medium', 'High', 'Critical'];

    const html = `
      <form id="task-form" class="form-grid">
        <div class="form-field full">
          <label>Task Title</label>
          <input name="title" class="input" required value="${esc(task?.title || '')}" placeholder="e.g. Build REST API pagination" />
        </div>
        <div class="form-field">
          <label>Project</label>
          <select name="projectId" class="select">${projectOptions}</select>
        </div>
        <div class="form-field">
          <label>Assignee</label>
          <select name="assigneeId" class="select">${memberOptions}</select>
        </div>
        <div class="form-field">
          <label>Status</label>
          <select name="status" class="select">
            ${statuses.map((s) => `<option value="${s}" ${(task?.status || defaultStatus) === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Priority</label>
          <select name="priority" class="select">
            ${priorities.map((p) => `<option value="${p}" ${(task?.priority || 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Start Date</label>
          <input name="startDate" type="date" class="input" value="${esc(task?.startDate || new Date().toISOString().slice(0, 10))}" />
        </div>
        <div class="form-field">
          <label>Due Date</label>
          <input name="dueDate" type="date" class="input" value="${esc(task?.dueDate || new Date().toISOString().slice(0, 10))}" />
        </div>
        <div class="form-field">
          <label>Estimated Hours</label>
          <input name="estimatedHours" type="number" min="0.5" step="0.5" class="input" value="${esc(task?.estimatedHours ?? 8)}" />
        </div>
        <div class="form-field">
          <label>Story Points</label>
          <input name="storyPoints" type="number" min="1" max="21" class="input" value="${esc(task?.storyPoints ?? 3)}" />
        </div>
        <div class="form-field full">
          <label>Description</label>
          <textarea name="description" rows="3" class="textarea" placeholder="Acceptance criteria, links, or notes...">${esc(task?.description || '')}</textarea>
        </div>
        <div class="form-field full flex justify-between" style="flex-direction:row;align-items:center;margin-top:6px">
          ${isEdit ? `<button type="button" id="delete-task-btn" class="btn btn-danger btn-sm">Delete Task</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" id="cancel-modal-btn" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Create Task'}</button>
          </div>
        </div>
      </form>
      ${isEdit ? renderTaskExtrasHTML(task) : ''}
      ${isEdit ? `<section class="attachments-box" data-attach-type="task" data-attach-id="${esc(task.id)}"><div class="attachments-head"><strong>Task Attachments</strong><label class="btn btn-outline btn-sm attach-upload-label">Upload File<input type="file" class="attach-picker hidden" accept=".pdf,.doc,.docx,.ppt,.pptx" /></label></div><p class="muted attach-help">PDF, Word or PowerPoint · Max 20 MB</p><div class="attachments-list muted">Loading documents...</div></section>` : ''}
    `;

    openModal(isEdit ? `${task.id} — Task Details` : 'Create New Task', html, (body) => {
      body.querySelector('#cancel-modal-btn').onclick = closeModal;
      if (isEdit) window.PMAttachments?.mount(body, 'task', task.id);
      body.querySelector('#task-form').onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          title: fd.get('title').trim(),
          projectId: fd.get('projectId'),
          assigneeId: fd.get('assigneeId'),
          status: fd.get('status'),
          priority: fd.get('priority'),
          startDate: fd.get('startDate'),
          dueDate: fd.get('dueDate'),
          estimatedHours: Number(fd.get('estimatedHours')) || 4,
          storyPoints: Number(fd.get('storyPoints')) || 3,
          description: fd.get('description').trim()
        };
        if (isEdit) {
          PMStore.updateTask(task.id, payload);
          toast(`Updated ${task.id}`);
        } else {
          const created = PMStore.addTask(payload);
          toast(`Created ${created.id}`);
        }
        closeModal();
      };

      if (isEdit) {
        const delBtn = body.querySelector('#delete-task-btn');
        if (delBtn) {
          delBtn.onclick = () => {
            PMStore.deleteTask(task.id);
            toast(`Deleted ${task.id}`);
            closeModal();
          };
        }

        // Subtask toggles
        body.querySelectorAll('[data-subtask-id]').forEach((cb) => {
          cb.onchange = () => {
            const stId = cb.getAttribute('data-subtask-id');
            const current = PMStore.getTask(task.id);
            const nextSubs = current.subtasks.map((s) => s.id === stId ? { ...s, done: cb.checked } : s);
            PMStore.updateTask(task.id, { subtasks: nextSubs });
          };
        });

        // Add subtask
        const addSubForm = body.querySelector('#add-subtask-form');
        if (addSubForm) {
          addSubForm.onsubmit = (e) => {
            e.preventDefault();
            const inp = addSubForm.querySelector('input');
            const title = inp.value.trim();
            if (!title) return;
            const current = PMStore.getTask(task.id);
            const nextSubs = [...(current.subtasks || []), { id: 'st-' + Date.now(), title, done: false }];
            PMStore.updateTask(task.id, { subtasks: nextSubs });
            openTaskModal(task.id);
          };
        }

        // Add comment
        const cmtForm = body.querySelector('#add-comment-form');
        if (cmtForm) {
          cmtForm.onsubmit = (e) => {
            e.preventDefault();
            const inp = cmtForm.querySelector('input');
            if (!inp.value.trim()) return;
            PMStore.addComment(task.id, inp.value);
            openTaskModal(task.id);
          };
        }
      }
    });
  }

  function renderTaskExtrasHTML(task) {
    const subtasks = task.subtasks || [];
    const comments = task.comments || [];
    return `
      <div style="border-top:1px solid var(--border);padding-top:14px;display:flex;flex-direction:column;gap:12px">
        <div>
          <div style="font-weight:700;font-size:13px;margin-bottom:6px">Checklist (${subtasks.filter((s) => s.done).length}/${subtasks.length})</div>
          <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px">
            ${subtasks.map((s) => `
              <label class="flex items-center gap-2" style="font-size:13px;cursor:pointer">
                <input type="checkbox" data-subtask-id="${esc(s.id)}" ${s.done ? 'checked' : ''} />
                <span style="${s.done ? 'text-decoration:line-through;color:var(--text-muted)' : ''}">${esc(s.title)}</span>
              </label>
            `).join('') || '<span class="muted">No checklist items yet.</span>'}
          </div>
          <form id="add-subtask-form" class="flex gap-2">
            <input class="input" placeholder="Add checklist item..." />
            <button type="submit" class="btn btn-outline btn-sm">Add</button>
          </form>
        </div>

        <div>
          <div style="font-weight:700;font-size:13px;margin-bottom:6px">Comments (${comments.length})</div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:8px;max-height:150px;overflow-y:auto">
            ${comments.map((c) => {
              const author = PMStore.getMember(c.authorId);
              return `
                <div style="background:var(--surface-2);padding:8px 10px;border-radius:8px;border:1px solid var(--border)">
                  <div class="flex justify-between muted" style="margin-bottom:2px">
                    <strong>${esc(author?.name || 'Member')}</strong>
                    <span>${esc(c.createdAt)}</span>
                  </div>
                  <div style="font-size:13px">${esc(c.text)}</div>
                </div>
              `;
            }).join('') || '<span class="muted">No comments yet.</span>'}
          </div>
          <form id="add-comment-form" class="flex gap-2">
            <input class="input" placeholder="Write a comment..." />
            <button type="submit" class="btn btn-primary btn-sm">Post</button>
          </form>
        </div>
      </div>
    `;
  }

  function openProjectModal(projectId = null) {
    const state = PMStore.getState();
    const proj = projectId ? PMStore.getProject(projectId) : null;
    const isEdit = Boolean(proj);
    const leadOptions = state.members
      .map((m) => `<option value="${esc(m.id)}" ${(proj?.leadId || state.currentUserId) === m.id ? 'selected' : ''}>${esc(m.name)}</option>`)
      .join('');

    const html = `
      <form id="project-form" class="form-grid">
        <div class="form-field">
          <label>Project Name</label>
          <input name="name" class="input" required value="${esc(proj?.name || '')}" placeholder="e.g. Customer Portal v2" />
        </div>
        <div class="form-field">
          <label>Project Key</label>
          <input name="key" class="input" maxlength="5" value="${esc(proj?.key || '')}" placeholder="e.g. PORT" ${isEdit ? 'readonly' : ''} />
        </div>
        <div class="form-field">
          <label>Project Lead</label>
          <select name="leadId" class="select">${leadOptions}</select>
        </div>
        <div class="form-field">
          <label>Status</label>
          <select name="status" class="select">
            ${['Planning', 'Active', 'On Hold', 'Completed'].map((s) => `<option value="${s}" ${(proj?.status || 'Active') === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Priority</label>
          <select name="priority" class="select">
            ${['Low', 'Medium', 'High', 'Critical'].map((p) => `<option value="${p}" ${(proj?.priority || 'High') === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Accent Color</label>
          <input name="color" type="color" class="input" style="height:38px;padding:3px" value="${esc(proj?.color || '#4f46e5')}" />
        </div>
        <div class="form-field">
          <label>Start Date</label>
          <input name="startDate" type="date" class="input" value="${esc(proj?.startDate || new Date().toISOString().slice(0, 10))}" />
        </div>
        <div class="form-field">
          <label>Target Due Date</label>
          <input name="dueDate" type="date" class="input" value="${esc(proj?.dueDate || new Date().toISOString().slice(0, 10))}" />
        </div>
        <div class="form-field full">
          <label>Description</label>
          <textarea name="description" rows="3" class="textarea">${esc(proj?.description || '')}</textarea>
        </div>
        <div class="form-field full flex justify-between" style="flex-direction:row;align-items:center">
          ${isEdit ? `<button type="button" id="delete-proj-btn" class="btn btn-danger btn-sm">Delete Project</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" id="cancel-proj-btn" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save Project' : 'Create Project'}</button>
          </div>
        </div>
      </form>
      ${isEdit ? `<section class="attachments-box" data-attach-type="project" data-attach-id="${esc(proj.id)}"><div class="attachments-head"><strong>Project Documents</strong><label class="btn btn-outline btn-sm attach-upload-label">Upload File<input type="file" class="attach-picker hidden" accept=".pdf,.doc,.docx,.ppt,.pptx" /></label></div><p class="muted attach-help">PDF, Word or PowerPoint · Max 20 MB</p><div class="attachments-list muted">Loading documents...</div></section>` : ''}
    `;

    openModal(isEdit ? `Edit ${proj.name}` : 'Create New Project', html, (body) => {
      body.querySelector('#cancel-proj-btn').onclick = closeModal;
      if (isEdit) window.PMAttachments?.mount(body, 'project', proj.id);
      body.querySelector('#project-form').onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          name: fd.get('name').trim(),
          key: fd.get('key').trim(),
          leadId: fd.get('leadId'),
          status: fd.get('status'),
          priority: fd.get('priority'),
          color: fd.get('color'),
          startDate: fd.get('startDate'),
          dueDate: fd.get('dueDate'),
          description: fd.get('description').trim()
        };
        if (isEdit) {
          PMStore.updateProject(proj.id, payload);
          toast(`Updated project ${proj.name}`);
        } else {
          const p = PMStore.addProject(payload);
          toast(`Created project ${p.name}`);
        }
        closeModal();
      };
      if (isEdit) {
        body.querySelector('#delete-proj-btn').onclick = () => {
          PMStore.deleteProject(proj.id);
          toast(`Deleted project ${proj.name}`);
          closeModal();
        };
      }
    });
  }

  window.UI = {
    esc,
    initials,
    avatarHTML,
    priorityBadge,
    statusBadge,
    toast,
    openModal,
    closeModal,
    openTaskModal,
    openProjectModal
  };
})();
