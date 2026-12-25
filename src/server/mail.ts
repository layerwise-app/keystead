import { env } from 'cloudflare:workers';
import { eq, sql } from 'drizzle-orm';
import { config } from '~/config';
import { db } from '~/db';
import { emailDays, inquiries } from '~/db/schema';
import { formatWall } from '~/lib/format';
import { today } from '~/lib/time';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

export type Mail = {
  subject: string;
  /** Plain paragraphs. */
  lines: string[];
  facts?: [label: string, value: string][];
  quote?: string;
  link?: { label: string; url: string };
};

export function render(mail: Mail): { html: string; text: string } {
  const { colors } = config.theme;
  const paragraph = (value: string) =>
    `<p style="margin:0 0 16px;font:16px/1.55 Helvetica,Arial,sans-serif;color:${colors.ink}">${escapeHtml(value).replace(/\n/g, '<br>')}</p>`;
  const facts = mail.facts?.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-top:1px solid ${colors.ink};margin:8px 0 24px">${mail.facts
        .map(
          ([label, value]) =>
            `<tr><td style="padding:10px 16px 10px 0;border-bottom:1px solid ${colors.line};font:13px/1.4 Helvetica,Arial,sans-serif;color:${colors.inkSoft};width:110px;vertical-align:top">${escapeHtml(label)}</td><td style="padding:10px 0;border-bottom:1px solid ${colors.line};font:15px/1.4 Helvetica,Arial,sans-serif;color:${colors.ink}">${escapeHtml(value)}</td></tr>`
        )
        .join('')}</table>`
    : '';
  const quote = mail.quote
    ? `<div style="border-left:3px solid ${colors.brick};padding:2px 0 2px 16px;margin:0 0 24px;font:italic 16px/1.5 Georgia,serif;color:${colors.ink}">${escapeHtml(mail.quote).replace(/\n/g, '<br>')}</div>`
    : '';
  const link = mail.link
    ? `<p style="margin:0 0 28px"><a href="${escapeHtml(mail.link.url)}" style="display:inline-block;background:${colors.moss};color:#ffffff;text-decoration:none;padding:12px 20px;font:15px Helvetica,Arial,sans-serif">${escapeHtml(mail.link.label)}</a></p>`
    : '';
  const { agent, brand } = config;
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:${colors.chalk}"><div style="max-width:560px;margin:0 auto;padding:32px 24px"><p style="margin:0 0 28px;font:22px Georgia,serif;color:${colors.ink}">${escapeHtml(brand.name)}</p>${mail.lines.map(paragraph).join('')}${quote}${facts}${link}<p style="margin:0;padding-top:16px;border-top:1px solid ${colors.line};font:13px/1.6 Helvetica,Arial,sans-serif;color:${colors.inkSoft}">${escapeHtml(agent.name)}<br>${escapeHtml(agent.phone)}<br>${escapeHtml(agent.email)}</p></div></body></html>`;
  const text = [
    ...mail.lines,
    ...(mail.quote ? [mail.quote.replace(/^/gm, '> ')] : []),
    ...(mail.facts?.length
      ? [mail.facts.map(([l, v]) => `${l}: ${v}`).join('\n')]
      : []),
    ...(mail.link ? [`${mail.link.label}: ${mail.link.url}`] : []),
    `${agent.name}\n${agent.phone}\n${agent.email}`
  ].join('\n\n');
  return { html, text };
}

/** Takes one of today's emails, or returns false when they are used up. */
export async function takeEmail(day = today()): Promise<boolean> {
  const rows = await db
    .insert(emailDays)
    .values({ day, count: 1 })
    .onConflictDoUpdate({
      target: emailDays.day,
      set: { count: sql`${emailDays.count} + 1` },
      setWhere: sql`${emailDays.count} < ${config.limits.emailsPerDay}`
    })
    .returning({ count: emailDays.count });
  return rows.length > 0;
}

/** Sends one email. Never throws: what caused it is already saved. */
export async function sendMail(to: string, mail: Mail): Promise<string> {
  try {
    if (!(await takeEmail())) return 'daily limit reached';
    const { error } = await env.EMAIL.send({
      to,
      subject: mail.subject.replace(/\s+/g, ' ').slice(0, 200),
      ...render(mail)
    });
    if (!error) return 'sent';
    console.warn(`[email] ${error.code} ${error.message}`);
    return error.code.replaceAll('_', ' ');
  } catch (error) {
    console.warn('[email] not sent', error);
    return 'send failed';
  }
}

/** Sends to the person behind an inquiry and notes how that went. */
export async function mailPerson(inquiryId: string, to: string, mail: Mail) {
  const state = await sendMail(to, mail);
  await db
    .update(inquiries)
    .set({ emailState: state })
    .where(eq(inquiries.id, inquiryId));
  return state;
}

type ViewingMail = {
  name: string;
  home: string;
  address: string;
  startsAt: string;
  url: string;
};
const viewingFacts = (v: ViewingMail): [string, string][] => [
  ['Home', v.home],
  ['When', formatWall(v.startsAt)],
  ['Where', v.address]
];

export const mails = {
  viewingRequested: (v: ViewingMail): Mail => ({
    subject: `Viewing requested: ${v.home}`,
    lines: [
      `Dear ${v.name},`,
      'Thank you. I’m holding this time for you and will confirm it myself, usually the same day.'
    ],
    facts: viewingFacts(v),
    link: { label: 'See your request', url: v.url }
  }),
  viewingConfirmed: (v: ViewingMail & { reply: string }): Mail => ({
    subject: `Confirmed: ${v.home}, ${formatWall(v.startsAt)}`,
    lines: [
      `Dear ${v.name},`,
      'Your viewing is confirmed. I’ll meet you at the door. The link below has the address and a calendar file.'
    ],
    quote: v.reply || undefined,
    facts: viewingFacts(v),
    link: { label: 'Address and calendar file', url: v.url }
  }),
  viewingMoved: (v: ViewingMail & { reply: string; from: string }): Mail => ({
    subject: `New time: ${v.home}, ${formatWall(v.startsAt)}`,
    lines: [
      `Dear ${v.name},`,
      `I had to move your viewing from ${formatWall(v.from)}. The new time is below. If it doesn’t suit you, just reply and we’ll find another.`
    ],
    quote: v.reply || undefined,
    facts: viewingFacts(v),
    link: { label: 'New time and calendar file', url: v.url }
  }),
  viewingDeclined: (v: ViewingMail & { reply: string; again: string }): Mail => ({
    subject: `About your viewing of ${v.home}`,
    lines: [
      `Dear ${v.name},`,
      `I’m sorry, I can’t show you ${v.home} on ${formatWall(v.startsAt)}. You’re welcome to pick another time.`
    ],
    quote: v.reply || undefined,
    link: { label: 'See other times', url: v.again }
  }),
  messageReceived: (v: { name: string; about: string }): Mail => ({
    subject: `I have your ${v.about}`,
    lines: [
      `Dear ${v.name},`,
      'Thank you for writing. I read every message myself and answer within one working day.'
    ]
  }),
  agentNotice: (v: {
    what: string;
    name: string;
    email: string;
    phone: string;
    message: string;
    facts: [string, string][];
    url: string;
  }): Mail => ({
    subject: `${v.what}: ${v.name}`,
    lines: [`${v.name} has sent you a ${v.what.toLowerCase()}.`],
    quote: v.message || undefined,
    facts: [
      ...v.facts,
      ['Email', v.email],
      ...(v.phone ? ([['Phone', v.phone]] as [string, string][]) : [])
    ],
    link: { label: 'Open in the dashboard', url: v.url }
  })
};
