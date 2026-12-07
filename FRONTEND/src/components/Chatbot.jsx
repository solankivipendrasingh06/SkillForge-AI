import { useState, useRef, useEffect, useContext } from "react";
import { createPortal } from "react-dom";
import {
  FaRobot,
  FaTimes,
  FaPaperPlane,
  FaRedo,
  FaExpandAlt,
  FaCompressAlt,
  FaCopy,
  FaCheck,
  FaComments,
} from "react-icons/fa";
import { API_BASE_URL } from "../config/api";
import { SkillsContext } from "../context/SkillsContext";

const INITIAL_MESSAGE = {
  role: "assistant",
  text: "Hi! I'm your **SkillForge AI Assistant**. Ask me anything about coding, tech concepts, interview prep, or career roadmaps—I can explain topics step-by-step and answer follow-up questions.",
};

const QUICK_PROMPTS = [
  "Explain React hooks simply",
  "Full Stack Web Dev roadmap",
  "Python vs JavaScript for beginners",
];

// Lightweight markdown formatter for ChatGPT/Gemini-style replies
function formatInline(text) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code key={idx} className="chatbot-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

function FormattedMessage({ text }) {
  const segments = String(text || "").split(/(```[\s\S]*?```)/g);

  return (
    <div className="message-text">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "");
          return (
            <pre key={segIdx} className="chatbot-code-block">
              <code>{inner.trim()}</code>
            </pre>
          );
        }

        const lines = segment.split("\n");
        return lines.map((line, lineIdx) => {
          const trimmed = line.trim();
          if (!trimmed) {
            return <div key={`${segIdx}-${lineIdx}`} style={{ height: "6px" }} />;
          }
          if (trimmed.startsWith("### ") || trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
            const headingText = trimmed.replace(/^#{1,3}\s+/, "");
            return (
              <div key={`${segIdx}-${lineIdx}`} className="fw-bold mt-2 mb-1">
                {formatInline(headingText)}
              </div>
            );
          }
          if (/^[-*]\s+/.test(trimmed)) {
            return (
              <div key={`${segIdx}-${lineIdx}`} className="d-flex gap-2 ps-1 my-1">
                <span className="text-primary fw-bold">•</span>
                <span>{formatInline(trimmed.replace(/^[-*]\s+/, ""))}</span>
              </div>
            );
          }
          return <div key={`${segIdx}-${lineIdx}`}>{formatInline(line)}</div>;
        });
      })}
    </div>
  );
}

