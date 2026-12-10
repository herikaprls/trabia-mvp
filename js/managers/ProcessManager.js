/**
 * ProcessManager.js
 * Manages complete CRUD operations for legal processes
 * Extends EventEmitter to emit events on process changes
 * Integrates with LocalStorageManager for data persistence
 */

const EventEmitter = require('events');

/**
 * ProcessManager class for handling all process-related operations
 * @class ProcessManager
 * @extends EventEmitter
 */
class ProcessManager extends EventEmitter {
  /**
   * Initialize ProcessManager with storage and load existing processes
   * @param {Object} storageManager - LocalStorageManager instance for persistence
   * @throws {Error} If storageManager is not provided
   */
  constructor(storageManager) {
    super();
    
    if (!storageManager) {
      throw new Error('StorageManager is required for ProcessManager initialization');
    }
    
    this.storageManager = storageManager;
    this.processes = new Map();
    this.statusHistory = new Map();
    this.notes = new Map();
    this.documents = new Map();
    this.chats = new Map();
    
    // Load existing processes from storage
    this._loadProcesses();
  }

  /**
   * Load all processes from storage on initialization
   * @private
   */
  _loadProcesses() {
    try {
      const stored = this.storageManager.getItem('processes');
      if (stored && typeof stored === 'object') {
        Object.entries(stored).forEach(([key, process]) => {
          this.processes.set(key, process);
          if (stored[`${key}:history`]) {
            this.statusHistory.set(key, stored[`${key}:history`]);
          }
          if (stored[`${key}:notes`]) {
            this.notes.set(key, stored[`${key}:notes`]);
          }
        });
      }
    } catch (error) {
      console.error('Error loading processes from storage:', error);
    }
  }

  /**
   * Persist all processes to storage
   * @private
   */
  _saveProcesses() {
    try {
      const data = {};
      this.processes.forEach((process, key) => {
        data[key] = process;
        if (this.statusHistory.has(key)) {
          data[`${key}:history`] = this.statusHistory.get(key);
        }
        if (this.notes.has(key)) {
          data[`${key}:notes`] = this.notes.get(key);
        }
      });
      this.storageManager.setItem('processes', data);
    } catch (error) {
      console.error('Error saving processes to storage:', error);
      throw new Error('Failed to save processes to storage');
    }
  }

