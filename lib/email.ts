import {
  WINTER_SCHOOL_SOCIAL_LINKS,
  type QngSocialLink,
} from './qng-social-links';

/**
 * QNexus — Email Service (Nodemailer + Gmail SMTP)
 *
 * Clean, modern white-themed templates designed for maximum readability,
 * authentic human tone, and email client compatibility.
 */

export async function createEmailTransporter() {
  const user = process.env.EMAIL_FROM;
  const pass = process.env.EMAIL_PASS;

  if (!user || !pass) {
    return null;
  }

  try {
    const nodemailer = await import('nodemailer');
    return nodemailer.default.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
  } catch {
    console.warn('[Email] nodemailer not installed or unavailable.');
    return null;
  }
}

async function createTransporter() {
  return createEmailTransporter();
}

export async function sendTeamApplicationEmail(to: string, name: string) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping team application email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const html = `<!DOCTYPE html>
<html lang="en"><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Arial,sans-serif;color:#1e293b">
  <table role="presentation" width="100%" style="max-width:580px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px">
    <tr><td style="padding:32px 36px">
      <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display:block;margin-bottom:28px" />
      <p style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#64748b">Team application received</p>
      <h1 style="font-size:24px;color:#0f172a">Thank you, ${safeName}</h1>
      <p style="font-size:15px;line-height:1.6;color:#475569">We received your application to join the Quantum Nexus Global team. Our team will review your responses and get back to you after the review.</p>
      <p style="font-size:15px;line-height:1.6;color:#475569">Thank you for offering your time and skills to help grow the quantum community.</p>
      <p style="font-size:14px;color:#64748b;margin-top:28px">— The Quantum Nexus Global Team</p>
    </td></tr>
  </table>
</body></html>`;
  const text = `Thank you, ${name}!

We received your application to join the Quantum Nexus Global team. Our team will review your responses and get back to you after the review.

— The Quantum Nexus Global Team`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: 'Your Quantum Nexus Global team application was received',
      html,
      text,
    });
    return true;
  } catch (error) {
    console.error('[Email] Failed to send team application email:', error);
    return false;
  }
}

