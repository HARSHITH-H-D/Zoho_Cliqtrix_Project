# FocusFlow - Work Mode Automation Assistant

FocusFlow is a comprehensive Zoho Cliq extension that helps teams manage work modes, reduce distractions, and improve productivity through smart automation.

## 🎯 Features

- **Smart Work Modes**: FOCUS, WORK, MEETING, and AFTER WORK modes
- **Focus Sessions**: Pomodoro-style focus timers with automatic mode switching
- **Auto Mode Switching**: Schedule-based automatic mode changes
- **Meeting Mode**: Automatic detection of meeting links and message collection
- **Missed Messages Summary**: Get summaries of messages received during focus/meeting modes
- **Channel Management**: Per-mode channel notification settings
- **Analytics Dashboard**: Track focus sessions, time spent, and interruptions
- **Custom Modes**: Create and configure custom work modes

## 📁 Project Structure

```
FocusFlow/
├── manifest.json                 # Extension manifest
├── Bots/
│   └── FocusFlow_Bot/
│       └── Welcome_Handler.dg   # Bot welcome handler
├── Commands/
│   ├── focus/
│   │   └── Execution_Handler.dg # /focus start/stop commands
│   ├── mode/
│   │   └── Execution_Handler.dg # /mode commands
│   └── summary/
│       └── Execution_Handler.dg # /summary missed command
├── Extension_Handler/
│   └── Incoming_Webhook_Handler.dg # Webhook handler for events
├── Widgets/
│   └── focusflow-dashboard.html # Multi-tab dashboard widget
├── server/
│   ├── index.js                 # Main server file
│   ├── package.json             # Node.js dependencies
│   ├── .env.example             # Environment variables template
│   ├── database/
│   │   └── init.js              # Database initialization
│   ├── routes/
│   │   ├── mode.js              # Mode switching routes
│   │   ├── focus.js             # Focus session routes
│   │   ├── summary.js           # Summary routes
│   │   ├── channels.js          # Channel management routes
│   │   ├── schedule.js          # Schedule routes
│   │   ├── stats.js             # Statistics routes
│   │   └── users.js             # User management routes
│   └── schedulers/
│       ├── modeScheduler.js     # Auto mode switching
│       ├── focusTimer.js        # Focus session timer
│       └── meetingSummary.js    # Meeting summary generator
└── README.md                     # This file
```

## 🚀 Installation & Setup

### Prerequisites

1. **Node.js** (v14 or higher)
2. **PostgreSQL** database
3. **Zoho Cliq** account with developer access
4. **Zoho Cliq Extension Developer Console** access

### Step 1: Database Setup

1. Create a PostgreSQL database:
```bash
createdb focusflow
```

2. Update the database connection string in `server/.env`:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/focusflow
```

3. Initialize database tables:
```bash
cd server
npm install
node -e "require('./database/init')(require('pg').Pool({connectionString: process.env.DATABASE_URL})).then(() => console.log('Done'))"
```

### Step 2: API Server Setup

1. Navigate to server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file from example:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration:
   - Set `DATABASE_URL`
   - Set `CLIQ_ACCESS_TOKEN` (get from Zoho Cliq Developer Console)
   - Set `API_BASE_URL` to your deployed API URL

5. Add Supabase credentials for the emotion tracker:
```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_KEY=service_role_key_from_supabase
```
> Keep the service key on the server only. Never expose it in the widget or Deluge scripts.

6. Start the server:
```bash
npm start
# Or for development with auto-reload:
npm run dev
```

The API server will run on port 3000 (or the port specified in `.env`).

### Step 2.1: Supabase Emotion Table

Create the `UserEmotions` table inside Supabase (SQL editor):

```sql
create table if not exists UserEmotions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  emotion text not null,
  intensity int check (intensity between 1 and 10),
  source text,
  metadata jsonb,
  captured_at timestamptz default now()
);

create index if not exists idx_user_emotions_user_id on UserEmotions(user_id);
create index if not exists idx_user_emotions_captured_at on UserEmotions(captured_at desc);
```

The Node server uses the `/api/emotions` endpoints to insert and read from this table via the Supabase SDK.

### Step 3: Deploy to Zoho Cliq

1. **Create Extension in Cliq Developer Console**:
   - Go to https://cliq.zoho.com/developer
   - Create a new extension
   - Fill in extension details

2. **Upload Deluge Scripts**:
   - Upload `Bots/FocusFlow_Bot/Welcome_Handler.dg` as the bot welcome handler
   - Upload command handlers:
     - `Commands/focus/Execution_Handler.dg` for `/focus` command
     - `Commands/mode/Execution_Handler.dg` for `/mode` command
     - `Commands/summary/Execution_Handler.dg` for `/summary` command
   - Upload `Extension_Handler/Incoming_Webhook_Handler.dg` as webhook handler

3. **Configure Widget**:
   - Upload `Widgets/focusflow-dashboard.html` as a custom widget
   - Set widget permissions to access channels and user data

4. **Configure Webhooks**:
   - Set incoming webhook URL to: `https://your-api-domain.com/webhook/incoming`
   - Configure webhook to send message events

