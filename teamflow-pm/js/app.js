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

  let notifications = [];
  let notificationRequestInProgress = false;
  let notificationOwnerId = null;

  function renderNotifications() {
    const list = document.getElementById("notification-list");
    const count = document.getElementById("notification-count");

    if (!list || !count) return;

    const unread = notifications.filter(n => !n.isRead).length;

    count.textContent = unread > 99 ? "99+" : String(unread);
    count.classList.toggle("hidden", unread === 0);

    if (!notifications.length) {
      list.innerHTML =
        '<p class="muted" style="padding:12px">No notifications yet.</p>';
      return;
    }

    list.innerHTML = notifications.map(n => `
    <button type="button"
            class="notification-item ${n.isRead ? "" : "unread"}"
            data-notification-id="${UI.esc(n.id)}">
      <strong>${UI.esc(n.title)}</strong>
      <div>${UI.esc(n.message)}</div>
      <small>${UI.esc(
      new Date(n.createdAt).toLocaleString()
    )}</small>
    </button>
  `).join("");

    list.querySelectorAll("[data-notification-id]").forEach(btn => {
      btn.onclick = async () => {
        const id = btn.getAttribute("data-notification-id");
        const notification = notifications.find(n => n.id === id);

        if (!notification) return;

        try {
          const response = await fetch("/api/notifications", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "markRead",
              notificationId: id
            })
          });

          if (!response.ok) throw new Error("Mark as read failed");

          notification.isRead = true;
          renderNotifications();
        } catch (error) {
          console.error("Notification update failed:", error);
          UI.toast("Could not mark notification as read");
          return;
        }

        document.getElementById("notification-panel")
          .classList.add("hidden");

        document.getElementById("notification-btn")
          .setAttribute("aria-expanded", "false");

        if (notification.taskId &&
          PMStore.getTask(notification.taskId)) {
          UI.openTaskModal(notification.taskId);
        } else {
          UI.toast("Task is no longer available");
        }
      };
    });
  }

  async function loadNotifications() {
    const userId = PMStore.getSessionUserId();

    if (!userId || notificationRequestInProgress) return;

    notificationRequestInProgress = true;

    try {
      const response = await fetch("/api/notifications", {
        credentials: "same-origin",
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(`Notification API: ${response.status}`);
      }

      const data = await response.json();

      // Prevent a previous user's result appearing after logout.
      if (PMStore.getSessionUserId() !== userId) return;

      notifications = data.notifications || [];
      notificationOwnerId = userId;
      renderNotifications();

    } catch (error) {
      console.error("Notification loading failed:", error);
    } finally {
      notificationRequestInProgress = false;
    }
  }

  function resetNotifications() {
    notifications = [];
    notificationOwnerId = null;
    renderNotifications();

    document.getElementById("notification-panel")
      .classList.add("hidden");

    document.getElementById("notification-btn")
      .setAttribute("aria-expanded", "false");
  }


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
      loadNotifications();
    };

    document.getElementById('logout-btn').onclick = async () => {
      await PMStore.logout();
      resetNotifications();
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

    document.getElementById("notification-btn").onclick = () => {
      const panel = document.getElementById("notification-panel");
      const button = document.getElementById("notification-btn");

      panel.classList.toggle("hidden");

      const isOpen = !panel.classList.contains("hidden");
      button.setAttribute("aria-expanded", String(isOpen));

      if (isOpen) loadNotifications();
    };

    document.getElementById("mark-all-read-btn").onclick = async () => {
      try {
        const response = await fetch("/api/notifications", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "markAllRead" })
        });

        if (!response.ok) throw new Error("Could not mark all read");

        notifications.forEach(n => n.isRead = true);
        renderNotifications();

      } catch (error) {
        console.error(error);
        UI.toast("Could not update notifications");
      }
    };

    document.addEventListener("click", (e) => {
      const wrapper = document.querySelector(".notification-wrapper");

      if (wrapper && !wrapper.contains(e.target)) {
        document.getElementById("notification-panel")
          .classList.add("hidden");
        document.getElementById("notification-btn")
          .setAttribute("aria-expanded", "false");
      }
    });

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

    PMStore.initialize().then(() => {
      loadNotifications();
    });

    // Check for new notifications every 10 seconds.
    setInterval(() => {
      const userId = PMStore.getSessionUserId();

      if (!userId) return;

      if (notificationOwnerId &&
        notificationOwnerId !== userId) {
        resetNotifications();
      }

      if (!document.hidden) {
        loadNotifications();
      }
    }, 10000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
