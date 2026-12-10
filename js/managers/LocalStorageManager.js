/**
 * LocalStorageManager - Manages browser localStorage for HPRLS MVP
 * 
 * Provides schema-validated storage, backup/restore functionality,
 * and handles offline scenarios with quota management.
 */
class LocalStorageManager {
  /**
   * Schema definition for HPRLS storage keys
   * Defines structure, types, and constraints for stored data
   * @type {Object}
   */
  static SCHEMA = {
    hprls_saved_processes: {
      type: 'array',
      maxItems: 10000,
      description: 'Array of saved legal process records'
    },
    hprls_process_chats: {
      type: 'object',
      description: 'Object mapping process IDs to chat histories'
    },
    hprls_process_documents: {
      type: 'object',
      description: 'Object mapping process IDs to associated documents'
    },
    hprls_process_cache: {
      type: 'object',
      description: 'Object caching processed data for performance'
    },
    hprls_app_settings: {
      type: 'object',
      description: 'Application configuration and user preferences'
    }
  };

  /**
   * Approximate storage size limit in bytes (5MB for safety margin)
   * Most browsers allow 5-10MB, we use conservative limit
   * @type {number}
   */
  static STORAGE_LIMIT = 5 * 1024 * 1024;

  /**
   * Constructor initializes LocalStorageManager
   * Checks browser localStorage availability
   * @throws {Error} If localStorage is not available
   */
  constructor() {
    if (!this._isStorageAvailable()) {
      throw new Error('localStorage is not available in this environment');
    }
    this.storageKey = 'hprls_';
    this.backupPrefix = 'hprls_backup_';
  }

