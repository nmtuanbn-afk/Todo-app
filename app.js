/* ==========================================================================
   APPLICATION LOGIC - TODO & NOTES AI PWA
   ========================================================================== */

// --- State Management ---
let state = {
  tasks: [],
  notes: [],
  settings: {
    geminiKey: 'AQ.Ab8RN6JAaF-UTAvVmU-CA5tEHu3aYK08_YbY9ail0aGmPlZHGg',
    theme: 'theme-violet',
    darkMode: true,
    userName: 'Bạn'
  }
};

// --- Constant Starter Data ---
const STARTER_TASKS = [
  {
    id: 'starter-1',
    title: 'Trải nghiệm ứng dụng Todo & Notes AI',
    desc: 'Bấm vào vòng tròn bên trái để hoàn thành, hoặc bấm icon bút chì để sửa.',
    priority: 'high',
    category: 'Personal',
    dueDate: new Date(Date.now() + 3600000 * 2).toISOString().slice(0, 16), // 2 hours from now
    completed: false,
    order: 0
  },
  {
    id: 'starter-2',
    title: 'Thiết lập Gemini API Key trong Cài đặt',
    desc: 'Lấy API Key miễn phí tại Google AI Studio để mở khóa trợ lý AI.',
    priority: 'medium',
    category: 'Work',
    dueDate: '',
    completed: false,
    order: 1
  },
  {
    id: 'starter-3',
    title: 'Thêm app vào màn hình chính iPhone',
    desc: 'Mở app trong Safari -> Nhấn nút Share -> Chọn "Thêm vào MH chính" để cài đặt.',
    priority: 'low',
    category: 'Study',
    dueDate: '',
    completed: true,
    order: 2
  }
];

const STARTER_NOTES = [
  {
    id: 'note-starter-1',
    title: 'Hướng dẫn sử dụng AI Agent',
    category: 'Idea',
    content: 'Bạn có thể ghi âm một cuộc họp bằng Micro ở cột bên phải khi chỉnh sửa/tạo Note. Trình Speech-to-Text sẽ tự dịch ra chữ thô. Sau đó bấm "Tạo Action Items" hoặc "Tóm tắt Note" để AI tự động trích xuất các việc cần làm hoặc hệ thống hóa lại nội dung một cách gọn gàng nhất!',
    createdAt: new Date().toLocaleDateString('vi-VN'),
    order: 0
  }
];

// --- Audio & Speech Global Variables ---
let mediaRecorder = null;
let audioChunks = [];
let recordTimerInterval = null;
let recordStartTime = null;
let speechRecognition = null;
let isRecording = false;

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  initPWA();
  initTheme();
  renderDate();
  registerEvents();
  renderTasks();
  renderNotes();
  updateDashboardStats();
  
  // Initialize Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
});

// --- PWA Initialization ---
function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('Service Worker registered successfully!', reg))
      .catch(err => console.warn('Service Worker registration failed!', err));
  }
}

// --- Load and Save State ---
function loadState() {
  const savedTasks = localStorage.getItem('todo_ai_tasks');
  const savedNotes = localStorage.getItem('todo_ai_notes');
  const savedSettings = localStorage.getItem('todo_ai_settings');

  if (savedTasks) state.tasks = JSON.parse(savedTasks);
  else state.tasks = STARTER_TASKS;

  if (savedNotes) state.notes = JSON.parse(savedNotes);
  else state.notes = STARTER_NOTES;

  if (savedSettings) {
    state.settings = { ...state.settings, ...JSON.parse(savedSettings) };
  }
  if (!state.settings.geminiKey) {
    state.settings.geminiKey = 'AQ.Ab8RN6JAaF-UTAvVmU-CA5tEHu3aYK08_YbY9ail0aGmPlZHGg';
  }
  
  // Apply saved values to UI fields
  document.getElementById('gemini-key-input').value = state.settings.geminiKey || '';
  document.getElementById('user-name-input').value = state.settings.userName || '';
  
  const userDisplayNames = document.querySelectorAll('.user-display-name');
  userDisplayNames.forEach(el => el.textContent = state.settings.userName || 'Bạn');
}

function saveState() {
  localStorage.setItem('todo_ai_tasks', JSON.stringify(state.tasks));
  localStorage.setItem('todo_ai_notes', JSON.stringify(state.notes));
  localStorage.setItem('todo_ai_settings', JSON.stringify(state.settings));
}

