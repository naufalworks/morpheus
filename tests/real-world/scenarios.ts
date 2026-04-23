/**
 * Real-World Test Scenarios
 * Defines test cases for production websites
 */

export interface ElementTest {
  selector: string;
  expectedLabel: string;
  expectedConfidence: number;
  context: string;
}

export interface TestScenario {
  website: string;
  name: string;
  elements: ElementTest[];
  setup?: () => Promise<void>;
}

export const scenarios: TestScenario[] = [
  {
    name: 'GitHub - React App',
    website: 'https://github.com',
    elements: [
      {
        selector: 'a[href="/login"]',
        expectedLabel: 'login',
        expectedConfidence: 0.85,
        context: 'Top-right login link in header'
      },
      {
        selector: 'a[href="/signup"]',
        expectedLabel: 'signup',
        expectedConfidence: 0.85,
        context: 'Signup link in header'
      },
      {
        selector: 'input[name="q"][placeholder*="Search"]',
        expectedLabel: 'search',
        expectedConfidence: 0.80,
        context: 'Global search bar in header'
      },
      {
        selector: 'button[type="submit"]',
        expectedLabel: 'submit',
        expectedConfidence: 0.80,
        context: 'Form submit button'
      }
    ]
  },
  {
    name: 'Stack Overflow - Vanilla JS',
    website: 'https://stackoverflow.com',
    elements: [
      {
        selector: 'a.s-btn.s-btn__primary[href*="questions/ask"]',
        expectedLabel: 'submit',
        expectedConfidence: 0.80,
        context: 'Blue "Ask Question" CTA'
      },
      {
        selector: 'input[name="q"]',
        expectedLabel: 'search',
        expectedConfidence: 0.85,
        context: 'Search input in header'
      },
      {
        selector: 'a[href="/users/login"]',
        expectedLabel: 'login',
        expectedConfidence: 0.85,
        context: 'Login link'
      }
    ]
  },
  {
    name: 'Reddit - React App',
    website: 'https://reddit.com',
    elements: [
      {
        selector: 'a[href*="login"]',
        expectedLabel: 'login',
        expectedConfidence: 0.85,
        context: 'Login button in header'
      },
      {
        selector: 'a[href*="register"]',
        expectedLabel: 'signup',
        expectedConfidence: 0.85,
        context: 'Sign up button'
      },
      {
        selector: 'input[placeholder*="Search"]',
        expectedLabel: 'search',
        expectedConfidence: 0.80,
        context: 'Search bar'
      }
    ]
  },
  {
    name: 'Tailwind CSS - Vue',
    website: 'https://tailwindcss.com',
    elements: [
      {
        selector: 'input[type="search"]',
        expectedLabel: 'search',
        expectedConfidence: 0.85,
        context: 'Documentation search'
      },
      {
        selector: 'a[href*="docs"]',
        expectedLabel: 'menu',
        expectedConfidence: 0.75,
        context: 'Documentation navigation link'
      }
    ]
  },
  {
    name: 'Bootstrap - Documentation',
    website: 'https://getbootstrap.com',
    elements: [
      {
        selector: 'input[type="search"]',
        expectedLabel: 'search',
        expectedConfidence: 0.85,
        context: 'Search input'
      },
      {
        selector: 'button.btn.btn-primary',
        expectedLabel: 'submit',
        expectedConfidence: 0.75,
        context: 'Primary button example'
      }
    ]
  }
];
