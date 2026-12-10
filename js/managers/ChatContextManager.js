/**
 * ChatContextManager
 * 
 * Manages chat history, context building, and message lifecycle for legal case interactions.
 * Maintains conversation state and provides context-aware system prompts based on process data.
 * 
 * @class ChatContextManager
 * @param {ProcessManager} processManager - Manager for accessing process data
 * @param {GCPApiKeyManager} gcpApiKeyManager - Manager for API credentials
 */
class ChatContextManager {
  /**
   * Initialize ChatContextManager with dependencies
   * @param {ProcessManager} processManager - Manager for accessing process data
   * @param {GCPApiKeyManager} gcpApiKeyManager - Manager for API credentials
   */
  constructor(processManager, gcpApiKeyManager) {
    this.processManager = processManager;
    this.gcpApiKeyManager = gcpApiKeyManager;
    this.chatStorage = new Map(); // Storage: Map<processNumber, Array<Message>>
  }

  // ==================== CHAT HISTORY MANAGEMENT ====================

  /**
   * Retrieve chat history for a specific process
   * @param {string} processNumber - The process number identifier
   * @returns {Array<Object>} Array of message objects {sender, content, timestamp}
   */
  getChatHistory(processNumber) {
    if (!this.chatStorage.has(processNumber)) {
      return [];
    }
    return this.chatStorage.get(processNumber) || [];
  }

  /**
   * Append a single message to chat history
   * @param {string} processNumber - The process number identifier
   * @param {Object} message - Message object with sender, content, and optional timestamp
   * @param {string} message.sender - 'user' or 'trabia'
   * @param {string} message.content - Message text content
   * @param {number} [message.timestamp] - Unix timestamp (auto-generated if not provided)
   * @returns {Object} The appended message with timestamp
   */
  appendMessage(processNumber, message) {
    const timestamp = message.timestamp || Date.now();
    const formattedMessage = {
      sender: message.sender,
      content: message.content,
      timestamp: timestamp
    };

    if (!this.chatStorage.has(processNumber)) {
      this.chatStorage.set(processNumber, []);
    }

    this.chatStorage.get(processNumber).push(formattedMessage);
    return formattedMessage;
  }

  /**
   * Save complete chat history for a process
   * @param {string} processNumber - The process number identifier
   * @param {Array<Object>} messages - Array of message objects to save
   * @returns {number} Count of messages saved
   */
  saveChatHistory(processNumber, messages) {
    if (!Array.isArray(messages)) {
      throw new Error('Messages must be an array');
    }

    const validatedMessages = messages.map(msg => ({
      sender: msg.sender,
      content: msg.content,
      timestamp: msg.timestamp || Date.now()
    }));

    this.chatStorage.set(processNumber, validatedMessages);
    return validatedMessages.length;
  }

  /**
   * Clear all chat history for a process
   * @param {string} processNumber - The process number identifier
   * @returns {boolean} True if history was cleared
   */
  clearChatHistory(processNumber) {
    if (this.chatStorage.has(processNumber)) {
      this.chatStorage.delete(processNumber);
      return true;
    }
    return false;
  }

  /**
   * Get message count for a process
   * @param {string} processNumber - The process number identifier
   * @returns {number} Total number of messages in chat history
   */
  getChatCount(processNumber) {
    return this.getChatHistory(processNumber).length;
  }

  // ==================== SYSTEM PROMPT BUILDING ====================

  /**
   * Build context-aware system prompt for the AI
   * Combines all available context about the process
   * @param {string} processNumber - The process number identifier
   * @returns {string} Complete system prompt with context
   */
  buildSystemPrompt(processNumber) {
    let prompt = `You are TRABIA, an AI legal assistant specialized in labor law. 
You are assisting with process ${processNumber}.

Your role is to:
- Provide accurate legal guidance based on Brazilian labor law
- Analyze case documents and strategic decisions
- Suggest petition strategies and legal arguments
- Maintain professional and confidential communication

`;

    // Add process metadata
    prompt += this.includesProcessMetadata(processNumber);

    // Add party information
    prompt += this.includesPartyInfo(processNumber);

    // Add hearing schedule
    prompt += this.includesHearingDates(processNumber);

    // Add previous petitions context
    prompt += this.includePreviousPetitions(processNumber);

    // Add case strategy guidance
    prompt += this.includesCaseStrategy(processNumber, 'general');

    return prompt;
  }

