/**
 * TrabIAIntegration - Integration layer for TrabIA AI-powered legal analysis
 * Handles Gemini API communication, context injection, response formatting, and rate limiting
 */

class TrabIAIntegration {
  /**
   * Constructor
   * Initializes API client, managers, and request queuing
   * @param {Object} apiKeyManager - Manager for API keys
   * @param {Object} chatContextManager - Manager for chat context
   * @param {Object} processManager - Manager for process data
   */
  constructor(apiKeyManager, chatContextManager, processManager) {
    this.apiKeyManager = apiKeyManager;
    this.chatContextManager = chatContextManager;
    this.processManager = processManager;

    // Initialize Gemini API client
    this.geminiApiKey = this.apiKeyManager?.getApiKey('gemini') || null;
    this.geminiApiEndpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';

    // Request queuing for rate limiting
    this.requestQueue = [];
    this.isProcessing = false;
    this.maxRequestsPerSecond = 1;
    this.lastRequestTime = 0;
    this.minRequestInterval = 1000 / this.maxRequestsPerSecond; // milliseconds

    // Response caching
    this.responseCache = new Map();
    this.defaultCacheTTL = 30 * 60 * 1000; // 30 minutes

    // Rate limiting
    this.rateLimitRemaining = 100;
    this.rateLimitReset = null;
    this.requestCount = 0;
    this.requestWindowStart = Date.now();

    // Retry configuration
    this.maxRetries = 3;
    this.baseRetryDelay = 1000; // 1 second
  }

  /**
   * Query TrabIA with a message
   * Sends message to Gemini API with optional system prompt
   * @param {string} message - User message/query
   * @param {string} [systemPrompt] - Optional system prompt for context
   * @returns {Promise<{success: boolean, response: string, error?: string}>}
   */
  async queryTrabIA(message, systemPrompt) {
    try {
      if (!this.geminiApiKey) {
        return this._getErrorResponse('API key not configured. Please set up your Gemini API key.');
      }

      if (!message || typeof message !== 'string') {
        return this._getErrorResponse('Invalid message: message must be a non-empty string.');
      }

      // Check cache first
      const cacheKey = `query_${this._hashString(message)}_${this._hashString(systemPrompt || '')}`;
      const cached = this.getCachedResponse(cacheKey);
      if (cached) {
        return {
          success: true,
          response: cached,
          source: 'cache'
        };
      }

      // Apply rate limiting
      if (this.isRateLimited()) {
        return this._getErrorResponse('Rate limit reached. Please wait before making another request.');
      }

      // Queue the request
      return await this._queueRequest(async () => {
        const response = await this._callGeminiAPI(message, systemPrompt);

        // Cache successful response
        if (response.success) {
          this.cacheResponse(cacheKey, response.response);
        }

        return response;
      });
    } catch (error) {
      return this.handleApiError(error);
    }
  }

  /**
   * Get strategic guidance for a process
   * Provides typed advice based on process and petition type
   * @param {string} processNumber - Process identifier
   * @param {string} petitionType - Type of petition (acao, recurso, etc.)
   * @returns {Promise<{success: boolean, guidance: string, petitionType: string, processNumber: string}>}
   */
  async getStrategicGuidance(processNumber, petitionType) {
    try {
      if (!processNumber || !petitionType) {
        return this._getErrorResponse('Process number and petition type are required.');
      }

      // Build contextual prompt
      const prompt = await this.buildContextualPrompt(processNumber, 'strategic_guidance');
      const systemPrompt = this._buildSystemPrompt('strategic', petitionType);

      const guidance = `Forneça análise estratégica para ${petitionType} no processo ${processNumber}.\n\n${prompt}`;

      const response = await this.queryTrabIA(guidance, systemPrompt);

      if (!response.success) {
        return response;
      }

      return {
        success: true,
        guidance: response.response,
        petitionType,
        processNumber,
        formattedGuidance: this.formatAsMarkdown(response.response),
        badges: this.extractBadges(response.response)
      };
    } catch (error) {
      return this.handleApiError(error);
    }
  }