export function escapeHtml(str?: string | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ─────────────────────────────────────────────────────────────────
// Winter School → Confirmation sent to applicant after submitting
// the QuantumXAI Winter School application form
// ─────────────────────────────────────────────────────────────────
export async function sendWinterSchoolApplicationEmail(
  to: string,
  name: string,
  details: { primaryInterest: string; winternshipInterest: string; institution: string },
) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping winter school email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 0;font-size:13px;color:#64748b;width:45%">${label}</td><td style="padding:6px 0;font-size:13px;color:#0f172a;font-weight:600">${escapeHtml(value)}</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en"><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Arial,sans-serif;color:#1e293b">
  <table role="presentation" width="100%" style="max-width:580px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px">
    <tr><td style="padding:32px 36px">
      <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display:block;margin-bottom:28px" />
      <p style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#64748b">QuantumXAI Winter School · Application received</p>
      <h1 style="font-size:24px;color:#0f172a">Thank you, ${safeName}</h1>
      <p style="font-size:15px;line-height:1.6;color:#475569">We have received your application for the <strong>QuantumXAI Winter School</strong>. Our team will review it and email you about the next steps.</p>
      <table role="presentation" width="100%" style="margin:20px 0;padding:14px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px">
        ${row('Institution', details.institution)}
        ${row('Primary interest', details.primaryInterest)}
        ${row('Research Winternship interest', details.winternshipInterest)}
      </table>
      <p style="font-size:14px;line-height:1.6;color:#475569">There is nothing more you need to do right now. Please keep an eye on this inbox (and your spam folder) for updates.</p>
      <p style="font-size:14px;color:#64748b;margin-top:28px">— The Quantum Nexus Global Team</p>
    </td></tr>
  </table>
</body></html>`;
  const text = `Thank you, ${name}!

We have received your application for the QuantumXAI Winter School. Our team will review it and email you about the next steps.

Institution: ${details.institution}
Primary interest: ${details.primaryInterest}
Research Winternship interest: ${details.winternshipInterest}

There is nothing more you need to do right now. Please keep an eye on this inbox (and your spam folder) for updates.

— The Quantum Nexus Global Team`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: 'Your QuantumXAI Winter School application was received',
      html,
      text,
    });
    return true;
  } catch (error) {
    console.error('[Email] Failed to send winter school email:', error);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 1. Welcome Email → Sent to applicant after filling the Join Us form
// ─────────────────────────────────────────────────────────────────
export async function sendWelcomeEmail(to: string, name: string) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping welcome email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const whatsappLink = process.env.WHATSAPP_LINK || 'https://chat.whatsapp.com/your-group-invite';
  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to Quantum Nexus Global</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 32px 36px 24px; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display: block; max-width: 140px; height: auto;" />
                  </td>
                  <td align="right">
                    <span style="display: inline-block; background-color: #eef2ff; color: #4338ca; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; padding: 4px 10px; border-radius: 9999px;">
                      Community
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 16px; line-height: 1.3;">
                Welcome to Quantum Nexus Global, ${safeName}
              </h1>
              
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 18px;">
                Thank you for applying to join <strong>Quantum Nexus Global (QNexus)</strong>. We are a student-first, open quantum computing initiative bringing together learners, researchers, and professionals to build real-world quantum literacy.
              </p>

              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 28px;">
                Your application has been received by our community team. In the meantime, you are warmly invited to connect with members and get real-time updates on upcoming sessions, talks, and research grants.
              </p>

              <!-- WhatsApp Action Box -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 20px 24px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td>
                          <div style="font-size: 15px; font-weight: 600; color: #166534; margin-bottom: 4px;">
                            Join our Community Group
                          </div>
                          <div style="font-size: 13px; color: #15803d; line-height: 1.5; margin-bottom: 16px;">
                            Meet other quantum enthusiasts, join live paper discussions, and receive event announcements directly.
                          </div>
                          <a href="${whatsappLink}" target="_blank" style="display: inline-block; background-color: #16a34a; color: #ffffff; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 20px; border-radius: 6px;">
                            Join WhatsApp Community &rarr;
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- What's Next Section -->
              <div style="border-top: 1px solid #f1f5f9; padding-top: 24px;">
                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 14px;">
                  What to expect next
                </div>
                
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="vertical-align: top; width: 24px; font-size: 14px; color: #4338ca; font-weight: bold; line-height: 1.6;">1.</td>
                    <td style="padding-bottom: 12px; font-size: 14px; line-height: 1.6; color: #475569;">
                      Our team reviews each application within <strong>1–2 business days</strong>.
                    </td>
                  </tr>
                  <tr>
                    <td style="vertical-align: top; width: 24px; font-size: 14px; color: #4338ca; font-weight: bold; line-height: 1.6;">2.</td>
                    <td style="padding-bottom: 12px; font-size: 14px; line-height: 1.6; color: #475569;">
                      You'll receive onboarding details, session invites, and curated learning roadmaps.
                    </td>
                  </tr>
                  <tr>
                    <td style="vertical-align: top; width: 24px; font-size: 14px; color: #4338ca; font-weight: bold; line-height: 1.6;">3.</td>
                    <td style="font-size: 14px; line-height: 1.6; color: #475569;">
                      If you have specific questions or ideas for collaboration, you can reply directly to this email.
                    </td>
                  </tr>
                </table>
              </div>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #64748b; margin: 0 0 6px; line-height: 1.5;">
                You received this email because you submitted an application on <a href="https://www.quantumnexusglobal.org" style="color: #2563eb; text-decoration: none;">quantumnexusglobal.org</a>.
              </p>
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                &copy; 2026 Quantum Nexus Global &middot; Advancing Quantum Computing
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Welcome to Quantum Nexus Global, ${name}!

Thank you for applying to join Quantum Nexus Global (QNexus). We are a student-first quantum computing community bringing together learners, researchers, and professionals.

Your application has been received and is under review.

Join our community WhatsApp group here:
${whatsappLink}

What to expect next:
1. Application review within 1-2 business days.
2. Direct invitations to webinars, mentorship sessions, and workshops.
3. Access to community projects and collaboration channels.

If you have any questions, feel free to reply directly to this email.

— The Quantum Nexus Global Team
https://www.quantumnexusglobal.org`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: `Welcome to Quantum Nexus Global, ${name}`,
      html,
      text,
    });
    console.log(`[Email] Welcome email sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send welcome email:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 1b. Event Registration Confirmation → Sent after registering for an event
// ─────────────────────────────────────────────────────────────────
export async function sendEventRegistrationEmail(
  to: string,
  name: string,
  eventTitle: string,
  eventMeta: { date?: string; time?: string; location?: string },
  token: string,
  eventId?: string,
  zoomLink?: string
) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping registration email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const whatsappLink = process.env.WHATSAPP_LINK || 'https://chat.whatsapp.com/your-group-invite';
  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const safeEventTitle = escapeHtml(eventTitle);
  const safeDate = escapeHtml(eventMeta.date || 'To be confirmed');
  const safeTime = escapeHtml(eventMeta.time || 'To be confirmed');
  const safeLocation = escapeHtml(eventMeta.location || 'Online');
  const safeToken = escapeHtml(token);
  const dashboardLink = `https://www.quantumnexusglobal.org/dashboard?email=${encodeURIComponent(to)}`;
  const eventPageUrl = `https://www.quantumnexusglobal.org/events/${eventId || ''}`;
  const linkedInShareLink = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(eventPageUrl)}`;

  // QR code = scannable, embedded proof of registration (name, event, pass ID) — works offline, no verify page required.
  const qrCid = `pass-qr-${token}`;
  let qrBuffer: Buffer | null = null;
  try {
    const QRCode = (await import('qrcode')).default;
    const qrPayload = `QNexus Event Pass\nName: ${name}\nEvent: ${eventTitle}\nPass ID: ${token}`;
    qrBuffer = await QRCode.toBuffer(qrPayload, {
      type: 'png',
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
  } catch (err) {
    console.warn('[Email] QR code generation failed:', err);
  }
  const qrImgTag = qrBuffer
    ? `<img src="cid:${qrCid}" width="112" height="112" alt="Event Pass QR Code" style="display: block; width: 112px; height: 112px; border: 1px solid #cbd5e1; border-radius: 8px; margin: 0 auto 6px;" />`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Registration Confirmed — Quantum Nexus Global</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">

          <!-- Header -->
          <tr>
            <td style="padding: 32px 36px 24px; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display: block; max-width: 140px; height: auto;" />
                  </td>
                  <td align="right">
                    <span style="display: inline-block; background-color: #f0fdf4; color: #15803d; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; padding: 4px 10px; border-radius: 9999px;">
                      Registration Confirmed
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 16px; line-height: 1.3;">
                You're registered, ${safeName}
              </h1>

              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 24px;">
                Your seat for <strong>${safeEventTitle}</strong> is confirmed. Your virtual event pass is below — save this email or add it to your dashboard.
              </p>

              <!-- Virtual Pass -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 2px dashed #a5f3fc; border-radius: 12px; overflow: hidden; margin-bottom: 24px;">
                <tr>
                  <td style="background-color: #ecfeff; padding: 12px 20px; border-bottom: 2px dashed #a5f3fc;">
                    <span style="font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #0e7490;">Quantum Nexus &middot; Virtual Event Pass</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="vertical-align: top;">
                          <div style="font-size: 17px; font-weight: 700; color: #0f172a; margin-bottom: 2px;">${safeName}</div>
                          <div style="font-size: 13px; color: #64748b; margin-bottom: 16px;">${safeEventTitle}</div>

                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding-bottom: 10px; font-size: 13px; color: #64748b; width: 90px;">Date</td>
                              <td style="padding-bottom: 10px; font-size: 13px; color: #0f172a; font-weight: 600;">${safeDate}</td>
                            </tr>
                            <tr>
                              <td style="padding-bottom: 10px; font-size: 13px; color: #64748b;">Time</td>
                              <td style="padding-bottom: 10px; font-size: 13px; color: #0f172a; font-weight: 600;">${safeTime}</td>
                            </tr>
                            <tr>
                              <td style="padding-bottom: 14px; font-size: 13px; color: #64748b;">Location</td>
                              <td style="padding-bottom: 14px; font-size: 13px; color: #0f172a; font-weight: 600;">${safeLocation}</td>
                            </tr>
                          </table>

                          <div style="border-top: 1px dashed #cbd5e1; padding-top: 14px;">
                            <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #94a3b8; margin-bottom: 4px;">Pass ID</div>
                            <div style="font-size: 15px; font-weight: 700; letter-spacing: 0.5px; color: #0e7490; font-family: monospace;">${safeToken}</div>
                          </div>
                        </td>
                        <td style="vertical-align: top; width: 128px; padding-left: 16px; text-align: center;">
                          ${qrImgTag}
                          <div style="font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #94a3b8;">Scan to Verify</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Zoom Meeting Link Box (only shown if event has a meeting link) -->
              ${zoomLink ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px 24px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="vertical-align: middle; width: 32px; padding-right: 12px;">
                          <div style="width: 32px; height: 32px; background-color: #2563eb; border-radius: 8px; text-align: center; line-height: 32px; font-size: 16px;">&#128249;</div>
                        </td>
                        <td style="vertical-align: middle;">
                          <div style="font-size: 15px; font-weight: 700; color: #1d4ed8; margin-bottom: 2px;">Join via Zoom</div>
                          <div style="font-size: 13px; color: #3b82f6; line-height: 1.4;">This is an online event. Use the link below to join on the day.</div>
                        </td>
                      </tr>
                    </table>
                    <div style="margin-top: 16px;">
                      <a href="${escapeHtml(zoomLink)}" target="_blank" style="display: inline-block; background-color: #2563eb; color: #ffffff; font-size: 13px; font-weight: 700; text-decoration: none; padding: 11px 22px; border-radius: 6px; letter-spacing: 0.2px;">
                        &#128249; Join Zoom Meeting &rarr;
                      </a>
                    </div>
                    <div style="margin-top: 12px; font-size: 11px; color: #6b7280; word-break: break-all;">
                      Or copy the link: <span style="color: #2563eb;">${escapeHtml(zoomLink)}</span>
                    </div>
                  </td>
                </tr>
              </table>` : ''}

              <!-- WhatsApp Action Box -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 20px 24px;">
                    <div style="font-size: 15px; font-weight: 600; color: #166534; margin-bottom: 4px;">
                      You've been added to our WhatsApp community
                    </div>
                    <div style="font-size: 13px; color: #15803d; line-height: 1.5; margin-bottom: 16px;">
                      Tap below to join instantly — get reminders, joining links, and updates for this event straight from the group.
                    </div>
                    <a href="${whatsappLink}" target="_blank" style="display: inline-block; background-color: #16a34a; color: #ffffff; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 20px; border-radius: 6px;">
                      Join WhatsApp Community &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Dashboard + Share CTAs -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center" style="padding-bottom: 12px;">
                    <a href="${dashboardLink}" target="_blank" style="display: inline-block; background-color: #0e7490; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px;">
                      View My Dashboard &rarr;
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <a href="${linkedInShareLink}" target="_blank" style="display: inline-block; background-color: #0A66C2; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px;">
                      Share on LinkedIn
                    </a>
                  </td>
                </tr>
              </table>

              <p style="font-size: 13px; line-height: 1.6; color: #64748b; margin: 0;">
                Your dashboard tracks all your registered and attended events in one place. Questions about this event? Just reply to this email and our team will help.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #64748b; margin: 0 0 6px; line-height: 1.5;">
                You received this email because you registered for an event on <a href="https://www.quantumnexusglobal.org" style="color: #2563eb; text-decoration: none;">quantumnexusglobal.org</a>.
              </p>
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                &copy; 2026 Quantum Nexus Global &middot; Advancing Quantum Computing
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `You're registered, ${name}!

Your seat for "${eventTitle}" is confirmed. Here is your virtual event pass:

Date: ${eventMeta.date || 'To be confirmed'}
Time: ${eventMeta.time || 'To be confirmed'}
Location: ${eventMeta.location || 'Online'}
Pass ID: ${token}
${zoomLink ? `
Zoom Meeting Link (Join on the day):
${zoomLink}
` : ''}
You've been added to our WhatsApp community — join here:
${whatsappLink}

View your dashboard (all your registered & attended events):
${dashboardLink}

Share on LinkedIn:
${linkedInShareLink}

Questions? Reply directly to this email.

— The Quantum Nexus Global Team
https://www.quantumnexusglobal.org`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: `Registration Confirmed: ${eventTitle}`,
      html,
      text,
      attachments: qrBuffer
        ? [{ filename: 'event-pass-qr.png', content: qrBuffer, cid: qrCid, contentDisposition: 'inline' }]
        : [],
    });
    console.log(`[Email] Registration confirmation sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send registration confirmation:', err);
    return false;
  }
}

export async function sendEventCertificateEmail(
  to: string,
  name: string,
  eventTitle: string,
  eventDate: string | undefined,
  token: string
) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping certificate email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const safeEventTitle = escapeHtml(eventTitle);
  const certificateUrl = `https://www.quantumnexusglobal.org/certificate/${encodeURIComponent(token)}`;
  const formattedDate = eventDate
    ? new Date(eventDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : 'the event date';
  const safeDate = escapeHtml(formattedDate);
  const html = `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Arial,sans-serif;color:#1e293b">
  <table role="presentation" width="100%" style="max-width:580px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px"><tr><td style="padding:36px">
    <p style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#0e7490">Certificate of participation</p>
    <h1 style="font-size:26px;color:#0f172a">Well done, ${safeName}</h1>
    <p style="font-size:15px;line-height:1.6;color:#475569">Thank you for attending <strong>${safeEventTitle}</strong> on ${safeDate}. Your personalized e-certificate is ready.</p>
    <p><a href="${certificateUrl}" style="display:inline-block;background:#0e7490;color:#fff;text-decoration:none;padding:13px 20px;border-radius:8px;font-weight:700">View and share certificate</a></p>
    <p style="font-size:13px;line-height:1.5;color:#64748b">You can download it or share the certificate page directly on LinkedIn and X.</p>
  </td></tr></table></body></html>`;
  const text = `Well done, ${name}!\n\nYour certificate for attending ${eventTitle} on ${formattedDate} is ready: ${certificateUrl}`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: `Your certificate for ${eventTitle}`,
      html,
      text,
    });
    return true;
  } catch (error) {
    console.error('[Email] Failed to send certificate email:', error);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 2. Admin Form Submission Notification → Handles both Join & Contact
// ─────────────────────────────────────────────────────────────────
export interface FormSubmissionPayload {
  formType: 'Join Us Application' | 'Contact Us Inquiry' | 'Research Grant Proposal' | 'Event Registration';
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  position?: string;
  expertise?: string;
  experience?: string;
  country?: string;
  subject?: string;
  inquiryType?: string;
  message?: string;
}

export async function sendAdminNotification(data: FormSubmissionPayload) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping admin notification — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const adminEmail = process.env.EMAIL_TO || from;
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  // Badge theming per form type
  const isJoin = data.formType === 'Join Us Application';
  const isResearch = data.formType === 'Research Grant Proposal';
  const isEvent = data.formType === 'Event Registration';
  const badgeBg = isJoin ? '#eef2ff' : isResearch ? '#faf5ff' : isEvent ? '#ecfeff' : '#f0fdf4';
  const badgeColor = isJoin ? '#4338ca' : isResearch ? '#7c3aed' : isEvent ? '#0e7490' : '#15803d';
  const badgeBorder = isJoin ? '#c7d2fe' : isResearch ? '#ddd6fe' : isEvent ? '#a5f3fc' : '#bbf7d0';

  const safeName = escapeHtml(data.name);
  const safeEmail = escapeHtml(data.email);
  const safePhone = escapeHtml(data.phone);
  const safeOrg = escapeHtml(data.organization);
  const safePosition = escapeHtml(data.position);
  const safeExpertise = escapeHtml(data.expertise);
  const safeExperience = escapeHtml(data.experience);
  const safeCountry = escapeHtml(data.country);
  const fallbackSubject = isJoin ? 'Community Application' : isResearch ? 'Research Grant Proposal' : 'Inquiry';
  const safeSubject = escapeHtml(data.subject || data.inquiryType || fallbackSubject);
  const safeMessage = escapeHtml(data.message);

  const subjectLine = `[${data.formType}] ${safeSubject} — ${safeName}`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${data.formType} — Notification</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header -->
          <tr>
            <td style="padding: 28px 36px 20px; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <div style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 4px;">
                      QNexus Admin Alert
                    </div>
                    <div style="font-size: 18px; font-weight: 700; color: #0f172a;">
                      New Submission Received
                    </div>
                  </td>
                  <td align="right" style="vertical-align: top;">
                    <span style="display: inline-block; background-color: ${badgeBg}; color: ${badgeColor}; border: 1px solid ${badgeBorder}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; padding: 5px 10px; border-radius: 9999px;">
                      ${data.formType}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Summary Meta Box -->
          <tr>
            <td style="padding: 24px 36px 8px;">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #94a3b8; margin-bottom: 12px;">
                Submission Details
              </div>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; border-collapse: collapse;">
                
                <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b; width: 130px;">Form Source</td>
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 700; color: ${badgeColor};">${data.formType}</td>
                </tr>

                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Full Name</td>
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #0f172a;">${safeName}</td>
                </tr>

                <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Email Address</td>
                  <td style="padding: 10px 14px; font-size: 13px;">
                    <a href="mailto:${safeEmail}" style="color: #2563eb; text-decoration: none; font-weight: 600;">${safeEmail}</a>
                  </td>
                </tr>

                ${data.phone ? `
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Phone / WhatsApp</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #0f172a;">${safePhone}</td>
                </tr>` : ''}

                ${data.organization ? `
                <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Organization / College</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #0f172a;">${safeOrg}</td>
                </tr>` : ''}

                ${data.position ? `
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Role / Position</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #0f172a;">${safePosition}</td>
                </tr>` : ''}

                ${data.expertise ? `
                <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Area of Interest</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #0f172a;">${safeExpertise}</td>
                </tr>` : ''}

                ${data.experience ? `
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Experience Level</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #0f172a;">${safeExperience}</td>
                </tr>` : ''}

                ${data.country ? `
                <tr style="background-color: #f8fafc; border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Country</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #0f172a;">${safeCountry}</td>
                </tr>` : ''}

                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Subject / Topic</td>
                  <td style="padding: 10px 14px; font-size: 13px; color: #0f172a;">${safeSubject}</td>
                </tr>

                <tr>
                  <td style="padding: 10px 14px; font-size: 13px; font-weight: 600; color: #64748b;">Timestamp</td>
                  <td style="padding: 10px 14px; font-size: 12px; color: #64748b;">${timestamp} IST</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Message Block (if present) -->
          ${data.message ? `
          <tr>
            <td style="padding: 16px 36px 8px;">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #94a3b8; margin-bottom: 8px;">
                User Message / Statement
              </div>
              <div style="background-color: #f8fafc; border-left: 3px solid #2563eb; border-radius: 0 6px 6px 0; padding: 14px 18px; font-size: 14px; line-height: 1.6; color: #334155; white-space: pre-wrap;">${safeMessage}</div>
            </td>
          </tr>` : ''}

          <!-- Quick Action Reply Button -->
          <tr>
            <td style="padding: 24px 36px 28px;">
              <a href="mailto:${safeEmail}?subject=Re: ${encodeURIComponent(data.subject || `Your ${data.formType} with QNexus`)}"
                 style="display: inline-block; background-color: #0f172a; color: #ffffff; text-decoration: none; padding: 11px 22px; border-radius: 6px; font-size: 13px; font-weight: 600;">
                Reply via Email &rarr;
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 18px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 11px; color: #94a3b8; margin: 0;">
                Automated admin notification from QNexus Portal &middot; ${data.formType}
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `[QNG Notification] New ${data.formType}

Form: ${data.formType}
Name: ${data.name}
Email: ${data.email}
${data.phone ? `Phone: ${data.phone}\n` : ''}${data.organization ? `Organization: ${data.organization}\n` : ''}${data.position ? `Position: ${data.position}\n` : ''}${data.expertise ? `Area: ${data.expertise}\n` : ''}${data.experience ? `Experience: ${data.experience}\n` : ''}${data.country ? `Country: ${data.country}\n` : ''}Subject: ${data.subject || data.inquiryType || 'N/A'}
Timestamp: ${timestamp} IST

Message:
${data.message || 'No additional message provided.'}

— Quantum nexus global Admin Notification`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to: adminEmail,
      replyTo: `"${data.name}" <${data.email}>`,
      subject: subjectLine,
      html,
      text,
    });
    console.log(`[Email] Admin notification sent for [${data.formType}] from ${data.email}`);
    return true;
  } catch (err) {
    console.error(`[Email] Failed to send admin notification for ${data.formType}:`, err);
    return false;
  }
}