// --- Theme & Theme Picker ---
function initTheme() {
  // Clear any theme class
  document.body.className = '';
  
  // Set theme & dark/light mode
  document.body.classList.add(state.settings.theme);
  if (state.settings.darkMode) {
    document.body.classList.add('dark-mode');
  }
  
  // Set active class on color dots picker
  const dots = document.querySelectorAll('.color-dot');
  dots.forEach(dot => {
    dot.classList.remove('active');
    if (dot.getAttribute('data-theme') === state.settings.theme) {
      dot.classList.add('active');
    }
  });

  // Toggle Header Icon
  updateThemeIcons();
}

function updateThemeIcons() {
  const sunIcon = document.getElementById('theme-icon-sun');
  const moonIcon = document.getElementById('theme-icon-moon');
  if (state.settings.darkMode) {
    sunIcon.classList.add('hidden');
    moonIcon.classList.remove('hidden');
  } else {
    sunIcon.classList.remove('hidden');
    moonIcon.classList.add('hidden');
  }
}

// --- Date & Greetings Helper ---
function renderDate() {
  const dateEl = document.getElementById('header-date');
  const options = { weekday: 'long', day: 'numeric', month: 'long' };
  const todayStr = new Date().toLocaleDateString('vi-VN', options);
  dateEl.textContent = todayStr.charAt(0).toUpperCase() + todayStr.slice(1);
}

// --- Navigation Tabs ---
const tabs = document.querySelectorAll('.nav-item');
const screens = document.querySelectorAll('.app-screen');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const targetTab = tab.getAttribute('data-tab');
    
    // Set active tab button
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    
    // Show active screen
    screens.forEach(screen => {
      screen.classList.remove('active');
      if (screen.id === `${targetTab}-screen`) {
        screen.classList.add('active');
      }
    });

    // Refresh Lucide icons in case new elements are visible
    if (window.lucide) window.lucide.createIcons();
  });
});

