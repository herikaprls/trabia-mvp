/**
 * CacheUtilities - Cache inspection and management utilities
 * Provides methods to view, analyze, and manage cached data
 * Stateless utility class that uses CacheManager and LocalStorageManager
 */

class CacheUtilities {
  /**
   * Get detailed cache info for a specific process
   * @param {string} processNumber - Process number to inspect
   * @param {Object} cacheManager - Instance of CacheManager
   * @returns {Object|null} {data, age_seconds, is_expired, ttl_remaining, source, metadata}
   */
  static getCachedData(processNumber, cacheManager) {
    if (!cacheManager) {
      console.warn('CacheUtilities.getCachedData: cacheManager not provided');
      return null;
    }

    const cacheInfo = cacheManager.getCacheInfo(processNumber);
    if (!cacheInfo) {
      return null;
    }

    return {
      data: cacheInfo.data,
      age_seconds: cacheInfo.age_seconds,
      is_expired: cacheInfo.is_expired,
      ttl_remaining: cacheInfo.ttl_remaining,
      source: 'mcp_cache',
      metadata: cacheInfo.metadata || {}
    };
  }

  /**
   * Get list of all cached processes with metadata
   * @param {Object} cacheManager - Instance of CacheManager
   * @returns {Array<Object>} Array of {processNumber, age_seconds, ttl_remaining, status}
   */
  static getAllCachedProcesses(cacheManager) {
    if (!cacheManager) {
      console.warn('CacheUtilities.getAllCachedProcesses: cacheManager not provided');
      return [];
    }

    const cached = [];

    // Get all cached entries from CacheManager's internal cache
    // We need to iterate through the cache to gather process information
    if (cacheManager.cache && cacheManager.cache instanceof Map) {
      for (const [processNumber, entry] of cacheManager.cache.entries()) {
        const age_seconds = Math.floor(
          (Date.now() - entry.timestamp) / 1000
        );
        const is_expired = Date.now() > entry.timestamp + entry.ttl;
        const ttl_remaining = is_expired ? 0 : Math.floor(
          (entry.timestamp + entry.ttl - Date.now()) / 1000
        );

        // Extract status from cached data if available
        const status = entry.value?.status || 'unknown';

        cached.push({
          processNumber,
          age_seconds,
          ttl_remaining,
          status,
          is_expired
        });
      }
    }

    // Sort by age (newest first)
    cached.sort((a, b) => a.age_seconds - b.age_seconds);

    return cached;
  }

  /**
   * Clear cache for a specific process or all processes
   * @param {string|null} processNumber - Process number to clear, or null for all
   * @param {Object} cacheManager - Instance of CacheManager
   * @returns {Object} {success, message, cleared_count}
   */
  static clearCache(processNumber, cacheManager) {
    if (!cacheManager) {
      console.warn('CacheUtilities.clearCache: cacheManager not provided');
      return {
        success: false,
        message: 'CacheManager not available',
        cleared_count: 0
      };
    }

    try {
      if (processNumber) {
        // Clear specific process
        cacheManager.invalidate(processNumber);
        return {
          success: true,
          message: `Cache cleared for process ${processNumber}`,
          cleared_count: 1
        };
      } else {
        // Clear all cache
        cacheManager.invalidateAll();
        return {
          success: true,
          message: 'All cache cleared',
          cleared_count: cacheManager.cache?.size || 0
        };
      }
    } catch (error) {
      console.error('CacheUtilities.clearCache: Error clearing cache:', error);
      return {
        success: false,
        message: `Error clearing cache: ${error.message}`,
        cleared_count: 0
      };
    }
  }

  /**
   * Clear only expired cache entries
   * @param {Object} cacheManager - Instance of CacheManager
   * @returns {Object} {removed_count, cleared_space_bytes}
   */
  static clearExpiredCache(cacheManager) {
    if (!cacheManager) {
      console.warn('CacheUtilities.clearExpiredCache: cacheManager not provided');
      return {
        removed_count: 0,
        cleared_space_bytes: 0
      };
    }

    try {
      let removedCount = 0;
      let clearedBytes = 0;

      // Check each entry in cache
      if (cacheManager.cache && cacheManager.cache instanceof Map) {
        const entriesToRemove = [];

        for (const [processNumber, entry] of cacheManager.cache.entries()) {
          const is_expired = Date.now() > entry.timestamp + entry.ttl;
          if (is_expired) {
            // Estimate size of entry
            const entrySize = JSON.stringify(entry).length;
            clearedBytes += entrySize;
            entriesToRemove.push(processNumber);
          }
        }

        // Remove expired entries
        for (const processNumber of entriesToRemove) {
          cacheManager.invalidate(processNumber);
          removedCount++;
        }
      }

      return {
        removed_count: removedCount,
        cleared_space_bytes: clearedBytes
      };
    } catch (error) {
      console.error('CacheUtilities.clearExpiredCache: Error:', error);
      return {
        removed_count: 0,
        cleared_space_bytes: 0
      };
    }
  }

