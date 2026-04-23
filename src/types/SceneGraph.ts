/**
 * Scene Graph types for MORPHEUS
 * Represents structured DOM element information without screenshots
 */

export interface SceneGraph {
  geometry: Geometry;
  appearance: Appearance;
  content: Content;
  structure: Structure;
  behavior: Behavior;
  framework?: Framework;
}

export interface Geometry {
  width: number;
  height: number;
  aspectRatio: number;
  borderRadius: number;
  x?: number;
  y?: number;
}

export interface Appearance {
  backgroundColor: string;
  color: string;
  border: string;
  boxShadow: string;
  opacity: number;
  backgroundImage?: string;
}

export interface Content {
  text: string;
  textLength: number;
  fontSize: number;
  fontWeight: string;
  hasIcon: boolean;
  iconType?: string;
  placeholder?: string;
}

export interface Structure {
  tagName: string;
  classes: string[];
  role?: string;
  ariaLabel?: string;
  parent: string;
  siblings: number;
  depth: number;
  id?: string;
  parentChain?: string[];
  containerType?: string;
  position?: {
    vertical?: string;
    zIndex?: number;
  };
  attributes?: {
    type?: string;
    disabled?: boolean;
    href?: string;
    [key: string]: any;
  };
}

export interface Behavior {
  clickable: boolean;
  hoverable: boolean;
  focusable: boolean;
  eventListeners: string[];
  disabled?: boolean;
}

export interface Framework {
  name: string;
  component?: string;
  version?: string;
}

export interface Context {
  domain?: string;
  url?: string;
  framework?: string;
  viewport?: {
    width: number;
    height: number;
  };
}
