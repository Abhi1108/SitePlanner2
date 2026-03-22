"use client";

import { useEffect, useRef, useState, Fragment } from "react";
import { useBriefStore } from "@/stores/briefStore";
import { useProjectStore } from "@/stores/projectStore";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, User, Sparkles, Loader2, HelpCircle, SkipForward, Plus, ArrowRight, Map, Check } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { markdownComponents } from "@/components/MarkdownComponents";
import { useRouter } from "next/navigation";

interface BriefChatProps {
    projectId: string;
}

export function BriefChat({ projectId }: BriefChatProps) {
    const { messages, briefContent, loading, streaming, sendMessage, startConversation, clearBrief, projectId: storeProjectId, setProjectId } =
        useBriefStore();
    const { selectedProject } = useProjectStore();
    const [input, setInput] = useState("");
    const scrollRef = useRef<HTMLDivElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const router = useRouter();

    const initializationStarted = useRef(false);
    const [initialFetchDone, setInitialFetchDone] = useState(false);

    useEffect(() => {
        setInitialFetchDone(false);
        initializationStarted.current = false;
        if (storeProjectId !== projectId) {
            clearBrief();
            setProjectId(projectId);
        }
        // No DB to fetch from — mark as done immediately
        setInitialFetchDone(true);
    }, [projectId, storeProjectId, clearBrief, setProjectId]);

    useEffect(() => {
        if (
            initialFetchDone &&
            !loading &&
            !streaming &&
            selectedProject &&
            selectedProject.id === projectId &&
            Object.keys(briefContent).length === 0 &&
            messages.length === 0 &&
            !initializationStarted.current
        ) {
            initializationStarted.current = true;
            startConversation(projectId, selectedProject.name, selectedProject.description || undefined);
        }
    }, [
        projectId,
        initialFetchDone,
        loading,
        streaming,
        selectedProject,
        briefContent,
        messages,
        startConversation
    ]);

    const { chatInputFocusText, setChatInputFocusText } = useBriefStore();

    useEffect(() => {
        if (chatInputFocusText) {
            setInput((prev) => {
                const trimmed = prev.trim();
                return trimmed ? `${trimmed}\n\n${chatInputFocusText}` : chatInputFocusText;
            });
            setChatInputFocusText(null);

            if (textareaRef.current) {
                textareaRef.current.focus();
                setTimeout(() => {
                    if (textareaRef.current) {
                        textareaRef.current.style.height = "auto";
                        textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + "px";
                    }
                }, 0);
            }
        }
    }, [chatInputFocusText, setChatInputFocusText]);

    useEffect(() => {
        if (scrollRef.current) {
            const viewport = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]') || scrollRef.current.querySelector('[data-slot="scroll-area-viewport"]');
            if (viewport) {
                viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
            } else {
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
        }
    }, [messages, streaming]);

    const handleSend = (text?: string) => {
        const messageText = text || input.trim();
        if (!messageText || streaming) return;
        sendMessage(projectId, messageText);
        setInput("");
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
        }
    };

    const handleSuggestionClick = (suggestion: string) => {
        if (streaming) return;
        setInput(prev => {
            const trimmedPrev = prev.trim();
            return trimmedPrev ? `${trimmedPrev}, ${suggestion}` : suggestion;
        });
        if (textareaRef.current) {
            textareaRef.current.focus();
            setTimeout(() => {
                if (textareaRef.current) {
                    textareaRef.current.style.height = "auto";
                    textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + "px";
                }
            }, 0);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="w-8 h-8 rounded-full border-2 border-[#212cff]/30 border-t-[#212cff] animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full min-h-0 overflow-hidden">
            {/* Header */}
            <div className="shrink-0 pb-3 border-b border-gray-200 mb-2">
                <h2 className="text-sm font-medium text-gray-500">Generate: <span className="text-gray-900">Brief</span></h2>
            </div>

            {/* Chat messages */}
            <ScrollArea className="flex-1 min-h-0 pr-4" ref={scrollRef}>
                <div className="space-y-6 py-4">
                    {messages.length === 0 && streaming && (
                        <div className="flex flex-col items-center justify-center py-20 text-center">
                            <div className="w-12 h-12 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center mb-4">
                                <Sparkles className="h-5 w-5 animate-pulse" style={{ color: '#212cff' }} />
                            </div>
                            <p className="text-sm text-gray-500 animate-pulse">
                                Analyzing project details...
                            </p>
                        </div>
                    )}

                    <AnimatePresence mode="popLayout">
                        {messages.map((msg, i) => (
                            <Fragment key={i}>
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                                >
                                    {msg.role === "assistant" && (
                                        <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#212cff' }}>
                                            <Bot className="h-4 w-4 text-white" />
                                        </div>
                                    )}
                                    <div
                                        className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === "user"
                                            ? "text-white"
                                            : "bg-gray-100 border border-gray-200 text-gray-800"
                                            }`}
                                        style={msg.role === "user" ? { backgroundColor: '#212cff' } : {}}
                                    >
                                        {msg.role === "assistant" ? (
                                            <div className="max-w-none text-gray-800">
                                                <ReactMarkdown
                                                    remarkPlugins={[remarkGfm]}
                                                    rehypePlugins={[rehypeRaw]}
                                                    components={markdownComponents}
                                                >
                                                    {msg.content}
                                                </ReactMarkdown>
                                            </div>
                                        ) : (
                                            <p className="whitespace-pre-wrap">{msg.content}</p>
                                        )}
                                    </div>
                                    {msg.role === "user" && (
                                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center">
                                            <User className="h-4 w-4 text-gray-600" />
                                        </div>
                                    )}
                                </motion.div>

                                {/* Suggestion chips */}
                                {msg.role === "assistant" &&
                                    i === messages.length - 1 &&
                                    msg.suggestions &&
                                    msg.suggestions.length > 0 &&
                                    !streaming && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.3, delay: 0.2 }}
                                            className="flex flex-wrap gap-2 ml-11"
                                        >
                                            {msg.suggestions.map((suggestion) => {
                                                const alreadyAdded = input
                                                    .split(/,\s*|\n+/)
                                                    .map((s) => s.trim().toLowerCase())
                                                    .includes(suggestion.trim().toLowerCase());
                                                return (
                                                    <button
                                                        key={suggestion}
                                                        onClick={() => !alreadyAdded && handleSuggestionClick(suggestion)}
                                                        disabled={alreadyAdded}
                                                        className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border transition-all duration-200 ${alreadyAdded
                                                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                                                            : "bg-white border-gray-200 text-gray-600 hover:text-gray-900 hover:border-[#212cff]/40 hover:bg-[#212cff]/5 cursor-pointer"
                                                            }`}
                                                    >
                                                        {alreadyAdded ? (
                                                            <Check className="w-3 h-3 text-gray-400" />
                                                        ) : (
                                                            <Plus className="w-3 h-3" style={{ color: '#212cff' }} />
                                                        )}
                                                        {suggestion}
                                                    </button>
                                                );
                                            })}
                                        </motion.div>
                                    )}
                            </Fragment>
                        ))}
                    </AnimatePresence>

                    {/* Ready-to-generate CTA */}
                    {(() => {
                        const lastMsg = messages[messages.length - 1];
                        const showCta = lastMsg?.role === "assistant" && lastMsg?.readyToGenerate && !streaming;
                        if (!showCta) return null;
                        return (
                            <motion.div
                                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ duration: 0.4, ease: "easeOut" }}
                                className="ml-11 mt-2"
                            >
                                <div className="relative overflow-hidden rounded-2xl border border-[#212cff]/20 bg-[#212cff]/5 p-4 shadow-sm">
                                    <div className="flex items-start gap-3 mb-3">
                                        <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#212cff' }}>
                                            <Map className="h-4 w-4 text-white" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-gray-900">Ready to build your sitemap?</p>
                                            <p className="text-xs text-gray-500 mt-0.5">I have everything I need to generate your sitemap and wireframes.</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => router.push(`/projects/${projectId}/sitemap`)}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-medium transition-all duration-200 hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                                        style={{ backgroundColor: '#212cff' }}
                                    >
                                        <Sparkles className="h-4 w-4" />
                                        Create Sitemap &amp; Wireframe
                                        <ArrowRight className="h-4 w-4" />
                                    </button>
                                </div>
                            </motion.div>
                        );
                    })()}

                    {streaming && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex gap-3"
                        >
                            <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#212cff' }}>
                                <Bot className="h-4 w-4 text-white" />
                            </div>
                            <div className="bg-gray-100 border border-gray-200 rounded-2xl px-4 py-3">
                                <div className="flex gap-1.5">
                                    <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#212cff', animationDelay: "0ms" }} />
                                    <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#212cff', animationDelay: "150ms" }} />
                                    <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#212cff', animationDelay: "300ms" }} />
                                </div>
                            </div>
                        </motion.div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </ScrollArea>

            {/* Input area */}
            <div className="shrink-0 border-t border-gray-200 pt-4 mt-4 pb-2 bg-white">
                <div className="flex gap-3 items-end">
                    <Textarea
                        ref={textareaRef}
                        value={input}
                        onChange={(e) => {
                            setInput(e.target.value);
                            e.target.style.height = "auto";
                            e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder="Describe your website project..."
                        className="flex-1 min-h-[44px] max-h-[120px] bg-gray-50 border-gray-200 resize-none focus:border-[#212cff]/30 text-gray-900 placeholder:text-gray-400 transition-colors rounded-xl"
                        rows={1}
                    />
                    <Button
                        onClick={() => handleSend()}
                        disabled={!input.trim() || streaming}
                        size="icon"
                        className="h-11 w-11 rounded-xl text-white shadow-lg shadow-[#212cff]/20 disabled:opacity-50 disabled:shadow-none transition-all"
                        style={{ backgroundColor: '#212cff' }}
                    >
                        {streaming ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                    </Button>
                </div>

                {/* Helper actions */}
                {messages.length > 0 && !streaming && (
                    <div className="grid grid-cols-3 items-center mt-3">
                        <div />
                        <button
                            onClick={() => handleSend("Could you provide some suggestions on how to answer?")}
                            className="flex items-center justify-center gap-1.5 text-xs text-gray-400 hover:text-[#FF4D00] transition-colors cursor-pointer"
                        >
                            <HelpCircle className="h-3.5 w-3.5" />
                            What should I write?
                        </button>
                        <button
                            onClick={() => handleSend("Skip")}
                            className="flex items-center justify-end gap-1.5 text-xs text-gray-400 hover:text-[#FF4D00] transition-colors cursor-pointer"
                        >
                            <SkipForward className="h-3.5 w-3.5" />
                            Skip question
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
