"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { X, Send, User, Mail, Phone, Loader2, AlertCircle } from "lucide-react";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const SUMMARY_SYNCED_SIG_KEY = "eevs_chatbot_synced_signature";

function getConversationSignature(conversation: ChatMessage[]): string {
  const lastMsg = conversation[conversation.length - 1];
  return `${conversation.length}:${lastMsg?.id ?? ""}:${lastMsg?.content.length ?? 0}`;
}

function buildCompactSummaryPayload(token: string, conversation: ChatMessage[]): string {
  const compactMessages = conversation.slice(-16).map((m) => ({
    role: m.role,
    content: m.content.trim().slice(0, 1200),
  }));
  return JSON.stringify({ leadToken: token, messages: compactMessages });
}

function createWelcomeMessage(name?: string | null): ChatMessage {
  const firstName = name?.trim().split(/\s+/)[0] || "there";
  return {
    id: `welcome-${Date.now()}`,
    role: "assistant",
    content: `Hi ${firstName}! 👋 Welcome to Everest Education & Visa Services. How can I help you today — study abroad, visas, or tax returns?`,
  };
}

function formatMessageContent(text: string): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const cleanLine = line
      .replace(/^#{1,6}\s+/, "")
      .replace(/^\s*[-*]\s+/, "• ");

    const parts: React.ReactNode[] = [];
    const boldRegex = /\*\*([^*]+)\*\*/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let partIdx = 0;

    while ((match = boldRegex.exec(cleanLine)) !== null) {
      if (match.index > lastIndex) {
        parts.push(cleanLine.slice(lastIndex, match.index).replace(/\*/g, ""));
      }
      parts.push(
        <strong key={`${lineIdx}-b-${partIdx++}`} className="font-semibold">
          {match[1]}
        </strong>
      );
      lastIndex = boldRegex.lastIndex;
    }

    if (lastIndex < cleanLine.length) {
      parts.push(cleanLine.slice(lastIndex).replace(/\*/g, ""));
    }

    return (
      <React.Fragment key={`line-${lineIdx}`}>
        {parts}
        {lineIdx < lines.length - 1 ? "\n" : null}
      </React.Fragment>
    );
  });
}

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLeadCaptured, setIsLeadCaptured] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const [leadForm, setLeadForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isShifted, setIsShifted] = useState(false);
  const chatAbortRef = useRef<AbortController | null>(null);
  const leadTokenRef = useRef<string | null>(null);
  const latestMessagesRef = useRef<ChatMessage[]>([]);
  const confirmedSyncedSignatureRef = useRef<string>("");
  const inFlightSignatureRef = useRef<string>("");
  const summaryTimerRef = useRef<number | null>(null);

  const syncSummary = async (
    conversation: ChatMessage[],
    options: { unload?: boolean } = {}
  ) => {
    const token = leadTokenRef.current;
    if (!token || !conversation.some((m) => m.role === "user")) return;

    const signature = getConversationSignature(conversation);
    if (
      signature === confirmedSyncedSignatureRef.current ||
      signature === inFlightSignatureRef.current
    ) {
      return;
    }

    const payload = buildCompactSummaryPayload(token, conversation);
    inFlightSignatureRef.current = signature;

    try {
      const res = await fetch(`/api/chatbot-summary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        // Keep payload <= ~20KB (well under 64KB limit) so requests survive tab close/navigation
        keepalive: true,
      });

      if (res.status === 401) {
        leadTokenRef.current = null;
        confirmedSyncedSignatureRef.current = "";
        localStorage.removeItem("eevs_chatbot_lead_token");
        localStorage.removeItem(SUMMARY_SYNCED_SIG_KEY);
      } else if (res.ok) {
        confirmedSyncedSignatureRef.current = signature;
        try {
          localStorage.setItem(SUMMARY_SYNCED_SIG_KEY, signature);
        } catch {
          // Ignore storage quota errors
        }
      }
    } catch {
      if (options.unload && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        try {
          navigator.sendBeacon(
            `/api/chatbot-summary`,
            new Blob([payload], { type: "application/json" })
          );
        } catch {
          // Non-fatal
        }
      }
    } finally {
      if (inFlightSignatureRef.current === signature) {
        inFlightSignatureRef.current = "";
      }
    }
  };

  const scheduleSummarySync = (conversation: ChatMessage[], delayMs = 1500) => {
    if (!leadTokenRef.current || !conversation.some((m) => m.role === "user")) return;
    if (summaryTimerRef.current !== null) {
      window.clearTimeout(summaryTimerRef.current);
    }
    summaryTimerRef.current = window.setTimeout(() => {
      summaryTimerRef.current = null;
      void syncSummary(conversation);
    }, delayMs);
  };

  const flushPendingSummary = (unload = false) => {
    if (summaryTimerRef.current !== null) {
      window.clearTimeout(summaryTimerRef.current);
      summaryTimerRef.current = null;
    }
    void syncSummary(latestMessagesRef.current, { unload });
  };

  const flushRef = useRef(flushPendingSummary);
  flushRef.current = flushPendingSummary;

  useEffect(() => {
    const handleQuickActionsToggle = (e: Event) => {
      setIsShifted((e as CustomEvent).detail);
    };
    const handlePageHide = () => {
      flushRef.current(true);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushRef.current(true);
      }
    };

    window.addEventListener("quick-actions-toggled", handleQuickActionsToggle);
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("quick-actions-toggled", handleQuickActionsToggle);
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (summaryTimerRef.current !== null) {
        window.clearTimeout(summaryTimerRef.current);
      }
      chatAbortRef.current?.abort();
    };
  }, []);

  // Load persisted state on mount (to avoid hydration mismatch)
  useEffect(() => {
    setIsMounted(true);
    const captured = localStorage.getItem("eevs_chatbot_lead_captured") === "true";
    if (captured) {
      setIsLeadCaptured(true);
    }
    const savedLeadToken = localStorage.getItem("eevs_chatbot_lead_token");
    if (savedLeadToken) {
      leadTokenRef.current = savedLeadToken;
    }
    const savedSyncedSig = localStorage.getItem(SUMMARY_SYNCED_SIG_KEY);
    if (savedSyncedSig) {
      confirmedSyncedSignatureRef.current = savedSyncedSig;
    }

    try {
      const savedName = localStorage.getItem("eevs_chatbot_visitor_name");
      const savedMessages = localStorage.getItem("eevs_chatbot_messages");
      if (savedMessages) {
        const parsed = JSON.parse(savedMessages);
        if (Array.isArray(parsed)) {
          const validMessages = parsed.filter(
            (m): m is ChatMessage =>
              Boolean(m) &&
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string" &&
              m.content.trim().length > 0
          );
          if (validMessages.length > 0) {
            latestMessagesRef.current = validMessages;
            setMessages(validMessages);
            return;
          }
        }
      }

      if (captured) {
        const welcome = [createWelcomeMessage(savedName)];
        latestMessagesRef.current = welcome;
        setMessages(welcome);
      }
    } catch {
      console.error("Failed to load chat history");
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const sendConversation = async (conversation: ChatMessage[]) => {
    if (isLoading || conversation.length === 0) return;

    chatAbortRef.current?.abort();
    const controller = new AbortController();
    chatAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 45_000);

    shouldAutoScrollRef.current = true;
    setIsLoading(true);
    setErrorMessage(null);

    const assistantId = (Date.now() + 1).toString();
    let assistantAdded = false;
    let assistantContent = "";
    let latestConversation: ChatMessage[] = conversation;
    latestMessagesRef.current = conversation;

    try {
      const res = await fetch(`/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
        signal: controller.signal,
      });

      if (res.status === 429) {
        setErrorMessage("Too many messages right now. Please wait a few seconds and retry.");
        return;
      }

      if (!res.ok) throw new Error(`Chat API returned ${res.status}`);

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader available");

      const decoder = new TextDecoder();
      const appendChunk = (text: string) => {
        if (!text) return;
        assistantContent += text;
        const updatedAssistant: ChatMessage = {
          id: assistantId,
          role: "assistant",
          content: assistantContent,
        };
        latestConversation = [...conversation, updatedAssistant];
        latestMessagesRef.current = latestConversation;
        if (!assistantAdded) {
          assistantAdded = true;
          setMessages((prev) => [...prev, updatedAssistant]);
        } else {
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? updatedAssistant : m)));
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        appendChunk(decoder.decode(value, { stream: true }));
      }
      appendChunk(decoder.decode());

      if (!assistantContent.trim()) {
        latestConversation = conversation;
        latestMessagesRef.current = conversation;
        if (assistantAdded) {
          setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        }
        setErrorMessage("Unable to connect. Please try again.");
      }
    } catch (err) {
      if (assistantAdded && !assistantContent.trim()) {
        latestConversation = conversation;
        latestMessagesRef.current = conversation;
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      }
      if (controller.signal.aborted && !assistantContent.trim()) {
        setErrorMessage("Request timed out. Please retry.");
      } else {
        console.error("Chat error:", err);
        setErrorMessage("Unable to connect. Please try again.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (chatAbortRef.current === controller) {
        chatAbortRef.current = null;
      }
      setIsLoading(false);
      scheduleSummarySync(latestConversation);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedInput = input.trim();
    if (!trimmedInput || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: trimmedInput,
    };
    const newMessages = [...messages, userMessage];
    latestMessagesRef.current = newMessages;
    setMessages(newMessages);
    setInput("");
    await sendConversation(newMessages);
  };

  // Persist messages whenever they change
  useEffect(() => {
    latestMessagesRef.current = messages;
    if (isMounted && messages.length > 0) {
      localStorage.setItem("eevs_chatbot_messages", JSON.stringify(messages));
    }
  }, [messages, isMounted]);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);

  const handleMessagesScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 80;
  };

  // Auto scroll to bottom inside the chat container only when opened or near bottom
  useEffect(() => {
    if (!isOpen) {
      shouldAutoScrollRef.current = true;
      return;
    }
    const el = messagesContainerRef.current;
    if (el && shouldAutoScrollRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isOpen, isLoading]);

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = leadForm.name.trim();
    const cleanEmail = leadForm.email.trim();
    const cleanPhone = leadForm.phone.trim();
    if (!cleanName || !cleanEmail) return;

    setIsSubmittingLead(true);
    try {
      const res = await fetch(`/api/chatbot-leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
        }),
      });

      if (!res.ok) {
        console.error("Failed to capture lead");
      } else {
        const data = await res.json().catch(() => null);
        if (typeof data?.leadToken === "string" && data.leadToken) {
          leadTokenRef.current = data.leadToken;
          localStorage.setItem("eevs_chatbot_lead_token", data.leadToken);
          confirmedSyncedSignatureRef.current = "";
          inFlightSignatureRef.current = "";
          localStorage.removeItem(SUMMARY_SYNCED_SIG_KEY);
        }
      }
    } catch (error) {
      console.error("Error submitting lead:", error);
    } finally {
      // Fall back gracefully if lead capture fails so the visitor can always chat
      shouldAutoScrollRef.current = true;
      setIsLeadCaptured(true);
      localStorage.setItem("eevs_chatbot_lead_captured", "true");
      const firstName = cleanName.split(/\s+/)[0] || "there";
      localStorage.setItem("eevs_chatbot_visitor_name", firstName);
      const welcome = [createWelcomeMessage(cleanName)];
      latestMessagesRef.current = welcome;
      setMessages(welcome);
      setErrorMessage(null);
      setIsSubmittingLead(false);
    }
  };

  // Prevent rendering until mounted to avoid hydration errors
  if (!isMounted) return null;

  const visibleMessages = messages.filter(
    (m) => m && typeof m.content === "string" && m.content.trim().length > 0
  );
  const showTypingIndicator =
    isLoading &&
    (visibleMessages.length === 0 ||
      visibleMessages[visibleMessages.length - 1]?.role === "user");

  return (
    <div className={`fixed right-4 sm:right-6 z-[95] transition-all duration-300 ease-in-out ${isShifted && !isOpen ? 'bottom-[450px]' : 'bottom-24'}`}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-16 right-0 w-[calc(100vw-2rem)] sm:w-[400px] bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200 flex flex-col h-[min(640px,calc(100dvh-11rem))]"
          >
            {/* Header */}
            <div className="bg-primary px-4 py-3 flex justify-between items-center text-white shrink-0">
              <div>
                <h3 className="font-semibold">Everest Assistant</h3>
                <p className="text-xs text-white/80">We typically reply instantly</p>
              </div>
              <button
                onClick={() => {
                  setIsOpen(false);
                  flushPendingSummary();
                }}
                className="p-1 hover:bg-white/20 rounded-full transition-colors"
                aria-label="Close Chat"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 min-h-0 overflow-hidden bg-gray-50 flex flex-col relative">
              {!isLeadCaptured ? (
                /* Lead Capture Form */
                <div data-lenis-prevent className="p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">
                  <div className="my-auto">
                  <div className="mb-6 text-center">
                    <div className="w-16 h-16 bg-accent/20 border border-accent/30 rounded-full flex items-center justify-center mx-auto mb-3 overflow-hidden shadow-inner relative">
                      <Image src="/logos/aibot.png" alt="Everest Assistant" fill sizes="64px" className="object-contain" />
                    </div>
                    <h4 className="font-medium text-gray-900 mb-1">Hi there! 👋</h4>
                    <p className="text-sm text-gray-500">
                      Before we start, please let us know how to reach you.
                    </p>
                  </div>
                  <form onSubmit={handleLeadSubmit} className="space-y-4">
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input
                        type="text"
                        required
                        maxLength={100}
                        placeholder="Your Name"
                        className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm bg-white text-gray-900"
                        value={leadForm.name}
                        onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                      />
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input
                        type="email"
                        required
                        maxLength={254}
                        placeholder="Email Address"
                        className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm bg-white text-gray-900"
                        value={leadForm.email}
                        onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                      />
                    </div>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input
                        type="tel"
                        maxLength={20}
                        placeholder="Phone Number (Optional)"
                        className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm bg-white text-gray-900"
                        value={leadForm.phone}
                        onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmittingLead}
                      className="w-full bg-primary hover:bg-primary/90 text-white py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
                    >
                      {isSubmittingLead ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        "Start Chat"
                      )}
                    </button>
                  </form>
                  </div>
                </div>
              ) : (
                /* Chat Messages Area */
                <>
                  <div
                    ref={messagesContainerRef}
                    onScroll={handleMessagesScroll}
                    data-lenis-prevent
                    className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4"
                  >
                    {visibleMessages.length === 0 && (
                      <div className="text-center text-gray-500 text-sm mt-4">
                        Ask us anything about studying abroad!
                      </div>
                    )}
                    {visibleMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap break-words ${m.role === "user"
                              ? "bg-primary text-white rounded-br-none"
                              : "bg-white text-gray-800 border border-gray-100 shadow-sm rounded-bl-none"
                            }`}
                        >
                          {m.role === "assistant" ? formatMessageContent(m.content) : m.content}
                        </div>
                      </div>
                    ))}

                    {showTypingIndicator && (
                      <div className="flex justify-start">
                        <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-bl-none px-4 py-3 flex gap-1 items-center">
                          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                        </div>
                      </div>
                    )}

                    {errorMessage && (
                      <div className="flex justify-center mt-2">
                        <div className="bg-red-50 text-red-600 text-xs px-3 py-2 rounded-lg flex items-center gap-2 border border-red-100">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{errorMessage}</span>
                          {messages[messages.length - 1]?.role === "user" && !isLoading && (
                            <button
                              type="button"
                              onClick={() => void sendConversation(messages)}
                              className="underline font-semibold hover:text-red-800 shrink-0"
                            >
                              Retry
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Input Area */}
                  <div className="p-3 bg-white border-t border-gray-100 shrink-0">
                    <form
                      onSubmit={handleSubmit}
                      className="flex items-center gap-2 bg-gray-50 rounded-full border border-gray-200 px-2 py-1.5"
                    >
                      <input
                        value={input}
                        onChange={handleInputChange}
                        maxLength={1200}
                        placeholder="Type a message..."
                        className="flex-1 bg-transparent border-none focus:outline-none text-sm px-2 text-gray-900"
                        disabled={isLoading}
                      />
                      <button
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        className="bg-primary text-white p-2 rounded-full hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:hover:bg-primary"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Welcome Hint Bubble */}
      <AnimatePresence>
        {!hasInteracted && !isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ delay: 1.5, duration: 0.4 }}
            className="absolute right-[80px] top-1/2 -translate-y-1/2 whitespace-nowrap bg-white text-slate-800 text-sm font-semibold py-2.5 px-4 rounded-2xl shadow-xl border border-slate-100 flex items-center pointer-events-none"
          >
            <span>Hi! I&apos;m Everest Assistant 👋</span>
            {/* Triangle pointer */}
            <div className="absolute right-[-6px] top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-r border-t border-slate-100 rotate-45"></div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Button */}
      <motion.button
        onClick={() => {
          if (isOpen) flushPendingSummary();
          setIsOpen(!isOpen);
          if (!hasInteracted) setHasInteracted(true);
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="w-16 h-16 bg-accent/20 border border-accent/30 backdrop-blur-sm rounded-full flex items-center justify-center shadow-2xl hover:shadow-xl hover:bg-accent/30 transition-all overflow-hidden"
        aria-label="Toggle Chat"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg border border-slate-200 text-slate-800">
                <X size={24} />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="open"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full h-full flex items-center justify-center relative"
            >
              <Image src="/logos/aibot.png" alt="Chat with us" fill sizes="64px" className="object-contain" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
