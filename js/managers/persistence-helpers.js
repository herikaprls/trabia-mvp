/**
 * Persistence Helpers - High-level convenience functions for HPRLS data management
 * 
 * Provides a simple API for managing processes, chats, and documents
 * Built on top of LocalStorageManager singleton
 */

/** @type {LocalStorageManager|null} */
let _persistenceInstance = null;

/**
 * Gets or creates the singleton LocalStorageManager instance
 * @returns {LocalStorageManager} The persistence manager instance
 * @throws {Error} If localStorage is not available
 */
function getPersistence() {
  if (!_persistenceInstance) {
    try {
      _persistenceInstance = new LocalStorageManager();
    } catch (error) {
      console.error('Failed to initialize LocalStorageManager:', error);
      throw new Error('Persistence layer unavailable: ' + error.message);
    }
  }
  return _persistenceInstance;
}

/**
 * Saves a process object to storage
 * 
 * @param {Object} processObj - The process object to save
 * @param {string} processObj.processNumber - Unique process identifier
 * @param {string} processObj.title - Process title
 * @param {*} [processObj.data] - Additional process data
 * @returns {Object} Result object {success: boolean, data: Object|null, error: string|null}
 * 
 * @example
 * const result = saveProcess({
 *   processNumber: '0123456-78.9012.3.45.6789',
 *   title: 'My Legal Case',
 *   data: { description: 'Case details' }
 * });
 */
function saveProcess(processObj) {
  try {
    if (!processObj) {
      return { success: false, data: null, error: 'Process object is required' };
    }

    if (!processObj.processNumber) {
      return { success: false, data: null, error: 'processNumber is required' };
    }

    const manager = getPersistence();
    
    // Get existing processes or initialize empty array
    let processes = manager.getKey('hprls_saved_processes') || [];
    
    if (!Array.isArray(processes)) {
      processes = [];
    }

    // Add timestamp if not present
    if (!processObj.timestamp) {
      processObj.timestamp = new Date().toISOString();
    }

    // Check if process already exists and update or add
    const existingIndex = processes.findIndex(p => p.processNumber === processObj.processNumber);
    if (existingIndex >= 0) {
      processes[existingIndex] = { ...processes[existingIndex], ...processObj };
    } else {
      processes.push(processObj);
    }

    // Save back to storage
    manager.setKey('hprls_saved_processes', processes);

    return { 
      success: true, 
      data: processObj, 
      error: null 
    };
  } catch (error) {
    console.error('Error saving process:', error);
    return { 
      success: false, 
      data: null, 
      error: error.message 
    };
  }
}

/**
 * Retrieves all saved processes from storage
 * 
 * @returns {Object} Result object {success: boolean, data: Array, error: string|null}
 * 
 * @example
 * const result = getProcesses();
 * if (result.success) {
 *   console.log(`Found ${result.data.length} processes`);
 * }
 */
function getProcesses() {
  try {
    const manager = getPersistence();
    const processes = manager.getKey('hprls_saved_processes') || [];

    if (!Array.isArray(processes)) {
      return { 
        success: false, 
        data: [], 
        error: 'Invalid processes data format' 
      };
    }

    return { 
      success: true, 
      data: processes, 
      error: null 
    };
  } catch (error) {
    console.error('Error retrieving processes:', error);
    return { 
      success: false, 
      data: [], 
      error: error.message 
    };
  }
}

/**
 * Retrieves a specific process by process number
 * 
 * @param {string} processNumber - The process identifier
 * @returns {Object} Result object {success: boolean, data: Object|null, error: string|null}
 * 
 * @example
 * const result = getProcess('0123456-78.9012.3.45.6789');
 * if (result.success && result.data) {
 *   console.log('Found process:', result.data.title);
 * }
 */
