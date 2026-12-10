/**
 * ProcessListComponent
 * Manages the display and interaction of a list of legal processes
 * 
 * Features:
 * - Render process list with filtering, searching, and sorting
 * - Search by process number and party names (fuzzy matching)
 * - Filter by status and sort by various criteria
 * - Handle process selection, deletion, and archiving
 * - Two-way data binding with ProcessManager
 * - Event emission for parent component communication
 */

class ProcessListComponent {
  /**
   * Creates a new ProcessListComponent instance
   * @param {string} containerId - The ID of the DOM element to render into
   * @param {ProcessManager} processManager - The process manager instance for data access
   * @param {Object} [options={}] - Configuration options
   * @param {EventEmitter} [options.eventBus] - Shared event emitter for component communication
   * @param {TabManager} [options.tabManager] - TabManager instance for active process tracking
   * @param {string} [options.sortBy='date'] - Initial sort order ('date', 'status', 'hearing')
   * @param {string} [options.statusFilter=''] - Initial status filter (empty = all statuses)
   * @param {boolean} [options.enableArchive=true] - Whether to show archive functionality
   * @param {boolean} [options.enableDelete=true] - Whether to show delete functionality
   */
  constructor(containerId, processManager, options = {}) {
    if (!containerId || !processManager) {
      throw new Error('ProcessListComponent requires containerId and processManager');
    }

    this.containerId = containerId;
    this.container = document.getElementById(containerId);
    this.processManager = processManager;
    
    // Options configuration
    this.options = {
      eventBus: options.eventBus || null,
      tabManager: options.tabManager || null,
      sortBy: options.sortBy || 'date',
      statusFilter: options.statusFilter || '',
      enableArchive: options.enableArchive !== false,
      enableDelete: options.enableDelete !== false,
      debounceMs: options.debounceMs || 300,
      ...options
    };

    // Render state
    this.renderState = {
      currentSearchQuery: '',
      currentStatusFilter: '',
      currentSortBy: 'date',
      activeProcessNumber: null,
      isLoading: false,
      errorMessage: null
    };

    // References to DOM elements
    this.elements = {
      container: null,
      searchInput: null,
      statusFilterSelect: null,
      sortSelect: null,
      listContainer: null,
      emptyState: null,
      loadingSpinner: null,
      errorContainer: null
    };

    // Store event listeners for cleanup
    this._eventListeners = {
      processCreated: null,
      processDeleted: null,
      processUpdated: null
    };

    // Search/Filter optimization
    this.processIndex = new Map(); // { processNumber -> indexedData }
    this.debounceTimer = null;
    this.cachedSortOrder = null;
    this.lastIndexedProcesses = [];

    this._initialize();
  }

  /**
   * Initializes the component and sets up event listeners
   * @private
   */
  _initialize() {
    if (!this.container) {
      console.error(`Container with ID '${this.containerId}' not found`);
      return;
    }

    // Attach event listeners to ProcessManager
    this._attachProcessManagerListeners();

    // Attach TabManager listeners if available
    if (this.options.tabManager) {
      this._attachTabManagerListeners();
    }

    // Initial render
    this.render();
  }

  /**
   * Attaches listeners to TabManager for active process changes
   * @private
   */
  _attachTabManagerListeners() {
    const tabManager = this.options.tabManager;
    if (!tabManager) return;

    // Listen for active process changes from TabManager
    this._handleActiveProcessChanged = (eventData) => {
      if (eventData && eventData.processNumber) {
        this.renderState.activeProcessNumber = eventData.processNumber;
        this.highlightActiveProcess(eventData.processNumber);
      } else {
        this.renderState.activeProcessNumber = null;
        this.highlightActiveProcess(null);
      }
    };

    tabManager.addEventListener('activeProcessChanged', this._handleActiveProcessChanged);
  }

  /**
   * Attaches listeners to ProcessManager for data binding
   * @private
   */
  _attachProcessManagerListeners() {
    // Listen for process:created event
    this._eventListeners.processCreated = (processData) => {
      this.updateProcessList(this.processManager.readAll());
    };

    // Listen for process:deleted event
    this._eventListeners.processDeleted = (processNumber) => {
      this.updateProcessList(this.processManager.readAll());
    };

    // Listen for process:updated event
    this._eventListeners.processUpdated = (processData) => {
      this.updateProcessList(this.processManager.readAll());
    };

    // Attach listeners if ProcessManager has EventEmitter capability
    if (this.processManager.on && typeof this.processManager.on === 'function') {
      this.processManager.on('process:created', this._eventListeners.processCreated);
      this.processManager.on('process:deleted', this._eventListeners.processDeleted);
      this.processManager.on('process:updated', this._eventListeners.processUpdated);
    }
  }

