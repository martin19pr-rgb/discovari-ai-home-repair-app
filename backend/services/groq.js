const Groq = require('groq-sdk');

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  console.warn('Warning: GROQ_API_KEY is not set. Pricing route will fail until it is provided.');
}

const groq = new Groq({
  apiKey,
});

module.exports = { groq };
