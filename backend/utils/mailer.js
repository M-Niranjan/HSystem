import net from 'net';
import tls from 'tls';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const sanitizeHeaderValue = (val = '') => String(val).replace(/[\r\n]+/g, ' ').trim();

const formatRfc2822Message = ({ from, to, replyTo, subject, text }) => {
  const headers = [
    `From: ${sanitizeHeaderValue(from)}`,
    `To: ${sanitizeHeaderValue(to)}`,
    replyTo ? `Reply-To: ${sanitizeHeaderValue(replyTo)}` : null,
    `Subject: =?UTF-8?B?${Buffer.from(sanitizeHeaderValue(subject), 'utf8').toString('base64')}?=`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit'
  ].filter(Boolean);

  // RFC 5321 dot-stuffing for DATA block
  const normalizedBody = String(text || '')
    .replace(/\r?\n/g, '\r\n')
    .replace(/^\./gm, '..');

  return `${headers.join('\r\n')}\r\n\r\n${normalizedBody}\r\n.\r\n`;
};

const createSmtpLineReader = (socket) => {
  let buffer = '';
  const waiters = [];

  const flush = () => {
    while (waiters.length > 0) {
      const lines = buffer.split('\r\n');
      let completeIdx = -1;
      for (let i = 0; i < lines.length - 1; i += 1) {
        if (/^\d{3} /.test(lines[i])) {
          completeIdx = i;
          break;
        }
      }
      if (completeIdx === -1) break;

      const replyLines = lines.slice(0, completeIdx + 1);
      buffer = lines.slice(completeIdx + 1).join('\r\n');
      const raw = replyLines.join('\r\n');
      const code = Number(replyLines[replyLines.length - 1].slice(0, 3));
      const { resolve } = waiters.shift();
      resolve({ code, raw });
    }
  };

  let currentSocket = null;
  const onData = (chunk) => {
    buffer += chunk.toString('utf8');
    flush();
  };
  const onError = (err) => {
    while (waiters.length > 0) {
      const { reject } = waiters.shift();
      reject(err);
    }
  };
  const onClose = () => {
    while (waiters.length > 0) {
      const { reject } = waiters.shift();
      reject(new Error('SMTP connection closed unexpectedly.'));
    }
  };

  const detachSocket = () => {
    if (!currentSocket) return;
    currentSocket.off('data', onData);
    currentSocket.off('error', onError);
    currentSocket.off('close', onClose);
    currentSocket = null;
  };

  const attachSocket = (sock) => {
    detachSocket();
    currentSocket = sock;
    sock.on('data', onData);
    sock.on('error', onError);
    sock.on('close', onClose);
  };

  attachSocket(socket);

  const readReply = () =>
    new Promise((resolve, reject) => {
      waiters.push({ resolve, reject });
      flush();
    });

  return { readReply, reattach: attachSocket, detach: detachSocket };
};

const sendCommand = async (socket, reader, cmd, expectedCodes) => {
  if (cmd !== null) {
    socket.write(`${cmd}\r\n`);
  }
  const reply = await reader.readReply();
  if (!expectedCodes.includes(reply.code)) {
    throw new Error(`SMTP error (${reply.code}): ${reply.raw}`);
  }
  return reply;
};

const extractEnvelopeAddress = (addr = '') => {
  const bracketed = String(addr).match(/<([^>]+)>/);
  return sanitizeHeaderValue(bracketed ? bracketed[1] : addr);
};