  /**
   * Suggest legal arguments for a process
   * Recommends arguments based on process status and history
   * @param {string} processNumber - Process identifier
   * @param {string} processStatus - Current process status
   * @returns {Promise<{success: boolean, arguments: Array, processNumber: string}>}
   */
  async suggestArguments(processNumber, processStatus) {
    try {
      if (!processNumber) {
        return this._getErrorResponse('Process number is required.');
      }

      // Inject case history
      const prompt = await this.injectCaseHistory(
        'Quais são os melhores argumentos legais para este caso?',
        processNumber
      );

      const systemPrompt = this._buildSystemPrompt('arguments');

      const response = await this.queryTrabIA(prompt, systemPrompt);

      if (!response.success) {
        return response;
      }

      // Parse arguments from response
      const argumentsList = this._parseArgumentsList(response.response);

      return {
        success: true,
        arguments: argumentsList,
        processNumber,
        rawResponse: response.response,
        formatted: this.formatAsMarkdown(response.response)
      };
    } catch (error) {
      return this.handleApiError(error);
    }
  }

  /**
   * Suggest next steps for a process
   * Recommends the next petition type or action
   * @param {string} processNumber - Process identifier
   * @returns {Promise<{success: boolean, nextSteps: Array, recommendations: Object}>}
   */
  async suggestNextSteps(processNumber) {
    try {
      if (!processNumber) {
        return this._getErrorResponse('Process number is required.');
      }

      // Build context-specific prompt
      const prompt = await this.buildContextualPrompt(processNumber, 'next_steps');
      const systemPrompt = this._buildSystemPrompt('next_steps');

      const query = `Qual deve ser o próximo passo neste caso?\n\n${prompt}`;

      const response = await this.queryTrabIA(query, systemPrompt);

      if (!response.success) {
        return response;
      }

      // Parse next steps from response
      const nextSteps = this._parseNextSteps(response.response);

      return {
        success: true,
        nextSteps,
        processNumber,
        recommendations: {
          petitionTypes: this._extractRecommendedPetitions(response.response),
          timeline: this._extractTimeline(response.response)
        },
        formatted: this.formatAsMarkdown(response.response)
      };
    } catch (error) {
      return this.handleApiError(error);
    }
  }

  /**
   * Search for jurisprudence (case law)
   * Mocked for MVP - returns sample jurisprudence
   * @param {string} processNumber - Process identifier
   * @param {string} topic - Topic to search for
   * @returns {Promise<{success: boolean, results: Array}>}
   */
  async searchJurisprudence(processNumber, topic) {
    try {
      if (!processNumber || !topic) {
        return this._getErrorResponse('Process number and topic are required.');
      }

      // Check cache first
      const cacheKey = `jurisprudence_${processNumber}_${topic}`;
      const cached = this.getCachedResponse(cacheKey);
      if (cached) {
        return {
          success: true,
          results: cached,
          source: 'cache'
        };
      }

      // Mock jurisprudence search - generates sample results
      const results = this._generateMockJurisprudence(topic, processNumber);

      // Cache results
      this.cacheResponse(cacheKey, results);

      return {
        success: true,
        results,
        processNumber,
        topic,
        source: 'mock'
      };
    } catch (error) {
      return this.handleApiError(error);
    }
  }

  /**
   * Inject process context into message
   * Adds process details to query
   * @param {string} message - Original message
   * @param {string} processNumber - Process identifier
   * @returns {Promise<string>} Message with injected context
   */
  async injectProcessContext(message, processNumber) {
    try {
      const process = this.processManager?.getProcess(processNumber);

      if (!process) {
        return message;
      }

      const context = `
Processo: ${process.number || processNumber}
Status: ${process.status || 'Desconhecido'}
Tribunal: ${process.tribunal || 'Desconhecido'}
Data de Início: ${process.startDate || 'Desconhecida'}

Pergunta: ${message}`;

      return context;
    } catch (error) {
      console.error('Error injecting process context:', error);
      return message;
    }
  }

  /**
   * Inject party context into message
   * Includes parties information
   * @param {string} message - Original message
   * @param {string} processNumber - Process identifier
   * @returns {Promise<string>} Message with injected party context
   */
  async injectPartyContext(message, processNumber) {
    try {
      const process = this.processManager?.getProcess(processNumber);

      if (!process || !process.parties) {
        return message;
      }

      const partiesInfo = process.parties
        .map(p => `- ${p.role}: ${p.name}`)
        .join('\n');

      const context = `
Partes do Processo:
${partiesInfo}

${message}`;

      return context;
    } catch (error) {
      console.error('Error injecting party context:', error);
      return message;
    }
  }

