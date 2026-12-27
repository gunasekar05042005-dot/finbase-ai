import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUp,
  ArrowUpRight,
  ArrowLeftRight,
  Banknote,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  Copy,
  CreditCard,
  FileText,
  Landmark,
  Menu,
  MessageCircle,
  MessageSquare,
  Minus,
  Moon,
  PanelLeft,
  PiggyBank,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react'
import Artwork from './Artwork'
import './style.css'

const topics = [
  [
    'Credit cards',
    CreditCard,
    'What is the foreign currency markup fee on the FinBase Metal card?',
    3,
    '#62ebbe',
  ],
  [
    'Personal loans',
    Banknote,
    'What are the personal loan foreclosure charges?',
    5,
    '#aba0ff',
  ],
  [
    'Fixed deposits',
    PiggyBank,
    'What are the fixed deposit rates for senior citizens?',
    1,
    '#f6bc77',
  ],
  [
    'Payments & UPI',
    ArrowLeftRight,
    'When will a failed UPI transaction be reversed?',
    2,
    '#83c2ff',
  ],
  ['Savings accounts', Landmark, 'When is savings account interest credited?', 4, '#f69ab4'],
  [
    'KYC & security',
    ShieldCheck,
    'What documents are required to complete Video KYC verification?',
    6,
    '#6bdbe5',
  ],
]
const uid = () => crypto.randomUUID()
const fresh = () => ({ id: uid(), turns: [] })