// --- Register Event Listeners ---
function registerEvents() {
  // Theme Toggle Button
  document.getElementById('theme-toggle-btn').addEventListener('click', () => {
    state.settings.darkMode = !state.settings.darkMode;
    saveState();
    initTheme();
  });

  // Color Theme Picker Dots
  const dots = document.querySelectorAll('.color-dot');
  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      state.settings.theme = dot.getAttribute('data-theme');
      saveState();
      initTheme();
    });
  });

  // Settings Save
  document.getElementById('save-gemini-key').addEventListener('click', () => {
    const key = document.getElementById('gemini-key-input').value.trim();
    state.settings.geminiKey = key;
    saveState();
    alert('Đã lưu Gemini API Key thành công!');
  });

  document.getElementById('save-profile').addEventListener('click', () => {
    const name = document.getElementById('user-name-input').value.trim();
    if (name) {
      state.settings.userName = name;
      saveState();
      document.querySelectorAll('.user-display-name').forEach(el => el.textContent = name);
      alert('Đã lưu thông tin cá nhân!');
    }
  });

  // Toggle API Key visibility
  document.getElementById('toggle-key-visibility').addEventListener('click', () => {
    const input = document.getElementById('gemini-key-input');
    const eyeShow = document.getElementById('eye-icon-show');
    const eyeHide = document.getElementById('eye-icon-hide');
    
    if (input.type === 'password') {
      input.type = 'text';
      eyeShow.classList.add('hidden');
      eyeHide.classList.remove('hidden');
    } else {
      input.type = 'password';
      eyeShow.classList.remove('hidden');
      eyeHide.classList.add('hidden');
    }
  });

  // View All buttons link from Dashboard
  document.querySelector('.view-all-tasks-btn').addEventListener('click', () => {
    document.querySelector('.nav-item[data-tab="tasks"]').click();
  });
  document.querySelector('.view-all-notes-btn').addEventListener('click', () => {
    document.querySelector('.nav-item[data-tab="notes"]').click();
  });

  // Backup & Restore
  document.getElementById('export-data-btn').addEventListener('click', exportData);
  const fileInput = document.getElementById('import-data-file');
  document.getElementById('import-data-btn-trigger').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', importData);

  // --- Task Modals & Forms ---
  const taskModal = document.getElementById('task-modal');
  document.getElementById('open-add-task-modal').addEventListener('click', () => {
    document.getElementById('task-modal-title').textContent = 'Thêm công việc mới';
    document.getElementById('task-form').reset();
    document.getElementById('task-edit-id').value = '';
    taskModal.classList.add('active');
  });

  document.getElementById('close-task-modal').addEventListener('click', () => {
    taskModal.classList.remove('active');
  });

  document.getElementById('task-form').addEventListener('submit', handleTaskFormSubmit);

  // --- Note Modals & Forms ---
  const noteModal = document.getElementById('note-modal');
  document.getElementById('open-add-note-btn').addEventListener('click', () => {
    document.getElementById('note-modal-title').textContent = 'Viết ghi chú mới';
    document.getElementById('note-form').reset();
    document.getElementById('note-edit-id').value = '';
    document.getElementById('speech-transcript').innerHTML = '';
    document.getElementById('ai-response-container').classList.add('hidden');
    noteModal.classList.add('active');
    initAudioRecorder();
  });

  document.getElementById('close-note-modal').addEventListener('click', () => {
    stopRecordingSession();
    noteModal.classList.remove('active');
  });

  document.getElementById('note-form').addEventListener('submit', handleNoteFormSubmit);

  // --- Task Filter Tags ---
  const filterTags = document.querySelectorAll('#task-filter-tags .filter-tag');
  filterTags.forEach(tag => {
    tag.addEventListener('click', () => {
      filterTags.forEach(t => t.classList.remove('active'));
      tag.classList.add('active');
      renderTasks();
    });
  });

  // Task Sort Select
  document.getElementById('task-sort-select').addEventListener('change', renderTasks);

  // Task & Note Search inputs
  document.getElementById('task-search-input').addEventListener('input', renderTasks);
  document.getElementById('note-search-input').addEventListener('input', renderNotes);

  // --- Audio Recorder Buttons ---
  document.getElementById('start-record-btn').addEventListener('click', startRecordingSession);
  document.getElementById('stop-record-btn').addEventListener('click', stopRecordingSession);
  document.getElementById('copy-transcript-btn').addEventListener('click', () => {
    const text = document.getElementById('speech-transcript').innerText;
    if (text.trim()) {
      const textarea = document.getElementById('note-content');
      textarea.value += (textarea.value ? '\n\n' : '') + text;
    }
  });

  // --- AI Operation Buttons ---
  const aiActionBtns = document.querySelectorAll('.ai-action-btn');
  aiActionBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-action');
      handleAIAction(action);
    });
  });

  document.getElementById('close-ai-response-btn').addEventListener('click', () => {
    document.getElementById('ai-response-container').classList.add('hidden');
  });

  document.getElementById('apply-ai-changes-btn').addEventListener('click', () => {
    const aiText = document.getElementById('ai-response-text').innerText;
    if (aiText) {
      document.getElementById('note-content').value = aiText;
      document.getElementById('ai-response-container').classList.add('hidden');
    }
  });

  // Drag and Drop DragOver listener on containers
  const taskContainer = document.getElementById('todo-list-container');
  const noteContainer = document.getElementById('notes-list-container');

  initDragDropContainer(taskContainer, '.task-item', (orderedIds) => {
    // Reorder state tasks
    const newTasks = [];
    orderedIds.forEach((id, index) => {
      const task = state.tasks.find(t => t.id === id);
      if (task) {
        task.order = index;
        newTasks.push(task);
      }
    });
    // Add missing ones just in case
    state.tasks.forEach(t => {
      if (!newTasks.includes(t)) {
        t.order = newTasks.length;
        newTasks.push(t);
      }
    });
    state.tasks = newTasks;
    saveState();
    updateDashboardStats();
  });

  initDragDropContainer(noteContainer, '.note-item', (orderedIds) => {
    // Reorder state notes
    const newNotes = [];
    orderedIds.forEach((id, index) => {
      const note = state.notes.find(n => n.id === id);
      if (note) {
        note.order = index;
        newNotes.push(note);
      }
    });
    state.notes.forEach(n => {
      if (!newNotes.includes(n)) {
        n.order = newNotes.length;
        newNotes.push(n);
      }
    });
    state.notes = newNotes;
    saveState();
  });
}

// --- Task Form Submission ---
function handleTaskFormSubmit(e) {
  e.preventDefault();
  
  const editId = document.getElementById('task-edit-id').value;
  const title = document.getElementById('task-title').value.trim();
  const desc = document.getElementById('task-desc').value.trim();
  const priority = document.getElementById('task-priority').value;
  const category = document.getElementById('task-category').value;
  const dueDate = document.getElementById('task-due-date').value;

  if (!title) return;

  if (editId) {
    // Edit existing task
    const task = state.tasks.find(t => t.id === editId);
    if (task) {
      task.title = title;
      task.desc = desc;
      task.priority = priority;
      task.category = category;
      task.dueDate = dueDate;
    }
  } else {
    // Create new task
    const newTask = {
      id: 'task_' + Date.now(),
      title,
      desc,
      priority,
      category,
      dueDate,
      completed: false,
      order: state.tasks.length
    };
    state.tasks.push(newTask);
  }

  saveState();
  document.getElementById('task-modal').classList.remove('active');
  renderTasks();
  updateDashboardStats();
}