  /**
   * Get comprehensive cache health statistics
   * @param {Object} cacheManager - Instance of CacheManager
   * @returns {Object} {total_entries, expired_count, avg_age_seconds, total_size_bytes, cache_full_percent}
   */
  static getCacheStats(cacheManager) {
    if (!cacheManager) {
      console.warn('CacheUtilities.getCacheStats: cacheManager not provided');
      return {
        total_entries: 0,
        expired_count: 0,
        avg_age_seconds: 0,
        total_size_bytes: 0,
        cache_full_percent: 0
      };
    }

    try {
      const stats = cacheManager.getStats();
      let totalSize = 0;
      let expiredCount = 0;

      // Calculate size and count expired
      if (cacheManager.cache && cacheManager.cache instanceof Map) {
        for (const [, entry] of cacheManager.cache.entries()) {
          const is_expired = Date.now() > entry.timestamp + entry.ttl;
          if (is_expired) {
            expiredCount++;
          }

          // Estimate size
          totalSize += JSON.stringify(entry).length;
        }
      }

      // Estimate cache full percentage (LocalStorage is typically 5-10MB)
      // We'll estimate using localStorage size (5MB = 5242880 bytes)
      const estimatedStorageLimit = 5242880;
      const cache_full_percent = Math.min(
        100,
        Math.round((totalSize / estimatedStorageLimit) * 100)
      );

      return {
        total_entries: stats.total,
        expired_count: expiredCount,
        avg_age_seconds: stats.avg_age_seconds,
        total_size_bytes: totalSize,
        cache_full_percent
      };
    } catch (error) {
      console.error('CacheUtilities.getCacheStats: Error:', error);
      return {
        total_entries: 0,
        expired_count: 0,
        avg_age_seconds: 0,
        total_size_bytes: 0,
        cache_full_percent: 0
      };
    }
  }

  /**
   * Determine cache health status
   * @param {Object} cacheManager - Instance of CacheManager
   * @returns {Object} {status: 'healthy' | 'warning' | 'critical', message}
   */
  static getCacheHealth(cacheManager) {
    if (!cacheManager) {
      return {
        status: 'unknown',
        message: 'CacheManager not available'
      };
    }

    try {
      const stats = this.getCacheStats(cacheManager);

      if (stats.cache_full_percent >= 90) {
        return {
          status: 'critical',
          message: `Cache is ${stats.cache_full_percent}% full. Consider clearing expired entries or old processes.`
        };
      } else if (stats.cache_full_percent >= 70) {
        return {
          status: 'warning',
          message: `Cache is ${stats.cache_full_percent}% full. ${stats.expired_count} expired entries can be cleared.`
        };
      } else if (stats.expired_count > stats.total_entries * 0.3) {
        return {
          status: 'warning',
          message: `Cache has ${stats.expired_count} expired entries. Consider running cleanup.`
        };
      } else {
        return {
          status: 'healthy',
          message: `Cache healthy. ${stats.total_entries} entries, avg age ${stats.avg_age_seconds}s.`
        };
      }
    } catch (error) {
      console.error('CacheUtilities.getCacheHealth: Error:', error);
      return {
        status: 'error',
        message: `Error checking cache health: ${error.message}`
      };
    }
  }

  /**
   * Format cache age for display
   * @param {number} seconds - Age in seconds
   * @returns {string} Formatted age string (e.g., "2m ago", "1h ago")
   */
  static formatCacheAge(seconds) {
    if (seconds < 60) {
      return `${seconds}s ago`;
    } else if (seconds < 3600) {
      const minutes = Math.floor(seconds / 60);
      return `${minutes}m ago`;
    } else if (seconds < 86400) {
      const hours = Math.floor(seconds / 3600);
      return `${hours}h ago`;
    } else {
      const days = Math.floor(seconds / 86400);
      return `${days}d ago`;
    }
  }

  /**
   * Format bytes for display
   * @param {number} bytes - Size in bytes
   * @returns {string} Formatted size string (e.g., "2.5 KB", "1.2 MB")
   */
  static formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * Get cache usage summary for display
   * @param {Object} cacheManager - Instance of CacheManager
   * @returns {Object} {valid_entries, expired_entries, total_size_formatted, fill_percent}
   */
  static getCacheSummary(cacheManager) {
    if (!cacheManager) {
      return {
        valid_entries: 0,
        expired_entries: 0,
        total_size_formatted: '0 B',
        fill_percent: 0
      };
    }

    const stats = this.getCacheStats(cacheManager);

    return {
      valid_entries: stats.total_entries - stats.expired_count,
      expired_entries: stats.expired_count,
      total_size_formatted: this.formatBytes(stats.total_size_bytes),
      fill_percent: stats.cache_full_percent
    };
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CacheUtilities;
}
