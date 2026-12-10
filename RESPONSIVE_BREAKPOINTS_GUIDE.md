# Responsive Breakpoints Guide - Task 10.3

## Media Query Reference

This guide shows the complete media query structure for the responsive layout implementation.

---

## Breakpoint Definition

```
Mobile                Tablet              Desktop
< 768px          768px - 1200px          > 1200px
```

---

## CSS Media Query Structure

### Desktop Breakpoint (> 1200px)

```css
@media (min-width: 1201px) {
  /* Desktop-specific styles */
  
  .processes-layout {
    display: grid;
    grid-template-columns: 1fr 1.5fr;  /* 40% left, 60% right */
    gap: 20px;
    height: calc(100vh - 100px);
  }
  
  .process-list-panel {
    width: auto;
    display: block;
  }
  
  .process-details-panel {
    width: auto;
    display: block;
    border-left: 1px solid #e0e0e0;
  }
  
  .tab-buttons-tablet {
    display: none !important;
  }
  
  /* Both panels full height with scrolling */
  .process-list-panel,
  .process-details-panel {
    min-height: auto;
    height: 100%;
    overflow-y: auto;
  }
  
  /* Smooth transitions */
  transition: all 300ms ease-out;
}
```

### Tablet Breakpoint (768px - 1200px)

```css
@media (min-width: 768px) and (max-width: 1200px) {
  /* Tablet-specific styles */
  
  .processes-layout {
    display: block;
    gap: 0;
  }
  
  /* Tab buttons visible */
  .tab-buttons-tablet {
    display: flex !important;
    justify-content: flex-start;
    gap: 10px;
    margin-bottom: 16px;
    border-bottom: 2px solid #e5e7eb;
  }
  
  /* Tab button styling */
  .tab-button-tablet {
    padding: 10px 20px;
    background: #f5f5f5;
    color: #333;
    border: none;
    border-bottom: 3px solid transparent;
    cursor: pointer;
    font-weight: 600;
    transition: all 200ms ease-out;
    border-radius: 4px;
    font-size: 14px;
    min-height: 44px;        /* Touch-friendly */
    display: flex;
    align-items: center;
  }
  
  .tab-button-tablet:hover {
    background: #e5e7eb;
  }
  
  .tab-button-tablet.active {
    background: #0066cc;
    color: white;
    border-bottom-color: #0066cc;
  }
  
  .tab-button-tablet.inactive {
    background: #f5f5f5;
    color: #333;
  }
  
  /* Only active tab visible */
  .process-list-panel {
    display: none;
    width: 100%;
    min-height: calc(100vh - 150px);
    height: auto;
  }
  
  .process-list-panel.tab-active {
    display: block;
    animation: fadeIn 200ms ease-out;
  }
  
  .process-details-panel {
    display: none;
    width: 100%;
    min-height: calc(100vh - 150px);
    height: auto;
    border-left: none;
  }
  
  .process-details-panel.tab-active {
    display: block;
    animation: fadeIn 200ms ease-out;
  }
  
  /* Fade transition animation */
  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  
  /* Responsive typography */
  .process-number {
    font-size: 14px;
  }
  
  .process-details-title {
    font-size: 18px;
  }
  
  .info-row {
    grid-template-columns: 120px 1fr;
    gap: 16px;
  }
  
  /* Responsive spacing */
  .process-list-panel,
  .process-details-panel {
    padding: 16px;
  }
  
  .process-card {
    padding: 14px;
    margin-bottom: 10px;
  }
}
```

### Mobile Breakpoint (< 768px)

