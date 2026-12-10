/**
 * ProcessDetailsComponent.js
 * Manages the display and interaction of process details
 * Handles tabbed interface: Informações, Chat, Documentos
 * Provides two-way data binding with ProcessManager
 * 
 * @class ProcessDetailsComponent
 */

class ProcessDetailsComponent {
  /**
   * Initialize ProcessDetailsComponent
   * @param {string} containerId - HTML container element ID
   * @param {Object} process - Process data object
   * @param {Object} processManager - ProcessManager instance for data operations
   * @param {Object} [options={}] - Configuration options
   * @param {TabManager} [options.tabManager] - TabManager instance for active process tracking
   * @throws {Error} If container or required parameters are missing
   */
  constructor(containerId, process, processManager, options = {}) {
    if (!containerId || !document.getElementById(containerId)) {
      throw new Error(`Container with ID "${containerId}" not found`);
    }
    if (!process) {
      throw new Error('Process object is required');
    }
    if (!processManager) {
      throw new Error('ProcessManager instance is required');
    }

    this.containerId = containerId;
    this.container = document.getElementById(containerId);
    this.process = process;
    this.processManager = processManager;
    this.tabManager = options.tabManager || null;
    this.activeTab = 'Informações';
    this.isEditingNotes = false;
    this.autoSaveTimer = null;
    this._handleActiveProcessChanged = null;

    // Bind event listeners
    this._bindEventListeners();
  }

  /**
   * Bind ProcessManager and TabManager events to component
   * @private
   */
  _bindEventListeners() {
    // Listen for process updates
    this.processManager.on('process:updated', (updatedProcess) => {
      if (updatedProcess.processNumber === this.process.processNumber) {
        this.process = updatedProcess;
        this.refresh();
      }
    });

    // Listen for status changes
    this.processManager.on('process:status-changed', (data) => {
      if (data.processNumber === this.process.processNumber) {
        this.process.status = data.newStatus;
        this._updateStatusDisplay();
      }
    });

    // Listen for notes updates
    this.processManager.on('process:notes-updated', (data) => {
      if (data.processNumber === this.process.processNumber) {
        this.refresh();
      }
    });

    // Listen for document attachments
    this.processManager.on('document:attached', (data) => {
      if (data.processNumber === this.process.processNumber) {
        this.renderDocumentosTab();
      }
    });

    // Listen for active process changes from TabManager
    if (this.tabManager) {
      this._handleActiveProcessChanged = (eventData) => {
        if (eventData && eventData.processNumber) {
          // Update component to show the newly selected process
          if (eventData.processNumber !== this.process.processNumber) {
            const newProcess = this.processManager.read(eventData.processNumber);
            if (newProcess) {
              this.process = newProcess;
              this.refresh();
            }
          }
        }
      };

      this.tabManager.addEventListener('activeProcessChanged', this._handleActiveProcessChanged);
    }
  }

  /**
   * Switch between tabs (Informações, Chat, Documentos)
   * @param {string} tabName - Name of the tab to switch to
   * @returns {void}
   */
  switchTab(tabName) {
    if (!['Informações', 'Chat', 'Documentos'].includes(tabName)) {
      console.error(`Invalid tab name: ${tabName}`);
      return;
    }

    this.activeTab = tabName;

    // Hide all tabs
    this.container.querySelectorAll('[data-tab-pane]').forEach(tab => {
      tab.style.display = 'none';
    });

    // Update nav buttons
    this.container.querySelectorAll('[data-tab-btn]').forEach(btn => {
      btn.classList.remove('active');
    });

    // Show active tab
    const activePane = this.container.querySelector(`[data-tab-pane="${tabName}"]`);
    if (activePane) {
      activePane.style.display = 'block';
    }

    // Activate tab button
    const activeBtn = this.container.querySelector(`[data-tab-btn="${tabName}"]`);
    if (activeBtn) {
      activeBtn.classList.add('active');
    }

    // Render appropriate tab content
    if (tabName === 'Informações') {
      this.renderInformaçõesTab();
    } else if (tabName === 'Chat') {
      this.renderChatTab();
    } else if (tabName === 'Documentos') {
      this.renderDocumentosTab();
    }
  }

