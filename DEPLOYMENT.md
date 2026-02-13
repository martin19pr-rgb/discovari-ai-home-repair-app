# Discovari AI - Deployment Guide

## Pre-Deployment Checklist

Before pushing to GitHub and deploying, ensure:

1. **Environment variables are properly set** in both frontend and backend `.env` files
2. **Database migrations are ready** in `backend/db/migrations.sql`
3. **API keys are valid** and have production quotas
4. **Clerk production instance** is configured (if going live)

## GitHub Push Preparation

### 1. Create GitHub Repository

```bash
# Initialize git (if not already done)
git init

# Add remote repository
git remote add origin https://github.com/YOUR_USERNAME/Discovari-AI.git
```

### 2. Prepare .gitignore

The root `.gitignore` should allow `.env` files for deployment (since you want API keys included):

```gitignore
# Dependencies
node_modules/
.pnp
.pnp.js

# Build outputs
frontend/dist/
backend/dist/
*.tsbuildinfo

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
lerna-debug.log*
.pnpm-debug.log*

# Editor
.vscode/*
!.vscode/extensions.json
.idea
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

# OS
.DS_Store
Thumbs.db

# Testing
coverage/
*.lcov

# Temporary files
*.tmp
*.temp
.cache/
```

**Note**: `.env` files are NOT ignored - they will be pushed with your API keys as requested.

### 3. Commit and Push

```bash
# Stage all files
git add .

# Commit
git commit -m "Initial deployment with API keys"

# Push to main branch
git push -u origin main
```

## Frontend Deployment (Netlify)

### Option 1: Netlify UI
1. Go to [netlify.com](https://netlify.com) and sign in
2. Click "Add new site" → "Import an existing project"
3. Connect GitHub and select your repository
4. Build settings:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
5. Add environment variables from your `frontend/.env`
6. Click Deploy

### Option 2: Netlify CLI
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Navigate to frontend
cd frontend

# Deploy
netlify deploy --prod --dir=dist
```

## Backend Deployment (Render)

### Render Web Service Setup
1. Go to [render.com](https://render.com) and create an account
2. Click "New" → "Web Service"
3. Connect your GitHub repository
4. Configure:
   - **Name**: `discovari-api`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Root Directory**: `backend`
5. Add environment variables from `backend/.env`
6. Create service

### Alternative: Railway/Heroku

**Railway:**
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Navigate to backend and deploy
cd backend
railway init
railway up
```

**Heroku:**
```bash
# Install Heroku CLI and login
heroku login

# Create app
heroku create discovari-api

# Set environment variables
heroku config:set CLERK_SECRET_KEY=your_key
heroku config:set SUPABASE_URL=your_url
# ... etc

# Deploy
git push heroku main
```

## Post-Deployment Steps

### 1. Update Frontend Backend URL

After backend is deployed, update `frontend/.env`:
```env
VITE_BACKEND_URL=https://your-backend-url.com
```

### 2. Configure Clerk Allowed Origins

In Clerk Dashboard:
1. Go to your application settings
2. Add your deployed frontend URL to "Allowed Origins"
3. Add redirect URLs:
   - `https://your-frontend.com/homeowner-dashboard`
   - `https://your-frontend.com/contractor-dashboard`
   - `https://your-frontend.com/auth-redirect`

### 3. Run Database Migrations

Visit your backend URL + `/api/db-verify`:
```
https://your-backend.com/api/db-verify
```

### 4. Test All Features

- [ ] Sign up as homeowner → redirects to dashboard
- [ ] Sign up as contractor → redirects to onboarding
- [ ] AI damage report workflow
- [ ] Contractor matching
- [ ] Booking creation
- [ ] File uploads

## Environment Variables for Production

### Frontend (.env)
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
VITE_BACKEND_URL=https://your-backend-url.com
VITE_SUPABASE_URL=https://...
VITE_SUPABASE_ANON_KEY=eyJ...
```

### Backend (.env)
```env
PORT=5001
NODE_ENV=production
CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...
SUPABASE_URL=https://...
SUPABASE_SERVICE_KEY=eyJ...
OPENAI_API_KEY=sk-...
GOOGLE_MAPS_API_KEY=...
GROQ_API_KEY=...
```

## Troubleshooting

### CORS Errors
Add CORS configuration to backend:
```javascript
app.use(cors({
  origin: ['https://your-frontend.com', 'http://localhost:5173'],
  credentials: true
}));
```

### Database Connection Issues
- Verify Supabase URL and service key
- Check IP restrictions in Supabase dashboard
- Ensure database migrations ran successfully

### Clerk Authentication Issues
- Check publishable vs secret keys match
- Verify redirect URLs in Clerk dashboard
- Ensure domain is in allowed origins

## Support

For issues, check:
1. Backend logs on your hosting platform
2. Browser console for frontend errors
3. Clerk dashboard for authentication issues
4. Supabase dashboard for database issues
