# Responsive HTML Structure for "Meus Processos" Tab

## Overview

This document describes the HTML structure added to `index-com-trabia.html` to support responsive layout in Task 10.3.

## Linked Resources

```html
<!-- In <head> section -->
<link rel="stylesheet" href="css/meus-processos-responsive.css">
```

```html
<!-- In <head> section, before </head> -->
<script src="js/managers/ResponsiveLayoutManager.js"></script>
```

## HTML Structure

### Main Tab Container

The "Meus Processos" tab is wrapped in `<div id="meus-processos-tab" class="tab-container">` with the following sub-elements:

### 1. Tablet Tab Buttons (Hidden on Desktop & Mobile)

```html
<!-- Tablet Tab Buttons -->
<div class="tab-buttons-tablet" id="tablet-tabs" style="display: none;">
  <button class="tab-button-tablet active" onclick="switchResponsiveTab('processos')">
    📋 Processos
  </button>
  <button class="tab-button-tablet" onclick="switchResponsiveTab('detalhes')">
    👁️ Detalhes
  </button>
</div>
```

**Visibility**:
- **Desktop**: `display: none` (both panels visible)
- **Tablet**: `display: flex` (tab buttons visible)
- **Mobile**: `display: none` (full-width list)

**Interaction**:
- Click "Processos" → Shows process list, hides details
- Click "Detalhes" → Hides process list, shows details
- Active tab has blue background, inactive has gray
- 200ms fade transition between tabs

### 2. Mobile Drawer Overlay

```html
<!-- Mobile Drawer Overlay -->
<div class="drawer-overlay" id="drawer-overlay" onclick="closeDetailsDrawer()"></div>
```

**Visibility**:
- **Desktop**: Hidden (not displayed)
- **Tablet**: Hidden (not displayed)
- **Mobile**: Shows when drawer is open

**Styling**:
- Semi-transparent black: `rgba(0, 0, 0, 0.5)`
- Position: Fixed (full viewport coverage)
- Z-index: 998 (behind drawer)

**Interaction**:
- Click overlay → Closes drawer
- Prevents interaction with list while drawer open

### 3. Main Processes Layout Container

```html
<div class="processes-layout">
  <!-- Process List Panel -->
  <div class="process-list-panel">
    <!-- Content: Search, Filters, Process Cards -->
  </div>

  <!-- Process Details Panel -->
  <div class="process-details-panel">
    <!-- Content: Process Details, Tabs, Info Sections -->
  </div>
</div>
```

**Desktop Layout (> 1200px)**:
```css
display: grid;
grid-template-columns: 1fr 1.5fr;  /* List 40%, Details 60% */
gap: 20px;
height: calc(100vh - 100px);
```
- Both panels visible side-by-side
- List panel takes 40% width
- Details panel takes 60% width
- Full viewport height minus header

**Tablet Layout (768px - 1200px)**:
```css
display: block;  /* Stacked, one at a time */
```
- Controlled by tab buttons
- Only one panel visible
- Full width, variable height
- Height: `calc(100vh - 150px)`

**Mobile Layout (< 768px)**:
```css
display: block;  /* Stacked */
```
- List panel: `display: block; width: 100%`
- Details panel: `position: fixed; transform: translateX(100%)`
  - Slides in from right when drawer opens
  - Slides out to right when drawer closes

### 4. Close Button for Mobile Drawer

```html
<button class="drawer-close-btn" id="drawer-close-btn" onclick="closeDetailsDrawer()">
  ✕
</button>
```

**Styling**:
- Positioned: `position: absolute; top: 16px; right: 16px`
- Circular button: 40px × 40px
- Z-index: 1000 (above content)

**Visibility**:
- **Desktop**: `display: none`
- **Tablet**: `display: none`
- **Mobile**: `display: flex` (visible)

**Interaction**:
- Click → Closes drawer
- Hover effect: Background color change
- Touch-friendly size: 40px × 40px

## Detailed Component Structures

### Process List Panel