  /**
   * Include process metadata in system prompt
   * @param {string} processNumber - The process number identifier
   * @returns {string} Formatted process metadata section
   */
  includesProcessMetadata(processNumber) {
    try {
      const process = this.processManager?.getProcess?.(processNumber);
      if (!process) {
        return '';
      }

      let metadata = '\n--- PROCESS METADATA ---\n';
      metadata += `Process Number: ${process.processNumber || processNumber}\n`;
      metadata += `Status: ${process.status || 'Unknown'}\n`;
      metadata += `Origin: ${process.origin || 'Not specified'}\n`;
      metadata += `Registration Date: ${process.registrationDate || 'Not specified'}\n`;
      metadata += `Last Update: ${process.lastUpdate || 'Not specified'}\n`;
      metadata += '\n';

      return metadata;
    } catch (error) {
      console.error('Error including process metadata:', error);
      return '';
    }
  }

  /**
   * Include party information in system prompt
   * @param {string} processNumber - The process number identifier
   * @returns {string} Formatted party information section
   */
  includesPartyInfo(processNumber) {
    try {
      const process = this.processManager?.getProcess?.(processNumber);
      if (!process) {
        return '';
      }

      let partyInfo = '--- PARTIES ---\n';
      
      if (process.claimant) {
        partyInfo += `Claimant: ${process.claimant.name || 'Not specified'}\n`;
        partyInfo += `  Type: ${process.claimant.type || 'Not specified'}\n`;
      }

      if (process.defendant) {
        partyInfo += `Defendant: ${process.defendant.name || 'Not specified'}\n`;
        partyInfo += `  Type: ${process.defendant.type || 'Not specified'}\n`;
      }

      partyInfo += '\n';
      return partyInfo;
    } catch (error) {
      console.error('Error including party info:', error);
      return '';
    }
  }

  /**
   * Include hearing dates and schedule in system prompt
   * @param {string} processNumber - The process number identifier
   * @returns {string} Formatted hearing schedule section
   */
  includesHearingDates(processNumber) {
    try {
      const process = this.processManager?.getProcess?.(processNumber);
      if (!process || !process.hearings || process.hearings.length === 0) {
        return '';
      }

      let schedule = '--- HEARING SCHEDULE ---\n';
      process.hearings.forEach((hearing, index) => {
        schedule += `Hearing ${index + 1}:\n`;
        schedule += `  Date: ${hearing.date || 'Not scheduled'}\n`;
        schedule += `  Time: ${hearing.time || 'Not specified'}\n`;
        schedule += `  Type: ${hearing.type || 'General'}\n`;
        schedule += `  Status: ${hearing.status || 'Pending'}\n`;
      });
      schedule += '\n';

      return schedule;
    } catch (error) {
      console.error('Error including hearing dates:', error);
      return '';
    }
  }

  /**
   * Include previous petitions context in system prompt
   * @param {string} processNumber - The process number identifier
   * @returns {string} Formatted previous petitions section
   */
  includePreviousPetitions(processNumber) {
    try {
      const process = this.processManager?.getProcess?.(processNumber);
      if (!process || !process.petitions || process.petitions.length === 0) {
        return '';
      }

      let petitions = '--- PREVIOUS PETITIONS ---\n';
      process.petitions.slice(0, 5).forEach((petition, index) => {
        petitions += `${index + 1}. ${petition.title || 'Untitled'}\n`;
        petitions += `   Filed: ${petition.date || 'Not specified'}\n`;
        petitions += `   Type: ${petition.type || 'General'}\n`;
        petitions += `   Summary: ${petition.summary?.substring(0, 100) || 'No summary'}\n`;
      });
      if (process.petitions.length > 5) {
        petitions += `... and ${process.petitions.length - 5} more petitions\n`;
      }
      petitions += '\n';

      return petitions;
    } catch (error) {
      console.error('Error including previous petitions:', error);
      return '';
    }
  }

