/**
 * Event Emitter Utility
 * Simple pub/sub event system for component communication
 */

/**
 * EventEmitter class for managing events and callbacks
 * Provides methods to subscribe, unsubscribe, and emit events
 */
class EventEmitter {
  constructor() {
    /**
     * @private
     * @type {Object<string, Function[]>}
     */
    this._events = {};
    
    /**
     * @private
     * @type {Object<string, Function[]>}
     */
    this._onceEvents = {};
  }

  /**
   * Registers a callback for an event
   * @param {string} event - Event name
   * @param {Function} callback - Function to call when event is emitted
   * @returns {EventEmitter} This emitter (for chaining)
   */
  on(event, callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('Callback must be a function');
    }

    if (!this._events[event]) {
      this._events[event] = [];
    }

    this._events[event].push(callback);
    return this;
  }

  /**
   * Removes a callback from an event
   * @param {string} event - Event name
   * @param {Function} callback - The callback to remove
   * @returns {EventEmitter} This emitter (for chaining)
   */
  off(event, callback) {
    if (!this._events[event]) {
      return this;
    }

    this._events[event] = this._events[event].filter(cb => cb !== callback);

    if (this._events[event].length === 0) {
      delete this._events[event];
    }

    // Also remove from once events if present
    if (this._onceEvents[event]) {
      this._onceEvents[event] = this._onceEvents[event].filter(cb => cb !== callback);
      if (this._onceEvents[event].length === 0) {
        delete this._onceEvents[event];
      }
    }

    return this;
  }

  /**
   * Registers a callback to be called only once for an event
   * @param {string} event - Event name
   * @param {Function} callback - Function to call when event is emitted (only once)
   * @returns {EventEmitter} This emitter (for chaining)
   */
  once(event, callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('Callback must be a function');
    }

    if (!this._onceEvents[event]) {
      this._onceEvents[event] = [];
    }

    this._onceEvents[event].push(callback);

    // Wrap the callback to remove it after execution
    const wrapper = (data) => {
      callback(data);
      this.off(event, wrapper);
    };

    this.on(event, wrapper);
    return this;
  }

  /**
   * Emits an event, calling all registered callbacks
   * @param {string} event - Event name
   * @param {*} data - Data to pass to callbacks
   * @returns {boolean} True if event had listeners, false otherwise
   */
  emit(event, data) {
    // Execute regular event callbacks
    if (this._events[event]) {
      this._events[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for '${event}':`, error);
        }
      });
    }

    return !!(this._events[event] || this._onceEvents[event]);
  }

  /**
   * Gets the number of listeners for an event
   * @param {string} event - Event name
   * @returns {number} Number of listeners
   */
  listenerCount(event) {
    const count = this._events[event] ? this._events[event].length : 0;
    const onceCount = this._onceEvents[event] ? this._onceEvents[event].length : 0;
    return count + onceCount;
  }

  /**
   * Gets all event names with listeners
   * @returns {string[]} Array of event names
   */
  eventNames() {
    return Object.keys(this._events).filter(event => this._events[event].length > 0);
  }

  /**
   * Removes all listeners for an event, or all listeners if no event specified
   * @param {string} [event] - Event name (optional)
   * @returns {EventEmitter} This emitter (for chaining)
   */
  removeAllListeners(event) {
    if (event) {
      delete this._events[event];
      delete this._onceEvents[event];
    } else {
      this._events = {};
      this._onceEvents = {};
    }

    return this;
  }

  /**
   * Sets the maximum number of listeners for an event
   * This is primarily for memory leak detection
   * @param {number} n - Maximum number of listeners
   * @returns {EventEmitter} This emitter (for chaining)
   */
  setMaxListeners(n) {
    this._maxListeners = n;
    return this;
  }

  /**
   * Gets the maximum number of listeners
   * @returns {number} Maximum number of listeners
   */
  getMaxListeners() {
    return this._maxListeners || 10;
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = EventEmitter;
}
