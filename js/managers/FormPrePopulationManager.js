/**
 * FormPrePopulationManager - Bridges process data to form fields
 * Handles auto-filling the "Dados da Petição" form with process information
 * Manages form pre-population, validation, and updates from MCP data
 */

class FormPrePopulationManager {
  /**
   * Constructor - Initializes the form pre-population manager
   * @param {ProcessManager} processManager - Reference to ProcessManager
   * @param {CacheManager} cacheManager - Reference to CacheManager
   * @param {MCPIntegration} mcpIntegration - Reference to MCPIntegration
   * @param {PetitionTypeManager} petitionTypeManager - Reference to PetitionTypeManager
   */
  constructor(processManager, cacheManager, mcpIntegration, petitionTypeManager) {
    this.processManager = processManager;
    this.cacheManager = cacheManager;
    this.mcpIntegration = mcpIntegration;
    this.petitionTypeManager = petitionTypeManager;

    // Map of form field selectors to data paths
    // Uses existing form field IDs from index-com-trabia.html
    this.fieldMapping = {
      'claimant_name': '#nome',
      'claimant_cpf': '#cpf',
      'defendant_name': '#empresa',
      'defendant_cnpj': '#cnpj',
      'defendant_address': '#endereco-reclamado',
      'defendant_city': '#cidade-reclamado',
      'defendant_state': '#estado-reclamado',
      'lawyer_name': '#advogado-nome',
      'lawyer_oab': '#advogado-oab',
      'judge': '#juiz',
      'case_phase': '#fase'
    };

    // Data extraction paths from process and MCP data
    this.dataExtractors = {
      'claimant_name': (data) => data.reclamante?.nome || data.claimant_name || null,
      'claimant_cpf': (data) => data.reclamante?.cpf || data.claimant_cpf || null,
      'defendant_name': (data) => data.reclamado?.nome || data.defendant_name || null,
      'defendant_cnpj': (data) => data.reclamado?.cnpj || data.defendant_cnpj || null,
      'defendant_address': (data) => data.reclamado?.endereco || data.defendant_address || null,
      'defendant_city': (data) => data.reclamado?.cidade || data.defendant_city || null,
      'defendant_state': (data) => data.reclamado?.estado || data.defendant_state || null,
      'lawyer_name': (data) => data.advogado?.nome || data.lawyer_name || null,
      'lawyer_oab': (data) => data.advogado?.oab || data.lawyer_oab || null,
      'judge': (data) => data.juiz?.nome || data.judge || null,
      'case_phase': (data) => data.fase || data.case_phase || null
    };

    // Track form state to avoid overwriting user edits
    this.userModifiedFields = new Set();
    this.lastLoadedProcess = null;
    this.listeners = [];

    this._setupFormChangeTracking();
  }

  /**
   * Track which form fields have been modified by the user
   * @private
   */
  _setupFormChangeTracking() {
    // Listen for input events on all form fields
    Object.values(this.fieldMapping).forEach(selector => {
      const element = document.querySelector(selector);
      if (element) {
        const handler = () => {
          this.userModifiedFields.add(selector);
        };
        element.addEventListener('input', handler);
        element.addEventListener('change', handler);
        this.listeners.push({ element, event: 'input', handler });
        this.listeners.push({ element, event: 'change', handler });
      }
    });
  }

