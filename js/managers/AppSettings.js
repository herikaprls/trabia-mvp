/**
 * AppSettings Manager Class
 * Handles application configuration and preferences with localStorage persistence
 * @class AppSettings
 */
class AppSettings {
  /**
   * Default settings schema
   * @type {Object}
   * @private
   */
  static #DEFAULT_SETTINGS = {
    lastActiveProcess: null,
    processListSortBy: 'date',
    processListSortOrder: 'desc',
    viewMode: 'list',
    theme: 'light',
    lgpdConsent: false,
    lgpdConsentTimestamp: null,
    autoCleanupEnabled: false,
    autoCleanupDaysThreshold: 90,
    apiKeyGemini: '',
    offlineModeActive: false,
    lastSync: null,
  };

  /**
   * Settings validation schema
   * @type {Object}
   * @private
   */
  static #VALIDATION_SCHEMA = {
    lastActiveProcess: { type: 'string|null' },
    processListSortBy: { type: 'string', enum: ['date', 'status', 'hearing'] },
    processListSortOrder: { type: 'string', enum: ['asc', 'desc'] },
    viewMode: { type: 'string', enum: ['list', 'grid'] },
    theme: { type: 'string', enum: ['light', 'dark'] },
    lgpdConsent: { type: 'boolean' },
    lgpdConsentTimestamp: { type: 'string|null' },
    autoCleanupEnabled: { type: 'boolean' },
    autoCleanupDaysThreshold: { type: 'number', min: 1, max: 365 },
    apiKeyGemini: { type: 'string' },
    offlineModeActive: { type: 'boolean', readOnly: true },
    lastSync: { type: 'string|null' },
  };

  /**
   * Storage key for localStorage
   * @type {string}
   * @private
   */
  static #STORAGE_KEY = 'hprls_app_settings';

  /**
   * Current settings object
   * @type {Object}
   * @private
   */
  #settings;

  /**
   * Offline mode flag (read-only)
   * @type {boolean}
   * @private
   */
  #offlineModeActive;

  /**
   * Constructor - initializes settings from localStorage or defaults
   * @constructor
   */
  constructor() {
    this.#settings = this.#loadSettings();
    this.#offlineModeActive = !navigator.onLine;

    // Update offline mode in settings
    this.#settings.offlineModeActive = this.#offlineModeActive;

    // Listen for online/offline events
    window.addEventListener('online', () => this.#handleOnlineStatusChange(true));
    window.addEventListener('offline', () => this.#handleOnlineStatusChange(false));
  }

  /**
   * Loads settings from localStorage or returns defaults
   * @returns {Object} Settings object
   * @private
   */
  #loadSettings() {
    try {
      const stored = localStorage.getItem(AppSettings.#STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Merge with defaults to handle new properties
        return { ...AppSettings.#DEFAULT_SETTINGS, ...parsed };
      }
    } catch (error) {
      console.warn('Failed to load settings from localStorage:', error);
    }
    return { ...AppSettings.#DEFAULT_SETTINGS };
  }

  /**
   * Persists current settings to localStorage
   * @private
   */
  #saveSettings() {
    try {
      localStorage.setItem(
        AppSettings.#STORAGE_KEY,
        JSON.stringify(this.#settings)
      );
    } catch (error) {
      console.error('Failed to save settings to localStorage:', error);
      throw new Error('Failed to persist settings');
    }
  }

  /**
   * Handles online/offline status changes
   * @param {boolean} isOnline - Whether the app is online
   * @private
   */
  #handleOnlineStatusChange(isOnline) {
    this.#offlineModeActive = !isOnline;
    this.#settings.offlineModeActive = !isOnline;
    
    // Update lastSync if coming online
    if (isOnline && this.#settings.lastSync) {
      console.log('App is online');
    }
  }

  /**
   * Retrieves a single setting by key
   * @param {string} key - Setting key
   * @returns {*} Setting value
   * @throws {Error} If key does not exist in schema
   */
  getSetting(key) {
    if (!(key in AppSettings.#VALIDATION_SCHEMA)) {
      throw new Error(`Unknown setting key: ${key}`);
    }

    if (key === 'offlineModeActive') {
      return this.#offlineModeActive;
    }

    return this.#settings[key];
  }

  /**
   * Sets a single setting with validation
   * @param {string} key - Setting key
   * @param {*} value - Setting value
   * @throws {Error} If validation fails or key is read-only
   */
  setSetting(key, value) {
    if (!(key in AppSettings.#VALIDATION_SCHEMA)) {
      throw new Error(`Unknown setting key: ${key}`);
    }

    const schema = AppSettings.#VALIDATION_SCHEMA[key];

    // Check if read-only
    if (schema.readOnly) {
      throw new Error(`Setting '${key}' is read-only`);
    }

    // Validate the value
    this.validateSetting(key, value);

    // Handle LGPD consent timestamp
    if (key === 'lgpdConsent' && value === true) {
      this.#settings.lgpdConsentTimestamp = new Date().toISOString();
    }

    this.#settings[key] = value;
    this.#saveSettings();
  }

  /**
   * Validates a setting value against the schema
   * @param {string} key - Setting key
   * @param {*} value - Value to validate
   * @returns {boolean} True if valid
   * @throws {Error} If validation fails
   */
  validateSetting(key, value) {
    if (!(key in AppSettings.#VALIDATION_SCHEMA)) {
      throw new Error(`Unknown setting key: ${key}`);
    }

    const schema = AppSettings.#VALIDATION_SCHEMA[key];

    // Handle null values
    if (value === null || value === undefined) {
      if (schema.type.includes('null')) {
        return true;
      }
      throw new Error(
        `Setting '${key}' cannot be null/undefined. Expected: ${schema.type}`
      );
    }

    // Type validation
    const expectedTypes = schema.type.split('|').map(t => t.trim());
    const actualType = Array.isArray(value) ? 'array' : typeof value;

    if (!expectedTypes.includes(actualType)) {
      throw new Error(
        `Setting '${key}' has invalid type. Expected: ${schema.type}, got: ${actualType}`
      );
    }

    // Enum validation
    if (schema.enum && !schema.enum.includes(value)) {
      throw new Error(
        `Setting '${key}' has invalid value. Expected one of: ${schema.enum.join(
          ', '
        )}, got: ${value}`
      );
    }

    // Numeric validation
    if (typeof value === 'number') {
      if (schema.min !== undefined && value < schema.min) {
        throw new Error(
          `Setting '${key}' must be >= ${schema.min}, got: ${value}`
        );
      }
      if (schema.max !== undefined && value > schema.max) {
        throw new Error(
          `Setting '${key}' must be <= ${schema.max}, got: ${value}`
        );
      }
    }

    return true;
  }

  /**
   * Retrieves all settings
   * @returns {Object} Copy of all settings
   */
  getAll() {
    return {
      ...this.#settings,
      offlineModeActive: this.#offlineModeActive,
    };
  }

  /**
   * Resets all settings to defaults
   */
  resetToDefaults() {
    this.#settings = { ...AppSettings.#DEFAULT_SETTINGS };
    this.#saveSettings();
  }

  /**
   * Exports settings as JSON string
   * @returns {string} JSON string of current settings
   */
  exportSettings() {
    try {
      return JSON.stringify(this.getAll(), null, 2);
    } catch (error) {
      throw new Error('Failed to export settings');
    }
  }

  /**
   * Imports settings from JSON string
   * @param {string} json - JSON string to import
   * @throws {Error} If JSON is invalid or settings fail validation
   */
  importSettings(json) {
    try {
      const imported = JSON.parse(json);

      if (typeof imported !== 'object' || imported === null) {
        throw new Error('Invalid settings format: expected an object');
      }

      // Validate each setting
      const validatedSettings = { ...AppSettings.#DEFAULT_SETTINGS };

      for (const [key, value] of Object.entries(imported)) {
        if (key in AppSettings.#VALIDATION_SCHEMA) {
          this.validateSetting(key, value);
          validatedSettings[key] = value;
        }
      }

      this.#settings = validatedSettings;
      this.#saveSettings();
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('Invalid JSON format');
      }
      throw error;
    }
  }

  /**
   * Retrieves LGPD (data privacy) consent status
   * @returns {Object} Object with consent status and timestamp
   * @returns {boolean} returns.consented - Whether user has consented
   * @returns {string|null} returns.timestamp - ISO timestamp of consent
   */
  getLGPDStatus() {
    return {
      consented: this.#settings.lgpdConsent,
      timestamp: this.#settings.lgpdConsentTimestamp,
    };
  }

  /**
   * Sets LGPD consent with automatic timestamp
   * @param {boolean} consent - Consent status
   */
  setLGPDConsent(consent) {
    this.setSetting('lgpdConsent', consent);
  }

  /**
   * Gets masked API key for display (shows only last 4 characters)
   * @returns {string} Masked API key or empty string
   */
  getMaskedApiKey() {
    const key = this.#settings.apiKeyGemini;
    if (!key || key.length <= 4) {
      return '****';
    }
    return '*'.repeat(key.length - 4) + key.slice(-4);
  }

  /**
   * Updates last sync timestamp to current time
   */
  updateLastSync() {
    this.#settings.lastSync = new Date().toISOString();
    this.#saveSettings();
  }

  /**
   * Checks if app is in offline mode (read-only)
   * @returns {boolean} True if offline
   */
  isOfflineMode() {
    return this.#offlineModeActive;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AppSettings;
}
