document.addEventListener('DOMContentLoaded', () => {
  // ─── Mouse spotlight effect on task tiles ───
  document.querySelectorAll('.task-tile').forEach((tile) => {
    tile.addEventListener('mousemove', (e) => {
      const rect = tile.getBoundingClientRect();
      tile.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      tile.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });
  });

  // ─── Flash messages auto-dismiss ───
  document.querySelectorAll('.flash-message').forEach((msg) => {
    setTimeout(() => {
      msg.classList.add('animate-slide-out');
      setTimeout(() => msg.remove(), 400);
    }, 3000);
  });

  // ─── Modal handling ───
  window.openModal = function (id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
      // Auto-focus first input
      setTimeout(() => {
        const input = modal.querySelector('input:not([type="hidden"]):not([type="color"])');
        if (input) input.focus();
      }, 100);
    }
  };

  window.closeModal = function (id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  };

  // Close modal on backdrop click
  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  });

  // ─── Keyboard shortcuts ───
  document.addEventListener('keydown', (e) => {
    // Don't trigger shortcuts when typing in inputs
    const tag = document.activeElement?.tagName?.toLowerCase();
    const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

    // Escape - close modals
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.active').forEach((m) => {
        m.classList.remove('active');
        document.body.style.overflow = '';
      });
      // Also blur any focused input
      document.activeElement?.blur();
      return;
    }

    if (isTyping) return;

    // N - New task (open create modal)
    if (e.key === 'n' || e.key === 'N') {
      const modal = document.getElementById('createTaskModal');
      if (modal) {
        e.preventDefault();
        openModal('createTaskModal');
      }
    }

    // / or Ctrl+K - Focus search
    if (e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) {
      const searchInput = document.getElementById('searchInput');
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    }

    // G then D - Go to dashboard
    if (e.key === 'g') {
      window._pendingG = true;
      setTimeout(() => { window._pendingG = false; }, 800);
      return;
    }
    if (window._pendingG) {
      window._pendingG = false;
      if (e.key === 'd') { window.location.href = '/dashboard'; return; }
      if (e.key === 'p') { window.location.href = '/profile'; return; }
      if (e.key === 'a') { window.location.href = '/admin'; return; }
    }

    // ? - Show keyboard shortcuts help
    if (e.key === '?') {
      e.preventDefault();
      const existing = document.getElementById('shortcutsModal');
      if (existing) {
        openModal('shortcutsModal');
      }
    }
  });

  // ─── Task deletion with slide-out animation ───
  document.querySelectorAll('.delete-task-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const tile = btn.closest('.task-tile');
      const form = btn.closest('form');

      tile.classList.add('animate-slide-out');
      setTimeout(() => form.submit(), 400);
    });
  });

  // ─── Color picker sync ───
  document.querySelectorAll('.color-picker').forEach((picker) => {
    picker.addEventListener('input', (e) => {
      const preview = picker.closest('.color-picker-wrapper')?.querySelector('.color-preview');
      if (preview) {
        preview.style.backgroundColor = e.target.value;
      }
    });
  });

  // ─── Completion animation ───
  document.querySelectorAll('.toggle-complete-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tile = btn.closest('.task-tile');
      if (tile && !tile.classList.contains('completed')) {
        tile.classList.add('animate-scale-in');
      }
    });
  });

  // ─── Scroll-triggered animations (IntersectionObserver) ───
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '50px' });

  document.querySelectorAll('.animate-slide-in, .animate-scale-in, .animate-fade-in').forEach((el) => {
    if (el.style.opacity === '0') {
      observer.observe(el);
    }
  });

  // ─── Relative time display ───
  document.querySelectorAll('[data-timestamp]').forEach((el) => {
    const ts = new Date(el.dataset.timestamp);
    const now = new Date();
    const diff = now - ts;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (mins < 1) el.textContent = 'just now';
    else if (mins < 60) el.textContent = `${mins}m ago`;
    else if (hours < 24) el.textContent = `${hours}h ago`;
    else if (days < 7) el.textContent = `${days}d ago`;
    else el.textContent = ts.toLocaleDateString();
  });
});
