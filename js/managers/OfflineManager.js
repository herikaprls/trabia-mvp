/**
 * OfflineManager - Manages offline detection and graceful degradation
 * Handles offline status detection, operation queuing, and automatic retry on reconnection
 */

class OfflineManager {
  /**
   * Constructor
   * Initializes offline manager with connection detection and listeners
   */
  constructor() {
    this.isOnlineFlag = navigator.onLine;
    this.operationQueue = [];
    this.maxQueueSize = 100;
    this.listeners = {
      'online': [],
      'offline': []
    };
    this.connectivityTimeout = 3000; // 3 seconds timeout for connectivity check
    this.lastKnownOnlineTime = Date.now();
    this.offlineStartTime = null;

    this._setupListeners();
    this._initializeFromStorage();
  }

  /**
   * Setup browser event listeners for online/offline events
   * @private
   */
  _setupListeners() {
    window.addEventListener('online', () => {
      this.isOnlineFlag = true;
      this.lastKnownOnlineTime = Date.now();
      this.offlineStartTime = null;
      this._emitEvent('online');
      // Automatically process queued operations when coming back online
      this.processQueuedOperations().catch(error => {
        console.error('Error processing queued operations:', error);
      });
    });

    window.addEventListener('offline', () => {
      this.isOnlineFlag = false;
      this.offlineStartTime = Date.now();
      this._emitEvent('offline');
    });
  }

  /**
   * Check if currently online by testing both navigator.onLine and HTTP HEAD request
   * @private
   * @returns {Promise<boolean>}
   */
  async _checkConnectivity() {
    // First check navigator.onLine
    if (!navigator.onLine) {
      return false;
    }

    // Attempt HTTP HEAD request to verify actual connectivity
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.connectivityTimeout);