const sendViaSmtp = async ({ host, port, secure, user, pass, from, to, replyTo, subject, text }) => {
  const numericPort = Number(port) || (secure ? 465 : 587);
  const useImplicitTls = secure === true || numericPort === 465;

  let socket = useImplicitTls
    ? tls.connect({ host, port: numericPort, servername: host })
    : net.connect({ host, port: numericPort });

  socket.setTimeout(15000, () => {
    socket.destroy(new Error('SMTP server connection timed out.'));
  });

  await new Promise((resolve, reject) => {
    const event = useImplicitTls ? 'secureConnect' : 'connect';
    socket.once(event, resolve);
    socket.once('error', reject);
  });

  const reader = createSmtpLineReader(socket);

  try {
    // 220 Greeting
    await sendCommand(socket, reader, null, [220]);
    await sendCommand(socket, reader, 'EHLO medicareplus.local', [250]);

    // Upgrade to TLS via STARTTLS when connected on 587 / plain port
    if (!useImplicitTls) {
      await sendCommand(socket, reader, 'STARTTLS', [220]);
      reader.detach();
      socket = tls.connect({ socket, servername: host });
      await new Promise((resolve, reject) => {
        socket.once('secureConnect', resolve);
        socket.once('error', reject);
      });
      reader.reattach(socket);
      await sendCommand(socket, reader, 'EHLO medicareplus.local', [250]);
    }

    if (user && pass) {
      await sendCommand(socket, reader, 'AUTH LOGIN', [334]);
      await sendCommand(socket, reader, Buffer.from(user, 'utf8').toString('base64'), [334]);
      await sendCommand(socket, reader, Buffer.from(pass, 'utf8').toString('base64'), [235]);
    }

    await sendCommand(socket, reader, `MAIL FROM:<${extractEnvelopeAddress(from)}>`, [250]);
    await sendCommand(socket, reader, `RCPT TO:<${extractEnvelopeAddress(to)}>`, [250, 251]);
    await sendCommand(socket, reader, 'DATA', [354]);

    const mimePayload = formatRfc2822Message({ from, to, replyTo, subject, text });
    socket.write(mimePayload);
    const dataReply = await reader.readReply();
    if (dataReply.code !== 250) {
      throw new Error(`SMTP DATA rejected (${dataReply.code}): ${dataReply.raw}`);
    }

    try {
      await sendCommand(socket, reader, 'QUIT', [221]);
    } catch {
      // Server may close right after QUIT
    }

    socket.end();
    return {
      delivered: true,
      configured: true,
      provider: 'smtp',
      response: dataReply.raw
    };
  } catch (err) {
    socket.destroy();
    throw err;
  }
};

const sendViaResend = async ({ apiKey, from, to, replyTo, subject, text }) => {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [to],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject,
      text
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.message || data?.error?.message || `Resend HTTP ${response.status}`);
  }
  return {
    delivered: true,
    configured: true,
    provider: 'resend',
    messageId: data?.id || null
  };
};

export const isEmailTransportConfigured = () => {
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const smtpHost = (process.env.SMTP_HOST || (process.env.GMAIL_USER ? 'smtp.gmail.com' : '')).trim();
  return Boolean(resendKey || (smtpHost && smtpUser && smtpPass));
};

export const sendEmailMessage = async ({ to, replyTo, subject, text }) => {
  const cleanTo = sanitizeHeaderValue(to);
  if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
    return {
      delivered: false,
      configured: isEmailTransportConfigured(),
      error: 'Valid recipient email address is required.'
    };
  }

  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER || '').trim();
  const smtpPass = process.env.SMTP_PASS
    ? process.env.SMTP_PASS.trim()
    : (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const smtpHost = (process.env.SMTP_HOST || (process.env.GMAIL_USER ? 'smtp.gmail.com' : '')).trim();
  const smtpPort = (process.env.SMTP_PORT || '587').trim();
  const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === '465';
  const defaultFrom = (process.env.SMTP_FROM || smtpUser || 'onboarding@resend.dev').trim();

  if (resendKey) {
    try {
      return await sendViaResend({
        apiKey: resendKey,
        from: defaultFrom,
        to: cleanTo,
        replyTo,
        subject,
        text
      });
    } catch (err) {
      return {
        delivered: false,
        configured: true,
        provider: 'resend',
        error: err.message
      };
    }
  }

  if (smtpHost && smtpUser && smtpPass) {
    try {
      return await sendViaSmtp({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        user: smtpUser,
        pass: smtpPass,
        from: process.env.SMTP_FROM || smtpUser,
        to: cleanTo,
        replyTo,
        subject,
        text
      });
    } catch (err) {
      return {
        delivered: false,
        configured: true,
        provider: 'smtp',
        error: err.message
      };
    }
  }

  return {
    delivered: false,
    configured: false,
    error: 'Server SMTP / Resend credentials are not configured in backend/.env.'
  };
};
