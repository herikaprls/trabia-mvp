/**
 * TabManager Class
 * Manages tab switching, active process selection, and event-driven UI updates
 * Provides centralized management of active process state across the application
 * @class TabManager
 */
class TabManager extends EventEmitter {
  /**
   * @private
   * @type {string|null}
   */
  #activeTab;

  /**
   * @private
   * @type {string|null}
   */
  #activeProcessNumber;

  /**
   * @private
   * @type {Object|null}
   */
  #activeProcess;

  /**
   * @private
   * @type {ProcessManager}
   */
  #processManager;

  /**
   * @private
   * @type {AppSettings}
   */
  #appSettings;

  /**
   * Storage key for active process
   * @type {string}
   */
  static ACTIVE_PROCESS_STORAGE_KEY = 'hprls_active_process';

  /**
   * Available tabs in the application
   * @type {string[]}
   */
  static AVAILABLE_TABS = ['dados-peticao', 'meus-processos', 'trabia-chat'];

  /**
   * Constructor - initializes TabManager with dependencies
   * @param {ProcessManager} processManager - Instance of ProcessManager for process data retrieval
   * @param {AppSettings} appSettings - Instance of AppSettings for persistent storage
   * @throws {Error} If required dependencies are not provided
   */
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

    // Load persisted active process on startup
    this._loadPersistedActiveProcess();
  }

  /**
   * Switches to a different tab
   * @param {string} tabName - Name of the tab to switch to
   * @returns {boolean} True if switch was successful
   * @throws {Error} If tabName is invalid
   */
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

  /**
   * Gets the currently active tab
   * @returns {string} Current tab name
   */
  getCurrentTab() {
    return this.#activeTab;
  }

  /**
   * Gets the currently selected process object
   * Queries ProcessManager for full process data
   * @returns {Object|null} Process object or null if no process selected
   */
  getActiveProcess() {
    // If we have a process number, fetch the full process data
    if (this.#activeProcessNumber) {
      const process = this.#processManager.read(this.#activeProcessNumber);
      if (process) {
        this.#activeProcess = process;
        return process;
      }
    }

    return null;
  }

  /**
   * Gets minimal selection data (processNumber + metadata)
   * Used for quick checks without full data load
   * @returns {Object|null} Selection data with processNumber, lastSelected, timestamp or null
   */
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

  /**
   * Sets the active/selected process
   * Validates process number format, persists to localStorage, and emits events
   * @param {string} processNumber - Process number to set as active
   * @returns {void}
   * @throws {Error} If process number is invalid or process not found
   */
  setActiveProcess(processNumber) {
    // Validate that the process exists in ProcessManager
    const process = this.#processManager.read(processNumber);
    if (!process) {
      throw new Error(`Process not found: ${processNumber}`);
    }

    // Set active process
    this.#activeProcessNumber = processNumber;
    this.#activeProcess = process;

    // Persist to localStorage
    this._persistActiveProcess(processNumber);

    // Update AppSettings
    try {
      this.#appSettings.setSetting('lastActiveProcess', processNumber);
    } catch (error) {
      console.warn('Failed to update AppSettings with active process:', error);
    }

    // Emit event with full process data and metadata
    this.emit('activeProcessChanged', {
      processNumber: processNumber,
      process: process,
      timestamp: new Date().toISOString(),
      action: 'selected',
    });
  }

  /**
   * Clears the active process selection
   * Deselects current process, emits event, and clears persistent storage
   * @returns {void}
   */
  clearActiveProcess() {
    const previousProcess = this.#activeProcessNumber;

    this.#activeProcessNumber = null;
    this.#activeProcess = null;

    // Clear from localStorage
    this._clearPersistedActiveProcess();

    // Update AppSettings
    try {
      this.#appSettings.setSetting('lastActiveProcess', null);
    } catch (error) {
      console.warn('Failed to clear active process from AppSettings:', error);
    }

    // Emit event with null to indicate cleared state
    this.emit('activeProcessChanged', {
      processNumber: null,
      process: null,
      timestamp: new Date().toISOString(),
      action: 'cleared',
      previousProcess: previousProcess,
    });
  }

  /**
   * Adds an event listener for specific events
   * Supports 'activeProcessChanged' and 'tabChanged' events
   * @param {string} eventName - Name of the event to listen for
   * @param {Function} callback - Callback function (receives event data as parameter)
   * @returns {void}
   */
  addEventListener(eventName, callback) {
    // Use parent class EventEmitter's 'on' method
    this.on(eventName, callback);
  }

  /**
   * Removes an event listener
   * @param {string} eventName - Name of the event to stop listening for
   * @param {Function} callback - The callback function to remove
   * @returns {void}
   */
  removeEventListener(eventName, callback) {
    // Use parent class EventEmitter's 'off' method
    this.off(eventName, callback);
  }

  /**
   * Loads persisted active process from localStorage on startup
   * Attempts to restore the last selected process if available
   * @private
   */
  _loadPersistedActiveProcess() {
    try {
      // Try to get from localStorage
      const stored = localStorage.getItem(TabManager.ACTIVE_PROCESS_STORAGE_KEY);
      if (stored) {
        try {
          const data = JSON.parse(stored);
          if (data && data.processNumber) {
            const process = this.#processManager.read(data.processNumber);
            if (process) {
              this.#activeProcessNumber = data.processNumber;
              this.#activeProcess = process;
              return;
            }
          }
        } catch (parseError) {
          console.warn('Failed to parse persisted active process:', parseError);
        }
      }

      // Fall back to AppSettings if available
      const lastActiveFromSettings = this.#appSettings.getSetting('lastActiveProcess');
      if (lastActiveFromSettings) {
        const process = this.#processManager.read(lastActiveFromSettings);
        if (process) {
          this.#activeProcessNumber = lastActiveFromSettings;
          this.#activeProcess = process;
        }
      }
    } catch (error) {
      console.warn('Error loading persisted active process:', error);
    }
  }

  /**
   * Persists the active process to localStorage
   * @param {string} processNumber - Process number to persist
   * @private
   */
  _persistActiveProcess(processNumber) {
    try {
      const data = {
        processNumber: processNumber,
        timestamp: new Date().toISOString(),
      };
      localStorage.setItem(
        TabManager.ACTIVE_PROCESS_STORAGE_KEY,
        JSON.stringify(data)
      );
    } catch (error) {
      console.error('Failed to persist active process:', error);
    }
  }

  /**
   * Clears the persisted active process from localStorage
   * @private
   */
  _clearPersistedActiveProcess() {
    try {
      localStorage.removeItem(TabManager.ACTIVE_PROCESS_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear persisted active process:', error);
    }
  }

  /**
   * Gets the current layout mode based on viewport size
   * Used for responsive design decisions
   * @returns {string} 'desktop' | 'tablet' | 'mobile'
   */
  getLayoutMode() {
    const width = window.innerWidth;

    if (width > 1200) {
      return 'desktop';
    } else if (width >= 768) {
      return 'tablet';
    } else {
      return 'mobile';
    }
  }

  /**
   * Loads a process into the form by switching to 'dados-peticao' tab
   * and optionally pre-filling form fields
   * @param {string} processNumber - Process number to load
   * @param {Object} options - Configuration options
   * @param {boolean} options.switchTab - Whether to switch to dados-peticao tab (default: true)
   * @param {Function} options.onFormFilled - Callback when form is filled
   * @returns {Object|null} Process object if found and loaded, null otherwise
   */
  loadProcessIntoForm(processNumber, options = {}) {
    const { switchTab: shouldSwitch = true, onFormFilled = null } = options;

    // Get the process
    const process = this.#processManager.read(processNumber);
    if (!process) {
      return null;
    }

    // Set as active if not already
    if (this.#activeProcessNumber !== processNumber) {
      this.setActiveProcess(processNumber);
    }

    // Switch to dados-peticao tab if requested
    if (shouldSwitch) {
      this.switchTab('dados-peticao');
    }

    // Emit event for form pre-population
    this.emit('processLoadedForForm', {
      processNumber: processNumber,
      process: process,
      timestamp: new Date().toISOString(),
      callback: onFormFilled,
    });

    return process;
  }

  /**
   * Checks if a process is currently selected
   * @param {string} processNumber - Process number to check
   * @returns {boolean} True if the given process is active
   */
  isProcessActive(processNumber) {
    return this.#activeProcessNumber === processNumber;
  }

  /**
   * Gets all listener callbacks for a specific event
   * Useful for debugging and testing
   * @param {string} eventName - Event name
   * @returns {Function[]} Array of listener callbacks
   * @private
   */
  getEventListeners(eventName) {
    return this._events[eventName] || [];
  }

  /**
   * Removes all event listeners
   * Primarily for cleanup when destroying the TabManager
   * @param {string} [eventName] - Specific event to clear (all if not specified)
   * @returns {void}
   */
  clearEventListeners(eventName) {
    if (eventName) {
      this.off(eventName, null);
    } else {
      this.removeAllListeners();
    }
  }

  /**
   * Gets debug information about current state
   * Useful for troubleshooting
   * @returns {Object} Debug information
   */
  getDebugInfo() {
    return {
      currentTab: this.#activeTab,
      activeProcessNumber: this.#activeProcessNumber,
      activeProcess: this.#activeProcess ? {
        number: this.#activeProcess.process_number,
        status: this.#activeProcess.status,
        claimant: this.#activeProcess.claimant_name,
        defendant: this.#activeProcess.defendant_name,
      } : null,
      layoutMode: this.getLayoutMode(),
      eventListeners: {
        activeProcessChanged: this.listenerCount('activeProcessChanged'),
        tabChanged: this.listenerCount('tabChanged'),
        processLoadedForForm: this.listenerCount('processLoadedForForm'),
      },
    };
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TabManager;
}