// Contact Form Notification alias
export async function sendContactNotification(data: {
  name: string;
  email: string;
  subject?: string;
  message: string;
  phone?: string;
  organization?: string;
  inquiryType?: string;
}) {
  return sendAdminNotification({
    formType: 'Contact Us Inquiry',
    name: data.name,
    email: data.email,
    phone: data.phone,
    organization: data.organization,
    subject: data.subject || data.inquiryType || 'Contact Inquiry',
    inquiryType: data.inquiryType,
    message: data.message,
  });
}

// ─────────────────────────────────────────────────────────────────
// 4. Newsletter Welcome Email → Sent immediately upon email subscription
// ─────────────────────────────────────────────────────────────────
export async function sendNewsletterWelcomeEmail(to: string) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping newsletter email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeTo = escapeHtml(to);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You're in — QNG</title>
</head>
<body style="margin: 0; padding: 0; background-color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1f2328; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #ffffff; padding: 40px 16px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background-color: #ffffff; border: 1px solid #d0d7de; border-radius: 12px; overflow: hidden; box-shadow: 0 8px 24px rgba(140, 149, 159, 0.1);">
          
          <!-- Header Bar -->
          <tr>
            <td style="padding: 28px 32px 20px; border-bottom: 1px solid #eaeef2; background-color: #ffffff;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <div style="font-size: 16px; font-weight: 800; color: #0969da; letter-spacing: -0.3px;">
                      QNG
                    </div>
                    <div style="font-size: 12px; color: #656d76; margin-top: 2px;">
                      Student-First Quantum Community
                    </div>
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    <span style="display: inline-block; background-color: #dafbe1; color: #1a7f37; font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 9999px;">
                      Subscribed
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Message Body -->
          <tr>
            <td style="padding: 32px 32px 28px;">
              <p style="font-size: 16px; line-height: 1.5; color: #1f2328; margin: 0 0 18px;">
                Hey there,
              </p>
              
              <p style="font-size: 15px; line-height: 1.65; color: #32383f; margin: 0 0 16px;">
                Thanks for dropping your email. You're now on our personal list for everything happening at <strong>QNexus India</strong>.
              </p>

              <p style="font-size: 15px; line-height: 1.65; color: #32383f; margin: 0 0 20px;">
                We started this initiative with a straightforward goal: give Indian students and researchers direct, no-cost access to real quantum hardware, practical circuit coding, and experienced mentors.
              </p>

              <!-- What to expect block -->
              <div style="background-color: #f8fafc; border: 1px solid #d0d7de; border-radius: 8px; padding: 18px 20px; margin-bottom: 24px;">
                <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #57606a; margin-bottom: 12px;">
                  What you will actually get from us:
                </div>
                
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="vertical-align: top; width: 20px; font-size: 14px; color: #0969da; line-height: 1.6;">•</td>
                    <td style="padding-bottom: 10px; font-size: 14px; line-height: 1.6; color: #24292f;">
                      <strong>Direct invitations</strong> to our 4-Part Online Quantum Masterclasses (Qiskit 1.0, VQE, QML, and real QPU hardware execution).
                    </td>
                  </tr>
                  <tr>
                    <td style="vertical-align: top; width: 20px; font-size: 14px; color: #0969da; line-height: 1.6;">•</td>
                    <td style="padding-bottom: 10px; font-size: 14px; line-height: 1.6; color: #24292f;">
                      <strong>Compute Grant alerts</strong> for free cloud QPU time and 1-on-1 PhD research mentorship.
                    </td>
                  </tr>
                  <tr>
                    <td style="vertical-align: top; width: 20px; font-size: 14px; color: #0969da; line-height: 1.6;">•</td>
                    <td style="font-size: 14px; line-height: 1.6; color: #24292f;">
                      <strong>Curated breakdowns</strong> of quantum papers and open-source repos — written in plain, practical language.
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Quick action links -->
              <p style="font-size: 15px; line-height: 1.65; color: #32383f; margin: 0 0 24px;">
                No spam, no promotional junk. Just honest updates and real learning opportunities.
              </p>

              <div style="margin-bottom: 28px;">
                <a href="https://www.quantumnexusglobal.org/events" target="_blank" style="display: inline-block; background-color: #0969da; color: #ffffff; font-size: 13px; font-weight: 600; text-decoration: none; padding: 11px 22px; border-radius: 6px;">
                  View Online Masterclasses &rarr;
                </a>
              </div>

              <p style="font-size: 14px; line-height: 1.6; color: #57606a; margin: 0 0 16px;">
                If you're currently working on a quantum circuit, paper, or just exploring where to start, feel free to reply directly to this email. We read and respond to every note.
              </p>

              <p style="font-size: 15px; line-height: 1.6; color: #1f2328; margin: 0;">
                Warmly,<br />
                <strong>Sharvan Kumar Sharma</strong><br />
                <span style="font-size: 13px; color: #656d76;">Founder, QNexus India</span>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 32px; border-top: 1px solid #eaeef2; text-align: center;">
              <p style="font-size: 12px; color: #656d76; margin: 0 0 4px; line-height: 1.5;">
                Sent to <strong style="color: #24292f;">${safeTo}</strong> because you joined the QNexus community newsletter.
              </p>
              <p style="font-size: 12px; color: #8c959f; margin: 0;">
                &copy; 2026 QNexus India &middot; Advancing Quantum Computing in India
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Hey there,

