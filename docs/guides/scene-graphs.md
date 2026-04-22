# Scene Graph Structure

Scene graphs are structured representations of UI elements extracted directly from the DOM.

## Overview

A scene graph contains 6 main components:

1. **Geometry** - Size, position, aspect ratio
2. **Appearance** - Colors, borders, shadows
3. **Content** - Text, icons, placeholders
4. **Structure** - Tags, classes, parent chain
5. **Behavior** - Clickable, hoverable, events
6. **Framework** - React, Vue, Angular detection

## Complete Structure

```typescript
interface SceneGraph {
  geometry: Geometry;
  appearance: Appearance;
  content: Content;
  structure: Structure;
  behavior: Behavior;
  framework?: Framework;
}
```

## Geometry

Size and position information:

```typescript
interface Geometry {
  width: number;          // Element width in px
  height: number;         // Element height in px
  aspectRatio: number;    // width / height
  borderRadius: number;   // Border radius in px
  x: number;              // X position
  y: number;              // Y position
}
```

**Example:**
```json
{
  "width": 120,
  "height": 40,
  "aspectRatio": 3.0,
  "borderRadius": 4,
  "x": 100,
  "y": 200
}
```

## Appearance

Visual styling:

```typescript
interface Appearance {
  backgroundColor: string;  // Background color (hex/rgb)
  color: string;            // Text color
  border: string;           // Border style
  boxShadow: string;        // Box shadow
  opacity: number;          // Opacity (0-1)
  backgroundImage?: string; // Background image URL
}
```

**Example:**
```json
{
  "backgroundColor": "#007bff",
  "color": "#ffffff",
  "border": "none",
  "boxShadow": "0 2px 4px rgba(0,0,0,0.1)",
  "opacity": 1
}
```

## Content

Text and icon information:

```typescript
interface Content {
  text: string;           // Visible text content
  textLength: number;     // Text length
  fontSize: number;       // Font size in px
  fontWeight: string;     // Font weight (400, 600, etc.)
  hasIcon: boolean;       // Has icon (svg, i, span)
  iconType?: string;      // Icon type (search, user, etc.)
  placeholder?: string;   // Input placeholder
}
```

**Example:**
```json
{
  "text": "Login",
  "textLength": 5,
  "fontSize": 14,
  "fontWeight": "600",
  "hasIcon": false
}
```

## Structure

DOM structure and context:

```typescript
interface Structure {
  tagName: string;          // HTML tag (button, a, input)
  classes: string[];        // CSS classes
  role?: string;            // ARIA role
  ariaLabel?: string;       // ARIA label
  parent: string;           // Parent tag name
  siblings: number;         // Number of siblings
  depth: number;            // DOM tree depth
  id?: string;              // Element ID
  parentChain?: string[];   // Parent chain (NEW in Week 1)
  containerType?: string;   // Container type (NEW in Week 1)
  position?: {              // Position info (NEW in Week 1)
    vertical?: string;      // 'top' | 'bottom'
    zIndex?: number;        // Z-index
  };
}
```

**Example:**
```json
{
  "tagName": "button",
  "classes": ["btn", "btn-primary"],
  "role": "button",
  "parent": "form",
  "siblings": 3,
  "depth": 8,
  "id": "login-btn",
  "parentChain": ["form", "div", "body"],
  "containerType": "form",
  "position": {
    "vertical": "bottom",
    "zIndex": 1
  }
}
```

### Parent Chain (Week 1 Feature)

The `parentChain` walks up the DOM tree to find semantic containers:

```typescript
// Example: Button inside form inside div inside body
parentChain: ["form", "div", "body"]

// Used for context detection
if (parentChain.includes('footer')) {
  containerType = 'footer';
}
```

### Container Type (Week 1 Feature)

The `containerType` identifies semantic containers:

- `'footer'` - In page footer
- `'header'` - In page header
- `'nav'` - In navigation
- `'form'` - In form
- `'modal'` - In modal/dialog

**Detection Priority:**
1. Semantic tags (footer, header, nav, form)
2. ARIA roles (navigation, banner, contentinfo)
3. Parent chain traversal
4. Class/ID keywords

## Behavior

Interactive behavior:

```typescript
interface Behavior {
  clickable: boolean;       // Is clickable
  hoverable: boolean;       // Has hover effect
  focusable: boolean;       // Is focusable
  eventListeners: string[]; // Event listeners (click, hover, etc.)
  disabled: boolean;        // Is disabled
}
```

**Example:**
```json
{
  "clickable": true,
  "hoverable": true,
  "focusable": true,
  "eventListeners": ["click", "mouseenter"],
  "disabled": false
}
```

## Framework

Framework detection:

```typescript
interface Framework {
  name: string;       // Framework name (react, vue, angular)
  component?: string; // Component name
  version?: string;   // Framework version
}
```

**Example:**
```json
{
  "name": "react",
  "component": "LoginButton",
  "version": "18.2.0"
}
```

## Complete Example

```json
{
  "geometry": {
    "width": 120,
    "height": 40,
    "aspectRatio": 3.0,
    "borderRadius": 4,
    "x": 100,
    "y": 200
  },
  "appearance": {
    "backgroundColor": "#007bff",
    "color": "#ffffff",
    "border": "none",
    "boxShadow": "0 2px 4px rgba(0,0,0,0.1)",
    "opacity": 1
  },
  "content": {
    "text": "Login",
    "textLength": 5,
    "fontSize": 14,
    "fontWeight": "600",
    "hasIcon": false
  },
  "structure": {
    "tagName": "button",
    "classes": ["btn", "btn-primary"],
    "parent": "form",
    "siblings": 3,
    "depth": 8,
    "parentChain": ["form", "div", "body"],
    "containerType": "form"
  },
  "behavior": {
    "clickable": true,
    "hoverable": true,
    "focusable": true,
    "eventListeners": ["click"],
    "disabled": false
  },
  "framework": {
    "name": "react",
    "component": "LoginButton"
  }
}
```

## Performance

- **Generation Time:** <0.1ms per element
- **Size:** ~5KB per scene graph
- **Caching:** WeakMap cache (automatic GC)
- **Batch Processing:** Supported

## See Also

- [CVL Tokens](cvl-tokens.md) - Token encoding
- [API Reference](../API.md) - SceneGraphGenerator API
- [Architecture](../ARCHITECTURE.md) - System design
