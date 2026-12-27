"use client";

import React, { useState, useRef, useEffect } from "react";
import { m, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { X, Send, User, Mail, Phone, Loader2, AlertCircle, RotateCcw } from "lucide-react";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  incomplete?: boolean;
};

const SUMMARY_SYNCED_SIG_KEY = "eevs_chatbot_synced_signature";
const LEAD_CAPTURED_KEY = "eevs_chatbot_lead_captured";
const LEAD_TOKEN_KEY = "eevs_chatbot_lead_token";
const VISITOR_NAME_KEY = "eevs_chatbot_visitor_name";
const MESSAGES_KEY = "eevs_chatbot_messages";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s()-]{6,20}$/;

function getConversationSignature(conversation: ChatMessage[]): string {
  const lastMsg = conversation[conversation.length - 1];
  return `${conversation.length}:${lastMsg?.id ?? ""}:${lastMsg?.content.length ?? 0}`;
}

const PROFILE_VISA_RE = /\b(500|485|189|190|191|482|186|407|820|801|309|100)\b/;

/** Extract a lightweight running profile from the user's messages so the advisor doesn't re-ask. */
function extractVisitorProfile(conversation: ChatMessage[]): string {
  const userText = conversation
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join(" ")
    .toLowerCase();
  if (!userText) return "";

  const visa = userText.match(PROFILE_VISA_RE)?.[1] ?? "";
  const course =
    ["nursing", "software", "information technology", "engineering", "business", "accounting", "cookery", "hospitality", "plumbing", "electrical", "civil", "building", "teaching", "law", "pharmacy"].find(
      (k) => userText.includes(k)
    ) ?? "";
  const destinationMatch = userText.match(
    /\bcanberra\b|\bperth\b|\bsydney\b|\bmelbourne\b|\badelaide\b|\bbrisbane\b|\bhobart\b|\bdarwin\b|\baustralia\b|\bengland\b|\buk\b|\blondon\b|\bcanada\b|\busa\b|\bunited states\b|\bnew zealand\b|\bjapan\b|\bkorea\b|\bgermany\b|\bfrance\b|\bireland\b|\beurope\b|\bkathmandu\b|\bbutwal\b|\bnepal\b/
  );
  const destination = destinationMatch ? destinationMatch[0] : "";
  const level =
    ["master", "bachelor", "diploma", "phd", "doctorate", "graduate certificate", "professional year", "coursework"].find((k) =>
      userText.includes(k)
    ) ?? "";
  const intentMatch =
    userText.match(/permanent residency|\bpr\b|\btax(?:ation)?\b|\bstudy\b|\bstudy abroad\b|\bappeal\b|\brefusal\b|\brefused\b/);
  const intent = intentMatch ? intentMatch[0] : "";

  const parts = [
    course && `course=${course}`,
    destination && `destination=${destination}`,
    visa && `subclass=${visa}`,
    level && `level=${level}`,
    intent && `intent=${intent}`,
  ].filter(Boolean) as string[];

  return parts.join(" | ").slice(0, 160);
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

function renderTextWithLinks(text: string, keyPrefix: string, linkClassName: string): React.ReactNode[] {
  const cleanText = text.replace(/[*`]/g, "");
  const tokenRegex = /(https?:\/\/[^\s<>"']+|[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(cleanText)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(cleanText.slice(lastIndex, match.index));
    }

    let rawToken = match[0];
    let trailing = "";
    const trailingMatch = /[.,;:!?)\]]+$/.exec(rawToken);
    if (trailingMatch) {
      trailing = trailingMatch[0];
      rawToken = rawToken.slice(0, -trailing.length);
    }

    if (rawToken.startsWith("http://") || rawToken.startsWith("https://")) {
      nodes.push(
        <a
          key={`${keyPrefix}-u-${idx++}`}
          href={rawToken}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClassName}
        >
          {rawToken}
        </a>
      );
    } else if (EMAIL_RE.test(rawToken)) {
      nodes.push(
        <a
          key={`${keyPrefix}-e-${idx++}`}
          href={`mailto:${rawToken}`}
          className={linkClassName}
        >
          {rawToken}
        </a>
      );
    } else {
      nodes.push(rawToken);
    }

    if (trailing) {
      nodes.push(trailing);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < cleanText.length) {
    nodes.push(cleanText.slice(lastIndex));
  }

  return nodes;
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
    const linkClass = "underline underline-offset-2 text-primary hover:text-primary/80 break-all";

    while ((match = boldRegex.exec(cleanLine)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          ...renderTextWithLinks(
            cleanLine.slice(lastIndex, match.index),
            `${lineIdx}-t-${partIdx++}`,
            linkClass
          )
        );
      }
      parts.push(
        <strong key={`${lineIdx}-b-${partIdx++}`} className="font-semibold">
          {renderTextWithLinks(match[1], `${lineIdx}-bi-${partIdx++}`, linkClass)}
        </strong>
      );
      lastIndex = boldRegex.lastIndex;
    }

    if (lastIndex < cleanLine.length) {
      parts.push(
        ...renderTextWithLinks(
          cleanLine.slice(lastIndex),
          `${lineIdx}-e-${partIdx++}`,
          linkClass
        )
      );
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
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadCaptureWarning, setLeadCaptureWarning] = useState(false);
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
  const isLoadingRef = useRef(false);
  const confirmedSyncedSignatureRef = useRef<string>("");
  const inFlightSignatureRef = useRef<string>("");
  const summaryTimerRef = useRef<number | null>(null);
  const leadNameInputRef = useRef<HTMLInputElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);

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
        localStorage.removeItem(LEAD_TOKEN_KEY);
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
      setIsShifted(Boolean((e as CustomEvent).detail));
    };
    const handlePageHide = () => {
      flushRef.current(true);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && !isLoadingRef.current) {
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

  // Close with Escape and focus the active input when opened
  useEffect(() => {
    if (!isOpen) return;

    window.dispatchEvent(new Event("chatbot-opened"));

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        flushRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    const focusTimer = window.setTimeout(() => {
      if (!isLeadCaptured) {
        leadNameInputRef.current?.focus();
      } else {
        chatInputRef.current?.focus();
      }
    }, 60);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, isLeadCaptured]);

  // Load persisted state on mount (to avoid hydration mismatch)
  useEffect(() => {
    setIsMounted(true);
    // Purge legacy localStorage copies of the chat transcript/name (now kept in sessionStorage)
    try {
      localStorage.removeItem(MESSAGES_KEY);
      localStorage.removeItem(VISITOR_NAME_KEY);
    } catch {
      // storage unavailable
    }
    const captured = localStorage.getItem(LEAD_CAPTURED_KEY) === "true";
    const savedLeadToken = localStorage.getItem(LEAD_TOKEN_KEY);
    if (savedLeadToken) {
      leadTokenRef.current = savedLeadToken;
    }
    const savedSyncedSig = localStorage.getItem(SUMMARY_SYNCED_SIG_KEY);
    if (savedSyncedSig) {
      confirmedSyncedSignatureRef.current = savedSyncedSig;
    }

    try {
      const savedName = sessionStorage.getItem(VISITOR_NAME_KEY);
      const savedMessages = sessionStorage.getItem(MESSAGES_KEY);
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
            if (captured) setIsLeadCaptured(true);
            latestMessagesRef.current = validMessages;
            setMessages(validMessages);
            return;
          }
        }
      }

      if (captured && savedLeadToken) {
        setIsLeadCaptured(true);
        const welcome = [createWelcomeMessage(savedName)];
        latestMessagesRef.current = welcome;
        setMessages(welcome);
      } else if (captured && !savedLeadToken) {
        // Recover cleanly when a previous lead session expired or never produced a token
        localStorage.removeItem(LEAD_CAPTURED_KEY);
      }
    } catch {
      console.error("Failed to load chat history");
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const sendConversation = async (conversation: ChatMessage[]) => {
    if (isLoadingRef.current || conversation.length === 0) return;

    chatAbortRef.current?.abort();
    const controller = new AbortController();
    chatAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 45_000);

    shouldAutoScrollRef.current = true;
    isLoadingRef.current = true;
    setIsLoading(true);
    setErrorMessage(null);

    const assistantId = (Date.now() + 1).toString();
    let assistantAdded = false;
    let assistantContent = "";
    let latestConversation: ChatMessage[] = conversation;
    latestMessagesRef.current = conversation;

    try {
      const payloadMessages = conversation
        .filter((m) => !m.incomplete)
        .slice(-6)
        .map(({ role, content }) => ({ role, content }));

      const res = await fetch(`/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payloadMessages, visitorProfile: extractVisitorProfile(conversation) }),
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
      } else if (assistantAdded && assistantContent.trim()) {
        const incompleteAssistant: ChatMessage = {
          id: assistantId,
          role: "assistant",
          content: assistantContent,
          incomplete: true,
        };
        latestConversation = [...conversation, incompleteAssistant];
        latestMessagesRef.current = latestConversation;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? incompleteAssistant : m))
        );
      }

      if (controller.signal.aborted) {
        setErrorMessage(
          assistantContent.trim()
            ? "Response was interrupted. Please retry."
            : "Request timed out. Please retry."
        );
      } else {
        console.error("Chat error:", err);
        setErrorMessage(
          assistantContent.trim()
            ? "Response was interrupted. Please retry."
            : "Unable to connect. Please try again."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (chatAbortRef.current === controller) {
        chatAbortRef.current = null;
      }
      isLoadingRef.current = false;
      setIsLoading(false);
      scheduleSummarySync(latestConversation);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedInput = input.trim();
    if (!trimmedInput || isLoadingRef.current) return;

    const cleanHistory = messages.filter((m) => !m.incomplete);
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: trimmedInput,
    };
    const newMessages = [...cleanHistory, userMessage];
    latestMessagesRef.current = newMessages;
    setMessages(newMessages);
    setInput("");
    chatInputRef.current?.focus({ preventScroll: true });
    await sendConversation(newMessages);
  };

  const handleRetry = () => {
    if (isLoadingRef.current) return;
    const baseMessages =
      messages[messages.length - 1]?.incomplete ? messages.slice(0, -1) : messages;
    if (baseMessages[baseMessages.length - 1]?.role !== "user") return;
    latestMessagesRef.current = baseMessages;
    setMessages(baseMessages);
    void sendConversation(baseMessages);
  };

  const handleResetChat = () => {
    if (isLoadingRef.current) {
      chatAbortRef.current?.abort();
    }
    flushPendingSummary();
    setErrorMessage(null);
    setInput("");

    if (!leadTokenRef.current) {
      localStorage.removeItem(LEAD_CAPTURED_KEY);
      sessionStorage.removeItem(MESSAGES_KEY);
      localStorage.removeItem(MESSAGES_KEY); // legacy cleanup
      localStorage.removeItem(SUMMARY_SYNCED_SIG_KEY);
      latestMessagesRef.current = [];
      setMessages([]);
      setIsLeadCaptured(false);
      return;
    }

    const savedName = sessionStorage.getItem(VISITOR_NAME_KEY);
    const welcome = [createWelcomeMessage(savedName)];
    confirmedSyncedSignatureRef.current = "";
    inFlightSignatureRef.current = "";
    localStorage.removeItem(SUMMARY_SYNCED_SIG_KEY);
    latestMessagesRef.current = welcome;
    setMessages(welcome);
    chatInputRef.current?.focus({ preventScroll: true });
  };

  // Persist messages once per settled turn (avoid synchronous JSON writes on every streamed token)
  useEffect(() => {
    latestMessagesRef.current = messages;
    if (isMounted && !isLoading && messages.length > 0) {
      try {
        sessionStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [messages, isMounted, isLoading]);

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

    if (!cleanName || cleanName.length > 100) {
      setLeadError("Please enter your name.");
      return;
    }
    if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_RE.test(cleanEmail)) {
      setLeadError("Please enter a valid email address.");
      return;
    }
    if (cleanPhone && !PHONE_RE.test(cleanPhone)) {
      setLeadError("Please enter a valid phone number (6–20 digits) or leave it blank.");
      return;
    }

    setLeadError(null);
    setIsSubmittingLead(true);
    let validationRejected = false;
    let captureFailed = false;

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

      const data = await res.json().catch(() => null);
      if (res.status === 400) {
        validationRejected = true;
        setLeadError(
          typeof data?.error === "string" && data.error
            ? data.error
            : "Please check your details and try again."
        );
        return;
      }

      if (!res.ok) {
        console.error("Failed to capture lead");
        captureFailed = true;
      } else if (typeof data?.leadToken === "string" && data.leadToken) {
        leadTokenRef.current = data.leadToken;
        localStorage.setItem(LEAD_TOKEN_KEY, data.leadToken);
        confirmedSyncedSignatureRef.current = "";
        inFlightSignatureRef.current = "";
        localStorage.removeItem(SUMMARY_SYNCED_SIG_KEY);
      }
    } catch (error) {
      console.error("Error submitting lead:", error);
      captureFailed = true;
    } finally {
      setIsSubmittingLead(false);
      if (!validationRejected) {
        // Fall back gracefully if lead capture fails due to server/network issues so the visitor can always chat —
        // but surface a dismissible warning so the lost lead is not invisible
        setLeadCaptureWarning(captureFailed);
        shouldAutoScrollRef.current = true;
        setIsLeadCaptured(true);
        localStorage.setItem(LEAD_CAPTURED_KEY, "true");
        const firstName = cleanName.split(/\s+/)[0] || "there";
        sessionStorage.setItem(VISITOR_NAME_KEY, firstName);
        const welcome = [createWelcomeMessage(cleanName)];
        latestMessagesRef.current = welcome;
        setMessages(welcome);
        setErrorMessage(null);
      }
    }
  };

  // Prevent rendering until mounted to avoid hydration errors
  if (!isMounted) return null;

  const visibleMessages = messages.filter(
    (m) => m && typeof m.content === "string" && m.content.trim().length > 0
  );
  const lastVisibleMessage = visibleMessages[visibleMessages.length - 1];
  const canRetry =
    !isLoading &&
    (lastVisibleMessage?.role === "user" || Boolean(lastVisibleMessage?.incomplete));
  const showTypingIndicator =
    isLoading &&
    (visibleMessages.length === 0 || lastVisibleMessage?.role === "user");

  return (
    <div
      className={`fixed right-4 sm:right-6 z-[95] transition-all duration-300 ease-in-out ${
        isShifted && !isOpen ? "bottom-[450px]" : "bottom-24"
      }`}
    >
      <AnimatePresence>
        {isOpen && (
          <m.div
            role="dialog"
            aria-modal="false"
            aria-label="Everest Assistant chat"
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
              <div className="flex items-center gap-1">
                {isLeadCaptured && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
                    aria-label="Start new chat"
                    title="New chat"
                  >
                    <RotateCcw size={16} />
                  </button>
                )}
                <button
                  type="button"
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
                          ref={leadNameInputRef}
                          type="text"
                          required
                          maxLength={100}
                          placeholder="Your Name"
                          aria-label="Your Name"
                          className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm bg-white text-gray-900"
                          value={leadForm.name}
                          onChange={(e) => {
                            setLeadError(null);
                            setLeadForm({ ...leadForm, name: e.target.value });
                          }}
                        />
                      </div>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="email"
                          required
                          maxLength={254}
                          placeholder="Email Address"
                          aria-label="Email Address"
                          className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm bg-white text-gray-900"
                          value={leadForm.email}
                          onChange={(e) => {
                            setLeadError(null);
                            setLeadForm({ ...leadForm, email: e.target.value });
                          }}
                        />
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="tel"
                          maxLength={20}
                          placeholder="Phone Number (Optional)"
                          aria-label="Phone Number"
                          className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm bg-white text-gray-900"
                          value={leadForm.phone}
                          onChange={(e) => {
                            setLeadError(null);
                            setLeadForm({ ...leadForm, phone: e.target.value });
                          }}
                        />
                      </div>
                      {leadError && (
                        <div className="bg-red-50 text-red-600 text-xs px-3 py-2 rounded-lg flex items-center gap-2 border border-red-100">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{leadError}</span>
                        </div>
                      )}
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
                      <p className="text-[11px] leading-snug text-gray-400 text-center pt-1">
                        By starting this chat you agree to our{" "}
                        <a
                          href="/privacy"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2 hover:text-gray-600 transition-colors"
                        >
                          Privacy Policy
                        </a>
                        . Never share your TFN, passport or bank details here — we don&apos;t need them in chat.
                      </p>
                    </form>
                  </div>
                </div>
              ) : (
                /* Chat Messages Area */
                <>
                  {leadCaptureWarning && (
                    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-start gap-2 text-[11px] leading-snug text-amber-800">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span className="flex-1">
                        We couldn&apos;t save your contact details — you can still chat, but we may not be able to reach you.{" "}
                        <button
                          type="button"
                          className="underline underline-offset-2 font-medium hover:text-amber-900"
                          onClick={() => {
                            setLeadCaptureWarning(false);
                            setIsLeadCaptured(false);
                          }}
                        >
                          Retry saving
                        </button>
                        {" "}or email us directly.
                      </span>
                      <button
                        type="button"
                        aria-label="Dismiss"
                        onClick={() => setLeadCaptureWarning(false)}
                        className="p-0.5 hover:text-amber-900"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}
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
                    {visibleMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap break-words ${
                            msg.role === "user"
                              ? "bg-primary text-white rounded-br-none"
                              : "bg-white text-gray-800 border border-gray-100 shadow-sm rounded-bl-none"
                          }`}
                        >
                          {msg.role === "assistant" ? formatMessageContent(msg.content) : msg.content}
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
                          {canRetry && (
                            <button
                              type="button"
                              onClick={handleRetry}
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
                        ref={chatInputRef}
                        value={input}
                        onChange={handleInputChange}
                        maxLength={1200}
                        placeholder="Type a message..."
                        aria-label="Type a message"
                        className="flex-1 bg-transparent border-none focus:outline-none text-sm px-2 text-gray-900"
                      />
                      <button
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        aria-label="Send message"
                        className="bg-primary text-white p-2 rounded-full hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:hover:bg-primary"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Welcome Hint Bubble */}
      <AnimatePresence>
        {!hasInteracted && !isOpen && (
          <m.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ delay: 1.5, duration: 0.4 }}
            className="absolute right-[80px] top-1/2 -translate-y-1/2 whitespace-nowrap bg-white text-slate-800 text-sm font-semibold py-2.5 px-4 rounded-2xl shadow-xl border border-slate-100 flex items-center pointer-events-none"
          >
            <span>Hi! I&apos;m Everest Assistant 👋</span>
            {/* Triangle pointer */}
            <div className="absolute right-[-6px] top-1/2 -translate-y-1/2 w-3 h-3 bg-white border-r border-t border-slate-100 rotate-45"></div>
          </m.div>
        )}
      </AnimatePresence>

      {/* Floating Button */}
      <m.button
        type="button"
        onClick={() => {
          if (isOpen) flushPendingSummary();
          setIsOpen(!isOpen);
          if (!hasInteracted) setHasInteracted(true);
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="w-16 h-16 bg-accent/20 border border-accent/30 backdrop-blur-sm rounded-full flex items-center justify-center shadow-2xl hover:shadow-xl hover:bg-accent/30 transition-all overflow-hidden"
        aria-label="Toggle Chat"
        aria-expanded={isOpen}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <m.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg border border-slate-200 text-slate-800">
                <X size={24} />
              </div>
            </m.div>
          ) : (
            <m.div
              key="open"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full h-full flex items-center justify-center relative"
            >
              <Image src="/logos/aibot.png" alt="Chat with us" fill sizes="64px" className="object-contain" />
            </m.div>
          )}
        </AnimatePresence>
      </m.button>
    </div>
  );
}
