# FocusFlow Quick Start Guide

Get FocusFlow up and running in 5 minutes!

## Prerequisites Checklist

- [ ] Node.js (v14+) installed
- [ ] PostgreSQL database available
- [ ] Zoho Cliq developer account
- [ ] Heroku/Railway/AWS account (for hosting)

## Quick Setup (5 Steps)

### Step 1: Database Setup

```bash
# Create database
createdb focusflow

# Note your connection string
# postgresql://user:pass@host:5432/focusflow
```

### Step 2: API Server Setup

```bash
# Navigate to server directory
cd FocusFlow/server

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
PORT=3000
DATABASE_URL=postgresql://user:pass@localhost:5432/focusflow
CLIQ_ACCESS_TOKEN=your_token_here
API_BASE_URL=http://localhost:3000/api
NODE_ENV=development
EOF

# Start server
npm start
```

### Step 3: Initialize Database

```bash
# Run database initialization
node -e "require('dotenv').config(); require('./database/init')(require('pg').Pool({connectionString: process.env.DATABASE_URL})).then(() => {console.log('Database initialized!'); process.exit(0);}).catch(err => {console.error(err); process.exit(1);})"
```

### Step 4: Deploy to Cloud

**Heroku (Easiest)**:
```bash
heroku create focusflow-api
heroku addons:create heroku-postgresql:hobby-dev
git push heroku main
heroku config:set CLIQ_ACCESS_TOKEN=your_token
heroku run node -e "require('./database/init')(require('pg').Pool({connectionString: process.env.DATABASE_URL})).then(() => console.log('Done'))"
```

### Step 5: Configure Zoho Cliq Extension

1. Go to https://cliq.zoho.com/developer
2. Create new extension
3. Upload files:
   - `Bots/FocusFlow_Bot/Welcome_Handler.dg`
   - `Commands/focus/Execution_Handler.dg`
   - `Commands/mode/Execution_Handler.dg`
   - `Commands/summary/Execution_Handler.dg`
   - `Extension_Handler/Incoming_Webhook_Handler.dg`
   - `Widgets/focusflow-dashboard.html`

4. **IMPORTANT**: Update API URLs in all `.dg` files:
   - Replace `https://your-api-domain.com/api` with your deployed API URL

5. Update widget API URL in `focusflow-dashboard.html`

6. Test and publish!

## Testing Your Setup

### Test API Server

```bash
# Health check
curl http://localhost:3000/health

# Should return: {"status":"ok","timestamp":"..."}
```

### Test Bot Commands in Cliq

1. Send `/focus start 25` - Should start focus session
2. Send `/mode work` - Should switch to work mode
3. Send `/mode meeting` - Should switch to meeting mode
4. Send `/summary missed` - Should show missed messages

### Test Widget

1. Open FocusFlow widget in Cliq
2. Navigate through tabs
3. Try switching modes
4. Create a schedule

## Common Issues

### "Database connection failed"
- Check DATABASE_URL in .env
- Verify PostgreSQL is running
- Test connection: `psql $DATABASE_URL`

### "Bot commands not working"
- Check API URLs are updated in .dg files
- Verify API server is accessible
- Check Cliq connection configuration

### "Widget not loading"
- Check browser console for errors
- Verify API URL in widget code
- Check CORS settings on server

### "Webhooks not working"
- Verify webhook URL is accessible
- Check webhook handler is uploaded
- Test webhook with curl

## Next Steps

1. Configure your work modes in the widget
2. Set up daily schedule
3. Set channel priorities
4. Start using FocusFlow!

## Need Help?

- Check `README.md` for full documentation
- Check `DEPLOYMENT.md` for detailed deployment guide
- Review error logs for issues

## Quick Commands Reference

```bash
# Start focus session
/focus start [minutes]

# Stop focus session
/focus stop

# Switch mode
/mode [work|meeting|afterwork|focus]

# Configure modes
/mode setup

# Get missed messages summary
/summary missed
```

Happy focusing! 🎯

