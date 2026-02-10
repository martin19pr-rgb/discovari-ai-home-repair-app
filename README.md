# Discovari AI

An AI-powered home repair platform connecting homeowners with verified contractors.

## Important Note
The repo includes API keys and secrets replaced with placeholders for security reasons. For the application to run successfully on the host, replace the placeholders in .env with actual API keys.

Live demo available at: https://github.com/pfunzofilms-sys/Discovari-AI-repo.git

## Setup Instructions

1. Clone the repository:
   `ash
   git clone https://github.com/pfunzofilms-sys/Discovari-AI-repo.git
   cd discovari-ai
   `

2. Install dependencies:
   `ash
   npm install
   `

3. Set up environment variables:
   - Copy .env.example to .env
   - Replace all YOUR_*_HERE placeholders with actual API keys

4. Start the development server:
   `ash
   npm run dev
   `

## Hosting
When deploying to a host, ensure the .env file contains the actual API keys for:
- Clerk Authentication
- Supabase Database
- OpenAI API
- Google Maps API
- Groq API
- And other services as needed

## Features
- AI-powered damage assessment
- Contractor matching
- Real-time tracking
- Secure payments
- Warranty claims
- Rating system

## Technologies Used
- React + TypeScript + Vite
- Clerk Authentication
- Supabase Database
- OpenAI API
- Google Maps API
- Tailwind CSS
