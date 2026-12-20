export interface FormEnvironment {
  CONTACT_EMAIL?: string;
  CONTACT_SENDER_EMAIL?: string;
  CONTACT_MAIL?: SendEmail;
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  NEWSLETTER_ENABLED?: string;
}
const reply = (message: string, status = 200) =>
  new Response(message, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export async function handleForm(
  request: Request,
  env: FormEnvironment,
  kind: 'contact' | 'newsletter',
  send: typeof fetch = fetch,
  accepted?: (reference: string, ids: string[], appointment: string | null, studio: string | null) => Promise<void>,
) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply('Please submit the form from this website.', 403);
  if (Number(request.headers.get('content-length')) > 20000) return reply('The submission is too large.', 413);
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 20000) return reply('The submission is too large.', 413);
    if (request.headers.get('content-type')?.includes('application/json')) {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return reply('Invalid submission.', 400);
      body = parsed as Record<string, unknown>;
    } else if (request.headers.get('content-type')?.includes('application/x-www-form-urlencoded')) {
      body = Object.fromEntries(new URLSearchParams(raw));
    } else return reply('Unsupported form format.', 415);
  } catch {
    return reply('Invalid submission.', 400);
  }
  const field = (key: string) => (typeof body[key] === 'string' ? body[key].trim() : '');
  if (field('company_name')) return reply('Thank you for your submission.');
  const email = field('email');
  const fullname = field('fullname');
  const phone = field('phone');
  const message = field('message');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320)
    return reply('Please provide a valid email address.', 400);
  if (
    kind === 'contact' &&
    (!fullname || !phone || !message || fullname.length > 100 || phone.length > 50 || message.length > 5000)
  ) {
    return reply('Please complete your name, phone number and message within the displayed limits.', 400);
  }
  const brief = [
    ['dimensions', 'Room dimensions'],
    ['area', 'Installation area'],
    ['budget', 'Budget (AED)'],
    ['timeline', 'Timeline'],
    ['reply', 'Preferred reply'],
    ['project', 'Project type'],
  ];
  if (
    kind === 'contact' &&
    (brief.some(([key]) => field(key).length > 80 || /[\r\n]/.test(field(key))) ||
      !['', 'WhatsApp', 'Email', 'Phone'].includes(field('reply')))
  )
    return reply('Check your project details and preferred reply method.', 400);
  const project = brief
    .filter(([key]) => field(key))
    .map(([key, label]) => label + ': ' + field(key))
    .join('\n');
  if (kind === 'newsletter' && field('consent') !== 'yes')
    return reply('Please confirm that you want to receive the newsletter.', 400);
  const mail = env.CONTACT_MAIL;
  const sender = env.CONTACT_SENDER_EMAIL;
  const recipient = env.CONTACT_EMAIL;
  if (
    !env.TURNSTILE_SECRET_KEY ||
    (kind === 'contact'
      ? typeof mail?.send !== 'function' ||
        recipient !== 'info@tiadecors.com' ||
        !sender ||
        !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(sender)
      : !env.RESEND_API_KEY || env.NEWSLETTER_ENABLED !== 'true')
  ) {
    return reply('This form is temporarily unavailable. Please contact info@tiadecors.com.', 503);
  }
  const appointment = kind === 'contact' ? field('appointment') : '';
  if (appointment) {
    const time = Date.parse(appointment + '+04:00');
    if (
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(appointment) ||
      !Number.isFinite(time) ||
      time <= Date.now() ||
      new Date(time + 14400000).toISOString().slice(0, 16) !== appointment
    )
      return reply('Please choose a valid future date and time in Dubai.', 400);
  }
  const token = field('cf-turnstile-response') || field('turnstileToken');
  if (!token || token.length > 2048) return reply('Please complete the security check and try again.', 400);
  try {
    const validation = await send('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        ...(request.headers.get('cf-connecting-ip') ? { remoteip: request.headers.get('cf-connecting-ip')! } : {}),
      }),
    });
    const result = validation.ok ? ((await validation.json()) as { success?: boolean; hostname?: string }) : null;
    if (!result?.success || result.hostname?.toLowerCase() !== new URL(request.url).hostname.toLowerCase())
      return reply('The security check expired or failed. Please try again.', 400);
    if (kind === 'newsletter') {
      const response = await send('https://api.resend.com/contacts', {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, unsubscribed: false }),
      });
      if (!response.ok) {
        console.error('Form provider failure', { kind, status: response.status });
        return reply('We could not complete your request. Please try again or email info@tiadecors.com.', 502);
      }
      return reply('Thank you! You are subscribed to the TIA Interior newsletter.');
    }
    const reference = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(field('reference'))
      ? field('reference')
      : crypto.randomUUID();
    const studio = /^\/(?:(?:services|portfolio)\/[a-z0-9-]{1,120}|service-details|portfolio-details)\/$/.test(
      field('studio'),
    )
      ? field('studio')
      : null;
    const ids = field('designs')
      .split(',')
      .filter((v) => /^[a-z0-9-]{1,80}$/.test(v))
      .slice(0, 12);
    // The deadline bounds our wait only. A late acceptance is possible, so never auto-retry.
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        mail!.send({
          from: { name: 'TIA Interior', email: sender! },
          to: recipient!,
          replyTo: email,
          subject: `Website enquiry from ${fullname.replace(/[\r\n]/g, ' ')}`,
          text: `Enquiry: ${reference}\nStudio page: ${studio || 'None'}\nDesigns: ${ids.map((id) => 'TIA-' + id).join(', ') || 'General'}\nRequested consultation (Dubai): ${appointment || 'None'}\nName: ${fullname}\nEmail: ${email}\nPhone: ${phone}\n${project ? project + '\n' : ''}Message: ${message}`,
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Email deadline exceeded')), 15000);
        }),
      ]);
      if (typeof result?.messageId !== 'string' || !result.messageId.trim()) throw new Error('Missing acceptance');
    } catch {
      console.error('Form provider failure', { kind, reference });
      return reply('We could not complete your request. Please try again or email info@tiadecors.com.', 502);
    } finally {
      clearTimeout(timer);
    }
    if (accepted)
      await accepted(reference, ids, appointment || null, studio).catch(() =>
        console.error('Accepted enquiry missing from dashboard', reference),
      );
    return reply('Thank you! Your message has been sent.');
  } catch {
    console.error('Form provider unavailable', { kind });
    return reply('The service is temporarily unavailable. Please try again shortly.', 502);
  }
}