  /**
   * Inject case history into message
   * Adds past events and decisions
   * @param {string} message - Original message
   * @param {string} processNumber - Process identifier
   * @returns {Promise<string>} Message with case history
   */
  async injectCaseHistory(message, processNumber) {
    try {
      const process = this.processManager?.getProcess(processNumber);

      if (!process) {
        return message;
      }

      const history = process.statusHistory || [];
      const historyText = history
        .slice(0, 5)
        .map(h => `- ${h.date || 'N/A'}: ${h.status || 'Atualização'} - ${h.note || ''}`)
        .join('\n');

      const context = `
Histórico do Caso:
${historyText || 'Sem histórico disponível'}

${message}`;

      return context;
    } catch (error) {
      console.error('Error injecting case history:', error);
      return message;
    }
  }

  /**
   * Build a contextual prompt for specific message type
   * Creates a tailored prompt based on message type and process
   * @param {string} processNumber - Process identifier
   * @param {string} messageType - Type of message (strategic_guidance, arguments, next_steps, etc.)
   * @returns {Promise<string>} Contextual prompt
   */
  async buildContextualPrompt(processNumber, messageType) {
    try {
      let basePrompt = '';

      // Inject appropriate context based on message type
      const processContext = await this.injectProcessContext('', processNumber);
      const partyContext = await this.injectPartyContext('', processNumber);
      const historyContext = await this.injectCaseHistory('', processNumber);

      switch (messageType) {
        case 'strategic_guidance':
          basePrompt = `${processContext}\n${partyContext}\n\nForneca análise estratégica e recomendações.`;
          break;
        case 'arguments':
          basePrompt = `${processContext}\n${historyContext}\n\nIdentifique os argumentos mais convincentes.`;
          break;
        case 'next_steps':
          basePrompt = `${processContext}\n${historyContext}\n\nQual deve ser o próximo passo processual?`;
          break;
        default:
          basePrompt = `${processContext}\n${partyContext}\n${historyContext}`;
      }

      return basePrompt;
    } catch (error) {
      console.error('Error building contextual prompt:', error);
      return '';
    }
  }

  /**
   * Format API response to standardized format
   * Standardizes AI output for consistency
   * @param {string} response - Raw API response
   * @returns {string} Formatted response
   */
  formatResponse(response) {
    if (!response || typeof response !== 'string') {
      return '';
    }

    // Remove extra whitespace
    let formatted = response.trim();

    // Ensure proper formatting
    formatted = formatted.replace(/\n\n+/g, '\n\n');

    return formatted;
  }

  /**
   * Extract special badges from response
   * Identifies [REVISAR], [TRABIA], [CONTEXTO] markers
   * @param {string} response - Response text
   * @returns {Array<{badge: string, context: string}>} Array of extracted badges
   */
  extractBadges(response) {
    if (!response || typeof response !== 'string') {
      return [];
    }

    const badges = [];
    const badgePattern = /\[(REVISAR|TRABIA|CONTEXTO)\]/g;
    let match;

    while ((match = badgePattern.exec(response)) !== null) {
      const badge = match[1];
      // Extract surrounding context (50 chars before and after)
      const start = Math.max(0, match.index - 50);
      const end = Math.min(response.length, match.index + 50);
      const context = response.substring(start, end).replace(/\n/g, ' ');

      badges.push({
        badge,
        context: context.trim()
      });
    }

    return badges;
  }

  /**
   * Format response as Markdown
   * Converts to readable Markdown format
   * @param {string} response - Response text
   * @returns {string} Markdown formatted response
   */
  formatAsMarkdown(response) {
    if (!response || typeof response !== 'string') {
      return '';
    }

    let markdown = response;

    // Convert numbered lists to Markdown
    markdown = markdown.replace(/^\d+\.\s+/gm, '- ');

    // Enhance emphasis on key terms
    markdown = markdown.replace(/\b(IMPORTANTE|CRÍTICO|ESSENCIAL)\b/g, '**$1**');

    // Add line breaks for readability
    markdown = markdown.replace(/([.!?])\s+([A-Z])/g, '$1\n\n$2');

    // Highlight badges
    markdown = markdown.replace(/\[(REVISAR|TRABIA|CONTEXTO)\]/g, '**[$1]**');

    return markdown.trim();
  }