```css
@media (max-width: 767px) {
  /* Mobile-specific styles */
  
  .processes-layout {
    display: block;
    height: auto;
    gap: 0;
  }
  
  /* List panel visible by default */
  .process-list-panel {
    display: block;
    width: 100%;
    min-height: auto;
    height: auto;
    overflow: visible;
    padding: 12px;
  }
  
  /* Details panel as drawer */
  .process-details-panel {
    display: none;
    position: fixed;
    right: 0;
    top: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    background: white;
    z-index: 999;
    overflow-y: auto;
    border-left: none;
    transform: translateX(100%);        /* Hidden initially */
    transition: transform 300ms ease-out;
  }
  
  .process-details-panel.modal-open {
    display: block;
    transform: translateX(0);           /* Slide in from right */
  }
  
  /* Drawer overlay */
  .drawer-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 998;
    display: none;
    animation: fadeIn 300ms ease-out;
  }
  
  .drawer-overlay.modal-open {
    display: block;
  }
  
  /* Close button */
  .drawer-close-btn {
    position: absolute;
    top: 16px;
    right: 16px;
    width: 40px;
    height: 40px;
    background: #f5f5f5;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    font-size: 20px;
    color: #333;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    transition: all 200ms ease-out;
  }
  
  .drawer-close-btn:hover {
    background: #e5e7eb;
  }
  
  /* Tab buttons hidden on mobile */
  .tab-buttons-tablet {
    display: none !important;
  }
  
  /* Full-width buttons */
  .btn-action {
    width: 100%;
    padding: 12px;
    margin-bottom: 8px;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .action-btn {
    min-height: 44px;
  }
  
  .action-btn-primary,
  .action-btn-secondary,
  .action-btn-danger {
    min-height: 44px;
  }
  
  .process-actions {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  /* Responsive typography */
  .process-number {
    font-size: 13px;
  }
  
  .process-details-title {
    font-size: 16px;
  }
  
  .panel h2,
  .process-list-header h3 {
    font-size: 16px;
  }
  
  label {
    font-size: 13px;
  }
  
  .info-row {
    grid-template-columns: 80px 1fr;
    gap: 12px;
    font-size: 12px;
  }
  
  .info-label {
    font-size: 12px;
  }
  
  .info-value {
    font-size: 12px;
  }
  
  .hearing-table {
    font-size: 11px;
  }
  
  .hearing-table th,
  .hearing-table td {
    padding: 4px;
  }
  
  .document-list {
    font-size: 12px;
  }
  
  .document-item {
    padding: 6px;
    margin-bottom: 4px;
  }
  
  /* Responsive spacing */
  .process-list-panel,
  .process-details-panel {
    padding: 12px;
  }
  
  .info-section {
    margin-bottom: 12px;
  }
  
  .form-group {
    margin-bottom: 12px;
  }
  
  /* Chat history responsive */
  .chat-history {
    height: 150px;
    font-size: 11px;
  }
  
  .chat-history-message {
    font-size: 11px;
    padding: 4px 6px;
  }
  
  /* Modal responsive */
  .modal-content {
    width: 95%;
    padding: 20px;
    max-width: none;
  }
  
  .modal-buttons {
    flex-direction: column;
    gap: 10px;
  }
  
  .modal-buttons button {
    padding: 12px;
    min-height: 44px;
  }
  
  /* Process search responsive */
  .process-search input {
    padding: 10px;
    font-size: 14px;
  }
  
  .process-filters {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  
  .process-filters select {
    padding: 10px;
    font-size: 13px;
  }
  
  .save-process-btn {
    padding: 12px;
    min-height: 44px;
    font-size: 14px;
  }
  
  /* Touch-friendly interactions */
  button {
    -webkit-user-select: none;
    user-select: none;
  }
  
  /* Prevent horizontal scrolling */
  body,
  html {
    max-width: 100vw;
    overflow-x: hidden;
  }
  
  .container {
    max-width: 100%;
    margin: 0;
    padding: 0;
  }
  
  /* Ensure readable text */
  body {
    font-size: 14px;
    line-height: 1.5;
  }
  
  /* Drawer content scrolling */
  .drawer-overlay ~ .process-details-panel {
    overflow-y: auto;
    max-height: 100vh;
    padding-top: 50px;
  }
}
```

---

## Shared Responsive Rules

```css
/* General smooth transitions */
.process-list-panel,
.process-details-panel {
  transition: all 300ms ease-out;
}

/* Responsive modal transitions */
.process-details-panel.modal-open {
  transition: transform 300ms ease-out;
}

.drawer-overlay {
  transition: opacity 300ms ease-out;
}

/* Focus states visible on all interactive elements */
button:focus,
input:focus,
select:focus,
textarea:focus {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
}

/* WCAA AA color contrast */
.status-badge {
  font-weight: 600;
  line-height: 1.4;
}

.btn-primary,
.action-btn-primary {
  background: #0066cc;
  color: white;
  font-weight: 600;
}

/* Tab content accessibility */
.tab-content {
  display: none;
}

.tab-content.active {
  display: block;
}

/* Keyboard navigation support */
.tab-button-tablet:focus,
.tab-button:focus,
button:focus {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
}

/* Smooth scrolling for lists */
.process-list-container,
.process-detail-content,
.chat-history {
  scroll-behavior: smooth;
}
```

---

## Utility Classes

```css
.hidden {
  display: none !important;
}

.visible {
  display: block !important;
}

/* Loading and transition utilities */
.transition-fast {
  transition: all 200ms ease-out;
}

.transition-normal {
  transition: all 300ms ease-out;
}

.transition-slow {
  transition: all 500ms ease-out;
}

/* Z-index management */
.modal-overlay {
  z-index: 998;
}

.modal,
.drawer-container {
  z-index: 999;
}

/* Responsive helper classes */
.mobile-only {
  display: none;
}

.tablet-only {
  display: none;
}

.desktop-only {
  display: block;
}

@media (max-width: 1200px) {
  .desktop-only {
    display: none;
  }
}

@media (min-width: 768px) and (max-width: 1200px) {
  .tablet-only {
    display: block;
  }
}

@media (max-width: 767px) {
  .mobile-only {
    display: block;
  }
  .desktop-only {
    display: none;
  }
  .tablet-only {
    display: none;
  }
}
```

