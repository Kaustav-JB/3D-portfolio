import { useEffect, useRef, useState } from 'react'
import { profile } from '../content/profile'
import { Footer } from './Footer'

const initialForm = { name: '', email: '', message: '', botcheck: '' }

export function Contact() {
  const [form, setForm] = useState(initialForm)
  const [status, setStatus] = useState('idle') // idle | sending | success | error
  const [errorMessage, setErrorMessage] = useState('')
  const modalCloseRef = useRef(null)

  const showModal = status === 'success' || status === 'error'

  function closeModal() {
    setStatus('idle')
  }

  useEffect(() => {
    if (!showModal) return
    modalCloseRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') closeModal()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [showModal])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus('sending')
    setErrorMessage('')

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Something went wrong sending your message.')
      }

      setStatus('success')
      setForm(initialForm)
    } catch (error) {
      setStatus('error')
      setErrorMessage(error.message)
    }
  }

  return (
    <section className="contact" id="contact">
      <div className="shell">
        <div className="contact-grid">
          <div>
            <span className="eyebrow" style={{ color: '#a4a39b' }}>
              05 / Contact
            </span>
            <h2>
              Have a useful problem?
              <br />
              <em>Let's build it.</em>
            </h2>
          </div>

          <div>
            <form className="contact-form" onSubmit={handleSubmit}>
              <input
                className="honeypot"
                type="text"
                name="botcheck"
                tabIndex={-1}
                autoComplete="off"
                value={form.botcheck}
                onChange={handleChange}
                aria-hidden="true"
              />
              <div className="field">
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={form.name}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                />
              </div>
              <div className="field">
                <label htmlFor="message">Message</label>
                <textarea
                  id="message"
                  name="message"
                  required
                  value={form.message}
                  onChange={handleChange}
                />
              </div>
              <button className="button" type="submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : 'Send message'} <span>↗</span>
              </button>
            </form>
          </div>
        </div>

        <Footer />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className={`modal-box${status === 'error' ? ' error' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" className="modal-close" onClick={closeModal} aria-label="Close">
              ✕
            </button>
            {status === 'success' ? (
              <>
                <h3 id="contact-modal-title">Message sent</h3>
                <p>Sent — I'll get back to you soon.</p>
              </>
            ) : (
              <>
                <h3 id="contact-modal-title">Couldn't send that</h3>
                <p>
                  {errorMessage || 'Something went wrong.'} Email me directly at{' '}
                  <a href={`mailto:${profile.email}`}>{profile.email}</a> instead.
                </p>
              </>
            )}
            <button type="button" className="button" ref={modalCloseRef} onClick={closeModal}>
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