  /**
   * Highlight important sections in response
   * Emphasizes important sections
   * @param {string} response - Response text
   * @returns {string} Response with highlighted sections
   */
  highlightKeyParts(response) {
    if (!response || typeof response !== 'string') {
      return '';
    }

    let highlighted = response;

    // Highlight key phrases
    const keyPhrases = [
      'jurisprudência',
      'precedente',
      'artigo',
      'lei',
      'código',
      'decisão',
      'sentença',
      'recurso',
      'apelação'
    ];

    keyPhrases.forEach(phrase => {
      const regex = new RegExp(`\\b${phrase}\\b`, 'gi');
      highlighted = highlighted.replace(regex, `**${phrase}**`);
    });

    // Highlight specific legal references
    highlighted = highlighted.replace(
      /(\d+\.\d+\.\d+)/g,
      '**[Artigo $1]**'
    );

    return highlighted;
  }

  /**
   * Process request queue with rate limiting
   * Manages API requests (max 1 per second)
   * @param {Function} request - Request function to execute
   * @returns {Promise<*>} Request result
   */
  async _queueRequest(request) {
    return new Promise((resolve, reject) => {
      this.requestQueue.push({ request, resolve, reject });
      this._processQueue();
    });
  }

  /**
   * Process queued requests respecting rate limits
   * @private
   */
  async _processQueue() {
    if (this.isProcessing || this.requestQueue.length === 0) {
      return;
    }

    this.isProcessing = true;
    const { request, resolve, reject } = this.requestQueue.shift();

    // Respect rate limiting
    const timeSinceLastRequest = Date.now() - this.lastRequestTime;
    if (timeSinceLastRequest < this.minRequestInterval) {
      await this._delay(this.minRequestInterval - timeSinceLastRequest);
    }

    try {
      this.lastRequestTime = Date.now();
      this.requestCount++;
      const result = await request();
      resolve(result);
    } catch (error) {
      reject(error);
    } finally {
      this.isProcessing = false;
      this._processQueue();
    }
  }

  /**
   * Cache response with TTL
   * Stores response in cache for specified time
   * @param {string} key - Cache key
   * @param {*} response - Response to cache
   * @param {number} [ttl] - Time to live in milliseconds (default: 30 minutes)
   */
  cacheResponse(key, response, ttl = this.defaultCacheTTL) {
    this.responseCache.set(key, {
      value: response,
      expiresAt: Date.now() + ttl,
      createdAt: new Date().toISOString()
    });
  }

  /**
   * Retrieve cached response if not expired
   * Gets data from cache if available and not expired
   * @param {string} key - Cache key
   * @returns {*} Cached response or null
   */
  getCachedResponse(key) {
    if (!this.responseCache.has(key)) {
      return null;
    }

    const item = this.responseCache.get(key);

    if (Date.now() > item.expiresAt) {
      this.responseCache.delete(key);
      return null;
    }

    return item.value;
  }

  /**
   * Check if rate limited
   * Determines if API rate limit has been exceeded
   * @returns {boolean} True if rate limited
   */
  isRateLimited() {
    const now = Date.now();
    const windowElapsed = now - this.requestWindowStart;

    // Reset window after 1 hour
    if (windowElapsed > 3600000) {
      this.requestCount = 0;
      this.requestWindowStart = now;
      this.rateLimitRemaining = 100;
      return false;
    }

    // Check if limit exceeded (100 per hour)
    return this.requestCount >= 100;
  }

  /**
   * Handle API errors
   * Processes API errors and returns structured error response
   * @param {Error} error - Error object
   * @returns {Object} Error response
   */
  handleApiError(error) {
    console.error('TrabIA API Error:', error);

    const errorResponse = {
      success: false,
      error: error.message || 'Unknown error occurred'
    };

    // Specific error handling
    if (error.message.includes('401') || error.message.includes('unauthorized')) {
      errorResponse.error = 'API key is invalid or expired';
      errorResponse.code = 'INVALID_API_KEY';
    } else if (error.message.includes('429') || error.message.includes('rate limit')) {
      errorResponse.error = 'Rate limit exceeded. Please wait before trying again.';
      errorResponse.code = 'RATE_LIMITED';
    } else if (error.message.includes('timeout')) {
      errorResponse.error = 'Request timeout. Please try again.';
      errorResponse.code = 'TIMEOUT';
    } else if (error.message.includes('network')) {
      errorResponse.error = 'Network error. Please check your connection.';
      errorResponse.code = 'NETWORK_ERROR';
    }

    return errorResponse;
  }