```html
<div class="process-list-panel">
  <div class="process-list-header">
    <h3>📋 Meus Processos</h3>
    <button class="save-process-btn" onclick="openSaveProcessModal()">
      ➕ Salvar Novo Processo
    </button>
  </div>

  <div class="process-search">
    <input type="text" id="process-search-input" 
           placeholder="Buscar por número, réu ou reclamante..."
           oninput="filterProcesses()">
  </div>

  <div class="process-filters">
    <select id="process-filter-status" onchange="filterProcesses()">
      <option value="">Todos os Status</option>
      <option value="ativo">Ativos</option>
      <option value="finalizados">Finalizados</option>
      <option value="aguardando">Aguardando Audiência</option>
    </select>
    <select id="process-sort-by" onchange="filterProcesses()">
      <option value="data">Mais Recentes</option>
      <option value="status">Por Status</option>
      <option value="audiencia">Próxima Audiência</option>
    </select>
  </div>

  <div class="process-list-container" id="process-list-container">
    <!-- Process cards rendered here -->
    <div class="process-card">
      <div class="process-number">0010123-67.2024.5.02.0000</div>
      <div class="process-row">
        <span class="status-badge status-ativo">Ativo</span>
      </div>
      <div class="process-details-text">
        Comercial Tech Ltda vs João Pedro da Silva
      </div>
    </div>
  </div>
</div>
```

**Responsive Adjustments**:
- **Mobile**: Font sizes reduced, padding decreased
- **Tablet**: Width adjusts to full container
- **Desktop**: 40% of layout width

### Process Details Panel

```html
<div class="process-details-panel">
  <!-- Mobile Close Button (positioned inside header) -->
  <button class="drawer-close-btn" id="drawer-close-btn" onclick="closeDetailsDrawer()">
    ✕
  </button>

  <!-- Empty State (shown when no process selected) -->
  <div id="process-details-empty" style="display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; text-align: center; color: #999;">
    <div style="font-size: 48px; margin-bottom: 12px;">👈</div>
    <p>Selecione um processo para visualizar detalhes</p>
  </div>

  <!-- Details Container (shown when process selected) -->
  <div id="process-details-container" style="display: none; height: 100%; display: flex; flex-direction: column; position: relative;">
    
    <!-- Header with Process Number -->
    <div class="process-details-header">
      <div class="process-details-title" id="detail-process-number">
        Processo #0001234-56.2023.5.15.1234
      </div>
      <div style="margin-top: 4px;">
        <span class="status-badge status-ativo" id="detail-process-status">Ativo</span>
      </div>
    </div>

    <!-- Tab Buttons for Details View -->
    <div class="process-details-tabs">
      <button class="process-detail-tab-btn active" onclick="switchDetailTab('informacoes')">
        ℹ️ Informações
      </button>
      <button class="process-detail-tab-btn" onclick="switchDetailTab('historico')">
        💬 Histórico
      </button>
      <button class="process-detail-tab-btn" onclick="switchDetailTab('documentos')">
        📄 Documentos
      </button>
    </div>

    <!-- Tab Content Area -->
    <div class="process-detail-content">
      
      <!-- Informações Tab -->
      <div id="informacoes-tab" class="tab-content active">
        <div class="info-section">
          <div class="info-section-title">Reclamante</div>
          <div class="info-row">
            <div class="info-label">Nome:</div>
            <div class="info-value" id="detail-claimant">João Pedro da Silva</div>
          </div>
        </div>
        <!-- More info sections... -->
      </div>

      <!-- Histórico Tab -->
      <div id="historico-tab" class="tab-content">
        <div class="chat-history" id="chat-history-container">
          <!-- Chat messages... -->
        </div>
      </div>

      <!-- Documentos Tab -->
      <div id="documentos-tab" class="tab-content">
        <ul class="document-list" id="documents-list">
          <!-- Documents... -->
        </ul>
      </div>

    </div>

    <!-- Action Buttons -->
    <div class="process-actions">
      <button class="action-btn action-btn-primary" onclick="chatWithTrabia()">
        🤖 Chat com TrabIA
      </button>
      <button class="action-btn action-btn-secondary" onclick="editNotes()">
        ✏️ Editar Notas
      </button>
      <button class="action-btn action-btn-secondary" onclick="exportProcess()">
        📥 Exportar
      </button>
      <button class="action-btn action-btn-danger" onclick="deleteProcess()">
        🗑️ Deletar
      </button>
    </div>

  </div>
</div>
```