function Modal({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inside">
        <div className="bar">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function Welcome({ ask }) {
  return (
    <div className="welcome">
      <div className="hero">
        <div className="eyebrow">
          <Sparkles size={17} /> FINBASE AI
        </div>
        <h1>
          How can I help you<span>?</span>
        </h1>
        <p>Ask about FinBase products, fees and policies.</p>
        <Artwork />
      </div>
      <div className="topicsTitle">Suggested questions</div>
      <div className="grid">
        {topics.map(([title, Icon, question, , tone]) => (
          <button
            className="tile"
            key={title}
            onClick={() => ask(question)}
            style={{ '--tone': tone }}
          >
            <div className="tileHead">
              <span className="badge">
                <Icon size={20} />
              </span>
              <ArrowUpRight className="arrow" size={17} />
            </div>
            <strong>{title}</strong>
            <span className="example">{question}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function Turn({ turn: t, again, toggle, show, blocked }) {
  const [copied, setCopied] = useState('')
  const data = t.data
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        [
          data.answer,
          ...data.sources.map((s) => '[' + s.id + '] ' + s.document + ', p. ' + s.page),
        ].join('\n'),
      )
      setCopied('Copied')
    } catch {
      setCopied('Select text to copy')
    }
    setTimeout(() => setCopied(''), 2200)
  }
  return (
    <article>
      <div className="mine">
        {t.question}
        {t.topic && <small>Following up on “{t.topic}”</small>}
      </div>
      <div className="identity">
        <img src="/finbase.svg" alt="" />
        FinBase AI
      </div>
      {t.wait && (
        <div role="status" className="loading">
          Checking the policies
          <i />
          <i />
          <i />
        </div>
      )}
      {t.error && (
        <div className="error" role="alert">
          {t.error}
          <button disabled={blocked} onClick={again}>
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      )}
      {data && (
        <>
          <div className="answer">
            {data.answer.split(/(\[S\d+\])/g).map((part, i) => {
              const source = data.sources.find((s) => part === '[' + s.id + ']')
              return source ? (
                <button key={i} className="inline" onClick={() => show(source)}>
                  {part}
                </button>
              ) : (
                part
              )
            })}
          </div>
          {data.sources.length > 0 && (
            <div className="sources">
              {data.sources.map((s) => (
                <button key={s.id} onClick={() => show(s)}>
                  <FileText size={15} />
                  {s.id} · {s.document} · p. {s.page}
                </button>
              ))}
            </div>
          )}
          <div className="tools">
            <button onClick={copy} title="Copy answer" aria-label="Copy answer">
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied}
            </button>
            <button
              onClick={toggle}
              aria-pressed={!!t.saved}
              title="Save answer"
              aria-label="Save answer"
            >
              <Bookmark size={16} fill={t.saved ? 'currentColor' : 'none'} />
              {t.saved ? 'Saved' : ''}
            </button>
          </div>
        </>
      )}
    </article>
  )
}

function App() {
  const [chats, setChats] = useState(() => [fresh()])
  const [active, setActive] = useState(chats[0].id)
  const [drawer, setDrawer] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [light, setLight] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [status, setStatus] = useState('Checking')
  const [draft, setDraft] = useState('')
  const [follow, setFollow] = useState(false)
  const view = useRef(null),
    input = useRef(null),
    requests = useRef(new Map())
  const chat = chats.find((c) => c.id === active)
  const last = chat.turns.at(-1)
  const pending = chat.turns.some((t) => t.wait)
  const previous = last?.data?.grounded ? last.topic || last.question : ''
  const topic = follow ? previous : ''
  const encodeQuestion = (q, context) =>
    context ? 'Previous topic (for context only): ' + context + '\nCurrent question: ' + q : q
  const available = 1000 - encodeQuestion('', topic).length
  const saved = chats.flatMap((c) =>
    c.turns.filter((t) => t.saved).map((t) => ({ ...t, chat: c.id })),
  )

  async function health() {
    try {
      const response = await fetch('/health', {
        signal: AbortSignal.timeout(4500),
        cache: 'no-store',
      })
      setStatus(
        response.ok && (await response.json()).status === 'ok' ? 'Connected' : 'Offline',
      )
    } catch {
      setStatus('Offline')
    }
  }
  useEffect(() => {
    health()
    const timer = setInterval(health, 30000)
    const escape = (e) => {
      if (e.key === 'Escape') setDrawer(false)
    }
    window.addEventListener('keydown', escape)
    return () => {
      clearInterval(timer)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  useEffect(() => {
    view.current.scrollTop = view.current.scrollHeight
    if (!last) view.current.scrollTop = 0
  }, [active, chat.turns.length, pending])
  useEffect(() => {
    input.current.style.height = 'auto'
    input.current.style.height = input.current.scrollHeight + 'px'
  }, [draft])

  function openChat(id) {
    setActive(id)
    setDrawer(false)
    setDialog(null)
    setDraft('')
    setFollow(false)
  }
  function start() {
    const empty = chats.find((c) => !c.turns.length)
    if (empty) openChat(empty.id)
    else {
      const c = fresh()
      setChats((old) => [c, ...old])
      openChat(c.id)
    }
    input.current.focus()
  }
  function update(cid, id, patch) {
    setChats((old) =>
      old.map((c) =>
        c.id === cid
          ? { ...c, turns: c.turns.map((t) => (t.id === id ? { ...t, ...patch } : t)) }
          : c,
      ),
    )
  }
  function clear() {
    requests.current.forEach((c) => c.abort())
    requests.current.clear()
    const empty = fresh()
    setChats([empty])
    openChat(empty.id)
  }
  async function send(text, retry) {
    const question = text.trim(),
      cid = active
    const context = retry ? retry.topic : topic
    const query = encodeQuestion(question, context)
    if (!question || query.length > 1000 || pending || requests.current.has(cid)) return
    const turn = retry || { id: uid(), question, topic: context, wait: true }
    if (retry) update(cid, turn.id, { error: '', wait: true })
    else {
      setChats((old) =>
        old.map((c) => (c.id === cid ? { ...c, turns: [...c.turns, turn] } : c)),
      )
      setDraft('')
      setFollow(false)
    }
    setDialog(null)
    setDrawer(false)
    const ctrl = new AbortController()
    requests.current.set(cid, ctrl)
    const timer = setTimeout(() => ctrl.abort(), 90000)
    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: query }),
        signal: ctrl.signal,
      })
      if (!resp.ok) throw new Error(String(resp.status))
      const data = await resp.json()
      if (!data.answer || !Array.isArray(data.sources)) throw new Error('format')
      update(cid, turn.id, { wait: false, data })
      setStatus('Connected')
    } catch (e) {
      const message = ctrl.signal.aborted
        ? 'The request timed out.'
        : e.message === '422'
          ? 'Check your question and its length.'
          : e.message === '503'
            ? 'FinBase is temporarily unavailable. Your question is saved.'
            : 'Could not get an answer. Check that FastAPI is running on port 8000.'
      update(cid, turn.id, { wait: false, error: message })
      health()
    } finally {
      clearTimeout(timer)
      requests.current.delete(cid)
    }
  }

  return (
    <div className={'app' + (light ? ' light' : '') + (collapsed ? ' collapsed' : '')}>
      {drawer && (
        <button aria-label="Dismiss menu" className="shade" onClick={() => setDrawer(false)} />
      )}
      <aside className={drawer ? 'opened' : ''}>
        <div className="brand">
          <img src="/finbase.svg" alt="" />
          FinBase
          <button
            className="icon phone"
            aria-label="Close menu"
            onClick={() => setDrawer(false)}
          >
            <X />
          </button>
        </div>
        <button className="primary" onClick={start}>
          <Plus size={19} />
          New chat
        </button>
        <nav>
          <button onClick={() => setDialog('library')}>
            <BookOpen />
            Policy library<span className="count">6</span>
          </button>
          <button onClick={() => setDialog('saved')}>
            <Bookmark />
            Saved answers{saved.length > 0 && <span className="count">{saved.length}</span>}
          </button>
        </nav>
        <div className="recent">
          <div className="smallTitle">Recent chats</div>
          {chats.every((c) => !c.turns.length) ? (
            <div className="empty">
              <MessageCircle size={20} />
              Your chats will appear here
            </div>
          ) : (
            chats
              .filter((c) => c.turns.length)
              .map((c) => (
                <button
                  className={active === c.id ? 'selected' : ''}
                  key={c.id}
                  onClick={() => openChat(c.id)}
                >
                  <MessageSquare size={16} />
                  <span>{c.turns[0].question}</span>
                </button>
              ))
          )}
        </div>
        <div className="bottom">
          {chats.some((c) => c.turns.length > 0) && (
            <button onClick={() => setDialog('clear')}>
              <Trash2 />
              Clear history
            </button>
          )}
          <button onClick={() => setDialog('help')}>
            <CircleHelp />
            Help & privacy
          </button>
          <button onClick={() => setLight(!light)}>
            {light ? <Moon /> : <Sun />}
            {light ? 'Dark' : 'Light'} mode
          </button>
        </div>
      </aside>
      <main>
        <header>
          <button
            className="icon desktop"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            <PanelLeft />
          </button>
          <button
            className="icon phone"
            onClick={() => setDrawer(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
          <span className="divider"></span>
          <b className="desktop">Support assistant</b>
          <b className="phone">FinBase</b>
          <button onClick={health} className={'status ' + status} title="Check API connection">
            <i />
            {status}
          </button>
          <button className="icon newSmall" aria-label="Start new chat" onClick={start}>
            <Plus />
          </button>
        </header>
        <div ref={view} className="scroll">
          {last ? (
            <section className="inner chat" aria-live="polite">
              {chat.turns.map((t) => (
                <Turn
                  key={t.id}
                  turn={t}
                  blocked={pending}
                  again={() => send(t.question, t)}
                  toggle={() => update(active, t.id, { saved: !t.saved })}
                  show={setDialog}
                />
              ))}
            </section>
          ) : (
            <section className="inner landing">
              <Welcome ask={send} />
            </section>
          )}
        </div>
        <footer className="inner">
          {previous && !pending && previous.length < 850 && (
            <button
              className={'follow' + (follow ? ' chosen' : '')}
              aria-pressed={follow}
              onClick={() => setFollow(!follow)}
            >
              {follow ? <Minus size={14} /> : <Plus size={14} />}{' '}
              {follow ? 'Using previous topic' : 'Use previous topic for a follow-up'}
            </button>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(draft)
            }}
          >
            <Sparkles className="askIcon" size={22} />
            <textarea
              ref={input}
              rows={1}
              value={draft}
              maxLength={1000}
              aria-label="Ask FinBase"
              placeholder="Ask a question about FinBase…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  send(draft)
                }
              }}
            />
            {draft.length > available - 100 && <small>{available - draft.length}</small>}
            <button
              className="send"
              type="submit"
              disabled={pending || !draft.trim() || draft.length > available}
              aria-label="Send question"
            >
              <ArrowUp size={21} />
            </button>
          </form>
          <div className="notice">
            <ShieldCheck size={14} /> Never share PINs, passwords or one-time codes.
          </div>
        </footer>
      </main>
      {dialog && (
        <Modal
          close={() => setDialog(null)}
          title={
            typeof dialog === 'object'
              ? 'Source details'
              : {
                  library: 'Policy library',
                  saved: 'Saved answers',
                  help: 'Help & privacy',
                  clear: 'Clear history?',
                }[dialog]
          }
        >
          {dialog === 'library' && (
            <>
              <p>Choose a document to prepare a sample question.</p>
              {topics
                .slice()
                .sort((a, b) => a[3] - b[3])
                .map(([title, Icon, q, n]) => (
                  <button
                    className="row"
                    key={n}
                    onClick={() => {
                      start()
                      setDraft(q)
                      setTimeout(() => input.current.focus(), 0)
                    }}
                  >
                    <Icon />
                    <span>
                      {title}
                      <small>sample_{n}.pdf</small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
            </>
          )}
          {dialog === 'saved' &&
            (saved.length ? (
              saved.map((t) => (
                <div className="saveItem" key={t.id}>
                  <b>{t.question}</b>
                  <p>{t.data.answer}</p>
                  <button onClick={() => openChat(t.chat)}>Open chat</button>
                  <button onClick={() => update(t.chat, t.id, { saved: false })}>
                    Remove
                  </button>
                </div>
              ))
            ) : (
              <p>
                Select the bookmark under a response to keep it here until you refresh or close
                this tab.
              </p>
            ))}
          {dialog === 'help' && (
            <>
              <h3>Asking a question</h3>
              <p>
                Select a suggestion or type a question. Press Enter to send, or Shift + Enter
                for a new line.
              </p>
              <p>
                For a related question, choose “Use previous topic” to include your earlier
                question in the next search.
              </p>
              <h3>Check your sources</h3>
              <p>
                Select a citation for the PDF name and page. Verify important details in the
                original policy. This demo cannot access individual accounts.
              </p>
              <h3>Privacy</h3>
              <p>
                Chats and bookmarks are kept in this tab’s memory until a refresh or close.
                Questions and retrieved passages may be sent to Gemini by the server. Do not
                enter personal or account information.
              </p>
            </>
          )}
          {dialog === 'clear' && (
            <>
              <p>Remove all chats and saved answers from this tab? This cannot be undone.</p>
              <button className="primary" onClick={clear}>
                Clear chats and saved answers
              </button>
            </>
          )}
          {typeof dialog === 'object' && (
            <>
              <h3>{dialog.category}</h3>
              <p>
                {dialog.document} · Page {dialog.page}
              </p>
              <p>
                Retrieval similarity: {dialog.similarity.toFixed(4)}. This measures how closely
                the passage matches your question. It does not measure answer accuracy.
              </p>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')).render(<App />)