  /**
   * Retry request with exponential backoff
   * Implements exponential backoff retry strategy
   * @param {Function} request - Request function to retry
   * @param {number} [attempt=0] - Current attempt number
   * @returns {Promise<*>} Request result
   */
  async retryWithBackoff(request, attempt = 0) {
    try {
      return await request();
    } catch (error) {
      if (attempt >= this.maxRetries) {
        throw error;
      }

      const delay = this.baseRetryDelay * Math.pow(2, attempt);
      await this._delay(delay);

      return this.retryWithBackoff(request, attempt + 1);
    }
  }

  /**
   * Graceful fallback response
   * Returns fallback response when API fails
   * @param {string} message - User message
   * @returns {Object} Fallback response
   */
  gracefulFallback(message) {
    return {
      success: false,
      response: 'O serviço TrabIA está temporariamente indisponível. Tente novamente mais tarde.',
      fallback: true,
      originalMessage: message,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Validate API key
   * Checks if API key is valid and configured
   * @returns {Promise<{valid: boolean, message: string}>}
   */
  async validateApiKey() {
    try {
      if (!this.geminiApiKey) {
        return {
          valid: false,
          message: 'API key not configured'
        };
      }

      // Test with a simple API call
      const response = await fetch(
        `${this.geminiApiEndpoint}?key=${this.geminiApiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: 'test' }]
            }]
          })
        }
      );

      if (response.status === 401) {
        return {
          valid: false,
          message: 'API key is invalid'
        };
      }

      return {
        valid: true,
        message: 'API key is valid'
      };
    } catch (error) {
      return {
        valid: false,
        message: `Error validating API key: ${error.message}`
      };
    }
  }

  /**
   * Call Gemini API
   * Sends request to Google Gemini API
   * @private
   * @param {string} message - Message to send
   * @param {string} [systemPrompt] - Optional system prompt
   * @returns {Promise<{success: boolean, response: string, error?: string}>}
   */
  async _callGeminiAPI(message, systemPrompt) {
    try {
      const payload = {
        contents: [{
          parts: [
            {
              text: systemPrompt ? `${systemPrompt}\n\n${message}` : message
            }
          ]
        }]
      };

      const response = await fetch(
        `${this.geminiApiEndpoint}?key=${this.geminiApiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload),
          timeout: 30000
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          `API Error ${response.status}: ${errorData.error?.message || 'Unknown error'}`
        );
      }

      const data = await response.json();
      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!generatedText) {
        throw new Error('No response generated from API');
      }

      return {
        success: true,
        response: this.formatResponse(generatedText)
      };
    } catch (error) {
      return this.handleApiError(error);
    }
  }

  /**
   * Build system prompt based on context
   * Creates appropriate system prompt for different query types
   * @private
   * @param {string} type - Prompt type (strategic, arguments, next_steps, etc.)
   * @param {string} [extraInfo] - Additional information
   * @returns {string} System prompt
   */
  _buildSystemPrompt(type, extraInfo = '') {
    const basePrompt = `Você é TrabIA, um assistente de IA jurídica especializado em direito do trabalho. 
Fornece análises estratégicas e recomendações baseadas em jurisprudência brasileira.
Sempre cite fontes legais relevantes quando disponível.
Use marcadores [TRABIA] para indicar análise da IA e [REVISAR] para alertar sobre pontos que devem ser revistos por um advogado.`;

    const prompts = {
      strategic: `${basePrompt}\nForneca análise estratégica profunda${extraInfo ? ` para ${extraInfo}` : ''}. Inclua riscos, oportunidades e recomendações.`,
      arguments: `${basePrompt}\nIdentifique e explique os argumentos legais mais convincentes. Cite precedentes relevantes.`,
      next_steps: `${basePrompt}\nRecomende os próximos passos processuais mais apropriados com justificativas legais.`,
      default: basePrompt
    };

    return prompts[type] || basePrompt;
  }