  /**
   * Render the Informações (Information) tab with process metadata
   * @returns {void}
   */
  renderInformaçõesTab() {
    const pane = this.container.querySelector('[data-tab-pane="Informações"]');
    if (!pane) return;

    pane.innerHTML = `
      <div class="info-section">
        ${this.displayProcessInfo()}
      </div>
      <div class="info-section">
        ${this.displayPartyInfo()}
      </div>
      <div class="info-section">
        ${this.displayHearingDates()}
      </div>
      <div class="info-section">
        ${this.displayNotes()}
      </div>
    `;

    // Attach event listeners for interactive elements
    this._attachInformaçõesTabListeners(pane);
  }

  /**
   * Display process metadata information
   * @returns {string} HTML string for process info
   */
  displayProcessInfo() {
    const status = this.process.status || 'active';
    const statusClass = status.toLowerCase().replace('-', '-');
    
    const trtLabel = this.process.metadata?.trtNumber 
      ? `TRT ${this.process.metadata.trtNumber}ª Região`
      : 'Tribunal não definido';

    return `
      <div class="section-title">📋 Informações do Processo</div>
      <div class="info-grid">
        <div class="info-item">
          <div class="info-label">Número</div>
          <div class="info-value">${this.process.processNumber}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Tribunal</div>
          <div class="info-value">${trtLabel}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Status</div>
          <div class="info-value">
            <span class="status-badge ${statusClass}">${this._formatStatus(status)}</span>
          </div>
        </div>
        <div class="info-item">
          <div class="info-label">Data de Criação</div>
          <div class="info-value">${this._formatDate(this.process.createdAt)}</div>
        </div>
      </div>
    `;
  }

  /**
   * Display party information (claimant and defendant) with PII masking
   * @returns {string} HTML string for party info
   */
  displayPartyInfo() {
    const metadata = this.process.metadata || {};
    const claimant = metadata.claimant || {};
    const defendant = metadata.defendant || {};

    return `
      <div class="section-title">👥 Partes</div>
      
      <div class="party-box">
        <div class="party-label">Reclamante</div>
        <div class="party-info">
          <div class="party-name">${claimant.name || 'Não informado'}</div>
          ${claimant.cpf ? `<div class="party-detail">CPF: <span class="info-value masked">${this._maskPII(claimant.cpf, 'cpf')}</span></div>` : ''}
          ${claimant.profession ? `<div class="party-detail">Profissão: ${claimant.profession}</div>` : ''}
          ${claimant.email ? `<div class="party-detail">Email: ${claimant.email}</div>` : ''}
        </div>
      </div>

      <div class="party-box">
        <div class="party-label defendant">Reclamado</div>
        <div class="party-info">
          <div class="party-name">${defendant.name || 'Não informado'}</div>
          ${defendant.cnpj ? `<div class="party-detail">CNPJ: <span class="info-value masked">${this._maskPII(defendant.cnpj, 'cnpj')}</span></div>` : ''}
          ${defendant.businessType ? `<div class="party-detail">Ramo: ${defendant.businessType}</div>` : ''}
          ${defendant.employmentPeriod ? `<div class="party-detail">Período: ${defendant.employmentPeriod}</div>` : ''}
          ${defendant.salary ? `<div class="party-detail">Salário: ${this._formatCurrency(defendant.salary)}</div>` : ''}
        </div>
      </div>
    `;
  }

