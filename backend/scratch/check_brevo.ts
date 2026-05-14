import * as Brevo from '@getbrevo/brevo';

const sendSmtpEmail = new Brevo.SendSmtpEmail();
console.log('Properties:', Object.getOwnPropertyNames(sendSmtpEmail));
console.log('Constructor:', sendSmtpEmail.constructor.name);

const attachment = new Brevo.SendSmtpEmailAttachment();
console.log('Attachment Properties:', Object.getOwnPropertyNames(attachment));
