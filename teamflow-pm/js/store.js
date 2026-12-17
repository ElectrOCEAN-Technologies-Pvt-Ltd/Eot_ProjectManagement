/* TeamFlow PM — Reactive LocalStorage Data Store */
(function () {
  const STORAGE_KEY = 'teamflow_pm_state_v1';
  const SESSION_KEY = 'teamflow_session_user_id';

  function ensureMemberCredentials(members) {
    (members || []).forEach((m, idx) => {
      if (!m.username) {
        const base = (m.name || m.email || `user${idx + 1}`).split(/[\s@]+/)[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
        m.username = base || `user${idx + 1}`;
      }
      if (!m.password) {
        m.password = 'password123';
      }
    });
  }

  const DEFAULT_STATE = {
    theme: 'light',
    currentUserId: 'usr-1',
    selectedProjectId: 'all',
    activeView: 'dashboard',
    projects: [
      {
        id: 'prj-1',
        key: 'CORE',
        name: 'Core Platform v3.0',
        description: 'Next-gen API gateway, authentication, and multi-tenant workspace engine.',
        status: 'Active',
        priority: 'High',
        leadId: 'usr-1',
        startDate: '2026-11-15',
        dueDate: '2027-01-30',
        color: '#4f46e5',
        tags: ['Backend', 'Architecture', 'Q1-Goal']
      },
      {
        id: 'prj-2',
        key: 'MOB',
        name: 'Mobile App Redesign',
        description: 'iOS & Android unified design system, offline sync, and push notification center.',
        status: 'Active',
        priority: 'Critical',
        leadId: 'usr-2',
        startDate: '2026-12-01',
        dueDate: '2027-02-15',
        color: '#0ea5e9',
        tags: ['Mobile', 'UI/UX', 'React Native']
      },
      {
        id: 'prj-3',
        key: 'DATA',
        name: 'Analytics & BI Pipeline',
        description: 'Real-time event streaming, executive KPI dashboards, and automated CSV/PDF exports.',
        status: 'Planning',
        priority: 'Medium',
        leadId: 'usr-4',
        startDate: '2026-12-10',
        dueDate: '2027-03-10',
        color: '#10b981',
        tags: ['Data', 'ETL', 'Reporting']
      },
      {
        id: 'prj-4',
        key: 'SEC',
        name: 'SOC2 Compliance & Audit',
        description: 'Security controls, audit logging, SSO/SAML hardening, and penetration testing.',
        status: 'On Hold',
        priority: 'High',
        leadId: 'usr-5',
        startDate: '2026-11-01',
        dueDate: '2027-01-20',
        color: '#f59e0b',
        tags: ['Security', 'Compliance']
      }
    ],
    members: [
      {
        id: 'usr-1',
        username: 'aarav',
        password: 'password123',
        name: 'Aarav Deshmukh',
        email: 'aarav@teamflow.io',
        role: 'Engineering Manager',
        department: 'Engineering',
        accessLevel: 'Admin',
        capacityHoursPerWeek: 40,
        hourlyRate: 95,
        status: 'Online',
        skills: ['Architecture', 'Node.js', 'System Design', 'Agile'],
        avatarColor: '#4f46e5',
        joinedAt: '2024-03-12'
      },
      {
        id: 'usr-2',
        username: 'meera',
        password: 'password123',
        name: 'Meera Nair',
        email: 'meera@teamflow.io',
        role: 'Lead Product Designer',
        department: 'Design',
        accessLevel: 'Manager',
        capacityHoursPerWeek: 40,
        hourlyRate: 85,
        status: 'Online',
        skills: ['Figma', 'Design Systems', 'UX Research', 'Prototyping'],
        avatarColor: '#0ea5e9',
        joinedAt: '2024-06-01'
      },
      {
        id: 'usr-3',
        username: 'rohan',
        password: 'password123',
        name: 'Rohan Kulkarni',
        email: 'rohan@teamflow.io',
        role: 'Senior Frontend Engineer',
        department: 'Engineering',
        accessLevel: 'Member',
        capacityHoursPerWeek: 40,
        hourlyRate: 80,
        status: 'Busy',
        skills: ['TypeScript', 'React', 'CSS', 'Performance'],
        avatarColor: '#8b5cf6',
        joinedAt: '2024-09-18'
      },
      {
        id: 'usr-4',
        username: 'priya',
        password: 'password123',
        name: 'Priya Sharma',
        email: 'priya@teamflow.io',
        role: 'Data & BI Lead',
        department: 'Data',
        accessLevel: 'Manager',
        capacityHoursPerWeek: 36,
        hourlyRate: 90,
        status: 'Online',
        skills: ['SQL', 'Python', 'Kafka', 'Analytics'],
        avatarColor: '#10b981',
        joinedAt: '2025-01-10'
      },
      {
        id: 'usr-5',
        username: 'kabir',
        password: 'password123',
        name: 'Kabir Verma',
        email: 'kabir@teamflow.io',
        role: 'DevOps & Security Engineer',
        department: 'Infrastructure',
        accessLevel: 'Member',
        capacityHoursPerWeek: 40,
        hourlyRate: 88,
        status: 'Away',
        skills: ['AWS', 'Kubernetes', 'Terraform', 'SOC2'],
        avatarColor: '#f59e0b',
        joinedAt: '2025-04-22'
      },
      {
        id: 'usr-6',
        username: 'ananya',
        password: 'password123',
        name: 'Ananya Iyer',
        email: 'ananya@teamflow.io',
        role: 'QA & Release Lead',
        department: 'Quality',
        accessLevel: 'Member',
        capacityHoursPerWeek: 35,
        hourlyRate: 72,
        status: 'Online',
        skills: ['Playwright', 'CI/CD', 'Test Automation', 'API Testing'],
        avatarColor: '#ec4899',
        joinedAt: '2025-07-05'
      }
    ],
    sprints: [
      {
        id: 'spr-1',
        projectId: 'prj-1',
        name: 'Sprint 14 — Auth & Tenant Isolation',
        goal: 'Complete OAuth2 PKCE flow and row-level tenant isolation.',
        startDate: '2026-12-07',
        endDate: '2026-12-21',
        status: 'Active'
      },
      {
        id: 'spr-2',
        projectId: 'prj-2',
        name: 'Sprint 8 — Mobile Design Tokens',
        goal: 'Ship unified dark/light tokens and navigation shell.',
        startDate: '2026-12-14',
        endDate: '2026-12-28',
        status: 'Active'
      }
    ],
    tasks: [
      {
        id: 'CORE-101',
        projectId: 'prj-1',
        sprintId: 'spr-1',
        title: 'Implement OAuth2 PKCE & Refresh Token Rotation',
        description: 'Add secure token rotation with reuse detection and Redis session revocation.',
        status: 'In Progress',
        priority: 'Critical',
        assigneeId: 'usr-1',
        reporterId: 'usr-1',
        startDate: '2026-12-08',
        dueDate: '2026-12-18',
        estimatedHours: 16,
        loggedHours: 11,
        storyPoints: 8,
        tags: ['Auth', 'Security'],
        subtasks: [
          { id: 'st-1', title: 'Token rotation endpoint', done: true },
          { id: 'st-2', title: 'Reuse detection & revoke family', done: true },
          { id: 'st-3', title: 'Integration test suite', done: false }
        ],
        comments: [
          { id: 'c-1', authorId: 'usr-5', text: 'Make sure refresh cookie uses SameSite=Lax.', createdAt: '2026-12-14 11:20' }
        ]
      },
      {
        id: 'CORE-102',
        projectId: 'prj-1',
        sprintId: 'spr-1',
        title: 'Multi-tenant RBAC Policy Middleware',
        description: 'Enforce role-based permissions per workspace and project scope.',
        status: 'Review',
        priority: 'High',
        assigneeId: 'usr-3',
        reporterId: 'usr-1',
        startDate: '2026-12-09',
        dueDate: '2026-12-17',
        estimatedHours: 12,
        loggedHours: 10,
        storyPoints: 5,
        tags: ['RBAC', 'API'],
        subtasks: [
          { id: 'st-4', title: 'Policy evaluator', done: true },
          { id: 'st-5', title: 'Unit tests for Admin/Member/Viewer', done: true }
        ],
        comments: []
      },
      {
        id: 'CORE-103',
        projectId: 'prj-1',
        sprintId: 'spr-1',
        title: 'Rate Limiter & API Gateway Telemetry',
        description: 'Per-tenant sliding window rate limiting with Prometheus metrics.',
        status: 'To Do',
        priority: 'Medium',
        assigneeId: 'usr-5',
        reporterId: 'usr-1',
        startDate: '2026-12-15',
        dueDate: '2026-12-22',
        estimatedHours: 10,
        loggedHours: 0,
        storyPoints: 5,
        tags: ['Gateway', 'Observability'],
        subtasks: [],
        comments: []
      },
      {
        id: 'CORE-104',
        projectId: 'prj-1',
        sprintId: 'spr-1',
        title: 'Database Migration v3.0 Schema',
        description: 'Zero-downtime migration scripts for workspace_members and audit_events.',
        status: 'Done',
        priority: 'High',
        assigneeId: 'usr-4',
        reporterId: 'usr-1',
        startDate: '2026-12-04',
        dueDate: '2026-12-12',
        estimatedHours: 8,
        loggedHours: 7.5,
        storyPoints: 3,
        tags: ['Database'],
        subtasks: [
          { id: 'st-6', title: 'Write up/down migrations', done: true },
          { id: 'st-7', title: 'Verify staging rollback', done: true }
        ],
        comments: []
      },
      {
        id: 'MOB-201',
        projectId: 'prj-2',
        sprintId: 'spr-2',
        title: 'Design System Component Kit in Figma',
        description: 'Finalize buttons, cards, bottom sheets, and typography scale.',
        status: 'Done',
        priority: 'High',
        assigneeId: 'usr-2',
        reporterId: 'usr-2',
        startDate: '2026-12-03',
        dueDate: '2026-12-13',
        estimatedHours: 14,
        loggedHours: 13,
        storyPoints: 5,
        tags: ['Design', 'Figma'],
        subtasks: [],
        comments: []
      },
      {
        id: 'MOB-202',
        projectId: 'prj-2',
        sprintId: 'spr-2',
        title: 'Offline Task Queue & Conflict Resolution',
        description: 'Persist mutations locally when offline and reconcile with server timestamps.',
        status: 'In Progress',
        priority: 'Critical',
        assigneeId: 'usr-3',
        reporterId: 'usr-2',
        startDate: '2026-12-11',
        dueDate: '2026-12-20',
        estimatedHours: 18,
        loggedHours: 9,
        storyPoints: 8,
        tags: ['Mobile', 'Sync'],
        subtasks: [
          { id: 'st-8', title: 'IndexedDB queue adapter', done: true },
          { id: 'st-9', title: 'Last-write-wins merge resolver', done: false }
        ],
        comments: []
      },
      {
        id: 'MOB-203',
        projectId: 'prj-2',
        sprintId: 'spr-2',
        title: 'E2E Smoke Tests for Mobile Checkout & Tasks',
        description: 'Automated Playwright/Detox test coverage for core mobile flows.',
        status: 'To Do',
        priority: 'Medium',
        assigneeId: 'usr-6',
        reporterId: 'usr-2',
        startDate: '2026-12-16',
        dueDate: '2026-12-26',
        estimatedHours: 12,
        loggedHours: 2,
        storyPoints: 5,
        tags: ['QA', 'Automation'],
        subtasks: [],
        comments: []
      },
      {
        id: 'DATA-301',
        projectId: 'prj-3',
        sprintId: null,
        title: 'Executive KPI Warehouse Schema',
        description: 'Star schema for velocity, cycle time, burn rate, and team utilization.',
        status: 'In Progress',
        priority: 'High',
        assigneeId: 'usr-4',
        reporterId: 'usr-4',
        startDate: '2026-12-12',
        dueDate: '2026-12-24',
        estimatedHours: 16,
        loggedHours: 6,
        storyPoints: 8,
        tags: ['SQL', 'Warehouse'],
        subtasks: [],
        comments: []
      },
      {
        id: 'SEC-401',
        projectId: 'prj-4',
        sprintId: null,
        title: 'SAML 2.0 Enterprise SSO Integration',
        description: 'Support Okta and Azure AD identity providers with JIT provisioning.',
        status: 'Blocked',
        priority: 'High',
        assigneeId: 'usr-5',
        reporterId: 'usr-1',
        startDate: '2026-12-05',
        dueDate: '2026-12-19',
        estimatedHours: 14,
        loggedHours: 4,
        storyPoints: 8,
        tags: ['SSO', 'Enterprise'],
        subtasks: [],
        comments: [
          { id: 'c-2', authorId: 'usr-5', text: 'Waiting on sandbox IdP metadata from security vendor.', createdAt: '2026-12-15 16:40' }
        ]
      }
    ],
    timeLogs: [
      { id: 'tl-1', taskId: 'CORE-101', memberId: 'usr-1', date: '2026-12-15', hours: 4.5, note: 'Implemented refresh token rotation & reuse detection' },
      { id: 'tl-2', taskId: 'CORE-102', memberId: 'usr-3', date: '2026-12-15', hours: 3.5, note: 'Added RBAC middleware unit tests' },
      { id: 'tl-3', taskId: 'MOB-202', memberId: 'usr-3', date: '2026-12-14', hours: 4.0, note: 'Built offline mutation queue' },
      { id: 'tl-4', taskId: 'DATA-301', memberId: 'usr-4', date: '2026-12-15', hours: 3.0, note: 'Modeled velocity & burn-rate fact tables' },
      { id: 'tl-5', taskId: 'MOB-203', memberId: 'usr-6', date: '2026-12-15', hours: 2.0, note: 'Drafted test plan and fixtures' }
    ],
    activities: [
      { id: 'act-1', actorId: 'usr-3', action: 'moved', target: 'CORE-102', detail: 'to Review', timestamp: '2026-12-16 09:45' },
      { id: 'act-2', actorId: 'usr-5', action: 'flagged', target: 'SEC-401', detail: 'as Blocked (waiting on IdP metadata)', timestamp: '2026-12-15 16:42' },
      { id: 'act-3', actorId: 'usr-1', action: 'logged', target: 'CORE-101', detail: '4.5h on OAuth2 PKCE', timestamp: '2026-12-15 15:10' },
      { id: 'act-4', actorId: 'usr-2', action: 'completed', target: 'MOB-201', detail: 'Design System Component Kit', timestamp: '2026-12-13 18:00' }
    ],
    ecrs: [
      {
        id: 'ECR-101',
        projectId: 'prj-1',
        title: 'Switch JWT Signing from HS256 to RS256 Asymmetric Keys',
        reason: 'Enterprise tenants require public-key verification without sharing signing secrets.',
        impact: 'Medium — Requires JWKS endpoint and key rotation job (+12h dev effort).',
        priority: 'High',
        status: 'Approved',
        requesterId: 'usr-5',
        reviewerId: 'usr-1',
        targetDate: '2026-12-22',
        createdAt: '2026-12-11'
      },
      {
        id: 'ECR-102',
        projectId: 'prj-2',
        title: 'Add Biometric FaceID/TouchID Unlock for Offline Mode',
        reason: 'Field technicians requested faster re-authentication in low-connectivity zones.',
        impact: 'Low — Uses native secure enclave wrapper (+8h mobile effort).',
        priority: 'Medium',
        status: 'Under Review',
        requesterId: 'usr-2',
        reviewerId: 'usr-1',
        targetDate: '2026-12-28',
        createdAt: '2026-12-14'
      }
    ],
    ecns: [
      {
        id: 'ECN-201',
        projectId: 'prj-1',
        linkedEcrId: 'ECR-101',
        title: 'Deploy JWKS Endpoint & RS256 Token Issuer v3.1',
        affectedItems: 'Auth Service, API Gateway, Tenant SDK v3',
        changeSummary: 'Roll out RS256 token signing with 30-day overlapping JWKS public key rotation.',
        status: 'In Implementation',
        priority: 'High',
        ownerId: 'usr-1',
        approverId: 'usr-5',
        effectiveDate: '2026-12-23',
        createdAt: '2026-12-12'
      }
    ]
  };

  let state = loadState();
  const listeners = new Set();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.projects) && Array.isArray(parsed.tasks)) {
          if (!Array.isArray(parsed.ecrs)) parsed.ecrs = structuredClone(DEFAULT_STATE.ecrs);
          if (!Array.isArray(parsed.ecns)) parsed.ecns = structuredClone(DEFAULT_STATE.ecns);
          ensureMemberCredentials(parsed.members);
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load state, using defaults:', e);
    }
    return structuredClone(DEFAULT_STATE);
  }

  let dbConnected = false;
  let syncTimer = null;

  function setDbStatus(connected, label) {
    dbConnected = connected;
    const textEl = document.getElementById('db-status-text');
    const dotEl = document.getElementById('db-status-dot');
    if (textEl) textEl.textContent = label;
    if (dotEl) dotEl.style.background = connected ? 'var(--success)' : 'var(--warning)';
  }

  async function pushStateToServer() {
    if (!window.location.protocol.startsWith('http')) return;
    try {
      const res = await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state)
      });
      if (res.ok) {
        setDbStatus(true, 'DB Saved (Disk)');
      } else {
        setDbStatus(false, 'DB Sync Error');
      }
    } catch (e) {
      setDbStatus(false, 'LocalStore Only');
    }
  }

  function scheduleServerSync() {
    if (!window.location.protocol.startsWith('http')) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(pushStateToServer, 200);
  }

  async function initServerDB() {
    if (!window.location.protocol.startsWith('http')) {
      setDbStatus(false, 'LocalStore Only');
      return;
    }
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data && data.empty) {
        await pushStateToServer();
      } else if (data && Array.isArray(data.projects) && Array.isArray(data.tasks)) {
        if (!Array.isArray(data.ecrs)) data.ecrs = structuredClone(DEFAULT_STATE.ecrs);
        if (!Array.isArray(data.ecns)) data.ecns = structuredClone(DEFAULT_STATE.ecns);
        ensureMemberCredentials(data.members);
        state = data;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {}
        setDbStatus(true, 'DB Connected (Disk)');
        listeners.forEach((fn) => fn(state));
      } else {
        await pushStateToServer();
      }
    } catch (e) {
      setDbStatus(false, 'LocalStore Only');
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to save state:', e);
    }
    scheduleServerSync();
    listeners.forEach((fn) => fn(state));
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', initServerDB);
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
    if (state.activities.length > 60) state.activities.length = 60;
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
    getSessionUserId: () => {
      try {
        return sessionStorage.getItem(SESSION_KEY) || '';
      } catch (e) {
        return '';
      }
    },
    authenticate: (username, password) => {
      const uname = String(username || '').trim().toLowerCase();
      const pwd = String(password || '');
      const member = state.members.find(
        (m) => (m.username || '').toLowerCase() === uname && m.password === pwd
      );
      if (!member) {
        return { ok: false, error: 'Invalid username or password.' };
      }
      state.currentUserId = member.id;
      try {
        sessionStorage.setItem(SESSION_KEY, member.id);
      } catch (e) {}
      logActivity(member.id, 'signed in', member.name, `(${member.accessLevel})`);
      saveState();
      return { ok: true, member };
    },
    logout: () => {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {}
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
        password: member.password || 'password123',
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
      const parsed = JSON.parse(jsonStr);
      if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.members)) {
        throw new Error('Invalid TeamFlow backup file.');
      }
      state = parsed;
      saveState();
    },
    resetDemo: () => {
      state = structuredClone(DEFAULT_STATE);
      saveState();
    }
  };
})();
