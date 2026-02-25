import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { MessageSquare, X, Send } from 'lucide-react';
import './TavernChat.css';

const TavernChat = () => {
    const { user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef(null);

    // Only connect socket if we have a user
    useEffect(() => {
        if (user) {
            socket.connect();
        } else {
            socket.disconnect();
        }

        return () => {
            socket.disconnect();
        };
    }, [user]);

    useEffect(() => {
        const handleHistory = (history) => {
            setMessages(history);
        };

        const handleReceive = (message) => {
            setMessages((prev) => [...prev, message]);
        };

        socket.on('chat_history', handleHistory);
        socket.on('receive_message', handleReceive);

        return () => {
            socket.off('chat_history', handleHistory);
            socket.off('receive_message', handleReceive);
        };
    }, []);

    useEffect(() => {
        if (isOpen && messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isOpen]);

    const handleSend = (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        socket.emit('send_message', {
            text: newMessage,
            sender: user.full_name
        });

        setNewMessage('');
    };

    if (!user) return null;

    return (
        <div className={`tavern-chat-container ${isOpen ? 'open' : 'closed'}`}>
            {!isOpen ? (
                <button className="tavern-toggle-btn glass-card" onClick={() => setIsOpen(true)}>
                    <MessageSquare size={24} />
                    <span className="tavern-pulse"></span>
                </button>
            ) : (
                <div className="tavern-chat-window glass-card">
                    <div className="tavern-chat-header">
                        <div className="flex items-center gap-2">
                            <MessageSquare size={20} />
                            <h3>Tavern Chat</h3>
                        </div>
                        <button className="tavern-close-btn" onClick={() => setIsOpen(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    <div className="tavern-chat-messages">
                        {messages.length === 0 ? (
                            <div className="text-center text-muted" style={{ marginTop: '2rem' }}>
                                It's quiet in the tavern...
                            </div>
                        ) : (
                            messages.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={`tavern-msg ${msg.sender === user.full_name ? 'my-msg' : 'their-msg'}`}
                                >
                                    <div className="tavern-msg-sender">
                                        {msg.sender === user.full_name ? 'You' : msg.sender}
                                        <span className="tavern-msg-time">
                                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="tavern-msg-text">{msg.text}</div>
                                </div>
                            ))
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <form className="tavern-chat-input" onSubmit={handleSend}>
                        <input
                            type="text"
                            placeholder="Cast a message..."
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                        />
                        <button type="submit" className="tavern-send-btn" disabled={!newMessage.trim()}>
                            <Send size={18} />
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default TavernChat;