  /**
   * Checks if localStorage is available and writable
   * @private
   * @returns {boolean} True if localStorage is available
   */
  _isStorageAvailable() {
    try {
      const test = '__localStorage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Retrieves and parses a value from localStorage
   * 
   * @param {string} key - The storage key (e.g., 'hprls_saved_processes')
   * @returns {*} The parsed value, or null if key doesn't exist
   * @throws {Error} If JSON parsing fails
   * 
   * @example
   * const processes = manager.getKey('hprls_saved_processes');
   */
  getKey(key) {
    try {
      const item = localStorage.getItem(key);
      if (item === null) {
        return null;
      }
      return JSON.parse(item);
    } catch (error) {
      console.error(`Error retrieving key "${key}":`, error);
      throw new Error(`Failed to parse stored data for key "${key}": ${error.message}`);
    }
  }

  /**
   * Serializes and stores a value in localStorage
   * 
   * @param {string} key - The storage key
   * @param {*} value - The value to store (will be JSON serialized)
   * @throws {Error} If quota is exceeded or if value cannot be serialized
   * 
   * @example
   * manager.setKey('hprls_app_settings', { theme: 'dark', language: 'pt-BR' });
   */
  setKey(key, value) {
    try {
      const serialized = JSON.stringify(value);
      
      // Check if adding this would exceed quota
      const currentSize = this.getSize();
      if (currentSize + serialized.length > LocalStorageManager.STORAGE_LIMIT) {
        throw new Error(
          `Storage quota exceeded. Current: ${currentSize} bytes, ` +
          `Limit: ${LocalStorageManager.STORAGE_LIMIT} bytes`
        );
      }

      localStorage.setItem(key, serialized);
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        throw new Error(
          `localStorage quota exceeded. Try clearing old process data or chats.`
        );
      }
      throw new Error(`Failed to store data for key "${key}": ${error.message}`);
    }
  }

  /**
   * Removes a key from localStorage
   * 
   * @param {string} key - The storage key to delete
   * @returns {boolean} True if key existed and was deleted
   * 
   * @example
   * manager.deleteKey('hprls_process_cache');
   */
  deleteKey(key) {
    if (localStorage.getItem(key) !== null) {
      localStorage.removeItem(key);
      return true;
    }
    return false;
  }

  /**
   * Clears all HPRLS-prefixed keys from localStorage
   * Useful for resetting application state or freeing space
   * 
   * @returns {number} Number of keys cleared
   * 
   * @example
   * const cleared = manager.clear();
   * console.log(`Cleared ${cleared} storage keys`);
   */
  clear() {
    let cleared = 0;
    const keys = this.getAllKeys();
    
    keys.forEach(key => {
      localStorage.removeItem(key);
      cleared++;
    });

    return cleared;
  }

  /**
   * Calculates approximate storage usage in bytes
   * Sums the size of all HPRLS keys and their values
   * 
   * @returns {number} Approximate storage usage in bytes
   * 
   * @example
   * const sizeInBytes = manager.getSize();
   * const sizeInMB = (sizeInBytes / (1024 * 1024)).toFixed(2);
   * console.log(`Using ${sizeInMB}MB of storage`);
   */
  getSize() {
    let totalSize = 0;
    
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith(this.storageKey)) {
        const value = localStorage.getItem(key);
        // Count both key and value in size estimation
        totalSize += key.length + (value ? value.length : 0);
      }
    });

    return totalSize;
  }

  /**
   * Retrieves all HPRLS-prefixed storage keys
   * 
   * @returns {string[]} Array of all hprls_* keys currently stored
   * 
   * @example
   * const keys = manager.getAllKeys();
   * console.log('Stored keys:', keys);
   */
  getAllKeys() {
    const keys = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.storageKey)) {
        keys.push(key);
      }
    }

    return keys;
  }

  /**
   * Validates stored data against the defined schema
   * Checks types, constraints, and data integrity
   * 
   * @returns {Object} Validation result with isValid boolean and errors array
   * 
   * @example
   * const validation = manager.validateSchema();
   * if (!validation.isValid) {
   *   console.error('Validation errors:', validation.errors);
   * }
   */
  validateSchema() {
    const result = {
      isValid: true,
      errors: [],
      warnings: []
    };

    Object.entries(LocalStorageManager.SCHEMA).forEach(([key, schema]) => {
      try {
        const value = this.getKey(key);

        // Check if required keys are present
        if (value === null) {
          result.warnings.push(`Missing key: ${key}`);
          return;
        }

        // Type validation
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== schema.type) {
          result.isValid = false;
          result.errors.push(
            `Invalid type for "${key}": expected ${schema.type}, got ${actualType}`
          );
        }

        // Array constraint validation
        if (schema.type === 'array' && schema.maxItems) {
          if (Array.isArray(value) && value.length > schema.maxItems) {
            result.isValid = false;
            result.errors.push(
              `"${key}" exceeds maxItems: ${value.length} > ${schema.maxItems}`
            );
          }
        }
      } catch (error) {
        result.isValid = false;
        result.errors.push(`Error validating "${key}": ${error.message}`);
      }
    });

    return result;
  }

  /**
   * Creates a backup of all HPRLS data
   * Stores backup with timestamp to allow multiple backups
   * 
   * @returns {Object} Backup object containing all data and metadata
   * 
   * @example
   * const backup = manager.backup();
   * console.log('Backup created at:', backup.timestamp);
   */
  backup() {
    const backup = {
      timestamp: new Date().toISOString(),
      version: '1.0',
      data: {},
      metadata: {
        storageSize: this.getSize(),
        keyCount: this.getAllKeys().length
      }
    };

    // Collect all HPRLS data
    this.getAllKeys().forEach(key => {
      try {
        backup.data[key] = this.getKey(key);
      } catch (error) {
        backup.metadata.errors = backup.metadata.errors || [];
        backup.metadata.errors.push(`Failed to backup ${key}: ${error.message}`);
      }
    });

    return backup;
  }

  /**
   * Restores data from a backup object
   * Validates backup structure before restoration
   * 
   * @param {Object} backupData - Backup object created by backup() method
   * @returns {Object} Restoration result with status and details
   * @throws {Error} If backup data is invalid or restoration fails
   * 
   * @example
   * const result = manager.restore(backupData);
   * if (result.success) {
   *   console.log(`Restored ${result.itemsRestored} items`);
   * }
   */
  restore(backupData) {
    if (!backupData || typeof backupData !== 'object') {
      throw new Error('Invalid backup data: backup must be an object');
    }

    if (!backupData.data || typeof backupData.data !== 'object') {
      throw new Error('Invalid backup format: missing data property');
    }

    const result = {
      success: false,
      itemsRestored: 0,
      itemsFailed: 0,
      errors: []
    };

    // Restore each key from backup
    Object.entries(backupData.data).forEach(([key, value]) => {
      try {
        // Only restore keys that match our schema
        if (key.startsWith(this.storageKey)) {
          this.setKey(key, value);
          result.itemsRestored++;
        }
      } catch (error) {
        result.itemsFailed++;
        result.errors.push(`Failed to restore ${key}: ${error.message}`);
      }
    });

    result.success = result.itemsFailed === 0;
    return result;
  }

  /**
   * Exports backup as JSON string (useful for download)
   * 
   * @returns {string} JSON string of backup data
   * 
   * @example
   * const jsonString = manager.exportBackupAsJson();
   * // Can be downloaded as file or transferred
   */
  exportBackupAsJson() {
    const backup = this.backup();
    return JSON.stringify(backup, null, 2);
  }

  /**
   * Imports backup from JSON string
   * 
   * @param {string} jsonString - JSON string from exportBackupAsJson()
   * @returns {Object} Restoration result
   * @throws {Error} If JSON parsing fails
   * 
   * @example
   * const result = manager.importBackupFromJson(jsonString);
   */
  importBackupFromJson(jsonString) {
    try {
      const backup = JSON.parse(jsonString);
      return this.restore(backup);
    } catch (error) {
      throw new Error(`Failed to parse backup JSON: ${error.message}`);
    }
  }

  /**
   * Gets storage usage percentage relative to limit
   * 
   * @returns {number} Percentage of storage used (0-100)
   * 
   * @example
   * const usage = manager.getStorageUsagePercentage();
   * console.log(`Storage usage: ${usage.toFixed(1)}%`);
   */
  getStorageUsagePercentage() {
    return (this.getSize() / LocalStorageManager.STORAGE_LIMIT) * 100;
  }

  /**
   * Checks if storage quota is running low
   * 
   * @param {number} thresholdPercent - Threshold percentage (default: 80)
   * @returns {boolean} True if usage exceeds threshold
   * 
   * @example
   * if (manager.isStorageNearLimit(90)) {
   *   console.warn('Storage is running low!');
   * }
   */
  isStorageNearLimit(thresholdPercent = 80) {
    return this.getStorageUsagePercentage() >= thresholdPercent;
  }
}

// Export for use in modules or as global
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LocalStorageManager;
}
