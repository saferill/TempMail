'use client';

import { useState, useEffect } from 'react';
import { Mail, Inbox, RefreshCw, Copy, Trash2, ChevronLeft, ChevronDown, Check, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateEmail, getMessageList, deleteMessage, generateUUID, EmailData, MessageData } from '@/lib/tempmail';
import { saveMessagesToDB, getMessagesFromDB, deleteMessageFromDB } from '@/lib/db';
import { ShareMessage } from '@/components/ShareMessage';

export default function TempMailApp() {
  const [visitorId, setVisitorId] = useState<string>('');
  const [emailData, setEmailData] = useState<EmailData | null>(null);
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [loadingEmail, setLoadingEmail] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [copied, setCopied] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState<number>(10000);
  
  const [selectedMessage, setSelectedMessage] = useState<MessageData | null>(null);
  
  // Mobile tab state
  const [mobileTab, setMobileTab] = useState<'home' | 'inbox'>('home');

  const fetchEmail = async (vId: string, refresh: boolean) => {
    setLoadingEmail(true);
    try {
      const data = await generateEmail(vId, refresh);
      setEmailData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingEmail(false);
    }
  };

  const fetchMessages = async (vId: string, showLoading: boolean) => {
    if (showLoading) setLoadingMessages(true);
    try {
      const msgs = await getMessageList(vId);
      setMessages(msgs);
      await saveMessagesToDB(vId, msgs);
    } catch (e) {
      console.error(e);
      const dbMsgs = await getMessagesFromDB(vId);
      if (dbMsgs.length > 0) {
         setMessages(dbMsgs);
      }
    } finally {
      if (showLoading) setLoadingMessages(false);
    }
  };

  useEffect(() => {
    const storedId = localStorage.getItem('tempmail_visitor_id');
    const vId = storedId || generateUUID();
    if (!storedId) {
      localStorage.setItem('tempmail_visitor_id', vId);
    }
    setVisitorId(vId);
    
    getMessagesFromDB(vId).then(dbMsgs => {
      if (dbMsgs && dbMsgs.length > 0) {
        setMessages(dbMsgs);
      }
    });

    fetchEmail(vId, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!visitorId) return;

    let interval: NodeJS.Timeout;
    if (!selectedMessage) {
      fetchMessages(visitorId, true);
      if (refreshInterval > 0) {
        interval = setInterval(() => {
          fetchMessages(visitorId, false);
        }, refreshInterval);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visitorId, selectedMessage, refreshInterval]);

  const handleCopy = () => {
    if (emailData?.address) {
      navigator.clipboard.writeText(emailData.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDelete = async (msgId: string) => {
    setMessages(msgs => msgs.filter(m => m.id !== msgId));
    if (selectedMessage?.id === msgId) {
      setSelectedMessage(null);
    }
    await deleteMessage(visitorId, msgId);
    await deleteMessageFromDB(msgId);
  };

  return (
    <div className="flex flex-col min-h-[100dvh] w-full bg-zinc-950 text-zinc-50 font-sans overflow-y-auto custom-scrollbar">
      {/* Top Header */}
      <header className="px-6 py-5 border-b border-zinc-800/50 flex items-center justify-between bg-zinc-950/80 backdrop-blur-md z-20 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-zinc-100 text-zinc-950 flex items-center justify-center rounded-lg">
            <Mail size={18} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-zinc-100">TempMail Pro</h1>
            <p className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase">Utility</p>
          </div>
        </div>
        
        {/* Desktop Only Navigation / Status */}
        <div className="hidden md:flex items-center gap-4 text-sm font-medium text-zinc-400">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
          <span className="text-emerald-400">Online</span>
        </div>
        
        {/* Mobile Tab Switcher */}
        <div className="md:hidden flex bg-zinc-900 rounded-lg p-1 border border-zinc-800/50">
          <button 
            onClick={() => setMobileTab('home')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${mobileTab === 'home' ? 'bg-zinc-800 text-zinc-100 shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            Email
          </button>
          <button 
            onClick={() => setMobileTab('inbox')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${mobileTab === 'inbox' ? 'bg-zinc-800 text-zinc-100 shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            Inbox
            {messages.length > 0 && (
              <span className="bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded text-[10px] font-mono leading-none">
                {messages.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Split Layout */}
      <main className="h-[85vh] min-h-[600px] shrink-0 flex flex-col md:flex-row overflow-hidden relative border-b border-zinc-800/50">
        
        {/* Left Panel: Email Generator (Visible on desktop, toggled on mobile) */}
        <div className={`w-full md:w-[40%] lg:w-[35%] flex-shrink-0 flex flex-col border-r border-zinc-800/50 bg-zinc-950/50 p-6 overflow-y-auto ${mobileTab === 'home' ? 'block' : 'hidden md:flex'}`}>
          <div className="max-w-md mx-auto w-full pt-4 md:pt-12">
            <div className="mb-8">
              <h2 className="text-3xl font-medium tracking-tight mb-3">Temporary Address</h2>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-[40ch]">
                Your disposable email is ready. Use it to sign up safely and keep your main inbox clean.
              </p>
            </div>

            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 mb-6">
              <label className="text-[11px] font-mono uppercase tracking-widest text-zinc-500 mb-3 block">
                Current Address
              </label>
              
              {loadingEmail ? (
                <div className="h-10 bg-zinc-800/50 animate-pulse rounded-lg w-3/4 mb-6"></div>
              ) : (
                <div className="text-lg md:text-xl font-mono text-zinc-100 break-all mb-6 selection:bg-emerald-500/30 selection:text-emerald-200">
                  {emailData?.address || 'Error generating...'}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleCopy}
                  className="flex-1 flex items-center justify-center gap-2 bg-zinc-100 text-zinc-950 hover:bg-white py-3 px-4 rounded-xl font-medium transition-all active:scale-95 shadow-[0_1px_2px_rgba(0,0,0,0.1)]"
                >
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                
                <button
                  onClick={() => fetchEmail(visitorId, true)}
                  disabled={loadingEmail}
                  className="flex items-center justify-center bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 py-3 px-4 rounded-xl transition-all active:scale-95 disabled:opacity-50"
                  title="Generate New Address"
                >
                  <RefreshCw size={18} className={loadingEmail ? "animate-spin text-zinc-500" : ""} />
                </button>
              </div>
            </div>

            <div className="flex gap-3 items-start p-4 bg-zinc-900/30 border border-zinc-800/50 rounded-xl">
              <Info className="text-emerald-500 shrink-0 mt-0.5" size={18} />
              <div className="text-xs text-zinc-400 leading-relaxed">
                <strong className="text-zinc-300 font-medium block mb-1">Privacy Notice</strong>
                Addresses and emails expire automatically. Do not use for banking, crypto, or important accounts. Access cannot be recovered once changed.
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Inbox & Reading (Visible on desktop, toggled on mobile) */}
        <div className={`flex-1 flex flex-col bg-zinc-950 relative ${mobileTab === 'inbox' ? 'flex' : 'hidden md:flex'}`}>
          <AnimatePresence mode="wait">
            {selectedMessage ? (
              // Message Reading View
              <motion.div
                key="reading-view"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="absolute inset-0 z-10 flex flex-col bg-zinc-950"
              >
                <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800/50 bg-zinc-950/80 backdrop-blur-md">
                  <button 
                    onClick={() => setSelectedMessage(null)}
                    className="flex items-center gap-2 text-zinc-400 hover:text-zinc-100 font-medium transition-colors text-sm"
                  >
                    <ChevronLeft size={18} />
                    Back
                  </button>
                  <div className="flex items-center gap-3">
                    <ShareMessage message={selectedMessage} />
                    <button 
                      onClick={() => handleDelete(selectedMessage.id)}
                      className="text-zinc-500 hover:text-rose-400 p-2 hover:bg-rose-400/10 rounded-lg transition-colors"
                      title="Delete Message"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                  <div className="max-w-3xl mx-auto">
                    <h2 className="text-2xl font-semibold text-zinc-100 mb-6 leading-tight break-words">
                      {selectedMessage.subject}
                    </h2>
                    
                    <div className="flex items-center gap-4 pb-6 border-b border-zinc-800/50 mb-6">
                      <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 font-medium text-lg flex-shrink-0">
                        {(selectedMessage.fromName || selectedMessage.fromAddress || '?').charAt(0).toUpperCase()}
                      </div>
                      <div className="flex flex-col overflow-hidden min-w-0">
                        <span className="font-medium text-zinc-100 truncate pr-2">
                          {selectedMessage.fromName || selectedMessage.fromAddress}
                        </span>
                        <span className="text-xs font-mono text-zinc-500 truncate pr-2">
                          {selectedMessage.fromAddress}
                        </span>
                      </div>
                      <div className="ml-auto text-xs font-mono text-zinc-500 whitespace-nowrap">
                         {new Date(selectedMessage.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </div>
                    </div>

                    <div className="prose prose-invert prose-zinc max-w-none break-words bg-white text-zinc-950 p-6 rounded-xl overflow-hidden shadow-sm" 
                         dangerouslySetInnerHTML={{ __html: selectedMessage.content }} />
                  </div>
                </div>
              </motion.div>
            ) : (
              // Inbox List View
              <motion.div
                key="inbox-list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col h-full"
              >
                <div className="px-6 py-4 flex items-center justify-between border-b border-zinc-800/50">
                  <h2 className="text-lg font-medium text-zinc-100 flex items-center gap-2">
                    Inbox
                    <span className="bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded text-[11px] font-mono">
                      {messages.length}
                    </span>
                  </h2>
                  
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <select 
                        value={refreshInterval} 
                        onChange={(e) => setRefreshInterval(Number(e.target.value))}
                        className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium rounded-lg pl-3 pr-8 py-2 outline-none border border-zinc-800 appearance-none cursor-pointer transition-colors"
                      >
                        <option value={0}>Auto: Off</option>
                        <option value={5000}>Auto: 5s</option>
                        <option value={10000}>Auto: 10s</option>
                        <option value={30000}>Auto: 30s</option>
                      </select>
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                        <ChevronDown size={14} />
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => fetchMessages(visitorId, true)} 
                      className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-colors text-zinc-300 active:scale-95"
                    >
                      <RefreshCw size={16} className={loadingMessages ? "animate-spin text-zinc-500" : ""} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar bg-zinc-950">
                  {loadingMessages && messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-zinc-500">
                      <RefreshCw size={24} className="animate-spin mb-4" />
                      <p className="text-sm font-medium">Checking messages...</p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center px-6">
                      <div className="w-16 h-16 rounded-full bg-zinc-900/50 border border-zinc-800 flex items-center justify-center mb-5 text-zinc-700">
                        <Inbox size={24} strokeWidth={1.5} />
                      </div>
                      <p className="text-zinc-300 font-medium mb-1">Your inbox is empty</p>
                      <p className="text-sm text-zinc-500 max-w-[30ch]">
                        Waiting for incoming emails. They will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-zinc-800/50">
                      {messages.map((msg, idx) => (
                         <div 
                           key={msg.id}
                           onClick={() => setSelectedMessage(msg)}
                           className="px-6 py-5 hover:bg-zinc-900/50 cursor-pointer transition-colors group flex gap-4"
                         >
                            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 font-medium flex-shrink-0 text-sm group-hover:bg-zinc-800 transition-colors">
                                {(msg.fromName || msg.fromAddress || "?").charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                               <div className="flex justify-between items-baseline mb-1">
                                 <span className="font-medium text-zinc-200 truncate pr-4">{msg.fromName || msg.fromAddress}</span>
                                 <span className="text-[11px] font-mono text-zinc-500 flex-shrink-0 group-hover:text-emerald-500 transition-colors">
                                   {new Date(msg.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                 </span>
                               </div>
                               <span className="text-sm text-zinc-400 truncate font-medium mb-0.5">{msg.subject}</span>
                               <span className="text-xs text-zinc-600 truncate">{msg.preview}</span>
                            </div>
                         </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Information Section */}
      <section className="max-w-6xl mx-auto w-full px-6 py-20 grid grid-cols-1 md:grid-cols-3 gap-12">
        <div className="md:col-span-2">
          <h3 className="text-xl font-semibold text-zinc-100 mb-6">Tentang TempMail Pro</h3>
          <p className="text-zinc-400 leading-relaxed mb-10 max-w-[65ch]">
            Layanan penyedia email sementara (disposable email) untuk menerima pesan tanpa mendaftarkan email asli Anda. Sangat cocok untuk menghindari spam, iklan promosi, dan menjaga privasi kotak masuk utama Anda dari pihak ketiga.
          </p>

          <h3 className="text-xl font-semibold text-zinc-100 mb-6">Cara Penggunaan</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800/50 hover:border-zinc-700 transition-colors">
              <span className="text-emerald-500 font-mono text-sm mb-3 block">01</span>
              <h4 className="font-medium text-zinc-200 mb-2">Salin Alamat Email</h4>
              <p className="text-sm text-zinc-500 leading-relaxed">Gunakan email yang tersedia di panel sebelah kiri untuk mendaftar di situs web atau aplikasi apa pun yang Anda inginkan.</p>
            </div>
            <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800/50 hover:border-zinc-700 transition-colors">
              <span className="text-emerald-500 font-mono text-sm mb-3 block">02</span>
              <h4 className="font-medium text-zinc-200 mb-2">Terima Pesan</h4>
              <p className="text-sm text-zinc-500 leading-relaxed">Buka panel inbox di sebelah kanan untuk melihat email verifikasi atau OTP yang masuk secara otomatis. Anda tidak perlu memuat ulang halaman.</p>
            </div>
          </div>
        </div>

        <div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sticky top-8">
            <div className="flex items-center gap-2 mb-5 text-rose-400">
              <Info size={18} />
              <h3 className="font-semibold text-zinc-100">Disclaimer & Kebijakan</h3>
            </div>
            <ul className="space-y-4 text-sm text-zinc-400 leading-relaxed">
              <li className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500/50 mt-1.5 shrink-0"></div>
                <span>Email ini bersifat <strong className="text-zinc-300">sementara</strong> dan akan kedaluwarsa beserta seluruh pesannya.</span>
              </li>
              <li className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500/50 mt-1.5 shrink-0"></div>
                <span><strong className="text-zinc-300">JANGAN</strong> gunakan untuk mendaftar akun perbankan, aset kripto, atau media sosial yang penting.</span>
              </li>
              <li className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-rose-500/50 mt-1.5 shrink-0"></div>
                <span>Akses email tidak dapat dipulihkan kembali jika sudah diganti atau dihapus dari cache peramban Anda.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 text-center text-zinc-600 text-xs font-mono border-t border-zinc-800/50">
        &copy; {new Date().getFullYear()} safe_rill. Hak cipta dilindungi.
      </footer>
    </div>
  );
}
