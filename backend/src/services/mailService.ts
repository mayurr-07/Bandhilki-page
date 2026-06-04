import * as Brevo from "@getbrevo/brevo";
import PDFDocument from "pdfkit";
import * as path from "path";
import * as fs from "fs";

// ─── Brevo API Client Initialization ──────────────────────────────────────────
const apiInstance = new Brevo.TransactionalEmailsApi();


// ─── Types ────────────────────────────────────────────────────────────────────
export interface InvitationEmailOptions {
  name: string;
  email: string;
  qrToken: string;
  qrImageBase64: string; // full data-URL: "data:image/png;base64,..."
  senderName?: string;
  replyToEmail?: string;
}

export interface TestEmailOptions {
  toEmail: string;
  senderName?: string;
  replyToEmail?: string;
}

// ─── Helper: strip data-URL prefix, return raw base64 ────────────────────────
function extractBase64(dataUrl: string): string {
  return dataUrl.replace(/^data:image\/\w+;base64,/, "");
}

// ─── HTML email template ──────────────────────────────────────────────────────
const INVITE_HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <title>Bandhilki - Premium Creator Event</title>
    <style type="text/css">
        body, p, h1, h2, h3, h4, h5, h6 { margin: 0; padding: 0; }
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; display: block; }
        table { border-collapse: collapse !important; }
        body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #000000; }
        
        a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; font-size: inherit !important; font-family: inherit !important; font-weight: inherit !important; line-height: inherit !important; }

        @media screen and (max-width: 600px) {
            .container { width: 100% !important; max-width: 100% !important; }
            .mobile-padding { padding-left: 20px !important; padding-right: 20px !important; }
            .mobile-block { display: block !important; width: 100% !important; box-sizing: border-box !important; margin-bottom: 20px !important; }
            .mobile-hide { display: none !important; height: 0 !important; max-height: 0 !important; overflow: hidden !important; }
            .mobile-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; margin-bottom: 15px !important; text-align: center !important; }
            .hero-title { font-size: 38px !important; line-height: 44px !important; letter-spacing: 4px !important; }
            .hero-subtitle { font-size: 11px !important; letter-spacing: 3px !important; }
            .card-padding { padding: 40px 20px !important; }
            .cta-text { font-size: 15px !important; padding: 25px 40px !important; letter-spacing: 4px !important; }
        }
    </style>
    <!--[if mso]>
    <style type="text/css">
        body, table, td, p, a, h1, h2, h3, h4, h5 { font-family: Arial, sans-serif !important; }
    </style>
    <![endif]-->
</head>
<body style="margin: 0; padding: 0; width: 100%; background-color: #000000; -webkit-font-smoothing: antialiased;">