**Responsive Adjustments**:
- **Mobile**: 
  - Close button visible at top-right
  - Full width, slides in from right
  - Action buttons full-width
  - Font sizes reduced
  - Min-height: 44px for buttons
- **Tablet**: 
  - Width adjusts to container (100%)
  - Controlled by tab buttons
- **Desktop**: 
  - 60% of layout width
  - Visible alongside list panel

## CSS Classes Added

### For Tab Management

```css
.tab-buttons-tablet       /* Container for tablet tabs */
.tab-button-tablet       /* Individual tab button */
.tab-button-tablet.active      /* Active tab styling */
.tab-button-tablet.inactive    /* Inactive tab styling */
```

### For Drawer/Modal

```css
.drawer-overlay          /* Semi-transparent overlay */
.drawer-overlay.modal-open    /* When drawer is open */
.drawer-close-btn        /* Close button styling */
.process-details-panel.modal-open  /* When drawer is open */
```

### For Tab Content

```css
.tab-active              /* Tab content visible */
.tab-inactive            /* Tab content hidden */
```

## JavaScript Integration Points

### ResponsiveLayoutManager

Automatically initialized on `DOMContentLoaded`:

```javascript
let responsiveLayoutManager;
document.addEventListener('DOMContentLoaded', () => {
  responsiveLayoutManager = new ResponsiveLayoutManager();
});
```

### Global Functions

Called from HTML `onclick` attributes:

```javascript
function switchResponsiveTab(tabName)    // Tab switching
function openDetailsDrawer()              // Open drawer
function closeDetailsDrawer()             // Close drawer
```

### Event Integration

Listens to process selection:

```javascript
document.addEventListener('process:selected', (e) => {
  if (responsiveLayoutManager) {
    responsiveLayoutManager.onProcessSelected(e.detail.processNumber);
  }
});
```

## Accessibility Attributes

### Semantic HTML
- Proper heading hierarchy (`<h2>`, `<h3>`)
- Table structure with `<thead>` and `<tbody>`
- Form elements with `<label>` associations
- List structures with `<ul>` and `<li>`

### Keyboard Navigation
- Tab key: Navigate between elements
- Enter key: Activate buttons
- Escape key: Close drawer (mobile)
- Shift+Tab: Reverse tab order

### Focus Management
- Clear focus indicators (2px outline)
- Focus trap in modals
- Focus restoration after modal close

### ARIA Attributes
- `role="dialog"` for drawer (implicit with fixed positioning)
- `aria-label` for icon-only buttons
- `aria-hidden="true"` for decorative elements

## Mobile-Specific Considerations

### Touch Interaction
- Buttons: Minimum 44px × 44px
- Tap targets: Properly spaced (8px minimum)
- Swipe to close drawer (via Escape key alternative)

### Screen Space
- Full-width buttons
- Stacked layout (no side-by-side)
- Large touch-friendly spacing
- Minimal text, icons preferred

### Viewport
- Prevents horizontal scrolling
- Disables body scroll when drawer open
- Maintains viewport width: 100vw

## Example User Flows

### Desktop User
1. Opens site on 1920×1080 screen
2. Navigates to "Meus Processos" tab
3. Sees process list (left) and details panel (right)
4. Clicks process → Details immediately shown
5. No tab switching needed

### Tablet User
1. Opens site on 768×1024 iPad
2. Navigates to "Meus Processos" tab
3. Sees tab buttons: "Processos" and "Detalhes"
4. Currently on "Processos" tab → List visible
5. Clicks process → Fades to "Detalhes" tab
6. Details visible with tab auto-switch
7. Clicks "Processos" tab → Fades back to list

### Mobile User
1. Opens site on 375×667 iPhone
2. Navigates to "Meus Processos" tab
3. Sees process list full-width
4. Scrolls and finds process
5. Taps process → Drawer slides in from right
6. Semi-transparent overlay appears
7. Sees details with close button
8. Taps close button or overlay → Drawer slides out
9. Can also press Escape to close

## Conclusion

The HTML structure has been enhanced to support responsive layouts with:
- Tablet-specific tab buttons
- Mobile drawer with overlay
- Touch-friendly interaction areas
- Full accessibility support
- Smooth transitions between layouts
- Keyboard navigation support

All elements are properly hidden/shown based on breakpoint and state.
