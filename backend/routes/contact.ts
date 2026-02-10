import { Router, Request, Response } from 'express';
import nodemailer from 'nodemailer';

const router = Router();

// Simple email configuration using Gmail SMTP
// For production, use environment variables for security
const createTransporter = () => {
  // For development, we'll use a test service
  // In production, configure with real SMTP credentials
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER || 'discovari.ai@gmail.com',
      pass: process.env.EMAIL_PASS || 'your-app-password'
    }
  });
};

// Send contact form email
router.post('/send', async (req: Request, res: Response) => {
  try {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ 
        error: 'Missing required fields: name, email, message' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: 'Invalid email format' 
      });
    }

    const transporter = createTransporter();

    // Email to the site owner
    const ownerMailOptions = {
      from: process.env.EMAIL_USER || 'discovari.ai@gmail.com',
      to: 'martin19pr@gmail.com',
      subject: `New Contact Form Message from ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>
          
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #495057; margin-top: 0;">Contact Details:</h3>
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
          </div>
          
          <div style="background: #e9ecef; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #495057; margin-top: 0;">Message:</h3>
            <p style="white-space: pre-wrap; line-height: 1.6;">${message}</p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
            <p style="color: #6c757d; font-size: 14px;">
              This message was sent from the Discovari AI contact form
            </p>
          </div>
        </div>
      `
    };

    // Confirmation email to the user
    const userMailOptions = {
      from: process.env.EMAIL_USER || 'discovari.ai@gmail.com',
      to: email,
      subject: 'Thank you for contacting Discovari AI',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; text-align: center; margin-bottom: 30px;">
            Thank You for Contacting Discovari AI
          </h2>
          
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p>Dear ${name},</p>
            <p>Thank you for reaching out to us. We have received your message and will get back to you as soon as possible.</p>
            <p>Our team typically responds within 12 hours during business hours.</p>
          </div>
          
          <div style="background: #e9ecef; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #495057; margin-top: 0;">Your Message:</h3>
            <p style="white-space: pre-wrap; line-height: 1.6; font-style: italic;">${message}</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <h3 style="color: #495057;">Need Immediate Assistance?</h3>
            <p>
              <strong>Phone:</strong> <a href="tel:+27607524049">+27 60 752 4049</a><br>
              <strong>WhatsApp:</strong> <a href="https://wa.me/27607524049">+27 60 752 4049</a><br>
              <strong>Email:</strong> <a href="mailto:martin19pr@gmail.com">martin19pr@gmail.com</a>
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
            <p style="color: #6c757d; font-size: 14px;">
              Best regards,<br>
              The Discovari AI Team<br>
              Louis Trichardt, Limpopo, South Africa
            </p>
          </div>
        </div>
      `
    };

    // Send both emails
    await Promise.all([
      transporter.sendMail(ownerMailOptions),
      transporter.sendMail(userMailOptions)
    ]);

    res.json({ 
      success: true, 
      message: 'Email sent successfully' 
    });

  } catch (error: any) {
    console.error('Email sending error:', error);
    
    // For development, provide more detailed error info
    const errorMessage = process.env.NODE_ENV === 'development' 
      ? error.message 
      : 'Failed to send email. Please try again.';
    
    res.status(500).json({ 
      error: errorMessage 
    });
  }
});

export default router;