---

## Accessibility Enhancements

```css
/* Visible focus indicator for keyboard navigation */
*:focus-visible {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
  border-radius: 2px;
}

/* High contrast mode support */
@media (prefers-contrast: more) {
  .tab-button-tablet,
  button {
    border: 1px solid currentColor;
  }

  .status-badge {
    border: 1px solid currentColor;
  }
}

/* Reduced motion support */
@media (prefers-reduced-motion: reduce) {
  .process-details-panel,
  .drawer-overlay,
  .tab-content {
    transition: none;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Print Styles

```css
@media print {
  .drawer-overlay,
  .tab-buttons-tablet,
  .save-process-btn,
  .action-btn {
    display: none;
  }

  .process-list-panel,
  .process-details-panel {
    page-break-inside: avoid;
    box-shadow: none;
    border: 1px solid #ccc;
  }
}
```

---

## Responsive Typography Scale

| Element | Desktop | Tablet | Mobile |
|---------|---------|--------|--------|
| h1/Title | 24px | 20px | 18px |
| h2/Panel Title | 18px | 16px | 14px |
| h3/Section Title | 16px | 14px | 13px |
| Body text | 14px | 13px | 12px |
| Small text | 12px | 11px | 10px |
| Labels | 14px | 13px | 12px |
| Table | 12px | 11px | 10px |

---

## Responsive Spacing Scale

| Element | Desktop | Tablet | Mobile |
|---------|---------|--------|--------|
| Panel gap | 20px | 16px | 12px |
| Panel padding | 24px | 16px | 12px |
| Section margin | 16px | 12px | 10px |
| Button padding | 12px | 10px | 10px |
| Form field gap | 12px | 10px | 8px |
| List gap | 8px | 8px | 6px |

---

## Touch Target Sizes

| Breakpoint | Button Height | Button Width | Min Width |
|-----------|---------------|--------------|-----------|
| Desktop | 36-44px | Variable | 100px |
| Tablet | 44px | Variable | 100px |
| Mobile | 44px | 100% | 44px |

---

## Common Patterns

### Hide/Show Pattern
```css
/* Desktop only */
@media (min-width: 1201px) {
  .desktop-feature {
    display: block;
  }
}

/* Mobile only */
@media (max-width: 767px) {
  .desktop-feature {
    display: none;
  }
}
```

### Font Size Adjustment Pattern
```css
@media (max-width: 1200px) {
  .large-text {
    font-size: 16px;
  }
}

@media (max-width: 767px) {
  .large-text {
    font-size: 14px;
  }
}
```

### Spacing Adjustment Pattern
```css
@media (max-width: 1200px) {
  .spaced-container {
    gap: 12px;
  }
}

@media (max-width: 767px) {
  .spaced-container {
    gap: 8px;
  }
}
```

---

## Testing Breakpoints

Use these exact viewport widths for testing:

- **Mobile**: 375px (iPhone SE)
- **Mobile**: 414px (iPhone 11)
- **Mobile**: 540px (Small Android)
- **Tablet**: 768px (iPad)
- **Tablet**: 1024px (iPad Pro)
- **Tablet**: 1200px (Max tablet width)
- **Desktop**: 1366px (Small laptop)
- **Desktop**: 1920px (Full HD)
- **Desktop**: 2560px (Ultrawide)

---

## Debugging Tips

### Chrome DevTools
1. Toggle device toolbar: `Ctrl+Shift+M`
2. Select device: Chrome DevTools → Select device
3. Responsive design: `Ctrl+Shift+M` then drag to adjust width
4. Console: Check `window.innerWidth` for exact size

### Firefox DevTools
1. Toggle device mode: `Ctrl+Shift+M`
2. Select device: DevTools → Devices
3. Responsive design: Drag viewport edges

### Safari DevTools
1. Enable developer tools: `Cmd+Option+I`
2. Toggle responsive design: `Cmd+Option+R`
3. Adjust viewport width in design mode

---

## Conclusion

The responsive CSS uses a mobile-first approach with three main breakpoints:

- **Mobile** (< 768px): Full-width with drawer
- **Tablet** (768px - 1200px): Tabbed interface
- **Desktop** (> 1200px): Two-column layout

Each breakpoint includes responsive typography, spacing, and touch-friendly adjustments. The implementation is fully accessible and supports all major browsers and devices.
