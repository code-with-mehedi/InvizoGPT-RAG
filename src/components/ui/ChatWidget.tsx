"use client";

import { useState, useRef, useEffect } from "react";
import "./ChatWidget.css";

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: Date;
  sources?: string[];
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Hi there! I am the InvizoGPT AI Assistant. How can I help you today?",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Math.random().toString(36).substring(7),
      sender: "user",
      text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);

    try {
      // Connect to the FastAPI backend knowledge query endpoint
      const response = await fetch("http://localhost:8000/api/v1/knowledge/query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: text,
          limit: 3,
        }),
      });

      if (!response.ok) {
        throw new Error("API call failed");
      }

      const data = await response.json();
      
      const botMessage: Message = {
        id: Math.random().toString(36).substring(7),
        sender: "bot",
        text: data.answer || "Sorry, I couldn't process that query.",
        timestamp: new Date(),
        sources: data.context ? data.context.map((c: any) => c.source) : [],
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage: Message = {
        id: Math.random().toString(36).substring(7),
        sender: "bot",
        text: "I'm having trouble connecting to the backend. Please ensure the FastAPI server is running.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestClick = (suggestion: string) => {
    handleSendMessage(suggestion);
  };

  return (
    <div className="chat-widget">
      {/* Floating Toggle Button */}
      <button 
        className={`chat-widget__toggle ${isOpen ? "chat-widget__toggle--active" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle chat assistant"
      >
        {isOpen ? (
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
        )}
      </button>

      {/* Chat Popover Window */}
      {isOpen && (
        <div className="chat-window">
          {/* Header */}
          <div className="chat-window__header">
            <div>
              <h3 className="chat-window__title">InvizoGPT Support</h3>
              <div className="chat-window__status">
                <span className="chat-window__status-dot"></span>
                <span>AI Chatbot • Online</span>
              </div>
            </div>
          </div>

          {/* Messages Area */}
          <div className="chat-window__messages">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`chat-bubble ${msg.sender === "user" ? "chat-bubble--user" : "chat-bubble--bot"}`}
              >
                <div className="chat-bubble__content">
                  <p>{msg.text}</p>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="chat-bubble__sources">
                      <span>Sources: </span>
                      {Array.from(new Set(msg.sources)).map((src, i) => (
                        <span key={i} className="source-tag">{src}</span>
                      ))}
                    </div>
                  )}
                </div>
                <span className="chat-bubble__time">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
            
            {/* Loading Indicator */}
            {isLoading && (
              <div className="chat-bubble chat-bubble--bot chat-bubble--loading">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          {messages.length === 1 && !isLoading && (
            <div className="chat-window__suggestions">
              <button onClick={() => handleSuggestClick("Where is my order ORD1001?")}>
                Track Order
              </button>
              <button onClick={() => handleSuggestClick("What is your refund policy?")}>
                Refund Policy
              </button>
              <button onClick={() => handleSuggestClick("How long does keyboard battery last?")}>
                Product specs
              </button>
            </div>
          )}

          {/* Input Form */}
          <form 
            className="chat-window__form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputValue);
            }}
          >
            <input
              type="text"
              placeholder="Ask anything..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isLoading}
            />
            <button type="submit" disabled={!inputValue.trim() || isLoading}>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
