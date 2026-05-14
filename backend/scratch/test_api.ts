import * as Brevo from '@getbrevo/brevo';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const apiInstance = new Brevo.TransactionalEmailsApi();
apiInstance.setApiKey(Brevo.TransactionalEmailsApiApiKeys.apiKey, process.env.BREVO_API_KEY!);

async function testSend() {
  const sendSmtpEmail = new Brevo.SendSmtpEmail();
  sendSmtpEmail.subject = "Test from Antigravity";
  sendSmtpEmail.htmlContent = "<html><body><h1>It works!</h1><p>Sent via Brevo API</p></body></html>";
  sendSmtpEmail.sender = { name: "Antigravity", email: process.env.EMAIL_FROM! };
  sendSmtpEmail.to = [{ email: process.env.EMAIL_FROM!, name: "Developer" }];

  try {
    const result = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log('Success:', result);
  } catch (error) {
    console.error('Failure:', error);
  }
}

testSend();
