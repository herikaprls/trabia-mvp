/**
 * TabManager - Manages tab switching, state, and UI updates
 * Handles multiple tabs with active/inactive states and localStorage persistence
 */
class TabManager {
  /**
   * Constructor - Initializes the TabManager
   * @param {string} tabButtonsContainerId - ID of the container with tab buttons
   * @param {string} tabsContentContainerId - ID of the container with tab content
   */
  constructor(tabButtonsContainerId, tabsContentContainerId) {
    this.tabButtonsContainer = document.getElementById(tabButtonsContainerId);
    this.tabsContentContainer = document.getElementById(tabsContentContainerId);
    
    // State management
    this.tabs = {}; // { tabName: contentId }
    this.activeTab = null;
    this.listeners = [];
    
    // Validation
    if (!this.tabButtonsContainer) {
      console.warn(`Tab buttons container with ID "${tabButtonsContainerId}" not found`);
    }
    if (!this.tabsContentContainer) {
      console.warn(`Tab content container with ID "${tabsContentContainerId}" not found`);
    }
  }

  /**
   * Register a tab with its content element
   * @param {string} tabName - Name/identifier of the tab
   * @param {string} contentId - ID of the tab's content element
   */
  registerTab(tabName, contentId) {
    this.tabs[tabName] = contentId;
  }

  /**
   * Get all registered tabs
   * @returns {string[]} Array of tab names
   */
  getAllTabs() {
    return Object.keys(this.tabs);
  }

  /**
   * Get the currently active tab name
   * @returns {string|null} Active tab name or null if none active
   */
  getActiveTab() {
    return this.activeTab;
  }

  /**
   * Get current tab state
   * @returns {Object} Object containing activeTab and all registered tabs
   */
  getTabState() {
    return {
      activeTab: this.activeTab,
      allTabs: this.getAllTabs(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Save active tab to sessionStorage for persistence
   * @param {string} tabName - Tab name to save
   */
  saveActiveTab(tabName) {
    try {
      sessionStorage.setItem('activeTab', tabName);
    } catch (error) {
      console.warn('Failed to save active tab to sessionStorage:', error);
    }
  }

  /**
   * Restore active tab from sessionStorage
   * @returns {string|null} Restored tab name or null if not found
   */
  restoreActiveTab() {
    try {
      const saved = sessionStorage.getItem('activeTab');
      return saved || null;
    } catch (error) {
      console.warn('Failed to restore active tab from sessionStorage:', error);
      return null;
    }
  }

  /**
   * Hide all tab content elements
   */
  hideAllTabs() {
    Object.values(this.tabs).forEach(contentId => {
      const element = document.getElementById(contentId);
      if (element) {
        element.classList.add('hidden');
        element.style.opacity = '0';
        element.style.transition = 'opacity 0.3s ease-in-out';
      }
    });
  }

  /**
   * Show specific tab content
   * @param {string} tabName - Name of the tab to show
   */
  showTab(tabName) {
    const contentId = this.tabs[tabName];
    if (!contentId) {
      console.warn(`Tab content for "${tabName}" not found`);
      return;
    }

    const element = document.getElementById(contentId);
    if (element) {
      element.classList.remove('hidden');
      // Trigger reflow to enable transition
      element.offsetHeight;
      element.style.opacity = '1';
    }
  }

  /**
   * Highlight tab button with active class
   * @param {string} tabName - Name of the tab button to highlight
   */
  highlightTabButton(tabName) {
    if (!this.tabButtonsContainer) return;

    // Remove active class from all buttons
    const allButtons = this.tabButtonsContainer.querySelectorAll('button');
    allButtons.forEach(btn => btn.classList.remove('active'));

    // Add active class to the target button
    const button = this.tabButtonsContainer.querySelector(`[data-tab="${tabName}"]`);
    if (button) {
      button.classList.add('active');
    }
  }

  /**
   * Update the entire tab UI (hide/show content and highlight button)
   * @param {string} tabName - Name of the tab to activate
   */
  updateTabUI(tabName) {
    this.hideAllTabs();
    this.showTab(tabName);
    this.highlightTabButton(tabName);
  }

  /**
   * Handle tab button click event
   * @param {string} tabName - Name of the tab clicked
   */
  onTabButtonClick(tabName) {
    this.switchTab(tabName);
  }

  /**
   * Switch to a different tab
   * @param {string} tabName - Name of the tab to switch to
   */
  switchTab(tabName) {
    if (!this.tabs[tabName]) {
      console.warn(`Tab "${tabName}" is not registered`);
      return;
    }

    const oldTab = this.activeTab;
    this.activeTab = tabName;

    // Update UI
    this.updateTabUI(tabName);

    // Persist state
    this.saveActiveTab(tabName);

    // Emit change event
    this.emitTabChange(oldTab, newTab);
  }

  /**
   * Emit a custom tab change event
   * @param {string} oldTab - Previously active tab
   * @param {string} newTab - Currently active tab
   */
  emitTabChange(oldTab, newTab) {
    const event = new CustomEvent('tabchange', {
      detail: {
        oldTab,
        newTab,
        state: this.getTabState()
      }
    });
    document.dispatchEvent(event);
  }

  /**
   * Attach click listeners to all tab buttons
   */
  attachTabListeners() {
    if (!this.tabButtonsContainer) return;

    const buttons = this.tabButtonsContainer.querySelectorAll('button');
    buttons.forEach(button => {
      const tabName = button.getAttribute('data-tab');
      if (tabName) {
        const clickHandler = () => this.onTabButtonClick(tabName);
        button.addEventListener('click', clickHandler);
        
        // Store reference for cleanup
        this.listeners.push({
          element: button,
          event: 'click',
          handler: clickHandler
        });
      }
    });
  }

  /**
   * Initialize the TabManager
   * Sets up listeners, restores state, and activates default tab
   * @param {string} defaultTab - Name of the default tab to activate
   */
  initialize(defaultTab) {
    // Register default tab listeners
    this.attachTabListeners();

    // Try to restore previous active tab
    const restored = this.restoreActiveTab();
    const tabToActivate = restored || defaultTab;

    // Activate the tab
    if (tabToActivate && this.tabs[tabToActivate]) {
      this.switchTab(tabToActivate);
    } else if (this.getAllTabs().length > 0) {
      // Fallback to first tab if default doesn't exist
      this.switchTab(this.getAllTabs()[0]);
    }
  }

  /**
   * Clean up - Remove all listeners and reset state
   */
  destroy() {
    // Remove all event listeners
    this.listeners.forEach(({ element, event, handler }) => {
      element.removeEventListener(event, handler);
    });
    this.listeners = [];

    // Reset state
    this.activeTab = null;
    this.tabs = {};
  }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TabManager;
}