  /**
   * Create a new process with validation
   * @param {Object} processData - Process data to create
   * @param {string} processData.processNumber - Legal process number (CNJ format)
   * @param {string} processData.title - Process title
   * @param {string} [processData.status='active'] - Process status
   * @param {number} [processData.trtNumber] - TRT number
   * @param {Object} [processData.metadata] - Additional metadata
   * @returns {Object} Created process with status and id
   * @throws {Error} If process number is invalid or duplicate
   * @emits process:created
   */
  create(processData) {
    try {
      // Validate required fields
      if (!processData || !processData.processNumber) {
        throw new Error('Process number is required');
      }

      if (!processData.title) {
        throw new Error('Process title is required');
      }

      // Check for duplicates
      if (this.validateDuplicates(processData.processNumber)) {
        throw new Error(`Process ${processData.processNumber} already exists`);
      }

      // Create process object with defaults
      const process = {
        id: this._generateProcessId(),
        processNumber: processData.processNumber,
        title: processData.title,
        status: processData.status || 'active',
        trtNumber: processData.trtNumber,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        metadata: processData.metadata || {},
        documentCount: 0,
        chatMessageCount: 0
      };

      // Store process
      this.processes.set(processData.processNumber, process);

      // Initialize empty status history
      this.statusHistory.set(processData.processNumber, [{
        status: process.status,
        changedAt: process.createdAt,
        reason: 'Process created'
      }]);

      // Initialize empty documents and chat arrays
      this.documents.set(processData.processNumber, []);
      this.chats.set(processData.processNumber, []);

      // Persist to storage
      this._saveProcesses();

      // Emit event
      this.emit('process:created', process);

      return {
        success: true,
        process,
        message: `Process ${processData.processNumber} created successfully`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Retrieve a process by number
   * @param {string} processNumber - Process number to retrieve
   * @returns {Object|null} Process object or null if not found
   */
  read(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      const process = this.processes.get(processNumber);
      if (!process) {
        return {
          success: false,
          error: `Process ${processNumber} not found`
        };
      }

      return {
        success: true,
        process
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Retrieve all processes with optional filtering
   * @param {Object} [filters] - Optional filters
   * @param {string} [filters.status] - Filter by status (active, archived, closed)
   * @param {number} [filters.trtNumber] - Filter by TRT number
   * @param {string} [filters.startDate] - Filter by creation date (ISO string)
   * @param {string} [filters.endDate] - Filter by creation date (ISO string)
   * @returns {Object} Array of processes matching filters
   */
  readAll(filters = {}) {
    try {
      let results = Array.from(this.processes.values());

      // Apply status filter
      if (filters.status) {
        results = results.filter(p => p.status === filters.status);
      }

      // Apply TRT number filter
      if (filters.trtNumber !== undefined && filters.trtNumber !== null) {
        results = results.filter(p => p.trtNumber === filters.trtNumber);
      }

      // Apply date range filter
      if (filters.startDate) {
        const start = new Date(filters.startDate);
        results = results.filter(p => new Date(p.createdAt) >= start);
      }

      if (filters.endDate) {
        const end = new Date(filters.endDate);
        results = results.filter(p => new Date(p.createdAt) <= end);
      }

      return {
        success: true,
        processes: results,
        count: results.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        processes: []
      };
    }
  }

  /**
   * Update process fields
   * @param {string} processNumber - Process number to update
   * @param {Object} updates - Fields to update
   * @returns {Object} Updated process
   * @throws {Error} If process not found
   * @emits process:updated
   */
  update(processNumber, updates) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      const process = this.processes.get(processNumber);
      if (!process) {
        throw new Error(`Process ${processNumber} not found`);
      }

      // Update allowed fields
      const allowedFields = ['title', 'status', 'metadata'];
      const updateFields = {};

      allowedFields.forEach(field => {
        if (field in updates) {
          updateFields[field] = updates[field];
        }
      });

      // Apply updates
      const updated = {
        ...process,
        ...updateFields,
        updatedAt: new Date().toISOString()
      };

      this.processes.set(processNumber, updated);
      this._saveProcesses();

      // Emit event
      this.emit('process:updated', {
        processNumber,
        previous: process,
        updated,
        changes: updateFields
      });

      return {
        success: true,
        process: updated,
        message: `Process ${processNumber} updated successfully`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Delete a process and cascade delete related data
   * @param {string} processNumber - Process number to delete
   * @returns {Object} Deletion result
   * @emits process:deleted
   */
  delete(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      const process = this.processes.get(processNumber);
      if (!process) {
        throw new Error(`Process ${processNumber} not found`);
      }

      // Cascade delete related data
      this.processes.delete(processNumber);
      this.statusHistory.delete(processNumber);
      this.notes.delete(processNumber);
      this.documents.delete(processNumber);
      this.chats.delete(processNumber);

      this._saveProcesses();

      // Emit event
      this.emit('process:deleted', {
        processNumber,
        deletedAt: new Date().toISOString()
      });

      return {
        success: true,
        message: `Process ${processNumber} and all related data deleted successfully`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check if a process number already exists
   * @param {string} processNumber - Process number to check
   * @returns {boolean} True if exists
   */
  validateDuplicates(processNumber) {
    return this.processes.has(processNumber);
  }

  /**
   * Get total count of processes
   * @returns {number} Total process count
   */
  getProcessCount() {
    return this.processes.size;
  }

  /**
   * Get all processes from a specific TRT
   * @param {number} trtNumber - TRT court number
   * @returns {Object} Array of processes from that TRT
   */
  getProcessByTRT(trtNumber) {
    try {
      if (trtNumber === undefined || trtNumber === null) {
        throw new Error('TRT number is required');
      }

      const results = Array.from(this.processes.values()).filter(
        p => p.trtNumber === trtNumber
      );

      return {
        success: true,
        processes: results,
        count: results.length,
        trtNumber
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        processes: []
      };
    }
  }

  /**
   * Get all active processes
   * @returns {Object} Array of active processes
   */
  getActiveProcesses() {
    try {
      const results = Array.from(this.processes.values()).filter(
        p => p.status === 'active'
      );

      return {
        success: true,
        processes: results,
        count: results.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        processes: []
      };
    }
  }

  /**
   * Update process status
   * @param {string} processNumber - Process number
   * @param {string} newStatus - New status value
   * @param {string} [reason] - Reason for status change
   * @returns {Object} Updated status result
   * @emits process:status-changed
   */
  updateStatus(processNumber, newStatus, reason = '') {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!newStatus) {
        throw new Error('New status is required');
      }

      const process = this.processes.get(processNumber);
      if (!process) {
        throw new Error(`Process ${processNumber} not found`);
      }

      const oldStatus = process.status;

      // Update status
      process.status = newStatus;
      process.updatedAt = new Date().toISOString();
      this.processes.set(processNumber, process);

      // Track status change
      this.trackStatusChange(processNumber, oldStatus, newStatus, reason);

      this._saveProcesses();

      // Emit event
      this.emit('process:status-changed', {
        processNumber,
        oldStatus,
        newStatus,
        reason,
        changedAt: new Date().toISOString()
      });

      return {
        success: true,
        processNumber,
        oldStatus,
        newStatus,
        message: `Status updated from ${oldStatus} to ${newStatus}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get status change history for a process
   * @param {string} processNumber - Process number
   * @returns {Object} Array of status history
   */
  getStatusHistory(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      const history = this.statusHistory.get(processNumber) || [];

      return {
        success: true,
        processNumber,
        history,
        count: history.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        history: []
      };
    }
  }

  /**
   * Track a status change in history
   * @param {string} processNumber - Process number
   * @param {string} oldStatus - Previous status
   * @param {string} newStatus - New status
   * @param {string} [reason] - Reason for change
   * @private
   */
  trackStatusChange(processNumber, oldStatus, newStatus, reason = '') {
    try {
      if (!this.statusHistory.has(processNumber)) {
        this.statusHistory.set(processNumber, []);
      }

      const history = this.statusHistory.get(processNumber);
      history.push({
        status: newStatus,
        previousStatus: oldStatus,
        changedAt: new Date().toISOString(),
        reason
      });

      // Keep last 100 entries
      if (history.length > 100) {
        history.shift();
      }

      this._saveProcesses();
    } catch (error) {
      console.error('Error tracking status change:', error);
    }
  }

  /**
   * Attach a document to a process
   * @param {string} processNumber - Process number
   * @param {Object} document - Document object
   * @param {string} document.id - Document ID
   * @param {string} document.name - Document name
   * @param {string} document.type - Document type/MIME type
   * @param {string} [document.content] - Document content
   * @param {Object} [document.metadata] - Additional metadata
   * @returns {Object} Attachment result
   * @emits process:documented
   */
  attachDocument(processNumber, document) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!document || !document.id || !document.name) {
        throw new Error('Document must have id and name');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      if (!this.documents.has(processNumber)) {
        this.documents.set(processNumber, []);
      }

      const doc = {
        id: document.id,
        name: document.name,
        type: document.type || 'unknown',
        content: document.content || null,
        metadata: document.metadata || {},
        attachedAt: new Date().toISOString()
      };

      const docs = this.documents.get(processNumber);
      docs.push(doc);

      // Update document count in process
      const process = this.processes.get(processNumber);
      process.documentCount = docs.length;
      process.updatedAt = new Date().toISOString();
      this.processes.set(processNumber, process);

      this._saveProcesses();

      // Emit event
      this.emit('process:documented', {
        processNumber,
        documentId: document.id,
        documentName: document.name,
        attachedAt: doc.attachedAt
      });

      return {
        success: true,
        documentId: document.id,
        message: `Document ${document.name} attached to process ${processNumber}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all documents for a process
   * @param {string} processNumber - Process number
   * @returns {Object} Array of documents
   */
  getDocuments(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      const documents = this.documents.get(processNumber) || [];

      return {
        success: true,
        processNumber,
        documents,
        count: documents.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        documents: []
      };
    }
  }

  /**
   * Delete a document from a process
   * @param {string} processNumber - Process number
   * @param {string} docId - Document ID to delete
   * @returns {Object} Deletion result
   */
  deleteDocument(processNumber, docId) {
    try {
      if (!processNumber || !docId) {
        throw new Error('Process number and document ID are required');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      const documents = this.documents.get(processNumber) || [];
      const index = documents.findIndex(d => d.id === docId);

      if (index === -1) {
        throw new Error(`Document ${docId} not found`);
      }

      documents.splice(index, 1);

      // Update document count in process
      const process = this.processes.get(processNumber);
      process.documentCount = documents.length;
      process.updatedAt = new Date().toISOString();
      this.processes.set(processNumber, process);

      this._saveProcesses();

      return {
        success: true,
        message: `Document ${docId} deleted from process ${processNumber}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get chat history for a process
   * @param {string} processNumber - Process number
   * @returns {Object} Array of chat messages
   */
  getChat(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      const messages = this.chats.get(processNumber) || [];

      return {
        success: true,
        processNumber,
        messages,
        count: messages.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        messages: []
      };
    }
  }

  /**
   * Save complete chat history for a process
   * @param {string} processNumber - Process number
   * @param {Array} messages - Array of message objects
   * @returns {Object} Save result
   */
  saveChat(processNumber, messages) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!Array.isArray(messages)) {
        throw new Error('Messages must be an array');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      // Validate and normalize messages
      const normalizedMessages = messages.map(msg => ({
        id: msg.id || this._generateMessageId(),
        role: msg.role || 'user',
        content: msg.content || '',
        timestamp: msg.timestamp || new Date().toISOString(),
        metadata: msg.metadata || {}
      }));

      this.chats.set(processNumber, normalizedMessages);

      // Update chat message count in process
      const process = this.processes.get(processNumber);
      process.chatMessageCount = normalizedMessages.length;
      process.updatedAt = new Date().toISOString();
      this.processes.set(processNumber, process);

      this._saveProcesses();

      return {
        success: true,
        processNumber,
        messageCount: normalizedMessages.length,
        message: `Chat history saved for process ${processNumber}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Append a single message to process chat
   * @param {string} processNumber - Process number
   * @param {Object} message - Message object
   * @param {string} message.role - Message role (user, assistant, system)
   * @param {string} message.content - Message content
   * @param {Object} [message.metadata] - Additional metadata
   * @returns {Object} Message add result
   */
  appendMessage(processNumber, message) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!message || !message.role || !message.content) {
        throw new Error('Message must have role and content');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      if (!this.chats.has(processNumber)) {
        this.chats.set(processNumber, []);
      }

      const msg = {
        id: message.id || this._generateMessageId(),
        role: message.role,
        content: message.content,
        timestamp: message.timestamp || new Date().toISOString(),
        metadata: message.metadata || {}
      };

      const messages = this.chats.get(processNumber);
      messages.push(msg);

      // Update chat message count in process
      const process = this.processes.get(processNumber);
      process.chatMessageCount = messages.length;
      process.updatedAt = new Date().toISOString();
      this.processes.set(processNumber, process);

      this._saveProcesses();

      return {
        success: true,
        messageId: msg.id,
        processNumber,
        message: `Message appended to process ${processNumber}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Generate a unique process ID
   * @private
   * @returns {string} Generated ID
   */
  _generateProcessId() {
    return `proc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate a unique message ID
   * @private
   * @returns {string} Generated ID
   */
  _generateMessageId() {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get all event listeners (for testing/debugging)
   * @returns {Object} Object with event names and listener counts
   */
  getEventStats() {
    const stats = {
      'process:created': this.listenerCount('process:created'),
      'process:updated': this.listenerCount('process:updated'),
      'process:deleted': this.listenerCount('process:deleted'),
      'process:status-changed': this.listenerCount('process:status-changed'),
      'process:documented': this.listenerCount('process:documented')
    };
    return stats;
  }

  /**
   * Export all data as a structured JSON object with timestamps
   * @returns {Object} Exported data structure with metadata
   * @example
   * {
   *   timestamp: '2024-01-01T12:00:00Z',
   *   exportedAt: '2024-01-01T12:00:00Z',
   *   data: {
   *     processes: [...],
   *     chats: {...},
   *     documents: {...}
   *   },
   *   counts: { processes, chats, documents }
   * }
   */
  exportAllData() {
    try {
      const exportData = {
        timestamp: new Date().toISOString(),
        exportedAt: new Date().toISOString(),
        version: '1.0',
        data: {
          processes: Array.from(this.processes.entries()).map(([key, value]) => ({
            processNumber: key,
            ...value
          })),
          chats: {},
          documents: {}
        },
        counts: {
          processes: this.processes.size,
          chats: 0,
          documents: 0
        },
        statusHistory: {}
      };

      // Collect all chats
      this.chats.forEach((messages, processNumber) => {
        if (messages && messages.length > 0) {
          exportData.data.chats[processNumber] = messages;
          exportData.counts.chats += messages.length;
        }
      });

      // Collect all documents
      this.documents.forEach((docs, processNumber) => {
        if (docs && docs.length > 0) {
          exportData.data.documents[processNumber] = docs;
          exportData.counts.documents += docs.length;
        }
      });

      // Collect status history
      this.statusHistory.forEach((history, processNumber) => {
        if (history && history.length > 0) {
          exportData.statusHistory[processNumber] = history;
        }
      });

      return {
        success: true,
        exportData,
        message: 'Data exported successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Import data from a structured JSON object with validation
   * Supports merge (default) or replace conflict resolution
   * @param {Object} importJson - JSON data to import
   * @param {Object} [options] - Import options
   * @param {string} [options.mode='merge'] - 'merge' or 'replace' for conflicts
   * @param {boolean} [options.skipErrors=false] - Continue importing on errors
   * @returns {Object} Import result with counts and errors
   * @example
   * {
   *   imported: 15,
   *   skipped: 2,
   *   errors: ['Process ABC already exists'],
   *   summary: { processes: 5, chats: 7, documents: 3 }
   * }
   */
  importData(importJson, options = {}) {
    try {
      if (!importJson || typeof importJson !== 'object') {
        throw new Error('Import data must be a valid JSON object');
      }

      const mode = options.mode || 'merge';
      const skipErrors = options.skipErrors || false;
      const errors = [];
      let importedCount = 0;
      let skippedCount = 0;

      const summary = {
        processes: 0,
        chats: 0,
        documents: 0
      };

      // Validate structure
      if (!importJson.data) {
        throw new Error('Import data must contain a "data" property');
      }

      const { processes = [], chats = {}, documents = {} } = importJson.data;

      // Import processes
      if (Array.isArray(processes)) {
        processes.forEach(process => {
          try {
            const { processNumber, ...processData } = process;

            if (!processNumber) {
              throw new Error('Process must have processNumber');
            }

            const exists = this.processes.has(processNumber);

            if (exists && mode === 'merge') {
              // Merge: preserve existing, skip import
              skippedCount++;
              errors.push(`Process ${processNumber} already exists (merge mode - skipped)`);
              return;
            }

            if (exists && mode === 'replace') {
              // Replace: delete existing and reimport
              this.processes.delete(processNumber);
              this.statusHistory.delete(processNumber);
            }

            // Import process
            this.processes.set(processNumber, {
              ...processData,
              processNumber,
              importedAt: new Date().toISOString()
            });

            importedCount++;
            summary.processes++;
          } catch (err) {
            errors.push(`Failed to import process: ${err.message}`);
            skippedCount++;
            if (!skipErrors) throw err;
          }
        });
      }

      // Import chats
      if (typeof chats === 'object') {
        Object.entries(chats).forEach(([processNumber, messages]) => {
          try {
            if (!Array.isArray(messages)) {
              throw new Error('Chat messages must be an array');
            }

            if (!this.processes.has(processNumber)) {
              errors.push(`Cannot import chat for ${processNumber}: process not found`);
              skippedCount += messages.length;
              return;
            }

            this.chats.set(processNumber, messages);
            importedCount += messages.length;
            summary.chats += messages.length;
          } catch (err) {
            errors.push(`Failed to import chat for ${processNumber}: ${err.message}`);
            skippedCount++;
            if (!skipErrors) throw err;
          }
        });
      }

      // Import documents
      if (typeof documents === 'object') {
        Object.entries(documents).forEach(([processNumber, docs]) => {
          try {
            if (!Array.isArray(docs)) {
              throw new Error('Documents must be an array');
            }

            if (!this.processes.has(processNumber)) {
              errors.push(`Cannot import documents for ${processNumber}: process not found`);
              skippedCount += docs.length;
              return;
            }

            this.documents.set(processNumber, docs);
            importedCount += docs.length;
            summary.documents += docs.length;
          } catch (err) {
            errors.push(`Failed to import documents for ${processNumber}: ${err.message}`);
            skippedCount++;
            if (!skipErrors) throw err;
          }
        });
      }

      // Save all imported data
      this._saveProcesses();

      return {
        success: errors.length === 0 || skipErrors,
        imported: importedCount,
        skipped: skippedCount,
        errors,
        summary,
        message: `Successfully imported ${importedCount} items (${skippedCount} skipped)`
      };
    } catch (error) {
      return {
        success: false,
        imported: 0,
        errors: [error.message],
        error: error.message
      };
    }
  }

  /**
   * Export processes data as CSV format
   * Includes process number, status, parties, and date information
   * @param {Object} [options] - Export options
   * @param {Array<string>} [options.columns] - Custom columns to include
   * @returns {Object} CSV string and metadata
   * @example
   * "Process Number,Status,TRT Number,Created At,Updated At\n..."
   */
  exportAsCSV(options = {}) {
    try {
      const defaultColumns = ['processNumber', 'status', 'trtNumber', 'createdAt', 'updatedAt', 'title', 'documentCount', 'chatMessageCount'];
      const columns = options.columns || defaultColumns;

      if (!Array.isArray(columns) || columns.length === 0) {
        throw new Error('Columns must be a non-empty array');
      }

      // Build CSV header
      const header = columns.join(',');

      // Build CSV rows
      const rows = Array.from(this.processes.values()).map(process => {
        return columns.map(col => {
          const value = process[col];

          // Escape values for CSV
          if (value === null || value === undefined) {
            return '';
          }

          const stringValue = String(value);
          if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return `"${stringValue.replace(/"/g, '""')}"`;
          }

          return stringValue;
        }).join(',');
      });

      const csv = [header, ...rows].join('\n');

      return {
        success: true,
        csv,
        processCount: this.processes.size,
        columns,
        message: `Exported ${this.processes.size} processes as CSV`
      };
    } catch (error) {
      return {
        success: false,
        csv: '',
        error: error.message
      };
    }
  }

  /**
   * Generate a timestamped backup of all data in backup format
   * Creates a backup object ready to be saved as JSON file
   * @param {Object} [options] - Backup options
   * @param {string} [options.name] - Custom backup name
   * @returns {Object} Backup data structure with file information
   * @example
   * {
   *   backupFile: 'backup-2024-01-01-120000.json',
   *   backup: { timestamp, data, counts, ... },
   *   size: '2.5KB'
   * }
   */
  generateBackup(options = {}) {
    try {
      const now = new Date();
      const timestamp = now.toISOString();
      const dateString = now.toISOString().replace(/[:.]/g, '').split('T')[0];
      const timeString = now.toISOString().split('T')[1].replace(/[:.]/g, '').split('Z')[0];

      const backupName = options.name || `backup-${dateString}-${timeString}`;
      const backupFile = `${backupName}.json`;

      const backup = {
        backupTimestamp: timestamp,
        backupName,
        backupVersion: '1.0',
        source: 'ProcessManager',
        data: {
          processes: Array.from(this.processes.entries()).map(([key, value]) => ({
            processNumber: key,
            ...value
          })),
          chats: {},
          documents: {},
          statusHistory: {}
        },
        counts: {
          processes: this.processes.size,
          chats: 0,
          documents: 0,
          statusUpdates: 0
        },
        metadata: {
          backupCreatedAt: timestamp,
          totalItems: this.processes.size + this.chats.size + this.documents.size
        }
      };

      // Collect chats
      this.chats.forEach((messages, processNumber) => {
        if (messages && messages.length > 0) {
          backup.data.chats[processNumber] = messages;
          backup.counts.chats += messages.length;
        }
      });

      // Collect documents
      this.documents.forEach((docs, processNumber) => {
        if (docs && docs.length > 0) {
          backup.data.documents[processNumber] = docs;
          backup.counts.documents += docs.length;
        }
      });

      // Collect status history
      this.statusHistory.forEach((history, processNumber) => {
        if (history && history.length > 0) {
          backup.data.statusHistory[processNumber] = history;
          backup.counts.statusUpdates += history.length;
        }
      });

      // Calculate approximate size
      const backupJson = JSON.stringify(backup);
      const sizeBytes = new Blob([backupJson]).size;
      const sizeKB = (sizeBytes / 1024).toFixed(2);

      return {
        success: true,
        backupFile,
        backup,
        fileInfo: {
          name: backupFile,
          size: `${sizeKB}KB`,
          sizeBytes,
          createdAt: timestamp
        },
        message: `Backup generated: ${backupFile}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Restore data from a backup file format
   * Validates backup integrity and restores processes, chats, and documents
   * @param {Object} backupJson - Backup JSON object to restore from
   * @param {Object} [options] - Restore options
   * @param {string} [options.mode='merge'] - 'merge' or 'replace' for conflicts
   * @param {boolean} [options.validateVersion=true] - Validate backup version compatibility
   * @returns {Object} Restore result with counts and status
   * @example
   * {
   *   restored: 25,
   *   processes: 5,
   *   chats: 12,
   *   documents: 8,
   *   backupTimestamp: '2024-01-01T12:00:00Z'
   * }
   */
  importFromBackup(backupJson, options = {}) {
    try {
      if (!backupJson || typeof backupJson !== 'object') {
        throw new Error('Backup data must be a valid JSON object');
      }

      const validateVersion = options.validateVersion !== false;
      const mode = options.mode || 'merge';

      // Validate backup structure
      if (!backupJson.backupVersion && validateVersion) {
        throw new Error('Invalid backup format: missing backupVersion');
      }

      if (!backupJson.data) {
        throw new Error('Invalid backup format: missing data property');
      }

      // Warn about version mismatch but allow import
      if (validateVersion && backupJson.backupVersion !== '1.0') {
        console.warn(`Backup version ${backupJson.backupVersion} may not be compatible`);
      }

      // Use the standard importData with backup data structure
      const importResult = this.importData(backupJson, { mode, skipErrors: false });

      if (importResult.success) {
        return {
          success: true,
          restored: importResult.imported,
          processes: importResult.summary.processes,
          chats: importResult.summary.chats,
          documents: importResult.summary.documents,
          backupTimestamp: backupJson.backupTimestamp,
          backupName: backupJson.backupName,
          errors: importResult.errors,
          message: `Backup restored successfully: ${importResult.imported} items`
        };
      } else {
        throw new Error(importResult.error || 'Failed to restore backup');
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        restored: 0
      };
    }
  }
  /**
   * Update user notes for a process
   * @param {string} processNumber - Process number
   * @param {string} notes - Notes content
   * @returns {Object} Update result with success status
   * @throws {Error} If process not found
   * @emits process:notes-updated
   */
  updateNotes(processNumber, notes) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      if (typeof notes !== 'string') {
        throw new Error('Notes must be a string');
      }

      const previousNotes = this.notes.get(processNumber) || '';
      
      this.notes.set(processNumber, notes);

      // Update lastModified on the process
      const process = this.processes.get(processNumber);
      process.updatedAt = new Date().toISOString();
      this.processes.set(processNumber, process);

      this._saveProcesses();

      // Emit event
      this.emit('process:notes-updated', {
        processNumber,
        previousNotes,
        notes,
        updatedAt: process.updatedAt
      });

      return {
        success: true,
        processNumber,
        notes,
        message: `Notes updated for process ${processNumber}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get current status of a process
   * @param {string} processNumber - Process number
   * @returns {Object} Current status information
   * @throws {Error} If process not found
   */
  getStatus(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      const process = this.processes.get(processNumber);
      if (!process) {
        throw new Error(`Process ${processNumber} not found`);
      }

      return {
        success: true,
        processNumber,
        status: process.status,
        lastUpdated: process.updatedAt,
        message: `Current status: ${process.status}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get user notes for a process
   * @param {string} processNumber - Process number
   * @returns {Object} Notes content and metadata
   * @throws {Error} If process not found
   */
  getNotes(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      const notes = this.notes.get(processNumber) || '';

      return {
        success: true,
        processNumber,
        notes,
        isEmpty: notes.length === 0,
        length: notes.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        notes: ''
      };
    }
  }

  /**
   * Get the most recent status change for a process
   * @param {string} processNumber - Process number
   * @returns {Object} Last status change details
   * @throws {Error} If process not found or no history exists
   */
  getLastStatusChange(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      const history = this.statusHistory.get(processNumber) || [];
      
      if (history.length === 0) {
        return {
          success: true,
          processNumber,
          change: null,
          message: 'No status change history available'
        };
      }

      const lastChange = history[history.length - 1];

      return {
        success: true,
        processNumber,
        change: {
          status: lastChange.status,
          previousStatus: lastChange.previousStatus,
          changedAt: lastChange.changedAt,
          reason: lastChange.reason || ''
        },
        message: `Last change: ${lastChange.previousStatus} → ${lastChange.status}`
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Clear all notes for a process (empty notes field)
   * @param {string} processNumber - Process number
   * @returns {Object} Clear result with success status
   * @throws {Error} If process not found
   * @emits process:notes-cleared
   */
  clearNotes(processNumber) {
    try {
      if (!processNumber) {
        throw new Error('Process number is required');
      }

      if (!this.processes.has(processNumber)) {
        throw new Error(`Process ${processNumber} not found`);
      }

      const previousNotes = this.notes.get(processNumber) || '';
      
      this.notes.set(processNumber, '');

      // Update lastModified on the process
      const process = this.processes.get(processNumber);
      process.updatedAt = new Date().toISOString();
      this.processes.set(processNumber, process);

      this._saveProcesses();

      // Emit event
      this.emit('process:notes-cleared', {
        processNumber,
        clearedAt: process.updatedAt,
        previousNotesLength: previousNotes.length
      });

      return {
        success: true,
        processNumber,
        message: `Notes cleared for process ${processNumber}`,
        previousNotesLength: previousNotes.length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ProcessManager;
}