5. **Update API URLs & Keys**:
   - In all Deluge scripts, update `https://your-api-domain.com/api` to your actual API URL.
   - In `Widgets/focusflow-dashboard.html`, change `const API_BASE = 'https://<YOUR_SERVER_URL>/api';` to point to your deployed server so the dashboard can fetch emotions.
   - In `server/.env`, set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` from your Supabase project. These values are required for `/api/emotions`.

6. **Set Permissions**:
   - Grant extension permissions for:
     - Read/Send Messages
     - Read Channels
     - Manage User Status
     - Manage Channel Notifications

7. **Publish Extension**:
   - Test the extension in sandbox
   - Submit for review
   - Publish to marketplace (optional)

### Step 4: Deploy API Server

Deploy the Node.js server to a hosting platform:

**Heroku**:
```bash
heroku create focusflow-api
heroku addons:create heroku-postgresql:hobby-dev
git push heroku main
```

**Railway**:
- Connect your repository
- Add PostgreSQL database
- Set environment variables
- Deploy

**AWS/DigitalOcean/etc.**:
- Set up Node.js server
- Configure PostgreSQL database
- Set environment variables
- Use PM2 or similar for process management

## 📖 Usage

### Bot Commands

- **`/focus start [minutes]`**: Start a focus session (default: 25 minutes)
  - Example: `/focus start 30`
  
- **`/focus stop`**: Stop current focus session

- **`/mode [work|meeting|afterwork|focus]`**: Switch to a work mode
  - Example: `/mode meeting`

- **`/mode setup`**: Open mode configuration dashboard

- **`/summary missed`**: Get summary of missed messages

### Widget Dashboard

Open the FocusFlow widget to access:

1. **Today Tab**:
   - Current mode status
   - Quick mode switching
   - Today's statistics

2. **Channels Tab**:
   - View all channels
   - Set priority levels (High, Normal, Muted)
   - Configure per-mode settings

3. **Schedule Tab**:
   - Set daily schedule for automatic mode switching
   - Example: 9:00 → FOCUS, 11:00 → WORK, etc.

4. **Reports Tab**:
   - Weekly statistics
   - Focus hours tracking
   - Activity heatmap

### Work Modes

1. **FOCUS Mode**:
   - Mutes low-priority channels
   - Sets status to "Deep Work"
   - Tracks focus sessions

2. **WORK Mode**:
   - Normal notifications
   - Standard work mode
   - All channels active

3. **MEETING Mode**:
   - Mutes almost everything
   - Sets status to "In a Meeting"
   - Collects messages for summary
   - Auto-triggers when meeting link detected

4. **AFTER WORK Mode**:
   - Mutes work channels
   - Unmutes fun/friends channels
   - Sets status to "Away"

## 🔧 Configuration

### Custom Modes

Create custom modes by adding entries to the `modes` table:

```sql
INSERT INTO modes (mode_name, display_name, description, defaults) VALUES
('coding', 'CODING', 'Deep coding mode', '{"muteLowPriority": true, "status": "Coding"}');
```

### Channel Priorities

Configure channel priorities per mode using the widget or API:

```javascript
POST /api/mode/config
{
  "userId": "user123",
  "mode": "focus",
  "mutedChannels": ["channel1", "channel2"],
  "allowedChannels": ["channel3", "channel4"]
}
```

## 🛠️ Development

### Running Locally

1. Start PostgreSQL database
2. Set up environment variables in `server/.env`
3. Run database initialization
4. Start API server: `npm start` or `npm run dev`
5. Test API endpoints using Postman or curl

### Testing

```bash
cd server
npm test
```

### API Endpoints

- `GET /health` - Health check
- `GET /api/mode/current?userId=xxx` - Get current mode
- `POST /api/mode/switch` - Switch mode
- `POST /api/focus/start` - Start focus session
- `POST /api/focus/stop` - Stop focus session
- `GET /api/summary/missed` - Get missed messages summary
- `GET /api/channels?userId=xxx` - Get channels
- `GET /api/schedule?userId=xxx` - Get schedule
- `POST /api/schedule` - Save schedule
- `GET /api/stats/today?userId=xxx` - Get today's stats
- `GET /api/stats/weekly?userId=xxx` - Get weekly stats
- `POST /api/emotions` - Store an emotion snapshot in Supabase
- `GET /api/emotions?userId=xxx` - Retrieve emotion history for dashboard

## 📝 Notes

- All Deluge scripts use `invokeurl` to call the Node.js API
- Update API URLs in Deluge scripts to match your deployment
- Widget requires JavaScript enabled
- Database tables are automatically created on first run
- Schedulers run automatically when server starts

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For issues and questions:
- Check the documentation
- Review API logs
- Contact support team

## 🔄 Updates

- Version 1.0.0 - Initial release
  - Core work modes
  - Focus sessions
  - Meeting mode with auto-detection
  - Dashboard widget
  - Statistics and reporting

