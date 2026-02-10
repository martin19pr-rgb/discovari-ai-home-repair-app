# Contact Form Email Setup Guide

The Discovari AI contact form is now fully functional and will send emails directly to your mailbox. Here's how to configure it:

## ✅ What's Already Done

**Backend Email Service Created:**
- `/backend/routes/contact.ts` - Handles email sending via Nodemailer
- Sends emails to `martin19pr@gmail.com` automatically
- Sends confirmation emails to users
- Professional HTML email templates

**Frontend Contact Form Updated:**
- Removed EmailJS dependency (which required manual setup)
- Now uses backend API (`/api/contact/send`)
- Proper error handling and loading states
- Form validation

## 🚀 Quick Setup (5 minutes)

### Option 1: Use Gmail (Recommended)

1. **Enable App Passwords in Gmail:**
   - Go to [Google Account Settings](https://myaccount.google.com/)
   - Security → 2-Step Verification (enable if not already)
   - Security → App Passwords
   - Generate new app password for "Discovari AI"

2. **Add to Backend .env:**
   ```env
   EMAIL_USER=your_gmail@gmail.com
   EMAIL_PASS=your_16_character_app_password
   ```

### Option 2: Use Any SMTP Service

```env
# For Outlook/Hotmail
EMAIL_USER=your_email@outlook.com
EMAIL_PASS=your_app_password

# For other email services, update the SMTP settings in:
# backend/routes/contact.ts (lines 11-18)
```

## 🎯 Test It

1. **Start Backend:**
   ```bash
   cd backend && npm run dev
   ```

2. **Start Frontend:**
   ```bash
   cd frontend && npm run dev
   ```

3. **Test Contact Form:**
   - Go to the contact section
   - Fill out the form with your details
   - Submit and check your email

## 📧 What Happens When Form is Submitted

1. **You receive an email** at `martin19pr@gmail.com` with:
   - User's name, email, and message
   - Professional HTML formatting
   - Timestamp

2. **User receives confirmation email** with:
   - Thank you message
   - Their message copy
   - Your contact details for immediate assistance

## 🔧 Customization

### Change Recipient Email:
Edit `backend/routes/contact.ts` line 95:
```typescript
to: 'your_email@example.com', // Change this
```

### Customize Email Templates:
Edit the HTML in `backend/routes/contact.ts`:
- Lines 95-115: Email to you
- Lines 117-145: Confirmation email to user

### Change SMTP Settings:
Edit `backend/routes/contact.ts` lines 11-18:
```typescript
return nodemailer.createTransport({
  host: 'your_smtp_server',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});
```

## 🛡️ Security Notes

- **Never commit email passwords to git**
- **Use app passwords, not regular passwords**
- **Environment variables are secure and recommended**
- **Rate limiting is enabled (100 requests per 15 minutes)**

## 🚨 Troubleshooting

**"Email sending failed" error:**
1. Check EMAIL_USER and EMAIL_PASS are correct
2. For Gmail, ensure 2-Step Verification is enabled
3. Generate a new App Password if needed

**"Invalid login" error:**
1. Use App Password, not regular password
2. Check email address is correct
3. Some email providers require different SMTP settings

## 📊 Production Deployment

For production:
1. Use environment variables (already configured)
2. Consider using a transactional email service like:
   - SendGrid (more reliable)
   - AWS SES (cost-effective)
   - Mailgun (advanced features)

The contact form is now ready to use and will send messages directly to your mailbox! 🎉
