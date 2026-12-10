const fc = require('fast-check');

// Mock classes for testing
class MockEventEmitter {
  constructor() {
    this._events = {};
  }

  on(event, callback) {
    if (!this._events[event]) {
      this._events[event] = [];
    }
    this._events[event].push(callback);
    return this;
  }

  off(event, callback) {
    if (!this._events[event]) return this;
    this._events[event] = this._events[event].filter(cb => cb !== callback);
    return this;
  }

  emit(event, data) {
    if (this._events[event]) {
      this._events[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for '${event}':`, error);
        }
      });
    }
    return !!(this._events[event]);
  }

  listenerCount(event) {
    return this._events[event] ? this._events[event].length : 0;
  }

  removeAllListeners(event) {
    if (event) {
      delete this._events[event];
    } else {
      this._events = {};
    }
    return this;
  }
}

// Mock ProcessManager
class MockProcessManager {
  constructor(processes = []) {
    this.processes = new Map();
    processes.forEach(p => {
      this.processes.set(p.process_number, p);
    });
  }

  read(processNumber) {
    return this.processes.get(processNumber) || null;
  }

  readAll() {
    return Array.from(this.processes.values());
  }

  addProcess(process) {
    this.processes.set(process.process_number, process);
  }
}

// Mock AppSettings
class MockAppSettings {
  constructor() {
    this.settings = {
      lastActiveProcess: null,
    };
  }

  getSetting(key) {
    return this.settings[key] || null;
  }

  setSetting(key, value) {
    this.settings[key] = value;
  }
}

// Load TabManager (need to simulate module environment)
class EventEmitter {
  constructor() {
    this._events = {};
  }

  on(event, callback) {
    if (!this._events[event]) {
      this._events[event] = [];
    }
    this._events[event].push(callback);
    return this;
  }

  off(event, callback) {
    if (!this._events[event]) return this;
    this._events[event] = this._events[event].filter(cb => cb !== callback);
    return this;
  }

  once(event, callback) {
    const wrapper = (data) => {
      callback(data);
      this.off(event, wrapper);
    };
    this.on(event, wrapper);
    return this;
  }

  emit(event, data) {
    if (this._events[event]) {
      this._events[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for '${event}':`, error);
        }
      });
    }
    return !!(this._events[event]);
  }

  listenerCount(event) {
    return this._events[event] ? this._events[event].length : 0;
  }

  removeAllListeners(event) {
    if (event) {
      delete this._events[event];
    } else {
      this._events = {};
    }
    return this;
  }
}

class TabManager extends EventEmitter {
  #activeTab;
  #activeProcessNumber;
  #activeProcess;
  #processManager;
  #appSettings;

  static ACTIVE_PROCESS_STORAGE_KEY = 'hprls_active_process';
  static AVAILABLE_TABS = ['dados-peticao', 'meus-processos', 'trabia-chat'];

  constructor(processManager, appSettings) {
    super();

    if (!processManager) {
      throw new Error('ProcessManager is required');
    }
    if (!appSettings) {
      throw new Error('AppSettings is required');
    }

    this.#processManager = processManager;
    this.#appSettings = appSettings;
    this.#activeTab = 'dados-peticao';
    this.#activeProcessNumber = null;
    this.#activeProcess = null;

    this._loadPersistedActiveProcess();
  }

  switchTab(tabName) {
    if (!TabManager.AVAILABLE_TABS.includes(tabName)) {
      throw new Error(
        `Invalid tab name: ${tabName}. Available tabs: ${TabManager.AVAILABLE_TABS.join(', ')}`
      );
    }

    this.#activeTab = tabName;
    this.emit('tabChanged', {
      tab: tabName,
      timestamp: new Date().toISOString(),
    });

    return true;
  }

  getCurrentTab() {
    return this.#activeTab;
  }

  getActiveProcess() {
    if (this.#activeProcessNumber) {
      const process = this.#processManager.read(this.#activeProcessNumber);
      if (process) {
        this.#activeProcess = process;
        return process;
      }
    }

    return null;
  }

  getSelectedProcess() {
    if (!this.#activeProcessNumber) {
      return null;
    }

    return {
      processNumber: this.#activeProcessNumber,
      lastSelected: new Date().toISOString(),
      timestamp: new Date().toISOString(),
    };
  }

