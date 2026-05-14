import * as Brevo from '@getbrevo/brevo';

console.log('Brevo Exports:', Object.keys(Brevo));

const sendSmtpEmail = new Brevo.SendSmtpEmail();
console.log('SendSmtpEmail instance properties:', Object.getOwnPropertyNames(sendSmtpEmail));

// In V3, attachments are typically plain objects in an array
const attachment = {
  content: Buffer.from('test content').toString('base64'),
  name: 'test.txt'
};
console.log('Test attachment object:', attachment);

