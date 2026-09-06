import { useEffect, useRef, useState } from 'react'
import { profile } from '../content/profile'

const MAX_HISTORY_SENT = 12
const MAX_MESSAGE_LENGTH = 500

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [quota, setQuota] = useState(null)
  const inputRef = useRef(null)
  const logRef = useRef(null)
  const panelRef = useRef(null)

  const outOfMessages = quota?.remaining === 0

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  // The mobile keyboard shrinks the visual viewport but not the layout viewport, so a
  // full-screen fixed panel would keep its height and leave dead space. Track it manually.
  useEffect(() => {
    const viewport = window.visualViewport
    if (!open || !viewport) return
    if (!window.matchMedia('(max-width: 759px)').matches) return

    function syncToViewport() {
      const panel = panelRef.current
      if (!panel) return
      panel.style.height = `${viewport.height}px`
      panel.style.top = `${viewport.offsetTop}px`
      panel.classList.toggle('compact', viewport.height < 480)
      if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
    }

    syncToViewport()
    viewport.addEventListener('resize', syncToViewport)
    viewport.addEventListener('scroll', syncToViewport)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      viewport.removeEventListener('resize', syncToViewport)
      viewport.removeEventListener('scroll', syncToViewport)
      document.body.style.overflow = previousOverflow
      const panel = panelRef.current
      if (panel) {
        panel.style.height = ''
        panel.style.top = ''
        panel.classList.remove('compact')
      }
    }
  }, [open])

  useEffect(() => {
    if (!open || quota) return
    let cancelled = false
    fetch('/api/chat')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data) setQuota({ remaining: data.remaining, limit: data.limit })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [open, quota])

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [messages, open])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    const trimmed = draft.trim().slice(0, MAX_MESSAGE_LENGTH)
    if (!trimmed || sending || outOfMessages) return

    const nextMessages = [...messages, { role: 'user', content: trimmed }]
    setMessages(nextMessages)
    setDraft('')
    setSending(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages.slice(-MAX_HISTORY_SENT - 1, -1),
        }),
      })
      const data = await response.json().catch(() => ({}))

      if (typeof data.remaining === 'number') {
        setQuota({ remaining: data.remaining, limit: data.limit ?? quota?.limit })
      }

      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'The chat backend is not responding right now.')
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }])
    } catch (error) {
      setMessages((prev) => [...prev, { role: 'error', content: error.message }])
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="chat-toggle"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close chat' : "Chat with Kazaq, Kaustav's AI"}
      >
        {open ? '✕' : (
          <span className="chat-avatar" aria-hidden="true">K</span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          className="chat-panel"
          role="dialog"
          aria-label="Chat with Kazaq, Kaustav's AI"
        >
          <div className="chat-panel-head">
            <div className="chat-panel-title">
              <span className="chat-avatar" aria-hidden="true">K</span>
              <div>
                <h4>Kazaq</h4>
                <span className="chat-panel-subtitle">Kaustav's AI</span>
              </div>
            </div>
            <button
              type="button"
              className="chat-close"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
            >
              ✕
            </button>
          </div>

          <p className="chat-hint">
            <span>Kazaq knows Kaustav's resume &amp; project history.</span>
            {quota && (
              <span className={`chat-quota${outOfMessages ? ' spent' : ''}`}>
                {outOfMessages
                  ? 'No messages left'
                  : `${quota.remaining} of ${quota.limit} left`}
              </span>
            )}
          </p>

          <div className="chat-log" ref={logRef} aria-live="polite">
            {messages.length === 0 && (
              <div className="chat-row assistant">
                <span className="chat-avatar" aria-hidden="true">K</span>
                <div className="chat-msg assistant">
                  yo 👋 I'm Kazaq — I know everything about Kaustav's work. what do you wanna know?
                </div>
              </div>
            )}
            {messages.map((msg, index) => (
              <div className={`chat-row ${msg.role}`} key={index}>
                {msg.role !== 'user' && (
                  <span className="chat-avatar" aria-hidden="true">K</span>
                )}
                <div className={`chat-msg ${msg.role}`}>{msg.content}</div>
              </div>
            ))}
            {sending && (
              <div className="chat-row assistant">
                <span className="chat-avatar" aria-hidden="true">K</span>
                <div className="chat-msg assistant">typing…</div>
              </div>
            )}
          </div>

          <form className="chat-input-row" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={draft}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder={outOfMessages ? 'Message limit reached' : 'Ask something…'}
              onChange={(event) => setDraft(event.target.value)}
              disabled={sending || outOfMessages}
              aria-label="Message"
            />
            <button type="submit" disabled={sending || outOfMessages || !draft.trim()}>
              Send
            </button>
          </form>
        </div>
      )}
    </>
  )
}
