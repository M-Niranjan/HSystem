import mongoose from 'mongoose';
import { HospitalMessage, Notification } from '../models/HospitalEntities.js';
import { sandboxDB } from './apiController.js';
import { sendEmailMessage, isEmailTransportConfigured } from '../utils/mailer.js';

const buildEmailBody = ({ inquiryCode, hospitalName, senderName, senderEmail, recipientName, message }) =>
  [
    `MediCare+ Message (${inquiryCode})`,
    `Hospital: ${hospitalName}`,
    `From: ${senderName}${senderEmail ? ` <${senderEmail}>` : ''}`,
    `To: ${recipientName || 'Support Desk'}`,
    '',
    message
  ].join('\n');

// 1. Send & Persist Message / Email (POST /api/messages/send)
export const sendHospitalMessage = async (req, res) => {
  try {
    const senderName = (req.body.senderName || req.body.name || req.user?.fullName || '').trim();
    const senderEmail = (req.body.senderEmail || req.body.email || req.user?.email || '').trim().toLowerCase();
    const recipientName = (req.body.recipientName || req.body.doctorName || 'General Support Desk').trim();
    const recipientEmail = (req.body.recipientEmail || req.body.to || '').trim().toLowerCase();
    const subject = (req.body.subject || `MediCare+ Inquiry - ${recipientName}`).trim();
    const message = (req.body.message || '').trim();
    const channel = ['email', 'whatsapp', 'query'].includes(req.body.channel) ? req.body.channel : 'email';
    const hospitalIdRaw = req.body.hospitalId || req.headers['x-hospital-id'] || req.user?.hospitalId || null;
    const hospitalName = (req.body.hospitalName || 'MediCare+ Central Hospital').trim();

    if (!senderName || !message) {
      return res.status(400).json({ message: 'Sender name and message content are required.' });
    }

    if (channel === 'email' && (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail))) {
      return res.status(400).json({ message: 'Please enter a valid recipient email address.' });
    }

    const inquiryCode = req.body.inquiryCode || `MSG-${Date.now().toString().slice(-6)}`;
    const bodyText = buildEmailBody({
      inquiryCode,
      hospitalName,
      senderName,
      senderEmail,
      recipientName,
      message
    });

    let emailResult = { delivered: false, configured: isEmailTransportConfigured(), provider: '' };
    if (channel === 'email' || req.body.sendEmailCopy === true) {
      emailResult = await sendEmailMessage({
        to: recipientEmail,
        replyTo: senderEmail || undefined,
        subject,
        text: bodyText
      });
    }

    const gmailComposeUrl = recipientEmail
      ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`
      : '';
    const mailtoUrl = recipientEmail
      ? `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`
      : '';

    const deliveryNote = emailResult.delivered
      ? `Email delivered via ${emailResult.provider.toUpperCase()} to ${recipientEmail}.`
      : emailResult.configured
      ? `Saved in Hospital Inbox; SMTP delivery error: ${emailResult.error || 'Unknown error'}. Use Gmail Web or Mail App below.`
      : 'Saved in Hospital Inbox. Configure SMTP / Resend in backend/.env for automatic background email delivery, or click Send via Gmail Web below.';

    let savedRecord = null;
    if (mongoose.connection.readyState === 1) {
      const validHospitalId = mongoose.Types.ObjectId.isValid(hospitalIdRaw) ? hospitalIdRaw : null;
      savedRecord = await HospitalMessage.create({
        hospitalId: validHospitalId,
        hospitalName,
        senderName,
        senderEmail,
        recipientName,
        recipientEmail,
        subject,
        message,
        channel,
        emailDelivered: Boolean(emailResult.delivered),
        emailProvider: emailResult.provider || '',
        deliveryNote,
        status: 'Unread'
      });

      if (validHospitalId) {
        await Notification.create({
          hospitalId: validHospitalId,
          title: `New ${channel === 'email' ? 'Email' : 'Patient'} Inquiry (${inquiryCode})`,
          message: `From ${senderName} to ${recipientName}: ${message.slice(0, 100)}`,
          isRead: false
        }).catch(() => {});
      }
    } else {
      savedRecord = {
        _id: `msg_${Date.now()}`,
        id: `msg_${Date.now()}`,
        hospitalId: hospitalIdRaw || 'hosp_default_1',
        hospitalName,
        senderName,
        senderEmail,
        recipientName,
        recipientEmail,
        subject,
        message,
        channel,
        emailDelivered: Boolean(emailResult.delivered),
        emailProvider: emailResult.provider || '',
        deliveryNote,
        status: 'Unread',
        createdAt: new Date().toISOString()
      };
      if (!Array.isArray(sandboxDB.messages)) sandboxDB.messages = [];
      sandboxDB.messages.unshift(savedRecord);
    }

    return res.status(201).json({
      success: true,
      inquiryCode,
      messageRecord: savedRecord,
      emailDelivered: Boolean(emailResult.delivered),
      emailConfigured: Boolean(emailResult.configured),
      emailError: emailResult.error || null,
      deliveryNote,
      gmailComposeUrl,
      mailtoUrl
    });
  } catch (error) {
    console.error('Send Hospital Message Error:', error);
    return res.status(500).json({ message: 'Failed to process inquiry message.' });
  }
};

// 2. Fetch Hospital Inbox Messages (GET /api/messages)
export const getHospitalMessages = async (req, res) => {
  try {
    const hospitalId = req.hospitalId;
    const isSuper = req.user?.role === 'PLATFORM_SUPER_ADMIN';

    if (mongoose.connection.readyState === 1) {
      const query = {};
      if (!isSuper) {
        if (!hospitalId || !mongoose.Types.ObjectId.isValid(hospitalId)) {
          return res.json({ messages: [], emailConfigured: isEmailTransportConfigured() });
        }
        query.hospitalId = hospitalId;
      } else if (hospitalId && mongoose.Types.ObjectId.isValid(hospitalId)) {
        query.hospitalId = hospitalId;
      }
      const messages = await HospitalMessage.find(query).sort({ createdAt: -1 }).limit(50);
      return res.json({ messages, emailConfigured: isEmailTransportConfigured() });
    }

    const list = (sandboxDB.messages || []).filter((m) =>
      isSuper ? (!hospitalId || m.hospitalId === hospitalId) : Boolean(hospitalId && m.hospitalId === hospitalId)
    );
    return res.json({ messages: list, emailConfigured: isEmailTransportConfigured() });
  } catch (error) {
    console.error('Get Hospital Messages Error:', error);
    return res.status(500).json({ message: 'Failed to load hospital inbox messages.' });
  }
};

// 3. Mark Message Read (PUT /api/messages/:id/read)
export const markHospitalMessageRead = async (req, res) => {
  try {
    const { id } = req.params;
    const hospitalId = req.hospitalId;
    const isSuper = req.user?.role === 'PLATFORM_SUPER_ADMIN';

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const query = { _id: id };
      if (!isSuper && hospitalId) {
        query.hospitalId = hospitalId;
      }
      const updated = await HospitalMessage.findOneAndUpdate(
        query,
        { $set: { status: 'Read' } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ message: 'Message not found in this hospital inbox' });
      return res.json({ messageRecord: updated });
    }
    const found = (sandboxDB.messages || []).find((m) => m._id === id || m.id === id);
    if (!found) {
      return res.status(404).json({ message: 'Message not found' });
    }
    if (!isSuper && hospitalId && found.hospitalId && found.hospitalId.toString() !== hospitalId.toString()) {
      return res.status(403).json({ message: 'Access denied: Message belongs to another hospital.' });
    }
    found.status = 'Read';
    return res.json({ messageRecord: found });
  } catch (error) {
    console.error('Mark Message Read Error:', error);
    return res.status(500).json({ message: 'Failed to update message status.' });
  }
};
