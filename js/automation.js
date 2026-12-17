/**
 * CYPHER // JARVIS OS - AUTOMATION DECK & TASK QUEUE
 * Manages quick system triggers, automation workflows, and running task queue
 */

import { audio } from './audio.js';

export class AutomationDeck {
  constructor(onExecuteCommand) {
    this.onExecute = onExecuteCommand;
    this.taskListEl = document.getElementById('task-queue-list');
    this.activeBadgeEl = document.getElementById('active-tasks-count');
    
    this.tasks = [
      { id: 1, title: 'Local Agent Watcher', status: 'RUNNING', badge: 'DAEMON' },
      { id: 2, title: 'System Sensor Poller', status: 'RUNNING', badge: 'SYNCED' }
    ];

    this.initActionButtons();
    this.renderTasks();
  }

  initActionButtons() {
    const actionButtons = document.querySelectorAll('.action-card');
    actionButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const cmdKey = btn.dataset.cmd;
        audio.playSfx('click');
        this.handleQuickAction(cmdKey);
      });
    });

    // Quick directive chip buttons
    const chips = document.querySelectorAll('.chip-btn');
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        const directive = chip.dataset.directive;
        audio.playSfx('click');
        if (this.onExecute) {
          this.onExecute(directive, 'nlp');
        }
      });
    });
  }

  handleQuickAction(cmdKey) {
    const actions = {
      open_terminal: {
        directive: 'Launch PowerShell prompt in workspace',
        command: 'Start-Process powershell',
        title: 'Launch PowerShell'
      },
      open_code: {
        directive: 'Open project in Visual Studio Code',
        command: 'code .',
        title: 'Launch VS Code'
      },
      open_browser: {
        directive: 'Launch web browser interface',
        command: 'Start-Process "https://www.google.com"',
        title: 'Open Web Browser'
      },
      open_explorer: {
        directive: 'Open Windows File Explorer at workspace',
        command: 'explorer.exe .',
        title: 'Open File Explorer'
      },
      mute_toggle: {
        directive: 'Toggle master audio volume mute',
        command: '(New-Object -ComObject WScript.Shell).SendKeys([char]173)',
        title: 'Mute Audio'
      },
      lock_screen: {
        directive: 'Lock Windows workstation screen',
        command: 'rundll32.exe user32.dll,LockWorkStation',
        title: 'Lock Screen'
      },
      clean_temp: {
        directive: 'Clean temporary cache files from system temp folder',
        command: 'Remove-Item -Path "$env:TEMP\\*" -Recurse -Force -ErrorAction SilentlyContinue',
        title: 'Purge Temp Files'
      },
      sys_health: {
        directive: 'Run comprehensive hardware and network diagnostic sweep',
        command: 'Get-ComputerInfo | Select-Object WindowsProductName, CsProcessors, OsHardwareAbstractionLayer',
        title: 'System Diagnostic'
      }
    };

    const action = actions[cmdKey];
    if (action) {
      // Add task to queue
      this.addTask(action.title, 'RUNNING');
      
      // Dispatch directive
      if (this.onExecute) {
        this.onExecute(action.directive, 'nlp');
      }
    }
  }

  addTask(title, status = 'RUNNING') {
    const task = {
      id: Date.now(),
      title,
      status,
      badge: 'TASK'
    };
    this.tasks.unshift(task);
    this.renderTasks();

    // Auto mark done after 3.5s
    setTimeout(() => {
      task.status = 'DONE';
      this.renderTasks();
      audio.playSfx('success');
    }, 3500);
  }

  renderTasks() {
    if (!this.taskListEl) return;
    this.taskListEl.innerHTML = '';

    const runningCount = this.tasks.filter(t => t.status === 'RUNNING').length;
    if (this.activeBadgeEl) {
      this.activeBadgeEl.textContent = `${runningCount} ACTIVE`;
    }

    this.tasks.slice(0, 4).forEach(task => {
      const item = document.createElement('div');
      item.className = 'task-queue-item';

      const isRunning = task.status === 'RUNNING';
      const statusClass = isRunning ? 'task-status-running' : 'task-status-done';
      const statusIcon = isRunning ? '⚡' : '✓';

      item.innerHTML = `
        <span class="task-name">${task.title}</span>
        <span class="${statusClass}">
          ${statusIcon} ${task.status}
        </span>
      `;
      this.taskListEl.appendChild(item);
    });
  }
}
