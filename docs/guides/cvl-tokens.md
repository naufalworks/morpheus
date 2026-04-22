# CVL Token Reference

CVL (Custom Visual Language) is a compact token vocabulary for encoding UI elements.

## Token Categories

### E.* - Element Type

| Token | Label | Description |
|-------|-------|-------------|
| E.BTN | button | Button element |
| E.LNK | link | Anchor/link element |
| E.INP | input | Input field |
| E.FRM | form | Form element |
| E.DIV | div | Div container |
| E.ICN | icon | Icon element (svg, i, span) |
| E.IMG | image | Image element |
| E.TXT | text | Text label or span |

### T.* - Text Content

| Token | Label | Description | Keywords |
|-------|-------|-------------|----------|
| T.LOG | login | Login-related | log in, sign in, login |
| T.SIG | signup | Signup-related | sign up, register, join |
| T.SRC | search | Search-related | search, find |
| T.SUB | submit | Submit-related | submit, send, save |
| T.CLS | close | Close-related | close, cancel, dismiss |
| T.CLM | claim | Claim-related | claim, free, get, earn |
| T.MNU | menu | Menu-related | menu, more, options |
| T.ACC | accept | Accept-related | accept, agree, ok |
| T.NAV | navigation | Generic nav link (context-inferred) |
| T.HDR | header | Generic header link (context-inferred) |
| T.FTR | footer | Generic footer link (context-inferred) |

### C.* - Color

| Token | Label | Hex Range |
|-------|-------|-----------|
| C.BLU | blue | #0000FF - #1E90FF |
| C.RED | red | #FF0000 - #B22222 |
| C.GRN | green | #00FF00 - #228B22 |
| C.WHT | white | #FFFFFF - #FAFAFA |
| C.BLK | black | #000000 - #2C2C2C |
| C.GRY | gray | #808080 - #D3D3D3 |
| C.ORG | orange | #FFA500 - #FF6347 |
| C.YLW | yellow | #FFFF00 - #FFA500 |

### S.* - Shape

| Token | Label | Description |
|-------|-------|-------------|
| S.RND | rounded | Rounded corners (border-radius > 4px) |
| S.SQR | square | Square corners (border-radius ≤ 4px) |
| S.CIR | circular | Circular (border-radius ≥ 50%) |
| S.RCT | rectangular | Rectangular (width ≠ height) |

### Z.* - Size

| Token | Label | Height Range |
|-------|-------|--------------|
| Z.SM | small | < 32px |
| Z.MD | medium | 32-64px |
| Z.LG | large | > 64px |

### A.* - Action

| Token | Label | Description |
|-------|-------|-------------|
| A.CLK | clickable | Clickable element (cursor: pointer) |
| A.SUB | submit | Submits form or data |
| A.NAV | navigate | Navigates to another page |
| A.TOG | toggle | Toggles state (dropdown, modal) |
| A.SRC | search | Triggers search action |

### X.* - Context

| Token | Label | Description |
|-------|-------|-------------|
| X.NAV | navigation | In navigation bar/menu |
| X.FRM | form | Inside form element |
| X.HDR | header | In page header |
| X.FTR | footer | In page footer |
| X.MOD | modal | In modal/dialog |
| X.CRD | card | In card component |
| X.SDB | sidebar | In sidebar |

### F.* - Framework

| Token | Label | Description |
|-------|-------|-------------|
| F.RCT | react | React component |
| F.VUE | vue | Vue component |
| F.ANG | angular | Angular component |
| F.BTR | bootstrap | Bootstrap component |
| F.TWD | tailwind | Tailwind CSS |
| F.MUI | material-ui | Material UI component |

## Example Sequences

### Login Button
```
E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM
```
- Button element
- Login text
- Blue color
- Rounded shape
- Medium size
- Clickable
- In form context

### Search Icon
```
E.ICN T.SRC C.GRY S.CIR Z.SM A.CLK X.HDR
```
- Icon element
- Search text
- Gray color
- Circular shape
- Small size
- Clickable
- In header context

### Menu Link
```
E.LNK T.NAV X.NAV A.NAV
```
- Link element
- Generic navigation text (context-inferred)
- In navigation context
- Navigation action

## Context-Aware Text Encoding

When keyword matching fails, MORPHEUS uses container context:

```typescript
// Text: "About Us" (no keyword match)
// Container: nav
// Result: T.NAV (context-aware fallback)

// Text: "Products" (no keyword match)
// Container: header
// Result: T.HDR (context-aware fallback)
```

This fixes menu misclassification for generic text.

## Encoding Rules

1. **Order:** E → T → C → S → Z → A → X → F
2. **Max Tokens:** 12 per element
3. **Required:** E.* (element type)
4. **Optional:** All other categories
5. **Separator:** Space

## See Also

- [Scene Graphs](scene-graphs.md) - Scene graph structure
- [API Reference](../API.md) - CVLEncoder API
