/**
 * CacheDebugPanel - UI component for cache inspection and management
 * Displays cache health, statistics, and provides management controls
 */

class CacheDebugPanel {
  constructor(containerId, cacheManager, processManager) {
    this.containerId = containerId;
    this.cacheManager = cacheManager;
    this.processManager = processManager;
    this.isExpanded = false;

    this._initializePanel();
    this._attachEventListeners();
  }

  /**
   * Initialize the panel HTML structure
   * @private
   */
  _initializePanel() {
    const container = document.getElementById(this.containerId);
    if (!container) {
      console.warn(`CacheDebugPanel: Container ${this.containerId} not found`);
      return;
    }

    container.innerHTML = `
      <div class="cache-debug-container">
        <div class="cache-debug-header">
          <h3>⚙️ Cache Management</h3>
          <button class="cache-toggle-btn" id="cache-toggle-btn">
            <span class="toggle-icon">▼</span>
          </button>
        </div>
        
        <div class="cache-debug-content" id="cache-content" style="display: none;">
          <!-- Health Status -->
          <div class="cache-health-section">
            <div class="health-status" id="cache-health-status">
              <span class="health-indicator">●</span>
              <span class="health-text">Checking cache health...</span>
            </div>
          </div>

          <!-- Statistics -->
          <div class="cache-stats-section">
            <h4>📊 Cache Statistics</h4>
            <div id="cache-stats" class="cache-stats-grid">
              <div class="stat-item">
                <span class="stat-label">Valid Entries:</span>
                <span class="stat-value" id="stat-valid">0</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">Expired Entries:</span>
                <span class="stat-value" id="stat-expired">0</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">Total Size:</span>
                <span class="stat-value" id="stat-size">0 B</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">Cache Fill:</span>
                <span class="stat-value" id="stat-fill">0%</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">Avg Age:</span>
                <span class="stat-value" id="stat-age">0s</span>
              </div>
            </div>
            <div class="cache-fill-bar">
              <div class="fill-progress" id="cache-fill-progress"></div>
            </div>
          </div>

          <!-- Cached Processes -->
          <div class="cached-processes-section">
            <h4>📋 Cached Processes</h4>
            <div id="cached-processes-list" class="cached-processes-list">
              <p class="no-data">No cached processes</p>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="cache-actions">
            <button class="btn btn-secondary" id="clear-expired-cache-btn">
              🧹 Clear Expired Only
            </button>
            <button class="btn btn-danger" id="clear-all-cache-btn">
              ⚠️ Clear All Cache
            </button>
            <button class="btn btn-primary" id="refresh-cache-stats-btn">
              🔄 Refresh Stats
            </button>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Attach event listeners to panel buttons
   * @private
   */
  _attachEventListeners() {
    // Toggle panel expansion
    const toggleBtn = document.getElementById('cache-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.togglePanel());
    }

    // Clear expired cache
    const clearExpiredBtn = document.getElementById('clear-expired-cache-btn');
    if (clearExpiredBtn) {
      clearExpiredBtn.addEventListener('click', () => this._handleClearExpired());
    }

    // Clear all cache
    const clearAllBtn = document.getElementById('clear-all-cache-btn');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => this._handleClearAll());
    }

    // Refresh stats
    const refreshBtn = document.getElementById('refresh-cache-stats-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => this.updateCacheInfo());
    }

    // Attach individual process clear buttons (will be added dynamically)
    this._attachProcessClearListeners();
  }

  /**
   * Toggle panel expansion/collapse
   */
  togglePanel() {
    const content = document.getElementById('cache-content');
    const toggleBtn = document.getElementById('cache-toggle-btn');

    if (!content || !toggleBtn) return;

    this.isExpanded = !this.isExpanded;

    if (this.isExpanded) {
      content.style.display = 'block';
      toggleBtn.querySelector('.toggle-icon').textContent = '▲';
      this.updateCacheInfo();
    } else {
      content.style.display = 'none';
      toggleBtn.querySelector('.toggle-icon').textContent = '▼';
    }
  }

  /**
   * Update all cache information displayed in the panel
   */
  updateCacheInfo() {
    this.renderCacheHealth();
    this.renderCacheStats();
    this.renderCachedProcesses();
  }

  /**
   * Render cache health status
   * @private
   */
  renderCacheHealth() {
    const health = CacheUtilities.getCacheHealth(this.cacheManager);
    const healthDiv = document.getElementById('cache-health-status');

    if (!healthDiv) return;

    const statusColors = {
      healthy: '#10b981',
      warning: '#f59e0b',
      critical: '#ef4444',
      unknown: '#6b7280'
    };

    const statusEmojis = {
      healthy: '✅',
      warning: '⚠️',
      critical: '❌',
      unknown: '❓'
    };

    const color = statusColors[health.status] || statusColors.unknown;
    const emoji = statusEmojis[health.status] || statusEmojis.unknown;

    healthDiv.innerHTML = `
      <span class="health-indicator" style="color: ${color}">●</span>
      <span class="health-text" style="color: ${color}">
        ${emoji} ${health.status.charAt(0).toUpperCase() + health.status.slice(1)}: ${health.message}
      </span>
    `;
  }

  /**
   * Render cache statistics
   * @private
   */
  renderCacheStats() {
    const stats = CacheUtilities.getCacheStats(this.cacheManager);
    const summary = CacheUtilities.getCacheSummary(this.cacheManager);

    // Update stat values
    const statElements = {
      'stat-valid': summary.valid_entries.toString(),
      'stat-expired': summary.expired_entries.toString(),
      'stat-size': summary.total_size_formatted,
      'stat-fill': `${stats.cache_full_percent}%`,
      'stat-age': `${stats.avg_age_seconds}s`
    };

    for (const [id, value] of Object.entries(statElements)) {
      const element = document.getElementById(id);
      if (element) {
        element.textContent = value;
      }
    }

    // Update fill bar
    const fillProgress = document.getElementById('cache-fill-progress');
    if (fillProgress) {
      fillProgress.style.width = `${stats.cache_full_percent}%`;

      // Change color based on fill level
      if (stats.cache_full_percent >= 90) {
        fillProgress.style.backgroundColor = '#ef4444';
      } else if (stats.cache_full_percent >= 70) {
        fillProgress.style.backgroundColor = '#f59e0b';
      } else {
        fillProgress.style.backgroundColor = '#10b981';
      }
    }
  }

  /**
   * Render list of cached processes
   * @private
   */
  renderCachedProcesses() {
    const cachedProcesses = CacheUtilities.getAllCachedProcesses(this.cacheManager);
    const listContainer = document.getElementById('cached-processes-list');

    if (!listContainer) return;

    if (cachedProcesses.length === 0) {
      listContainer.innerHTML = '<p class="no-data">No cached processes</p>';
      return;
    }

    const processItems = cachedProcesses.map((process) => {
      const statusColor = this._getStatusColor(process.status);
      const ageFormatted = CacheUtilities.formatCacheAge(process.age_seconds);
      const ttlFormatted = CacheUtilities.formatCacheAge(process.ttl_remaining);

      return `
        <div class="process-cache-item" data-process-number="${process.processNumber}">
          <div class="process-info">
            <span class="process-number">${process.processNumber}</span>
            <span class="process-status" style="background-color: ${statusColor}">
              ${this._getStatusLabel(process.status)}
            </span>
          </div>
          <div class="process-meta">
            <span class="meta-item">🕒 Age: ${ageFormatted}</span>
            <span class="meta-item">⏱️ TTL: ${ttlFormatted}</span>
            ${process.is_expired ? '<span class="meta-item expired-badge">EXPIRED</span>' : ''}
          </div>
          <button class="btn-clear-process" data-process-number="${process.processNumber}">
            ×
          </button>
        </div>
      `;
    }).join('');

    listContainer.innerHTML = processItems;
    this._attachProcessClearListeners();
  }

  /**
   * Attach event listeners to process clear buttons
   * @private
   */
  _attachProcessClearListeners() {
    const clearButtons = document.querySelectorAll('.btn-clear-process');
    clearButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const processNumber = e.target.dataset.processNumber;
        this._handleClearProcess(processNumber);
      });
    });
  }

  /**
   * Handle clearing expired cache
   * @private
   */
  _handleClearExpired() {
    const result = CacheUtilities.clearExpiredCache(this.cacheManager);

    if (result.removed_count > 0) {
      const message = `Cleared ${result.removed_count} expired entries (${CacheUtilities.formatBytes(result.cleared_space_bytes)})`;
      this._showNotification(message, 'success');
    } else {
      this._showNotification('No expired entries to clear', 'info');
    }

    this.updateCacheInfo();
  }

  /**
   * Handle clearing all cache with confirmation
   * @private
   */
  _handleClearAll() {
    const summary = CacheUtilities.getCacheSummary(this.cacheManager);

    if (summary.valid_entries === 0 && summary.expired_entries === 0) {
      this._showNotification('Cache is already empty', 'info');
      return;
    }

    const confirmed = confirm(
      `Are you sure you want to clear ALL cache?\n\n` +
      `Valid entries: ${summary.valid_entries}\n` +
      `Expired entries: ${summary.expired_entries}\n` +
      `Total size: ${summary.total_size_formatted}\n\n` +
      `This action cannot be undone.`
    );

    if (!confirmed) return;

    const result = CacheUtilities.clearCache(null, this.cacheManager);

    if (result.success) {
      this._showNotification('All cache cleared successfully', 'success');
      this.updateCacheInfo();
    } else {
      this._showNotification(`Error: ${result.message}`, 'error');
    }
  }

  /**
   * Handle clearing a specific process cache
   * @private
   */
  _handleClearProcess(processNumber) {
    const confirmed = confirm(
      `Clear cache for process ${processNumber}?\n\n` +
      `Status data for this process will be cleared.\n` +
      `New queries will fetch fresh data from MCP.`
    );

    if (!confirmed) return;

    const result = CacheUtilities.clearCache(processNumber, this.cacheManager);

    if (result.success) {
      this._showNotification(`Cache cleared for ${processNumber}`, 'success');
      this.updateCacheInfo();
    } else {
      this._showNotification(`Error: ${result.message}`, 'error');
    }
  }

  /**
   * Show notification message
   * @private
   */
  _showNotification(message, type = 'info') {
    // Create a simple notification element
    const notification = document.createElement('div');
    notification.className = `cache-notification cache-notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      padding: 12px 16px;
      border-radius: 4px;
      font-size: 14px;
      z-index: 10000;
      animation: slideIn 0.3s ease-in-out;
      ${
        type === 'success'
          ? 'background-color: #d1fae5; color: #065f46; border: 1px solid #a7f3d0;'
          : type === 'error'
            ? 'background-color: #fee2e2; color: #991b1b; border: 1px solid #fecaca;'
            : 'background-color: #dbeafe; color: #0c2340; border: 1px solid #bfdbfe;'
      }
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.opacity = '0';
      notification.style.transition = 'opacity 0.3s ease-in-out';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  /**
   * Get color for process status
   * @private
   */
  _getStatusColor(status) {
    const colors = {
      em_julgamento: '#3b82f6',
      sentenca_proferida: '#10b981',
      audiencia_agendada: '#f59e0b',
      aguardando_resposta: '#6b7280',
      prazo_vencido: '#ef4444',
      unknown: '#9ca3af'
    };

    return colors[status] || colors.unknown;
  }

  /**
   * Get label for process status
   * @private
   */
  _getStatusLabel(status) {
    const labels = {
      em_julgamento: 'Em Julgamento',
      sentenca_proferida: 'Sentença Proferida',
      audiencia_agendada: 'Audiência Agendada',
      aguardando_resposta: 'Aguardando Resposta',
      prazo_vencido: 'Prazo Vencido',
      unknown: 'Desconhecido'
    };

    return labels[status] || labels.unknown;
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CacheDebugPanel;
}