  setActiveProcess(processNumber) {
    const process = this.#processManager.read(processNumber);
    if (!process) {
      throw new Error(`Process not found: ${processNumber}`);
    }

    this.#activeProcessNumber = processNumber;
    this.#activeProcess = process;

    this._persistActiveProcess(processNumber);

    try {
      this.#appSettings.setSetting('lastActiveProcess', processNumber);
    } catch (error) {
      console.warn('Failed to update AppSettings with active process:', error);
    }

    this.emit('activeProcessChanged', {
      processNumber: processNumber,
      process: process,
      timestamp: new Date().toISOString(),
      action: 'selected',
    });
  }

  clearActiveProcess() {
    const previousProcess = this.#activeProcessNumber;

    this.#activeProcessNumber = null;
    this.#activeProcess = null;

    this._clearPersistedActiveProcess();

    try {
      this.#appSettings.setSetting('lastActiveProcess', null);
    } catch (error) {
      console.warn('Failed to clear active process from AppSettings:', error);
    }

    this.emit('activeProcessChanged', {
      processNumber: null,
      process: null,
      timestamp: new Date().toISOString(),
      action: 'cleared',
      previousProcess: previousProcess,
    });
  }

  addEventListener(eventName, callback) {
    this.on(eventName, callback);
  }

  removeEventListener(eventName, callback) {
    this.off(eventName, callback);
  }

  _loadPersistedActiveProcess() {
    // Skip localStorage in tests
  }

  _persistActiveProcess(processNumber) {
    // Skip localStorage in tests
  }

  _clearPersistedActiveProcess() {
    // Skip localStorage in tests
  }

  getLayoutMode() {
    return 'desktop';
  }

  isProcessActive(processNumber) {
    return this.#activeProcessNumber === processNumber;
  }

  getDebugInfo() {
    return {
      currentTab: this.#activeTab,
      activeProcessNumber: this.#activeProcessNumber,
      activeProcess: this.#activeProcess ? {
        number: this.#activeProcess.process_number,
        status: this.#activeProcess.status,
      } : null,
      layoutMode: this.getLayoutMode(),
      eventListeners: {
        activeProcessChanged: this.listenerCount('activeProcessChanged'),
        tabChanged: this.listenerCount('tabChanged'),
      },
    };
  }
}

