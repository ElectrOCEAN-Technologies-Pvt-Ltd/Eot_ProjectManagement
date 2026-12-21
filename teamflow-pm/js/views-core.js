/* TeamFlow PM — Core Views: Dashboard, Projects, Kanban Board, Task List */
(function () {
  function getFilteredTasks(state, searchQuery) {
    const q = (searchQuery || '').trim().toLowerCase();
    return state.tasks.filter((t) => {
      if (state.selectedProjectId !== 'all' && t.projectId !== state.selectedProjectId) return false;
      if (q) {
        const proj = PMStore.getProject(t.projectId);
        const assignee = PMStore.getMember(t.assigneeId);
        const hay = `${t.id} ${t.title} ${t.description} ${proj?.name || ''} ${assignee?.name || ''} ${(t.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderDashboard(container, state, searchQuery) {
    const tasks = getFilteredTasks(state, searchQuery);
    const doneCount = tasks.filter((t) => t.status === 'Done').length;
    const blockedCount = tasks.filter((t) => t.status === 'Blocked').length;
    const completionPct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
    const totalHours = tasks.reduce((s, t) => s + (Number(t.loggedHours) || 0), 0);
    const activeProjects = state.projects.filter((p) => p.status === 'Active').length;

    const myTasks = tasks.filter((t) => t.assigneeId === state.currentUserId && t.status !== 'Done');

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="card kpi-card">
          <span class="kpi-label">Active Projects</span>
          <span class="kpi-value">${activeProjects} <span class="muted" style="font-size:14px">/ ${state.projects.length}</span></span>
          <span class="kpi-sub">Across ${state.members.length} team members</span>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Task Completion</span>
          <span class="kpi-value">${completionPct}%</span>
          <div class="progress-track"><div class="progress-fill" style="width:${completionPct}%"></div></div>
          <span class="kpi-sub">${doneCount} of ${tasks.length} tasks completed</span>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Blocked / At Risk</span>
          <span class="kpi-value" style="color:${blockedCount ? 'var(--danger)' : 'var(--success)'}">${blockedCount}</span>
          <span class="kpi-sub">${blockedCount ? 'Requires immediate unblock' : 'All workflows healthy'}</span>
        </div>
        <div class="card kpi-card">
          <span class="kpi-label">Logged Effort</span>
          <span class="kpi-value">${totalHours.toFixed(1)}h</span>
          <span class="kpi-sub">${state.timeLogs.length} timesheet entries recorded</span>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Project Health</h2>
            <button class="btn btn-outline btn-sm" data-nav="projects">View All</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px">
            ${state.projects.map((p) => {
      const pTasks = state.tasks.filter((t) => t.projectId === p.id);
      const pDone = pTasks.filter((t) => t.status === 'Done').length;
      const pct = pTasks.length ? Math.round((pDone / pTasks.length) * 100) : 0;
      const lead = PMStore.getMember(p.leadId);
      return `
                <div style="display:flex;flex-direction:column;gap:6px;padding-bottom:10px;border-bottom:1px solid var(--border)">
                  <div class="flex justify-between items-center">
                    <div class="flex items-center gap-2">
                      <span style="width:10px;height:10px;border-radius:50%;background:${UI.esc(p.color)}"></span>
                      <strong>${UI.esc(p.name)}</strong>
                      ${UI.statusBadge(p.status)}
                    </div>
                    <span class="muted">${pct}% (${pDone}/${pTasks.length})</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${UI.esc(p.color)}"></div></div>
                  <div class="flex justify-between muted">
                    <span>Lead: ${UI.esc(lead?.name || 'Unassigned')}</span>
                    <span>Due: ${UI.esc(p.dueDate)}</span>
                  </div>
                </div>
              `;
    }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">My Open Tasks (${myTasks.length})</h2>
            <button class="btn btn-outline btn-sm" data-nav="kanban">Open Board</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${myTasks.slice(0, 6).map((t) => `
              <div class="flex justify-between items-center" style="padding:8px 10px;border:1px solid var(--border);border-radius:8px;cursor:pointer" data-open-task="${UI.esc(t.id)}">
                <div>
                  <div style="font-weight:600;font-size:13px">${UI.esc(t.id)} — ${UI.esc(t.title)}</div>
                  <div class="muted">Due ${UI.esc(t.dueDate)} • ${t.loggedHours || 0}h / ${t.estimatedHours || 0}h</div>
                </div>
                <div class="flex items-center gap-2">
                  ${UI.priorityBadge(t.priority)}
                  ${UI.statusBadge(t.status)}
                </div>
              </div>
            `).join('') || '<div class="muted">You have no open tasks assigned.</div>'}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Recent Team Activity</h2>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          ${state.activities.slice(0, 8).map((a) => {
      const actor = PMStore.getMember(a.actorId);
      return `
              <div class="flex items-center justify-between" style="padding-bottom:8px;border-bottom:1px solid var(--border)">
                <div class="flex items-center gap-2">
                  ${UI.avatarHTML(actor, true)}
                  <span><strong>${UI.esc(actor?.name || 'System')}</strong> ${UI.esc(a.action)} <strong>${UI.esc(a.target)}</strong> ${UI.esc(a.detail)}</span>
                </div>
                <span class="muted">${UI.esc(a.timestamp)}</span>
              </div>
            `;
    }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.onclick = () => PMStore.setActiveView(btn.getAttribute('data-nav'));
    });
    container.querySelectorAll('[data-open-task]').forEach((el) => {
      el.onclick = () => UI.openTaskModal(el.getAttribute('data-open-task'));
    });
  }

  function renderProjects(container, state, searchQuery) {
    const q = (searchQuery || '').trim().toLowerCase();
    const projects = state.projects.filter((p) => {
      if (!q) return true;
      return `${p.key} ${p.name} ${p.description} ${p.status}`.toLowerCase().includes(q);
    });

    container.innerHTML = `
      <div class="flex justify-between items-center">
        <span class="muted">Showing ${projects.length} projects</span>
        <button class="btn btn-primary btn-sm" id="new-proj-inline">+ New Project</button>
      </div>
      <div class="grid-3">
        ${projects.map((p) => {
      const pTasks = state.tasks.filter((t) => t.projectId === p.id);
      const done = pTasks.filter((t) => t.status === 'Done').length;
      const pct = pTasks.length ? Math.round((done / pTasks.length) * 100) : 0;
      const lead = PMStore.getMember(p.leadId);
      return `
            <div class="card" style="display:flex;flex-direction:column;gap:12px;border-top:4px solid ${UI.esc(p.color)}">
              <div class="flex justify-between items-center">
                <span class="badge badge-neutral">${UI.esc(p.key)}</span>
                <div class="flex gap-2">
                  ${UI.priorityBadge(p.priority)}
                  ${UI.statusBadge(p.status)}
                </div>
              </div>
              <div>
                <h3 style="font-size:16px;font-weight:700;margin-bottom:4px">${UI.esc(p.name)}</h3>
                <p class="muted">${UI.esc(p.description)}</p>
              </div>
              <div>
                <div class="flex justify-between muted" style="margin-bottom:4px">
                  <span>Progress</span>
                  <span>${done}/${pTasks.length} tasks (${pct}%)</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${UI.esc(p.color)}"></div></div>
              </div>
              <div class="flex justify-between items-center" style="margin-top:auto;padding-top:8px;border-top:1px solid var(--border)">
                <div class="flex items-center gap-2">
                  ${UI.avatarHTML(lead, true)}
                  <span class="muted">${UI.esc(lead?.name || 'Unassigned')}</span>
                </div>
                <div class="flex gap-2">
                  <button class="btn btn-outline btn-sm" data-open-board="${UI.esc(p.id)}">Board</button>
                  <button class="btn btn-outline btn-sm" data-edit-proj="${UI.esc(p.id)}">Edit</button>
                </div>
              </div>
            </div>
          `;
    }).join('')}
      </div>
    `;

    container.querySelector('#new-proj-inline').onclick = () => UI.openProjectModal();
    container.querySelectorAll('[data-edit-proj]').forEach((btn) => {
      btn.onclick = () => UI.openProjectModal(btn.getAttribute('data-edit-proj'));
    });
    container.querySelectorAll('[data-open-board]').forEach((btn) => {
      btn.onclick = () => {
        PMStore.setSelectedProject(btn.getAttribute('data-open-board'));
        PMStore.setActiveView('kanban');
      };
    });
  }

  function renderKanban(container, state, searchQuery) {
    const columns = ['To Do', 'In Progress', 'Review', 'Blocked', 'Done'];
    const tasks = getFilteredTasks(state, searchQuery);

    container.innerHTML = `
      <div class="flex justify-between items-center flex-wrap gap-2">
        <span class="muted">Drag and drop task cards between columns to update status</span>
        <button class="btn btn-primary btn-sm" id="kanban-add-task">+ Add Task</button>
      </div>
      <div class="kanban-board">
        ${columns.map((col) => {
      const colTasks = tasks.filter((t) => t.status === col);
      return `
            <div class="kanban-col" data-col-status="${col}">
              <div class="kanban-col-header">
                <span>${col}</span>
                <span class="badge badge-neutral">${colTasks.length}</span>
              </div>
              <div class="kanban-col-list" style="display:flex;flex-direction:column;gap:10px;flex:1">
                ${colTasks.map((t) => {
        const assignee = PMStore.getMember(t.assigneeId);
        const proj = PMStore.getProject(t.projectId);
        return `
                    <div class="kanban-card" draggable="true" data-task-id="${UI.esc(t.id)}">
                      <div class="flex justify-between items-center">
                        <span class="muted" style="font-weight:700">${UI.esc(t.id)}</span>
                        ${UI.priorityBadge(t.priority)}
                      </div>
                      <div class="kanban-card-title" data-open-task="${UI.esc(t.id)}">${UI.esc(t.title)}</div>
                      <div class="flex gap-2" style="flex-wrap:wrap">
                        ${proj ? `<span class="badge badge-primary" style="font-size:10px">${UI.esc(proj.key)}</span>` : ''}
                        <span class="badge badge-neutral" style="font-size:10px">${t.storyPoints || 0} pts</span>
                      </div>
                      <div class="kanban-card-meta">
                        <span>Due ${UI.esc(t.dueDate)}</span>
                        ${UI.avatarHTML(assignee, true)}
                      </div>
                    </div>
                  `;
      }).join('')}
              </div>
            </div>
          `;
    }).join('')}
      </div>
    `;

    container.querySelector('#kanban-add-task').onclick = () => UI.openTaskModal();
    container.querySelectorAll('[data-open-task]').forEach((el) => {
      el.onclick = () => UI.openTaskModal(el.getAttribute('data-open-task'));
    });

    // Drag & Drop handlers
    let draggedTaskId = null;
    container.querySelectorAll('.kanban-card').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        draggedTaskId = card.getAttribute('data-task-id');
        e.dataTransfer.setData('text/plain', draggedTaskId);
      });
    });

    container.querySelectorAll('.kanban-col').forEach((colEl) => {
      colEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        colEl.classList.add('drag-over');
      });
      colEl.addEventListener('dragleave', () => colEl.classList.remove('drag-over'));
      colEl.addEventListener('drop', (e) => {
        e.preventDefault();
        colEl.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
        const nextStatus = colEl.getAttribute('data-col-status');
        if (id && nextStatus) {
          PMStore.updateTask(id, { status: nextStatus });
          UI.toast(`Moved ${id} to ${nextStatus}`);
        }
      });
    });
  }

  // Task List filters are view-only preferences, not database records.
  // Backend task visibility is still enforced by api/state.js.
  const taskFilters = { userId: null, scope: 'mine', assignee: 'all', status: 'all' };

  function renderTaskList(container, state, searchQuery) {
    const user = PMStore.getMember(state.currentUserId);
    const canSeeTeam = ['Admin', 'Manager', 'Member'].includes(user?.accessLevel);
    const canManageAll = ['Admin', 'Manager'].includes(user?.accessLevel);
    const canEditTasks = user?.accessLevel !== 'Viewer';
    if (taskFilters.userId !== state.currentUserId) {
      taskFilters.userId = state.currentUserId;
      taskFilters.scope = 'mine';
      taskFilters.assignee = 'all';
      taskFilters.status = 'all';
    }
    if (!canSeeTeam) taskFilters.scope = 'mine';

    const tasks = getFilteredTasks(state, searchQuery).filter(t => {
      if (taskFilters.scope === 'mine' && t.assigneeId !== state.currentUserId) return false;
      if (taskFilters.scope === 'team' && taskFilters.assignee !== 'all' &&
        t.assigneeId !== taskFilters.assignee) return false;
      if (taskFilters.status !== 'all' && t.status !== taskFilters.status) return false;
      return true;
    });
    const statuses = ['To Do', 'In Progress', 'Review', 'Blocked', 'Done'];
    const priorities = ['Low', 'Medium', 'High', 'Critical'];

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${taskFilters.scope === 'mine' ? 'My Tasks' : taskFilters.scope === 'team' ? 'Team Tasks' : 'All Tasks'} (${tasks.length})</h2>
            <p class="muted">Click any field below to edit inline — changes save automatically</p>
          </div>
          <div class="flex gap-2" style="flex-wrap:wrap">
            <label class="btn btn-outline btn-sm" style="cursor:pointer" title="Import .xlsx, .xls, or .csv">
              Import Excel/CSV
              <input type="file" id="import-tasks-excel" accept=".xlsx,.xls,.csv" class="hidden" />
            </label>
            <button class="btn btn-outline btn-sm" id="export-tasks-excel">Export Excel</button>
            <button class="btn btn-outline btn-sm" id="export-tasks-pdf">Export PDF</button>
            <button class="btn btn-outline btn-sm" id="export-tasks-csv">Export CSV</button>
            <button class="btn btn-primary btn-sm" id="list-add-task">+ New Task</button>
          </div>
        </div>
        <div class="flex gap-2" style="flex-wrap:wrap;align-items:end;padding:12px 0;margin-top:8px;border-top:1px solid var(--border)">
          <label style="display:flex;flex-direction:column;gap:5px;font-size:12px">
            Task View
            <select class="top-select" id="task-scope-filter">
              <option value="mine" ${taskFilters.scope === 'mine' ? 'selected' : ''}>My Tasks</option>
              ${canSeeTeam ? `<option value="team" ${taskFilters.scope === 'team' ? 'selected' : ''}>Team Tasks</option>
              <option value="all" ${taskFilters.scope === 'all' ? 'selected' : ''}>All Tasks</option>` : ''}
            </select>
          </label>
          ${canSeeTeam && taskFilters.scope === 'team' ? `
            <label style="display:flex;flex-direction:column;gap:5px;font-size:12px">
              Team Member
              <select class="top-select" id="task-assignee-filter">
                <option value="all">All Members</option>
                ${state.members.map(m => `<option value="${UI.esc(m.id)}" ${taskFilters.assignee === m.id ? 'selected' : ''}>${UI.esc(m.name)}</option>`).join('')}
                <option value="" ${taskFilters.assignee === '' ? 'selected' : ''}>Unassigned</option>
              </select>
            </label>` : ''}
          <label style="display:flex;flex-direction:column;gap:5px;font-size:12px">
            Status
            <select class="top-select" id="task-status-filter">
              <option value="all">All Statuses</option>
              ${statuses.map(st => `<option value="${st}" ${taskFilters.status === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </label>
          <span class="muted" style="margin-left:auto">Showing ${tasks.length} tasks</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Key</th>
                <th style="min-width:210px">Title</th>
                <th>Project</th>
                <th>Assignee</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Est. Hrs</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${tasks.map((t) => {
      return `
                  <tr class="${t.status === 'Done' ? 'task-row-done' : ''}">
                    <td>
                      <a href="#" data-open-task="${UI.esc(t.id)}" style="color:var(--primary);font-weight:700;text-decoration:none">${UI.esc(t.id)}</a>
                    </td>
                    <td>
                      <input type="text" class="inline-input" style="width:100%;font-weight:600" value="${UI.esc(t.title)}" data-inline-field="title" data-task-id="${UI.esc(t.id)}" />
                    </td>
                    <td>
                      <select class="top-select" data-inline-field="projectId" data-task-id="${UI.esc(t.id)}">
                        ${state.projects.map((p) => `<option value="${UI.esc(p.id)}" ${t.projectId === p.id ? 'selected' : ''}>${UI.esc(p.key)} — ${UI.esc(p.name)}</option>`).join('')}
                      </select>
                    </td>
                    <td>
                      <select class="top-select" data-inline-field="assigneeId" data-task-id="${UI.esc(t.id)}">
                        <option value="">Unassigned</option>
                        ${state.members.map((m) => `<option value="${UI.esc(m.id)}" ${t.assigneeId === m.id ? 'selected' : ''}>${UI.esc(m.name)}</option>`).join('')}
                      </select>
                    </td>
                    <td>
                      <select class="top-select" data-inline-field="status" data-task-id="${UI.esc(t.id)}">
                        ${statuses.map((s) => `<option value="${s}" ${t.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </td>
                    <td>
                      <select class="top-select" data-inline-field="priority" data-task-id="${UI.esc(t.id)}">
                        ${priorities.map((pr) => `<option value="${pr}" ${t.priority === pr ? 'selected' : ''}>${pr}</option>`).join('')}
                      </select>
                    </td>
                    <td>
                      <input type="date" class="inline-input" value="${UI.esc(t.startDate || '')}" data-inline-field="startDate" data-task-id="${UI.esc(t.id)}" />
                    </td>
                    <td>
                      <input type="date" class="inline-input" value="${UI.esc(t.dueDate || '')}" data-inline-field="dueDate" data-task-id="${UI.esc(t.id)}" />
                    </td>
                    <td>
                      <div class="flex items-center gap-1">
                        <input type="number" min="0.5" step="0.5" class="inline-input" style="width:64px" value="${UI.esc(t.estimatedHours ?? 0)}" data-inline-field="estimatedHours" data-task-id="${UI.esc(t.id)}" />
                        <span class="muted">(${t.loggedHours || 0}h)</span>
                      </div>
                    </td>
                    <td>
                      <div class="flex gap-2">
                        <button class="btn btn-outline btn-sm" data-open-task="${UI.esc(t.id)}" title="Open Details">Details</button>
                        <button class="btn btn-outline btn-sm" data-delete-task="${UI.esc(t.id)}" title="Delete Task" style="color:var(--danger)">✕</button>
                      </div>
                    </td>
                  </tr>
                `;
    }).join('') || '<tr><td colspan="10" class="muted">No tasks match your filter.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#task-scope-filter').onchange = e => {
      taskFilters.scope = e.target.value;
      taskFilters.assignee = 'all';
      renderTaskList(container, state, searchQuery);
    };
    const memberFilter = container.querySelector('#task-assignee-filter');
    if (memberFilter) memberFilter.onchange = e => {
      taskFilters.assignee = e.target.value;
      renderTaskList(container, state, searchQuery);
    };
    container.querySelector('#task-status-filter').onchange = e => {
      taskFilters.status = e.target.value;
      renderTaskList(container, state, searchQuery);
    };
    const addBtn = container.querySelector('#list-add-task');

    if (canManageAll) {
      addBtn.onclick = () => UI.openTaskModal();
    } else {
      addBtn.remove();
    }

    // Import is available to Admin, Manager and Member.
    if (!['Admin', 'Manager', 'Member'].includes(user?.accessLevel)) {
      container
        .querySelector('label[title="Import .xlsx, .xls, or .csv"]')
        ?.remove();
    }
    container.querySelectorAll('[data-inline-field]').forEach(el => {
      const task = state.tasks.find(t => t.id === el.getAttribute('data-task-id'));
      if (!canEditTasks || (user?.accessLevel === 'Member' && task?.assigneeId !== state.currentUserId)) {
        el.disabled = true;
        el.title = 'Only the assignee or Admin/Manager can edit this task';
      }
    });
    container.querySelectorAll('[data-open-task]').forEach((el) => {
      el.onclick = (e) => {
        e.preventDefault();
        UI.openTaskModal(el.getAttribute('data-open-task'));
      };
    });

    container.querySelectorAll('[data-inline-field]').forEach((el) => {
      el.onchange = () => {
        const id = el.getAttribute('data-task-id');
        const field = el.getAttribute('data-inline-field');
        let value = el.value;
        if (field === 'title') {
          value = value.trim();
          if (!value) {
            UI.toast('Task title cannot be empty');
            return;
          }
        }
        if (field === 'estimatedHours') {
          value = Number(value) || 0;
        }
        PMStore.updateTask(id, { [field]: value });
        UI.toast(`Updated ${id}`);
      };
    });

    container.querySelectorAll('[data-delete-task]').forEach((btn) => {
      if (!canManageAll) { btn.remove(); return; }
      btn.onclick = () => {
        const id = btn.getAttribute('data-delete-task');
        PMStore.deleteTask(id);
        UI.toast(`Deleted ${id}`);
      };
    });

    container.querySelector('#import-tasks-excel').onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = '';

      const validStatuses = ['To Do', 'In Progress', 'Review', 'Blocked', 'Done'];
      const validPriorities = ['Low', 'Medium', 'High', 'Critical'];

      const showImportErrorModal = (errors) => {
        const listHtml = errors.slice(0, 50).map((err) => `
          <li style="padding:6px 10px;border-bottom:1px solid var(--border);font-size:13px;color:var(--danger)">
            ${UI.esc(err)}
          </li>
        `).join('');
        const extra = errors.length > 50 ? `<div class="muted" style="margin-top:6px">...and ${errors.length - 50} more error(s).</div>` : '';
        UI.openModal('Excel / CSV Import Format Errors', `
          <div style="display:flex;flex-direction:column;gap:12px">
            <div style="background:rgba(239,68,68,0.1);border:1px solid var(--danger);border-radius:8px;padding:10px 12px;font-size:13px">
              <strong>Import aborted (${errors.length} formatting error${errors.length === 1 ? '' : 's'} found).</strong>
              No tasks were added or modified. Please fix the issues below and try again.
            </div>
            <ul style="list-style:none;max-height:240px;overflow-y:auto;border:1px solid var(--border);border-radius:8px;background:var(--surface-2)">
              ${listHtml}
            </ul>
            ${extra}
            <div style="font-size:12px;color:var(--text-muted);background:var(--surface-2);padding:10px;border-radius:8px;border:1px solid var(--border)">
              <strong>Expected Format:</strong><br/>
              • Required column: <code>Title</code><br/>
              • Optional columns: <code>ID</code>, <code>Project</code> (key or name), <code>Assignee</code> (name or email), <code>Status</code> (${validStatuses.join(', ')}), <code>Priority</code> (${validPriorities.join(', ')}), <code>StartDate</code> (YYYY-MM-DD), <code>EndDate</code> (YYYY-MM-DD), <code>EstimatedHours</code>, <code>LoggedHours</code>, <code>StoryPoints</code>, <code>Description</code>
            </div>
            <div class="flex justify-between" style="justify-content:flex-end">
              <button type="button" id="close-import-err-btn" class="btn btn-primary">OK</button>
            </div>
          </div>
        `, (body) => {
          body.querySelector('#close-import-err-btn').onclick = UI.closeModal;
        });
      };

      const parseExcelOrDate = (val) => {
        if (val === '' || val === null || val === undefined) return { ok: true, iso: '' };
        if (typeof val === 'number') {
          if (val < 20000 || val > 80000) return { ok: false };
          const d = new Date(Math.round((val - 25569) * 86400 * 1000));
          return isNaN(d.getTime()) ? { ok: false } : { ok: true, iso: d.toISOString().slice(0, 10) };
        }
        const str = String(val).trim();
        if (!str) return { ok: true, iso: '' };
        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
          const d = new Date(str + 'T00:00:00Z');
          return isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== str ? { ok: false } : { ok: true, iso: str };
        }
        const parsed = new Date(str);
        return isNaN(parsed.getTime()) ? { ok: false } : { ok: true, iso: parsed.toISOString().slice(0, 10) };
      };

      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          let rawRows = [];
          if (window.XLSX) {
            const wb = window.XLSX.read(evt.target.result, { type: 'array' });
            const firstSheet = wb.SheetNames[0];
            if (!firstSheet) {
              showImportErrorModal(['Workbook contains no sheets.']);
              return;
            }
            rawRows = window.XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });
          } else {
            const text = new TextDecoder().decode(evt.target.result);
            const lines = text.split(/\r?\n/).filter((l) => l.trim());
            if (lines.length < 2) {
              showImportErrorModal(['Spreadsheet is empty or missing data rows.']);
              return;
            }
            const parseCsvLine = (line) => {
              const out = [];
              let cur = '', inQ = false;
              for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
                else if (ch === '"') { inQ = !inQ; }
                else if (ch === ',' && !inQ) { out.push(cur); cur = ''; }
                else { cur += ch; }
              }
              out.push(cur);
              return out;
            };
            const headers = parseCsvLine(lines[0]);
            rawRows = lines.slice(1).map((line) => {
              const vals = parseCsvLine(line);
              const obj = {};
              headers.forEach((h, idx) => { obj[h] = vals[idx] ?? ''; });
              return obj;
            });
          }

          if (!rawRows.length) {
            showImportErrorModal(['No data rows found in the spreadsheet.']);
            return;
          }

          // Header check
          const firstNormKeys = Object.keys(rawRows[0] || {}).map((k) => k.toLowerCase().replace(/[^a-z0-9]/g, ''));
          if (!firstNormKeys.some((k) => k === 'title' || k === 'task' || k === 'name')) {
            showImportErrorModal(['Missing required "Title" column in header row.']);
            return;
          }

          const errors = [];
          const mapped = [];

          rawRows.forEach((r, idx) => {
            const rowNum = idx + 2; // 1-indexed with header row
            const norm = {};
            Object.keys(r || {}).forEach((k) => {
              norm[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = r[k];
            });

            const title = String(norm.title ?? norm.task ?? norm.name ?? '').trim();
            if (!title) {
              errors.push(`Row ${rowNum} (Title): Title is required and cannot be empty.`);
            }

            const projRaw = String(norm.project ?? norm.projectkey ?? norm.projectname ?? '').trim();
            if (projRaw) {
              const projMatch = state.projects.find(
                (p) => p.key.toLowerCase() === projRaw.toLowerCase() || p.name.toLowerCase() === projRaw.toLowerCase()
              );
              if (!projMatch) {
                errors.push(`Row ${rowNum} (Project): Unknown project "${projRaw}".`);
              }
            }

            const assigneeRaw = String(norm.assignee ?? norm.assignedto ?? norm.owner ?? '').trim();
            if (assigneeRaw && assigneeRaw.toLowerCase() !== 'unassigned') {
              const memberMatch = state.members.find(
                (m) => m.name.toLowerCase() === assigneeRaw.toLowerCase() || m.email.toLowerCase() === assigneeRaw.toLowerCase()
              );
              if (!memberMatch) {
                errors.push(`Row ${rowNum} (Assignee): Unknown team member "${assigneeRaw}".`);
              }
            }

            const statusRaw = String(norm.status ?? '').trim();
            if (statusRaw && !validStatuses.some((s) => s.toLowerCase() === statusRaw.toLowerCase())) {
              errors.push(`Row ${rowNum} (Status): Invalid status "${statusRaw}". Allowed: ${validStatuses.join(', ')}.`);
            }

            const priorityRaw = String(norm.priority ?? '').trim();
            if (priorityRaw && !validPriorities.some((p) => p.toLowerCase() === priorityRaw.toLowerCase())) {
              errors.push(`Row ${rowNum} (Priority): Invalid priority "${priorityRaw}". Allowed: ${validPriorities.join(', ')}.`);
            }

            const startParsed = parseExcelOrDate(norm.startdate ?? norm.start ?? '');
            if (!startParsed.ok) {
              errors.push(`Row ${rowNum} (StartDate): Invalid date "${norm.startdate ?? norm.start}". Use YYYY-MM-DD.`);
            }

            const endParsed = parseExcelOrDate(norm.enddate ?? norm.duedate ?? norm.end ?? '');
            if (!endParsed.ok) {
              errors.push(`Row ${rowNum} (EndDate): Invalid date "${norm.enddate ?? norm.duedate ?? norm.end}". Use YYYY-MM-DD.`);
            }

            if (startParsed.ok && endParsed.ok && startParsed.iso && endParsed.iso && startParsed.iso > endParsed.iso) {
              errors.push(`Row ${rowNum} (Dates): StartDate (${startParsed.iso}) cannot be after EndDate (${endParsed.iso}).`);
            }

            const estRaw = norm.estimatedhours ?? norm.esthrs ?? norm.hours ?? '';
            if (estRaw !== '' && (isNaN(Number(estRaw)) || Number(estRaw) < 0)) {
              errors.push(`Row ${rowNum} (EstimatedHours): Must be a non-negative number, got "${estRaw}".`);
            }

            const logRaw = norm.loggedhours ?? norm.logged ?? '';
            if (logRaw !== '' && (isNaN(Number(logRaw)) || Number(logRaw) < 0)) {
              errors.push(`Row ${rowNum} (LoggedHours): Must be a non-negative number, got "${logRaw}".`);
            }

            const ptsRaw = norm.storypoints ?? norm.points ?? '';
            if (ptsRaw !== '' && (isNaN(Number(ptsRaw)) || Number(ptsRaw) < 0)) {
              errors.push(`Row ${rowNum} (StoryPoints): Must be a non-negative number, got "${ptsRaw}".`);
            }

            mapped.push({
              id: norm.id || norm.key || norm.taskid || '',
              title,
              project: projRaw,
              status: statusRaw || 'To Do',
              priority: priorityRaw || 'Medium',
              assignee: assigneeRaw.toLowerCase() === 'unassigned' ? '' : assigneeRaw,
              startDate: startParsed.iso,
              dueDate: endParsed.iso,
              estimatedHours: estRaw === '' ? 4 : Number(estRaw),
              loggedHours: logRaw === '' ? 0 : Number(logRaw),
              storyPoints: ptsRaw === '' ? 3 : Number(ptsRaw),
              description: norm.description || norm.notes || ''
            });
          });

          if (errors.length) {
            showImportErrorModal(errors);
            return;
          }

          if (user?.accessLevel === 'Member') {
            const conflicts = mapped.filter(row => {
              const existing = state.tasks.find(
                t => t.id.toLowerCase() === String(row.id || '').trim().toLowerCase()
              );

              return existing && existing.assigneeId !== state.currentUserId;
            });

            if (conflicts.length) {
              showImportErrorModal([
                'Members cannot update tasks assigned to other employees.'
              ]);
              return;
            }

            // Member imports always belong to the signed-in Member.
            mapped.forEach(row => {
              row.assignee = user.name;
            });
          }

          const res = PMStore.importTasks(mapped);

          UI.toast(
            `Import started: ${res.created} created, ${res.updated} updated. Check MongoDB save status.`
          );
        } catch (err) {
          showImportErrorModal(['Failed to parse spreadsheet: ' + (err.message || 'Invalid or corrupted file.')]);
        }
      };
      reader.readAsArrayBuffer(file);
    };

    container.querySelector('#export-tasks-excel').onclick = () => {
      const sheetRows = tasks.map((t) => {
        const p = PMStore.getProject(t.projectId);
        const m = PMStore.getMember(t.assigneeId);
        return {
          ID: t.id,
          Title: t.title || '',
          Project: p?.name || '',
          Assignee: m?.name || 'Unassigned',
          Status: t.status,
          Priority: t.priority,
          StartDate: t.startDate || '',
          EndDate: t.dueDate || '',
          EstimatedHours: Number(t.estimatedHours) || 0,
          LoggedHours: Number(t.loggedHours) || 0,
          StoryPoints: Number(t.storyPoints) || 0,
          Description: t.description || ''
        };
      });

      if (window.XLSX) {
        const ws = window.XLSX.utils.json_to_sheet(sheetRows);
        ws['!cols'] = [
          { wch: 12 }, { wch: 36 }, { wch: 22 }, { wch: 18 },
          { wch: 14 }, { wch: 12 }, { wch: 13 }, { wch: 13 },
          { wch: 15 }, { wch: 13 }, { wch: 12 }, { wch: 36 }
        ];
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, 'Tasks');
        window.XLSX.writeFile(wb, `teamflow-tasks-${new Date().toISOString().slice(0, 10)}.xlsx`);
        UI.toast('Exported tasks to Excel (.xlsx)');
      } else {
        const headers = Object.keys(sheetRows[0] || { ID: '', Title: '', Project: '', Assignee: '', Status: '', Priority: '', StartDate: '', EndDate: '', EstimatedHours: '', LoggedHours: '' });
        const xmlRows = [
          `<Row>${headers.map((h) => `<Cell><Data ss:Type="String">${UI.esc(h)}</Data></Cell>`).join('')}</Row>`,
          ...sheetRows.map((r) => `<Row>${headers.map((h) => {
            const v = r[h];
            const type = typeof v === 'number' ? 'Number' : 'String';
            return `<Cell><Data ss:Type="${type}">${UI.esc(v)}</Data></Cell>`;
          }).join('')}</Row>`)
        ].join('');
        const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Tasks"><Table>${xmlRows}</Table></Worksheet></Workbook>`;
        const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `teamflow-tasks-${new Date().toISOString().slice(0, 10)}.xls`;
        a.click();
        URL.revokeObjectURL(url);
        UI.toast('Exported tasks to Excel (.xls)');
      }
    };

    container.querySelector('#export-tasks-pdf').onclick = () => {
      const today = new Date().toISOString().slice(0, 10);
      const projLabel = state.selectedProjectId === 'all'
        ? 'All Projects'
        : (PMStore.getProject(state.selectedProjectId)?.name || 'Filtered Project');
      const doneCount = tasks.filter((t) => t.status === 'Done').length;
      const totalEst = tasks.reduce((s, t) => s + (Number(t.estimatedHours) || 0), 0);
      const totalLogged = tasks.reduce((s, t) => s + (Number(t.loggedHours) || 0), 0);

      if (window.jspdf && window.jspdf.jsPDF) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

        doc.setFontSize(16);
        doc.setTextColor(15, 23, 42);
        doc.text('ElectrOCEAN PM — Task List Report', 40, 40);

        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text(`Project: ${projLabel}   |   Generated: ${today}   |   Tasks: ${tasks.length} (${doneCount} Done)   |   Hours: ${totalLogged.toFixed(1)}h logged / ${totalEst.toFixed(1)}h est.`, 40, 58);

        const head = [['Key', 'Title', 'Project', 'Assignee', 'Status', 'Priority', 'Start Date', 'End Date', 'Est. Hrs', 'Logged']];
        const body = tasks.map((t) => {
          const p = PMStore.getProject(t.projectId);
          const m = PMStore.getMember(t.assigneeId);
          return [
            t.id,
            t.title || '',
            p?.key || '—',
            m?.name || 'Unassigned',
            t.status,
            t.priority,
            t.startDate || '',
            t.dueDate || '',
            String(t.estimatedHours ?? 0),
            String(t.loggedHours ?? 0)
          ];
        });

        doc.autoTable({
          head,
          body,
          startY: 72,
          styles: { fontSize: 8.5, cellPadding: 5, textColor: [15, 23, 42] },
          headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
          didParseCell: (data) => {
            if (data.section === 'body') {
              const rowTask = tasks[data.row.index];
              if (rowTask && rowTask.status === 'Done') {
                data.cell.styles.fillColor = [220, 252, 231];
              }
            }
          }
        });

        doc.save(`teamflow-tasks-report-${today}.pdf`);
        UI.toast('Exported Task List Report (PDF)');
      } else {
        const win = window.open('', '_blank');
        if (!win) {
          UI.toast('Please allow pop-ups to print/save PDF');
          return;
        }
        const rowsHtml = tasks.map((t) => {
          const p = PMStore.getProject(t.projectId);
          const m = PMStore.getMember(t.assigneeId);
          return `
            <tr style="${t.status === 'Done' ? 'background:#dcfce7;' : ''}">
              <td><strong>${UI.esc(t.id)}</strong></td>
              <td>${UI.esc(t.title)}</td>
              <td>${UI.esc(p?.key || '—')}</td>
              <td>${UI.esc(m?.name || 'Unassigned')}</td>
              <td>${UI.esc(t.status)}</td>
              <td>${UI.esc(t.priority)}</td>
              <td>${UI.esc(t.startDate || '')}</td>
              <td>${UI.esc(t.dueDate || '')}</td>
              <td>${t.estimatedHours ?? 0}h</td>
              <td>${t.loggedHours ?? 0}h</td>
            </tr>
          `;
        }).join('');
        win.document.write(`
          <html><head><title>Task List Report - ${today}</title>
          <style>
            body{font-family:Arial,sans-serif;padding:24px;color:#0f172a}
            h1{font-size:18px;margin-bottom:4px}
            p{font-size:12px;color:#64748b;margin-bottom:16px}
            table{width:100%;border-collapse:collapse;font-size:11px}
            th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}
            th{background:#4f46e5;color:#fff}
          </style></head><body>
          <h1>ElectrOCEAN PM — Task List Report</h1>
          <p>Project: ${UI.esc(projLabel)} | Generated: ${today} | Tasks: ${tasks.length} (${doneCount} Done)</p>
          <table><thead><tr><th>Key</th><th>Title</th><th>Project</th><th>Assignee</th><th>Status</th><th>Priority</th><th>Start Date</th><th>End Date</th><th>Est.</th><th>Logged</th></tr></thead>
          <tbody>${rowsHtml}</tbody></table>
          <script>window.onload=function(){window.print();}</script>
          </body></html>
        `);
        win.document.close();
        UI.toast('Opened print-to-PDF report');
      }
    };

    container.querySelector('#export-tasks-csv').onclick = () => {
      const rows = [['ID', 'Title', 'Project', 'Assignee', 'Status', 'Priority', 'StartDate', 'EndDate', 'EstimatedHours', 'LoggedHours']];
      tasks.forEach((t) => {
        const p = PMStore.getProject(t.projectId);
        const m = PMStore.getMember(t.assigneeId);
        rows.push([
          t.id,
          `"${(t.title || '').replace(/"/g, '""')}"`,
          `"${(p?.name || '').replace(/"/g, '""')}"`,
          m?.name || 'Unassigned',
          t.status,
          t.priority,
          t.startDate || '',
          t.dueDate || '',
          t.estimatedHours,
          t.loggedHours
        ]);
      });
      const blob = new Blob(['\uFEFF' + rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'teamflow-tasks.csv';
      a.click();
      URL.revokeObjectURL(url);
      UI.toast('Exported tasks to CSV');
    };
  }

  window.ViewsCore = {
    renderDashboard,
    renderProjects,
    renderKanban,
    renderTaskList
  };
})();
