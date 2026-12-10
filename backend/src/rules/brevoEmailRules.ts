export interface BrevoEmailInput {
  senderName: string;
  senderEmailAddress: string;
  recipientEmailAddress: string;
  subject: string;
  htmlBody: string;
  plainTextBody: string;
}

/** The JSON body Brevo's "send transactional email" endpoint expects (https://api.brevo.com/v3/smtp/email). */
export function buildBrevoSendRequestBody(emailInput: BrevoEmailInput) {
  return {
    sender: { name: emailInput.senderName, email: emailInput.senderEmailAddress },
    to: [{ email: emailInput.recipientEmailAddress }],
    subject: emailInput.subject,
    htmlContent: emailInput.htmlBody,
    textContent: emailInput.plainTextBody,
  };
}
