/* TeamFlow PM — MongoDB-backed reactive store */
(function () {
  const STORAGE_KEY = 'teamflow_pm_state_v1';
  const SESSION_KEY = 'teamflow_session_user_id';

  // Business data is loaded exclusively from MongoDB after authentication.
  const DEFAULT_STATE = {
    theme: 'light', currentUserId: '', selectedProjectId: 'all', activeView: 'dashboard',
    projects: [], members: [], tasks: [], sprints: [], timeLogs: [], activities: [], ecrs: [], ecns: []
  };
  const DATA_KEYS = ['projects', 'members', 'tasks', 'sprints', 'timeLogs', 'activities', 'ecrs', 'ecns'];
  let state = structuredClone(DEFAULT_STATE);
  let baseline = {};
  let sessionUserId = '';
  let connected = false;
  let saving = false;
  let syncTimer = null;
  let lastError = '';
  const listeners = new Set();

  function notify() { listeners.forEach(fn => fn(state)); }
  function status(connectedNow, message) {
    connected = connectedNow;
    const text = document.getElementById('db-status-text');
    const dot = document.getElementById('db-status-dot');
    if (text) text.textContent = message;
    if (dot) dot.style.background = connectedNow ? 'var(--success)' : 'var(--warning)';
  }
  function stripSecret(record) {
    const copy = { ...record };
    delete copy.passwordHash;
    delete copy.password;
    return copy;
  }
  function exportData(s) {
    return structuredClone(
      Object.fromEntries(
        DATA_KEYS.map(k => [
          k,
          (s[k] || []).map(x => stripSecret(x))
        ])
      )
    );
  }
  function collectionMap(arr) { return new Map((arr || []).map(x => [x.id, x])); }
  
function computeChanges() {
  const changes = [];
  DATA_KEYS.forEach(name => {
    const currentUser = state.members.find(
      m => m.id === sessionUserId
    );

    // Do not submit browser-generated activity logs for Members.
    if (name === 'activities' &&
        currentUser?.accessLevel === 'Member') {
      return;
    }

      const previous = collectionMap(baseline[name]);
      const next = collectionMap(state[name]);
      next.forEach((item, id) => {
        const old = previous.get(id);
        if (!old || JSON.stringify(stripSecret(item)) !== JSON.stringify(stripSecret(old))) {
          changes.push({ collection: name, action: 'upsert', id, record: item, expectedVersion: old?._version || 0 });
        }
      });
      previous.forEach((old, id) => { if (!next.has(id)) changes.push({ collection: name, action: 'delete', id, expectedVersion: old._version || 0 }); });
    });
    return changes;
  }
  async function request(url, options) {
    const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
  const error = new Error(json.error || `HTTP ${res.status}`);
  error.status = res.status;
  error.applied = json.applied || [];
  throw error;
}
    return json;
  }
  function applyRemote(data) {
    const prefs = { theme: state.theme, activeView: state.activeView, selectedProjectId: state.selectedProjectId };
    DATA_KEYS.forEach(k => state[k] = data[k] || []);
    baseline = exportData(state);
    Object.assign(state, prefs);
    if (!state.projects.some(p => p.id === state.selectedProjectId)) state.selectedProjectId = 'all';
    if (sessionUserId) state.currentUserId = sessionUserId;
    notify();
  }
  async function refreshFromDB() {
    if (saving || computeChanges().length) return;
    const { data } = await request('/api/state');
    applyRemote(data);
    status(true, 'MongoDB Connected');
  }

function acknowledgeSaved(applied, changes) {
  for (const result of applied) {
    const arr = baseline[result.collection] ||
      (baseline[result.collection] = []);

    const ix = arr.findIndex(x => x.id === result.id);

    if (result.action === 'delete') {
      if (ix !== -1) arr.splice(ix, 1);
      continue;
    }

    const sent = changes.find(x =>
      x.collection === result.collection &&
      x.id === result.id
    );

    if (!sent) continue;

    const doc = structuredClone({
      ...stripSecret(sent.record),
      _version: result.version
    });

    if (ix === -1) arr.push(doc);
    else arr[ix] = doc;

    const live = state[result.collection]
      ?.find(x => x.id === result.id);

    if (live) live._version = result.version;
  }
}

  
async function syncChanges() {
  if (saving || !sessionUserId) return;

  const changes = computeChanges();
  if (!changes.length) return;

  saving = true;
  status(false, 'Saving to MongoDB...');

  try {
    const { applied } = await request('/api/changes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes })
    });

    acknowledgeSaved(applied, changes);

    lastError = '';
    status(true, 'MongoDB Saved');

  } catch (e) {
    // A batch can save some records before another conflicts.
    acknowledgeSaved(e.applied || [], changes);

    lastError = e.message;

    if (e.status === 409) {
      const match = e.message.match(
        /Conflict on tasks\/([^\s.]+)/
      );

      if (match) {
        const taskId = match[1];

        try {
          const { data } = await request('/api/state');
          const remote = data.tasks?.find(t => t.id === taskId);
          const old = baseline.tasks?.find(t => t.id === taskId);
          const live = state.tasks.find(t => t.id === taskId);

          if (remote && old && live) {
            // Only changes made locally since the last
            // database snapshot should be preserved.
            const changed = Object.keys(live).filter(key =>
              key !== '_version' &&
              key !== '_id' &&
              JSON.stringify(live[key]) !==
              JSON.stringify(old[key])
            );

            // Do not overwrite another employee's
            // modification to the same field.
            const conflict = changed.some(key =>
              JSON.stringify(remote[key]) !==
                JSON.stringify(old[key]) &&
              JSON.stringify(remote[key]) !==
                JSON.stringify(live[key])
            );

            if (!conflict) {
              const merged = structuredClone(remote);

              for (const key of changed) {
                merged[key] = structuredClone(live[key]);
              }

              const baselineIndex =
                baseline.tasks.findIndex(t => t.id === taskId);

              const stateIndex =
                state.tasks.findIndex(t => t.id === taskId);

              baseline.tasks[baselineIndex] =
                structuredClone(remote);

              state.tasks[stateIndex] = merged;

              lastError = '';
              status(true, 'Reconciled task changes');
              notify();

              return;
            }
          }
        } catch (refreshError) {
          console.error('Conflict refresh failed:', refreshError);
        }
      }

      status(false, 'Task changed elsewhere — review required');
      window.UI?.toast(
        'Another user changed this task. Preserve your edits and reload.'
      );
    } else {
      status(false, 'Not saved: ' + e.message);
      console.error('MongoDB save failed:', e);
      window.UI?.toast('Database save failed: ' + e.message);
    }
  } finally {
    saving = false;

    if (!lastError && computeChanges().length) {
      scheduleSync();
    }
  }
}

  function scheduleSync() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncChanges, 350);
  }
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: state.theme, activeView: state.activeView, selectedProjectId: state.selectedProjectId }));
    } catch (_) { }
    if (sessionUserId && computeChanges().length) scheduleSync();
    notify();
  }
  async function initialize() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      for (const key of ['theme', 'activeView', 'selectedProjectId']) if (saved[key]) state[key] = saved[key];
    } catch (_) { }
    try {
      const session = await request('/api/session');
      sessionUserId = session.member.id;
      state.currentUserId = sessionUserId;
      const { data } = await request('/api/state');
      applyRemote(data);
      status(true, 'MongoDB Connected');
    } catch (e) {
      sessionUserId = '';
      status(false, 'Sign in for MongoDB');
    }
    notify();
    setInterval(() => { if (sessionUserId && !saving && !computeChanges().length) refreshFromDB().catch(e => status(false, 'Sync error')); }, 15000);
  }

  function uid(prefix) {
    return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function nowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function logActivity(actorId, action, target, detail) {
    state.activities.unshift({
      id: uid('act'),
      actorId: actorId || state.currentUserId,
      action,
      target,
      detail,
      timestamp: nowStamp()
    });
    // if (state.activities.length > 60) state.activities.length = 60;
  }

  window.PMStore = {
    getState: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setTheme: (theme) => {
      state.theme = theme;
      saveState();
    },
    setActiveView: (view) => {
      state.activeView = view;
      saveState();
    },
    setSelectedProject: (projectId) => {
      state.selectedProjectId = projectId;
      saveState();
    },
    setCurrentUser: (userId) => {
      state.currentUserId = userId;
      saveState();
    },
    getSessionUserId: () => sessionUserId,
    initialize,
    authenticate: async (username, password) => {
      try {
        const { member } = await request('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
        sessionUserId = member.id;
        state.currentUserId = member.id;
        const { data } = await request('/api/state');
        applyRemote(data);
        status(true, 'MongoDB Connected');
        return { ok: true, member };
      } catch (e) { return { ok: false, error: e.message }; }
    },
    logout: async () => {
      try { await request('/api/logout', { method: 'POST' }); } catch (e) { console.error(e); }
      sessionUserId = '';
      DATA_KEYS.forEach(k => state[k] = []);
      baseline = exportData(state);
      notify();
      status(false, 'Signed out');
    },
    getMember: (id) => state.members.find((m) => m.id === id) || null,
    getProject: (id) => state.projects.find((p) => p.id === id) || null,
    getTask: (id) => state.tasks.find((t) => t.id === id) || null,

    addProject: (proj) => {
      const id = uid('prj');
      const key = (proj.key || proj.name.slice(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'PRJ';
      const newProj = {
        id,
        key,
        name: proj.name,
        description: proj.description || '',
        status: proj.status || 'Active',
        priority: proj.priority || 'Medium',
        leadId: proj.leadId || state.currentUserId,
        startDate: proj.startDate || todayISO(),
        dueDate: proj.dueDate || todayISO(),
        color: proj.color || '#4f46e5',
        tags: proj.tags || []
      };
      state.projects.push(newProj);
      logActivity(state.currentUserId, 'created project', newProj.key, newProj.name);
      saveState();
      return newProj;
    },
    updateProject: (id, patch) => {
      const idx = state.projects.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      state.projects[idx] = { ...state.projects[idx], ...patch };
      logActivity(state.currentUserId, 'updated project', state.projects[idx].key, state.projects[idx].name);
      saveState();
      return state.projects[idx];
    },
    deleteProject: (id) => {
      const proj = state.projects.find((p) => p.id === id);
      if (!proj) return;
      state.projects = state.projects.filter((p) => p.id !== id);
      state.tasks = state.tasks.filter((t) => t.projectId !== id);
      state.sprints = state.sprints.filter((s) => s.projectId !== id);
      if (state.selectedProjectId === id) state.selectedProjectId = 'all';
      logActivity(state.currentUserId, 'deleted project', proj.key, proj.name);
      saveState();
    },

    addTask: (task) => {
      const proj = state.projects.find((p) => p.id === task.projectId) || state.projects[0];
      const prefix = proj ? proj.key : 'TSK';
      const existingNums = state.tasks
        .filter((t) => t.id.startsWith(prefix + '-'))
        .map((t) => parseInt(t.id.split('-')[1], 10) || 100);
      const nextNum = existingNums.length ? Math.max(...existingNums) + 1 : 101;
      const newTask = {
        id: `${prefix}-${nextNum}`,
        projectId: proj ? proj.id : '',
        sprintId: task.sprintId || null,
        title: task.title,
        description: task.description || '',
        status: task.status || 'To Do',
        priority: task.priority || 'Medium',
        assigneeId: task.assigneeId || '',
        reporterId: state.currentUserId,
        startDate: task.startDate || todayISO(),
        dueDate: task.dueDate || todayISO(),
        estimatedHours: Number(task.estimatedHours) || 4,
        loggedHours: Number(task.loggedHours) || 0,
        storyPoints: Number(task.storyPoints) || 3,
        tags: task.tags || [],
        subtasks: task.subtasks || [],
        comments: []
      };
      state.tasks.unshift(newTask);
      logActivity(state.currentUserId, 'created task', newTask.id, newTask.title);
      saveState();
      return newTask;
    },
    updateTask: (id, patch) => {
      const idx = state.tasks.findIndex((t) => t.id === id);
      if (idx === -1) return null;
      const prev = state.tasks[idx];
      state.tasks[idx] = { ...prev, ...patch };
      if (patch.status && patch.status !== prev.status) {
        logActivity(state.currentUserId, 'moved', id, `from ${prev.status} to ${patch.status}`);
      } else {
        logActivity(state.currentUserId, 'updated', id, state.tasks[idx].title);
      }
      saveState();
      return state.tasks[idx];
    },
    deleteTask: (id) => {
      const task = state.tasks.find((t) => t.id === id);
      if (!task) return;
      state.tasks = state.tasks.filter((t) => t.id !== id);
      state.timeLogs = state.timeLogs.filter((l) => l.taskId !== id);
      logActivity(state.currentUserId, 'deleted', id, task.title);
      saveState();
    },
    addComment: (taskId, text) => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task || !text.trim()) return;
      if (!Array.isArray(task.comments)) task.comments = [];
      task.comments.push({
        id: uid('cmt'),
        authorId: state.currentUserId,
        text: text.trim(),
        createdAt: nowStamp()
      });
      logActivity(state.currentUserId, 'commented on', taskId, text.trim().slice(0, 50));
      saveState();
    },

    addMember: (member) => {
      const colors = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
      const newMember = {
        id: uid('usr'),
        username: (member.username || member.name.split(/\s+/)[0]).toLowerCase().replace(/[^a-z0-9_]/g, ''),
        password: member.password || '',
        name: member.name,
        email: member.email,
        role: member.role || 'Team Member',
        department: member.department || 'Engineering',
        accessLevel: member.accessLevel || 'Member',
        capacityHoursPerWeek: Number(member.capacityHoursPerWeek) || 40,
        hourlyRate: Number(member.hourlyRate) || 75,
        status: member.status || 'Online',
        skills: member.skills || [],
        avatarColor: member.avatarColor || colors[state.members.length % colors.length],
        joinedAt: todayISO()
      };
      state.members.push(newMember);
      logActivity(state.currentUserId, 'added member', newMember.name, `${newMember.role} (${newMember.department})`);
      saveState();
      return newMember;
    },
    updateMember: (id, patch) => {
      const idx = state.members.findIndex((m) => m.id === id);
      if (idx === -1) return null;
      if (!patch.password) delete patch.password;
      state.members[idx] = { ...state.members[idx], ...patch };
      logActivity(state.currentUserId, 'updated member', state.members[idx].name, state.members[idx].role);
      saveState();
      return state.members[idx];
    },
    removeMember: (id) => {
      if (state.members.length <= 1) return false;
      const member = state.members.find((m) => m.id === id);
      state.members = state.members.filter((m) => m.id !== id);
      state.tasks.forEach((t) => {
        if (t.assigneeId === id) t.assigneeId = '';
      });
      if (state.currentUserId === id) state.currentUserId = state.members[0].id;
      if (member) logActivity(state.currentUserId, 'removed member', member.name, '');
      saveState();
      return true;
    },

    addTimeLog: (entry) => {
      const hours = Number(entry.hours);
      if (!hours || hours <= 0) return null;
      const log = {
        id: uid('tl'),
        taskId: entry.taskId,
        memberId: entry.memberId || state.currentUserId,
        date: entry.date || todayISO(),
        hours,
        note: entry.note || ''
      };
      state.timeLogs.unshift(log);
      const task = state.tasks.find((t) => t.id === entry.taskId);
      if (task) {
        task.loggedHours = Math.round(((Number(task.loggedHours) || 0) + hours) * 10) / 10;
      }
      logActivity(log.memberId, 'logged', `${hours}h on ${entry.taskId}`, entry.note || 'Work logged');
      saveState();
      return log;
    },

    addSprint: (sprint) => {
      const s = {
        id: uid('spr'),
        projectId: sprint.projectId,
        name: sprint.name,
        goal: sprint.goal || '',
        startDate: sprint.startDate || todayISO(),
        endDate: sprint.endDate || todayISO(),
        status: sprint.status || 'Planned'
      };
      state.sprints.push(s);
      logActivity(state.currentUserId, 'created sprint', s.name, s.goal);
      saveState();
      return s;
    },

    addECR: (ecr) => {
      const nums = (state.ecrs || []).map((e) => parseInt(e.id.split('-')[1], 10) || 100);
      const nextNum = nums.length ? Math.max(...nums) + 1 : 101;
      const item = {
        id: `ECR-${nextNum}`,
        projectId: ecr.projectId || state.projects[0]?.id || '',
        title: ecr.title,
        reason: ecr.reason || '',
        impact: ecr.impact || '',
        priority: ecr.priority || 'Medium',
        status: ecr.status || 'Draft',
        requesterId: ecr.requesterId || state.currentUserId,
        reviewerId: ecr.reviewerId || '',
        targetDate: ecr.targetDate || todayISO(),
        createdAt: todayISO()
      };
      state.ecrs.unshift(item);
      logActivity(state.currentUserId, 'created ECR', item.id, item.title);
      saveState();
      return item;
    },
    updateECR: (id, patch) => {
      const idx = state.ecrs.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      state.ecrs[idx] = { ...state.ecrs[idx], ...patch };
      logActivity(state.currentUserId, 'updated ECR', id, patch.status ? `status → ${patch.status}` : state.ecrs[idx].title);
      saveState();
      return state.ecrs[idx];
    },
    deleteECR: (id) => {
      const item = state.ecrs.find((e) => e.id === id);
      if (!item) return;
      state.ecrs = state.ecrs.filter((e) => e.id !== id);
      logActivity(state.currentUserId, 'deleted ECR', id, item.title);
      saveState();
    },

    addECN: (ecn) => {
      const nums = (state.ecns || []).map((e) => parseInt(e.id.split('-')[1], 10) || 200);
      const nextNum = nums.length ? Math.max(...nums) + 1 : 201;
      const item = {
        id: `ECN-${nextNum}`,
        projectId: ecn.projectId || state.projects[0]?.id || '',
        linkedEcrId: ecn.linkedEcrId || '',
        title: ecn.title,
        affectedItems: ecn.affectedItems || '',
        changeSummary: ecn.changeSummary || '',
        status: ecn.status || 'Open',
        priority: ecn.priority || 'Medium',
        ownerId: ecn.ownerId || state.currentUserId,
        approverId: ecn.approverId || '',
        effectiveDate: ecn.effectiveDate || todayISO(),
        createdAt: todayISO()
      };
      state.ecns.unshift(item);
      logActivity(state.currentUserId, 'created ECN', item.id, item.title);
      saveState();
      return item;
    },
    updateECN: (id, patch) => {
      const idx = state.ecns.findIndex((e) => e.id === id);
      if (idx === -1) return null;
      state.ecns[idx] = { ...state.ecns[idx], ...patch };
      logActivity(state.currentUserId, 'updated ECN', id, patch.status ? `status → ${patch.status}` : state.ecns[idx].title);
      saveState();
      return state.ecns[idx];
    },
    deleteECN: (id) => {
      const item = state.ecns.find((e) => e.id === id);
      if (!item) return;
      state.ecns = state.ecns.filter((e) => e.id !== id);
      logActivity(state.currentUserId, 'deleted ECN', id, item.title);
      saveState();
    },
    convertECRToECN: (ecrId) => {
      const ecr = state.ecrs.find((e) => e.id === ecrId);
      if (!ecr) return null;
      const ecn = window.PMStore.addECN({
        projectId: ecr.projectId,
        linkedEcrId: ecr.id,
        title: ecr.title,
        affectedItems: '',
        changeSummary: `${ecr.reason}\nImpact: ${ecr.impact}`.trim(),
        status: 'Open',
        priority: ecr.priority,
        ownerId: ecr.reviewerId || state.currentUserId,
        approverId: ecr.reviewerId || '',
        effectiveDate: ecr.targetDate
      });
      return ecn;
    },

    exportJSON: () => JSON.stringify(state, null, 2),
    importTasks: (rows) => {
      const validStatuses = ['To Do', 'In Progress', 'Review', 'Blocked', 'Done'];
      const validPriorities = ['Low', 'Medium', 'High', 'Critical'];
      let created = 0;
      let updated = 0;

      function normalizeDate(val) {
        if (!val) return todayISO();
        if (typeof val === 'number') {
          const d = new Date(Math.round((val - 25569) * 86400 * 1000));
          return isNaN(d.getTime()) ? todayISO() : d.toISOString().slice(0, 10);
        }
        const str = String(val).trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
        const parsed = new Date(str);
        return isNaN(parsed.getTime()) ? todayISO() : parsed.toISOString().slice(0, 10);
      }

      rows.forEach((raw) => {
        const title = String(raw.title || '').trim();
        if (!title) return;

        const projQuery = String(raw.project || '').trim().toLowerCase();
        const proj = state.projects.find(
          (p) => p.key.toLowerCase() === projQuery || p.name.toLowerCase() === projQuery
        ) || (state.selectedProjectId !== 'all' ? state.projects.find((p) => p.id === state.selectedProjectId) : null) || state.projects[0];

        const assigneeQuery = String(raw.assignee || '').trim().toLowerCase();
        const member = state.members.find(
          (m) => m.name.toLowerCase() === assigneeQuery || m.email.toLowerCase() === assigneeQuery
        );

        const status = validStatuses.find((s) => s.toLowerCase() === String(raw.status || '').trim().toLowerCase()) || 'To Do';
        const priority = validPriorities.find((p) => p.toLowerCase() === String(raw.priority || '').trim().toLowerCase()) || 'Medium';

        const existingIdx = raw.id ? state.tasks.findIndex((t) => t.id.toLowerCase() === String(raw.id).trim().toLowerCase()) : -1;
        const patch = {
          projectId: proj ? proj.id : '',
          title,
          description: String(raw.description || '').trim(),
          status,
          priority,
          assigneeId: member ? member.id : '',
          startDate: normalizeDate(raw.startDate),
          dueDate: normalizeDate(raw.dueDate),
          estimatedHours: Number(raw.estimatedHours) || 4,
          loggedHours: Number(raw.loggedHours) || 0,
          storyPoints: Number(raw.storyPoints) || 3
        };

        if (existingIdx !== -1) {
          state.tasks[existingIdx] = { ...state.tasks[existingIdx], ...patch };
          updated++;
        } else {
          const prefix = proj ? proj.key : 'TSK';
          const existingNums = state.tasks
            .filter((t) => t.id.startsWith(prefix + '-'))
            .map((t) => parseInt(t.id.split('-')[1], 10) || 100);
          const nextNum = existingNums.length ? Math.max(...existingNums) + 1 : 101;
          const rawId = String(raw.id || '').trim();
          const newId = rawId && !state.tasks.some((t) => t.id === rawId) ? rawId : `${prefix}-${nextNum}`;
          state.tasks.unshift({
            id: newId,
            sprintId: null,
            reporterId: state.currentUserId,
            tags: [],
            subtasks: [],
            comments: [],
            ...patch
          });
          created++;
        }
      });

      if (created || updated) {
        logActivity(state.currentUserId, 'imported tasks', `${created} created`, `${updated} updated from spreadsheet`);
        saveState();
      }
      return { created, updated };
    },
    importJSON: (jsonStr) => {
      throw new Error('Bulk workspace restore disabled for MongoDB safety. Use the migration script for initial data.');
      const parsed = JSON.parse(jsonStr);
      if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.members)) {
        throw new Error('Invalid TeamFlow backup file.');
      }
      state = parsed;
      saveState();
    },
    resetDemo: () => { throw new Error('Demo reset disabled to protect shared MongoDB data.'); }
  };
})();