  /**
   * Load process data into form with optional confirmation for user changes
   * @param {string} processNumber - Process number to load
   * @param {boolean} confirmOverwrite - Ask user before overwriting modified fields
   * @returns {void}
   */
  loadProcessIntoForm(processNumber, confirmOverwrite = true) {
    try {
      // Get process data
      const process = this.processManager.read(processNumber);
      if (!process) {
        this._showNotification('Processo não encontrado', 'error');
        return;
      }

      // Get MCP data from cache
      const mcpCacheKey = `process_status_${processNumber}`;
      const mcpData = this.cacheManager.getIfValid(mcpCacheKey) || {};

      // Merge process and MCP data
      const combinedData = {
        ...process,
        ...mcpData
      };

      // Check for user modifications if requested
      if (confirmOverwrite && this.userModifiedFields.size > 0) {
        const modifiedFieldCount = this.userModifiedFields.size;
        const confirmed = confirm(
          `Há ${modifiedFieldCount} campo(s) modificado(s) no formulário. ` +
          `Deseja sobrescrever com os dados do processo?`
        );
        if (!confirmed) {
          return;
        }
      }

      // Fill form fields
      let fieldsPopulated = 0;
      Object.entries(this.fieldMapping).forEach(([dataKey, selector]) => {
        const element = document.querySelector(selector);
        if (element) {
          const extractor = this.dataExtractors[dataKey];
          const value = extractor ? extractor(combinedData) : null;
          
          if (value && element.value !== value) {
            element.value = value;
            element.classList.add('pre-populated');
            fieldsPopulated++;
            
            // Trigger change event for any dependent listeners
            element.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });

      // Store loaded process for reference
      this.lastLoadedProcess = processNumber;
      this.userModifiedFields.clear();

      // Scroll to form
      this._scrollToForm();

      // Show success message
      this._showNotification(
        `Processo carregado no formulário (${fieldsPopulated} campo(s) preenchido(s))`,
        'success'
      );

      // Suggest petition type
      const suggestedType = this.getSuggestedPetitionType(processNumber);
      if (suggestedType) {
        this._showPetitionTypeSuggestion(suggestedType);
      }
    } catch (error) {
      console.error('Error loading process into form:', error);
      this._showNotification('Erro ao carregar dados do processo', 'error');
    }
  }

  /**
   * Clear all form data and reset to default state
   * @returns {void}
   */
  clearFormData() {
    try {
      Object.values(this.fieldMapping).forEach(selector => {
        const element = document.querySelector(selector);
        if (element) {
          element.value = '';
          element.classList.remove('pre-populated');
          // Trigger change event
          element.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });

      // Clear tracking
      this.userModifiedFields.clear();
      this.lastLoadedProcess = null;

      this._showNotification('Formulário limpo', 'success');
    } catch (error) {
      console.error('Error clearing form data:', error);
      this._showNotification('Erro ao limpar formulário', 'error');
    }
  }

  /**
   * Get suggested petition type based on process status
   * @param {string} processNumber - Process number to analyze
   * @returns {string|null} Suggested petition type or null
   */
  getSuggestedPetitionType(processNumber) {
    try {
      const process = this.processManager.read(processNumber);
      if (!process || !process.status) {
        return null;
      }

      const status = process.status.toLowerCase();

      // Map status to suggested petition type
      if (status.includes('resposta pendente') || status.includes('answer_pending')) {
        return 'Reclamação Inicial';
      } else if (status.includes('reclamada respondida') || status.includes('defendant_answered')) {
        return 'Contrarrazão';
      } else if (status.includes('recurso pendente') || status.includes('appeal_pending')) {
        return 'Agravo';
      } else if (status.includes('sentença apelada') || status.includes('judgment_appealed')) {
        return 'Recurso Ordinário';
      }

      return null;
    } catch (error) {
      console.error('Error getting suggested petition type:', error);
      return null;
    }
  }

  /**
   * Update form with fresh MCP data (bypass cache)
   * @param {string} processNumber - Process number to update
   * @returns {Promise<{success, message, timestamp}>}
   */
  async updateFormWithMCPData(processNumber) {
    try {
      // Show loading indicator
      this._showLoading(true);

      const process = this.processManager.read(processNumber);
      if (!process) {
        this._showNotification('Processo não encontrado', 'error');
        this._showLoading(false);
        return { success: false, message: 'Processo não encontrado' };
      }

      // Extract TRT from process number (format: NNNNNNN-DD.AAAA.J.TT.OOOO)
      const trtMatch = processNumber.match(/\.(\d{2})\./);
      const trtNumber = trtMatch ? parseInt(trtMatch[1]) : null;

      if (!trtNumber) {
        this._showNotification('Formato de processo inválido', 'error');
        this._showLoading(false);
        return { success: false, message: 'Formato de processo inválido' };
      }

      // Fetch fresh MCP data
      const mcpResponse = await this.mcpIntegration.getProcessStatus(
        processNumber,
        trtNumber,
        true // forceRefresh = true
      );

      if (!mcpResponse || !mcpResponse.success) {
        this._showNotification(
          'Erro ao atualizar dados do TRT. Verificando conexão...',
          'error'
        );
        this._showLoading(false);
        return {
          success: false,
          message: 'Falha ao atualizar dados do TRT',
          timestamp: new Date().toISOString()
        };
      }

      // Update process manager with fresh data
      await this.processManager.update(processNumber, {
        status: mcpResponse.status,
        hearing_dates: mcpResponse.hearing_dates,
        party_information: mcpResponse.party_information,
        last_mcp_update: new Date().toISOString()
      });

      // Reload form with fresh data
      this.loadProcessIntoForm(processNumber, false);

      this._showLoading(false);
      this._showNotification(
        'Dados atualizados com sucesso do TRT',
        'success'
      );

      return {
        success: true,
        message: 'Dados atualizados com sucesso',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error updating form with MCP data:', error);
      this._showLoading(false);
      this._showNotification('Erro ao atualizar dados do processo', 'error');
      return {
        success: false,
        message: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Validate form data for required fields and formats
   * @returns {{valid: boolean, errors: string[]}}
   */
  validateFormData() {
    const errors = [];

    try {
      // Check required fields
      const requiredFields = {
        'claimant_name': 'Nome da reclamante',
        'defendant_name': 'Nome da reclamada',
        'lawyer_name': 'Nome do advogado'
      };

      Object.entries(requiredFields).forEach(([dataKey, fieldName]) => {
        const selector = this.fieldMapping[dataKey];
        const element = document.querySelector(selector);
        if (!element || !element.value.trim()) {
          errors.push(`${fieldName} é obrigatório`);
        }
      });

      // Validate CPF format if present
      const cpfElement = document.querySelector(this.fieldMapping['claimant_cpf']);
      if (cpfElement && cpfElement.value) {
        if (!this._isValidCPF(cpfElement.value)) {
          errors.push('CPF inválido. Use formato: XXX.XXX.XXX-XX');
        }
      }

      // Validate CNPJ format if present
      const cnpjElement = document.querySelector(this.fieldMapping['defendant_cnpj']);
      if (cnpjElement && cnpjElement.value) {
        if (!this._isValidCNPJ(cnpjElement.value)) {
          errors.push('CNPJ inválido. Use formato: XX.XXX.XXX/XXXX-XX');
        }
      }

      // Validate OAB format if present
      const oabElement = document.querySelector(this.fieldMapping['lawyer_oab']);
      if (oabElement && oabElement.value) {
        if (!this._isValidOAB(oabElement.value)) {
          errors.push('OAB inválida. Use formato: XXXXXX/UF');
        }
      }

      return {
        valid: errors.length === 0,
        errors
      };
    } catch (error) {
      console.error('Error validating form data:', error);
      return {
        valid: false,
        errors: ['Erro ao validar formulário']
      };
    }
  }

  /**
   * Check if CPF format is valid
   * @private
   * @param {string} cpf - CPF string to validate
   * @returns {boolean}
   */
  _isValidCPF(cpf) {
    // Remove formatting
    const cleaned = cpf.replace(/\D/g, '');
    
    // Check length
    if (cleaned.length !== 11) {
      return false;
    }

    // Check if all digits are the same
    if (/^(\d)\1{10}$/.test(cleaned)) {
      return false;
    }

    // Basic CPF validation (simplified - doesn't verify check digits)
    return true;
  }

  /**
   * Check if CNPJ format is valid
   * @private
   * @param {string} cnpj - CNPJ string to validate
   * @returns {boolean}
   */
  _isValidCNPJ(cnpj) {
    // Remove formatting
    const cleaned = cnpj.replace(/\D/g, '');
    
    // Check length
    if (cleaned.length !== 14) {
      return false;
    }

    // Check if all digits are the same
    if (/^(\d)\1{13}$/.test(cleaned)) {
      return false;
    }

    // Basic CNPJ validation (simplified - doesn't verify check digits)
    return true;
  }

  /**
   * Check if OAB format is valid
   * @private
   * @param {string} oab - OAB string to validate
   * @returns {boolean}
   */
  _isValidOAB(oab) {
    // OAB format: XXXXXX/UF (6 digits + slash + 2 state letters)
    const oabRegex = /^\d{6}\/[A-Z]{2}$/;
    return oabRegex.test(oab.trim().toUpperCase());
  }

  /**
   * Show petition type suggestion badge
   * @private
   * @param {string} suggestedType - Suggested petition type
   */
  _showPetitionTypeSuggestion(suggestedType) {
    // Try to find petition type selector and update it
    const petitionTypeElement = document.querySelector('.form-petition-type, .petition-type-selector, select[name="petition_type"]');
    
    if (petitionTypeElement) {
      // Try to set the value if it's a select
      if (petitionTypeElement.tagName === 'SELECT') {
        const options = petitionTypeElement.querySelectorAll('option');
        for (let option of options) {
          if (option.textContent.includes(suggestedType)) {
            petitionTypeElement.value = option.value;
            petitionTypeElement.dispatchEvent(new Event('change', { bubbles: true }));
            break;
          }
        }
      }
    }

    // Show suggestion badge
    const badge = document.createElement('div');
    badge.className = 'petition-type-suggestion-badge';
    badge.innerHTML = `📌 Sugestão: <strong>${suggestedType}</strong>`;
    badge.style.cssText = `
      background: #fef3c7;
      border: 1px solid #f59e0b;
      border-radius: 6px;
      padding: 10px 12px;
      margin-top: 10px;
      font-size: 14px;
      color: #92400e;
    `;

    // Find form container and add badge if not already present
    const formContainer = document.querySelector('.panel:not(.chatbot-panel)') || document.querySelector('form');
    if (formContainer) {
      // Remove old suggestion if exists
      const oldBadge = formContainer.querySelector('.petition-type-suggestion-badge');
      if (oldBadge) {
        oldBadge.remove();
      }
      formContainer.appendChild(badge);
    }
  }

  /**
   * Scroll to form and highlight pre-populated fields
   * @private
   */
  _scrollToForm() {
    const formContainer = document.querySelector('.panel:not(.chatbot-panel)') || document.querySelector('form');
    if (formContainer) {
      formContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });

      // Highlight pre-populated fields temporarily
      Object.values(this.fieldMapping).forEach(selector => {
        const element = document.querySelector(selector);
        if (element && element.classList.contains('pre-populated')) {
          element.style.backgroundColor = '#fef3c7';
          element.style.transition = 'background-color 0.3s ease';
          
          setTimeout(() => {
            element.style.backgroundColor = '';
          }, 2000);
        }
      });
    }
  }

  /**
   * Show notification message to user
   * @private
   * @param {string} message - Message to display
   * @param {string} type - Notification type: 'success', 'error', 'info'
   */
  _showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 16px;
      border-radius: 6px;
      font-size: 14px;
      z-index: 10000;
      animation: slideIn 0.3s ease;
      max-width: 300px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    `;

    // Set color based on type
    const colors = {
      'success': { bg: '#d1fae5', border: '#6ee7b7', text: '#065f46' },
      'error': { bg: '#fee2e2', border: '#fca5a5', text: '#991b1b' },
      'info': { bg: '#dbeafe', border: '#93c5fd', text: '#1e40af' }
    };

    const color = colors[type] || colors['info'];
    notification.style.backgroundColor = color.bg;
    notification.style.borderLeft = `4px solid ${color.border}`;
    notification.style.color = color.text;
    notification.textContent = message;

    document.body.appendChild(notification);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  /**
   * Show/hide loading indicator
   * @private
   * @param {boolean} show - Whether to show the loading indicator
   */
  _showLoading(show) {
    let loader = document.querySelector('.form-prepopulation-loader');
    
    if (show) {
      if (!loader) {
        loader = document.createElement('div');
        loader.className = 'form-prepopulation-loader';
        loader.style.cssText = `
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          z-index: 10001;
          background: rgba(0, 0, 0, 0.5);
          padding: 20px;
          border-radius: 8px;
          color: white;
          font-size: 14px;
        `;
        loader.innerHTML = `
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="width: 24px; height: 24px; border: 3px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spin 0.6s linear infinite;"></div>
            Atualizando dados...
          </div>
        `;
        document.body.appendChild(loader);
      }
      loader.style.display = 'block';
    } else if (loader) {
      loader.style.display = 'none';
    }
  }

  /**
   * Connect to TabManager to auto-load on process selection
   * @param {TabManager} tabManager - Reference to TabManager
   * @param {string} processSelectionEventName - Event name for process change
   */
  connectToTabManager(tabManager, processSelectionEventName = 'activeProcessChanged') {
    if (!tabManager) return;

    // Listen for process selection changes
    document.addEventListener(processSelectionEventName, (event) => {
      const processNumber = event.detail?.processNumber;
      if (processNumber) {
        this.loadProcessIntoForm(processNumber, false);
      }
    });
  }

  /**
   * Connect form submit handler for validation
   * @param {string} formSelector - CSS selector for the form
   */
  connectFormSubmitHandler(formSelector = '.petition-form, form') {
    const form = document.querySelector(formSelector);
    if (!form) return;

    form.addEventListener('submit', (event) => {
      const validation = this.validateFormData();
      
      if (!validation.valid) {
        event.preventDefault();
        
        // Show validation errors
        const errorMessage = validation.errors.join('\n');
        alert(`Erro de validação:\n\n${errorMessage}`);
        
        return false;
      }
    });
  }

  /**
   * Clean up resources and event listeners
   */
  destroy() {
    this.listeners.forEach(({ element, event, handler }) => {
      if (element) {
        element.removeEventListener(event, handler);
      }
    });
    this.listeners = [];
    this.userModifiedFields.clear();
  }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FormPrePopulationManager;
}