Thanks for dropping your email. You're now on our personal list for everything happening at QNG.

We started this initiative with a straightforward goal: give students and researchers direct, no-cost access to real quantum hardware, practical circuit coding, and experienced mentors.

What you'll get from us (and only this):
• Direct invitations to our 4-Part Online Quantum Masterclasses (Qiskit 1.0, VQE, QML, Real QPU Runs).
• Compute Grant alerts for free cloud QPU time and 1-on-1 PhD mentorship.
• Curated breakdowns of quantum papers and open-source tools.

No spam, ever.

Explore our upcoming online sessions here:
https://www.quantumnexusglobal.org/events

If you're working on a quantum project or have questions, simply reply directly to this email. We read every message.

Warmly,
Sharvan Kumar Sharma
Founder, QNexus nexus global
https://www.quantumnexusglobal.org`;

  try {
    await transporter.sendMail({
      from: `"Sharvan Kumar Sharma (Quantum nexus global)" <${from}>`,
      to,
      subject: `You're in — Welcome to Quantum nexus global`,
      html,
      text,
    });
    console.log(`[Email] Newsletter welcome email sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send newsletter welcome email:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
import { generateWriterMagicToken } from '@/lib/blog-auth';

// 5. Blog Writer Invite Email → Sent when admin grants someone blog access (1-Click Passwordless Link)
// ─────────────────────────────────────────────────────────────────
export async function sendBlogWriterInviteEmail(to: string, name: string, password?: string) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping blog writer invite email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(to);
  const safePassword = escapeHtml(password || 'Vishruti@QNG2026');

  // Generate 1-click passwordless access token (90 days valid)
  const magicToken = generateWriterMagicToken({
    id: `bw-${to}`,
    email: to,
    name,
    role: 'Blog Writer & Content Contributor',
  });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.quantumnexusglobal.org';
  const magicAccessLink = `${siteUrl}/api/blog-writers/magic-login?token=${encodeURIComponent(magicToken)}`;
  const directPortalLink = `${siteUrl}/team-portal?token=${encodeURIComponent(magicToken)}`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your 1-Click Blog Writer Access — Quantum Nexus Global</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
          <tr>
            <td style="padding: 32px 36px 20px; border-bottom: 1px solid #f1f5f9; background: #faf5ff;">
              <div style="font-size: 16px; font-weight: 800; color: #581c87; letter-spacing: -0.3px; margin-bottom: 6px;">QUANTUM NEXUS GLOBAL</div>
              <span style="display: inline-block; background-color: #7c3aed; color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; padding: 4px 10px; border-radius: 9999px;">
                ⚡ 1-Click Blog Writer Access • No Password Needed
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 36px 12px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 16px; line-height: 1.35;">
                Hi ${safeName}, your Blog Writing Access is Ready!
              </h1>
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 22px;">
                The Quantum Nexus Global administration has authorized your account (<strong style="color: #0f172a;">${safeEmail}</strong>) to write, edit, and publish blogs directly to the official platform.
              </p>

              <!-- Highlighted No Password Box -->
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 18px 20px; margin-bottom: 26px;">
                <div style="font-size: 14px; font-weight: 700; color: #15803d; margin-bottom: 4px;">
                  ✨ Instant Passwordless Access
                </div>
                <div style="font-size: 13px; color: #166534; line-height: 1.5;">
                  You do <strong>NOT</strong> need to remember or enter any password. Simply click the button below to instantly sign in and start writing articles:
                </div>
              </div>

              <!-- Big Direct Action Button -->
              <div style="text-align: center; margin: 28px 0;">
                <a href="${magicAccessLink}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%); color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 10px; box-shadow: 0 4px 14px rgba(124,58,237,0.35);">
                  ✍️ Open Writer Portal (1-Click Access) &rarr;
                </a>
              </div>

              <!-- Direct Link Fallback -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 22px;">
                <tr>
                  <td style="padding: 18px 20px;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 8px;">
                      Direct 1-Click Access Link
                    </div>
                    <div style="font-size: 12px; font-family: monospace; word-break: break-all; color: #2563eb; background: #ffffff; padding: 10px 12px; border-radius: 6px; border: 1px solid #e2e8f0;">
                      <a href="${magicAccessLink}" style="color: #2563eb; text-decoration: none;">${magicAccessLink}</a>
                    </div>
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 8px;">
                      Alternative direct link: <a href="${directPortalLink}" style="color: #7c3aed; text-decoration: underline;">${directPortalLink}</a>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Account Summary -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 20px; font-size: 13px; color: #64748b;">
                <tr>
                  <td style="padding: 6px 0; width: 140px;">Registered Email:</td>
                  <td style="padding: 6px 0; font-weight: 700; color: #0f172a; font-family: monospace;">${safeEmail}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0;">Role:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">Blog Writer & Content Contributor</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0;">Backup Password:</td>
                  <td style="padding: 6px 0; font-weight: 600; color: #475569; font-family: monospace;">${safePassword} (only if prompted)</td>
                </tr>
              </table>

              <p style="font-size: 12px; line-height: 1.6; color: #94a3b8; margin: 20px 0 0; border-top: 1px solid #f1f5f9; pt: 16px;">
                All articles and contributions published by you are monitored, logged, and attributed under your name on Quantum Nexus Global.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 18px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">&copy; 2026 Quantum Nexus Global &bull; quantumnexusglobal.org</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Hi ${name}, your 1-Click Blog Writing Access for Quantum Nexus Global is ready!

You do NOT need any password. Simply click this 1-click access link to start writing and publishing:
${magicAccessLink}

Alternative link:
${directPortalLink}

Registered Email: ${to}
Role: Blog Writer & Content Contributor
Backup Password (only if needed): ${safePassword}

— Quantum Nexus Global`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: "Your 1-Click Blog Writer Access (No Password Needed) — Quantum Nexus Global",
      html,
      text,
    });
    console.log(`[Email] 1-Click passwordless blog writer invite sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send blog writer invite email:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 5b. Admin Invite Email → Sent when super-admin grants admin access by email
// ─────────────────────────────────────────────────────────────────
export async function sendAdminInviteEmail(to: string, name: string, role: string, magicToken: string) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping admin invite email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(to);
  const safeRole = escapeHtml(role);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.quantumnexusglobal.org';
  const magicAccessLink = `${siteUrl}/api/admin/magic-login?token=${encodeURIComponent(magicToken)}`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Access Granted — Quantum Nexus Global</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #0f172a; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #1e293b; border: 1px solid #334155; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.4);">

          <!-- Header -->
          <tr>
            <td style="padding: 28px 36px 20px; border-bottom: 1px solid #334155; background: linear-gradient(135deg, #1e1b4b 0%, #1e293b 100%);">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #94a3b8; margin-bottom: 8px;">Quantum Nexus Global</div>
              <div style="display: flex; align-items: center; gap: 10px;">
                <span style="display: inline-block; background-color: #dc2626; color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; padding: 4px 12px; border-radius: 9999px;">
                  🔐 Admin Access Granted
                </span>
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #f1f5f9; margin: 0 0 16px; line-height: 1.35;">
                Hi ${safeName}, you now have Admin Access!
              </h1>
              <p style="font-size: 15px; line-height: 1.6; color: #94a3b8; margin: 0 0 24px;">
                The Quantum Nexus Global super-admin has granted you <strong style="color: #e2e8f0;">${safeRole}</strong> access to the admin dashboard. Your account (<strong style="color: #e2e8f0;">${safeEmail}</strong>) can now manage events, registrations, users, and more.
              </p>

              <!-- No password box -->
              <div style="background-color: #1a2744; border: 1px solid #3b4f7a; border-radius: 10px; padding: 18px 20px; margin-bottom: 26px;">
                <div style="font-size: 14px; font-weight: 700; color: #60a5fa; margin-bottom: 4px;">
                  ✨ Instant 1-Click Access — No Password Needed
                </div>
                <div style="font-size: 13px; color: #93c5fd; line-height: 1.5;">
                  Click the button below to instantly sign in to the admin dashboard. This link is valid for <strong>30 days</strong>.
                </div>
              </div>

              <!-- CTA Button -->
              <div style="text-align: center; margin: 28px 0;">
                <a href="${escapeHtml(magicAccessLink)}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 10px; box-shadow: 0 4px 14px rgba(220,38,38,0.35);">
                  🔐 Open Admin Dashboard (1-Click) &rarr;
                </a>
              </div>

              <!-- Link fallback -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #0f172a; border: 1px solid #334155; border-radius: 10px; margin-bottom: 22px;">
                <tr>
                  <td style="padding: 16px 20px;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 8px;">
                      Your 1-Click Login Link
                    </div>
                    <div style="font-size: 12px; font-family: monospace; word-break: break-all; color: #60a5fa; padding: 10px 12px; border-radius: 6px; border: 1px solid #1e3a5f; background: #0a1628;">
                      <a href="${escapeHtml(magicAccessLink)}" style="color: #60a5fa; text-decoration: none;">${escapeHtml(magicAccessLink)}</a>
                    </div>
                    <div style="font-size: 11px; color: #475569; margin-top: 8px;">
                      Keep this link private. It grants full admin access to whoever uses it.
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Account details -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 20px; font-size: 13px; color: #64748b; border: 1px solid #334155; border-radius: 8px; overflow: hidden;">
                <tr style="background-color: #1e293b; border-bottom: 1px solid #334155;">
                  <td style="padding: 10px 16px; width: 130px; font-weight: 600;">Email</td>
                  <td style="padding: 10px 16px; font-family: monospace; color: #e2e8f0;">${safeEmail}</td>
                </tr>
                <tr style="background-color: #131c2e; border-bottom: 1px solid #334155;">
                  <td style="padding: 10px 16px; font-weight: 600;">Role</td>
                  <td style="padding: 10px 16px; color: #e2e8f0; font-weight: 700;">${safeRole}</td>
                </tr>
                <tr style="background-color: #1e293b;">
                  <td style="padding: 10px 16px; font-weight: 600;">Link Validity</td>
                  <td style="padding: 10px 16px; color: #e2e8f0;">30 days from invite</td>
                </tr>
              </table>

              <p style="font-size: 12px; line-height: 1.6; color: #475569; margin: 16px 0 0; border-top: 1px solid #334155; padding-top: 16px;">
                All admin actions are logged and audited. If you did not expect this access, please reply to this email immediately.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #0f172a; padding: 18px 36px; border-top: 1px solid #334155; text-align: center;">
              <p style="font-size: 12px; color: #475569; margin: 0;">&copy; 2026 Quantum Nexus Global &bull; quantumnexusglobal.org</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Hi ${name}, you have been granted ${role} access to the Quantum Nexus Global Admin Dashboard.

Click this 1-click login link (no password needed, valid 30 days):
${magicAccessLink}

Email: ${to}
Role: ${role}

Keep this link private — it grants full admin access.

— Quantum Nexus Global`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: `You've been granted Admin Access — Quantum Nexus Global`,
      html,
      text,
    });
    console.log(`[Email] Admin invite email sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send admin invite email:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 6. Event Reminder Email → Automated, sent ~24h and ~1h before an event
// ─────────────────────────────────────────────────────────────────

export async function sendEventReminderEmail(
  to: string,
  name: string,
  eventTitle: string,
  eventMeta: { date?: string; time?: string; location?: string },
  eventId: string | undefined,
  window: '24h' | '1h'
) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping event reminder — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const safeEventTitle = escapeHtml(eventTitle);
  const safeDate = escapeHtml(eventMeta.date || 'Today');
  const safeTime = escapeHtml(eventMeta.time || 'To be confirmed');
  const safeLocation = escapeHtml(eventMeta.location || 'Online');
  const eventPageUrl = `https://www.quantumnexusglobal.org/events/${eventId || ''}`;

  const isUrgent = window === '1h';
  const accent = isUrgent ? '#dc2626' : '#0e7490';
  const accentBg = isUrgent ? '#fef2f2' : '#ecfeff';
  const accentBorder = isUrgent ? '#fecaca' : '#a5f3fc';
  const badgeLabel = isUrgent ? 'Starting Soon' : 'Reminder';
  const headline = isUrgent ? `Starting in about an hour` : `Your event is tomorrow`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${badgeLabel} — ${safeEventTitle}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <tr>
            <td style="padding: 32px 36px 24px; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display: block; max-width: 140px; height: auto;" />
                  </td>
                  <td align="right">
                    <span style="display: inline-block; background-color: ${accentBg}; color: ${accent}; border: 1px solid ${accentBorder}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; padding: 4px 10px; border-radius: 9999px;">
                      ${badgeLabel}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 16px; line-height: 1.3;">
                ${headline}, ${safeName}
              </h1>
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 24px;">
                <strong>${safeEventTitle}</strong> ${isUrgent ? 'starts soon — here are your details.' : 'is coming up tomorrow. Here\'s what you need to know.'}
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid ${accentBorder}; border-radius: 10px; overflow: hidden; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 18px 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-bottom: 8px; font-size: 13px; color: #64748b; width: 90px;">Date</td>
                        <td style="padding-bottom: 8px; font-size: 13px; color: #0f172a; font-weight: 600;">${safeDate}</td>
                      </tr>
                      <tr>
                        <td style="padding-bottom: 8px; font-size: 13px; color: #64748b;">Time</td>
                        <td style="padding-bottom: 8px; font-size: 13px; color: #0f172a; font-weight: 600;">${safeTime}</td>
                      </tr>
                      <tr>
                        <td style="font-size: 13px; color: #64748b;">Location</td>
                        <td style="font-size: 13px; color: #0f172a; font-weight: 600;">${safeLocation}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${eventPageUrl}" target="_blank" style="display: inline-block; background-color: ${accent}; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px;">
                      View Event Details &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                &copy; 2026 Quantum Nexus Global &middot; Advancing Quantum Computing
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `${headline}, ${name}!

${eventTitle} — ${isUrgent ? 'starts soon' : 'is tomorrow'}.

Date: ${eventMeta.date || 'Today'}
Time: ${eventMeta.time || 'To be confirmed'}
Location: ${eventMeta.location || 'Online'}

Event details: ${eventPageUrl}

— The Quantum Nexus Global Team`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: isUrgent ? `Starting Soon: ${eventTitle}` : `Reminder: ${eventTitle} is tomorrow`,
      html,
      text,
    });
    console.log(`[Email] ${window} reminder sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send event reminder:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 7. Post-Event Thank You Email → Automated, sent the day after an event
// ─────────────────────────────────────────────────────────────────
export async function sendPostEventThankYouEmail(
  to: string,
  name: string,
  eventTitle: string,
  eventId?: string
) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping thank-you email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }


  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const safeEventTitle = escapeHtml(eventTitle);
  const eventsUrl = 'https://www.quantumnexusglobal.org/events';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Thank you for attending — Quantum Nexus Global</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <tr>
            <td style="padding: 32px 36px 24px; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display: block; max-width: 140px; height: auto;" />
                  </td>
                  <td align="right">
                    <span style="display: inline-block; background-color: #faf5ff; color: #7c3aed; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; padding: 4px 10px; border-radius: 9999px;">
                      Thank You
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 16px; line-height: 1.3;">
                Thanks for being there, ${safeName}
              </h1>
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 18px;">
                We hope <strong>${safeEventTitle}</strong> was worth your time. Sessions like this only work because people like you show up and engage — thank you.
              </p>
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 28px;">
                Got a minute? Just reply to this email with one honest thought on what was useful and what wasn't — we read every reply and use it to make the next session better.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${eventsUrl}" target="_blank" style="display: inline-block; background-color: #0f172a; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px;">
                      Browse Upcoming Events &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                &copy; 2026 Quantum Nexus Global &middot; Advancing Quantum Computing
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Thanks for being there, ${name}!

We hope "${eventTitle}" was worth your time. Sessions like this only work because people like you show up and engage — thank you.

Got a minute? Just reply to this email with one honest thought on what was useful and what wasn't — we read every reply.

Browse upcoming events: ${eventsUrl}

— The Quantum Nexus Global Team`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      replyTo: process.env.EMAIL_TO || from,
      subject: `Thanks for joining ${eventTitle}!`,
      html,
      text,
    });
    console.log(`[Email] Post-event thank you sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send post-event thank you:', err);
    return false;
  }
}

// Next-event recommendation -> sent once after an attendee's event has ended.
export async function sendNextEventRecommendationEmail(
  to: string,
  name: string,
  sourceEventTitle: string,
  recommendedEventTitle: string,
  eventId: string,
  eventMeta: { date?: string; time?: string; location?: string }
) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping next-event recommendation — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const safeSourceEventTitle = escapeHtml(sourceEventTitle);
  const safeEventTitle = escapeHtml(recommendedEventTitle);
  const safeDate = escapeHtml(eventMeta.date || 'Coming soon');
  const safeTime = escapeHtml(eventMeta.time || 'To be confirmed');
  const safeLocation = escapeHtml(eventMeta.location || 'Online');
  const eventPageUrl = `https://www.quantumnexusglobal.org/events/${encodeURIComponent(eventId)}`;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Your next Quantum Nexus event</title></head><body style="margin:0;padding:32px 16px;background:#f4f6f8;font-family:Arial,sans-serif;color:#1e293b;"><table role="presentation" width="100%"><tr><td align="center"><table role="presentation" width="100%" style="max-width:580px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:36px;"><tr><td><p style="margin:0 0 12px;color:#0891b2;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;">Recommended for you</p><h1 style="margin:0 0 16px;font-size:28px;line-height:1.2;">Keep exploring, ${safeName}</h1><p style="font-size:16px;line-height:1.6;color:#475569;">Because you joined <strong>${safeSourceEventTitle}</strong>, we thought this upcoming event might be a good fit:</p><div style="margin:24px 0;padding:20px;border:1px solid #bae6fd;border-radius:10px;background:#ecfeff;"><h2 style="margin:0 0 14px;font-size:21px;">${safeEventTitle}</h2><p style="margin:7px 0;color:#475569;"><strong>Date:</strong> ${safeDate}</p><p style="margin:7px 0;color:#475569;"><strong>Time:</strong> ${safeTime}</p><p style="margin:7px 0;color:#475569;"><strong>Location:</strong> ${safeLocation}</p></div><a href="${eventPageUrl}" style="display:inline-block;padding:13px 22px;background:#0f172a;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">View event & register</a><p style="margin:28px 0 0;color:#64748b;font-size:13px;line-height:1.6;">We will keep sharing relevant Quantum Nexus events with you as the community grows.</p></td></tr></table></td></tr></table></body></html>`;
  const text = `Recommended for you, ${name}\n\nBecause you joined ${sourceEventTitle}, we thought this upcoming event might be a good fit:\n\n${recommendedEventTitle}\nDate: ${eventMeta.date || 'Coming soon'}\nTime: ${eventMeta.time || 'To be confirmed'}\nLocation: ${eventMeta.location || 'Online'}\n\nView event and register: ${eventPageUrl}`;

  try {
    await transporter.sendMail({ from: `"Quantum Nexus Global" <${from}>`, to, subject: `Recommended next: ${recommendedEventTitle}`, html, text });
    console.log(`[Email] Next-event recommendation sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send next-event recommendation:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 8. Community Welcome Drip → Automated, sent a few days after joining
// ─────────────────────────────────────────────────────────────────
export async function sendCommunityDripEmail(to: string, name: string, stage: 1 | 2) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping drip email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const whatsappLink = process.env.WHATSAPP_LINK || 'https://chat.whatsapp.com/your-group-invite';
  const eventsUrl = 'https://www.quantumnexusglobal.org/events';

  const subject = stage === 1
    ? 'Getting the most out of QNexus'
    : "Have you seen what's coming up at QNexus?";

  const bodyHtml = stage === 1
    ? `<p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 18px;">
         A few days in — here's the fastest way to get real value out of the community:
       </p>
       <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
         <tr><td style="vertical-align: top; width: 24px; font-size: 14px; color: #4338ca; font-weight: bold;">1.</td><td style="padding-bottom: 12px; font-size: 14px; line-height: 1.6; color: #475569;">Join the WhatsApp group for live announcements and discussions.</td></tr>
         <tr><td style="vertical-align: top; width: 24px; font-size: 14px; color: #4338ca; font-weight: bold;">2.</td><td style="padding-bottom: 12px; font-size: 14px; line-height: 1.6; color: #475569;">Register for one upcoming talk or workshop — most are free and beginner-friendly.</td></tr>
         <tr><td style="vertical-align: top; width: 24px; font-size: 14px; color: #4338ca; font-weight: bold;">3.</td><td style="font-size: 14px; line-height: 1.6; color: #475569;">Reply to this email if you want a specific topic covered — we plan sessions around real requests.</td></tr>
       </table>
       <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
         <tr>
           <td align="center" style="padding-bottom: 12px;">
             <a href="${whatsappLink}" target="_blank" style="display: inline-block; background-color: #16a34a; color: #ffffff; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 22px; border-radius: 8px;">Join WhatsApp Community &rarr;</a>
           </td>
         </tr>
         <tr>
           <td align="center">
             <a href="${eventsUrl}" target="_blank" style="display: inline-block; background-color: #0f172a; color: #ffffff; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 22px; border-radius: 8px;">Browse Events &rarr;</a>
           </td>
         </tr>
       </table>`
    : `<p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 18px;">
         It's been about a week since you joined QNexus — we've got fresh sessions on the calendar and would love to see you at one.
       </p>
       <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 28px;">
         Whether you're brand new to quantum or already deep into research, there's something on the events page worth a look.
       </p>
       <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
         <tr>
           <td align="center">
             <a href="${eventsUrl}" target="_blank" style="display: inline-block; background-color: #0f172a; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px;">See What's Coming Up &rarr;</a>
           </td>
         </tr>
       </table>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <tr>
            <td style="padding: 32px 36px 24px; border-bottom: 1px solid #f1f5f9;">
              <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display: block; max-width: 140px; height: auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 16px; line-height: 1.3;">
                Hi ${safeName},
              </h1>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                &copy; 2026 Quantum Nexus Global &middot; Advancing Quantum Computing
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Hi ${name},

${stage === 1
    ? `A few days in — here's the fastest way to get value out of the community:\n1. Join the WhatsApp group: ${whatsappLink}\n2. Register for an upcoming talk or workshop: ${eventsUrl}\n3. Reply to this email if you want a specific topic covered.`
    : `It's been about a week since you joined QNexus — we've got fresh sessions on the calendar.\n\nSee what's coming up: ${eventsUrl}`}

— The Quantum Nexus Global Team`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject,
      html,
      text,
    });
    console.log(`[Email] Drip stage ${stage} sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send drip email:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 9. Re-engagement Email → Automated, sent to inactive members
// ─────────────────────────────────────────────────────────────────
export async function sendReengagementEmail(to: string, name: string) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping re-engagement email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const eventsUrl = 'https://www.quantumnexusglobal.org/events';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>We miss you — Quantum Nexus Global</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <tr>
            <td style="padding: 32px 36px 24px; border-bottom: 1px solid #f1f5f9;">
              <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display: block; max-width: 140px; height: auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 16px; line-height: 1.3;">
                We miss you, ${safeName}
              </h1>
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 18px;">
                It's been a little while since you joined QNexus, and we noticed you haven't made it to a session yet. No pressure — just wanted to flag what's on right now in case something fits.
              </p>
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 28px;">
                Everything is free and built for people starting exactly where you are.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${eventsUrl}" target="_blank" style="display: inline-block; background-color: #0f172a; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 8px;">
                      See What's On &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                &copy; 2026 Quantum Nexus Global &middot; Advancing Quantum Computing
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `We miss you, ${name}!

It's been a little while since you joined QNexus, and we noticed you haven't made it to a session yet. No pressure — just wanted to flag what's on right now in case something fits.

Everything is free and built for people starting exactly where you are.

See what's on: ${eventsUrl}

— The Quantum Nexus Global Team`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: 'We miss you at QNexus',
      html,
      text,
    });
    console.log(`[Email] Re-engagement email sent to ${to}`);
    return true;
  } catch (err) {
    console.error('[Email] Failed to send re-engagement email:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 11. Admin Broadcast → Manually composed message sent to a chosen
//     audience from the admin dashboard. Subject/message are free text;
//     blank-line-separated paragraphs are preserved as separate <p> tags.
// ─────────────────────────────────────────────────────────────────
export type EmailTransporter = NonNullable<Awaited<ReturnType<typeof createEmailTransporter>>>;

export async function sendBroadcastEmailDetailed(
  to: string,
  subject: string,
  message: string,
  posterUrl?: string,
  existingTransporter?: EmailTransporter | null
): Promise<{ success: boolean; error?: string }> {
  const transporter = existingTransporter ?? (await createTransporter());
  if (!transporter) {
    console.warn('[Email] Skipping broadcast email — EMAIL_FROM/EMAIL_PASS not configured.');
    return {
      success: false,
      error: 'Email service is not configured (EMAIL_FROM / EMAIL_PASS missing).',
    };
  }

  const from = process.env.EMAIL_FROM!;
  const safeSubject = escapeHtml(subject);
  const safePosterUrl = posterUrl && /^https?:\/\//i.test(posterUrl) ? escapeHtml(posterUrl) : '';
  const posterHtml = safePosterUrl
    ? `<img src="${safePosterUrl}" alt="Event poster" width="508" style="display: block; width: 100%; max-width: 508px; height: auto; margin: 0 0 24px; border-radius: 10px;" />`
    : '';
  const paragraphsHtml = message
    .split(/\n\s*\n/)
    .filter((p) => p.trim().length > 0)
    .map(
      (para) =>
        `<p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 18px; white-space: pre-line;">${escapeHtml(para)}</p>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeSubject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f6f8; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <tr>
            <td style="padding: 32px 36px 24px; border-bottom: 1px solid #f1f5f9;">
              <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display: block; max-width: 140px; height: auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 36px 24px;">
              <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 20px; line-height: 1.3;">
                ${safeSubject}
              </h1>
              ${posterHtml}
              ${paragraphsHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 36px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                &copy; 2026 Quantum Nexus Global &middot; Advancing Quantum Computing
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `${subject}\n\n${message}\n\n— The Quantum Nexus Global Team`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject,
      html,
      text,
    });
    return { success: true };
  } catch (err: unknown) {
    console.error(`[Email] Failed to send broadcast email to ${to}:`, err);
    const reason = err instanceof Error ? err.message : 'SMTP delivery failed';
    return { success: false, error: reason };
  }
}

export async function sendBroadcastEmail(to: string, subject: string, message: string, posterUrl?: string) {
  const result = await sendBroadcastEmailDetailed(to, subject, message, posterUrl);
  return result.success;
}

// ─────────────────────────────────────────────────────────────────
// 12. Manual Event Reminder → Sent from admin broadcast page to every
//     registrant of upcoming events. Includes Zoom link if available.
// ─────────────────────────────────────────────────────────────────
export async function sendManualEventReminderEmail(
  to: string,
  name: string,
  eventTitle: string,
  eventDate: string | undefined,
  eventTime: string | undefined,
  eventLocation: string | undefined,
  eventId: string,
  eventPosterUrl?: string,
  meetingLink?: string
) {
  const transporter = await createTransporter();
  if (!transporter) {
    console.warn('[Email] Skipping event reminder email — EMAIL_FROM/EMAIL_PASS not configured.');
    return false;
  }

  const from = process.env.EMAIL_FROM!;
  const safeName = escapeHtml(name);
  const safeTitle = escapeHtml(eventTitle);
  const safeDate = escapeHtml(eventDate || 'To be confirmed');
  const safeTime = escapeHtml(eventTime || 'To be confirmed');
  const safeLocation = escapeHtml(eventLocation || 'Online');
  const eventUrl = `https://www.quantumnexusglobal.org/events/${encodeURIComponent(eventId)}`;
  const safeMeetingLink = meetingLink && /^https?:\/\//i.test(meetingLink) ? meetingLink : '';
  const safePosterUrl = eventPosterUrl && /^https?:\/\//i.test(eventPosterUrl) ? escapeHtml(eventPosterUrl) : '';
  const posterHtml = safePosterUrl
    ? `<img src="${safePosterUrl}" alt="Event poster" width="508" style="display:block;width:100%;max-width:508px;height:auto;margin:0 0 24px;border-radius:10px;" />`
    : '';
  const zoomButtonHtml = safeMeetingLink
    ? `<tr>
                        <td style="padding:14px 0 0;">
                          <a href="${escapeHtml(safeMeetingLink)}" style="display:inline-block;background:#6366f1;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 22px;border-radius:8px;">🎥 Join via Zoom →</a>
                        </td>
                      </tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reminder: ${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;color:#1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05);">
          <tr>
            <td style="padding:32px 36px 24px;border-bottom:1px solid #f1f5f9;">
              <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display:block;max-width:140px;height:auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding:32px 36px 28px;">
              <p style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#6366f1;margin:0 0 12px;font-weight:600;">📅 Event Reminder</p>
              <h1 style="font-size:22px;font-weight:700;color:#0f172a;margin:0 0 8px;line-height:1.3;">Don't forget, ${safeName}!</h1>
              <p style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 24px;">Your upcoming event is just around the corner. Here are the details:</p>
              ${posterHtml}
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:0 0 28px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <h2 style="font-size:18px;font-weight:700;color:#0f172a;margin:0 0 16px;">${safeTitle}</h2>
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:5px 0;vertical-align:top;">
                          <span style="font-size:14px;color:#94a3b8;width:80px;display:inline-block;">📅 Date</span>
                          <span style="font-size:14px;color:#1e293b;font-weight:600;">${safeDate}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;vertical-align:top;">
                          <span style="font-size:14px;color:#94a3b8;width:80px;display:inline-block;">🕐 Time</span>
                          <span style="font-size:14px;color:#1e293b;font-weight:600;">${safeTime}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;vertical-align:top;">
                          <span style="font-size:14px;color:#94a3b8;width:80px;display:inline-block;">📍 Location</span>
                          <span style="font-size:14px;color:#1e293b;font-weight:600;">${safeLocation}</span>
                        </td>
                      </tr>
                      ${zoomButtonHtml}
                    </table>
                  </td>
                </tr>
              </table>
              <p style="font-size:15px;line-height:1.6;color:#475569;margin:0 0 24px;">We're excited to have you join us. Click the button below to view full event details and any last-minute updates.</p>
              <a href="${eventUrl}" style="display:inline-block;background:#6366f1;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:14px 28px;border-radius:8px;">View Event Details →</a>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:24px 36px;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="font-size:12px;color:#94a3b8;margin:0 0 4px;">You received this reminder because you registered for this event.</p>
              <p style="font-size:12px;color:#94a3b8;margin:0;">© 2026 Quantum Nexus Global · Advancing Quantum Computing</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Reminder: ${eventTitle}

Hi ${name},

Your upcoming event is just around the corner!

Event: ${eventTitle}
Date: ${eventDate || 'To be confirmed'}
Time: ${eventTime || 'To be confirmed'}
Location: ${eventLocation || 'Online'}${safeMeetingLink ? `\nJoin Link: ${safeMeetingLink}` : ''}

View full event details: ${eventUrl}

We're looking forward to seeing you there!

— The Quantum Nexus Global Team`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: `Reminder: ${eventTitle}`,
      html,
      text,
    });
    console.log(`[Email] Event reminder sent to ${to} for event ${eventId}`);
    return true;
  } catch (err) {
    console.error(`[Email] Failed to send event reminder to ${to}:`, err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// Member sign-in code → Email OTP for blog likes, doubts and replies
// ─────────────────────────────────────────────────────────────────
export async function sendMemberOtpEmail(to: string, name: string, code: string) {
  const transporter = await createTransporter();
  if (!transporter) return false;
  const from = process.env.EMAIL_FROM!;
  // The name comes from a public form, so escape it before putting it in HTML.
  const safeName = name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  const html = `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f6f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;padding:32px;">
        <tr><td>
          <p style="margin:0 0 16px;font-size:15px;">Hi ${safeName},</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;">Use this code to sign in to the Quantum Nexus Global blog community:</p>
          <p style="margin:0 0 24px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;font-family:'SFMono-Regular',Consolas,monospace;">${code}</p>
          <p style="margin:0 0 8px;font-size:13px;color:#6b7280;line-height:1.6;">The code expires in 10 minutes. If you didn't request it, you can ignore this email.</p>
          <p style="margin:24px 0 0;font-size:13px;color:#6b7280;">— Quantum Nexus Global</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = `Hi ${name},

Your Quantum Nexus Global sign-in code is: ${code}

It expires in 10 minutes. If you didn't request it, you can ignore this email.

— Quantum Nexus Global`;

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to,
      subject: `${code} is your Quantum Nexus Global sign-in code`,
      html,
      text,
    });
    return true;
  } catch (err) {
    console.error('[Email] Failed to send member OTP email:', err);
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────
// 14. Winter School Application Confirmation
//     Sent automatically after a QuantumXAI Winter School registration
//     is saved. Loops over shared social links; no hardcoded URLs.
// ─────────────────────────────────────────────────────────────────
export interface WinterSchoolConfirmationEmailContent {
  subject: string;
  html: string;
  text: string;
}

export function buildWinterSchoolConfirmationEmail(options: {
  name: string;
  socialLinks?: readonly QngSocialLink[];
}): WinterSchoolConfirmationEmailContent {
  const recipientName = options.name?.trim() || 'Applicant';
  const safeName = escapeHtml(recipientName);
  const socialLinks = (options.socialLinks ?? WINTER_SCHOOL_SOCIAL_LINKS).filter((link) =>
    /^https?:\/\//i.test(link.href.trim())
  );

  const socialRowsHtml = socialLinks
    .map((link) => {
      const safeLabel = escapeHtml(link.label);
      const safeHref = escapeHtml(link.href.trim());
      return `<tr>
        <td style="padding: 0 0 8px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;">
            <tr>
              <td style="padding: 10px 14px; font-size: 14px; line-height: 1.4;">
                <a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="color: #141415; font-weight: 600; text-decoration: none; display: block;">
                  ${safeLabel} &rarr;
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
    })
    .join('');

  const socialTextBlock = socialLinks
    .map((link) => `- ${link.label}: ${link.href.trim()}`)
    .join('\n');

  const subject = 'Your QNG Winter School application was received';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #FAF7F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #141415;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAF7F0; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <tr>
            <td style="padding: 28px 32px 20px; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align: middle;">
                    <img src="https://www.quantumnexusglobal.org/logo-mark.png" alt="Quantum Nexus Global" width="140" style="display: block; max-width: 140px; height: auto;" />
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    <span style="display: inline-block; background-color: #141415; color: #ffffff; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.6px; padding: 5px 12px; border-radius: 9999px;">
                      Online Program
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px 32px 24px;">
              <p style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #64748b; margin: 0 0 10px;">
                QuantumXAI Winter School
              </p>
              <h1 style="font-size: 22px; font-weight: 700; color: #141415; margin: 0 0 18px; line-height: 1.3;">
                Application Received
              </h1>
              <p style="font-size: 15px; line-height: 1.6; color: #1e293b; margin: 0 0 16px;">
                Hi ${safeName},
              </p>
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 16px;">
                Thank you for applying to the <strong>QuantumXAI Winter School</strong> organized by <strong>Quantum Nexus Global (QNG)</strong>. We have received your application.
              </p>
              <p style="font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 24px;">
                The Winter School takes place <strong>online</strong>. Further updates and next steps will be shared with you by email.
              </p>
              ${
                socialLinks.length > 0
                  ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 8px;">
                <tr>
                  <td style="padding: 20px 20px 12px;">
                    <p style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #64748b; margin: 0 0 12px;">
                      Follow us
                    </p>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      ${socialRowsHtml}
                    </table>
                  </td>
                </tr>
              </table>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="font-size: 12px; color: #64748b; margin: 0 0 4px; line-height: 1.5;">
                Quantum Nexus Global (QNG) &middot; QuantumXAI Winter School
              </p>
              <p style="font-size: 12px; color: #94a3b8; margin: 0;">
                &copy; 2026 Quantum Nexus Global
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Hi ${recipientName},

Thank you for applying to the QuantumXAI Winter School organized by Quantum Nexus Global (QNG). We have received your application.

The Winter School is an online program. Further updates and next steps will be shared with you by email.
${
  socialTextBlock
    ? `
Follow us:
${socialTextBlock}
`
    : ''
}
— The Quantum Nexus Global Team`;

  return { subject, html, text };
}

export async function sendWinterSchoolConfirmationEmail(
  to: string,
  name: string,
  options?: {
    transporter?: EmailTransporter | null;
    socialLinks?: readonly QngSocialLink[];
  }
): Promise<{ success: boolean; error?: string }> {
  const normalizedTo = typeof to === 'string' ? to.trim().toLowerCase() : '';
  if (!normalizedTo) {
    return { success: false, error: 'Recipient email address is required.' };
  }

  const transporter =
    options && 'transporter' in options
      ? options.transporter ?? null
      : await createTransporter();

  if (!transporter) {
    console.warn(
      '[Email] Skipping Winter School confirmation email — EMAIL_FROM/EMAIL_PASS not configured.'
    );
    return {
      success: false,
      error: 'Email service is not configured (EMAIL_FROM / EMAIL_PASS missing).',
    };
  }

  const from = process.env.EMAIL_FROM || 'no-reply@quantumnexusglobal.org';
  const { subject, html, text } = buildWinterSchoolConfirmationEmail({
    name,
    socialLinks: options?.socialLinks,
  });

  try {
    await transporter.sendMail({
      from: `"Quantum Nexus Global" <${from}>`,
      to: normalizedTo,
      subject,
      html,
      text,
    });
    return { success: true };
  } catch (err: unknown) {
    const reason = err instanceof Error ? err.message : 'SMTP delivery failed';
    console.error('[Email] Failed to send Winter School confirmation email.');
    return { success: false, error: reason };
  }
}