  /**
   * Removes attached event listeners from ProcessManager
   * @private
   */
  _detachProcessManagerListeners() {
    if (this.processManager.off && typeof this.processManager.off === 'function') {
      if (this._eventListeners.processCreated) {
        this.processManager.off('process:created', this._eventListeners.processCreated);
      }
      if (this._eventListeners.processDeleted) {
        this.processManager.off('process:deleted', this._eventListeners.processDeleted);
      }
      if (this._eventListeners.processUpdated) {
        this.processManager.off('process:updated', this._eventListeners.processUpdated);
      }
    }
  }

  /**
   * Renders the full process list UI including search, filters, and process items
   * @returns {HTMLElement} The rendered container element
   */
  render() {
    if (!this.container) return null;

    // Build search index for performance
    this._buildSearchIndex();

    // Clear existing content
    this.container.innerHTML = '';

    // Create main structure
    const wrapper = this._createDOMElement('div', 'process-list-wrapper');

    // Header with controls
    const header = this._createDOMElement('div', 'process-list-header');
    header.appendChild(this._renderSearchControl());
    header.appendChild(this._renderFilterControls());
    wrapper.appendChild(header);

    // List container for process items
    this.elements.listContainer = this._createDOMElement('div', 'process-list-container');
    wrapper.appendChild(this.elements.listContainer);

    // Empty state (initially hidden)
    this.elements.emptyState = this._createDOMElement('div', 'process-list-empty hidden');
    this.elements.emptyState.innerHTML = this.renderEmptyState();
    wrapper.appendChild(this.elements.emptyState);

    // Loading spinner (initially hidden)
    this.elements.loadingSpinner = this._createDOMElement('div', 'process-list-loading hidden');
    this.elements.loadingSpinner.innerHTML = '<div class="spinner"></div><p>Carregando processos...</p>';
    wrapper.appendChild(this.elements.loadingSpinner);

    // Error container (initially hidden)
    this.elements.errorContainer = this._createDOMElement('div', 'process-list-error hidden');
    wrapper.appendChild(this.elements.errorContainer);

    this.container.appendChild(wrapper);
    this.elements.container = wrapper;

    // Populate with processes
    this.updateProcessList(this.processManager.readAll());

    return wrapper;
  }

  /**
   * Creates and returns search control HTML
   * @private
   * @returns {HTMLElement} Search control element
   */
  _renderSearchControl() {
    const control = this._createDOMElement('div', 'process-list-search');
    
    this.elements.searchInput = this._createDOMElement(
      'input',
      'search-input',
      '',
      {
        type: 'text',
        placeholder: 'Buscar por número do processo ou nome da parte...',
        'aria-label': 'Buscar processos'
      }
    );

    this.elements.searchInput.addEventListener('input', (e) => {
      this.onSearchInput(e.target.value);
    });

    control.appendChild(this.elements.searchInput);
    return control;
  }

  /**
   * Creates and returns filter controls HTML
   * @private
   * @returns {HTMLElement} Filter controls element
   */
  _renderFilterControls() {
    const controls = this._createDOMElement('div', 'process-list-filters');

    // Status filter
    this.elements.statusFilterSelect = this._createDOMElement(
      'select',
      'status-filter',
      '',
      { 'aria-label': 'Filtrar por status' }
    );

    const statusOptions = [
      { value: '', label: 'Todos os status' },
      { value: 'pending', label: 'Pendente' },
      { value: 'active', label: 'Ativo' },
      { value: 'concluded', label: 'Concluído' },
      { value: 'archived', label: 'Arquivado' }
    ];

    statusOptions.forEach(opt => {
      const option = document.createElement('option');
      option.value = opt.value;
      option.textContent = opt.label;
      this.elements.statusFilterSelect.appendChild(option);
    });

    this.elements.statusFilterSelect.addEventListener('change', (e) => {
      this.onStatusFilterChange(e.target.value);
    });

    // Sort select
    this.elements.sortSelect = this._createDOMElement(
      'select',
      'sort-select',
      '',
      { 'aria-label': 'Ordenar por' }
    );

    const sortOptions = [
      { value: 'date', label: 'Data (mais recente)' },
      { value: 'date-asc', label: 'Data (mais antiga)' },
      { value: 'status', label: 'Status' },
      { value: 'hearing', label: 'Data da audiência' },
      { value: 'number', label: 'Número do processo' }
    ];

    sortOptions.forEach(opt => {
      const option = document.createElement('option');
      option.value = opt.value;
      option.textContent = opt.label;
      this.elements.sortSelect.appendChild(option);
    });

    this.elements.sortSelect.value = this.renderState.currentSortBy;
    this.elements.sortSelect.addEventListener('change', (e) => {
      this.onSortChange(e.target.value);
    });

    controls.appendChild(this.elements.statusFilterSelect);
    controls.appendChild(this.elements.sortSelect);

    return controls;
  }