// --- Note Form Submission ---
function handleNoteFormSubmit(e) {
  e.preventDefault();
  
  const editId = document.getElementById('note-edit-id').value;
  const title = document.getElementById('note-title').value.trim();
  const category = document.getElementById('note-category').value;
  const content = document.getElementById('note-content').value.trim();

  if (!title) return;

  if (editId) {
    // Edit existing
    const note = state.notes.find(n => n.id === editId);
    if (note) {
      note.title = title;
      note.category = category;
      note.content = content;
      note.createdAt = new Date().toLocaleDateString('vi-VN');
    }
  } else {
    // New
    const newNote = {
      id: 'note_' + Date.now(),
      title,
      category,
      content,
      createdAt: new Date().toLocaleDateString('vi-VN'),
      order: state.notes.length
    };
    state.notes.push(newNote);
  }

  saveState();
  document.getElementById('note-modal').classList.remove('active');
  renderNotes();
}

// --- Render Tasks List ---
function renderTasks() {
  const container = document.getElementById('todo-list-container');
  const searchVal = document.getElementById('task-search-input').value.toLowerCase();
  
  // Get active filter tag
  const activeFilterTag = document.querySelector('#task-filter-tags .filter-tag.active');
  const filterVal = activeFilterTag ? activeFilterTag.getAttribute('data-filter') : 'all';

  // Get sort order
  const sortVal = document.getElementById('task-sort-select').value;

  // Filter Tasks
  let filtered = [...state.tasks];

  // Apply category/status filters
  if (filterVal === 'active') {
    filtered = filtered.filter(t => !t.completed);
  } else if (filterVal === 'completed') {
    filtered = filtered.filter(t => t.completed);
  } else if (filterVal === 'high') {
    filtered = filtered.filter(t => t.priority === 'high');
  } else if (filterVal !== 'all') {
    // Filter by specific Category e.g. Work, Personal, Study
    filtered = filtered.filter(t => t.category === filterVal);
  }

  // Apply Search query
  if (searchVal) {
    filtered = filtered.filter(t => 
      t.title.toLowerCase().includes(searchVal) || 
      t.desc.toLowerCase().includes(searchVal)
    );
  }

  // Apply Sorting
  if (sortVal === 'dueDate') {
    filtered.sort((a, b) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  } else if (sortVal === 'priority') {
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    filtered.sort((a, b) => priorityWeight[b.priority] - priorityWeight[a.priority]);
  } else if (sortVal === 'title') {
    filtered.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    // Custom sort order based on drag-drop order
    filtered.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  // Build HTML
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="check-circle" class="empty-icon"></i>
        <p>Không có công việc nào khớp với bộ lọc.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  container.innerHTML = filtered.map(task => {
    const isCompleted = task.completed ? 'completed' : '';
    
    // Parse Due Date
    let dueDateHTML = '';
    if (task.dueDate) {
      const date = new Date(task.dueDate);
      const isOverdue = !task.completed && date < new Date();
      const formattedDate = date.toLocaleString('vi-VN', { 
        month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' 
      });
      dueDateHTML = `
        <span class="task-due-badge ${isOverdue ? 'overdue' : ''}">
          <i data-lucide="calendar"></i> ${isOverdue ? 'Trễ hạn: ' : ''}${formattedDate}
        </span>
      `;
    }

    return `
      <div class="task-item ${isCompleted}" draggable="true" data-id="${task.id}">
        <div class="task-grip">
          <i data-lucide="grip-vertical"></i>
        </div>
        <div class="task-checkbox-wrapper">
          <div class="custom-checkbox" onclick="toggleTaskCompletion('${task.id}')">
            <i data-lucide="check"></i>
          </div>
        </div>
        <div class="task-content" onclick="editTaskDetail('${task.id}')">
          <span class="task-title-text">${escapeHTML(task.title)}</span>
          ${task.desc ? `<p class="task-description">${escapeHTML(task.desc)}</p>` : ''}
          <div class="task-meta">
            <span class="task-badge badge-priority-${task.priority}">
              ${task.priority === 'high' ? 'Cao' : task.priority === 'medium' ? 'Trung bình' : 'Thấp'}
            </span>
            <span class="task-badge badge-category">${task.category}</span>
            ${dueDateHTML}
          </div>
        </div>
        <div class="task-actions">
          <button class="task-action-btn btn-cal-task" onclick="exportToCalendar('${task.id}')" title="Thêm vào Lịch điện thoại">
            <i data-lucide="calendar-plus"></i>
          </button>
          <button class="task-action-btn btn-delete-task" onclick="deleteTaskItem('${task.id}')" title="Xóa">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) window.lucide.createIcons();
  
  // Re-attach drag listeners to generated items
  attachDragEvents('.task-item');
}

// --- Toggle task status ---
window.toggleTaskCompletion = function(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveState();
    renderTasks();
    updateDashboardStats();
  }
};

// --- Edit Task Details ---
window.editTaskDetail = function(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;

  document.getElementById('task-modal-title').textContent = 'Sửa công việc';
  document.getElementById('task-edit-id').value = task.id;
  document.getElementById('task-title').value = task.title;
  document.getElementById('task-desc').value = task.desc || '';
  document.getElementById('task-priority').value = task.priority;
  document.getElementById('task-category').value = task.category;
  document.getElementById('task-due-date').value = task.dueDate || '';

  document.getElementById('task-modal').classList.add('active');
};

// --- Delete Task ---
window.deleteTaskItem = function(id) {
  if (confirm('Bạn chắc chắn muốn xóa công việc này?')) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveState();
    renderTasks();
    updateDashboardStats();
  }
};

// --- Export Calendar (.ics) ---
window.exportToCalendar = function(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;

  let startStr = '';
  if (task.dueDate) {
    const d = new Date(task.dueDate);
    startStr = d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  } else {
    // Fallback: 1 hour from now
    const d = new Date(Date.now() + 3600000);
    startStr = d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  }

  // End date is 1 hour after start
  const endD = new Date(new Date(task.dueDate || Date.now() + 3600000).getTime() + 3600000);
  const endStr = endD.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  
  const stampStr = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const icsData = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TodoNotesAI//NONSGML v1.0//EN',
    'BEGIN:VEVENT',
    `UID:${task.id}`,
    `DTSTAMP:${stampStr}`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${task.title}`,
    `DESCRIPTION:${task.desc || 'Không có mô tả'} - Nhãn: ${task.category}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT15M', // Notify 15 minutes before
    'DESCRIPTION:Nhắc nhở hạn chót',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([icsData], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `todo-${task.id}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// --- Render Notes List ---
function renderNotes() {
  const container = document.getElementById('notes-list-container');
  const searchVal = document.getElementById('note-search-input').value.toLowerCase();
  
  let filtered = [...state.notes];
  filtered.sort((a, b) => (a.order || 0) - (b.order || 0));

  if (searchVal) {
    filtered = filtered.filter(n => 
      n.title.toLowerCase().includes(searchVal) || 
      n.content.toLowerCase().includes(searchVal)
    );
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1">
        <i data-lucide="file-text" class="empty-icon"></i>
        <p>Không có ghi chú nào.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  container.innerHTML = filtered.map(note => {
    return `
      <div class="note-item" draggable="true" data-id="${note.id}">
        <div class="note-item-header">
          <span class="note-item-title">${escapeHTML(note.title)}</span>
          <button class="note-delete-btn" onclick="deleteNoteItem('${note.id}', event)">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
        <p class="note-item-content" onclick="editNoteDetail('${note.id}')">${escapeHTML(note.content)}</p>
        <div class="note-item-footer">
          <span class="note-category-badge">${note.category}</span>
          <span>${note.createdAt}</span>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) window.lucide.createIcons();
  
  attachDragEvents('.note-item');
}

window.editNoteDetail = function(id) {
  const note = state.notes.find(n => n.id === id);
  if (!note) return;

  document.getElementById('note-modal-title').textContent = 'Sửa ghi chú';
  document.getElementById('note-edit-id').value = note.id;
  document.getElementById('note-title').value = note.title;
  document.getElementById('note-category').value = note.category;
  document.getElementById('note-content').value = note.content;
  document.getElementById('speech-transcript').innerHTML = '';
  document.getElementById('ai-response-container').classList.add('hidden');

  document.getElementById('note-modal').classList.add('active');
  initAudioRecorder();
};

window.deleteNoteItem = function(id, event) {
  event.stopPropagation(); // Stop clicking card triggers edit
  if (confirm('Bạn chắc chắn muốn xóa ghi chú này?')) {
    state.notes = state.notes.filter(n => n.id !== id);
    saveState();
    renderNotes();
    updateDashboardStats();
  }
};

// --- Update Dashboard Stats ---
function updateDashboardStats() {
  const urgentList = document.getElementById('urgent-tasks-list');
  const recentNotesList = document.getElementById('recent-notes-list');

  // Urgent Task Calculation: (Priority high OR due today) and not completed
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  const urgentTasks = state.tasks.filter(t => {
    if (t.completed) return false;
    if (t.priority === 'high') return true;
    if (t.dueDate) {
      const d = new Date(t.dueDate);
      return d >= startOfToday && d <= endOfToday;
    }
    return false;
  });

  document.getElementById('stat-urgent-count').textContent = urgentTasks.length;

  // Render urgent list
  if (urgentTasks.length === 0) {
    urgentList.innerHTML = `
      <div class="empty-state">
        <i data-lucide="check" class="empty-icon" style="color: #10b981"></i>
        <p>Tuyệt vời! Không có việc gì khẩn cấp hôm nay.</p>
      </div>
    `;
  } else {
    urgentList.innerHTML = urgentTasks.slice(0, 3).map(task => {
      return `
        <div class="task-item" onclick="editTaskDetail('${task.id}')">
          <div class="task-content">
            <span class="task-title-text">${escapeHTML(task.title)}</span>
            <div class="task-meta">
              <span class="task-badge badge-priority-${task.priority}">Cao</span>
              <span class="task-badge badge-category">${task.category}</span>
            </div>
          </div>
          <i data-lucide="chevron-right" style="color: var(--text-sub)"></i>
        </div>
      `;
    }).join('');
  }

  // Todo Completion Progress
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter(t => t.completed).length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  document.getElementById('stat-todo-progress').textContent = `${progressPercent}%`;
  document.getElementById('dashboard-progress-fill').style.width = `${progressPercent}%`;

  // Render recent notes (max 2)
  const sortedNotes = [...state.notes].sort((a, b) => (b.order || 0) - (a.order || 0));
  if (sortedNotes.length === 0) {
    recentNotesList.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1">
        <i data-lucide="file-text" class="empty-icon"></i>
        <p>Chưa có ghi chú nào.</p>
      </div>
    `;
  } else {
    recentNotesList.innerHTML = sortedNotes.slice(0, 2).map(note => {
      return `
        <div class="note-item" onclick="editNoteDetail('${note.id}')">
          <span class="note-item-title">${escapeHTML(note.title)}</span>
          <p class="note-item-content">${escapeHTML(note.content)}</p>
          <div class="note-item-footer">
            <span class="note-category-badge">${note.category}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  if (window.lucide) window.lucide.createIcons();
}

// --- Audio Recording & Speech-to-Text ---
function initAudioRecorder() {
  const recordBtn = document.getElementById('start-record-btn');
  const stopBtn = document.getElementById('stop-record-btn');
  const statusEl = document.getElementById('recorder-status');
  const timerEl = document.getElementById('record-timer');
  
  isRecording = false;
  recordBtn.classList.remove('hidden');
  stopBtn.classList.add('hidden');
  statusEl.textContent = 'Microphone sẵn sàng';
  timerEl.textContent = '00:00';
  document.querySelector('.audio-recorder-box').classList.remove('recording');

  // Initialize Speech Recognition
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    speechRecognition = new SpeechRecognition();
    speechRecognition.lang = 'vi-VN';
    speechRecognition.continuous = true;
    speechRecognition.interimResults = true;

    speechRecognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      const transcriptBox = document.getElementById('speech-transcript');
      if (finalTranscript) {
        transcriptBox.innerHTML += (transcriptBox.innerHTML ? ' ' : '') + escapeHTML(finalTranscript);
      }
    };

    speechRecognition.onerror = (e) => {
      console.warn('Speech recognition error:', e.error);
      if (e.error === 'not-allowed') {
        statusEl.textContent = 'Không có quyền truy cập Micro!';
      }
    };
  } else {
    statusEl.textContent = 'Ghi âm sẵn sàng (Không hỗ trợ dịch giọng nói)';
  }
}

function startRecordingSession() {
  if (isRecording) return;
  
  const statusEl = document.getElementById('recorder-status');
  const timerEl = document.getElementById('record-timer');
  
  navigator.mediaDevices.getUserMedia({ audio: true })
    .then(stream => {
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      
      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        // Handle stopping
        statusEl.textContent = 'Đã hoàn thành lưu file âm thanh';
        
        // Stop all track uses
        stream.getTracks().forEach(track => track.stop());
      };

      // Start Recording
      mediaRecorder.start();
      isRecording = true;
      document.querySelector('.audio-recorder-box').classList.add('recording');
      
      document.getElementById('start-record-btn').classList.add('hidden');
      document.getElementById('stop-record-btn').classList.remove('hidden');
      statusEl.textContent = 'Đang ghi âm cuộc họp...';

      // Start Web Speech API
      if (speechRecognition) {
        try {
          speechRecognition.start();
        } catch (err) {
          console.warn(err);
        }
      }

      // Start Timer
      recordStartTime = Date.now();
      recordTimerInterval = setInterval(() => {
        const elapsedSecs = Math.floor((Date.now() - recordStartTime) / 1000);
        const mins = String(Math.floor(elapsedSecs / 60)).padStart(2, '0');
        const secs = String(elapsedSecs % 60).padStart(2, '0');
        timerEl.textContent = `${mins}:${secs}`;
      }, 1000);
    })
    .catch(err => {
      console.error('Không thể mở micro:', err);
      statusEl.textContent = 'Không thể truy cập Micro!';
    });
}

function stopRecordingSession() {
  if (!isRecording) return;
  
  // Stop recording timer
  clearInterval(recordTimerInterval);
  
  // Stop Media Recorder
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }

  // Stop Speech Recognition
  if (speechRecognition) {
    try {
      speechRecognition.stop();
    } catch(e) {}
  }

  isRecording = false;
  document.querySelector('.audio-recorder-box').classList.remove('recording');
  document.getElementById('start-record-btn').classList.remove('hidden');
  document.getElementById('stop-record-btn').classList.add('hidden');
}

// --- Gemini AI Integration ---
async function handleAIAction(action) {
  const apiKey = state.settings.geminiKey;
  if (!apiKey) {
    alert('Vui lòng cài đặt Gemini API Key trong tab Cài đặt để sử dụng tính năng này!');
    // Redirect to Settings
    document.querySelector('.nav-item[data-tab="settings"]').click();
    return;
  }

  const noteTitle = document.getElementById('note-title').value.trim();
  const noteContent = document.getElementById('note-content').value.trim();
  const rawTranscript = document.getElementById('speech-transcript').innerText.trim();

  // Pick best context to process
  let contentToProcess = noteContent;
  if (rawTranscript && !noteContent) {
    contentToProcess = "Văn bản thô từ ghi âm: " + rawTranscript;
  } else if (rawTranscript && noteContent) {
    contentToProcess = `Nội dung Note:\n${noteContent}\n\nPhần ghi âm cuộc họp phụ trợ:\n${rawTranscript}`;
  }

  if (!contentToProcess) {
    alert('Ghi chú của bạn đang trống! Hãy ghi nội dung hoặc ghi âm cuộc họp trước.');
    return;
  }

  // Set AI Prompt base on action
  let promptText = '';
  if (action === 'summarize') {
    promptText = `Hãy tóm tắt thật ngắn gọn ghi chú sau đây bằng tiếng Việt. Sử dụng cấu trúc markdown sạch đẹp: \n\n${contentToProcess}`;
  } else if (action === 'todo') {
    promptText = `Hãy trích xuất danh sách các hành động/đầu việc cần làm (Action Items) từ văn bản cuộc họp sau đây dưới dạng danh sách gạch đầu dòng Todo. Bổ sung mức độ khẩn cấp (nếu có): \n\n${contentToProcess}`;
  } else if (action === 'format') {
    promptText = `Hãy sửa lỗi chính tả, câu từ, và hệ thống hóa lại bản ghi chú thô/ghi âm sau đây thành một cấu trúc ghi chú chuyên nghiệp bằng tiếng Việt (có tiêu đề phụ, phân vùng rõ ràng): \n\n${contentToProcess}`;
  }

  // Show response box with loading indicator
  const responseContainer = document.getElementById('ai-response-container');
  const responseText = document.getElementById('ai-response-text');
  
  responseContainer.classList.remove('hidden');
  responseText.innerHTML = '<span class="animate-pulse">AI Agent đang suy nghĩ... Xin vui lòng đợi.</span>';

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: promptText
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    const resultText = data.candidates[0].content.parts[0].text;
    
    responseText.innerText = resultText;
  } catch (error) {
    console.error('AI Error:', error);
    responseText.innerHTML = `<span style="color: #ef4444">Lỗi kết nối với AI Agent: ${error.message}. Vui lòng kiểm tra lại API Key hoặc mạng internet.</span>`;
  }
}

// --- Backup Data & Import Data ---
function exportData() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `backup-todo-ai-${new Date().toISOString().slice(0,10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const imported = JSON.parse(evt.target.result);
      if (imported.tasks || imported.notes || imported.settings) {
        state.tasks = imported.tasks || [];
        state.notes = imported.notes || [];
        state.settings = { ...state.settings, ...imported.settings };
        saveState();
        initTheme();
        renderTasks();
        renderNotes();
        updateDashboardStats();
        alert('Khôi phục dữ liệu thành công!');
      } else {
        alert('File dữ liệu không đúng định dạng!');
      }
    } catch(err) {
      alert('Đã xảy ra lỗi khi đọc file dữ liệu: ' + err.message);
    }
  };
  reader.readAsText(file);
}

// --- Drag & Drop Reordering Controller ---
let draggedElement = null;

function attachDragEvents(selector) {
  const items = document.querySelectorAll(selector);
  items.forEach(item => {
    item.addEventListener('dragstart', handleDragStart);
    item.addEventListener('dragend', handleDragEnd);
    
    // Mobile Touch Reordering support
    item.addEventListener('touchstart', handleTouchStart, { passive: false });
    item.addEventListener('touchmove', handleTouchMove, { passive: false });
    item.addEventListener('touchend', handleTouchEnd);
  });
}

function handleDragStart(e) {
  draggedElement = this;
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd() {
  if (draggedElement) {
    draggedElement.classList.remove('dragging');
  }
  draggedElement = null;
}

// Initialize Drop zones on parent containers
function initDragDropContainer(container, itemSelector, onReorderCallback) {
  container.addEventListener('dragover', (e) => {
    e.preventDefault();
    const afterElement = getDragAfterElement(container, e.clientY, itemSelector);
    const dragging = document.querySelector('.dragging');
    if (!dragging) return;

    if (afterElement == null) {
      container.appendChild(dragging);
    } else {
      container.insertBefore(dragging, afterElement);
    }
  });

  container.addEventListener('drop', () => {
    // Gather all child ids
    const items = container.querySelectorAll(itemSelector);
    const orderedIds = Array.from(items).map(item => item.getAttribute('data-id'));
    onReorderCallback(orderedIds);
  });
}

// Find element under dragging point to insert before
function getDragAfterElement(container, y, itemSelector) {
  const draggableElements = [...container.querySelectorAll(`${itemSelector}:not(.dragging)`)];

  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) {
      return { offset: offset, element: child };
    } else {
      return closest;
    }
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// --- Touch Drag to Reorder Support ---
let touchStartY = 0;
let touchElement = null;

function handleTouchStart(e) {
  // Only drag if touch started on grip or anywhere on element but not on buttons/inputs
  if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select') || e.target.closest('.custom-checkbox')) {
    return;
  }
  
  touchElement = this;
  touchStartY = e.touches[0].clientY;
  
  // Set class styling with slight delay
  setTimeout(() => {
    if (touchElement) {
      touchElement.classList.add('dragging');
    }
  }, 100);
}

function handleTouchMove(e) {
  if (!touchElement) return;
  e.preventDefault(); // Stop default scroll

  const touchY = e.touches[0].clientY;
  const container = touchElement.parentNode;
  
  // Find item selector type (task-item or note-item)
  const itemSelector = touchElement.classList.contains('task-item') ? '.task-item' : '.note-item';
  const afterElement = getDragAfterElement(container, touchY, itemSelector);
  
  if (afterElement == null) {
    container.appendChild(touchElement);
  } else {
    container.insertBefore(touchElement, afterElement);
  }
}

function handleTouchEnd() {
  if (!touchElement) return;
  
  touchElement.classList.remove('dragging');
  
  const container = touchElement.parentNode;
  const itemSelector = touchElement.classList.contains('task-item') ? '.task-item' : '.note-item';
  const items = container.querySelectorAll(itemSelector);
  const orderedIds = Array.from(items).map(item => item.getAttribute('data-id'));
  
  // Trigger callback matching container
  if (container.id === 'todo-list-container') {
    // Save tasks order
    const newTasks = [];
    orderedIds.forEach((id, index) => {
      const task = state.tasks.find(t => t.id === id);
      if (task) {
        task.order = index;
        newTasks.push(task);
      }
    });
    state.tasks = newTasks;
    saveState();
    updateDashboardStats();
  } else if (container.id === 'notes-list-container') {
    // Save notes order
    const newNotes = [];
    orderedIds.forEach((id, index) => {
      const note = state.notes.find(n => n.id === id);
      if (note) {
        note.order = index;
        newNotes.push(note);
      }
    });
    state.notes = newNotes;
    saveState();
  }

  touchElement = null;
}

// --- Utilities ---
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}