  /**
   * Display hearing dates in a formatted table
   * @returns {string} HTML string for hearing dates
   */
  displayHearingDates() {
    const hearings = this.process.metadata?.hearings || [];

    if (hearings.length === 0) {
      return `
        <div class="section-title">📅 Datas de Audiência</div>
        <div class="empty-state">
          <div class="empty-state-text">Nenhuma audiência agendada</div>
        </div>
      `;
    }

    const hearingsHTML = hearings.map(hearing => {
      const statusClass = hearing.status?.toLowerCase() === 'realizada' ? 'completed' : '';
      return `
        <div class="hearing-item">
          <div class="hearing-date">📅 ${this._formatDate(hearing.date, true)} - ${hearing.time || 'Horário a confirmar'}</div>
          <div class="hearing-location">📍 ${hearing.location || 'Local a confirmar'}</div>
          <div class="hearing-status ${statusClass}">${hearing.status || 'Agendada'}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="section-title">📅 Datas de Audiência</div>
      <div class="hearing-list">
        ${hearingsHTML}
      </div>
    `;
  }

  /**
   * Display and manage notes with editable textarea
   * @returns {string} HTML string for notes section
   */
  displayNotes() {
    const notes = this.processManager.getNotes(this.process.processNumber) || '';
    const lastUpdated = this.process.metadata?.notesUpdatedAt 
      ? this._formatDate(this.process.metadata.notesUpdatedAt)
      : 'Nunca atualizado';

    if (this.isEditingNotes) {
      return `
        <div class="notes-section">
          <div class="section-title">📝 Notas Pessoais</div>
          <textarea class="notes-textarea" id="notes-textarea" placeholder="Adicione suas notas pessoais aqui...">${notes}</textarea>
          <div class="notes-buttons">
            <button class="notes-button save" id="save-notes-btn">💾 Salvar</button>
            <button class="notes-button cancel" id="cancel-notes-btn">❌ Cancelar</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="notes-section">
        <div class="section-title">📝 Notas Pessoais</div>
        <div class="notes-display ${notes ? '' : 'empty'}" id="notes-display">
          ${notes || 'Nenhuma nota adicionada. Clique em "Editar" para adicionar.'}
        </div>
        <div class="last-updated">Última atualização: ${lastUpdated}</div>
        <div class="notes-buttons">
          <button class="notes-button save" id="edit-notes-btn">✏️ Editar</button>
        </div>
      </div>
    `;
  }

  /**
   * Render Chat tab with message history
   * @returns {void}
   */
  renderChatTab() {
    const pane = this.container.querySelector('[data-tab-pane="Chat"]');
    if (!pane) return;

    const messages = this.processManager.getChat(this.process.processNumber) || [];

    pane.innerHTML = `
      <div class="chat-container">
        <div class="chat-messages" id="chat-messages">
          ${this.displayChatHistory(messages)}
        </div>
        <div class="chat-export">
          <button class="export-btn" id="export-chat-btn">📥 Exportar Conversa</button>
        </div>
      </div>
    `;

    this._attachChatTabListeners(pane);
    this.scrollToBottom();
  }

  /**
   * Display chat message history
   * @param {Array} messages - Array of message objects
   * @returns {string} HTML string for all messages
   */
  displayChatHistory(messages) {
    if (!messages || messages.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state-icon">💬</div>
          <div class="empty-state-text">Nenhuma mensagem ainda. Clique em "Chat com TrabIA" para começar.</div>
        </div>
      `;
    }

    return messages.map(message => this.renderMessage(message)).join('');
  }

  /**
   * Render single chat message with formatting
   * @param {Object} message - Message object with role, content, timestamp
   * @returns {string} HTML string for single message
   */
  renderMessage(message) {
    const isUser = message.role === 'user';
    const className = isUser ? 'user' : 'assistant';
    const timestamp = message.timestamp 
      ? new Date(message.timestamp).toLocaleString('pt-BR', { 
          month: 'short', 
          day: 'numeric', 
          hour: '2-digit', 
          minute: '2-digit' 
        })
      : '';

    return `
      <div class="chat-message ${className}">
        <div>${this._escapeHtml(message.content)}</div>
        <div class="chat-timestamp ${className}">${timestamp}</div>
      </div>
    `;
  }

  /**
   * Auto-scroll chat to bottom for new messages
   * @returns {void}
   */
  scrollToBottom() {
    const chatMessages = this.container.querySelector('#chat-messages');
    if (chatMessages) {
      setTimeout(() => {
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }, 100);
    }
  }

  /**
   * Export chat history as text file
   * @returns {void}
   */
  onExportChat() {
    const messages = this.processManager.getChat(this.process.processNumber) || [];
    
    if (messages.length === 0) {
      alert('Nenhuma mensagem para exportar');
      return;
    }

    let text = `Histórico de Chat - Processo ${this.process.processNumber}\n`;
    text += `Data de Exportação: ${new Date().toLocaleString('pt-BR')}\n`;
    text += '='.repeat(80) + '\n\n';

    messages.forEach(msg => {
      const role = msg.role === 'user' ? 'Você' : 'TrabIA';
      const timestamp = msg.timestamp 
        ? new Date(msg.timestamp).toLocaleString('pt-BR')
        : '';
      text += `[${timestamp}] ${role}:\n${msg.content}\n\n`;
    });

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    this._downloadFile(blob, `chat_${this.process.processNumber}_${Date.now()}.txt`);
  }

  /**
   * Render Documentos (Documents) tab
   * @returns {void}
   */
  renderDocumentosTab() {
    const pane = this.container.querySelector('[data-tab-pane="Documentos"]');
    if (!pane) return;

    const documents = this.processManager.getDocuments(this.process.processNumber) || [];

    pane.innerHTML = `
      <div class="documents-list" id="documents-list">
        ${this.displayDocuments(documents)}
      </div>
    `;

    this._attachDocumentosTabListeners(pane);
  }

  /**
   * Display all documents with actions
   * @param {Array} documents - Array of document objects
   * @returns {string} HTML string for documents list
   */
  displayDocuments(documents) {
    if (!documents || documents.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state-icon">📄</div>
          <div class="empty-state-text">Nenhum documento gerado ainda.</div>
        </div>
      `;
    }

    return documents.map(doc => this.renderDocument(doc)).join('');
  }

  /**
   * Render single document card with metadata and actions
   * @param {Object} doc - Document object
   * @returns {string} HTML string for document card
   */
  renderDocument(doc) {
    const statusDot = doc.status === 'pending' ? 'pending' : '';
    const statusText = doc.status === 'pending' ? 'Em Revisão' : 'Finalizado';
    const docDate = doc.createdAt 
      ? this._formatDate(doc.createdAt)
      : 'Data não disponível';

    return `
      <div class="document-item" data-doc-id="${doc.id}">
        <div class="document-info">
          <div class="document-name">${this._escapeHtml(doc.title || doc.name)}</div>
          <div class="document-meta">
            <span class="document-type">📄 ${doc.type || 'Documento'}</span>
            <span>${docDate}</span>
            <span class="document-status">
              <span class="status-dot ${statusDot}"></span> ${statusText}
            </span>
          </div>
        </div>
        <div class="document-actions">
          <button class="doc-btn view-doc-btn" data-doc-id="${doc.id}" title="Visualizar">👁️ Ver</button>
          <button class="doc-btn download-doc-btn" data-doc-id="${doc.id}" title="Baixar">⬇️ Baixar</button>
        </div>
      </div>
    `;
  }

  /**
   * View document preview
   * @param {string} docId - Document ID
   * @returns {void}
   */
  onViewDocument(docId) {
    const documents = this.processManager.getDocuments(this.process.processNumber) || [];
    const doc = documents.find(d => d.id === docId);

    if (!doc) {
      console.error(`Document ${docId} not found`);
      return;
    }

    // Create preview window/modal
    if (doc.preview) {
      const previewWindow = window.open('', '_blank', 'width=900,height=800');
      previewWindow.document.write(doc.preview);
      previewWindow.document.close();
    } else if (doc.url) {
      window.open(doc.url, '_blank');
    } else {
      alert('Visualização não disponível para este documento');
    }
  }

  /**
   * Download document as PDF or DOCX
   * @param {string} docId - Document ID
   * @returns {void}
   */
  onDownloadDocument(docId) {
    const documents = this.processManager.getDocuments(this.process.processNumber) || [];
    const doc = documents.find(d => d.id === docId);

    if (!doc) {
      console.error(`Document ${docId} not found`);
      return;
    }

    if (doc.downloadUrl) {
      window.location.href = doc.downloadUrl;
    } else if (doc.content) {
      // Generate file from content
      const fileType = doc.format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      const filename = `${doc.name || 'documento'}.${doc.format || 'txt'}`;
      const blob = new Blob([doc.content], { type: fileType });
      this._downloadFile(blob, filename);
    } else {
      alert('Download não disponível para este documento');
    }
  }

  /**
   * Open chat interface with process context
   * @returns {void}
   */
  onChatTrabIA() {
    // Emit event for parent application to handle chat opening
    const event = new CustomEvent('process:open-chat', {
      detail: {
        processNumber: this.process.processNumber,
        process: this.process
      }
    });
    this.container.dispatchEvent(event);

    // Also switch to Chat tab if visible
    const chatTab = this.container.querySelector('[data-tab-btn="Chat"]');
    if (chatTab) {
      this.switchTab('Chat');
    }
  }

  /**
   * Enable notes editing mode
   * @returns {void}
   */
  onEditNotes() {
    this.isEditingNotes = true;
    this.renderInformaçõesTab();
    
    // Focus textarea after rendering
    setTimeout(() => {
      const textarea = this.container.querySelector('#notes-textarea');
      if (textarea) textarea.focus();
    }, 100);
  }

  /**
   * Archive process with confirmation
   * @returns {void}
   */
  onArchiveProcess() {
    const confirmed = confirm('Tem certeza que deseja arquivar este processo?');
    if (!confirmed) return;

    try {
      this.processManager.updateStatus(
        this.process.processNumber,
        'archived',
        'Process archived by user'
      );
      
      // Show success message
      alert('Processo arquivado com sucesso');
      
      // Emit event for parent application
      const event = new CustomEvent('process:archived', {
        detail: { processNumber: this.process.processNumber }
      });
      this.container.dispatchEvent(event);
    } catch (error) {
      alert(`Erro ao arquivar processo: ${error.message}`);
    }
  }

  /**
   * Delete process with confirmation
   * @returns {void}
   */
  onDeleteProcess() {
    const confirmed = confirm(
      'Tem certeza que deseja deletar este processo? Esta ação não pode ser desfeita.'
    );
    if (!confirmed) return;

    try {
      this.processManager.delete(this.process.processNumber);
      
      // Show success message
      alert('Processo deletado com sucesso');
      
      // Emit event for parent application
      const event = new CustomEvent('process:deleted', {
        detail: { processNumber: this.process.processNumber }
      });
      this.container.dispatchEvent(event);
    } catch (error) {
      alert(`Erro ao deletar processo: ${error.message}`);
    }
  }

  /**
   * Export process data as JSON file
   * @returns {void}
   */
  onExportData() {
    const exportData = {
      process: this.process,
      documents: this.processManager.getDocuments(this.process.processNumber),
      chat: this.processManager.getChat(this.process.processNumber),
      notes: this.processManager.getNotes(this.process.processNumber),
      exportedAt: new Date().toISOString()
    };

    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    this._downloadFile(blob, `processo_${this.process.processNumber}_${Date.now()}.json`);
  }

  /**
   * Refresh component with updated data
   * @returns {void}
   */
  refresh() {
    // Update from ProcessManager
    const updated = this.processManager.read(this.process.processNumber);
    if (updated) {
      this.process = updated;
    }

    // Re-render active tab
    this.switchTab(this.activeTab);
  }

  /**
   * Attach event listeners to Informações tab elements
   * @private
   * @param {HTMLElement} pane - Tab pane element
   */
  _attachInformaçõesTabListeners(pane) {
    const editNotesBtn = pane.querySelector('#edit-notes-btn');
    const saveNotesBtn = pane.querySelector('#save-notes-btn');
    const cancelNotesBtn = pane.querySelector('#cancel-notes-btn');

    if (editNotesBtn) {
      editNotesBtn.addEventListener('click', () => this.onEditNotes());
    }

    if (saveNotesBtn) {
      saveNotesBtn.addEventListener('click', () => this._saveNotes(pane));
    }

    if (cancelNotesBtn) {
      cancelNotesBtn.addEventListener('click', () => {
        this.isEditingNotes = false;
        this.renderInformaçõesTab();
      });
    }
  }

  /**
   * Save notes changes
   * @private
   * @param {HTMLElement} pane - Tab pane element
   */
  _saveNotes(pane) {
    const textarea = pane.querySelector('#notes-textarea');
    if (!textarea) return;

    const newNotes = textarea.value;
    this.onNotesChange(newNotes);
    
    this.isEditingNotes = false;
    this.renderInformaçõesTab();
  }

  /**
   * Handle notes change with auto-save
   * @param {string} newNotes - New notes content
   * @returns {void}
   */
  onNotesChange(newNotes) {
    // Clear existing timer
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
    }

    // Auto-save after 1 second of inactivity
    this.autoSaveTimer = setTimeout(() => {
      try {
        this.processManager.updateNotes(this.process.processNumber, newNotes);
        
        // Update metadata
        if (!this.process.metadata) this.process.metadata = {};
        this.process.metadata.notesUpdatedAt = new Date().toISOString();
        
        console.log('Notes auto-saved successfully');
      } catch (error) {
        console.error('Error saving notes:', error);
      }
    }, 1000);
  }

  /**
   * Attach event listeners to Chat tab elements
   * @private
   * @param {HTMLElement} pane - Tab pane element
   */
  _attachChatTabListeners(pane) {
    const exportBtn = pane.querySelector('#export-chat-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.onExportChat());
    }
  }

  /**
   * Attach event listeners to Documentos tab elements
   * @private
   * @param {HTMLElement} pane - Tab pane element
   */
  _attachDocumentosTabListeners(pane) {
    pane.querySelectorAll('.view-doc-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const docId = e.target.dataset.docId;
        this.onViewDocument(docId);
      });
    });