  /**
   * Renders HTML for a single process card/item
   * @param {Object} process - The process object to render
   * @returns {string} HTML string for the process item
   */
  renderProcessItem(process) {
    if (!process) return '';

    const processNumber = process.number || process.processNumber || '';
    const claimant = process.claimant || 'Reclamante não informado';
    const defendant = process.defendant || 'Reclamado não informado';
    const status = process.status || 'pending';
    const hearingDate = process.hearingDate ? this._formatDate(process.hearingDate) : 'Não agendada';
    const createdDate = process.createdAt ? this._formatDate(process.createdAt) : 'N/A';

    const statusClass = this._getStatusClass(status);
    const statusLabel = this._getStatusLabel(status);

    return `
      <div class="process-item ${statusClass}" data-process-number="${processNumber}">
        <div class="process-item-header">
          <div class="process-item-number">
            <strong>${this._escapeHtml(processNumber)}</strong>
          </div>
          <div class="process-item-status">
            <span class="status-badge status-${statusClass}">${statusLabel}</span>
          </div>
        </div>
        
        <div class="process-item-body">
          <div class="process-item-parties">
            <div class="party">
              <span class="party-label">Reclamante:</span>
              <span class="party-name">${this._escapeHtml(claimant)}</span>
            </div>
            <div class="party">
              <span class="party-label">Reclamado:</span>
              <span class="party-name">${this._escapeHtml(defendant)}</span>
            </div>
          </div>
          
          <div class="process-item-dates">
            <div class="date-info">
              <span class="date-label">Criado em:</span>
              <span class="date-value">${createdDate}</span>
            </div>
            <div class="date-info">
              <span class="date-label">Audiência:</span>
              <span class="date-value">${hearingDate}</span>
            </div>
          </div>
        </div>
        
        <div class="process-item-actions">
          <button class="btn btn-primary btn-view" data-action="view" title="Visualizar processo">
            Visualizar
          </button>
          ${this.options.enableArchive ? `
            <button class="btn btn-secondary btn-archive" data-action="archive" title="Arquivar processo">
              Arquivar
            </button>
          ` : ''}
          ${this.options.enableDelete ? `
            <button class="btn btn-danger btn-delete" data-action="delete" title="Deletar processo">
              Deletar
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  /**
   * Renders the empty state message when no processes are available
   * @returns {string} HTML string for empty state
   */
  renderEmptyState() {
    if (this.renderState.currentSearchQuery || this.renderState.currentStatusFilter) {
      return `
        <div class="empty-state-content">
          <div class="empty-state-icon">📭</div>
          <h3>Nenhum processo encontrado</h3>
          <p>Tente ajustar seus critérios de busca ou filtros.</p>
        </div>
      `;
    }

    return `
      <div class="empty-state-content">
        <div class="empty-state-icon">📋</div>
        <h3>Nenhum processo cadastrado</h3>
        <p>Clique em "Novo Processo" para começar a adicionar processos.</p>
      </div>
    `;
  }

  /**
   * Filters processes based on search query, status filter, and sort order
   * @param {string} [query=''] - Search query for process number or party names
   * @param {string} [statusFilter=''] - Filter by status (empty = no filter)
   * @param {string} [sortBy='date'] - Sort order
   * @returns {Array<Object>} Filtered and sorted array of processes
   */
  filterProcesses(query = '', statusFilter = '', sortBy = 'date') {
    let processes = this.processManager.readAll() || [];

    // Apply search filter
    if (query && query.trim()) {
      processes = processes.filter(process => 
        this.searchByProcessNumber(query, process) || 
        this.searchByPartyName(query, process)
      );
    }

    // Apply status filter
    if (statusFilter) {
      processes = this.filterByStatus(processes, statusFilter);
    }

    // Apply sorting
    processes = this.sortProcesses(processes, sortBy);

    return processes;
  }

  /**
   * Performs fuzzy matching on process number
   * @param {string} query - Search query
   * @param {Object} process - The process object to check
   * @returns {boolean} True if process number matches query
   */
  searchByProcessNumber(query, process) {
    if (!query || !process) return false;

    const processNumber = (process.number || process.processNumber || '').toUpperCase();
    const searchQuery = query.toUpperCase().replace(/\D/g, ''); // Remove non-digits

    if (!searchQuery) return true; // Empty query matches all

    // Fuzzy match: allow some characters to be missing
    let searchIndex = 0;
    for (let i = 0; i < processNumber.length && searchIndex < searchQuery.length; i++) {
      if (processNumber[i] === searchQuery[searchIndex]) {
        searchIndex++;
      }
    }

    return searchIndex === searchQuery.length;
  }

  /**
   * Searches process by claimant or defendant name
   * @param {string} query - Search query
   * @param {Object} process - The process object to check
   * @returns {boolean} True if party name matches query
   */
  searchByPartyName(query, process) {
    if (!query || !process) return false;

    const searchQuery = query.toUpperCase();
    const claimant = (process.claimant || '').toUpperCase();
    const defendant = (process.defendant || '').toUpperCase();

    return claimant.includes(searchQuery) || defendant.includes(searchQuery);
  }

  /**
   * Filters array of processes by status
   * @param {Array<Object>} processes - Array of processes to filter
   * @param {string} status - Status to filter by
   * @returns {Array<Object>} Filtered array of processes
   */
  filterByStatus(processes, status) {
    if (!status || !processes) return processes;

    return processes.filter(process => {
      const processStatus = process.status || 'pending';
      return processStatus === status;
    });
  }

  /**
   * Sorts array of processes by specified criteria
   * @param {Array<Object>} processes - Array of processes to sort
   * @param {string} sortBy - Sort criteria ('date', 'date-asc', 'status', 'hearing', 'number')
   * @returns {Array<Object>} Sorted array of processes
   */
  sortProcesses(processes, sortBy = 'date') {
    if (!processes || processes.length === 0) return processes;

    const sorted = [...processes];

    switch (sortBy) {
      case 'date':
        // Most recent first
        sorted.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });
        break;

      case 'date-asc':
        // Oldest first
        sorted.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateA - dateB;
        });
        break;

      case 'status':
        // Sort by status
        const statusOrder = { pending: 0, active: 1, concluded: 2, archived: 3 };
        sorted.sort((a, b) => {
          const statusA = statusOrder[a.status || 'pending'] || 99;
          const statusB = statusOrder[b.status || 'pending'] || 99;
          return statusA - statusB;
        });
        break;

      case 'hearing':
        // Sort by hearing date
        sorted.sort((a, b) => {
          const dateA = a.hearingDate ? new Date(a.hearingDate) : new Date(8640000000000000);
          const dateB = b.hearingDate ? new Date(b.hearingDate) : new Date(8640000000000000);
          return dateA - dateB;
        });
        break;

      case 'number':
        // Sort by process number
        sorted.sort((a, b) => {
          const numA = (a.number || a.processNumber || '').toString();
          const numB = (b.number || b.processNumber || '').toString();
          return numA.localeCompare(numB);
        });
        break;

      default:
        // Default to date descending
        sorted.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });
    }

    return sorted;
  }

  /**
   * Handles process item click - emits 'process:selected' event and updates TabManager
   * @param {string} processNumber - The process number that was clicked
   */
  onProcessClick(processNumber) {
    if (!processNumber) return;

    this.renderState.activeProcessNumber = processNumber;
    this.highlightActiveProcess(processNumber);

    // Update TabManager if available
    if (this.options.tabManager) {
      try {
        this.options.tabManager.setActiveProcess(processNumber);
      } catch (error) {
        console.error('Error setting active process in TabManager:', error);
      }
    }
    
    // Emit event through event bus/ProcessManager
    this._emitEvent('process:selected', { processNumber });
    
    // Also dispatch a DOM event for responsive layout manager
    document.dispatchEvent(new CustomEvent('process:selected', { 
      detail: { processNumber } 
    }));
  }

  /**
   * Handles search input - triggers filtering and re-render with debounce
   * @param {string} query - The search query
   */
  onSearchInput(query) {
    this.renderState.currentSearchQuery = query;
    
    // Use debounced search
    this.debounceSearch(query, (searchQuery) => {
      this.updateProcessList(
        this.filterProcesses(searchQuery, this.renderState.currentStatusFilter, this.renderState.currentSortBy)
      );
    });
  }

  /**
   * Handles status filter change - triggers filtering and re-render
   * @param {string} status - The selected status filter
   */
  onStatusFilterChange(status) {
    this.renderState.currentStatusFilter = status;
    this.updateProcessList(
      this.filterProcesses(this.renderState.currentSearchQuery, status, this.renderState.currentSortBy)
    );
  }

  /**
   * Handles sort order change - triggers re-sort and re-render
   * @param {string} sortBy - The sort criteria
   */
  onSortChange(sortBy) {
    this.renderState.currentSortBy = sortBy;
    this.updateProcessList(
      this.filterProcesses(this.renderState.currentSearchQuery, this.renderState.currentStatusFilter, sortBy)
    );
  }

  /**
   * Handles process deletion - shows confirmation dialog
   * @param {string} processNumber - The process number to delete
   */
  onDeleteProcess(processNumber) {
    if (!processNumber) return;

    const confirmed = confirm(
      `Tem certeza que deseja deletar o processo ${processNumber}?\n\nEsta ação não pode ser desfeita.`
    );

    if (confirmed) {
      try {
        this.processManager.delete(processNumber);
        this._emitEvent('process:deleted', { processNumber });
      } catch (error) {
        console.error('Error deleting process:', error);
        this.showErrorState(`Erro ao deletar processo: ${error.message}`);
      }
    }
  }

  /**
   * Handles process archiving
   * @param {string} processNumber - The process number to archive
   */
  onArchiveProcess(processNumber) {
    if (!processNumber) return;

    try {
      this.processManager.updateStatus(processNumber, 'archived', 'Arquivado pelo usuário');
      this._emitEvent('process:archived', { processNumber });
    } catch (error) {
      console.error('Error archiving process:', error);
      this.showErrorState(`Erro ao arquivar processo: ${error.message}`);
    }
  }

  /**
   * Updates the process list DOM with new processes
   * @param {Array<Object>} processes - Array of processes to display
   */
  updateProcessList(processes) {
    if (!this.elements.listContainer) return;

    this.renderState.isLoading = false;
    this.hideLoadingState();

    if (!processes || processes.length === 0) {
      this.elements.listContainer.innerHTML = '';
      this.showEmptyState();
      return;
    }

    this.hideEmptyState();

    // Create process items and attach event listeners
    this.elements.listContainer.innerHTML = '';
    
    processes.forEach(process => {
      const itemHTML = this.renderProcessItem(process);
      const itemElement = this._createDOMElement('div');
      itemElement.innerHTML = itemHTML;
      
      // Attach event listeners to action buttons
      const viewBtn = itemElement.querySelector('[data-action="view"]');
      const archiveBtn = itemElement.querySelector('[data-action="archive"]');
      const deleteBtn = itemElement.querySelector('[data-action="delete"]');
      const processNumber = process.number || process.processNumber;

      if (viewBtn) {
        viewBtn.addEventListener('click', () => this.onProcessClick(processNumber));
      }

      if (archiveBtn) {
        archiveBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onArchiveProcess(processNumber);
        });
      }

      if (deleteBtn) {
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onDeleteProcess(processNumber);
        });
      }

      // Click on item to select
      const item = itemElement.querySelector('.process-item');
      if (item) {
        item.addEventListener('click', () => this.onProcessClick(processNumber));
      }

      this.elements.listContainer.appendChild(itemElement.firstElementChild);
    });
  }

  /**
   * Highlights the active/selected process in the list
   * @param {string} processNumber - The process number to highlight
   */
  highlightActiveProcess(processNumber) {
    // Remove active class from all items
    const items = this.elements.listContainer?.querySelectorAll('.process-item');
    if (items) {
      items.forEach(item => item.classList.remove('active'));
    }

    // Add active class to selected item
    if (processNumber) {
      const selectedItem = this.elements.listContainer?.querySelector(
        `[data-process-number="${processNumber}"]`
      );
      if (selectedItem) {
        selectedItem.classList.add('active');
        // Scroll into view
        selectedItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  /**
   * Shows loading state spinner
   */
  showLoadingState() {
    if (!this.elements.loadingSpinner) return;

    this.renderState.isLoading = true;
    this.elements.loadingSpinner.classList.remove('hidden');
    this.hideEmptyState();
    this.hideErrorState();

    if (this.elements.listContainer) {
      this.elements.listContainer.style.opacity = '0.5';
      this.elements.listContainer.style.pointerEvents = 'none';
    }
  }

  /**
   * Hides loading state spinner
   */
  hideLoadingState() {
    if (!this.elements.loadingSpinner) return;

    this.renderState.isLoading = false;
    this.elements.loadingSpinner.classList.add('hidden');

    if (this.elements.listContainer) {
      this.elements.listContainer.style.opacity = '1';
      this.elements.listContainer.style.pointerEvents = 'auto';
    }
  }

  /**
   * Shows error state message
   * @param {string} message - The error message to display
   */
  showErrorState(message) {
    if (!this.elements.errorContainer) return;

    this.renderState.errorMessage = message;
    this.elements.errorContainer.innerHTML = `
      <div class="error-message">
        <strong>Erro:</strong> ${this._escapeHtml(message)}
      </div>
    `;
    this.elements.errorContainer.classList.remove('hidden');
    this.hideLoadingState();
  }

  /**
   * Hides error state message
   */
  hideErrorState() {
    if (!this.elements.errorContainer) return;

    this.renderState.errorMessage = null;
    this.elements.errorContainer.classList.add('hidden');
  }

  /**
   * Shows empty state message
   */
  showEmptyState() {
    if (!this.elements.emptyState) return;

    this.elements.emptyState.innerHTML = this.renderEmptyState();
    this.elements.emptyState.classList.remove('hidden');
  }

  /**
   * Hides empty state message
   */
  hideEmptyState() {
    if (!this.elements.emptyState) return;

    this.elements.emptyState.classList.add('hidden');
  }

  /**
   * Emits a custom event (uses event bus or falls back to ProcessManager if available)
   * @private
   * @param {string} eventName - Name of the event
   * @param {*} data - Data to pass with event
   */
  _emitEvent(eventName, data) {
    // Try to emit via event bus if available
    if (this.options.eventBus && typeof this.options.eventBus.emit === 'function') {
      this.options.eventBus.emit(eventName, data);
    }
    // Fallback: emit via ProcessManager if it has emit capability
    else if (this.processManager.emit && typeof this.processManager.emit === 'function') {
      this.processManager.emit(eventName, data);
    }
  }

  /**
   * Creates a DOM element helper
   * @private
   * @param {string} tag - HTML tag name
   * @param {string} [className=''] - CSS class name(s)
   * @param {string} [innerHTML=''] - Inner HTML
   * @param {Object} [attributes={}] - Element attributes
   * @returns {HTMLElement} The created element
   */
  _createDOMElement(tag, className = '', innerHTML = '', attributes = {}) {
    const el = document.createElement(tag);
    
    if (className) {
      el.className = className;
    }
    
    if (innerHTML) {
      el.innerHTML = innerHTML;
    }
    
    Object.entries(attributes).forEach(([key, value]) => {
      if (key === 'class') {
        el.classList.add(...value.split(' ').filter(Boolean));
      } else {
        el.setAttribute(key, value);
      }
    });
    
    return el;
  }

  /**
   * Formats a date string for display
   * @private
   * @param {string|Date} date - Date to format
   * @returns {string} Formatted date string
   */
  _formatDate(date) {
    if (!date) return 'N/A';

    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      return dateObj.toLocaleDateString('pt-BR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
    } catch (error) {
      return 'Data inválida';
    }
  }

  /**
   * Gets CSS class for status badge
   * @private
   * @param {string} status - Process status
   * @returns {string} CSS class name
   */
  _getStatusClass(status) {
    const statusMap = {
      pending: 'pending',
      active: 'active',
      concluded: 'concluded',
      archived: 'archived'
    };
    return statusMap[status] || 'pending';
  }

  /**
   * Gets display label for status
   * @private
   * @param {string} status - Process status
   * @returns {string} Status label
   */
  _getStatusLabel(status) {
    const statusMap = {
      pending: 'Pendente',
      active: 'Ativo',
      concluded: 'Concluído',
      archived: 'Arquivado'
    };
    return statusMap[status] || 'Desconhecido';
  }

  /**
   * Escapes HTML special characters to prevent XSS
   * @private
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  _escapeHtml(text) {
    if (!text) return '';

    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Builds a search index for fast lookups
   * Called when processes change to maintain performance
   * @private
   */
  _buildSearchIndex() {
    const processes = this.processManager.readAll() || [];
    this.processIndex.clear();
    this.lastIndexedProcesses = processes.length;

    processes.forEach(process => {
      const processNumber = process.number || process.processNumber || '';
      
      this.processIndex.set(processNumber, {
        processNumber: (processNumber || '').toUpperCase(),
        processNumberDigits: (processNumber || '').replace(/\D/g, '').toUpperCase(),
        claimant: (process.claimant || '').toUpperCase(),
        defendant: (process.defendant || '').toUpperCase(),
        judge: (process.judge || '').toUpperCase(),
        status: (process.status || 'pending').toLowerCase(),
        trtNumber: process.trtNumber || '',
        hearingDate: process.hearingDate || '',
        createdAt: process.createdAt || ''
      });
    });
  }

  /**
   * Performs fast search across process numbers and party names
   * Performance target: < 50ms for 1000+ processes
   * 
   * **Validates: Requirements 2, 10**
   * 
   * @param {string} query - Search query (partial text match, case-insensitive)
   * @returns {Array<Object>} Array of matching processes
   */
  search(query) {
    if (!query || !query.trim()) {
      return this.processManager.readAll() || [];
    }

    const startTime = performance.now();
    const processes = this.processManager.readAll() || [];
    const results = [];

    // For small datasets, rebuild index is minimal cost
    if (this.lastIndexedProcesses !== processes.length) {
      this._buildSearchIndex();
    }

    const searchQuery = query.toUpperCase();
    const searchQueryDigits = query.replace(/\D/g, '').toUpperCase();

    for (const process of processes) {
      const indexed = this.processIndex.get(process.number || process.processNumber);
      if (!indexed) continue;

      // Search process number (fuzzy match for digits)
      if (this._fuzzyMatchDigits(searchQueryDigits, indexed.processNumberDigits)) {
        results.push(process);
        continue;
      }

      // Search claimant and defendant (substring match)
      if (indexed.claimant.includes(searchQuery) || indexed.defendant.includes(searchQuery)) {
        results.push(process);
        continue;
      }

      // Search judge name
      if (indexed.judge.includes(searchQuery)) {
        results.push(process);
      }
    }

    const elapsed = performance.now() - startTime;
    if (elapsed > 50) {
      console.warn(`Search for "${query}" took ${elapsed.toFixed(2)}ms (target: <50ms)`);
    }

    return results;
  }

  /**
   * Fuzzy matches digits in process number
   * @private
   * @param {string} query - Query digits
   * @param {string} target - Target process number digits
   * @returns {boolean} True if fuzzy match found
   */
  _fuzzyMatchDigits(query, target) {
    if (!query) return true;
    if (!target) return false;

    let searchIndex = 0;
    for (let i = 0; i < target.length && searchIndex < query.length; i++) {
      if (target[i] === query[searchIndex]) {
        searchIndex++;
      }
    }
    return searchIndex === query.length;
  }

  /**
   * Filters processes by multiple criteria (AND logic)
   * Performance target: < 20ms
   * 
   * **Validates: Requirements 2, 10**
   * 
   * @param {Object} criteria - Filter criteria
   * @param {string} [criteria.status] - Filter by status
   * @param {string} [criteria.defendant] - Filter by defendant name (substring match)
   * @param {string} [criteria.claimant] - Filter by claimant name (substring match)
   * @param {string} [criteria.trNumber] - Filter by TRT number
   * @returns {Array<Object>} Array of processes matching ALL criteria
   */
  filter(criteria = {}) {
    const startTime = performance.now();
    let processes = this.processManager.readAll() || [];

    if (Object.keys(criteria).length === 0) {
      return processes;
    }

    // Rebuild index if needed
    if (this.lastIndexedProcesses !== processes.length) {
      this._buildSearchIndex();
    }

    // Apply all filters with AND logic
    processes = processes.filter(process => {
      const indexed = this.processIndex.get(process.number || process.processNumber);
      if (!indexed) return false;

      // Status filter
      if (criteria.status && indexed.status !== criteria.status.toLowerCase()) {
        return false;
      }

      // Defendant filter
      if (criteria.defendant) {
        const defendantQuery = criteria.defendant.toUpperCase();
        if (!indexed.defendant.includes(defendantQuery)) {
          return false;
        }
      }

      // Claimant filter
      if (criteria.claimant) {
        const claimantQuery = criteria.claimant.toUpperCase();
        if (!indexed.claimant.includes(claimantQuery)) {
          return false;
        }
      }

      // TRT number filter
      if (criteria.trNumber && indexed.trtNumber !== criteria.trNumber) {
        return false;
      }

      return true;
    });

    const elapsed = performance.now() - startTime;
    if (elapsed > 20) {
      console.warn(`Filter with criteria ${JSON.stringify(criteria)} took ${elapsed.toFixed(2)}ms (target: <20ms)`);
    }

    return processes;
  }

  /**
   * Combines search and filter operations
   * Performance target: < 50ms
   * 
   * **Validates: Requirements 2, 10**
   * 
   * @param {string} query - Search query
   * @param {Object} criteria - Filter criteria (same as filter() method)
   * @returns {Array<Object>} Array of processes matching search AND all filter criteria
   */
  searchAndFilter(query, criteria = {}) {
    const startTime = performance.now();

    // Apply search first
    let results = this.search(query);

    // Then filter results
    if (Object.keys(criteria).length > 0) {
      results = results.filter(process => {
        const indexed = this.processIndex.get(process.number || process.processNumber);
        if (!indexed) return false;

        if (criteria.status && indexed.status !== criteria.status.toLowerCase()) {
          return false;
        }

        if (criteria.defendant) {
          const defendantQuery = criteria.defendant.toUpperCase();
          if (!indexed.defendant.includes(defendantQuery)) {
            return false;
          }
        }

        if (criteria.claimant) {
          const claimantQuery = criteria.claimant.toUpperCase();
          if (!indexed.claimant.includes(claimantQuery)) {
            return false;
          }
        }

        if (criteria.trNumber && indexed.trtNumber !== criteria.trNumber) {
          return false;
        }

        return true;
      });
    }

    const elapsed = performance.now() - startTime;
    if (elapsed > 50) {
      console.warn(`Search+Filter for "${query}" took ${elapsed.toFixed(2)}ms (target: <50ms)`);
    }

    return results;
  }

  /**
   * Sorts processes by specified criteria
   * Default: hearing date ascending (oldest first)
   * Implements stable sort
   * 
   * **Validates: Requirements 2, 10**
   * 
   * @param {Array<Object>} [processes] - Processes to sort (uses all if not provided)
   * @param {string} [sortBy='hearing_date'] - Sort criteria:
   *   'hearing_date' (default), 'save_date', 'status', 'defendant'
   * @returns {Array<Object>} Sorted array of processes
   */
  getSortedProcesses(processes = null, sortBy = 'hearing_date') {
    const toSort = processes || (this.processManager.readAll() || []);
    if (toSort.length === 0) return toSort;

    const sorted = [...toSort];

    switch (sortBy) {
      case 'hearing_date':
        // Default: hearing date ascending (oldest first)
        sorted.sort((a, b) => {
          const dateA = a.hearingDate ? new Date(a.hearingDate).getTime() : Number.MAX_SAFE_INTEGER;
          const dateB = b.hearingDate ? new Date(b.hearingDate).getTime() : Number.MAX_SAFE_INTEGER;
          return dateA - dateB; // ascending
        });
        break;

      case 'save_date':
        // Save date descending (newest first)
        sorted.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA; // descending
        });
        break;

      case 'status':
        // Sort by status (pending → active → concluded)
        const statusOrder = { pending: 0, active: 1, concluded: 2, archived: 3 };
        sorted.sort((a, b) => {
          const statusA = statusOrder[a.status || 'pending'] || 99;
          const statusB = statusOrder[b.status || 'pending'] || 99;
          return statusA - statusB;
        });
        break;

      case 'defendant':
        // Sort by defendant name alphabetically
        sorted.sort((a, b) => {
          const nameA = (a.defendant || '').toLowerCase();
          const nameB = (b.defendant || '').toLowerCase();
          return nameA.localeCompare(nameB);
        });
        break;

      default:
        // Fallback: same as 'hearing_date'
        sorted.sort((a, b) => {
          const dateA = a.hearingDate ? new Date(a.hearingDate).getTime() : Number.MAX_SAFE_INTEGER;
          const dateB = b.hearingDate ? new Date(b.hearingDate).getTime() : Number.MAX_SAFE_INTEGER;
          return dateA - dateB;
        });
    }

    this.cachedSortOrder = sortBy;
    return sorted;
  }

  /**
   * Returns suggested search terms for autocomplete
   * Up to 10 unique suggestions from defendants, claimants, judges
   * 
   * **Validates: Requirements 2, 10**
   * 
   * @param {string} partial - Partial search term
   * @returns {Array<string>} Array of suggestions (max 10)
   */
  getSearchSuggestions(partial) {
    if (!partial || partial.trim().length === 0) {
      return [];
    }

    const processes = this.processManager.readAll() || [];
    const suggestions = new Set();
    const searchQuery = partial.toUpperCase();

    // Rebuild index if needed
    if (this.lastIndexedProcesses !== processes.length) {
      this._buildSearchIndex();
    }

    for (const process of processes) {
      if (suggestions.size >= 10) break;

      const indexed = this.processIndex.get(process.number || process.processNumber);
      if (!indexed) continue;

      // Check defendants
      if (indexed.defendant.includes(searchQuery)) {
        suggestions.add(process.defendant || '');
      }

      // Check claimants
      if (indexed.claimant.includes(searchQuery)) {
        suggestions.add(process.claimant || '');
      }

      // Check judges
      if (indexed.judge.includes(searchQuery)) {
        suggestions.add(process.judge || '');
      }

      if (suggestions.size >= 10) break;
    }

    return Array.from(suggestions).slice(0, 10);
  }

  /**
   * Debounced search with configurable delay
   * Prevents excessive search calls during typing
   * Default: 300ms debounce
   * 
   * **Validates: Requirements 2, 10**
   * 
   * @param {string} query - Search query
   * @param {Function} callback - Callback to execute after debounce
   * @param {number} [delayMs] - Debounce delay in milliseconds
   */
  debounceSearch(query, callback, delayMs = null) {
    const delay = delayMs || this.options.debounceMs || 300;

    // Clear previous timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // Set new timer
    this.debounceTimer = setTimeout(() => {
      if (callback && typeof callback === 'function') {
        callback(query);
      }
      this.debounceTimer = null;
    }, delay);
  }

  /**
   * Destroys the component and cleans up resources
   */
  destroy() {
    this._detachProcessManagerListeners();
    
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    if (this.container) {
      this.container.innerHTML = '';
    }

    this.elements = {
      container: null,
      searchInput: null,
      statusFilterSelect: null,
      sortSelect: null,
      listContainer: null,
      emptyState: null,
      loadingSpinner: null,
      errorContainer: null
    };

    this.renderState = {
      currentSearchQuery: '',
      currentStatusFilter: '',
      currentSortBy: 'date',
      activeProcessNumber: null,
      isLoading: false,
      errorMessage: null
    };

    // Clear search index
    this.processIndex.clear();
    this.cachedSortOrder = null;
    this.lastIndexedProcesses = [];
  }

  /**
   * Cleans up component and removes all event listeners
   * Should be called when component is being removed from DOM
   * @returns {void}
   */
  destroy() {
    // Remove ProcessManager listeners
    this._detachProcessManagerListeners();

    // Remove TabManager listeners if attached
    if (this.options.tabManager && this._handleActiveProcessChanged) {
      this.options.tabManager.removeEventListener(
        'activeProcessChanged',
        this._handleActiveProcessChanged
      );
      this._handleActiveProcessChanged = null;
    }

    // Clear debounce timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    // Clear references
    this.container = null;
    this.elements = {};
    this.processIndex.clear();
    this.cachedSortOrder = null;
    this.lastIndexedProcesses = [];
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ProcessListComponent;
}