  /**
   * Parse arguments list from response
   * Extracts structured arguments from AI response
   * @private
   * @param {string} response - Response text
   * @returns {Array<{argument: string, evidence: string}>}
   */
  _parseArgumentsList(response) {
    const arguments_ = [];
    const lines = response.split('\n');

    lines.forEach((line, index) => {
      if (line.match(/^\d+\./)) {
        const argument = line.replace(/^\d+\.\s*/, '').trim();
        const evidence = lines[index + 1] || '';

        if (argument) {
          arguments_.push({
            argument,
            evidence: evidence.trim()
          });
        }
      }
    });

    return arguments_;
  }

  /**
   * Parse next steps from response
   * Extracts structured next steps from AI response
   * @private
   * @param {string} response - Response text
   * @returns {Array<{step: string, description: string}>}
   */
  _parseNextSteps(response) {
    const steps = [];
    const lines = response.split('\n');

    lines.forEach((line, index) => {
      if (line.match(/^-\s+/) || line.match(/^\d+\./)) {
        const step = line.replace(/^[-\d.]\s*/, '').trim();
        if (step && step.length > 5) {
          steps.push({
            step,
            description: lines[index + 1] || ''
          });
        }
      }
    });

    return steps;
  }

  /**
   * Extract recommended petition types from response
   * Identifies suggested petition types in AI response
   * @private
   * @param {string} response - Response text
   * @returns {Array<string>}
   */
  _extractRecommendedPetitions(response) {
    const petitionTypes = [
      'acao', 'recurso', 'apelacao', 'agravo', 'revisao',
      'recurso_ordinario', 'recurso_extraordinario', 'mandado_seguranca'
    ];

    const recommendations = [];
    const responseLower = response.toLowerCase();

    petitionTypes.forEach(type => {
      if (responseLower.includes(type)) {
        recommendations.push(type);
      }
    });

    return [...new Set(recommendations)];
  }

  /**
   * Extract timeline from response
   * Identifies time-related recommendations
   * @private
   * @param {string} response - Response text
   * @returns {Object}
   */
  _extractTimeline(response) {
    const timeline = {
      urgent: response.toLowerCase().includes('urgente'),
      shortTerm: response.toLowerCase().includes('curto prazo'),
      mediumTerm: response.toLowerCase().includes('médio prazo'),
      longTerm: response.toLowerCase().includes('longo prazo')
    };

    return timeline;
  }

  /**
   * Generate mock jurisprudence results
   * Creates sample jurisprudence for MVP
   * @private
   * @param {string} topic - Search topic
   * @param {string} processNumber - Process number
   * @returns {Array}
   */
  _generateMockJurisprudence(topic, processNumber) {
    const mockResults = [
      {
        jurisprudence: 'OJ-SD-I nº 118 do TST',
        title: 'Vínculo de Emprego',
        relevance: 0.95,
        court: 'TST',
        year: 2023,
        summary: 'Jurisprudência sobre elementos caracterizadores do vínculo de emprego'
      },
      {
        jurisprudence: 'Súmula 212 do TST',
        title: 'Terceirização',
        relevance: 0.87,
        court: 'TST',
        year: 2022,
        summary: 'Pressupostos para a válida terceirização de serviços'
      },
      {
        jurisprudence: 'OJ-SD-I nº 356 do TST',
        title: 'Dano Moral',
        relevance: 0.75,
        court: 'TST',
        year: 2023,
        summary: 'Requisitos para a caracterização de dano moral'
      }
    ];

    return mockResults;
  }

  /**
   * Hash string for cache key
   * Creates hash of string for use as cache key
   * @private
   * @param {string} str - String to hash
   * @returns {string} Hash
   */
  _hashString(str) {
    if (!str) return '0';
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Delay utility function
   * Pauses execution for specified milliseconds
   * @private
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise<void>}
   */
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get error response
   * Returns standardized error response
   * @private
   * @param {string} message - Error message
   * @returns {Object} Error response
   */
  _getErrorResponse(message) {
    return {
      success: false,
      error: message,
      timestamp: new Date().toISOString()
    };
  }
}

// Export for use in modules or as global
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TrabIAIntegration;
}