<table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #000000;">
    <tr>
        <td align="center" valign="top">
            
            <!-- MAIN CONTAINER -->
            <table border="0" cellpadding="0" cellspacing="0" width="600" class="container" style="background-color: #000000; max-width: 600px; margin: 0 auto;">
                
                <!-- HEADER WITH LOGO -->
                <tr>
                    <td align="center" style="padding: 40px 20px 30px 20px;">
                        <img src="{{LOGO_IMAGE}}" alt="Bandhilki Logo" width="50" style="display: block; border: 0; margin: 0 auto 20px auto; max-width: 50px;" />
                        <h1 style="color: #D4AF37; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 900; letter-spacing: 10px; margin: 0; text-transform: uppercase;">BANDHILKI</h1>
                        <p style="color: #444444; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 9px; letter-spacing: 6px; margin: 12px 0 0 0; text-transform: uppercase;">Events That Bond</p>
                    </td>
                </tr>

                <!-- CINEMATIC HERO (SEAMLESS MERGE) -->
                <tr>
                    <td align="center" style="padding: 0; line-height: 0; font-size: 0;">
                        <img src="{{HERO_IMAGE}}" alt="Legendary Creator Event" width="600" style="display: block; width: 100%; max-width: 600px; background-color: #050505; border: none; margin: 0; padding: 0;" />
                    </td>
                </tr>
                <tr>
                    <!-- Using a dark gradient fallback to black to create a cinematic fade illusion from the image -->
                    <td align="center" style="background-color: #000000; background: linear-gradient(to bottom, #111111 0%, #000000 25%); padding: 60px 20px 70px 20px;">
                        <h2 class="hero-title" style="color: #FFFFFF; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 54px; font-weight: 900; margin: 0; letter-spacing: 6px; line-height: 60px; text-transform: uppercase;">YOU’RE<br>OFFICIALLY IN</h2>
                        
                        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 40px 0;">
                            <tr>
                                <td align="center">
                                    <div style="height: 1px; width: 60px; background-color: #D4AF37; margin: 0 auto; line-height: 1px; font-size: 1px; opacity: 0.8;">&nbsp;</div>
                                </td>
                            </tr>
                        </table>
                        
                        <p class="hero-subtitle" style="color: #D4AF37; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 14px; margin: 0; letter-spacing: 5px; text-transform: uppercase; font-weight: bold;">Join the legend. Be part of the experience.</p>
                    </td>
                </tr>

                <!-- LUXURY CONFIRMATION -->
                <tr>
                    <td align="center" style="padding: 0 20px;" class="mobile-padding">
                        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #030303; border: 1px solid #1A1A1A;">
                            <tr>
                                <td align="center" style="padding: 60px 40px;" class="card-padding">
                                    <p style="color: #D4AF37; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 4px; text-transform: uppercase; margin: 0 0 30px 0; font-weight: bold;">Exclusive Invitation Accepted</p>
                                    <p style="color: #FFFFFF; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; font-style: italic; margin: 0 0 20px 0;">Hello {{USER_NAME}},</p>
                     <p style="color: #777777; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 16px; line-height: 30px; margin: 0; font-weight: 300;">
  Your registration for
  <span style="color: #FFFFFF; font-weight: 600; letter-spacing: 1px;">
    {{EVENT_NAME}}
  </span>
  has been formally verified. You have officially secured your place among the legends.
