/**
 * MCPIntegration - Integration layer for MCP (Model Context Protocol) communication
 * Handles connection management, caching, TRT API queries, and fallback strategies
 * Integrates with DatajudIntegration for real API calls and ProcessDataCache for offline fallbacks
 */

class MCPIntegration {
  /**
   * Constructor
   * Initializes connection state, event listeners, cache system, and integrations
   * @param {Array} trtNumbers - Optional list of TRT numbers to monitor (1-27, 0 for TST)
   */
  constructor(trtNumbers = []) {
    this.online = navigator.onLine;
    this.connected = false;
    this.cacheManager = new CacheManager(300); // 5 minutes = 300 seconds
    this.cacheTTL = 5 * 60 * 1000; // 5 minutes in milliseconds (kept for compatibility)
    this.retryAttempts = 0;
    this.maxRetries = 5; // 5 attempts for exponential backoff
    this.baseRetryDelay = 1000; // 1 second
    this.requestTimeout = 10000; // 10 seconds for API requests
    this.trtNumbers = trtNumbers;
    
    // Initialize integrations
    this.datajudIntegration = new DatajudIntegration();
    
    this.eventListeners = {
      'connection:changed': [],
      'cache:updated': [],
      'query:failed': [],
      'query:success': [],
      'offline:mode': []
    };

    this._setupEventListeners();
  }

  /**
   * Setup network event listeners for connection changes
   * @private
   */
  _setupEventListeners() {
    window.addEventListener('online', () => {
      this.online = true;
      this._emitEvent('connection:changed', {
        status: 'online',
        connected: this.connected,
        timestamp: new Date().toISOString()
      });
    });

    window.addEventListener('offline', () => {
      this.online = false;
      this._emitEvent('offline:mode', {
        status: 'offline',
        timestamp: new Date().toISOString()
      });
      this._emitEvent('connection:changed', {
        status: 'offline',
        connected: false,
        timestamp: new Date().toISOString()
      });
    });
  }

  /**
   * Check if currently connected to MCP service
   * @returns {boolean} Connection state
   */
  isConnected() {
    return this.connected && this.online;
  }

  /**
   * Attempt to establish connection to MCP service
   * @returns {Promise<{success: boolean, reason?: string}>}
   */
  async connect() {
    try {
      if (this.connected) {
        return { success: true };
      }

      // Simulate connection check
      if (!this.online) {
        return {
          success: false,
          reason: 'No internet connection available'
        };
      }

      // Mock connection attempt with retry logic
      const result = await this._attemptConnection();

      if (result.success) {
        this.connected = true;
        this.retryAttempts = 0;
        this._emitEvent('connection:changed', {
          status: 'connected',
          connected: true,
          timestamp: new Date().toISOString()
        });
      }

      return result;
    } catch (error) {
      return {
        success: false,
        reason: error.message
      };
    }
  }

  /**
   * Attempt connection with exponential backoff retry
   * @private
   * @returns {Promise<{success: boolean, reason?: string}>}
   */
  async _attemptConnection() {
    return new Promise((resolve) => {
      // Mock connection logic - in production would call actual MCP endpoint
      setTimeout(() => {
        // Simulate 90% success rate
        const success = Math.random() > 0.1;
        resolve({
          success,
          reason: success ? undefined : 'Service temporarily unavailable'
        });
      }, 300);
    });
  }

  /**
   * Disconnect from MCP service
   * @returns {{success: boolean}}
   */
  disconnect() {
    this.connected = false;
    this.cacheManager.invalidateAll();
    this._emitEvent('connection:changed', {
      status: 'disconnected',
      connected: false,
      timestamp: new Date().toISOString()
    });
    return { success: true };
  }

