'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useEffect, useRef } from 'react';
import ComponentPreview from './ComponentPreview';
import { ComponentDB, LocalizationDB, SavedComponent, LocalizationEntry } from '../lib/database';

interface EditorProps {
  loadedComponent?: SavedComponent | null;
}

export default function Editor({ loadedComponent }: EditorProps) {
  const [input, setInput] = useState('');
  const { messages, sendMessage, setMessages } = useChat();
  // Initialize state from loadedComponent if provided (for when component mounts with data)
  const [currentComponent, setCurrentComponent] = useState<string>(() => loadedComponent?.code || '');
  const [componentName, setComponentName] = useState(() => loadedComponent?.name || '');
  const [currentComponentId, setCurrentComponentId] = useState<string | null>(() => loadedComponent?.id || null);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [lastPrompt, setLastPrompt] = useState(() => loadedComponent?.prompt || '');
  const [translations, setTranslations] = useState<LocalizationEntry[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const db = ComponentDB.getInstance();
  const localizationDb = LocalizationDB.getInstance();

  // Fetch localization data on mount
  useEffect(() => {
    const fetchTranslations = async () => {
      try {
        const data = await localizationDb.getAll();
        setTranslations(data);
      } catch (error) {
        console.error('Failed to fetch translations:', error);
      }
    };
    fetchTranslations();
  }, []);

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

  // Format translations for the AI
  const formatTranslationsForAI = () => {
    if (translations.length === 0) return '';

    const formatted = translations.reduce((acc, entry) => {
      acc[entry.key] = {
        en: entry.en,
        es: entry.es,
        fr: entry.fr,
        de: entry.de,
        ja: entry.ja,
        zh: entry.zh
      };
      return acc;
    }, {} as Record<string, Record<string, string>>);

    return `\n\nAVAILABLE TRANSLATIONS (use these for all text content):\n\`\`\`json\n${JSON.stringify(formatted, null, 2)}\n\`\`\`\n\nUse the t() helper pattern shown in the system prompt to access these translations.`;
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
    } catch (error) {
      console.error('Failed to update component:', error);
    }
  };

  const handleSaveAsNew = async () => {
    setCurrentComponentId(null);
    await handleSave();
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
      <div className="w-1/2 flex flex-col relative">
        {/* Scrollable Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 pb-32">
          <div className="max-w-2xl mx-auto">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                React Component Creator
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Describe the React component you want to create, and I&apos;ll build it for you with a live preview. (Beta - may take a tries to get a successful preview.)
              </p>
            </div>
            
            {messages.length === 0 && (
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6 mb-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Try these examples:</h3>
                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                  <div>• &quot;Create a modern button component with hover effects&quot;</div>
                  <div>• &quot;Build a user profile card with avatar and social links&quot;</div>
                  <div>• &quot;Make a responsive navigation menu&quot;</div>
                  <div>• &quot;Design a pricing card component&quot;</div>
                </div>
              </div>
            )}
            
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
        
        {/* Fixed Chat Input */}
        <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-6">
          <div className="max-w-2xl mx-auto">
            <form onSubmit={handleSubmit}>
              <div className="relative flex items-end bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-200">
                <textarea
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
          <ComponentPreview componentCode={currentComponent} />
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