function getProcess(processNumber) {
  try {
    if (!processNumber) {
      return { 
        success: false, 
        data: null, 
        error: 'processNumber is required' 
      };
    }

    const manager = getPersistence();
    const processes = manager.getKey('hprls_saved_processes') || [];

    if (!Array.isArray(processes)) {
      return { 
        success: false, 
        data: null, 
        error: 'Invalid processes data format' 
      };
    }

    const process = processes.find(p => p.processNumber === processNumber);

    if (!process) {
      return { 
        success: false, 
        data: null, 
        error: `Process "${processNumber}" not found` 
      };
    }

    return { 
      success: true, 
      data: process, 
      error: null 
    };
  } catch (error) {
    console.error('Error retrieving process:', error);
    return { 
      success: false, 
      data: null, 
      error: error.message 
    };
  }
}

/**
 * Deletes a process from storage
 * 
 * @param {string} processNumber - The process identifier
 * @returns {Object} Result object {success: boolean, data: boolean, error: string|null}
 * 
 * @example
 * const result = deleteProcess('0123456-78.9012.3.45.6789');
 * if (result.success) {
 *   console.log('Process deleted');
 * }
 */
function deleteProcess(processNumber) {
  try {
    if (!processNumber) {
      return { 
        success: false, 
        data: false, 
        error: 'processNumber is required' 
      };
    }

    const manager = getPersistence();
    let processes = manager.getKey('hprls_saved_processes') || [];

    if (!Array.isArray(processes)) {
      return { 
        success: false, 
        data: false, 
        error: 'Invalid processes data format' 
      };
    }

    const originalLength = processes.length;
    processes = processes.filter(p => p.processNumber !== processNumber);

    if (processes.length === originalLength) {
      return { 
        success: false, 
        data: false, 
        error: `Process "${processNumber}" not found` 
      };
    }

    manager.setKey('hprls_saved_processes', processes);

    return { 
      success: true, 
      data: true, 
      error: null 
    };
  } catch (error) {
    console.error('Error deleting process:', error);
    return { 
      success: false, 
      data: false, 
      error: error.message 
    };
  }
}

/**
 * Clears all saved processes from storage
 * 
 * @returns {Object} Result object {success: boolean, data: null, error: string|null}
 * 
 * @example
 * const result = clearAllProcesses();
 * if (result.success) {
 *   console.log('All processes cleared');
 * }
 */
function clearAllProcesses() {
  try {
    const manager = getPersistence();
    manager.deleteKey('hprls_saved_processes');

    return { 
      success: true, 
      data: null, 
      error: null 
    };
  } catch (error) {
    console.error('Error clearing processes:', error);
    return { 
      success: false, 
      data: null, 
      error: error.message 
    };
  }
}

/**
 * Saves chat messages for a specific process
 * 
 * @param {string} processNumber - The process identifier
 * @param {Array} chatMessages - Array of chat message objects
 * @returns {Object} Result object {success: boolean, data: Array|null, error: string|null}
 * 
 * @example
 * const result = saveChat('0123456-78.9012.3.45.6789', [
 *   { role: 'user', content: 'What is the case status?' },
 *   { role: 'assistant', content: 'The case is pending...' }
 * ]);
 */
function saveChat(processNumber, chatMessages) {
  try {
    if (!processNumber) {
      return { 
        success: false, 
        data: null, 
        error: 'processNumber is required' 
      };
    }

    if (!Array.isArray(chatMessages)) {
      return { 
        success: false, 
        data: null, 
        error: 'chatMessages must be an array' 
      };
    }

    const manager = getPersistence();
    
    // Get existing chats or initialize empty object
    let chats = manager.getKey('hprls_process_chats') || {};

    if (typeof chats !== 'object' || Array.isArray(chats)) {
      chats = {};
    }

    // Add timestamp metadata
    chats[processNumber] = {
      messages: chatMessages,
      savedAt: new Date().toISOString()
    };

    manager.setKey('hprls_process_chats', chats);

    return { 
      success: true, 
      data: chatMessages, 
      error: null 
    };
  } catch (error) {
    console.error('Error saving chat:', error);
    return { 
      success: false, 
      data: null, 
      error: error.message 
    };
  }
}

/**
 * Retrieves chat history for a specific process
 * 
 * @param {string} processNumber - The process identifier
 * @returns {Object} Result object {success: boolean, data: Array|null, error: string|null}
 * 
 * @example
 * const result = getChat('0123456-78.9012.3.45.6789');
 * if (result.success && result.data) {
 *   console.log(`Found ${result.data.length} messages`);
 * }
 */
