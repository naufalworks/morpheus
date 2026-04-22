/**
 * Test Configuration for MORPHEUS Real-World Testing
 *
 * Defines test websites, categories, and parameters for comprehensive
 * real-world validation of the MORPHEUS classification system.
 */

export interface TestSite {
  name: string;
  url: string;
  category: string;
  expectedElements: ExpectedElement[];
  selectors: Record<string, string>;
  waitForSelector?: string;
  timeout?: number;
}

export interface ExpectedElement {
  type: string;
  selector: string;
  expectedLabel: string;
  description: string;
}

export interface TestConfig {
  timeout: number;
  retries: number;
  headless: boolean;
  viewport: { width: number; height: number };
  userAgent?: string;
  slowMo?: number;
}

export const DEFAULT_TEST_CONFIG: TestConfig = {
  timeout: 30000,
  retries: 2,
  headless: true,
  viewport: { width: 1920, height: 1080 },
  slowMo: 100,
};

export const TEST_SITES: TestSite[] = [
  // E-commerce
  {
    name: 'Amazon',
    url: 'https://www.amazon.com',
    category: 'ecommerce',
    waitForSelector: '#nav-search-submit-button',
    expectedElements: [
      {
        type: 'search',
        selector: '#nav-search-submit-button',
        expectedLabel: 'search_button',
        description: 'Main search button in header',
      },
      {
        type: 'cart',
        selector: '#nav-cart',
        expectedLabel: 'cart_button',
        description: 'Shopping cart icon',
      },
      {
        type: 'menu',
        selector: '#nav-hamburger-menu',
        expectedLabel: 'menu_button',
        description: 'Hamburger menu',
      },
    ],
    selectors: {
      searchButton: '#nav-search-submit-button',
      cartButton: '#nav-cart',
      menuButton: '#nav-hamburger-menu',
      signInButton: '#nav-link-accountList',
    },
  },
  {
    name: 'eBay',
    url: 'https://www.ebay.com',
    category: 'ecommerce',
    waitForSelector: '#gh-btn',
    expectedElements: [
      {
        type: 'search',
        selector: '#gh-btn',
        expectedLabel: 'search_button',
        description: 'Search button',
      },
      {
        type: 'cart',
        selector: '#gh-minicart-hover',
        expectedLabel: 'cart_button',
        description: 'Cart icon',
      },
    ],
    selectors: {
      searchButton: '#gh-btn',
      cartButton: '#gh-minicart-hover',
    },
  },

  // Social Media
  {
    name: 'Twitter/X',
    url: 'https://twitter.com',
    category: 'social',
    waitForSelector: 'a[href="/login"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href="/login"]',
        expectedLabel: 'login_button',
        description: 'Login button',
      },
      {
        type: 'signup',
        selector: 'a[href="/i/flow/signup"]',
        expectedLabel: 'signup_button',
        description: 'Sign up button',
      },
    ],
    selectors: {
      loginButton: 'a[href="/login"]',
      signupButton: 'a[href="/i/flow/signup"]',
    },
  },
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com',
    category: 'social',
    waitForSelector: '.nav__button-secondary',
    expectedElements: [
      {
        type: 'login',
        selector: '.nav__button-secondary',
        expectedLabel: 'login_button',
        description: 'Sign in button',
      },
      {
        type: 'signup',
        selector: '.nav__button-primary',
        expectedLabel: 'signup_button',
        description: 'Join now button',
      },
    ],
    selectors: {
      loginButton: '.nav__button-secondary',
      signupButton: '.nav__button-primary',
    },
  },

  // News & Media
  {
    name: 'CNN',
    url: 'https://www.cnn.com',
    category: 'news',
    waitForSelector: 'button[aria-label="Open Menu"]',
    expectedElements: [
      {
        type: 'menu',
        selector: 'button[aria-label="Open Menu"]',
        expectedLabel: 'menu_button',
        description: 'Menu button',
      },
      {
        type: 'search',
        selector: 'button[aria-label="Open search"]',
        expectedLabel: 'search_button',
        description: 'Search button',
      },
    ],
    selectors: {
      menuButton: 'button[aria-label="Open Menu"]',
      searchButton: 'button[aria-label="Open search"]',
    },
  },
  {
    name: 'BBC',
    url: 'https://www.bbc.com',
    category: 'news',
    waitForSelector: '#idcta-link',
    expectedElements: [
      {
        type: 'login',
        selector: '#idcta-link',
        expectedLabel: 'login_button',
        description: 'Sign in button',
      },
    ],
    selectors: {
      loginButton: '#idcta-link',
    },
  },

  // Productivity
  {
    name: 'GitHub',
    url: 'https://github.com',
    category: 'productivity',
    waitForSelector: 'a[href="/login"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href="/login"]',
        expectedLabel: 'login_button',
        description: 'Sign in button',
      },
      {
        type: 'signup',
        selector: 'a[href="/signup"]',
        expectedLabel: 'signup_button',
        description: 'Sign up button',
      },
      {
        type: 'search',
        selector: 'button[aria-label="Search or jump to…"]',
        expectedLabel: 'search_button',
        description: 'Search button',
      },
    ],
    selectors: {
      loginButton: 'a[href="/login"]',
      signupButton: 'a[href="/signup"]',
      searchButton: 'button[aria-label="Search or jump to…"]',
    },
  },
  {
    name: 'Notion',
    url: 'https://www.notion.so',
    category: 'productivity',
    waitForSelector: 'a[href="/login"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href="/login"]',
        expectedLabel: 'login_button',
        description: 'Log in button',
      },
      {
        type: 'signup',
        selector: 'a[href="/signup"]',
        expectedLabel: 'signup_button',
        description: 'Get Notion free button',
      },
    ],
    selectors: {
      loginButton: 'a[href="/login"]',
      signupButton: 'a[href="/signup"]',
    },
  },

  // Finance
  {
    name: 'PayPal',
    url: 'https://www.paypal.com',
    category: 'finance',
    waitForSelector: 'a[href*="signin"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href*="signin"]',
        expectedLabel: 'login_button',
        description: 'Log In button',
      },
      {
        type: 'signup',
        selector: 'a[href*="signup"]',
        expectedLabel: 'signup_button',
        description: 'Sign Up button',
      },
    ],
    selectors: {
      loginButton: 'a[href*="signin"]',
      signupButton: 'a[href*="signup"]',
    },
  },
  {
    name: 'Stripe',
    url: 'https://stripe.com',
    category: 'finance',
    waitForSelector: 'a[href*="login"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href*="login"]',
        expectedLabel: 'login_button',
        description: 'Sign in button',
      },
    ],
    selectors: {
      loginButton: 'a[href*="login"]',
    },
  },

  // Entertainment
  {
    name: 'YouTube',
    url: 'https://www.youtube.com',
    category: 'entertainment',
    waitForSelector: '#search-icon-legacy',
    expectedElements: [
      {
        type: 'search',
        selector: '#search-icon-legacy',
        expectedLabel: 'search_button',
        description: 'Search button',
      },
      {
        type: 'login',
        selector: 'a[aria-label="Sign in"]',
        expectedLabel: 'login_button',
        description: 'Sign in button',
      },
    ],
    selectors: {
      searchButton: '#search-icon-legacy',
      loginButton: 'a[aria-label="Sign in"]',
    },
  },
  {
    name: 'Netflix',
    url: 'https://www.netflix.com',
    category: 'entertainment',
    waitForSelector: 'a[href*="login"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href*="login"]',
        expectedLabel: 'login_button',
        description: 'Sign In button',
      },
    ],
    selectors: {
      loginButton: 'a[href*="login"]',
    },
  },

  // Travel
  {
    name: 'Airbnb',
    url: 'https://www.airbnb.com',
    category: 'travel',
    waitForSelector: 'button[aria-label*="Main navigation menu"]',
    expectedElements: [
      {
        type: 'menu',
        selector: 'button[aria-label*="Main navigation menu"]',
        expectedLabel: 'menu_button',
        description: 'Menu button',
      },
      {
        type: 'search',
        selector: 'button[data-testid="structured-search-input-search-button"]',
        expectedLabel: 'search_button',
        description: 'Search button',
      },
    ],
    selectors: {
      menuButton: 'button[aria-label*="Main navigation menu"]',
      searchButton: 'button[data-testid="structured-search-input-search-button"]',
    },
  },
  {
    name: 'Booking.com',
    url: 'https://www.booking.com',
    category: 'travel',
    waitForSelector: 'button[type="submit"]',
    expectedElements: [
      {
        type: 'search',
        selector: 'button[type="submit"]',
        expectedLabel: 'search_button',
        description: 'Search button',
      },
    ],
    selectors: {
      searchButton: 'button[type="submit"]',
    },
  },

  // Education
  {
    name: 'Coursera',
    url: 'https://www.coursera.org',
    category: 'education',
    waitForSelector: 'a[href*="login"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href*="login"]',
        expectedLabel: 'login_button',
        description: 'Log In button',
      },
      {
        type: 'signup',
        selector: 'a[href*="signup"]',
        expectedLabel: 'signup_button',
        description: 'Join for Free button',
      },
    ],
    selectors: {
      loginButton: 'a[href*="login"]',
      signupButton: 'a[href*="signup"]',
    },
  },
  {
    name: 'Khan Academy',
    url: 'https://www.khanacademy.org',
    category: 'education',
    waitForSelector: 'a[href*="login"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href*="login"]',
        expectedLabel: 'login_button',
        description: 'Log in button',
      },
      {
        type: 'signup',
        selector: 'a[href*="signup"]',
        expectedLabel: 'signup_button',
        description: 'Sign up button',
      },
    ],
    selectors: {
      loginButton: 'a[href*="login"]',
      signupButton: 'a[href*="signup"]',
    },
  },

  // Tech/SaaS
  {
    name: 'Slack',
    url: 'https://slack.com',
    category: 'saas',
    waitForSelector: 'a[href*="signin"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href*="signin"]',
        expectedLabel: 'login_button',
        description: 'Sign in button',
      },
      {
        type: 'signup',
        selector: 'a[href*="get-started"]',
        expectedLabel: 'signup_button',
        description: 'Get started button',
      },
    ],
    selectors: {
      loginButton: 'a[href*="signin"]',
      signupButton: 'a[href*="get-started"]',
    },
  },
  {
    name: 'Zoom',
    url: 'https://zoom.us',
    category: 'saas',
    waitForSelector: 'a[href*="signin"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href*="signin"]',
        expectedLabel: 'login_button',
        description: 'Sign In button',
      },
      {
        type: 'signup',
        selector: 'a[href*="signup"]',
        expectedLabel: 'signup_button',
        description: 'Sign Up Free button',
      },
    ],
    selectors: {
      loginButton: 'a[href*="signin"]',
      signupButton: 'a[href*="signup"]',
    },
  },

  // Food Delivery
  {
    name: 'DoorDash',
    url: 'https://www.doordash.com',
    category: 'food',
    waitForSelector: 'button[aria-label*="Sign In"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'button[aria-label*="Sign In"]',
        expectedLabel: 'login_button',
        description: 'Sign In button',
      },
      {
        type: 'signup',
        selector: 'button[aria-label*="Sign Up"]',
        expectedLabel: 'signup_button',
        description: 'Sign Up button',
      },
    ],
    selectors: {
      loginButton: 'button[aria-label*="Sign In"]',
      signupButton: 'button[aria-label*="Sign Up"]',
    },
  },
  {
    name: 'Uber Eats',
    url: 'https://www.ubereats.com',
    category: 'food',
    waitForSelector: 'a[href*="sign-in"]',
    expectedElements: [
      {
        type: 'login',
        selector: 'a[href*="sign-in"]',
        expectedLabel: 'login_button',
        description: 'Log in button',
      },
      {
        type: 'signup',
        selector: 'a[href*="sign-up"]',
        expectedLabel: 'signup_button',
        description: 'Sign up button',
      },
    ],
    selectors: {
      loginButton: 'a[href*="sign-in"]',
      signupButton: 'a[href*="sign-up"]',
    },
  },
];

export const TEST_CATEGORIES = [
  'ecommerce',
  'social',
  'news',
  'productivity',
  'finance',
  'entertainment',
  'travel',
  'education',
  'saas',
  'food',
] as const;

export type TestCategory = typeof TEST_CATEGORIES[number];

export function getSitesByCategory(category: TestCategory): TestSite[] {
  return TEST_SITES.filter(site => site.category === category);
}

export function getSiteByName(name: string): TestSite | undefined {
  return TEST_SITES.find(site => site.name.toLowerCase() === name.toLowerCase());
}

export function getAllCategories(): TestCategory[] {
  return [...TEST_CATEGORIES];
}

export function getTotalTestCount(): number {
  return TEST_SITES.reduce((sum, site) => sum + site.expectedElements.length, 0);
}
