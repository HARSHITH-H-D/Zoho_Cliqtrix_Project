# FocusFlow Deployment Guide

Complete step-by-step guide for deploying FocusFlow to Zoho Cliq.

## Prerequisites

- Zoho Cliq account with developer access
- PostgreSQL database (local or hosted)
- Node.js server hosting (Heroku, Railway, AWS, etc.)
- GitHub/GitLab account (optional, for version control)

## Part 1: Database Setup

### Option A: Local PostgreSQL

1. Install PostgreSQL:
```bash
# macOS
brew install postgresql

# Ubuntu/Debian
sudo apt-get install postgresql

# Windows
# Download from https://www.postgresql.org/download/windows/
```

2. Create database:
```bash
createdb focusflow
```

3. Note your connection string:
```
postgresql://username:password@localhost:5432/focusflow
```

### Option B: Hosted PostgreSQL (Heroku, Railway, etc.)

1. **Heroku**:
```bash
heroku addons:create heroku-postgresql:hobby-dev
heroku config:get DATABASE_URL
```

2. **Railway**:
- Create new project
- Add PostgreSQL database
- Copy connection string

3. **Supabase/Neon**:
- Create project
- Copy connection string from settings

## Part 2: API Server Deployment

### Option A: Heroku

1. Install Heroku CLI:
```bash
# macOS
brew tap heroku/brew && brew install heroku

# Or download from https://devcenter.heroku.com/articles/heroku-cli
```

2. Login to Heroku:
```bash
heroku login
```

3. Create app:
```bash
cd FocusFlow/server
heroku create focusflow-api
```

4. Add PostgreSQL:
```bash
heroku addons:create heroku-postgresql:hobby-dev
```

5. Set environment variables:
```bash
heroku config:set NODE_ENV=production
heroku config:set CLIQ_ACCESS_TOKEN=your_token_here
heroku config:set API_BASE_URL=https://focusflow-api.herokuapp.com/api
```

6. Deploy:
```bash
git init
git add .
git commit -m "Initial commit"
git push heroku main
```

7. Initialize database:
```bash
heroku run node -e "require('./database/init')(require('pg').Pool({connectionString: process.env.DATABASE_URL})).then(() => console.log('Done'))"
```

### Option B: Railway

1. Go to https://railway.app
2. Create new project
3. Connect GitHub repository (or deploy from folder)
4. Add PostgreSQL database
5. Set environment variables:
   - `DATABASE_URL` (auto-set from PostgreSQL)
   - `CLIQ_ACCESS_TOKEN`
   - `API_BASE_URL`
   - `NODE_ENV=production`
6. Deploy
7. Initialize database via Railway console

### Option C: AWS/DigitalOcean/VPS

1. Set up Node.js server
2. Install PostgreSQL
3. Install PM2:
```bash
npm install -g pm2
```

4. Set environment variables in `.env`
5. Start server:
```bash
pm2 start index.js --name focusflow
pm2 save
pm2 startup
```

## Part 3: Zoho Cliq Extension Setup

### Step 1: Get Zoho Cliq Developer Access

1. Go to https://cliq.zoho.com/developer
2. Sign in with your Zoho account
3. Click "Create Extension"

### Step 2: Configure Extension

1. **Extension Details**:
   - Name: `FocusFlow - Work Mode Automation`
   - Description: `Smart work mode management for Zoho Cliq`
   - Icon: Upload icon image

2. **Bot Configuration**:
   - Bot Name: `FocusFlow Bot`
   - Bot Icon: Upload bot icon
   - Welcome Handler: Upload `Bots/FocusFlow_Bot/Welcome_Handler.dg`

3. **Commands**:
   - Add command: `/focus`
     - Execution Handler: `Commands/focus/Execution_Handler.dg`
   - Add command: `/mode`
     - Execution Handler: `Commands/mode/Execution_Handler.dg`
   - Add command: `/summary`
     - Execution Handler: `Commands/summary/Execution_Handler.dg`

4. **Webhooks**:
   - Incoming Webhook: `Extension_Handler/Incoming_Webhook_Handler.dg`
   - Webhook URL: `https://your-api-domain.com/webhook/incoming`

5. **Widget**:
   - Widget Name: `FocusFlow Dashboard`
   - Widget Type: `Custom Widget`
   - Widget File: `Widgets/focusflow-dashboard.html`

6. **Permissions**:
   - ✅ Read Messages
   - ✅ Send Messages
   - ✅ Read Channels
   - ✅ Manage User Status
   - ✅ Manage Channel Notifications

### Step 3: Update API URLs in Deluge Scripts

Before uploading, update all API URLs:

1. Open each `.dg` file
2. Find `https://your-api-domain.com/api`
3. Replace with your actual API URL:
   - Example: `https://focusflow-api.herokuapp.com/api`

Files to update:
- `Bots/FocusFlow_Bot/Welcome_Handler.dg`
- `Commands/focus/Execution_Handler.dg`
- `Commands/mode/Execution_Handler.dg`
- `Commands/summary/Execution_Handler.dg`
- `Extension_Handler/Incoming_Webhook_Handler.dg`

### Step 4: Update Widget API URL

1. Open `Widgets/focusflow-dashboard.html`
2. Find line with `const API_BASE = 'https://your-api-domain.com/api';`
3. Replace with your actual API URL:
```javascript
const API_BASE = 'https://focusflow-api.herokuapp.com/api';
```

### Step 5: Get Cliq Access Token

1. Go to Cliq Developer Console
2. Open your extension
3. Go to "Authentication" section
4. Generate OAuth token or API key
5. Copy token to your server environment variables

### Step 6: Upload Files

1. Upload each Deluge script file:
   - Bot Welcome Handler
   - Command Execution Handlers
   - Webhook Handler

2. Upload widget HTML file

3. Save and test in sandbox

### Step 7: Test Extension

1. **Test Bot Commands**:
   - Send `/focus start 25` in Cliq
   - Send `/mode work`
   - Send `/mode meeting`
   - Send `/summary missed`

2. **Test Widget**:
   - Open FocusFlow widget
   - Navigate through tabs
   - Test mode switching
   - Test schedule creation

3. **Test Webhooks**:
   - Post a message with meeting link
   - Verify auto-switch to meeting mode

### Step 8: Publish Extension

1. Complete all testing
2. Submit for review (if publishing to marketplace)
3. Or install directly in your organization

## Part 4: Configuration

### Server Environment Variables

Set these in your hosting platform:

```env
# Required
DATABASE_URL=postgresql://user:pass@host:5432/focusflow
CLIQ_ACCESS_TOKEN=your_cliq_token
API_BASE_URL=https://your-api-domain.com/api

# Optional
PORT=3000
NODE_ENV=production
CLIQ_API_URL=https://cliq.zoho.com/api/v2
CLIQ_WEBHOOK_URL=https://your-api-domain.com/webhook/incoming
```

### Update Cliq Connection in Deluge

In Zoho Cliq Developer Console:

1. Go to "Connections"
2. Create new connection:
   - Name: `cliq_connection`
   - Type: `REST API`
   - Base URL: `https://your-api-domain.com/api`
   - Authentication: `Bearer Token` or `API Key`

### Configure Webhooks in Cliq

1. Go to your extension settings
2. Configure webhook:
   - URL: `https://your-api-domain.com/webhook/incoming`
   - Events: `message.created`, `message.updated`
   - Method: `POST`

## Part 5: Verification Checklist

- [ ] Database initialized successfully
- [ ] API server running and accessible
- [ ] Health check endpoint working (`/health`)
- [ ] Bot commands working in Cliq
- [ ] Widget loads and displays correctly
- [ ] Mode switching updates status
- [ ] Channel notifications work
- [ ] Focus sessions start and stop correctly
- [ ] Meeting mode auto-detects links
- [ ] Missed messages summary works
- [ ] Schedule auto-switching works
- [ ] Statistics display correctly

## Troubleshooting

### Database Connection Issues

```bash
# Test connection
psql -h hostname -U username -d focusflow

# Check environment variable
echo $DATABASE_URL
```

### API Server Not Starting

```bash
# Check logs
heroku logs --tail

# Or if using PM2
pm2 logs focusflow
```

### Bot Commands Not Working

1. Check command handlers are uploaded correctly
2. Verify API URLs are updated
3. Check Cliq connection configuration
4. Review error logs in Cliq Developer Console

### Widget Not Loading

1. Check widget HTML is uploaded
2. Verify API URL in widget code
3. Check browser console for errors
4. Verify CORS settings on API server

### Webhooks Not Working

1. Verify webhook URL is accessible
2. Check webhook handler is uploaded
3. Test webhook with curl:
```bash
curl -X POST https://your-api-domain.com/webhook/incoming \
  -H "Content-Type: application/json" \
  -d '{"event_type":"test","user_id":"test"}'
```

## Post-Deployment

1. Monitor logs for errors
2. Set up error tracking (Sentry, etc.)
3. Monitor database performance
4. Set up backups
5. Document any custom configurations

## Support

For issues:
1. Check logs (server and Cliq)
2. Review this guide
3. Test API endpoints directly
4. Contact support if needed

## Updates

When updating:
1. Test changes in sandbox
2. Update server code
3. Redeploy server
4. Update Cliq extension files if needed
5. Test thoroughly before publishing