function getChat(processNumber) {
  try {
    if (!processNumber) {
      return { 
        success: false, 
        data: null, 
        error: 'processNumber is required' 
      };
    }

    const manager = getPersistence();
    const chats = manager.getKey('hprls_process_chats') || {};

    if (typeof chats !== 'object' || Array.isArray(chats)) {
      return { 
        success: false, 
        data: null, 
        error: 'Invalid chats data format' 
      };
    }

    if (!chats[processNumber]) {
      return { 
        success: false, 
        data: null, 
        error: `No chat history found for process "${processNumber}"` 
      };
    }

    // Extract messages array
    const messages = chats[processNumber].messages || [];

    return { 
      success: true, 
      data: messages, 
      error: null 
    };
  } catch (error) {
    console.error('Error retrieving chat:', error);
    return { 
      success: false, 
      data: null, 
      error: error.message 
    };
  }
}

/**
 * Deletes chat history for a specific process
 * 
 * @param {string} processNumber - The process identifier
 * @returns {Object} Result object {success: boolean, data: boolean, error: string|null}
 * 
 * @example
 * const result = deleteChat('0123456-78.9012.3.45.6789');
 */
function deleteChat(processNumber) {
  try {
    if (!processNumber) {
      return { 
        success: false, 
        data: false, 
        error: 'processNumber is required' 
      };
    }

    const manager = getPersistence();
    let chats = manager.getKey('hprls_process_chats') || {};

    if (typeof chats !== 'object' || Array.isArray(chats)) {
      return { 
        success: false, 
        data: false, 
        error: 'Invalid chats data format' 
      };
    }

    if (!chats[processNumber]) {
      return { 
        success: false, 
        data: false, 
        error: `No chat history found for process "${processNumber}"` 
      };
    }

    delete chats[processNumber];
    manager.setKey('hprls_process_chats', chats);

    return { 
      success: true, 
      data: true, 
      error: null 
    };
  } catch (error) {
    console.error('Error deleting chat:', error);
    return { 
      success: false, 
      data: false, 
      error: error.message 
    };
  }
}

/**
 * Saves a generated document for a specific process
 * 
 * @param {string} processNumber - The process identifier
 * @param {Object} documentObj - The document object
 * @param {string} documentObj.id - Unique document identifier
 * @param {string} documentObj.title - Document title
 * @param {string} documentObj.content - Document content
 * @param {string} [documentObj.type] - Document type (e.g., 'pdf', 'html')
 * @returns {Object} Result object {success: boolean, data: Object|null, error: string|null}
 * 
 * @example
 * const result = saveDocument('0123456-78.9012.3.45.6789', {
 *   id: 'doc_1',
 *   title: 'Case Summary',
 *   content: 'PDF or HTML content...',
 *   type: 'pdf'
 * });
 */
function saveDocument(processNumber, documentObj) {
  try {
    if (!processNumber) {
      return { 
        success: false, 
        data: null, 
        error: 'processNumber is required' 
      };
    }

    if (!documentObj) {
      return { 
        success: false, 
        data: null, 
        error: 'documentObj is required' 
      };
    }

    if (!documentObj.id) {
      return { 
        success: false, 
        data: null, 
        error: 'documentObj.id is required' 
      };
    }

    const manager = getPersistence();
    
    // Get existing documents or initialize empty object
    let documents = manager.getKey('hprls_process_documents') || {};

    if (typeof documents !== 'object' || Array.isArray(documents)) {
      documents = {};
    }

    // Initialize process document array if not exists
    if (!documents[processNumber]) {
      documents[processNumber] = [];
    }

    if (!Array.isArray(documents[processNumber])) {
      documents[processNumber] = [];
    }

    // Add timestamp if not present
    if (!documentObj.timestamp) {
      documentObj.timestamp = new Date().toISOString();
    }

    // Check if document already exists and update or add
    const existingIndex = documents[processNumber].findIndex(d => d.id === documentObj.id);
    if (existingIndex >= 0) {
      documents[processNumber][existingIndex] = { ...documents[processNumber][existingIndex], ...documentObj };
    } else {
      documents[processNumber].push(documentObj);
    }

    manager.setKey('hprls_process_documents', documents);

    return { 
      success: true, 
      data: documentObj, 
      error: null 
    };
  } catch (error) {
    console.error('Error saving document:', error);
    return { 
      success: false, 
      data: null, 
      error: error.message 
    };
  }
}