  /**
   * Include case strategy guidance in system prompt
   * @param {string} processNumber - The process number identifier
   * @param {string} petitionType - Type of petition being drafted
   * @returns {string} Formatted case strategy section
   */
  includesCaseStrategy(processNumber, petitionType) {
    try {
      const process = this.processManager?.getProcess?.(processNumber);
      if (!process) {
        return '';
      }

      let strategy = '--- CASE STRATEGY GUIDANCE ---\n';
      strategy += `Current Petition Type: ${petitionType}\n`;

      // Add strategic guidance based on petition type
      const strategyGuidance = this._getStrategyGuidance(petitionType, process);
      strategy += strategyGuidance;

      strategy += '\nPlease provide recommendations that:\n';
      strategy += '- Are consistent with Brazilian labor law\n';
      strategy += '- Build on previous successful arguments\n';
      strategy += '- Address opposing party counterarguments\n';
      strategy += '- Are pragmatic and achievable\n';
      strategy += '\n';

      return strategy;
    } catch (error) {
      console.error('Error including case strategy:', error);
      return '';
    }
  }

  /**
   * Get strategy guidance based on petition type
   * @private
   * @param {string} petitionType - Type of petition
   * @param {Object} process - Process data object
   * @returns {string} Strategy guidance text
   */
  _getStrategyGuidance(petitionType, process) {
    const strategies = {
      'initial-petition': 'Focus on establishing the legal basis and core arguments. Ensure all required elements are present and properly cited.',
      'response': 'Counter the defendant\'s arguments effectively. Reference relevant jurisprudence and distinguish unfavorable precedents.',
      'appeal': 'Identify specific errors in the lower court decision. Focus on points of law rather than factual disputes.',
      'motion': 'Be concise and objective. Reference specific procedural rules and explain the urgency or importance.',
      'general': 'Provide balanced legal analysis considering both strengths and weaknesses of the position.'
    };

    return `Strategy Focus: ${strategies[petitionType] || strategies['general']}\n`;
  }

  // ==================== MESSAGE CREATION ====================

  /**
   * Create a formatted user message
   * @param {string} processNumber - The process number identifier
   * @param {string} content - Message content
   * @returns {Object} Formatted message object
   */
  createUserMessage(processNumber, content) {
    return this.formatMessage('user', content);
  }

  /**
   * Create a formatted AI (TRABIA) message
   * @param {string} processNumber - The process number identifier
   * @param {string} content - Message content
   * @returns {Object} Formatted message object
   */
  createTrabIAMessage(processNumber, content) {
    return this.formatMessage('trabia', content);
  }

  /**
   * Format message with standard structure
   * @param {string} sender - 'user' or 'trabia'
   * @param {string} content - Message text content
   * @returns {Object} Formatted message {sender, content, timestamp}
   */
  formatMessage(sender, content) {
    if (!['user', 'trabia'].includes(sender)) {
      throw new Error('Sender must be "user" or "trabia"');
    }

    if (typeof content !== 'string' || content.trim() === '') {
      throw new Error('Content must be a non-empty string');
    }

    return {
      sender: sender,
      content: content.trim(),
      timestamp: Date.now()
    };
  }

  // ==================== EXPORT/IMPORT ====================

  /**
   * Export chat as plain text format
   * @param {string} processNumber - The process number identifier
   * @returns {string} Formatted plaintext conversation
   */
  exportChatAsText(processNumber) {
    const messages = this.getChatHistory(processNumber);
    if (messages.length === 0) {
      return `No chat history for process ${processNumber}\n`;
    }

    let text = `CHAT HISTORY - Process ${processNumber}\n`;
    text += `Exported: ${new Date().toISOString()}\n`;
    text += `Total Messages: ${messages.length}\n`;
    text += '='.repeat(60) + '\n\n';

    messages.forEach((msg, index) => {
      const date = new Date(msg.timestamp).toLocaleString();
      const sender = msg.sender === 'user' ? 'USER' : 'TRABIA';
      text += `[${date}] ${sender}:\n`;
      text += `${msg.content}\n`;
      text += '-'.repeat(40) + '\n\n';
    });

    return text;
  }