    pane.querySelectorAll('.download-doc-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const docId = e.target.dataset.docId;
        this.onDownloadDocument(docId);
      });
    });
  }

  /**
   * Update status display when process status changes
   * @private
   * @returns {void}
   */
  _updateStatusDisplay() {
    const statusElement = this.container.querySelector('[data-status-display]');
    if (statusElement) {
      const statusClass = this.process.status.toLowerCase().replace('-', '-');
      statusElement.className = `status-badge ${statusClass}`;
      statusElement.textContent = this._formatStatus(this.process.status);
    }
  }

  /**
   * Format status string for display
   * @private
   * @param {string} status - Status value
   * @returns {string} Formatted status text
   */
  _formatStatus(status) {
    const statusMap = {
      'active': 'Ativo',
      'archived': 'Arquivado',
      'in-analysis': 'Em Análise',
      'completed': 'Finalizado',
      'suspended': 'Suspenso'
    };
    return statusMap[status?.toLowerCase()] || status;
  }

  /**
   * Format date for display
   * @private
   * @param {string} dateStr - ISO date string
   * @param {boolean} includeTime - Include time in output
   * @returns {string} Formatted date
   */
  _formatDate(dateStr, includeTime = false) {
    if (!dateStr) return 'Data não disponível';
    
    try {
      const date = new Date(dateStr);
      const options = {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        ...(includeTime && { hour: '2-digit', minute: '2-digit' })
      };
      return date.toLocaleDateString('pt-BR', options);
    } catch (error) {
      return 'Data inválida';
    }
  }

  /**
   * Format currency value
   * @private
   * @param {number} value - Currency value
   * @returns {string} Formatted currency
   */
  _formatCurrency(value) {
    if (!value) return 'R$ 0,00';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  }

  /**
   * Mask PII (Personally Identifiable Information)
   * @private
   * @param {string} value - PII value to mask
   * @param {string} type - Type of PII (cpf, cnpj, etc.)
   * @returns {string} Masked value
   */
  _maskPII(value, type) {
    if (!value) return '***';
    
    const str = value.replace(/\D/g, '');
    
    if (type === 'cpf') {
      // Show first 3 digits, mask rest
      return `${str.substring(0, 3)}.${str.substring(3, 6)}.${str.substring(6, 9)}-**`;
    } else if (type === 'cnpj') {
      // Show first 2 digits, mask rest
      return `${str.substring(0, 2)}.${str.substring(2, 5)}.${str.substring(5, 8)}/****-**`;
    }
    
    // Generic masking: show first 2 chars, mask rest
    return `${str.substring(0, 2)}${'*'.repeat(str.length - 2)}`;
  }

  /**
   * Escape HTML special characters for safe display
   * @private
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  _escapeHtml(text) {
    if (!text) return '';
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * Trigger file download
   * @private
   * @param {Blob} blob - File blob to download
   * @param {string} filename - Filename for download
   */
  _downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Cleans up component and removes all event listeners
   * Should be called when component is being removed from DOM
   * @returns {void}
   */
  destroy() {
    // Clear autoSave timer if running
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }

    // Remove TabManager listener if attached
    if (this.tabManager && this._handleActiveProcessChanged) {
      this.tabManager.removeEventListener(
        'activeProcessChanged',
        this._handleActiveProcessChanged
      );
      this._handleActiveProcessChanged = null;
    }

    // Clear references
    this.container = null;
    this.process = null;
    this.tabManager = null;
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ProcessDetailsComponent;
}