</p>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>

                <!-- PREMIUM GOLD DIVIDER -->
                <tr>
                    <td align="center" style="padding: 50px 0;">
                        <table border="0" cellpadding="0" cellspacing="0" width="40">
                            <tr><td style="border-top: 1px solid #D4AF37; line-height: 1px; font-size: 1px; opacity: 0.6;">&nbsp;</td></tr>
                        </table>
                    </td>
                </tr>

                <!-- LEGENDARY VIP ACCESS PASS -->
                <tr>
                    <td align="center" style="padding: 0 20px;" class="mobile-padding">
                        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #020202; border: 1px solid #151515;">
                            <tr>
                                <td align="center" style="padding: 8px;">
                                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border: 1px solid #D4AF37; padding: 70px 20px;">
                                        <tr>
                                            <td align="center">
                                                <h3 style="color: #FFFFFF; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 26px; font-weight: 900; margin: 0 0 15px 0; letter-spacing: 10px; text-transform: uppercase;">VIP ACCESS PASS</h3>
                                                <p style="color: #D4AF37; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 11px; letter-spacing: 4px; text-transform: uppercase; margin: 0 0 50px 0; font-weight: bold;">Present this credential for exclusive entry</p>
                                                
                                                <!-- Luxury QR Frame -->
                                                <table border="0" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; padding: 15px;">
                                                    <tr>
                                                        <td align="center" style="border: 1px solid #CCCCCC; padding: 10px;">
                                                            <img src="{{QR_IMAGE}}" alt="VIP QR Code" width="220" height="220" style="display: block; width: 220px; height: 220px; border: 0;" />
                                                        </td>
                                                    </tr>
                                                </table>
                                                
                                                <p style="color: #666666; font-family: Georgia, 'Times New Roman', serif; font-size: 15px; font-style: italic; letter-spacing: 1px; margin: 50px 0 0 0;">Your access has been secured.</p>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>

                <!-- PREMIUM GOLD DIVIDER -->
                <tr>
                    <td align="center" style="padding: 50px 0;">
                        <table border="0" cellpadding="0" cellspacing="0" width="40">
                            <tr><td style="border-top: 1px solid #D4AF37; line-height: 1px; font-size: 1px; opacity: 0.6;">&nbsp;</td></tr>
                        </table>
                    </td>
                </tr>

                <!-- 3 LUXURY CINEMATIC CARDS (EVENT DETAILS) -->
                <tr>
                    <td align="center" style="padding: 0 20px;" class="mobile-padding">
                        <!--[if mso]>
                        <table border="0" cellpadding="0" cellspacing="0" width="100%">
                        <tr>
                        <td width="180" valign="top">
                        <![endif]-->
                        <table border="0" cellpadding="0" cellspacing="0" width="180" align="left" class="mobile-block" style="background-color: #040404; border-top: 2px solid #D4AF37;">
                            <tr>
                                <td align="center" style="padding: 40px 15px;">
                                    <p style="color: #666666; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 4px; text-transform: uppercase; margin: 0 0 15px 0; font-weight: bold;">Date</p>
                                    <p style="color: #FFFFFF; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 17px; font-weight: 300; margin: 0; line-height: 26px; letter-spacing: 1px;">{{EVENT_DATE}}</p>
                                </td>
                            </tr>
                        </table>
                        <!--[if mso]>
                        </td>
                        <td width="10" valign="top"></td>
                        <td width="180" valign="top">
                        <![endif]-->
                        <table border="0" cellpadding="0" cellspacing="0" width="10" align="left" class="mobile-hide">
                            <tr><td style="font-size: 1px; line-height: 1px;">&nbsp;</td></tr>
                        </table>
                        <table border="0" cellpadding="0" cellspacing="0" width="180" align="left" class="mobile-block" style="background-color: #040404; border-top: 2px solid #D4AF37;">
                            <tr>
                                <td align="center" style="padding: 40px 15px;">
                                    <p style="color: #666666; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 4px; text-transform: uppercase; margin: 0 0 15px 0; font-weight: bold;">Time</p>
                                    <p style="color: #FFFFFF; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 17px; font-weight: 300; margin: 0; line-height: 26px; letter-spacing: 1px;">{{EVENT_TIME}}</p>
                                </td>
                            </tr>
                        </table>
                        <!--[if mso]>
                        </td>
                        <td width="10" valign="top"></td>
                        <td width="180" valign="top">
                        <![endif]-->
                        <table border="0" cellpadding="0" cellspacing="0" width="10" align="left" class="mobile-hide">
                            <tr><td style="font-size: 1px; line-height: 1px;">&nbsp;</td></tr>
                        </table>
                        <table border="0" cellpadding="0" cellspacing="0" width="180" align="left" class="mobile-block" style="background-color: #040404; border-top: 2px solid #D4AF37;">
                            <tr>
                                <td align="center" style="padding: 40px 15px;">
                                    <p style="color: #666666; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 4px; text-transform: uppercase; margin: 0 0 15px 0; font-weight: bold;">Venue</p>
                                    <p style="color: #FFFFFF; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 17px; font-weight: 300; margin: 0; line-height: 26px; letter-spacing: 1px;">{{EVENT_VENUE}}</p>
                                </td>
                            </tr>
                        </table>
                        <!--[if mso]>
                        </td>
                        </tr>
                        </table>
                        <![endif]-->
                        <div style="clear: both;"></div>
                    </td>
                </tr>

                <!-- PREMIUM GOLD DIVIDER -->
                <tr>
                    <td align="center" style="padding: 50px 0;">
                        <table border="0" cellpadding="0" cellspacing="0" width="40">
                            <tr><td style="border-top: 1px solid #D4AF37; line-height: 1px; font-size: 1px; opacity: 0.6;">&nbsp;</td></tr>
                        </table>
                    </td>
                </tr>

                <!-- IMPORTANT NOTES -->
                <tr>
                    <td align="center" style="padding: 0 20px;" class="mobile-padding">
                        <table border="0" cellpadding="0" cellspacing="0" width="100%">
                            <tr>
                                <td align="center" style="padding: 50px 40px; border: 1px solid #1A1A1A; background-color: #020202;">
                                    <h4 style="color: #D4AF37; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 12px; letter-spacing: 5px; text-transform: uppercase; margin: 0 0 30px 0; font-weight: bold;">Important Access Information</h4>
                                    <ul style="color: #777777; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 14px; line-height: 30px; margin: 0; padding: 0 0 0 20px; text-align: left; font-weight: 300;">
                                        <li style="margin-bottom: 12px;">Have your exclusive QR code ready upon arrival.</li>
                                        <li style="margin-bottom: 12px;">Arrive early to experience the seamless entry sequence.</li>
                                        <li style="margin-bottom: 0;">Access is strictly subject to final security verification.</li>
                                    </ul>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>

                <!-- CINEMATIC ENDING SPACING -->
                <tr>
                    <td align="center" style="padding: 70px 0 30px 0;">
                        <table border="0" cellpadding="0" cellspacing="0" width="40">
                            <tr><td style="border-top: 1px solid #D4AF37; line-height: 1px; font-size: 1px; opacity: 0.6;">&nbsp;</td></tr>
                        </table>
                    </td>
                </tr>

                <!-- LEGENDARY CTA BUTTON -->
                <tr>
                    <td align="center" style="padding: 0 20px;" class="mobile-padding">
                        <table border="0" cellpadding="0" cellspacing="0" width="100%">
                            <tr>
                                <td align="center">
                                    <!-- Double border luxury effect -->
                                    <table border="0" cellpadding="0" cellspacing="0">
                                        <tr>
                                            <td align="center" style="border: 1px solid #D4AF37; padding: 6px;">
                                                <table border="0" cellpadding="0" cellspacing="0" width="100%">
                                                    <tr>
                                                        <td align="center" bgcolor="#D4AF37" style="background-color: #D4AF37;">
                                                            <a href="{{CTA_LINK}}" target="_blank" class="cta-text" style="display: block; color: #000000; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 18px; font-weight: 900; text-decoration: none; padding: 28px 80px; text-transform: uppercase; letter-spacing: 6px;">ENTER THE LEGEND</a>
                                                        </td>
                                                    </tr>
                                                </table>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>

                <!-- PREMIUM SOCIAL SECTION -->
                <tr>
                    <td align="center" style="padding: 80px 20px 60px 20px;" class="mobile-padding">
                        <p style="color: #D4AF37; font-family: Georgia, 'Times New Roman', serif; font-size: 18px; font-style: italic; margin: 0 0 15px 0; letter-spacing: 1px;">The journey continues</p>
                        <p style="color: #FFFFFF; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 26px; font-weight: 900; letter-spacing: 8px; text-transform: uppercase; margin: 0 0 20px 0;">FOLLOW THE LEGEND</p>
                        <p style="color: #666666; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 13px; font-weight: 300; letter-spacing: 2px; margin: 0 0 50px 0; text-transform: uppercase;">Stay connected to the creator journey.</p>
                        
                        <table border="0" cellpadding="0" cellspacing="0">
                            <tr>
                                <td align="center">
                                    <!--[if mso]>
                                    <table border="0" cellspacing="0" cellpadding="0">
                                    <tr>
                                    <td align="center" style="padding: 0 10px;">
                                    <![endif]-->
                                    <a href="https://www.instagram.com/shreemanlegend/" target="_blank" class="mobile-btn" style="display: inline-block; background-color: #050505; color: #D4AF37; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 11px; font-weight: 600; text-decoration: none; padding: 20px 45px; border: 1px solid #1A1A1A; text-transform: uppercase; letter-spacing: 4px; margin: 0 10px;">Instagram</a>
                                    <!--[if mso]>
                                    </td>
                                    <td align="center" style="padding: 0 10px;">
                                    <![endif]-->
                                    <a href="https://www.youtube.com/@shreemanlegendliveofficial" target="_blank" class="mobile-btn" style="display: inline-block; background-color: #050505; color: #D4AF37; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 11px; font-weight: 600; text-decoration: none; padding: 20px 45px; border: 1px solid #1A1A1A; text-transform: uppercase; letter-spacing: 4px; margin: 0 10px;">YouTube</a>
                                    <!--[if mso]>
                                    </td>
                                    </tr>
                                    </table>
                                    <![endif]-->
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>

                <!-- CINEMATIC ENDING -->
                <tr>
                    <td align="center" style="padding: 50px 20px 80px 20px;" class="mobile-padding">
                        <table border="0" cellpadding="0" cellspacing="0" width="40" style="margin-bottom: 40px;">
                            <tr><td style="border-top: 1px solid #222222; line-height: 1px; font-size: 1px;">&nbsp;</td></tr>
                        </table>
                        <h2 style="color: #FFFFFF; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 22px; font-weight: 900; letter-spacing: 10px; text-transform: uppercase; margin: 0 0 30px 0;">THE COMMUNITY AWAITS</h2>
                        <p style="color: #D4AF37; font-family: Georgia, 'Times New Roman', serif; font-size: 24px; font-style: italic; line-height: 40px; margin: 0; letter-spacing: 1px;">This is more than an event.<br>It’s an experience.</p>
                    </td>
                </tr>

                <!-- LUXURY FOOTER -->
                <tr>
                    <td align="center" style="padding: 60px 20px; border-top: 1px solid #111111; background-color: #030303;">
                        <img src="{{LOGO_IMAGE}}" alt="Bandhilki" width="30" style="display: block; border: 0; margin: 0 auto 25px auto; max-width: 30px; opacity: 0.5;" />
                        <p style="color: #555555; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 10px; letter-spacing: 5px; text-transform: uppercase; margin: 0 0 20px 0; font-weight: bold;">Bandhilki × Premium Creator Experience</p>
                        <p style="color: #333333; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 11px; margin: 0; letter-spacing: 2px;">Support: <a href="mailto:{{SUPPORT_CONTACT}}" style="color: #D4AF37; text-decoration: none;">{{SUPPORT_CONTACT}}</a></p>
                    </td>
                </tr>

            </table>
            <!-- END MAIN CONTAINER -->
            
        </td>
    </tr>