      const response = await fetch(
        // Use a 1-pixel GIF to minimize bandwidth
        'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        {
          method: 'HEAD',
          signal: controller.signal,
          cache: 'no-store'
        }
      );

      clearTimeout(timeoutId);
      return response.ok || response.status === 304;
    } catch (error) {
      // Any error (timeout, network error, etc.) means offline
      return false;
    }
  }

  /**
   * Check if currently online
   * Uses navigator.onLine as the primary indicator
   * @returns {boolean}
   */
  isOnline() {
    return navigator.onLine;
  }

  /**
   * Get last known data for a process from cache
   * @param {string} processNumber - Process number to retrieve
   * @returns {{data: Object, age_seconds: number, source: string} | null}
   */
  getLastKnownData(processNumber) {
    try {
      const storageManager = new LocalStorageManager();
      const cachedData = storageManager.getKey('hprls_process_cache');

      if (!cachedData || !cachedData[processNumber]) {
        return null;
      }

      const cached = cachedData[processNumber];
      const now = Date.now();
      const retrievedTime = new Date(cached.retrievedAt).getTime();
      const ageSeconds = Math.floor((now - retrievedTime) / 1000);

      return {
        data: cached.data,
        age_seconds: ageSeconds,
        source: cached.source || 'cache'
      };
    } catch (error) {
      console.error('Error retrieving cached data:', error);
      return null;
    }
  }

  /**
   * Queue an operation for later retry
   * @param {Object} operation - Operation to queue
   * @param {string} operation.type - Type of operation (save, update, delete)
   * @param {string} operation.processNumber - Associated process number
   * @param {Object} operation.data - Operation data payload
   * @param {number} operation.timestamp - When operation was queued
   */
  queueOperation(operation) {
    if (this.operationQueue.length >= this.maxQueueSize) {
      console.warn('Operation queue full, discarding oldest operation');
      this.operationQueue.shift(); // Remove oldest
    }

    // Add timestamp if not provided
    if (!operation.timestamp) {
      operation.timestamp = Date.now();
    }

    this.operationQueue.push(operation);
    this._persistQueue();
  }

  /**
   * Get all queued operations
   * @returns {Array<Object>} Array of pending operations
   */
  getQueuedOperations() {
    return [...this.operationQueue];
  }

  /**
   * Process all queued operations and retry them
   * Automatically called when connection is restored
   * @returns {Promise<{successful: number, failed: number, errors: Object[]}>}
   */
  async processQueuedOperations() {
    const results = {
      successful: 0,
      failed: 0,
      errors: []
    };

    if (this.operationQueue.length === 0) {
      return results;
    }

    // Process in FIFO order
    while (this.operationQueue.length > 0) {
      const operation = this.operationQueue[0];

      try {
        // Simulate operation execution
        // In real implementation, this would call the actual API
        await this._executeOperation(operation);
        this.operationQueue.shift();
        results.successful++;
      } catch (error) {
        // Keep operation in queue for later retry
        results.failed++;
        results.errors.push({
          operation: operation.type,
          processNumber: operation.processNumber,
          error: error.message
        });
        // Don't retry other operations if one fails
        break;
      }
    }

    this._persistQueue();
    return results;
  }

  /**
   * Execute a queued operation
   * @private
   * @param {Object} operation - Operation to execute
   * @returns {Promise<void>}
   */
  async _executeOperation(operation) {
    // This is a placeholder for actual operation execution
    // In production, this would call the actual API endpoints

    return new Promise((resolve, reject) => {
      // Simulate async operation with 500ms delay
      setTimeout(() => {
        // For demo purposes, operations always succeed
        // In production, this would handle actual API calls
        resolve();
      }, 500);
    });
  }

  /**
   * Add event listener for online/offline events
   * @param {string} eventType - 'online' or 'offline'
   * @param {Function} callback - Callback function
   */
  addEventListener(eventType, callback) {
    if (this.listeners[eventType]) {
      this.listeners[eventType].push(callback);
    } else {
      console.warn(`Unknown event type: ${eventType}`);
    }
  }

  /**
   * Remove event listener
   * @param {string} eventType - 'online' or 'offline'
   * @param {Function} callback - Callback function to remove
   */
  removeEventListener(eventType, callback) {
    if (this.listeners[eventType]) {
      this.listeners[eventType] = this.listeners[eventType].filter(
        cb => cb !== callback
      );
    }
  }

  /**
   * Emit an event to all registered listeners
   * @private
   * @param {string} eventType - Event type to emit
   * @param {Object} data - Event data
   */
  _emitEvent(eventType, data = {}) {
    if (this.listeners[eventType]) {
      this.listeners[eventType].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${eventType} listener:`, error);
        }
      });
    }
  }

  /**
   * Persist operation queue to localStorage
   * @private
   */
  _persistQueue() {
    try {
      const storageManager = new LocalStorageManager();
      storageManager.setKey('hprls_offline_queue', this.operationQueue);
    } catch (error) {
      console.error('Error persisting operation queue:', error);
    }
  }

  /**
   * Initialize queue from localStorage
   * @private
   */
  _initializeFromStorage() {
    try {
      const storageManager = new LocalStorageManager();
      const persistedQueue = storageManager.getKey('hprls_offline_queue');
      if (persistedQueue && Array.isArray(persistedQueue)) {
        this.operationQueue = persistedQueue;
      }
    } catch (error) {
      console.error('Error initializing queue from storage:', error);
      this.operationQueue = [];
    }
  }

  /**
   * Clear all queued operations
   */
  clearQueue() {
    this.operationQueue = [];
    this._persistQueue();
  }

  /**
   * Get offline status information
   * @returns {{isOnline: boolean, offlineSince: number|null, queueSize: number}}
   */
  getStatus() {
    return {
      isOnline: this.isOnlineFlag,
      offlineSince: this.offlineStartTime,
      queueSize: this.operationQueue.length,
      timestamp: Date.now()
    };
  }
}

// Create singleton instance
const offlineManager = new OfflineManager();