  /**
   * Export chat as JSON format
   * @param {string} processNumber - The process number identifier
   * @returns {string} JSON string of chat history
   */
  exportChatAsJSON(processNumber) {
    const messages = this.getChatHistory(processNumber);
    const exportData = {
      processNumber: processNumber,
      exportedAt: new Date().toISOString(),
      totalMessages: messages.length,
      messages: messages.map(msg => ({
        sender: msg.sender,
        content: msg.content,
        timestamp: msg.timestamp,
        date: new Date(msg.timestamp).toISOString()
      }))
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Import chat from JSON format
   * @param {string} processNumber - The process number identifier
   * @param {string} jsonData - JSON string with message data
   * @returns {Object} Import result {success, count, errors}
   */
  importChatFromJSON(processNumber, jsonData) {
    try {
      const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
      
      if (!data.messages || !Array.isArray(data.messages)) {
        throw new Error('Invalid JSON format: messages array required');
      }

      const messages = data.messages.map(msg => ({
        sender: msg.sender,
        content: msg.content,
        timestamp: msg.timestamp || Date.now()
      }));

      const count = this.saveChatHistory(processNumber, messages);

      return {
        success: true,
        count: count,
        errors: []
      };
    } catch (error) {
      return {
        success: false,
        count: 0,
        errors: [error.message]
      };
    }
  }

  // ==================== ANALYTICS ====================

  /**
   * Get message statistics for a process
   * @param {string} processNumber - The process number identifier
   * @returns {Object} Statistics {totalMessages, userMessages, trabiaMsgs, messageRatio}
   */
  getMessageStats(processNumber) {
    const messages = this.getChatHistory(processNumber);
    const userMessages = messages.filter(m => m.sender === 'user').length;
    const trabiaMsgs = messages.filter(m => m.sender === 'trabia').length;

    return {
      totalMessages: messages.length,
      userMessages: userMessages,
      trabiaMsgs: trabiaMsgs,
      messageRatio: userMessages > 0 ? (trabiaMsgs / userMessages).toFixed(2) : 0
    };
  }

  /**
   * Get the time span of the conversation
   * @param {string} processNumber - The process number identifier
   * @returns {Object} Duration metrics {startTime, endTime, durationMs, durationFormatted}
   */
  getChatDuration(processNumber) {
    const messages = this.getChatHistory(processNumber);
    if (messages.length === 0) {
      return {
        startTime: null,
        endTime: null,
        durationMs: 0,
        durationFormatted: 'No messages'
      };
    }

    const startTime = messages[0].timestamp;
    const endTime = messages[messages.length - 1].timestamp;
    const durationMs = endTime - startTime;

    const hours = Math.floor(durationMs / 3600000);
    const minutes = Math.floor((durationMs % 3600000) / 60000);
    const seconds = Math.floor((durationMs % 60000) / 1000);

    let formatted = [];
    if (hours > 0) formatted.push(`${hours}h`);
    if (minutes > 0) formatted.push(`${minutes}m`);
    if (seconds > 0) formatted.push(`${seconds}s`);

    return {
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      durationMs: durationMs,
      durationFormatted: formatted.length > 0 ? formatted.join(' ') : '0s'
    };
  }

  /**
   * Extract keywords/topics from chat history
   * @param {string} processNumber - The process number identifier
   * @returns {Object} Topics with frequency {topics: Array<{word, count}>, uniqueTopics}
   */
  getTopics(processNumber) {
    const messages = this.getChatHistory(processNumber);
    const contentText = messages.map(m => m.content).join(' ');

    // Common legal keywords in Portuguese
    const legalKeywords = [
      'direito', 'lei', 'trabalho', 'processo', 'reclamação', 'rescisão',
      'indenização', 'dano', 'sentença', 'recurso', 'apelação', 'homologação',
      'acordo', 'dissídio', 'arbitragem', 'nulidade', 'suspensão', 'extinção',
      'contrato', 'empregador', 'empregado', 'salário', 'férias', 'décimo-terceiro',
      'fundo de garantia', 'aviso prévio', 'multa', 'compensação', 'mora', 'juros'
    ];

    const keywords = new Map();

    legalKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      const matches = contentText.match(regex);
      if (matches) {
        keywords.set(keyword, matches.length);
      }
    });

    // Sort by frequency
    const topics = Array.from(keywords.entries())
      .map(([word, count]) => ({ word, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 topics

    return {
      topics: topics,
      uniqueTopics: keywords.size
    };
  }
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChatContextManager;
}
