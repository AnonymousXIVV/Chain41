import React, { useState, useEffect, useRef, useContext } from 'react';
import { articles } from '../knowledgeBase';
import { DataContext } from '../contexts/DataContext';
import { getLead, updateLead, getLeadByEmail } from '../../api';
import './Support.css';

// Helper function to get proper message name
const getMessageName = (msg, senderType, currentUser, clientName, leadData) => {
  if (msg.name) return msg.name;

  switch (msg.sender) {
    case 'support':
      return 'Support';
    case 'agent':
      return 'Agent';
    case 'lead':
      return clientName || leadData?.name || 'Lead';
    case 'user':
      return currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'User';
    default:
      return msg.sender || 'Unknown';
  }
};

const Support = () => {
  const { platformSettingsState, currentUser } = useContext(DataContext);
  const isAgent = currentUser && /agent|manager|leader|support/i.test(currentUser.role || '');
  const urlParams = new URLSearchParams(window.location.search);
  const clientName = urlParams.get('clientName');
  const clientEmail = urlParams.get('clientEmail');

  // Determine sender type and storage key
  const isLeadAccess = !currentUser && clientName;
  const senderType = currentUser
    ? isAgent
      ? 'agent'
      : /lead/i.test(currentUser.role || '') || currentUser.id?.startsWith('lead-')
        ? 'lead'
        : 'user'
    : isLeadAccess
      ? 'lead'
      : 'user';
  // Use consistent storage key for lead-agent chat
  const storageKey = 'support_chat_lead-agent-1';
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [faqSearch, setFaqSearch] = useState('');
  const [filteredFaqs, setFilteredFaqs] = useState(articles);
  const [leadData, setLeadData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFaqOpen, setIsFaqOpen] = useState(false);
  const messagesEndRef = useRef(null);

  // Load lead data if accessing via URL
  useEffect(() => {
    if (isLeadAccess && clientEmail) {
      setIsLoading(true);
      getLeadByEmail(clientEmail).then(lead => {
        setLeadData(lead);
        setIsLoading(false);
      }).catch(err => {
        console.error('Failed to load lead data:', err);
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }
  }, [isLeadAccess, clientEmail]);

  // Load messages from localStorage or lead data
  useEffect(() => {
    if (isLoading) return;

    let loadedMessages = [];

    // First try localStorage
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        loadedMessages = JSON.parse(saved);
      } catch (err) {
        console.error('Failed to parse saved messages:', err);
      }
    }

    // If no localStorage messages and we have lead data, use lead messages
    if (loadedMessages.length === 0 && leadData?.chatMessages) {
      loadedMessages = leadData.chatMessages;
    }

    // If still no messages and this is a fresh lead access, add welcome message
    if (loadedMessages.length === 0 && isLeadAccess) {
      loadedMessages = [{
        id: 'support-welcome',
        sender: 'support',
        text: 'Hello! How can we help you today?',
        timestamp: new Date(),
        name: 'Support'
      }];
    }

    // Ensure all messages have proper names
    const processedMessages = loadedMessages.map(msg => ({
      ...msg,
      timestamp: new Date(msg.timestamp || msg.date),
      name: getMessageName(msg, senderType, currentUser, clientName, leadData)
    }));

    setMessages(processedMessages);
  }, [isLoading, leadData, storageKey, senderType, currentUser, clientName]);

  // Listen for storage changes to sync messages across tabs
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === storageKey && e.newValue) {
        try {
          const newMessages = JSON.parse(e.newValue);
          const processedMessages = newMessages.map(msg => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
            name: getMessageName(msg, senderType, currentUser, clientName, leadData)
          }));
          setMessages(processedMessages);
        } catch (err) {
          console.error('Failed to parse storage messages:', err);
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [storageKey, senderType, currentUser, clientName, leadData]);

  const sendMessage = () => {
    if (!newMessage.trim()) return;

    const name = getMessageName({ sender: senderType }, senderType, currentUser, clientName, leadData);
    const userMsg = {
      id: Date.now().toString(),
      sender: senderType,
      text: newMessage.trim(),
      timestamp: new Date(),
      name
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);

    // Clear the input immediately after adding to local state
    setNewMessage('');

    // Save to localStorage for sync
    localStorage.setItem(storageKey, JSON.stringify(updatedMessages));

    // If lead, also update backend
    if (senderType === 'lead' && leadData) {
      updateLead(leadData.id, {
        chatMessages: updatedMessages.map(msg => ({
          ...msg,
          timestamp: msg.timestamp.toISOString ? msg.timestamp.toISOString() : msg.timestamp
        }))
      }).catch(err => {
        console.error('Failed to update lead chat:', err);
        // Revert the local message if update failed
        setMessages(messages);
      });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const insertFaq = (faq) => {
    setNewMessage(`Regarding "${faq.title}": `);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="support-container">
      <h1>Support</h1>
      <div className="support-content">
        <div className="chat-section">
          <div className="chat-header">
            <div className="chat-header-avatar">CS</div>
            <div className="chat-header-info">
              <span className="chat-header-name">{isAgent ? 'Agent Support' : `${platformSettingsState.platformName || 'Chain-IQ'} Support`}</span>
              <span className="chat-header-status">● {isAgent ? 'Ready to message lead accounts' : 'Online'}</span>
            </div>
            <div className="chat-header-actions">
              <button
                type="button"
                className="chat-faq-toggle"
                aria-label="Toggle Knowledge Base"
                aria-expanded={isFaqOpen}
                onClick={() => setIsFaqOpen(v => !v)}
              >
                <i className={`fas fa-${isFaqOpen ? 'times' : 'bars'}`}></i>
              </button>
            </div>
          </div>
          <div className="chat-messages">
            {messages.map(msg => (
              <div key={msg.id} className={'message ' + (msg.sender === senderType ? 'mine' : 'other')}>
                <div className="message-tag">{msg.name || (msg.sender === 'support' ? 'Support' : msg.sender === 'agent' ? 'Agent' : 'Lead')}</div>
                <div className="message-bubble">{msg.text}</div>
                <div className="message-time">{formatTime(msg.timestamp)}</div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="chat-input">
            <input
              type="text"
              placeholder="Type a message… (Enter to send)"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />
            <button onClick={sendMessage}>Send</button>
          </div>
        </div>

        <div
          className={`support-faq-backdrop${isFaqOpen ? ' is-open' : ''}`}
          onClick={() => setIsFaqOpen(false)}
        />
        <div className={`faq-section${isFaqOpen ? ' is-open' : ''}`}>
          <h2>Knowledge Base</h2>
          <input
            type="text"
            placeholder="Search articles…"
            value={faqSearch}
            onChange={(e) => setFaqSearch(e.target.value)}
            autoComplete="off"
          />
          <div className="faq-list">
            {filteredFaqs.slice(0, 8).map(faq => (
              <div key={faq.id} className="faq-item">
                <h3>{faq.title}</h3>
                <p>{faq.content.substring(0, 120)}…</p>
                <button onClick={() => insertFaq(faq)}>Use in Chat</button>
              </div>
            ))}
            {filteredFaqs.length === 0 && (
              <p style={{ color: 'var(--muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: 20 }}>
                No articles found for "{faqSearch}"
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Support;
