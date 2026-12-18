/* TeamFlow PM — Timeline, Team & Workload, Time Tracking, Analytics, Settings */
(function () {
  function renderTimeline(container, state, searchQuery) {
    const q = (searchQuery || '').trim().toLowerCase();
    const tasks = state.tasks.filter((t) => {
      if (state.selectedProjectId !== 'all' && t.projectId !== state.selectedProjectId) return false;
      if (q && !`${t.id} ${t.title}`.toLowerCase().includes(q)) return false;
      return t.startDate && t.dueDate;
    });

    if (!tasks.length) {
      container.innerHTML = `<div class="card"><p class="muted">No scheduled tasks to display on the timeline.</p></div>`;
      return;
    }

    const times = tasks.flatMap((t) => [new Date(t.startDate).getTime(), new Date(t.dueDate).getTime()]);
    const minT = Math.min(...times);
    const maxT = Math.max(...times);
    const span = Math.max(maxT - minT, 86400000 * 7);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Project Timeline &amp; Gantt</h2>
            <p class="muted">${new Date(minT).toISOString().slice(0, 10)} → ${new Date(maxT).toISOString().slice(0, 10)}</p>
          </div>
          <button class="btn btn-primary btn-sm" id="timeline-add-task">+ New Task</button>
        </div>
        <div class="gantt-wrap">
          ${tasks.map((t) => {
      const proj = PMStore.getProject(t.projectId);
      const s = new Date(t.startDate).getTime();
      const e = Math.max(new Date(t.dueDate).getTime(), s + 86400000);
      const leftPct = Math.max(0, ((s - minT) / span) * 100);
      const widthPct = Math.max(4, ((e - s) / span) * 100);
      const color = proj?.color || '#4f46e5';
      return `
              <div class="gantt-row">
                <div style="min-width:0">
                  <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${UI.esc(t.id)} — ${UI.esc(t.title)}</div>
                  <div class="muted">${UI.esc(t.startDate)} to ${UI.esc(t.dueDate)} • ${UI.esc(t.status)}</div>
                </div>
                <div class="gantt-track">
                  <div class="gantt-bar" data-open-task="${UI.esc(t.id)}" style="left:${leftPct.toFixed(2)}%;width:${Math.min(100 - leftPct, widthPct).toFixed(2)}%;background:${UI.esc(color)}" title="${UI.esc(t.title)} (${UI.esc(t.status)})">
                    ${UI.esc(t.id)}
                  </div>
                </div>
              </div>
            `;
    }).join('')}
        </div>
      </div>
    `;

    container.querySelector('#timeline-add-task').onclick = () => UI.openTaskModal();
    container.querySelectorAll('[data-open-task]').forEach((bar) => {
      bar.onclick = () => UI.openTaskModal(bar.getAttribute('data-open-task'));
    });
  }

  function openMemberModal(memberId = null) {
    const state = PMStore.getState();
    const currentUser = PMStore.getMember(state.currentUserId);

    if (currentUser?.accessLevel !== 'Admin') {
      UI.toast('Only Admin can manage member accounts');
      return;
    }
    const member = memberId ? PMStore.getMember(memberId) : null;
    const isEdit = Boolean(member);

    const html = `
      <form id="member-form" class="form-grid">
        <div class="form-field">
          <label>Full Name</label>
          <input name="name" class="input" required value="${UI.esc(member?.name || '')}" placeholder="e.g. Siddharth Rao" />
        </div>
        <div class="form-field">
          <label>Email</label>
          <input name="email" type="email" class="input" required value="${UI.esc(member?.email || '')}" placeholder="name@teamflow.io" />
        </div>
        <div class="form-field">
          <label>Login Username</label>
          <input name="username" class="input" required value="${UI.esc(member?.username || '')}" placeholder="e.g. siddharth" />
        </div>
        <div class="form-field">
          <label>${isEdit ? 'Set / Reset Password' : 'Create Login Password'}</label>
<input
  name="password"
  type="password"
  class="input"
  ${isEdit ? '' : 'required minlength="8"'}
  placeholder="${isEdit ? 'Enter new password (optional)' : 'Set password (8+ characters)'}"
/>
          <input name="password" type="password" class="input" ${isEdit ? '' : 'required minlength="8"'} value="" placeholder="${isEdit ? 'Leave blank to keep existing password' : 'Set a password (8+ characters)'}" />
        </div>
        <div class="form-field">
          <label>Job Title / Role</label>
          <input name="role" class="input" required value="${UI.esc(member?.role || '')}" placeholder="e.g. Backend Engineer" />
        </div>
        <div class="form-field">
          <label>Department</label>
          <select name="department" class="select">
            ${['Engineering', 'Design', 'Product', 'Data', 'Infrastructure', 'Quality'].map((d) => `<option value="${d}" ${member?.department === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Access Level (RBAC)</label>
          <select name="accessLevel" class="select">
            ${['Admin', 'Manager', 'Member', 'Viewer'].map((a) => `<option value="${a}" ${(member?.accessLevel || 'Member') === a ? 'selected' : ''}>${a}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Availability Status</label>
          <select name="status" class="select">
            ${['Online', 'Busy', 'Away'].map((s) => `<option value="${s}" ${(member?.status || 'Online') === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Weekly Capacity (Hours)</label>
          <input name="capacityHoursPerWeek" type="number" min="5" max="60" class="input" value="${UI.esc(member?.capacityHoursPerWeek ?? 40)}" />
        </div>
        <div class="form-field">
          <label>Hourly Rate (\$)</label>
          <input name="hourlyRate" type="number" min="10" class="input" value="${UI.esc(member?.hourlyRate ?? 80)}" />
        </div>
        <div class="form-field full">
          <label>Skills (comma-separated)</label>
          <input name="skills" class="input" value="${UI.esc((member?.skills || []).join(', '))}" placeholder="React, Node.js, SQL" />
        </div>
        <div class="form-field full flex justify-between" style="flex-direction:row;align-items:center">
          ${isEdit ? `<button type="button" id="remove-member-btn" class="btn btn-danger btn-sm">Remove Member</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" id="cancel-member-btn" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save Member' : 'Add Member'}</button>
          </div>
        </div>
      </form>
    `;

    UI.openModal(isEdit ? `Edit ${member.name}` : 'Add Team Member', html, (body) => {
      body.querySelector('#cancel-member-btn').onclick = UI.closeModal;
      body.querySelector('#member-form').onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          name: fd.get('name').trim(),
          email: fd.get('email').trim(),
          username: fd.get('username').trim().toLowerCase().replace(/[^a-z0-9_]/g, ''),
          // password: fd.get('password'),
          role: fd.get('role').trim(),
          department: fd.get('department'),
          accessLevel: fd.get('accessLevel'),
          status: fd.get('status'),
          capacityHoursPerWeek: Number(fd.get('capacityHoursPerWeek')) || 40,
          hourlyRate: Number(fd.get('hourlyRate')) || 75,
          skills: fd.get('skills').split(',').map((s) => s.trim()).filter(Boolean)
        };
        const newPassword = fd.get('password');

        if (newPassword) {
          if (newPassword.length < 8 || newPassword.length > 128) {
            UI.toast('Password must contain 8–128 characters');
            return;
          }

          payload.password = newPassword;
        }
        if (isEdit) {
          PMStore.updateMember(member.id, payload);
          UI.toast(`Updated ${payload.name}`);
        } else {
          PMStore.addMember(payload);
          UI.toast(`Added ${payload.name} to team`);
        }
        UI.closeModal();
      };
      if (isEdit) {
        body.querySelector('#remove-member-btn').onclick = () => {
          if (PMStore.removeMember(member.id)) {
            UI.toast(`Removed ${member.name}`);
            UI.closeModal();
          } else {
            UI.toast('Cannot remove the last remaining member.');
          }
        };
      }
    });
  }

  function renderTeam(container, state, searchQuery) {
    const currentUser = PMStore.getMember(state.currentUserId);
    const isAdmin = currentUser?.accessLevel === 'Admin';
    const q = (searchQuery || '').trim().toLowerCase();
    const members = state.members.filter((m) => {
      if (!q) return true;
      return `${m.name} ${m.role} ${m.department} ${(m.skills || []).join(' ')}`.toLowerCase().includes(q);
    });

    container.innerHTML = `
      <div class="flex justify-between items-center">
        <span class="muted">${members.length} team members • Capacity &amp; workload balance</span>
        ${isAdmin ? `
  <button class="btn btn-primary btn-sm" id="add-member-btn">
    + Add Team Member
  </button>
` : ''}
      </div>
      <div class="grid-3">
        ${members.map((m) => {
      const openTasks = state.tasks.filter((t) => t.assigneeId === m.id && t.status !== 'Done');
      const remainingHours = openTasks.reduce((sum, t) => sum + Math.max(0, (t.estimatedHours || 0) - (t.loggedHours || 0)), 0);
      const utilPct = m.capacityHoursPerWeek ? Math.round((remainingHours / m.capacityHoursPerWeek) * 100) : 0;
      const barColor = utilPct > 95 ? 'var(--danger)' : utilPct > 75 ? 'var(--warning)' : 'var(--success)';
      return `
            <div class="card" style="display:flex;flex-direction:column;gap:12px">
              <div class="flex justify-between items-center">
                <div class="flex items-center gap-3">
                  ${UI.avatarHTML(m)}
                  <div>
                    <div style="font-weight:700;font-size:15px">${UI.esc(m.name)}</div>
                    <div class="muted">${UI.esc(m.role)}</div>
                  </div>
                </div>
                ${UI.statusBadge(m.status)}
              </div>
              <div class="flex justify-between muted">
                <span>Dept: <strong>${UI.esc(m.department)}</strong></span>
                <span>Access: <strong>${UI.esc(m.accessLevel)}</strong></span>
              </div>
              <div>
                <div class="flex justify-between muted" style="margin-bottom:4px">
                  <span>Workload (${openTasks.length} open tasks)</span>
                  <span>${remainingHours.toFixed(1)}h / ${m.capacityHoursPerWeek}h (${utilPct}%)</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, utilPct)}%;background:${barColor}"></div></div>
              </div>
              <div class="flex gap-2" style="flex-wrap:wrap">
                ${(m.skills || []).map((sk) => `<span class="badge badge-neutral">${UI.esc(sk)}</span>`).join('')}
              </div>
              <div class="flex justify-between items-center" style="margin-top:auto;padding-top:8px;border-top:1px solid var(--border)">
                <span class="muted">\$${m.hourlyRate}/hr</span>
                ${isAdmin ? `
  <button class="btn btn-outline btn-sm"
    data-edit-member="${UI.esc(m.id)}">
    Manage
  </button>
` : ''}
              </div>
            </div>
          `;
    }).join('')}
      </div>
    `;

    if (isAdmin) {
      container.querySelector('#add-member-btn').onclick =
        () => openMemberModal();

      container.querySelectorAll('[data-edit-member]').forEach((btn) => {
        btn.onclick = () =>
          openMemberModal(btn.getAttribute('data-edit-member'));
      });
    }
    // container.querySelectorAll('[data-edit-member]').forEach((btn) => {
    //   btn.onclick = () => openMemberModal(btn.getAttribute('data-edit-member'));
    // });
  }

  function renderTimeTracking(container, state) {
    const taskOptions = state.tasks
      .map((t) => `<option value="${UI.esc(t.id)}">${UI.esc(t.id)} — ${UI.esc(t.title)}</option>`)
      .join('');

    const memberOptions = state.members
      .map((m) => `<option value="${UI.esc(m.id)}" ${m.id === state.currentUserId ? 'selected' : ''}>${UI.esc(m.name)}</option>`)
      .join('');

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Log Time</h2>
        </div>
        <form id="timelog-form" class="form-grid">
          <div class="form-field">
            <label>Task</label>
            <select name="taskId" class="select">${taskOptions}</select>
          </div>
          <div class="form-field">
            <label>Team Member</label>
            <select name="memberId" class="select">${memberOptions}</select>
          </div>
          <div class="form-field">
            <label>Date</label>
            <input name="date" type="date" class="input" value="${new Date().toISOString().slice(0, 10)}" required />
          </div>
          <div class="form-field">
            <label>Hours Worked</label>
            <input name="hours" type="number" min="0.25" step="0.25" class="input" value="2" required />
          </div>
          <div class="form-field full">
            <label>Work Note</label>
            <div class="flex gap-2">
              <input name="note" class="input" placeholder="What did you accomplish?" />
              <button type="submit" class="btn btn-primary">Log Hours</button>
            </div>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Recent Timesheet Entries (${state.timeLogs.length})</h2>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Member</th>
                <th>Task</th>
                <th>Hours</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              ${state.timeLogs.map((l) => {
      const m = PMStore.getMember(l.memberId);
      const t = PMStore.getTask(l.taskId);
      return `
                  <tr>
                    <td>${UI.esc(l.date)}</td>
                    <td>${UI.esc(m?.name || 'Unknown')}</td>
                    <td><strong>${UI.esc(l.taskId)}</strong> ${t ? `— ${UI.esc(t.title)}` : ''}</td>
                    <td><span class="badge badge-primary">${l.hours}h</span></td>
                    <td class="muted">${UI.esc(l.note)}</td>
                  </tr>
                `;
    }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#timelog-form').onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      PMStore.addTimeLog({
        taskId: fd.get('taskId'),
        memberId: fd.get('memberId'),
        date: fd.get('date'),
        hours: fd.get('hours'),
        note: fd.get('note').trim()
      });
      UI.toast(`Logged ${fd.get('hours')}h on ${fd.get('taskId')}`);
    };
  }

  function renderAnalytics(container, state) {
    const statuses = ['To Do', 'In Progress', 'Review', 'Blocked', 'Done'];
    const priorities = ['Critical', 'High', 'Medium', 'Low'];
    const totalTasks = state.tasks.length || 1;
    const totalPoints = state.tasks.reduce((s, t) => s + (Number(t.storyPoints) || 0), 0);
    const donePoints = state.tasks.filter((t) => t.status === 'Done').reduce((s, t) => s + (Number(t.storyPoints) || 0), 0);
    const doneCount = state.tasks.filter((t) => t.status === 'Done').length;

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="card kpi-card">
          <span class="kpi-label">Delivered Story Points</span>
          <span class="kpi-value">${donePoints} <span class="muted" style="font-size:14px">/ ${totalPoints} pts</span></span>
          <span class="kpi-sub">${totalPoints ? Math.round((donePoints / totalPoints) * 100) : 0}% velocity completion</span>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Tasks Completed</span>
          <span class="kpi-value">${doneCount} <span class="muted" style="font-size:14px">/ ${state.tasks.length}</span></span>
          <span class="kpi-sub">${Math.round((doneCount / totalTasks) * 100)}% overall completion</span>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Active Sprints</span>
          <span class="kpi-value">${state.sprints.filter((s) => s.status === 'Active').length}</span>
          <span class="kpi-sub">${state.sprints.length} total sprints configured</span>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Tasks by Status</h2></div>
          <div style="display:flex;flex-direction:column;gap:12px">
            ${statuses.map((st) => {
      const count = state.tasks.filter((t) => t.status === st).length;
      const pct = Math.round((count / totalTasks) * 100);
      return `
                <div>
                  <div class="flex justify-between muted" style="margin-bottom:4px">
                    <span>${st}</span>
                    <span>${count} (${pct}%)</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>
              `;
    }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h2 class="card-title">Tasks by Priority</h2></div>
          <div style="display:flex;flex-direction:column;gap:12px">
            ${priorities.map((pr) => {
      const count = state.tasks.filter((t) => t.priority === pr).length;
      const pct = Math.round((count / totalTasks) * 100);
      const color = pr === 'Critical' ? 'var(--danger)' : pr === 'High' ? 'var(--warning)' : 'var(--info)';
      return `
                <div>
                  <div class="flex justify-between muted" style="margin-bottom:4px">
                    <span>${pr}</span>
                    <span>${count} (${pct}%)</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${color}"></div></div>
                </div>
              `;
    }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderSettings(container) {
    container.innerHTML = `
      <div class="card" style="max-width:680px">
        <div class="card-header">
          <h2 class="card-title">Workspace Data &amp; Backup</h2>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <p class="muted">All projects, tasks, team members, and time logs are persisted automatically in your browser's LocalStorage.</p>
          <div class="flex gap-2" style="flex-wrap:wrap">
            <button id="export-json-btn" class="btn btn-primary">Export Workspace JSON</button>
            <label class="btn btn-outline" style="cursor:pointer">
              Import JSON Backup
              <input id="import-json-input" type="file" accept=".json,application/json" class="hidden" />
            </label>
            <button id="reset-demo-btn" class="btn btn-danger">Reset to Demo Data</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#export-json-btn').onclick = () => {
      const blob = new Blob([PMStore.exportJSON()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `teamflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      UI.toast('Exported workspace backup');
    };

    container.querySelector('#import-json-input').onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          PMStore.importJSON(reader.result);
          UI.toast('Workspace restored from backup');
        } catch (err) {
          UI.toast(err.message || 'Invalid backup file');
        }
      };
      reader.readAsText(file);
    };

    container.querySelector('#reset-demo-btn').onclick = () => {
      try { PMStore.resetDemo(); } catch (err) { UI.toast(err.message); }
    };
  }

  function openECRModal(ecrId = null) {
    const state = PMStore.getState();
    const ecr = ecrId ? (state.ecrs || []).find((e) => e.id === ecrId) : null;
    const isEdit = Boolean(ecr);

    const projectOptions = state.projects
      .map((p) => `<option value="${UI.esc(p.id)}" ${(ecr?.projectId || (state.selectedProjectId !== 'all' ? state.selectedProjectId : state.projects[0]?.id)) === p.id ? 'selected' : ''}>${UI.esc(p.key)} — ${UI.esc(p.name)}</option>`)
      .join('');

    const memberOptions = `<option value="">Unassigned</option>` + state.members
      .map((m) => `<option value="${UI.esc(m.id)}" ${ecr?.reviewerId === m.id ? 'selected' : ''}>${UI.esc(m.name)}</option>`)
      .join('');

    const reqOptions = state.members
      .map((m) => `<option value="${UI.esc(m.id)}" ${(ecr?.requesterId || state.currentUserId) === m.id ? 'selected' : ''}>${UI.esc(m.name)}</option>`)
      .join('');

    const ecrStatuses = ['Draft', 'Submitted', 'Under Review', 'Approved', 'Rejected'];
    const priorities = ['Low', 'Medium', 'High', 'Critical'];

    const html = `
      <form id="ecr-form" class="form-grid">
        <div class="form-field full">
          <label>ECR Title (Change Request Summary)</label>
          <input name="title" class="input" required value="${UI.esc(ecr?.title || '')}" placeholder="e.g. Upgrade API rate-limit threshold for Enterprise tier" />
        </div>
        <div class="form-field">
          <label>Project</label>
          <select name="projectId" class="select">${projectOptions}</select>
        </div>
        <div class="form-field">
          <label>Status</label>
          <select name="status" class="select">
            ${ecrStatuses.map((s) => `<option value="${s}" ${(ecr?.status || 'Submitted') === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Priority</label>
          <select name="priority" class="select">
            ${priorities.map((p) => `<option value="${p}" ${(ecr?.priority || 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Target Date</label>
          <input name="targetDate" type="date" class="input" value="${UI.esc(ecr?.targetDate || new Date().toISOString().slice(0, 10))}" />
        </div>
        <div class="form-field">
          <label>Requester</label>
          <select name="requesterId" class="select">${reqOptions}</select>
        </div>
        <div class="form-field">
          <label>Reviewer / Approver</label>
          <select name="reviewerId" class="select">${memberOptions}</select>
        </div>
        <div class="form-field full">
          <label>Reason / Justification</label>
          <textarea name="reason" rows="2" class="textarea" placeholder="Why is this engineering change needed?">${UI.esc(ecr?.reason || '')}</textarea>
        </div>
        <div class="form-field full">
          <label>Impact Assessment (Cost, Schedule, Quality)</label>
          <textarea name="impact" rows="2" class="textarea" placeholder="Affected systems, hours, or risks...">${UI.esc(ecr?.impact || '')}</textarea>
        </div>
        <div class="form-field full flex justify-between" style="flex-direction:row;align-items:center">
          ${isEdit ? `<button type="button" id="delete-ecr-btn" class="btn btn-danger btn-sm">Delete ECR</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" id="cancel-ecr-btn" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save ECR' : 'Create ECR'}</button>
          </div>
        </div>
      </form>
    `;

    UI.openModal(isEdit ? `${ecr.id} — Edit ECR` : 'Create Engineering Change Request (ECR)', html, (body) => {
      body.querySelector('#cancel-ecr-btn').onclick = UI.closeModal;
      body.querySelector('#ecr-form').onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          title: fd.get('title').trim(),
          projectId: fd.get('projectId'),
          status: fd.get('status'),
          priority: fd.get('priority'),
          targetDate: fd.get('targetDate'),
          requesterId: fd.get('requesterId'),
          reviewerId: fd.get('reviewerId'),
          reason: fd.get('reason').trim(),
          impact: fd.get('impact').trim()
        };
        if (isEdit) {
          PMStore.updateECR(ecr.id, payload);
          UI.toast(`Updated ${ecr.id}`);
        } else {
          const created = PMStore.addECR(payload);
          UI.toast(`Created ${created.id}`);
        }
        UI.closeModal();
      };
      if (isEdit) {
        body.querySelector('#delete-ecr-btn').onclick = () => {
          PMStore.deleteECR(ecr.id);
          UI.toast(`Deleted ${ecr.id}`);
          UI.closeModal();
        };
      }
    });
  }

  function openECNModal(ecnId = null) {
    const state = PMStore.getState();
    const ecn = ecnId ? (state.ecns || []).find((e) => e.id === ecnId) : null;
    const isEdit = Boolean(ecn);

    const projectOptions = state.projects
      .map((p) => `<option value="${UI.esc(p.id)}" ${(ecn?.projectId || (state.selectedProjectId !== 'all' ? state.selectedProjectId : state.projects[0]?.id)) === p.id ? 'selected' : ''}>${UI.esc(p.key)} — ${UI.esc(p.name)}</option>`)
      .join('');

    const ecrOptions = `<option value="">None (Standalone ECN)</option>` + (state.ecrs || [])
      .map((r) => `<option value="${UI.esc(r.id)}" ${ecn?.linkedEcrId === r.id ? 'selected' : ''}>${UI.esc(r.id)} — ${UI.esc(r.title)}</option>`)
      .join('');

    const ownerOptions = state.members
      .map((m) => `<option value="${UI.esc(m.id)}" ${(ecn?.ownerId || state.currentUserId) === m.id ? 'selected' : ''}>${UI.esc(m.name)}</option>`)
      .join('');

    const approverOptions = `<option value="">Pending Approver</option>` + state.members
      .map((m) => `<option value="${UI.esc(m.id)}" ${ecn?.approverId === m.id ? 'selected' : ''}>${UI.esc(m.name)}</option>`)
      .join('');

    const ecnStatuses = ['Open', 'In Implementation', 'Verification', 'Released', 'Closed'];
    const priorities = ['Low', 'Medium', 'High', 'Critical'];

    const html = `
      <form id="ecn-form" class="form-grid">
        <div class="form-field full">
          <label>ECN Title (Change Notice)</label>
          <input name="title" class="input" required value="${UI.esc(ecn?.title || '')}" placeholder="e.g. Release Firmware / API Schema v3.2" />
        </div>
        <div class="form-field">
          <label>Project</label>
          <select name="projectId" class="select">${projectOptions}</select>
        </div>
        <div class="form-field">
          <label>Linked ECR</label>
          <select name="linkedEcrId" class="select">${ecrOptions}</select>
        </div>
        <div class="form-field">
          <label>Status</label>
          <select name="status" class="select">
            ${ecnStatuses.map((s) => `<option value="${s}" ${(ecn?.status || 'Open') === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Priority</label>
          <select name="priority" class="select">
            ${priorities.map((p) => `<option value="${p}" ${(ecn?.priority || 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Implementation Owner</label>
          <select name="ownerId" class="select">${ownerOptions}</select>
        </div>
        <div class="form-field">
          <label>Approver</label>
          <select name="approverId" class="select">${approverOptions}</select>
        </div>
        <div class="form-field full">
          <label>Effective Date</label>
          <input name="effectiveDate" type="date" class="input" value="${UI.esc(ecn?.effectiveDate || new Date().toISOString().slice(0, 10))}" />
        </div>
        <div class="form-field full">
          <label>Affected Parts / Modules / Documents</label>
          <input name="affectedItems" class="input" value="${UI.esc(ecn?.affectedItems || '')}" placeholder="e.g. Auth Service, BOM-104, API Docs" />
        </div>
        <div class="form-field full">
          <label>Change Summary &amp; Instructions</label>
          <textarea name="changeSummary" rows="3" class="textarea" placeholder="Exact technical changes and rollout steps...">${UI.esc(ecn?.changeSummary || '')}</textarea>
        </div>
        <div class="form-field full flex justify-between" style="flex-direction:row;align-items:center">
          ${isEdit ? `<button type="button" id="delete-ecn-btn" class="btn btn-danger btn-sm">Delete ECN</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" id="cancel-ecn-btn" class="btn btn-outline">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save ECN' : 'Create ECN'}</button>
          </div>
        </div>
      </form>
    `;

    UI.openModal(isEdit ? `${ecn.id} — Edit ECN` : 'Create Engineering Change Notice (ECN)', html, (body) => {
      body.querySelector('#cancel-ecn-btn').onclick = UI.closeModal;
      body.querySelector('#ecn-form').onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          title: fd.get('title').trim(),
          projectId: fd.get('projectId'),
          linkedEcrId: fd.get('linkedEcrId'),
          status: fd.get('status'),
          priority: fd.get('priority'),
          ownerId: fd.get('ownerId'),
          approverId: fd.get('approverId'),
          effectiveDate: fd.get('effectiveDate'),
          affectedItems: fd.get('affectedItems').trim(),
          changeSummary: fd.get('changeSummary').trim()
        };
        if (isEdit) {
          PMStore.updateECN(ecn.id, payload);
          UI.toast(`Updated ${ecn.id}`);
        } else {
          const created = PMStore.addECN(payload);
          UI.toast(`Created ${created.id}`);
        }
        UI.closeModal();
      };
      if (isEdit) {
        body.querySelector('#delete-ecn-btn').onclick = () => {
          PMStore.deleteECN(ecn.id);
          UI.toast(`Deleted ${ecn.id}`);
          UI.closeModal();
        };
      }
    });
  }

  function renderChangeControl(container, state, searchQuery) {
    const q = (searchQuery || '').trim().toLowerCase();
    const ecrs = (state.ecrs || []).filter((e) => {
      if (state.selectedProjectId !== 'all' && e.projectId !== state.selectedProjectId) return false;
      if (q && !`${e.id} ${e.title} ${e.reason} ${e.impact}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const ecns = (state.ecns || []).filter((e) => {
      if (state.selectedProjectId !== 'all' && e.projectId !== state.selectedProjectId) return false;
      if (q && !`${e.id} ${e.title} ${e.affectedItems} ${e.linkedEcrId}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const ecrStatuses = ['Draft', 'Submitted', 'Under Review', 'Approved', 'Rejected'];
    const ecnStatuses = ['Open', 'In Implementation', 'Verification', 'Released', 'Closed'];

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="card kpi-card">
          <span class="kpi-label">Total ECRs</span>
          <span class="kpi-value">${ecrs.length}</span>
          <span class="kpi-sub">${ecrs.filter((e) => e.status === 'Under Review' || e.status === 'Submitted').length} awaiting review</span>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Approved ECRs</span>
          <span class="kpi-value" style="color:var(--success)">${ecrs.filter((e) => e.status === 'Approved').length}</span>
          <span class="kpi-sub">Ready for ECN release</span>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Active ECNs</span>
          <span class="kpi-value">${ecns.filter((e) => e.status !== 'Closed').length}</span>
          <span class="kpi-sub">${ecns.filter((e) => e.status === 'Released' || e.status === 'Closed').length} released / closed</span>
        </div>
      </div>

      <!-- ECR Section -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ECR — Engineering Change Requests (${ecrs.length})</h2>
            <p class="muted">Propose, assess impact, and approve engineering changes</p>
          </div>
          <button class="btn btn-primary btn-sm" id="create-ecr-btn">+ New ECR</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ECR ID</th>
                <th>Title &amp; Reason</th>
                <th>Project</th>
                <th>Requester</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Target Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${ecrs.map((e) => {
      const proj = PMStore.getProject(e.projectId);
      const req = PMStore.getMember(e.requesterId);
      return `
                  <tr>
                    <td><strong>${UI.esc(e.id)}</strong></td>
                    <td>
                      <div style="font-weight:600">${UI.esc(e.title)}</div>
                      <div class="muted">${UI.esc(e.reason)}</div>
                    </td>
                    <td>${UI.esc(proj?.key || '—')}</td>
                    <td>${UI.esc(req?.name || '—')}</td>
                    <td>${UI.priorityBadge(e.priority)}</td>
                    <td>
                      <select class="top-select" data-ecr-status="${UI.esc(e.id)}">
                        ${ecrStatuses.map((s) => `<option value="${s}" ${e.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </td>
                    <td>${UI.esc(e.targetDate)}</td>
                    <td>
                      <div class="flex gap-2">
                        ${e.status === 'Approved' ? `<button class="btn btn-primary btn-sm" data-convert-ecr="${UI.esc(e.id)}" title="Create ECN from this ECR">→ ECN</button>` : ''}
                        <button class="btn btn-outline btn-sm" data-edit-ecr="${UI.esc(e.id)}">Edit</button>
                      </div>
                    </td>
                  </tr>
                `;
    }).join('') || '<tr><td colspan="8" class="muted">No ECRs found. Click "+ New ECR" to create one.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>

      <!-- ECN Section -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ECN — Engineering Change Notices (${ecns.length})</h2>
            <p class="muted">Formal change notices, affected modules, and rollout tracking</p>
          </div>
          <button class="btn btn-primary btn-sm" id="create-ecn-btn">+ New ECN</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ECN ID</th>
                <th>Title &amp; Affected Items</th>
                <th>Linked ECR</th>
                <th>Owner</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Effective Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${ecns.map((e) => {
      const owner = PMStore.getMember(e.ownerId);
      return `
                  <tr class="${e.status === 'Released' || e.status === 'Closed' ? 'task-row-done' : ''}">
                    <td><strong>${UI.esc(e.id)}</strong></td>
                    <td>
                      <div style="font-weight:600">${UI.esc(e.title)}</div>
                      <div class="muted">${UI.esc(e.affectedItems || e.changeSummary)}</div>
                    </td>
                    <td>${e.linkedEcrId ? `<span class="badge badge-primary">${UI.esc(e.linkedEcrId)}</span>` : '<span class="muted">—</span>'}</td>
                    <td>${UI.esc(owner?.name || '—')}</td>
                    <td>${UI.priorityBadge(e.priority)}</td>
                    <td>
                      <select class="top-select" data-ecn-status="${UI.esc(e.id)}">
                        ${ecnStatuses.map((s) => `<option value="${s}" ${e.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </td>
                    <td>${UI.esc(e.effectiveDate)}</td>
                    <td>
                      <button class="btn btn-outline btn-sm" data-edit-ecn="${UI.esc(e.id)}">Edit</button>
                    </td>
                  </tr>
                `;
    }).join('') || '<tr><td colspan="8" class="muted">No ECNs found. Click "+ New ECN" to create one.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#create-ecr-btn').onclick = () => openECRModal();
    container.querySelector('#create-ecn-btn').onclick = () => openECNModal();

    container.querySelectorAll('[data-edit-ecr]').forEach((btn) => {
      btn.onclick = () => openECRModal(btn.getAttribute('data-edit-ecr'));
    });
    container.querySelectorAll('[data-edit-ecn]').forEach((btn) => {
      btn.onclick = () => openECNModal(btn.getAttribute('data-edit-ecn'));
    });
    container.querySelectorAll('[data-ecr-status]').forEach((sel) => {
      sel.onchange = () => {
        const id = sel.getAttribute('data-ecr-status');
        PMStore.updateECR(id, { status: sel.value });
        UI.toast(`${id} marked as ${sel.value}`);
      };
    });
    container.querySelectorAll('[data-ecn-status]').forEach((sel) => {
      sel.onchange = () => {
        const id = sel.getAttribute('data-ecn-status');
        PMStore.updateECN(id, { status: sel.value });
        UI.toast(`${id} marked as ${sel.value}`);
      };
    });
    container.querySelectorAll('[data-convert-ecr]').forEach((btn) => {
      btn.onclick = () => {
        const ecrId = btn.getAttribute('data-convert-ecr');
        const ecn = PMStore.convertECRToECN(ecrId);
        if (ecn) UI.toast(`Created ${ecn.id} from ${ecrId}`);
      };
    });
  }

  window.ViewsTeam = {
    renderTimeline,
    renderTeam,
    renderTimeTracking,
    renderAnalytics,
    renderSettings,
    renderChangeControl
  };
})();