</table>

</body>
</html>`;

function buildInviteHtml(name: string, qrToken: string, qrImageSrc: string = "cid:bandhilki-qr.png"): string {
  const eventName = process.env.EVENT_NAME || "Bandhilki Event";
  const eventDate = process.env.EVENT_DATE || "22 May 2026";
  const eventTime = process.env.EVENT_TIME || "2:00 PM";
  const eventVenue = process.env.EVENT_VENUE || "Mumbai";
  const supportContact = process.env.SUPPORT_CONTACT || "Instagram: @shreemanlegend";
  const ctaLink = process.env.CTA_LINK || "https://www.instagram.com/shreemanlegend/";
  const heroImage = process.env.HERO_IMAGE_URL || "https://i.ibb.co/5x6bWYZV/Chat-GPT-Image-May-17-2026-12-50-30-PM.png";
  const logoImage = process.env.LOGO_IMAGE_URL || "https://i.ibb.co/FkrZrwjF/logo-removebg-preview.png";

  return INVITE_HTML_TEMPLATE
    .replace(/{{USER_NAME}}/g, name)
    .replace(/{{EVENT_NAME}}/g, eventName)
    .replace(/{{EVENT_DATE}}/g, eventDate)
    .replace(/{{EVENT_TIME}}/g, eventTime)
    .replace(/{{EVENT_VENUE}}/g, eventVenue)
    .replace(/{{SUPPORT_CONTACT}}/g, supportContact)
    .replace(/{{CTA_LINK}}/g, ctaLink)
    .replace(/{{HERO_IMAGE}}/g, heroImage)
    .replace(/{{LOGO_IMAGE}}/g, logoImage)
    .replace(/{{QR_IMAGE}}/g, qrImageSrc);
}

// ─── Build plain-text fallback ────────────────────────────────────────────────
function buildInviteText(name: string, qrToken: string): string {
  const eventName = process.env.EVENT_NAME || "Bandhilki Event";
  const eventDate = process.env.EVENT_DATE || "22 May 2026";
  const eventTime = process.env.EVENT_TIME || "2:00 PM";
  const eventVenue = process.env.EVENT_VENUE || "Mumbai";
  const supportContact = process.env.SUPPORT_CONTACT || "Instagram: @shreemanlegend";

  return [
    `🎟️ ${name}, Your VIP Access for ${eventName} is Confirmed`,
    "=======================================================",
    "",
    `Hello ${name},`,
    "",
    `Your registration for ${eventName} has been formally verified.`,
    `You have officially secured your place among the legends.`,
    "",
    "EVENT DETAILS:",
    `Date: ${eventDate}`,
    `Time: ${eventTime}`,
    `Venue: ${eventVenue}`,
    "",
    "Your exclusive QR entry pass is attached to this email.",
    `Security Token: ${qrToken}`,
    "",
    "Entry Instructions:",
    "1. Save this email or take a screenshot of your QR code.",
    "2. Arrive at the venue and proceed to the entry gate.",
    "3. Present your QR code to the scanner operator.",
    "4. Your attendance is marked instantly — no printed ticket needed.",
    "",
    `Support: ${supportContact}`,
    "",
    "IMPORTANT: Do not share your QR code. It is unique to your registration.",
    "",
    "© BANDHILKI Events. All rights reserved.",
  ].join("\n");
}

// ─── Build PDF buffer ─────────────────────────────────────────────────────────
export function buildPdfAttachment(name: string, qrToken: string, qrBuffer: Buffer): Promise<Buffer> {
  const eventName = process.env.EVENT_NAME || "Bandhilki Event";
  const eventDate = process.env.EVENT_DATE || "22 May 2026";
  const eventVenue = process.env.EVENT_VENUE || "Mumbai";

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: "A4" });
      const chunks: Buffer[] = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));

      // Resolve Poppins font path dynamically to work in both dev (ts-node) and prod (dist/node)
      const fontRegularPath = fs.existsSync(path.resolve(__dirname, "../fonts/Poppins-Regular.ttf"))
        ? path.resolve(__dirname, "../fonts/Poppins-Regular.ttf")
        : path.resolve(__dirname, "../../src/fonts/Poppins-Regular.ttf");

      const fontBoldPath = fs.existsSync(path.resolve(__dirname, "../fonts/Poppins-Bold.ttf"))
        ? path.resolve(__dirname, "../fonts/Poppins-Bold.ttf")
        : path.resolve(__dirname, "../../src/fonts/Poppins-Bold.ttf");

      // Register fonts
      doc.registerFont("Poppins", fontRegularPath);
      doc.registerFont("Poppins-Bold", fontBoldPath);

      // Title & Header (Elegant Premium design)
      doc.font("Poppins-Bold").fontSize(22).fillColor("#111111").text(eventName, { align: "center" });
      doc.font("Poppins-Bold").fontSize(10).fillColor("#C5A880").text("VIP ENTRY PASS", { align: "center" });
      doc.moveDown(1.5);
      
      // Attendee details
      doc.font("Poppins-Bold").fontSize(14).fillColor("#111111").text(`Attendee: ${name}`, { align: "center" });
      doc.font("Poppins").fontSize(10).fillColor("#666666").text(`Venue: ${eventVenue}  |  Date: ${eventDate}`, { align: "center" });
      doc.moveDown(1.8);

      // Center the QR code
      const qrSize = 220;
      const x = (doc.page.width - qrSize) / 2;
      doc.image(qrBuffer, x, doc.y, { width: qrSize, height: qrSize });
      
      // Manually advance cursor to ensure no overlapping
      doc.y += qrSize + 25;

      // Divider line before instructions
      doc.strokeColor("#E5E5E5").lineWidth(0.5)
         .moveTo(40, doc.y)
         .lineTo(doc.page.width - 40, doc.y)
         .stroke();
      doc.moveDown(1.5);

      // IMPORTANT ENTRY INSTRUCTIONS header
      doc.font("Poppins-Bold").fontSize(11).fillColor("#111111").text("IMPORTANT ENTRY INSTRUCTIONS", { align: "center" });
      doc.moveDown(1.0);

      // Columns calculations (3 columns for English, Hindi, Marathi)
      // printable width = 515.28 (595.28 - 80). Width of each column = 150. Gap = 20.
      // 3 * 150 + 2 * 20 = 490. Margin left = (595.28 - 490)/2 = 52.64
      const startX = 52.64;
      const colWidth = 150;
      const colGap = 20;
      const startY = doc.y;

      const enInstructions = [
        "• This QR pass is strictly personal and non-transferable.",
        "• Sharing, forwarding, or duplicating this QR is prohibited.",
        "• Valid for a single entry only.",
        "• Entry may be denied if misuse is detected.",
        "• Please keep this QR secure until event check-in."
      ].join("\n");

      const hiInstructions = [
        "• यह QR पास केवल आपके लिए है और हस्तांतरणीय नहीं है।",
        "• इस QR को साझा करना, फॉरवर्ड करना या कॉपी करना सख्त वर्जित है।",
        "• यह केवल एक बार प्रवेश के लिए मान्य है।",
        "• दुरुपयोग पाए जाने पर प्रवेश रद्द किया जा सकता है।",
        "• कृपया चेक-इन तक इस QR को सुरक्षित रखें।"
      ].join("\n");

      const mrInstructions = [
        "• हा QR पास फक्त तुमच्यासाठी आहे व हस्तांतरणीय नाही.",
        "• हा QR शेअर करणे, फॉरवर्ड करणे किंवा कॉपी करणे सक्त मनाई आहे.",
        "• हा फक्त एकदाच प्रवेशासाठी वैध आहे.",
        "• गैरवापर आढळल्यास प्रवेश नाकारला जाऊ शकतो.",
        "• कृपया चेक-इनपर्यंत हा QR सुरक्षित ठेवा."
      ].join("\n");

      // English Column
      doc.font("Poppins-Bold").fontSize(8.5).fillColor("#111111").text("ENGLISH", startX, startY, { width: colWidth });
      doc.font("Poppins").fontSize(7.5).fillColor("#555555").text(enInstructions, startX, startY + 12, { width: colWidth, lineGap: 3.5 });

      // Hindi Column
      doc.font("Poppins-Bold").fontSize(8.5).fillColor("#111111").text("हिंदी", startX + colWidth + colGap, startY, { width: colWidth });
      doc.font("Poppins").fontSize(7.5).fillColor("#555555").text(hiInstructions, startX + colWidth + colGap, startY + 12, { width: colWidth, lineGap: 3.5 });

      // Marathi Column
      doc.font("Poppins-Bold").fontSize(8.5).fillColor("#111111").text("मराठी", startX + (colWidth + colGap) * 2, startY, { width: colWidth });
      doc.font("Poppins").fontSize(7.5).fillColor("#555555").text(mrInstructions, startX + (colWidth + colGap) * 2, startY + 12, { width: colWidth, lineGap: 3.5 });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Empty stub for backward compatibility if called elsewhere.
 * Brevo API is stateless, no init needed.
 */
export function initMailService(): void {
  const apiKey = process.env.BREVO_API_KEY;

  if (!apiKey) {
    console.warn("⚠️ BREVO_API_KEY is missing during mail service initialization");
  } else {
    apiInstance.setApiKey(
      Brevo.TransactionalEmailsApiApiKeys.apiKey,
      apiKey
    );
  }

  console.log("✅ Brevo API mail service initialized");
}


/**
 * Empty stub for backward compatibility.
 */
export function closeMailTransporter(): void {
  // No-op for API
}

// ─── sendInvitationEmail ──────────────────────────────────────────────────────
export async function sendInvitationEmail(
  opts: InvitationEmailOptions
): Promise<void> {
  const {
    name,
    email,
    qrToken,
    qrImageBase64,
    senderName = process.env.EMAIL_FROM_NAME ?? "BANDHILKI Events",
    replyToEmail = process.env.EMAIL_REPLY_TO ?? process.env.EMAIL_FROM ?? "",
  } = opts;

  const fromAddress = process.env.EMAIL_FROM ?? "";
  
  if (!process.env.BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY is not set in environment variables.");
  }

  // Strip data-URL prefix and convert to Buffer
  const rawBase64 = extractBase64(qrImageBase64);
  const qrBuffer = Buffer.from(rawBase64, "base64");

  const pdfBuffer = await buildPdfAttachment(name, qrToken, qrBuffer);

  const sendSmtpEmail = new Brevo.SendSmtpEmail();
  
  const eventName = process.env.EVENT_NAME || "Bandhilki Event";
  const subjectTemplate = `🎟️ {{USER_NAME}}, Your VIP Access for {{EVENT_NAME}} is Confirmed`;
  sendSmtpEmail.subject = subjectTemplate
    .replace(/{{USER_NAME}}/g, name)
    .replace(/{{EVENT_NAME}}/g, eventName);

  sendSmtpEmail.htmlContent = buildInviteHtml(name, qrToken, "cid:bandhilki-qr.png");
  sendSmtpEmail.textContent = buildInviteText(name, qrToken);
  sendSmtpEmail.sender = { name: senderName, email: fromAddress };
  sendSmtpEmail.to = [{ email, name }];
  
  if (replyToEmail) {
    sendSmtpEmail.replyTo = { email: replyToEmail };
  }

  // Convert buffers to base64 for Brevo API
  sendSmtpEmail.attachment = [
    {
      name: "bandhilki-qr.png", // Using extension for better client support
      content: qrBuffer.toString("base64"),
    },
    {
      name: `BANDHILKI_Pass_${name.replace(/\s+/g, "_")}.pdf`,
      content: pdfBuffer.toString("base64"),
    }
  ];

  try {
    await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log(`✅ Email sent via Brevo API to ${email} (${name})`);
  } catch (error) {
    console.error(`❌ Brevo API email failed for ${email}`);
    console.error("Error details:", JSON.stringify(error, null, 2));
    throw error;
  }
}

// ─── sendTestEmail ────────────────────────────────────────────────────────────
export async function sendTestEmail(opts: TestEmailOptions): Promise<void> {
  const {
    toEmail,
    senderName = process.env.EMAIL_FROM_NAME ?? "BANDHILKI Events",
    replyToEmail,
  } = opts;

  console.log(`⏳ Attempting to send test email to ${toEmail} via Brevo API...`);

  try {
    const fromAddress = process.env.EMAIL_FROM ?? "";
    const sendSmtpEmail = new Brevo.SendSmtpEmail();
    sendSmtpEmail.subject = "✅ BANDHILKI — Brevo API Test Successful";
    sendSmtpEmail.sender = { name: senderName, email: fromAddress };
    sendSmtpEmail.to = [{ email: toEmail }];
    
    const finalReplyTo = replyToEmail || process.env.EMAIL_REPLY_TO;
    if (finalReplyTo) {
      sendSmtpEmail.replyTo = { email: finalReplyTo };
    }

    sendSmtpEmail.htmlContent = `
        <div style="font-family:Inter,system-ui,sans-serif;max-width:480px;margin:0 auto;background:#111;border-radius:16px;padding:32px;color:#e4e4e7;">
          <p style="font-size:11px;letter-spacing:0.3em;text-transform:uppercase;color:rgba(239,68,68,0.7);margin-bottom:12px;">System Test</p>
          <h2 style="font-size:24px;font-weight:800;color:#fff;margin-bottom:8px;">Brevo API Working ✅</h2>
          <p style="color:#a1a1aa;font-size:14px;line-height:1.7;">
            Your BANDHILKI email delivery system is now using the Brevo Transactional API.
            SMTP is disabled.
          </p>
          <hr style="border:none;border-top:1px solid rgba(255,255,255,0.07);margin:20px 0;" />
          <p style="font-size:12px;color:rgba(255,255,255,0.25);">
            API Mode: TransactionalEmailsApi
          </p>
        </div>
      `.trim();

    await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log(`✅ Test email sent to ${toEmail} via Brevo API`);
  } catch (error) {
    console.error(`❌ Failed to send test email to ${toEmail} via Brevo API`);
    console.error("Error details:", JSON.stringify(error, null, 2));
    throw error;
  }
}
