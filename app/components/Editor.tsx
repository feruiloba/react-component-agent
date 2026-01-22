'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useEffect, useRef } from 'react';
import ComponentPreview from './ComponentPreview';
import { ComponentDB, LocalizationDB, SavedComponent, LocalizationEntry } from '../lib/database';

interface EditorProps {
  loadedComponent?: SavedComponent | null;
  isActive?: boolean;
}

export default function Editor({ loadedComponent, isActive = true }: EditorProps) {
  const [input, setInput] = useState('');
  const { messages, sendMessage, setMessages } = useChat();
  // Initialize state from loadedComponent if provided (for when component mounts with data)
  const [currentComponent, setCurrentComponent] = useState<string>(() => loadedComponent?.code || '');
  const [componentName, setComponentName] = useState(() => loadedComponent?.name || '');
  const [currentComponentId, setCurrentComponentId] = useState<string | null>(() => loadedComponent?.id || null);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [lastPrompt, setLastPrompt] = useState(() => loadedComponent?.prompt || '');
  const [translations, setTranslations] = useState<LocalizationEntry[]>([]);
  const [translationsLoaded, setTranslationsLoaded] = useState(false);
  const [savedComponents, setSavedComponents] = useState<SavedComponent[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const db = ComponentDB.getInstance();
  const localizationDb = LocalizationDB.getInstance();

  // Component ideas that use localization
  const componentIdeas = [
    { label: 'Contact Form', prompt: 'Create a contact form with name, email, and message fields. Use the t() helper with the translation keys from the AVAILABLE TRANSLATIONS to display localized text (e.g., t("form.email") returns the translated value, not the key itself).' },
    { label: 'Navigation Bar', prompt: 'Create a responsive navigation bar with a logo placeholder and menu items. Use the t() helper with translation keys to display localized menu labels.' },
    { label: 'Hero Section', prompt: 'Create a hero section with a welcome title, description, and call-to-action button. Use the t() helper with translation keys to display the localized text values.' },
    { label: 'Footer', prompt: 'Create a footer with copyright text, navigation links, and social media placeholders. Use the t() helper with translation keys for localized text.' },
    { label: 'Login Form', prompt: 'Create a login form with email, password fields, and a submit button. Use the t() helper with translation keys to show localized labels and button text.' },
    { label: 'Alert Banner', prompt: 'Create a dismissible alert/notification banner component. Use the t() helper with translation keys for the localized message and close button text.' },
  ];

  // Fetch data on mount and when becoming active
  const prevIsActive = useRef(false);
  useEffect(() => {
    const shouldFetch = !translationsLoaded || (isActive && !prevIsActive.current);
    prevIsActive.current = isActive;

    if (!shouldFetch) return;

    const fetchData = async () => {
      try {
        const [translationsData, componentsData] = await Promise.all([
          localizationDb.getAll(),
          db.getAll()
        ]);
        setTranslations(translationsData);
        setSavedComponents(componentsData);
        setTranslationsLoaded(true);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      }
    };
    fetchData();
  }, [isActive, translationsLoaded]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Also handle loadedComponent changes after mount (e.g., loading a different component)
  useEffect(() => {
    if (loadedComponent) {
      setCurrentComponent(loadedComponent.code || '');
      setComponentName(loadedComponent.name || '');
      setCurrentComponentId(loadedComponent.id || null);
      setLastPrompt(loadedComponent.prompt || '');
      // Clear chat history when loading a new component
      setMessages([]);
    }
  }, [loadedComponent, setMessages]);

  // Format translations for the AI (only send keys and English values to save tokens)
  const formatTranslationsForAI = () => {
    if (translations.length === 0) return '';

    const formatted = translations.reduce((acc, entry) => {
      acc[entry.key] = entry.en;
      return acc;
    }, {} as Record<string, string>);

    return `\n\nAVAILABLE TRANSLATION KEYS (use with t() from './translations'):\n\`\`\`json\n${JSON.stringify(formatted, null, 2)}\n\`\`\``;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      setLastPrompt(input);
      // Include current component as context only if chat is empty (e.g., component was just loaded)
      const needsContext = currentComponent && messages.length === 0;
      const translationsContext = formatTranslationsForAI();

      let messageText = input;
      if (needsContext) {
        messageText = `Here is my current component:\n\n\`\`\`jsx\n${currentComponent}\n\`\`\`\n\nUser request: ${input}`;
      }
      messageText += translationsContext;

      sendMessage({
        text: messageText
      });
      setInput('');
    }
  };

  const generateId = () => Date.now().toString() + Math.random().toString(36).substring(2, 11);

  const refreshSavedComponents = async () => {
    try {
      const componentsData = await db.getAll();
      setSavedComponents(componentsData);
    } catch (error) {
      console.error('Failed to refresh saved components:', error);
    }
  };

  const handleSave = async () => {
    if (!componentName.trim()) return;

    try {
      await db.create({
        id: generateId(),
        name: componentName.trim(),
        code: currentComponent,
        prompt: lastPrompt
      });
      setShowSaveDialog(false);
      setCurrentComponentId(null);
      await refreshSavedComponents();
    } catch (error) {
      console.error('Failed to save component:', error);
    }
  };

  const handleUpdate = async () => {
    if (!currentComponentId || !componentName.trim()) return;

    try {
      await db.update(currentComponentId, {
        name: componentName.trim(),
        code: currentComponent,
        prompt: lastPrompt
      });
      setShowSaveDialog(false);
      await refreshSavedComponents();
    } catch (error) {
      console.error('Failed to update component:', error);
    }
  };

  const handleSaveAsNew = async () => {
    setCurrentComponentId(null);
    await handleSave();
  };

  const handleUseIdea = (prompt: string) => {
    setInput(prompt);
    // Resize textarea to fit content after state update
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 128) + 'px';
        textareaRef.current.focus();
      }
    }, 0);
  };

  const handleQuickLoad = (component: SavedComponent) => {
    setCurrentComponent(component.code || '');
    setComponentName(component.name || '');
    setCurrentComponentId(component.id || null);
    setLastPrompt(component.prompt || '');
    setMessages([]);
  };

  const handleStartOver = () => {
    setMessages([]);
    setCurrentComponent('');
    setComponentName('');
    setCurrentComponentId(null);
    setLastPrompt('');
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  // Extract React component code from AI responses
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.role === 'assistant') {
      const text = lastMessage.parts.find(part => part.type === 'text')?.text || '';

      // Look for React component code in code blocks - more flexible regex
      // Handles: ```tsx\n...\n```, ```jsx...\n```, ```\n...```, etc.
      const codeBlockRegex = /```(?:tsx?|jsx?|react|javascript|typescript)?\s*\n?([\s\S]*?)```/g;
      const matches = [...text.matchAll(codeBlockRegex)];

      if (matches.length > 0) {
        // Find the best match - prefer code with React component patterns
        let bestMatch = '';
        for (const match of matches) {
          const code = match[1].trim();
          // Prioritize code that looks like a React component
          if (code.includes('export default') && (code.includes('return') || code.includes('=>'))) {
            bestMatch = code;
            break;
          }
          // Fall back to any code with React patterns
          if (!bestMatch && (code.includes('function') || code.includes('const')) && code.includes('return')) {
            bestMatch = code;
          }
        }

        // If no good match found, use the last code block
        if (!bestMatch && matches.length > 0) {
          bestMatch = matches[matches.length - 1][1].trim();
        }

        if (bestMatch) {
          setCurrentComponent(bestMatch);
        }
      }
    }
  }, [messages]);

  return (
    <div className="flex h-full">
      {/* Chat Section */}
      <div className="w-1/2 flex flex-col">
        {/* Scrollable Messages Area */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-2xl mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                React Component Creator
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Describe the React component you want to create, and I&apos;ll build it for you with a live preview. (Beta - may take a tries to get a successful preview.)
              </p>
            </div>
            
            {messages.map(message => (
              <div key={message.id} className="mb-6">
                <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-3xl rounded-lg px-4 py-3 ${
                    message.role === 'user'
                      ? 'bg-blue-500 text-white ml-12'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white mr-12'
                  }`}>
                    <div className="text-sm font-medium mb-1">
                      {message.role === 'user' ? 'You' : 'AI Assistant'}
                    </div>
                    {message.parts.map((part, i) => {
                      switch (part.type) {
                        case 'text':
                          return (
                            <div key={`${message.id}-${i}`} className="whitespace-pre-wrap">
                              {part.text}
                            </div>
                          );
                      }
                    })}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>
        
        {/* Chat Input */}
        <div className="flex-shrink-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="max-w-2xl mx-auto">
            {/* Quick Actions Panel */}
            <div className="mb-3 flex gap-4 items-start">
              {/* Component Ideas */}
              <div className="flex-1">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Quick Ideas</div>
                <div className="flex flex-wrap gap-1.5">
                  {componentIdeas.map((idea) => (
                    <button
                      key={idea.label}
                      onClick={() => handleUseIdea(idea.prompt)}
                      className="px-2 py-1 text-xs bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 rounded-md hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors cursor-pointer"
                    >
                      {idea.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Saved Components */}
              {savedComponents.length > 0 && (
                <div className="flex-1">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">Saved Components</div>
                  <div className="flex flex-wrap gap-1.5">
                    {savedComponents.slice(0, 6).map((component) => (
                      <button
                        key={component.id}
                        onClick={() => handleQuickLoad(component)}
                        className="px-2 py-1 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors cursor-pointer truncate max-w-[120px]"
                        title={component.name}
                      >
                        {component.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Start Over */}
              {(messages.length > 0 || currentComponent) && (
                <button
                  onClick={handleStartOver}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  title="Clear chat and preview"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Start Over
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit}>
              <div className="relative flex items-end bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-200">
                <textarea
                  ref={textareaRef}
                  className="flex-1 px-6 py-4 bg-transparent text-lg placeholder-zinc-500 dark:placeholder-zinc-400 focus:outline-none resize-none min-h-[56px] max-h-32 overflow-y-auto"
                  value={input}
                  placeholder="Describe the React component you want to create..."
                  onChange={e => setInput(e.currentTarget.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  rows={1}
                  style={{
                    height: 'auto',
                    minHeight: '56px',
                  }}
                  onInput={e => {
                    const target = e.target as HTMLTextAreaElement;
                    target.style.height = 'auto';
                    target.style.height = Math.min(target.scrollHeight, 128) + 'px';
                  }}
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="mr-2 mb-2 p-3 bg-blue-500 hover:bg-blue-600 disabled:bg-zinc-300 dark:disabled:bg-zinc-600 text-white rounded-xl transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m22 2-7 20-4-9-9-4Z"/>
                    <path d="M22 2 11 13"/>
                  </svg>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Preview Section */}
      <div className="w-1/2 border-l border-gray-200 dark:border-gray-700 flex flex-col">
        {/* Preview Header with Save Button */}
        {currentComponent && (
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Component Preview
            </span>
            <button
              onClick={() => setShowSaveDialog(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              Save Component
            </button>
          </div>
        )}
        <div className="flex-1">
          <ComponentPreview componentCode={currentComponent} translations={translations} />
        </div>
      </div>

      {/* Save Dialog Modal */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {currentComponentId ? 'Update Component' : 'Save Component'}
            </h2>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Component Name
              </label>
              <input
                type="text"
                value={componentName}
                onChange={(e) => setComponentName(e.target.value)}
                placeholder="e.g., Modern Button, Profile Card..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowSaveDialog(false);
                  if (!currentComponentId) setComponentName('');
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              {currentComponentId ? (
                <>
                  <button
                    onClick={handleSaveAsNew}
                    disabled={!componentName.trim()}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-400 cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    Save as New
                  </button>
                  <button
                    onClick={handleUpdate}
                    disabled={!componentName.trim()}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    Update
                  </button>
                </>
              ) : (
                <button
                  onClick={handleSave}
                  disabled={!componentName.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  Save
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}