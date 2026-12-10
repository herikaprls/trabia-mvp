/**
 * ResponsiveLayoutManager.js
 * Handles responsive layout adjustments for "Meus Processos" tab
 * Manages tablet tab switching, mobile drawer interactions, and layout transitions
 * 
 * Task 10.3: Create responsive layout adjustments
 * Requirements: 7, 10
 */

class ResponsiveLayoutManager {
  constructor() {
    this.currentLayout = this.detectLayout();
    this.activeTabletTab = 'processos'; // 'processos' or 'detalhes'
    this.isDrawerOpen = false;
    this.isMobile = window.innerWidth < 768;
    this.isTablet = window.innerWidth >= 768 && window.innerWidth <= 1200;
    this.isDesktop = window.innerWidth > 1200;
    
    this.init();
  }

  /**
   * Initialize responsive layout manager
   */
  init() {
    // Set up event listeners
    window.addEventListener('resize', () => this.handleResize());
    
    // Listen for process selection (from ProcessListComponent)
    document.addEventListener('process:selected', (e) => {
      const processNumber = e.detail?.processNumber;
      if (processNumber) {
        this.onProcessSelected(processNumber);
      }
    });
    
    // Initialize layout on page load
    this.updateLayoutMode();
    
    // Add keyboard support for drawer
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isDrawerOpen) {
        this.closeDetailsDrawer();
      }
    });
  }

  /**
   * Detect current layout based on viewport width
   */
  detectLayout() {
    const width = window.innerWidth;
    if (width > 1200) return 'desktop';
    if (width >= 768) return 'tablet';
    return 'mobile';
  }

  /**
   * Handle window resize event
   */
  handleResize() {
    const previousLayout = this.currentLayout;
    this.currentLayout = this.detectLayout();
    
    // Update boolean flags
    this.isMobile = window.innerWidth < 768;
    this.isTablet = window.innerWidth >= 768 && window.innerWidth <= 1200;
    this.isDesktop = window.innerWidth > 1200;
    
    // If layout changed, update UI
    if (previousLayout !== this.currentLayout) {
      this.updateLayoutMode();
    }
  }

  /**
   * Update layout based on current screen size
   */
  updateLayoutMode() {
    const listPanel = document.querySelector('.process-list-panel');
    const detailsPanel = document.querySelector('.process-details-panel');
    const tabletTabs = document.getElementById('tablet-tabs');
    const overlay = document.getElementById('drawer-overlay');
    const closeBtn = document.getElementById('drawer-close-btn');

    if (this.currentLayout === 'desktop') {
      this.setupDesktopLayout(listPanel, detailsPanel, tabletTabs, overlay, closeBtn);
    } else if (this.currentLayout === 'tablet') {
      this.setupTabletLayout(listPanel, detailsPanel, tabletTabs, overlay, closeBtn);
    } else {
      this.setupMobileLayout(listPanel, detailsPanel, tabletTabs, overlay, closeBtn);
    }
  }

  /**
   * Setup desktop layout (> 1200px)
   * Two-column side-by-side layout
   */
  setupDesktopLayout(listPanel, detailsPanel, tabletTabs, overlay, closeBtn) {
    if (listPanel) {
      listPanel.style.display = 'block';
      listPanel.classList.remove('tab-active', 'tab-inactive');
    }
    if (detailsPanel) {
      detailsPanel.style.display = 'block';
      detailsPanel.classList.remove('modal-open');
      detailsPanel.style.position = 'relative';
      detailsPanel.style.transform = 'none';
    }
    if (tabletTabs) {
      tabletTabs.style.display = 'none';
    }
    if (overlay) {
      overlay.classList.remove('modal-open');
      overlay.style.display = 'none';
    }
    if (closeBtn) {
      closeBtn.style.display = 'none';
    }
    
    // Close drawer if it's open
    if (this.isDrawerOpen) {
      this.closeDetailsDrawer();
    }
  }

  /**
   * Setup tablet layout (768px - 1200px)
   * Tabbed interface with fade transitions
   */
  setupTabletLayout(listPanel, detailsPanel, tabletTabs, overlay, closeBtn) {
    if (tabletTabs) {
      tabletTabs.style.display = 'flex';
    }
    if (overlay) {
      overlay.style.display = 'none';
      overlay.classList.remove('modal-open');
    }
    if (closeBtn) {
      closeBtn.style.display = 'none';
    }
    
    // Show active tab content
    if (this.activeTabletTab === 'processos') {
      if (listPanel) {
        listPanel.style.display = 'block';
        listPanel.classList.add('tab-active');
        listPanel.classList.remove('tab-inactive');
      }
      if (detailsPanel) {
        detailsPanel.style.display = 'none';
        detailsPanel.classList.add('tab-inactive');
        detailsPanel.classList.remove('tab-active');
      }
    } else {
      if (listPanel) {
        listPanel.style.display = 'none';
        listPanel.classList.add('tab-inactive');
        listPanel.classList.remove('tab-active');
      }
      if (detailsPanel) {
        detailsPanel.style.display = 'block';
        detailsPanel.classList.add('tab-active');
        detailsPanel.classList.remove('tab-inactive');
        detailsPanel.style.position = 'relative';
        detailsPanel.style.transform = 'none';
      }
    }
    
    // Close drawer if it's open
    if (this.isDrawerOpen) {
      this.closeDetailsDrawer();
    }
  }

  /**
   * Setup mobile layout (< 768px)
   * Full-width list with modal/drawer for details
   */
  setupMobileLayout(listPanel, detailsPanel, tabletTabs, overlay, closeBtn) {
    if (listPanel) {
      listPanel.style.display = 'block';
      listPanel.width = '100%';
      listPanel.classList.remove('tab-active', 'tab-inactive');
    }
    if (tabletTabs) {
      tabletTabs.style.display = 'none';
    }
    if (closeBtn) {
      closeBtn.style.display = 'flex';
    }
    
    // Details panel handled via drawer if needed
    // Don't auto-close drawer here, let user control it
  }

  /**
   * Switch responsive tab (tablet view)
   */
  switchResponsiveTab(tabName) {
    this.activeTabletTab = tabName;
    
    // Update tab button active state
    const tabButtons = document.querySelectorAll('.tab-button-tablet');
    tabButtons.forEach(btn => {
      btn.classList.remove('active', 'inactive');
      if (btn.textContent.includes(tabName === 'processos' ? 'Processos' : 'Detalhes')) {
        btn.classList.add('active');
      } else {
        btn.classList.add('inactive');
      }
    });
    
    // Update content visibility with fade transition
    const listPanel = document.querySelector('.process-list-panel');
    const detailsPanel = document.querySelector('.process-details-panel');
    
    if (tabName === 'processos') {
      if (listPanel) {
        listPanel.style.display = 'block';
        listPanel.classList.add('tab-active');
        listPanel.classList.remove('tab-inactive');
      }
      if (detailsPanel) {
        detailsPanel.style.display = 'none';
        detailsPanel.classList.remove('tab-active');
        detailsPanel.classList.add('tab-inactive');
      }
    } else {
      if (listPanel) {
        listPanel.style.display = 'none';
        listPanel.classList.remove('tab-active');
        listPanel.classList.add('tab-inactive');
      }
      if (detailsPanel) {
        detailsPanel.style.display = 'block';
        detailsPanel.classList.add('tab-active');
        detailsPanel.classList.remove('tab-inactive');
      }
    }
  }

  /**
   * Open details drawer (mobile)
   */
  openDetailsDrawer() {
    if (!this.isMobile) return;
    
    const detailsPanel = document.querySelector('.process-details-panel');
    const overlay = document.getElementById('drawer-overlay');
    
    if (detailsPanel) {
      detailsPanel.classList.add('modal-open');
      detailsPanel.style.display = 'block';
    }
    if (overlay) {
      overlay.classList.add('modal-open');
      overlay.style.display = 'block';
    }
    
    this.isDrawerOpen = true;
    
    // Prevent body scroll
    document.body.style.overflow = 'hidden';
  }

  /**
   * Close details drawer (mobile)
   */
  closeDetailsDrawer() {
    const detailsPanel = document.querySelector('.process-details-panel');
    const overlay = document.getElementById('drawer-overlay');
    
    if (detailsPanel) {
      detailsPanel.classList.remove('modal-open');
      detailsPanel.style.display = 'none';
    }
    if (overlay) {
      overlay.classList.remove('modal-open');
      overlay.style.display = 'none';
    }
    
    this.isDrawerOpen = false;
    
    // Restore body scroll
    document.body.style.overflow = 'auto';
  }

  /**
   * Handle process selection - opens drawer on mobile, switches tab on tablet
   */
  onProcessSelected(processNumber) {
    if (this.currentLayout === 'mobile') {
      // On mobile, open the drawer to show details
      this.openDetailsDrawer();
    } else if (this.currentLayout === 'tablet') {
      // On tablet, switch to details tab
      this.switchResponsiveTab('detalhes');
    }
    // On desktop, no action needed (both panels visible)
  }

  /**
   * Get current layout mode
   */
  getLayoutMode() {
    return this.currentLayout;
  }

  /**
   * Check if drawer is open
   */
  isDrawerOpened() {
    return this.isDrawerOpen;
  }
}

// Initialize responsive layout manager on DOM ready
let responsiveLayoutManager;
document.addEventListener('DOMContentLoaded', () => {
  responsiveLayoutManager = new ResponsiveLayoutManager();
});

/**
 * Global function to switch responsive tab (called from HTML)
 */
function switchResponsiveTab(tabName) {
  if (responsiveLayoutManager) {
    responsiveLayoutManager.switchResponsiveTab(tabName);
  }
}

/**
 * Global function to open details drawer (called from HTML/JS)
 */
function openDetailsDrawer() {
  if (responsiveLayoutManager) {
    responsiveLayoutManager.openDetailsDrawer();
  }
}

/**
 * Global function to close details drawer (called from HTML/JS)
 */
function closeDetailsDrawer() {
  if (responsiveLayoutManager) {
    responsiveLayoutManager.closeDetailsDrawer();
  }
}

/**
 * Get responsive layout manager instance
 */
function getResponsiveLayoutManager() {
  return responsiveLayoutManager;
}

/**
 * Handle process selection - integrate with responsive layout
 */
function onProcessSelectedResponsive(processNumber) {
  if (responsiveLayoutManager) {
    responsiveLayoutManager.onProcessSelected(processNumber);
  }
}
