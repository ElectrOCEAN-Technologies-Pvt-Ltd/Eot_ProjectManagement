/* TeamFlow PM — Main Application Controller */
(function () {
  const NAV_ITEMS = [
    { section: 'Workspace' },
    { id: 'dashboard', label: 'Dashboard', icon: '◫', title: 'Executive Dashboard', sub: 'Overview across all active projects and team capacity' },
    { id: 'projects', label: 'Projects', icon: '◰', title: 'Projects Portfolio', sub: 'Track milestones, leads, and delivery health' },
    { id: 'kanban', label: 'Kanban Board', icon: '▥', title: 'Kanban Board', sub: 'Drag-and-drop workflow across stages' },
    { id: 'tasks', label: 'Task List', icon: '☰', title: 'Task List', sub: 'Filter, update statuses inline, and export CSV' },
    { id: 'timeline', label: 'Timeline', icon: '▤', title: 'Timeline & Gantt', sub: 'Schedule overview and task durations' },
    { id: 'ecn-ecr', label: 'ECN & ECR', icon: '⇄', title: 'ECN & ECR Change Control', sub: 'Create and track Engineering Change Requests and Notices' },
    { section: 'Team & Operations' },
    { id: 'team', label: 'Team & Workload', icon: '◉', title: 'Team & Workload', sub: 'Directory, RBAC roles, skills, and weekly capacity' },
    { id: 'time', label: 'Time Tracking', icon: '◷', title: 'Time Tracking', sub: 'Log billable & project hours per task' },
    { id: 'analytics', label: 'Analytics', icon: '◈', title: 'Analytics & Velocity', sub: 'Story points, status breakdown, and sprint progress' },
    { id: 'settings', label: 'Settings', icon: '⚙', title: 'Workspace Settings', sub: 'Backup, restore, and reset workspace data' }
  ];

  let searchQuery = '';

  function renderNav(state) {
    const nav = document.getElementById('sidebar-nav');
    const openTaskCount = state.tasks.filter((t) => t.status !== 'Done').length;

    nav.innerHTML = NAV_ITEMS.map((item) => {
      if (item.section) return `<div class="nav-section-title">${item.section}</div>`;
      const active = state.activeView === item.id ? 'active' : '';
      const badge = item.id === 'kanban' ? `<span class="nav-badge">${openTaskCount}</span>` : '';
      return `
        <button class="nav-item ${active}" data-view="${item.id}">
          <span class="nav-icon">${item.icon}</span>
          <span class="nav-label">${item.label}</span>
          ${badge}
        </button>
      `;
    }).join('');

    nav.querySelectorAll('[data-view]').forEach((btn) => {
      btn.onclick = () => {
        PMStore.setActiveView(btn.getAttribute('data-view'));
        document.getElementById('sidebar').classList.remove('open');
      };
    });
  }

  function renderTopbar(state) {
    document.documentElement.setAttribute('data-theme', state.theme || 'light');

    const meta = NAV_ITEMS.find((n) => n.id === state.activeView) || NAV_ITEMS[1];
    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = meta.sub;

    const currentUser = PMStore.getMember(state.currentUserId) || state.members[0];
    if (currentUser) {
      const av = document.getElementById('current-user-avatar');
      av.textContent = UI.initials(currentUser.name);
      av.style.background = currentUser.avatarColor;
      document.getElementById('current-user-name').textContent = currentUser.name;
      document.getElementById('current-user-role').textContent = `${currentUser.role} • ${currentUser.accessLevel}`;
    }

    // Project filter
    const projSel = document.getElementById('project-filter');
    projSel.innerHTML = `<option value="all">All Projects (${state.projects.length})</option>` +
      state.projects.map((p) => `<option value="${UI.esc(p.id)}" ${state.selectedProjectId === p.id ? 'selected' : ''}>${UI.esc(p.key)} — ${UI.esc(p.name)}</option>`).join('');
  }

  function renderView(state) {
    const container = document.getElementById('main-content');
    switch (state.activeView) {
      case 'dashboard': ViewsCore.renderDashboard(container, state, searchQuery); break;
      case 'projects': ViewsCore.renderProjects(container, state, searchQuery); break;
      case 'kanban': ViewsCore.renderKanban(container, state, searchQuery); break;
      case 'tasks': ViewsCore.renderTaskList(container, state, searchQuery); break;
      case 'timeline': ViewsTeam.renderTimeline(container, state, searchQuery); break;
      case 'ecn-ecr': ViewsTeam.renderChangeControl(container, state, searchQuery); break;
      case 'team': ViewsTeam.renderTeam(container, state, searchQuery); break;
      case 'time': ViewsTeam.renderTimeTracking(container, state); break;
      case 'analytics': ViewsTeam.renderAnalytics(container, state); break;
      case 'settings': ViewsTeam.renderSettings(container); break;
      default: ViewsCore.renderDashboard(container, state, searchQuery);
    }
  }

  function renderDemoChips(state) {
    const chipsEl = document.getElementById('demo-account-chips');
    if (!chipsEl) return;
    chipsEl.innerHTML = state.members
      .map((m) => `<button type="button" class="btn btn-outline btn-sm" data-demo-uname="${UI.esc(m.username)}">${UI.esc(m.username)} (${UI.esc(m.accessLevel)})</button>`)
      .join('');
    chipsEl.querySelectorAll('[data-demo-uname]').forEach((btn) => {
      btn.onclick = () => {
        const uname = btn.getAttribute('data-demo-uname');
        const member = state.members.find((m) => m.username === uname);
        document.getElementById('login-username').value = uname;
        document.getElementById('login-password').value = '';
        document.getElementById('login-error').classList.add('hidden');
      };
    });
  }

  function renderAuthGate(state) {
    const sessionUserId = PMStore.getSessionUserId();
    const validUser = sessionUserId ? PMStore.getMember(sessionUserId) : null;
    const loginScreen = document.getElementById('login-screen');
    const appShell = document.getElementById('app');

    if (!validUser) {
      loginScreen.classList.remove('hidden');
      appShell.classList.add('hidden');
      renderDemoChips(state);
      return false;
    }

    if (state.currentUserId !== validUser.id) {
      PMStore.setCurrentUser(validUser.id);
      return false;
    }

    loginScreen.classList.add('hidden');
    appShell.classList.remove('hidden');
    return true;
  }

  function renderAll(state) {
    if (!renderAuthGate(state)) return;
    renderNav(state);
    renderTopbar(state);
    renderView(state);
  }

  function init() {
    document.getElementById('login-form').onsubmit = async (e) => {
      e.preventDefault();
      const uname = document.getElementById('login-username').value;
      const pwd = document.getElementById('login-password').value;
      const errEl = document.getElementById('login-error');
      const res = await PMStore.authenticate(uname, pwd);
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');
      UI.toast(`Welcome back, ${res.member.name}`);
    };

    document.getElementById('logout-btn').onclick = async () => {
      await PMStore.logout();
      document.getElementById('login-form').reset();
      renderAuthGate(PMStore.getState());
      UI.toast('Signed out');
    };

    document.getElementById('sidebar-toggle-btn').onclick = () => {
      document.getElementById('sidebar').classList.toggle('collapsed');
    };
    document.getElementById('mobile-menu-btn').onclick = () => {
      document.getElementById('sidebar').classList.toggle('open');
    };
    document.getElementById('theme-toggle-btn').onclick = () => {
      const cur = PMStore.getState().theme;
      PMStore.setTheme(cur === 'dark' ? 'light' : 'dark');
    };
    document.getElementById('project-filter').onchange = (e) => {
      PMStore.setSelectedProject(e.target.value);
    };
    document.getElementById('global-search').oninput = (e) => {
      searchQuery = e.target.value;
      renderView(PMStore.getState());
    };
    document.getElementById('quick-task-btn').onclick = () => UI.openTaskModal();
    document.getElementById('quick-project-btn').onclick = () => UI.openProjectModal();
    document.getElementById('modal-close-btn').onclick = UI.closeModal;
    document.getElementById('modal-backdrop').onclick = (e) => {
      if (e.target.id === 'modal-backdrop') UI.closeModal();
    };

    PMStore.subscribe(renderAll);
    renderAll(PMStore.getState());
    PMStore.initialize();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