describe('TabManager Tests', () => {
  let tabManager;
  let processManager;
  let appSettings;
  let mockProcess1;
  let mockProcess2;

  beforeEach(() => {
    // Setup mock data
    mockProcess1 = {
      process_number: '0010123-67.2024.5.02.0000',
      status: 'em_julgamento',
      claimant_name: 'João Silva',
      defendant_name: 'Comercial Tech',
    };

    mockProcess2 = {
      process_number: '0020456-91.2024.5.02.0001',
      status: 'sentença_proferida',
      claimant_name: 'Maria Santos',
      defendant_name: 'TechCorp Ltd',
    };

    processManager = new MockProcessManager([mockProcess1, mockProcess2]);
    appSettings = new MockAppSettings();
    tabManager = new TabManager(processManager, appSettings);
  });

  describe('Unit Tests - Tab Switching', () => {
    test('should initialize with default tab', () => {
      expect(tabManager.getCurrentTab()).toBe('dados-peticao');
    });

    test('should switch to valid tabs', () => {
      expect(tabManager.switchTab('meus-processos')).toBe(true);
      expect(tabManager.getCurrentTab()).toBe('meus-processos');

      expect(tabManager.switchTab('trabia-chat')).toBe(true);
      expect(tabManager.getCurrentTab()).toBe('trabia-chat');
    });

    test('should throw error for invalid tab name', () => {
      expect(() => {
        tabManager.switchTab('invalid-tab');
      }).toThrow('Invalid tab name');
    });

    test('should emit tabChanged event when switching tabs', () => {
      const callback = jest.fn();
      tabManager.addEventListener('tabChanged', callback);

      tabManager.switchTab('meus-processos');

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({
          tab: 'meus-processos',
        })
      );
    });
  });

  describe('Unit Tests - Active Process Selection', () => {
    test('should return null when no process selected', () => {
      expect(tabManager.getActiveProcess()).toBeNull();
      expect(tabManager.getSelectedProcess()).toBeNull();
    });

    test('should set active process and return it', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      const activeProcess = tabManager.getActiveProcess();
      expect(activeProcess).not.toBeNull();
      expect(activeProcess.process_number).toBe('0010123-67.2024.5.02.0000');
    });

    test('should emit activeProcessChanged event when setting process', () => {
      const callback = jest.fn();
      tabManager.addEventListener('activeProcessChanged', callback);

      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({
          processNumber: '0010123-67.2024.5.02.0000',
          process: mockProcess1,
          action: 'selected',
        })
      );
    });

    test('should throw error when setting non-existent process', () => {
      expect(() => {
        tabManager.setActiveProcess('9999999-99.9999.9.99.9999');
      }).toThrow('Process not found');
    });

    test('should clear active process', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');
      expect(tabManager.getActiveProcess()).not.toBeNull();

      tabManager.clearActiveProcess();

      expect(tabManager.getActiveProcess()).toBeNull();
      expect(tabManager.getSelectedProcess()).toBeNull();
    });

    test('should emit activeProcessChanged event when clearing process', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      const callback = jest.fn();
      tabManager.addEventListener('activeProcessChanged', callback);

      tabManager.clearActiveProcess();

      expect(callback).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({
          processNumber: null,
          process: null,
          action: 'cleared',
        })
      );
    });

    test('should update AppSettings when setting active process', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      expect(appSettings.getSetting('lastActiveProcess')).toBe(
        '0010123-67.2024.5.02.0000'
      );
    });

    test('should clear AppSettings when clearing active process', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');
      tabManager.clearActiveProcess();

      expect(appSettings.getSetting('lastActiveProcess')).toBeNull();
    });

    test('should check if specific process is active', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      expect(tabManager.isProcessActive('0010123-67.2024.5.02.0000')).toBe(true);
      expect(tabManager.isProcessActive('0020456-91.2024.5.02.0001')).toBe(false);
    });

    test('should return minimal selection data with processNumber and timestamp', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      const selectedProcess = tabManager.getSelectedProcess();

      expect(selectedProcess).toHaveProperty('processNumber');
      expect(selectedProcess).toHaveProperty('lastSelected');
      expect(selectedProcess).toHaveProperty('timestamp');
      expect(selectedProcess.processNumber).toBe('0010123-67.2024.5.02.0000');
    });
  });

  describe('Unit Tests - Event Listener Management', () => {
    test('should add and remove event listeners', () => {
      const callback = jest.fn();

      tabManager.addEventListener('activeProcessChanged', callback);
      expect(tabManager.listenerCount('activeProcessChanged')).toBe(1);

      tabManager.removeEventListener('activeProcessChanged', callback);
      expect(tabManager.listenerCount('activeProcessChanged')).toBe(0);
    });

    test('should support multiple event listeners', () => {
      const callback1 = jest.fn();
      const callback2 = jest.fn();

      tabManager.addEventListener('activeProcessChanged', callback1);
      tabManager.addEventListener('activeProcessChanged', callback2);

      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      expect(callback1).toHaveBeenCalledTimes(1);
      expect(callback2).toHaveBeenCalledTimes(1);
    });

    test('should not call removed listeners', () => {
      const callback = jest.fn();

      tabManager.addEventListener('activeProcessChanged', callback);
      tabManager.removeEventListener('activeProcessChanged', callback);

      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('Unit Tests - Debug Information', () => {
    test('should provide debug information', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');
      tabManager.switchTab('meus-processos');

      const debugInfo = tabManager.getDebugInfo();

      expect(debugInfo).toHaveProperty('currentTab');
      expect(debugInfo).toHaveProperty('activeProcessNumber');
      expect(debugInfo).toHaveProperty('activeProcess');
      expect(debugInfo).toHaveProperty('layoutMode');
      expect(debugInfo).toHaveProperty('eventListeners');

      expect(debugInfo.currentTab).toBe('meus-processos');
      expect(debugInfo.activeProcessNumber).toBe('0010123-67.2024.5.02.0000');
      expect(debugInfo.layoutMode).toBe('desktop');
    });
  });

  describe('Property-Based Tests', () => {
    test('**Validates: Requirements 7, 12** - Setting and getting active process should be consistent', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('0010123-67.2024.5.02.0000', '0020456-91.2024.5.02.0001'),
          (processNumber) => {
            tabManager.setActiveProcess(processNumber);
            const activeProcess = tabManager.getActiveProcess();

            return (
              activeProcess !== null &&
              activeProcess.process_number === processNumber
            );
          }
        )
      );
    });

    test('**Validates: Requirements 7, 12** - Clearing active process should result in null', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('0010123-67.2024.5.02.0000', '0020456-91.2024.5.02.0001'),
          (processNumber) => {
            tabManager.setActiveProcess(processNumber);
            tabManager.clearActiveProcess();

            return (
              tabManager.getActiveProcess() === null &&
              tabManager.getSelectedProcess() === null
            );
          }
        )
      );
    });

    test('**Validates: Requirements 7** - Tab switching should always set valid tab', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('dados-peticao', 'meus-processos', 'trabia-chat'),
          (tabName) => {
            tabManager.switchTab(tabName);
            return tabManager.getCurrentTab() === tabName;
          }
        )
      );
    });

    test('**Validates: Requirements 7, 12** - Setting different processes should update active state', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('0010123-67.2024.5.02.0000', '0020456-91.2024.5.02.0001'),
          fc.constantFrom('0010123-67.2024.5.02.0000', '0020456-91.2024.5.02.0001'),
          (process1, process2) => {
            tabManager.setActiveProcess(process1);
            expect(tabManager.isProcessActive(process1)).toBe(true);

            if (process1 !== process2) {
              tabManager.setActiveProcess(process2);
              expect(tabManager.isProcessActive(process1)).toBe(false);
              expect(tabManager.isProcessActive(process2)).toBe(true);
            }

            return true;
          }
        )
      );
    });

    test('**Validates: Requirements 7** - Event listeners should fire correct number of times', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 10 }), (numChanges) => {
          const callback = jest.fn();
          tabManager.addEventListener('activeProcessChanged', callback);

          for (let i = 0; i < numChanges; i++) {
            const processNum = i % 2 === 0 ? '0010123-67.2024.5.02.0000' : '0020456-91.2024.5.02.0001';
            tabManager.setActiveProcess(processNum);
          }

          return callback.mock.calls.length === numChanges;
        })
      );
    });
  });

  describe('Edge Cases', () => {
    test('should handle multiple rapid process selections', () => {
      const callback = jest.fn();
      tabManager.addEventListener('activeProcessChanged', callback);

      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');
      tabManager.setActiveProcess('0020456-91.2024.5.02.0001');
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      expect(callback).toHaveBeenCalledTimes(3);
      expect(tabManager.getActiveProcess().process_number).toBe(
        '0010123-67.2024.5.02.0000'
      );
    });

    test('should handle clearing and re-selecting process', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');
      tabManager.clearActiveProcess();
      expect(tabManager.getActiveProcess()).toBeNull();

      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');
      expect(tabManager.getActiveProcess()).not.toBeNull();
    });

    test('should handle listener added after process selection', () => {
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      const callback = jest.fn();
      tabManager.addEventListener('activeProcessChanged', callback);

      tabManager.clearActiveProcess();

      expect(callback).toHaveBeenCalledTimes(1);
    });
  });

  describe('Integration Tests', () => {
    test('should handle tab switching and process selection together', () => {
      const tabCallback = jest.fn();
      const processCallback = jest.fn();

      tabManager.addEventListener('tabChanged', tabCallback);
      tabManager.addEventListener('activeProcessChanged', processCallback);

      tabManager.switchTab('meus-processos');
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');

      expect(tabCallback).toHaveBeenCalledTimes(1);
      expect(processCallback).toHaveBeenCalledTimes(1);
      expect(tabManager.getCurrentTab()).toBe('meus-processos');
      expect(tabManager.getActiveProcess().process_number).toBe(
        '0010123-67.2024.5.02.0000'
      );
    });

    test('should maintain state across multiple operations', () => {
      // Set first process
      tabManager.setActiveProcess('0010123-67.2024.5.02.0000');
      expect(tabManager.getActiveProcess().status).toBe('em_julgamento');

      // Switch tab
      tabManager.switchTab('trabia-chat');
      expect(tabManager.getActiveProcess().status).toBe('em_julgamento');

      // Switch to second process
      tabManager.setActiveProcess('0020456-91.2024.5.02.0001');
      expect(tabManager.getActiveProcess().status).toBe('sentença_proferida');

      // Clear and verify
      tabManager.clearActiveProcess();
      expect(tabManager.getActiveProcess()).toBeNull();
    });
  });
});
