import nodemailer from 'nodemailer';
import { getEnv } from '../config/env';
import { logger } from '../utils/logger';

export async function sendPasswordResetEmail(to: string, link: string): Promise<void> {
  const env = getEnv();
  const subject = 'LOVORIA — recuperar palavra-passe';
  const text = `Recebemos um pedido para repor a sua palavra-passe.\n\nAbra o link (válido por 1 hora):\n${link}\n\nSe não foi você, ignore este email.`;
  if (!env.SMTP_URL) {
    // Sem SMTP: em desenvolvimento escrevemos o link no terminal. Nunca em produção.
    if (env.NODE_ENV !== 'production') console.log(`\n[lovoria:dev-email] Para: ${to}\n${link}\n`);
    else logger.warn('mail.smtp_missing');
    return;
  }
  const transport = nodemailer.createTransport(env.SMTP_URL);
  await transport.sendMail({ from: env.EMAIL_FROM, to, subject, text });
}