function Chatbot() {
  const { interestedSkills } = useContext(SkillsContext);
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [messages, isOpen, loading]);

  // Close chatbot when Escape key is pressed
  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isOpen]);

  const sendMessage = async (overrideText = null) => {
    const trimmedQuestion = (overrideText !== null ? overrideText : question).trim();
    if (!trimmedQuestion || loading) return;

    const historyToSend = messages.slice(-10).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const newMessages = [
      ...messages,
      { role: "user", text: trimmedQuestion },
    ];

    setMessages(newMessages);
    if (overrideText === null) setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: trimmedQuestion,
          history: historyToSend,
          userInterests: interestedSkills || [],
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to get a response from the AI service.");
      }

      const answerMessage = {
        role: "assistant",
        text: data.answer || "I could not generate an answer. Please try again.",
        courses: data.courses || [],
        source: data.source || "ai",
      };

      setMessages((prev) => [...prev, answerMessage]);
    } catch (err) {
      setError(err.message || "Server error.");
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (event) => {
    event.preventDefault();
    sendMessage();
  };

  // Send message when user presses Enter (Shift+Enter inserts a newline)
  const handleKeyDown = (event) => {
    if (event.nativeEvent?.isComposing) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    });
  };

  const toggleChat = () => setIsOpen((prev) => !prev);
  const closeChat = () => setIsOpen(false);

  const clearChat = () => {
    setMessages([INITIAL_MESSAGE]);
    setError("");
  };

  const getSourceLabel = (source) => {
    if (source === "gemini") return "Gemini AI";
    if (source === "openai") return "ChatGPT";
    if (source === "groq") return "Groq AI";
    return "SkillForge AI";
  };

  const chatWidget = (
    <>
      {/* Floating Launcher Button (bottom-right) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="sf-chat-launcher shadow-lg"
          aria-label="Open SkillForge AI Chat"
          title="Open AI Assistant"
        >
          <FaComments className="fs-5" />
          <span className="fw-semibold d-none d-sm-inline">Ask AI</span>
        </button>
      )}

      {/* Modern Chat Panel */}
      {isOpen && (
        <div
          className={`sf-chat-window shadow-lg ${isExpanded ? "sf-chat-expanded" : ""}`}
          role="dialog"
          aria-label="SkillForge AI Assistant"
        >
          {/* Panel Header */}
          <div className="sf-chat-header d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center gap-2">
              <div className="sf-chat-avatar">
                <FaRobot />
              </div>
              <div>
                <div className="fw-bold text-white lh-sm">SkillForge AI</div>
                <div className="text-white-50" style={{ fontSize: "0.75rem" }}>
                  <span className="sf-status-dot me-1" />
                  Online • Press Enter to send
                </div>
              </div>
            </div>

            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="sf-icon-btn"
                onClick={clearChat}
                title="New Chat / Reset"
                aria-label="Reset chat"
              >
                <FaRedo size={13} />
              </button>
              <button
                type="button"
                className="sf-icon-btn d-none d-md-inline-flex"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? "Compact size" : "Expand chat"}
                aria-label={isExpanded ? "Compact chat" : "Expand chat"}
              >
                {isExpanded ? <FaCompressAlt size={13} /> : <FaExpandAlt size={13} />}
              </button>
              <button
                type="button"
                className="sf-icon-btn"
                onClick={closeChat}
                title="Close chat (Esc)"
                aria-label="Close chat"
              >
                <FaTimes size={15} />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="sf-chat-body">
            {messages.map((message, index) => {
              const isUser = message.role === "user";
              return (
                <div
                  key={index}
                  className={`d-flex flex-column mb-3 ${
                    isUser ? "align-items-end" : "align-items-start"
                  }`}
                >
                  <div
                    className={`sf-msg-bubble ${
                      isUser ? "sf-msg-user" : "sf-msg-assistant"
                    }`}
                  >
                    {!isUser && (
                      <div className="d-flex align-items-center justify-content-between gap-3 mb-1">
                        <span className="fw-bold text-primary" style={{ fontSize: "0.75rem" }}>
                          ✨ {getSourceLabel(message.source)}
                        </span>
                        <button
                          type="button"
                          className="sf-copy-btn"
                          onClick={() => handleCopy(message.text, index)}
                          title="Copy answer"
                          aria-label="Copy message"
                        >
                          {copiedIdx === index ? <FaCheck size={11} className="text-success" /> : <FaCopy size={11} />}
                        </button>
                      </div>
                    )}

                    {isUser ? (
                      <div className="message-text">{message.text}</div>
                    ) : (
                      <FormattedMessage text={message.text} />
                    )}
                  </div>

                  {message.courses && message.courses.length > 0 && (
                    <div className="sf-courses-box mt-2">
                      <div className="text-muted fw-semibold mb-1" style={{ fontSize: "0.75rem" }}>
                        📚 Related SkillForge Courses
                      </div>
                      <div className="d-flex flex-column gap-1">
                        {message.courses.map((course, cIdx) => {
                          const courseName = typeof course === "string" ? course : course.name;
                          const courseMeta =
                            typeof course === "string" ? "" : `${course.level} • ${course.duration}`;
                          return (
                            <div key={cIdx} className="sf-course-pill">
                              <div className="fw-semibold text-dark" style={{ fontSize: "0.82rem" }}>
                                {courseName}
                              </div>
                              {courseMeta && (
                                <div className="text-muted" style={{ fontSize: "0.74rem" }}>
                                  {courseMeta}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Quick Suggestion Prompts on Fresh Chat */}
            {messages.length === 1 && !loading && (
              <div className="d-flex flex-wrap gap-2 mt-2">
                {QUICK_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="sf-quick-chip"
                    onClick={() => sendMessage(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="sf-msg-bubble sf-msg-assistant d-inline-flex align-items-center gap-2">
                <span className="sf-typing-dots">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="text-muted small">Thinking...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="alert alert-warning small py-2 px-3 mx-3 mb-2 rounded-3">
              {error}
            </div>
          )}

          {/* Input Footer */}
          <form className="sf-chat-footer" onSubmit={handleSend}>
            <div className="d-flex align-items-end gap-2">
              <textarea
                ref={inputRef}
                className="form-control sf-chat-input"
                rows="1"
                placeholder="Ask anything... (Press Enter to send)"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button
                type="submit"
                className="btn btn-primary sf-send-btn"
                disabled={loading || !question.trim()}
                title="Send message (Enter)"
                aria-label="Send message"
              >
                <FaPaperPlane size={14} />
              </button>
            </div>
            <div className="d-flex justify-content-between align-items-center mt-1 px-1">
              <small className="text-muted" style={{ fontSize: "0.72rem" }}>
                Enter to send • Shift+Enter for new line
              </small>
              <button
                type="button"
                onClick={closeChat}
                className="btn btn-link btn-sm p-0 text-decoration-none text-muted"
                style={{ fontSize: "0.74rem" }}
              >
                Close
              </button>
            </div>
          </form>
        </div>
      )}

      <style>{`
        .sf-chat-launcher {
          position: fixed;
          bottom: 24px;
          right: 24px;
          z-index: 1300;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 18px;
          border-radius: 999px;
          border: none;
          color: #ffffff;
          background: linear-gradient(135deg, #4f46e5 0%, #2563eb 100%);
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .sf-chat-launcher:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 28px rgba(37, 99, 235, 0.35) !important;
        }
        .sf-chat-window {
          position: fixed;
          bottom: 24px;
          right: 24px;
          width: min(420px, calc(100vw - 24px));
          height: min(580px, calc(100vh - 36px));
          z-index: 1350;
          background: #ffffff;
          border-radius: 18px;
          border: 1px solid #e2e8f0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          color: #0f172a;
        }
        .sf-chat-expanded {
          width: min(580px, calc(100vw - 32px));
          height: min(680px, calc(100vh - 36px));
        }
        .sf-chat-header {
          padding: 14px 16px;
          background: linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #2563eb 100%);
        }
        .sf-chat-avatar {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.18);
          color: #fbbf24;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.1rem;
        }
        .sf-status-dot {
          display: inline-block;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #22c55e;
        }
        .sf-icon-btn {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: none;
          background: rgba(255, 255, 255, 0.14);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .sf-icon-btn:hover {
          background: rgba(255, 255, 255, 0.28);
        }
        .sf-chat-body {
          flex: 1;
          overflow-y: auto;
          padding: 14px 16px;
          background: #f8fafc;
          font-size: 0.9rem;
          line-height: 1.48;
        }
        .sf-msg-bubble {
          max-width: 88%;
          padding: 10px 14px;
          border-radius: 14px;
          word-break: break-word;
        }
        .sf-msg-assistant {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-top-left-radius: 4px;
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
        }
        .sf-msg-user {
          background: linear-gradient(135deg, #4f46e5 0%, #2563eb 100%);
          color: #ffffff;
          border-top-right-radius: 4px;
        }
        .sf-copy-btn {
          border: none;
          background: transparent;
          color: #94a3b8;
          padding: 2px 4px;
          cursor: pointer;
          border-radius: 4px;
        }
        .sf-copy-btn:hover {
          color: #334155;
          background: #f1f5f9;
        }
        .sf-courses-box {
          width: 88%;
          background: #eef2ff;
          border: 1px solid #c7d2fe;
          border-radius: 10px;
          padding: 8px 10px;
        }
        .sf-course-pill {
          background: #ffffff;
          border-left: 3px solid #4f46e5;
          padding: 6px 10px;
          border-radius: 6px;
        }
        .sf-quick-chip {
          font-size: 0.78rem;
          padding: 6px 11px;
          border-radius: 999px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #334155;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .sf-quick-chip:hover {
          border-color: #4f46e5;
          color: #4f46e5;
          background: #eef2ff;
        }
        .sf-chat-footer {
          padding: 10px 14px 12px;
          background: #ffffff;
          border-top: 1px solid #e2e8f0;
        }
        .sf-chat-input {
          resize: none;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          font-size: 0.9rem;
          padding: 9px 12px;
          max-height: 110px;
        }
        .sf-chat-input:focus {
          border-color: #4f46e5;
          box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);
        }
        .sf-send-btn {
          height: 40px;
          width: 42px;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .chatbot-inline-code {
          background-color: #e2e8f0;
          color: #0f172a;
          padding: 1px 5px;
          border-radius: 4px;
          font-size: 0.85em;
        }
        .chatbot-code-block {
          background-color: #0f172a;
          color: #f8fafc;
          padding: 10px;
          border-radius: 8px;
          font-size: 0.8rem;
          overflow-x: auto;
          margin: 6px 0;
        }
        .sf-typing-dots {
          display: inline-flex;
          gap: 4px;
        }
        .sf-typing-dots span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #6366f1;
          animation: sfBounce 1.2s infinite ease-in-out;
        }
        .sf-typing-dots span:nth-child(2) {
          animation-delay: 0.2s;
        }
        .sf-typing-dots span:nth-child(3) {
          animation-delay: 0.4s;
        }
        @keyframes sfBounce {
          0%, 80%, 100% { transform: scale(0.7); opacity: 0.5; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </>
  );

  return (
    <div className="header-chatbot">
      <button
        type="button"
        className={`btn btn-sm rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-2 ${
          isOpen ? "btn-warning text-dark" : "btn-outline-light"
        }`}
        onClick={toggleChat}
      >
        {isOpen ? <FaTimes /> : <FaRobot />}
        <span>{isOpen ? "Close AI" : "AI Chat"}</span>
      </button>

      {typeof document !== "undefined" && createPortal(chatWidget, document.body)}
    </div>
  );
}

export default Chatbot;
