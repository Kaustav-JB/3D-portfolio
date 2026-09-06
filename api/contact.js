export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' })
    return
  }

  const body = req.body || {}
  const { name = '', email = '', message = '', botcheck = '' } = body

  // Honeypot: bots fill hidden fields. Report success without sending anything.
  if (botcheck) {
    res.status(200).json({ success: true })
    return
  }

  if (!name.trim() || !email.trim() || !message.trim()) {
    res.status(400).json({ success: false, error: 'Name, email, and message are required.' })
    return
  }

  if (!process.env.RESEND_API_KEY || !process.env.CONTACT_RECIPIENT_EMAIL) {
    console.error('RESEND_API_KEY or CONTACT_RECIPIENT_EMAIL is not set.')
    res.status(500).json({ success: false, error: 'Contact form is not configured yet.' })
    return
  }

  const html = `
    <h2>New message from the portfolio site</h2>
    <p><strong>Name:</strong> ${name}</p>
    <p><strong>Email:</strong> ${email}</p>
    <p><strong>Message:</strong></p>
    <p>${message.replace(/\n/g, '<br>')}</p>
  `

  try {
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Portfolio Contact Form <onboarding@resend.dev>',
        to: [process.env.CONTACT_RECIPIENT_EMAIL],
        reply_to: email,
        subject: `Portfolio message from ${name}`,
        html,
      }),
    })

    const rawBody = await resendResponse.text()
    let result
    try {
      result = JSON.parse(rawBody)
    } catch {
      console.error(`Resend returned a non-JSON response (status ${resendResponse.status}):`, rawBody.slice(0, 500))
      res.status(502).json({ success: false, error: 'Email delivery failed.' })
      return
    }

    if (!resendResponse.ok || !result.id) {
      console.error('Resend rejected the submission:', result)
      res.status(502).json({ success: false, error: 'Email delivery failed.' })
      return
    }

    res.status(200).json({ success: true })
  } catch (error) {
    console.error('Error sending email via Resend:', error)
    res.status(500).json({ success: false, error: 'Something went wrong sending your message.' })
  }
}