  /**
   * Get current connection status
   * @returns {Object} Status information
   */
  getStatus() {
    const cacheStats = this.cacheManager.getStats();
    return {
      connected: this.connected,
      online: this.online,
      cacheStats,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Query process status by number and tribunal
   * Uses DatajudIntegration for real API calls, falls back to cache if offline
   * @param {string} processNumber - Process identifier in CNJ format
   * @param {number} trtNumber - Tribunal code (1-27, 0 for TST)
   * @param {boolean} forceRefresh - Bypass cache and force fresh query
   * @returns {Promise<{status, parties, hearingDates, timeline, casePhase, error?, source, offline?}>}
   */
  async getProcessStatus(processNumber, trtNumber, forceRefresh = false) {
    try {
      const cacheKey = `process_status_${processNumber}_${trtNumber}`;

      // Check cache first unless forceRefresh
      if (!forceRefresh) {
        const cached = this.getCached(cacheKey);
        if (cached) {
          cached.cached = true;
          return cached;
        }
      }

      // If offline, try to return cached data
      if (!this.online) {
        const lastKnown = this.getLastKnownData(processNumber, trtNumber);
        if (lastKnown) {
          return {
            ...lastKnown,
            offline: true,
            source: 'cache_offline'
          };
        }
        
        // No cache available, return error
        return this._buildErrorResponse(
          new Error('Offline and no cached data available'),
          'getProcessStatus'
        );
      }

      // Query with retry logic
      return await this._queryProcessStatusWithRetry(
        processNumber,
        trtNumber,
        cacheKey
      );

    } catch (error) {
      console.error('getProcessStatus error:', error);
      
      // Try to return cached data as fallback
      const lastKnown = this.getLastKnownData(processNumber, trtNumber);
      if (lastKnown) {
        return {
          ...lastKnown,
          offline: true,
          source: 'cache_fallback',
          error: error.message
        };
      }

      return this._buildErrorResponse(error, 'getProcessStatus');
    }
  }

  /**
   * Query process status with exponential backoff retry
   * @private
   * @param {string} processNumber - Process identifier
   * @param {number} trtNumber - Tribunal code
   * @param {string} cacheKey - Cache key for storing result
   * @returns {Promise<Object>} Process status or error
   */
  async _queryProcessStatusWithRetry(processNumber, trtNumber, cacheKey) {
    let lastError;

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        // Query Datajud API
        const result = await this._queryTRTWithTimeout(
          processNumber,
          trtNumber,
          this.requestTimeout
        );

        if (!result.success) {
          throw new Error(result.error || 'API query failed');
        }

        // Parse and normalize response
        const normalizedData = this._normalizeResponse(result.process, 'getProcessStatus');
        
        // Cache the result
        this._cacheData(cacheKey, this.cacheTTL, normalizedData);
        
        this._emitEvent('query:success', {
          query: 'getProcessStatus',
          processNumber,
          trtNumber,
          source: result.source,
          timestamp: new Date().toISOString()
        });

        return {
          ...normalizedData,
          source: result.source,
          cached: false
        };

      } catch (error) {
        lastError = error;

        if (attempt < this.maxRetries - 1) {
          // Exponential backoff: 1s, 2s, 4s, 8s, 16s
          const delay = this.baseRetryDelay * Math.pow(2, attempt);
          console.warn(
            `Query attempt ${attempt + 1}/${this.maxRetries} failed. Retrying in ${delay}ms...`,
            error.message
          );
          await this._delay(delay);
        }
      }
    }

    // All retries failed
    this._emitEvent('query:failed', {
      query: 'getProcessStatus',
      processNumber,
      trtNumber,
      error: lastError?.message,
      attempts: this.maxRetries,
      timestamp: new Date().toISOString()
    });

    throw lastError;
  }

