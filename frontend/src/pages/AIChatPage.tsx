import { useState, useRef, useEffect } from 'react';
import { DashboardLayout } from '@/components/layouts/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import apiClient from '@/api/client';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    confidence?: number;
    escalated?: boolean;
}

export function AIChatPage() {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'assistant',
            content: 'Hello! I\'m your AI hotel assistant. I can help you with guest inquiries, translations, booking information, and more. How can I help you today?',
            timestamp: new Date(),
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input,
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await apiClient.post('/ai/chat', {
                message: input,
                context: 'general_inquiry',
            });

            // API returns: { success: true, data: { response: { content, confidence, ... } } }
            const responseData = response.data.data;
            const aiResponse = responseData?.response;

            const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: aiResponse?.content || responseData?.content || 'I apologize, I couldn\'t process that request.',
                timestamp: new Date(),
                confidence: aiResponse?.confidence ?? responseData?.confidence,
                escalated: aiResponse?.requiresHuman ?? responseData?.escalated,
            };

            setMessages(prev => [...prev, assistantMessage]);
        } catch (error: any) {
            console.error('AI Chat Error:', error);
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: error.response?.data?.error?.message
                    || error.response?.data?.data?.response?.content
                    || 'I apologize, but I\'m currently experiencing technical difficulties. Please try again or contact the front desk for immediate assistance.',
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const quickActions = [
        { label: 'Translate to Spanish', action: () => setInput('Translate: Welcome to our hotel. Your room is ready.') },
        { label: 'Analyze Sentiment', action: () => setInput('Analyze this review: The room was beautiful but the service was slow.') },
        { label: 'Suggest Upsells', action: () => setInput('What upsells would you suggest for a couple on honeymoon?') },
        { label: 'Reply Template', action: () => setInput('Generate a reply to: Is breakfast included?') },
    ];

    return (
        <DashboardLayout>
            <div className="flex flex-col h-[calc(100vh-8rem)]">
                {/* Header */}
                <div className="mb-4">
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">AI Assistant</h1>
                    <p className="text-slate-600 dark:text-slate-400">Powered by Google Gemini</p>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap gap-2 mb-4">
                    {quickActions.map((action, index) => (
                        <Button
                            key={index}
                            variant="outline"
                            size="sm"
                            onClick={action.action}
                            className="text-xs"
                        >
                            {action.label}
                        </Button>
                    ))}
                </div>

                {/* Chat Container */}
                <Card className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-900/50">
                    <CardHeader className="py-3 border-b">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            AI Online
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[80%] rounded-2xl px-4 py-3 ${message.role === 'user'
                                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700'
                                        }`}
                                >
                                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                    <div className={`flex items-center gap-2 mt-2 text-xs ${message.role === 'user' ? 'text-blue-100' : 'text-slate-500'
                                        }`}>
                                        <span>{message.timestamp.toLocaleTimeString()}</span>
                                        {message.confidence !== undefined && (
                                            <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs">
                                                Confidence: {Math.round(message.confidence * 100)}%
                                            </span>
                                        )}
                                        {message.escalated && (
                                            <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-xs">
                                                Escalated
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 shadow-sm border">
                                    <div className="flex space-x-2">
                                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" />
                                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                                        <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </CardContent>
                </Card>

                {/* Input Form */}
                <form onSubmit={sendMessage} className="mt-4 flex gap-2">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Type your message..."
                        disabled={isLoading}
                        className="flex-1"
                    />
                    <Button type="submit" disabled={isLoading || !input.trim()}>
                        {isLoading ? 'Sending...' : 'Send'}
                    </Button>
                </form>
            </div>
        </DashboardLayout>
    );
}
