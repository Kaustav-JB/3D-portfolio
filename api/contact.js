function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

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

  const safeName = escapeHtml(name.trim())
  const safeEmail = escapeHtml(email.trim())
  const safeMessage = escapeHtml(message.trim()).replace(/\r?\n/g, '<br>')
  const sentAt = new Date().toUTCString()

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4f4f7;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f7;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
            <tr>
              <td style="background:#4f46e5;padding:24px 32px;">
                <p style="margin:0;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#c7d2fe;">Portfolio contact form</p>
                <h1 style="margin:6px 0 0;font-size:20px;font-weight:600;color:#ffffff;">New message from ${safeName}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 8px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#374151;">
                  <tr>
                    <td style="padding:6px 0;width:72px;color:#6b7280;">Name</td>
                    <td style="padding:6px 0;font-weight:600;color:#111827;">${safeName}</td>
                  </tr>
                  <tr>
                    <td style="padding:6px 0;width:72px;color:#6b7280;">Email</td>
                    <td style="padding:6px 0;"><a href="mailto:${safeEmail}" style="color:#4f46e5;text-decoration:none;font-weight:600;">${safeEmail}</a></td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 8px;">
                <p style="margin:0 0 8px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#6b7280;">Message</p>
                <div style="background:#f9fafb;border-left:3px solid #4f46e5;border-radius:6px;padding:16px 18px;font-size:15px;line-height:1.6;color:#111827;">${safeMessage}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 32px;">
                <a href="mailto:${safeEmail}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 20px;border-radius:8px;">Reply to ${safeName}</a>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;border-top:1px solid #e5e7eb;font-size:12px;color:#9ca3af;">
                Sent ${sentAt} via your portfolio site.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = `New message from the portfolio site\n\nName: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}\n`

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
        text,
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
