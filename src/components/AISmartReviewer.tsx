import React, { useState, useEffect, useRef } from 'react';
import { DesignInput, CalculationResult } from '../types';
import { Sparkles, Send, Loader2, BookOpen, ShieldAlert, Zap, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface ReviewerProps {
  input: DesignInput;
  result: CalculationResult;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AISmartReviewer({ input, result }: ReviewerProps) {
  const [activeTab, setActiveTab] = useState<'review' | 'chat'>('review');
  const [review, setReview] = useState<string>('');
  const [isReviewLoading, setIsReviewLoading] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string>('');

  // Chat States
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hello! I am your AI Structural Engineering Advisor. I have loaded your designed beam/column specifications and shear calculation results. Ask me any questions about Indian Standards, IRS Concrete Bridge Code, or IRC:112 variable angle truss mechanics!"
    }
  ]);
  const [chatInput, setChatInput] = useState<string>('');
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load or trigger AI Review when input/result changes
  const fetchAIReview = async () => {
    setIsReviewLoading(true);
    setReviewError('');
    try {
      const res = await fetch('/api/ai/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, result })
      });
      const data = await res.json();
      if (res.ok) {
        setReview(data.review);
      } else {
        setReviewError(data.error || 'Failed to generate AI review. Please check server configuration.');
      }
    } catch (err) {
      setReviewError('Failed to communicate with AI review service.');
    } finally {
      setIsReviewLoading(false);
    }
  };

  useEffect(() => {
    fetchAIReview();
  }, [input.memberType, input.codeStandard, input.b, input.D, input.Vu, input.Pu, result.finalSpacing, result.passed]);

  // Scroll to bottom on new chat message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isChatLoading]);

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || chatInput;
    if (!textToSend.trim() || isChatLoading) return;

    const newMessages = [...messages, { role: 'user' as const, content: textToSend }];
    setMessages(newMessages);
    if (!customPrompt) setChatInput('');
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          input,
          result
        })
      });
      const data = await res.json();
      if (res.ok) {
        setMessages([...newMessages, { role: 'assistant', content: data.message }]);
      } else {
        setMessages([...newMessages, { role: 'assistant', content: `⚠️ Error: ${data.error || 'Failed to fetch response'}` }]);
      }
    } catch (err) {
      setMessages([...newMessages, { role: 'assistant', content: "⚠️ Error: Connection failed. Could not communicate with server." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const quickQuestions = [
    { text: "Explain IRC:112 variable angle truss method", label: "IRC:112 Strut Angle" },
    { text: "Why is there a limit on concrete max shear capacity?", label: "Max Concrete Shear" },
    { text: "How does axial compression enhance concrete shear?", label: "Axial Stress Impact" },
    { text: "What are the spacing rules for seismic zone ductile detailing?", label: "Ductile Detailing" }
  ];

  return (
    <div className="bento-card flex flex-col h-[650px]" id="ai-smart-reviewer-panel">
      
      {/* Header Tabs */}
      <div className="flex justify-between items-center px-6 py-4 border-b border-slate-800/60 shrink-0">
        <div className="flex items-center gap-2">
          <div className="bg-sky-500/10 p-1.5 rounded-lg text-sky-400">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 font-display">AI Code & Detailing Advisor</h3>
            <p className="text-[10px] text-slate-400 font-mono">Powered by Gemini AI Expert</p>
          </div>
        </div>
        
        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('review')}
            className={`px-3 py-1.5 rounded-md font-bold transition ${
              activeTab === 'review'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Design Review
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 rounded-md font-bold transition ${
              activeTab === 'chat'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Interactive Chat
          </button>
        </div>
      </div>

      {/* Main Panel Content Area */}
      <div className="flex-1 overflow-y-auto p-6 bg-slate-950/20">
        
        {activeTab === 'review' ? (
          <div className="h-full">
            {isReviewLoading ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 space-y-4">
                <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
                <div>
                  <h4 className="font-medium text-slate-200">Analyzing Structural Design...</h4>
                  <p className="text-xs text-slate-500 max-w-sm mt-1 font-mono">
                    Verifying detailing checks, checking potential steel congestion, and cross-referencing code clauses.
                  </p>
                </div>
              </div>
            ) : reviewError ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 border border-dashed border-slate-850 rounded-xl bg-slate-950/50">
                <ShieldAlert className="w-10 h-10 text-rose-500 mb-3" />
                <h4 className="font-medium text-slate-300">Design Review Unavailable</h4>
                <p className="text-xs text-slate-500 max-w-md mt-1">{reviewError}</p>
                <button
                  onClick={fetchAIReview}
                  className="mt-4 text-xs font-semibold text-sky-400 hover:text-sky-300 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry Review
                </button>
              </div>
            ) : (
              <div className="prose prose-invert prose-sm max-w-none text-slate-300 space-y-4">
                {/* Custom styling wrapper for ReactMarkdown */}
                <div className="markdown-body text-slate-300 text-sm leading-relaxed prose-headings:text-slate-100 prose-h3:text-base prose-h3:font-semibold prose-strong:text-amber-400">
                  <ReactMarkdown>{review}</ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* CHAT MODULE */
          <div className="flex flex-col h-full">
            
            {/* Quick Prompts */}
            <div className="flex flex-wrap gap-2 mb-4 shrink-0">
              {quickQuestions.map((qq, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(qq.text)}
                  disabled={isChatLoading}
                  className="text-[10px] font-medium bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 px-2.5 py-1.5 rounded-lg transition text-left active:scale-95 disabled:opacity-50"
                >
                  <div className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-sky-400 shrink-0" />
                    <span>{qq.label}</span>
                  </div>
                </button>
              ))}
            </div>
            
            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 border border-slate-800/40 rounded-xl bg-slate-950/40 p-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-sky-500 text-slate-950 font-semibold rounded-br-none'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 rounded-bl-none'
                    }`}
                  >
                    <div className="markdown-body">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ))}
              
              {isChatLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-900 border border-slate-800 text-slate-400 rounded-2xl rounded-bl-none px-4 py-2.5 text-xs flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 text-sky-400 animate-spin" />
                    <span>AI Advisor is drafting response...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex gap-2 shrink-0"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about M50 shear stress, spacing limits, or d/4 checks..."
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-sky-400 rounded-xl px-4 py-3 text-xs text-slate-200 outline-none transition"
                disabled={isChatLoading}
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || isChatLoading}
                className="bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 text-slate-950 p-3.5 rounded-xl transition disabled:opacity-50 active:scale-95 flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
            
          </div>
        )}
        
      </div>
    </div>
  );
}
