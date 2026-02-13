# 🚀 Deployment Checklist - Discovari AI

## ✅ Pre-Push Verification

### Frontend Environment Variables
Ensure `frontend/.env` has these variables:
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_BACKEND_URL=http://localhost:5001
VITE_SUPABASE_URL=https://...
VITE_SUPABASE_ANON_KEY=eyJ...
```

### Backend Environment Variables
Ensure `backend/.env` has these variables:
```env
PORT=5001
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
SUPABASE_URL=https://...
SUPABASE_SERVICE_KEY=eyJ...
OPENAI_API_KEY=sk-...
GOOGLE_MAPS_API_KEY=...
```

## 📝 GitHub Push Commands

Run these commands in your terminal:

```bash
# 1. Navigate to project root
cd "c:\Users\My laptop\Downloads\SUPPORTING DOCS\home-repair-ai"

# 2. Initialize git (if not done)
git init

# 3. Add all files including .env with API keys
git add .

# 4. Commit with deployment message
git commit -m "Deployment ready: Home Repair AI with live API keys

- Linked homeowner sign-in to dashboard
- Updated all Clerk redirects
- Fixed publicMetadata -> unsafeMetadata
- Resolved duplicate key warnings
- Configured for production deployment"

# 5. Add remote repository (replace with your actual repo URL)
git remote add origin https://github.com/YOUR_USERNAME/discovari-ai.git

# 6. Push to main branch
git push -u origin main
```

## 🌐 Deployment Platforms

### Frontend (Netlify)
1. Go to [netlify.com](https://netlify.com)
2. "Add new site" → "Import from Git"
3. Select your GitHub repository
4. Build settings:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
5. Deploy!

### Backend (Render)
1. Go to [render.com](https://render.com)
2. "New" → "Web Service"
3. Connect GitHub repo
4. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Environment: Copy all from `backend/.env`
6. Deploy!

## 🔧 Post-Deployment

1. **Update Frontend Backend URL**
   - Change `VITE_BACKEND_URL` to your Render URL
   - Redeploy frontend

2. **Configure Clerk**
   - Add your Netlify URL to Clerk's "Allowed Origins"
   - Add redirect URLs in Clerk Dashboard

3. **Run Database Migrations**
   - Visit: `https://your-backend.com/api/db-verify`

## ✅ Quick Test Checklist

- [ ] Sign up as homeowner → goes to `/homeowner-dashboard`
- [ ] Sign up as contractor → goes to `/contractor/onboarding`
- [ ] Can report damage with AI
- [ ] Can view contractors
- [ ] Can create booking
- [ ] File uploads work

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| CORS errors | Add frontend URL to backend CORS config |
| Auth fails | Check Clerk keys match (publishable vs secret) |
| DB errors | Run migrations at `/api/db-verify` |
| 404 on routes | Check `vercel.json` or platform routing |

---

**Ready to deploy! 🚀**