  /**
   * Query TRT API with timeout
   * @private
   * @param {string} processNumber - Process identifier
   * @param {number} trtNumber - Tribunal code
   * @param {number} timeout - Timeout in milliseconds
   * @returns {Promise<Object>} API response
   */
  async _queryTRTWithTimeout(processNumber, trtNumber, timeout) {
    return Promise.race([
      this.datajudIntegration.queryProcess(processNumber, trtNumber),
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error(`Query timeout after ${timeout}ms`)),
          timeout
        )
      )
    ]);
  }

  /**
   * Search for case law and jurisprudence related to keywords
   * Returns results filtered by case type with relevance scoring
   * @param {string} keywords - Search keywords
   * @param {string} caseType - Optional case type filter (Reclamação, Contrarrazão, etc)
   * @returns {Promise<{results: Array, error?, source}>}
   */
  async searchCaseLaw(keywords, caseType = null) {
    try {
      if (!keywords || keywords.trim().length === 0) {
        return this._buildErrorResponse(
          new Error('Keywords cannot be empty'),
          'searchCaseLaw'
        );
      }

      const cacheKey = `caseLaw_${keywords}_${caseType || 'all'}`;

      // Check cache first
      const cached = this.getCached(cacheKey);
      if (cached) {
        cached.cached = true;
        return cached;
      }

      // If offline, return cached or error
      if (!this.online) {
        const lastKnown = this._getCachedCaseLaw(cacheKey);
        if (lastKnown) {
          return {
            results: lastKnown,
            source: 'cache_offline',
            offline: true
          };
        }
        
        return this._buildErrorResponse(
          new Error('Offline and no cached case law available'),
          'searchCaseLaw'
        );
      }

      // Query with retry logic
      return await this._searchCaseLawWithRetry(
        keywords,
        caseType,
        cacheKey
      );

    } catch (error) {
      console.error('searchCaseLaw error:', error);
      return this._buildErrorResponse(error, 'searchCaseLaw');
    }
  }

  /**
   * Search case law with exponential backoff retry
   * @private
   * @param {string} keywords - Search keywords
   * @param {string} caseType - Case type filter
   * @param {string} cacheKey - Cache key
   * @returns {Promise<Object>} Case law results or error
   */
  async _searchCaseLawWithRetry(keywords, caseType, cacheKey) {
    let lastError;

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        // Mock case law search (in production would query TST/TRT APIs)
        const results = await this._mockCaseLawSearch(keywords, caseType);

        if (!results || results.length === 0) {
          console.warn('No case law results found for keywords:', keywords);
        }

        const response = {
          results: results.map(item => this._normalizeCaseLawResult(item)),
          source: 'mcp_search',
          cached: false
        };

        // Cache the result
        this._cacheData(cacheKey, this.cacheTTL, response);

        this._emitEvent('query:success', {
          query: 'searchCaseLaw',
          keywords,
          caseType,
          resultCount: results.length,
          timestamp: new Date().toISOString()
        });

        return response;

      } catch (error) {
        lastError = error;

        if (attempt < this.maxRetries - 1) {
          const delay = this.baseRetryDelay * Math.pow(2, attempt);
          console.warn(
            `Case law search attempt ${attempt + 1}/${this.maxRetries} failed. Retrying in ${delay}ms...`,
            error.message
          );
          await this._delay(delay);
        }
      }
    }

    this._emitEvent('query:failed', {
      query: 'searchCaseLaw',
      keywords,
      caseType,
      error: lastError?.message,
      attempts: this.maxRetries,
      timestamp: new Date().toISOString()
    });

    throw lastError;
  }

  /**
   * Mock case law search (placeholder for real API integration)
   * @private
   * @param {string} keywords - Search keywords
   * @param {string} caseType - Case type filter
   * @returns {Promise<Array>} Mock case law results
   */
  async _mockCaseLawSearch(keywords, caseType) {
    // Simulate API delay
    await this._delay(300);

    // Mock results - in production would query real APIs
    const mockResults = [
      {
        title: `OJ-SDI-I nº 118 - Sobre: ${keywords}`,
        court: 'TST',
        date: '2023-06-15',
        relevance: 0.95,
        summary: `Orientação jurisprudencial relacionada a ${keywords}`
      },
      {
        title: `RR nº 1234567-23.2022.5.02.0000 - ${keywords}`,
        court: 'TRT2',
        date: '2023-03-20',
        relevance: 0.85,
        summary: `Recurso de revista decidido conforme ${keywords}`
      },
      {
        title: `SUM nº 7 - CLT Art. 2 - ${keywords}`,
        court: 'TST',
        date: '2022-12-10',
        relevance: 0.75,
        summary: `Súmula de jurisprudência: ${keywords}`
      }
    ];

    // Filter by case type if provided
    if (caseType) {
      return mockResults.filter(r => 
        r.title.toLowerCase().includes(caseType.toLowerCase())
      );
    }

    return mockResults;
  }

  /**
   * Check MCP connection state
   * @returns {Promise<{online: boolean, timestamp: string}>}
   */
  async checkMCPConnection() {
    return {
      online: this.online,
      connected: this.connected,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Store value in cache with TTL and metadata
   * @private
   * @param {string} key - Cache key
   * @param {number} ttl - Time to live in milliseconds
   * @param {*} value - Value to cache
   * @param {Object} metadata - Optional metadata
   */
  _cacheData(key, ttl, value, metadata = {}) {
    this.cacheManager.set(key, value, metadata);

    this._emitEvent('cache:updated', {
      action: 'set',
      key,
      ttl,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Retrieve cached value if not expired
   * @param {string} key - Cache key
   * @returns {*} Cached value or null
   */
  getCached(key) {
    const result = this.cacheManager.get(key);
    return result ? result.value : null;
  }

  /**
   * Get last known cached data for a process (bypassing expiration)
   * Used for offline fallback
   * @param {string} processNumber - Process identifier
   * @param {number} trtNumber - Tribunal code
   * @returns {Object|null} Last known cached data or null
   */
  getLastKnownData(processNumber, trtNumber) {
    const cacheKey = `process_status_${processNumber}_${trtNumber}`;
    const info = this.cacheManager.getCacheInfo(cacheKey);
    
    if (!info) {
      return null;
    }

    return {
      ...info.data,
      ageSeconds: info.age_seconds,
      isExpired: info.is_expired,
      cacheAge: info.age_seconds
    };
  }

  /**
   * Get cached case law results (bypassing expiration)
   * @private
   * @param {string} cacheKey - Cache key
   * @returns {Array|null} Cached case law or null
   */
  _getCachedCaseLaw(cacheKey) {
    const result = this.cacheManager.bypass(cacheKey);
    if (!result || !result.results) {
      return null;
    }
    return result.results;
  }

  /**
   * Clear cache - single key or all
   * @param {string} key - Optional key to clear specific item
   */
  clearCache(key) {
    if (key) {
      this.cacheManager.invalidate(key);
    } else {
      this.cacheManager.invalidateAll();
    }

    this._emitEvent('cache:updated', {
      action: key ? 'delete' : 'clear_all',
      key,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Normalize API response data to standard format
   * @private
   * @param {Object} rawData - Raw API response
   * @param {string} type - Response type (getProcessStatus, searchCaseLaw, etc)
   * @returns {Object} Normalized data
   */
  _normalizeResponse(rawData, type) {
    if (type === 'getProcessStatus') {
      const ultMov = rawData.movimentos && rawData.movimentos.length > 0
        ? rawData.movimentos[rawData.movimentos.length - 1].nome
        : 'Sem informação';

      return {
        status: ultMov,
        parties: {
          claimant: rawData.partes?.reclamante?.nome || 'Não informado',
          defendant: rawData.partes?.reclamado?.nome || 'Não informado'
        },
        hearingDates: this._extractHearingDates(rawData),
        timeline: this._buildTimeline(rawData),
        casePhase: this._determineCasePhase(ultMov),
        lastUpdated: rawData.dataHoraUltimaAtualizacao || new Date().toISOString(),
        processNumber: rawData.processo,
        tribunal: rawData.tribunal
      };
    }

    return rawData;
  }

  /**
   * Normalize case law result
   * @private
   * @param {Object} item - Raw case law item
   * @returns {Object} Normalized case law result
   */
  _normalizeCaseLawResult(item) {
    return {
      title: item.title,
      court: item.court,
      date: item.date,
      relevance: item.relevance || 0.5,
      summary: item.summary
    };
  }

  /**
   * Extract hearing dates from process data
   * @private
   * @param {Object} processData - Process data object
   * @returns {Array} Array of hearing dates
   */
  _extractHearingDates(processData) {
    // This would extract from movimentos/events in real data
    // For now, return empty array - would be populated from API
    return [];
  }

  /**
   * Build timeline of process events
   * @private
   * @param {Object} processData - Process data object
   * @returns {Array} Array of timeline events
   */
  _buildTimeline(processData) {
    if (!processData.movimentos || processData.movimentos.length === 0) {
      return [];
    }

    return processData.movimentos.slice(-5).map(mov => ({
      date: mov.dataMovimento || new Date().toISOString(),
      event: mov.nome,
      details: mov.descricao || ''
    }));
  }

  /**
   * Determine process phase from status text
   * @private
   * @param {string} status - Status text
   * @returns {string} Determined phase
   */
  _determineCasePhase(status) {
    const statusLower = status.toLowerCase();
    
    if (statusLower.includes('sentença')) return 'adjudged';
    if (statusLower.includes('julgamento')) return 'judging';
    if (statusLower.includes('audiência')) return 'hearing';
    if (statusLower.includes('recurso')) return 'appeal';
    if (statusLower.includes('embargos')) return 'objection';
    
    return 'pending';
  }

  /**
   * Build error response with consistent structure
   * @private
   * @param {Error} error - Error object
   * @param {string} type - Error type
   * @returns {Object} Error response object
   */
  _buildErrorResponse(error, type) {
    return {
      error: error.message,
      type: type,
      message: `${type} failed: ${error.message}`,
      timestamp: new Date().toISOString(),
      offline: !this.online
    };
  }

  /**
   * Register event listener
   * @param {string} eventType - Event type name
   * @param {Function} callback - Callback function
   */
  on(eventType, callback) {
    if (this.eventListeners[eventType]) {
      this.eventListeners[eventType].push(callback);
    }
  }

  /**
   * Emit event to all registered listeners
   * @private
   * @param {string} eventType - Event type name
   * @param {Object} data - Event data
   */
  _emitEvent(eventType, data) {
    if (this.eventListeners[eventType]) {
      this.eventListeners[eventType].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for ${eventType}:`, error);
        }
      });
    }
  }

  /**
   * Utility delay function for async waits
   * @private
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise<void>}
   */
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export for use in modules or as global
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MCPIntegration;
}
