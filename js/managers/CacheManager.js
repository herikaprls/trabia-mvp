/**
 * CacheManager - Intelligent caching system for MCP responses
 * Provides 5-minute TTL caching with localStorage persistence and metadata tracking
 * Schema: {[key]: {value, timestamp, metadata, ttl}}
 */

class CacheManager {
  /**
   * Constructor
   * @param {number} ttl - Time to live in seconds (default: 300 = 5 minutes)
   */
  constructor(ttl = 300) {
    this.ttl = ttl * 1000; // Convert to milliseconds
    this.cache = new Map(); // In-memory cache
    this.storageKey = 'hprls_process_cache';
    this.stats = {
      total: 0,
      expired: 0,
      valid: 0,
      avg_age_seconds: 0
    };

    // Initialize cache from localStorage on startup
    this._loadFromStorage();
  }

  /**
   * Load cache from localStorage on startup
   * @private
   */
  _loadFromStorage() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        for (const [key, data] of Object.entries(parsed)) {
          // Skip expired entries during load
          if (!this._isExpired(data.timestamp)) {
            this.cache.set(key, {
              value: data.value,
              timestamp: data.timestamp,
              metadata: data.metadata || {},
              ttl: data.ttl || this.ttl
            });
          }
        }
      }
    } catch (error) {
      console.warn('CacheManager: Failed to load cache from localStorage:', error);
      // Continue with empty cache on error
    }
  }

  /**
   * Store value in cache with metadata
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   * @param {Object} metadata - Optional metadata {source, age, processNumber, type}
   * @returns {void}
   */
  set(key, value, metadata = {}) {
    try {
      const now = Date.now();
      const cacheEntry = {
        value,
        timestamp: now,
        metadata,
        ttl: this.ttl
      };

      this.cache.set(key, cacheEntry);

      // Persist to localStorage
      this._persistToStorage();
    } catch (error) {
      console.warn('CacheManager: Failed to set cache:', error);
    }
  }

  /**
   * Retrieve cached value with metadata and age information
   * Returns null if expired or missing
   * @param {string} key - Cache key
   * @returns {Object|null} {value, age_seconds, is_expired, metadata} or null
   */
  get(key) {
    if (!this.cache.has(key)) {
      return null;
    }

    const entry = this.cache.get(key);

    if (this._isExpired(entry.timestamp)) {
      this.cache.delete(key);
      this._persistToStorage();
      return null;
    }

    const age_seconds = Math.floor((Date.now() - entry.timestamp) / 1000);

    return {
      value: entry.value,
      age_seconds,
      is_expired: false,
      metadata: entry.metadata
    };
  }

  /**
   * Retrieve cached value only if not expired
   * Returns null if expired or missing (no metadata wrapper)
   * @param {string} key - Cache key
   * @returns {*|null} Cached value or null
   */
  getIfValid(key) {
    const result = this.get(key);
    return result ? result.value : null;
  }

  /**
   * Bypass expiration check and return raw value
   * Used for cache inspection and debugging
   * @param {string} key - Cache key
   * @returns {*|null} Raw cached value or null
   */
  bypass(key) {
    if (!this.cache.has(key)) {
      return null;
    }

    const entry = this.cache.get(key);
    return entry ? entry.value : null;
  }

  /**
   * Remove specific cache entry
   * @param {string} key - Cache key to invalidate
   * @returns {void}
   */
  invalidate(key) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
      this._persistToStorage();
    }
  }

  /**
   * Clear entire cache
   * @returns {void}
   */
  invalidateAll() {
    this.cache.clear();
    try {
      localStorage.removeItem(this.storageKey);
    } catch (error) {
      console.warn('CacheManager: Failed to clear localStorage:', error);
    }
  }

  /**
   * Get cache health statistics
   * @returns {Object} {total, expired, valid, avg_age_seconds}
   */
  getStats() {
    let totalAge = 0;
    let validCount = 0;
    let expiredCount = 0;

    for (const [, entry] of this.cache.entries()) {
      if (this._isExpired(entry.timestamp)) {
        expiredCount++;
      } else {
        validCount++;
        totalAge += (Date.now() - entry.timestamp) / 1000;
      }
    }

    return {
      total: this.cache.size,
      expired: expiredCount,
      valid: validCount,
      avg_age_seconds: validCount > 0 ? Math.floor(totalAge / validCount) : 0
    };
  }

  /**
   * Get cache info for a specific key (for UI display)
   * @param {string} key - Cache key
   * @returns {Object|null} {data, age_seconds, is_expired, ttl_remaining} or null
   */
  getCacheInfo(key) {
    if (!this.cache.has(key)) {
      return null;
    }

    const entry = this.cache.get(key);
    const now = Date.now();
    const expiresAt = entry.timestamp + entry.ttl;
    const age_seconds = Math.floor((now - entry.timestamp) / 1000);
    const is_expired = this._isExpired(entry.timestamp);
    const ttl_remaining = is_expired ? 0 : Math.floor((expiresAt - now) / 1000);

    return {
      data: entry.value,
      age_seconds,
      is_expired,
      ttl_remaining,
      metadata: entry.metadata
    };
  }

  /**
   * Check if cache entry is expired
   * @private
   * @param {number} timestamp - Entry creation timestamp
   * @returns {boolean} True if expired
   */
  _isExpired(timestamp) {
    return Date.now() > timestamp + this.ttl;
  }

  /**
   * Calculate age in seconds for a timestamp
   * @private
   * @param {number} timestamp - Entry creation timestamp
   * @returns {number} Age in seconds
   */
  _calculateAge(timestamp) {
    return Math.floor((Date.now() - timestamp) / 1000);
  }

  /**
   * Persist cache to localStorage
   * Uses schema: {[processNumber]: {value, timestamp, metadata, ttl}}
   * @private
   */
  _persistToStorage() {
    try {
      const storageData = {};

      // Only store non-expired entries
      for (const [key, entry] of this.cache.entries()) {
        if (!this._isExpired(entry.timestamp)) {
          storageData[key] = {
            value: entry.value,
            timestamp: entry.timestamp,
            metadata: entry.metadata,
            ttl: entry.ttl
          };
        }
      }

      localStorage.setItem(this.storageKey, JSON.stringify(storageData));
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        console.warn('CacheManager: LocalStorage quota exceeded. Cache not persisted.');
      } else {
        console.warn('CacheManager: Failed to persist cache to localStorage:', error);
      }
    }
  }
}

// Export for use in modules or as global
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CacheManager;
}
