/**
 * Logger Utility
 * Handles logging to console in development and localStorage in production
 */

/**
 * Logger class for managing application logging
 * Routes logs to console in dev and localStorage in production
 */
class Logger {
  /**
   * @param {string} [namespace='App'] - Namespace for logs
   * @param {boolean} [isDev=false] - Whether running in development mode
   */
  constructor(namespace = 'App', isDev = false) {
    this.namespace = namespace;
    this.isDev = isDev || this._detectDevMode();
    this.maxStorageLogs = 100;
    this._ensureStorageAvailable();
  }

  /**
   * Detects if running in development mode
   * @private
   * @returns {boolean} True if in development mode
   */
  _detectDevMode() {
    return (
      typeof window !== 'undefined' &&
      (window.location?.hostname === 'localhost' ||
        window.location?.hostname === '127.0.0.1' ||
        process?.env?.NODE_ENV === 'development')
    );
  }

  /**
   * Checks if localStorage is available
   * @private
   * @returns {boolean} True if localStorage is accessible
   */
  _ensureStorageAvailable() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      this._storageAvailable = true;
    } catch (e) {
      this._storageAvailable = false;
    }
  }

  /**
   * Formats a log message with timestamp and namespace
   * @private
   * @param {string} level - Log level (INFO, WARN, ERROR, DEBUG)
   * @param {string} msg - Log message
   * @returns {Object} Formatted log object
   */
  _formatMessage(level, msg) {
    const timestamp = new Date().toISOString();
    return {
      timestamp,
      level,
      namespace: this.namespace,
      message: msg
    };
  }

  /**
   * Stores log in localStorage (production mode)
   * @private
   * @param {Object} logObj - Formatted log object
   */
  _storeLog(logObj) {
    if (!this._storageAvailable) return;

    try {
      const logsKey = `logs_${this.namespace}`;
      const logs = JSON.parse(localStorage.getItem(logsKey) || '[]');

      logs.push(logObj);

      // Keep only recent logs to prevent storage overflow
      if (logs.length > this.maxStorageLogs) {
        logs.shift();
      }

      localStorage.setItem(logsKey, JSON.stringify(logs));
    } catch (e) {
      // Fail silently if storage quota exceeded
      console.warn('Failed to store log in localStorage');
    }
  }

  /**
   * Logs an info level message
   * @param {string} msg - Message to log
   * @param {*} [data] - Optional data to log
   */
  info(msg, data) {
    const logObj = this._formatMessage('INFO', msg);
    
    if (this.isDev) {
      console.log(`[${logObj.namespace}]`, msg, data || '');
    } else {
      this._storeLog(logObj);
    }
  }

  /**
   * Logs a warning level message
   * @param {string} msg - Message to log
   * @param {*} [data] - Optional data to log
   */
  warn(msg, data) {
    const logObj = this._formatMessage('WARN', msg);
    
    if (this.isDev) {
      console.warn(`[${logObj.namespace}]`, msg, data || '');
    } else {
      this._storeLog(logObj);
    }
  }

  /**
   * Logs an error level message
   * @param {string} msg - Message to log
   * @param {*} [data] - Optional error or data to log
   */
  error(msg, data) {
    const logObj = this._formatMessage('ERROR', msg);
    
    if (this.isDev) {
      console.error(`[${logObj.namespace}]`, msg, data || '');
    } else {
      this._storeLog(logObj);
    }
  }

  /**
   * Logs a debug level message (only shown in development)
   * @param {string} msg - Message to log
   * @param {*} [data] - Optional data to log
   */
  debug(msg, data) {
    if (!this.isDev) return;

    const logObj = this._formatMessage('DEBUG', msg);
    console.debug(`[${logObj.namespace}]`, msg, data || '');
  }

  /**
   * Gets all logs from localStorage
   * @returns {Array} Array of log objects
   */
  getLogs() {
    if (!this._storageAvailable) return [];

    try {
      const logsKey = `logs_${this.namespace}`;
      return JSON.parse(localStorage.getItem(logsKey) || '[]');
    } catch (e) {
      return [];
    }
  }

  /**
   * Clears all logs from localStorage
   */
  clearLogs() {
    if (!this._storageAvailable) return;

    try {
      const logsKey = `logs_${this.namespace}`;
      localStorage.removeItem(logsKey);
    } catch (e) {
      // Fail silently
    }
  }

  /**
   * Exports logs as JSON string
   * @returns {string} JSON string of logs
   */
  exportLogs() {
    const logs = this.getLogs();
    return JSON.stringify(logs, null, 2);
  }

  /**
   * Sets the namespace for new Logger instances
   * @param {string} namespace - New namespace
   */
  setNamespace(namespace) {
    this.namespace = namespace;
  }

  /**
   * Sets development mode
   * @param {boolean} isDev - Whether in development mode
   */
  setDevMode(isDev) {
    this.isDev = isDev;
  }
}

// Global logger instance
let globalLogger = null;

/**
 * Gets or creates the global logger instance
 * @param {string} [namespace='App'] - Namespace for the logger
 * @param {boolean} [isDev] - Development mode flag
 * @returns {Logger} The global logger instance
 */
function getLogger(namespace = 'App', isDev) {
  if (!globalLogger) {
    globalLogger = new Logger(namespace, isDev);
  }
  return globalLogger;
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Logger, getLogger };
}
