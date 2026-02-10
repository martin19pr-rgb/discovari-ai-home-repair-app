# EmailJS Setup Guide for Discovari AI Contact Form

This guide will help you set up EmailJS to enable the contact form functionality in your Discovari AI application.

## Prerequisites
- An EmailJS account (free tier available)
- Email service provider (Gmail, Outlook, etc.)

## Step 1: Create EmailJS Account

1. Go to [EmailJS.com](https://www.emailjs.com/)
2. Sign up for a free account
3. Verify your email address

## Step 2: Create an Email Service

1. In EmailJS dashboard, go to **Email Services**
2. Click **Add New Service**
3. Choose your email provider (e.g., Gmail, Outlook)
4. Connect your email account and authorize EmailJS
5. Note your **Service ID** (e.g., `service_xxxxxxx`)

## Step 3: Create an Email Template

1. Go to **Email Templates**
2. Click **Create New Template**
3. Use the following template structure:

**Template Name:** Discovari Contact Form
**Subject:** New Contact Form Message from {{from_name}}

**Email Content:**
```
You have received a new message from the Discovari AI contact form:

Name: {{from_name}}
Email: {{from_email}}
Message: {{message}}

---
This message was sent from your Discovari AI website contact form.
```

4. Save the template and note your **Template ID** (e.g., `template_xxxxxxx`)

## Step 4: Get Your Public Key

1. Go to **Account** → **General**
2. Copy your **Public Key** (starts with `xxxxxxxxxxxxxxxxxxxxxx`)

## Step 5: Update ContactSection Component

Replace the placeholder values in `frontend/src/components/landing/ContactSection.tsx`:

```typescript
const serviceId = "YOUR_EMAILJS_SERVICE_ID"; // Replace with your actual Service ID
const templateId = "YOUR_EMAILJS_TEMPLATE_ID"; // Replace with your actual Template ID
const publicKey = "YOUR_EMAILJS_PUBLIC_KEY"; // Replace with your actual Public Key
```

## Step 6: Test the Contact Form

1. Start your development server: `npm run dev`
2. Navigate to the contact section
3. Fill out the form with test data
4. Submit and check if you receive the email

## Security Considerations

- Your Public Key is safe to expose in frontend code
- Never expose your Private Key in frontend code
- Consider implementing rate limiting on your contact form
- Add CAPTCHA if you receive spam

## Troubleshooting

**Common Issues:**
1. **Email not sending**: Check your EmailJS dashboard for error logs
2. **Template variables not working**: Ensure variable names match exactly (`{{from_name}}`, `{{from_email}}`, `{{message}}`)
3. **CORS errors**: Make sure your domain is added to EmailJS allowed domains

**Alternative Solutions:**
If EmailJS doesn't work for your use case, consider:
- Backend email service (Nodemailer with SMTP)
- Form services like Formspree or Netlify Forms
- Serverless functions for email sending

## Production Deployment

For production:
1. Use environment variables for EmailJS credentials
2. Add proper error handling and user feedback
3. Implement spam protection
4. Set up email monitoring and analytics

Example environment variables:
```env
VITE_EMAILJS_SERVICE_ID=service_xxxxxxx
VITE_EMAILJS_TEMPLATE_ID=template_xxxxxxx
VITE_EMAILJS_PUBLIC_KEY=xxxxxxxxxxxxxxxxxxxxxx
```

Then update the component to use:
```typescript
const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
```
