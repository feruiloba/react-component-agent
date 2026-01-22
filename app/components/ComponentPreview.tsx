'use client';

import { useState, useEffect } from 'react';
import { SandpackProvider, SandpackPreview } from '@codesandbox/sandpack-react';
import LocaleSelector from './LocaleSelector';
import { LocalizationEntry } from '../lib/database';

interface ComponentPreviewProps {
  componentCode: string;
  translations?: LocalizationEntry[];
}

export default function ComponentPreview({ componentCode, translations = [] }: ComponentPreviewProps) {
  const [processedCode, setProcessedCode] = useState<string>('');
  const [currentLocale, setCurrentLocale] = useState<string>('en');

  useEffect(() => {
    if (!componentCode.trim()) {
      setProcessedCode('');
      return;
    }

    // Process the component code for Sandpack
    let code = componentCode.trim();
    
    if (code) {
      // Ensure React import is present
      if (!code.includes('import React') && !code.includes('import * as React')) {
        code = `import React from 'react';\n${code}`;
      }
      
      // Simple hook detection and import fixing
      const needsHooks = [];
      if (code.includes('useState') && !code.includes('{ useState')) {
        needsHooks.push('useState');
      }
      if (code.includes('useEffect') && !code.includes('{ useEffect')) {
        needsHooks.push('useEffect');
      }
      
      if (needsHooks.length > 0) {
        code = code.replace(
          'import React from \'react\';', 
          `import React, { ${needsHooks.join(', ')} } from 'react';`
        );
      }

    }
    
    setProcessedCode(code);
  }, [componentCode]);

  // Show a test component when no code is provided
  const displayCode = processedCode || `import React from 'react';

export default function EmptyState() {
  return (
    <div style={{ 
      padding: '40px', 
      textAlign: 'center', 
      color: '#666',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <div style={{ 
        width: '64px', 
        height: '64px', 
        margin: '0 auto 16px', 
        backgroundColor: '#f3f4f6', 
        borderRadius: '8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="16,18 22,12 16,6"></polyline>
          <polyline points="8,6 2,12 8,18"></polyline>
        </svg>
      </div>
      <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '600' }}>
        Preview Ready
      </h3>
      <p style={{ margin: '0', fontSize: '14px' }}>
        Your component will appear here when generated
      </p>
    </div>
  );
}`;

  // Generate the translations helper file
  const translationsCode = `
let currentLocale = '${currentLocale}';

const translations = ${JSON.stringify(
    translations.reduce((acc, entry) => {
      acc[entry.key] = {
        en: entry.en,
        es: entry.es,
        fr: entry.fr,
        de: entry.de,
        ja: entry.ja,
        zh: entry.zh
      };
      return acc;
    }, {} as Record<string, Record<string, string>>)
  )};

export function t(key) {
  return translations[key]?.[currentLocale] || translations[key]?.en || key;
}

export function setLocale(locale) {
  currentLocale = locale;
}

// Listen for locale changes from parent
if (typeof window !== 'undefined') {
  window.addEventListener('message', (event) => {
    if (event.data?.type === 'LOCALE_CHANGE') {
      currentLocale = event.data.locale;
    }
  });
}
`;

  // Create a simple App component that renders the user's component
  const appCode = `import React from 'react';
import Component from './Component';
import { t } from './translations';

export default function App() {
  const demoProps = {
    items: [
      { label: 'Home', href: '#home' },
      { label: 'About', href: '#about' },
      { label: 'Services', href: '#services' },
      { label: 'Contact', href: '#contact' }
    ],
    products: [
      { name: 'Product 1', price: '$29.99', description: 'A great product' },
      { name: 'Product 2', price: '$49.99', description: 'An amazing product' },
      { name: 'Product 3', price: '$19.99', description: 'A wonderful product' }
    ],
    users: [
      { name: 'John Doe', email: 'john@example.com', role: 'Admin' },
      { name: 'Jane Smith', email: 'jane@example.com', role: 'User' },
      { name: 'Bob Wilson', email: 'bob@example.com', role: 'Editor' }
    ],
    children: 'Click me',
    onClick: () => console.log('Button clicked!'),
    title: 'Demo Title',
    description: 'This is a demo description.',
    placeholder: 'Enter text here...',
    text: 'Demo text',
    name: 'Demo Name',
    value: 'Demo Value',
    locale: '${currentLocale}',
    t: t
  };

  try {
    return (
      <div style={{ padding: '20px', fontFamily: 'system-ui, sans-serif' }}>
        <Component {...demoProps} />
      </div>
    );
  } catch (error) {
    return (
      <div style={{ padding: '20px', color: 'red' }}>
        <h3>Component Error</h3>
        <pre>{error.toString()}</pre>
      </div>
    );
  }
}`;

  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-gray-200 dark:border-gray-700 p-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Live Preview</h2>
          <LocaleSelector 
            currentLocale={currentLocale}
            onLocaleChange={setCurrentLocale}
          />
        </div>
      </div>
      
      <div className="flex-1 min-h-0" style={{ height: '100%', width: '100%' }}>
        <SandpackProvider
          key={`${displayCode}-${translationsCode}`}
          template="react"
          theme="light"
          files={{
            '/App.js': appCode,
            '/Component.js': displayCode,
            '/translations.js': translationsCode,
            '/styles.css': `
              @tailwind base;
              @tailwind components;
              @tailwind utilities;
            `,
            'postcss.config.js': `
              module.exports = {
                plugins: {
                  tailwindcss: {},
                  autoprefixer: {},
                },
              }
            `,
            'tailwind.config.js': `
              module.exports = {
                content: [
                  './pages/**/*.{js,ts,jsx,tsx}',
                  './components/**/*.{js,ts,jsx,tsx}',
                ],
                theme: {
                  extend: {},
                },
                plugins: [],
              }
            `,
          }}
          style={{
            height: '100%',
            width: '100%',
            border: 'none',
            borderRadius: '0'
          }}
          options={{
            autorun: true,
            externalResources: ['https://cdn.tailwindcss.com'],
          }}
        >
          <SandpackPreview
            style={{ 
              height: '100%', 
              width: '100%',
              border: 'none',
              borderRadius: '0'
            }}
            showOpenInCodeSandbox={false}
            showRefreshButton={true}
            actionsChildren={null}
          />
        </SandpackProvider>
      </div>
    </div>
  );
} 