/**
 * Retrieves all documents for a specific process
 * 
 * @param {string} processNumber - The process identifier
 * @returns {Object} Result object {success: boolean, data: Array|null, error: string|null}
 * 
 * @example
 * const result = getDocuments('0123456-78.9012.3.45.6789');
 * if (result.success) {
 *   console.log(`Found ${result.data.length} documents`);
 * }
 */
function getDocuments(processNumber) {
  try {
    if (!processNumber) {
      return { 
        success: false, 
        data: null, 
        error: 'processNumber is required' 
      };
    }

    const manager = getPersistence();
    const documents = manager.getKey('hprls_process_documents') || {};

    if (typeof documents !== 'object' || Array.isArray(documents)) {
      return { 
        success: false, 
        data: null, 
        error: 'Invalid documents data format' 
      };
    }

    if (!documents[processNumber]) {
      return { 
        success: true, 
        data: [], 
        error: null 
      };
    }

    if (!Array.isArray(documents[processNumber])) {
      return { 
        success: false, 
        data: null, 
        error: 'Invalid documents format for this process' 
      };
    }

    return { 
      success: true, 
      data: documents[processNumber], 
      error: null 
    };
  } catch (error) {
    console.error('Error retrieving documents:', error);
    return { 
      success: false, 
      data: null, 
      error: error.message 
    };
  }
}

/**
 * Deletes a specific document from a process
 * 
 * @param {string} processNumber - The process identifier
 * @param {string} documentId - The document identifier
 * @returns {Object} Result object {success: boolean, data: boolean, error: string|null}
 * 
 * @example
 * const result = deleteDocument('0123456-78.9012.3.45.6789', 'doc_1');
 */
function deleteDocument(processNumber, documentId) {
  try {
    if (!processNumber) {
      return { 
        success: false, 
        data: false, 
        error: 'processNumber is required' 
      };
    }

    if (!documentId) {
      return { 
        success: false, 
        data: false, 
        error: 'documentId is required' 
      };
    }

    const manager = getPersistence();
    let documents = manager.getKey('hprls_process_documents') || {};

    if (typeof documents !== 'object' || Array.isArray(documents)) {
      return { 
        success: false, 
        data: false, 
        error: 'Invalid documents data format' 
      };
    }

    if (!documents[processNumber] || !Array.isArray(documents[processNumber])) {
      return { 
        success: false, 
        data: false, 
        error: `No documents found for process "${processNumber}"` 
      };
    }

    const originalLength = documents[processNumber].length;
    documents[processNumber] = documents[processNumber].filter(d => d.id !== documentId);

    if (documents[processNumber].length === originalLength) {
      return { 
        success: false, 
        data: false, 
        error: `Document "${documentId}" not found` 
      };
    }

    manager.setKey('hprls_process_documents', documents);

    return { 
      success: true, 
      data: true, 
      error: null 
    };
  } catch (error) {
    console.error('Error deleting document:', error);
    return { 
      success: false, 
      data: false, 
      error: error.message 
    };
  }
}

/**
 * Clears ALL data from storage - nuclear option
 * 
 * This deletes all HPRLS data including processes, chats, documents, and settings
 * Use with caution as this cannot be undone without backups
 * 
 * @returns {Object} Result object {success: boolean, data: null, error: string|null}
 * 
 * @example
 * const result = clearAllData();
 * if (result.success) {
 *   console.log('All HPRLS data cleared');
 * }
 */
function clearAllData() {
  try {
    const manager = getPersistence();
    manager.clear();

    return { 
      success: true, 
      data: null, 
      error: null 
    };
  } catch (error) {
    console.error('Error clearing all data:', error);
    return { 
      success: false, 
      data: null, 
      error: error.message 
    };
  }
}
