# FocusFlow Project Structure

Complete overview of the FocusFlow extension codebase.

## 📁 Directory Structure

```
FocusFlow/
├── manifest.json                          # Extension manifest for Zoho Cliq
├── README.md                              # Main documentation
├── QUICK_START.md                         # Quick setup guide
├── DEPLOYMENT.md                          # Detailed deployment guide
├── PROJECT_STRUCTURE.md                   # This file
├── .gitignore                             # Git ignore rules
│
├── Bots/                                  # Zoho Cliq Bot Handlers (Deluge)
│   └── FocusFlow_Bot/
│       └── Welcome_Handler.dg             # Bot welcome message handler
│
├── Commands/                              # Bot Command Handlers (Deluge)
│   ├── focus/
│   │   └── Execution_Handler.dg           # /focus start/stop commands
│   ├── mode/
│   │   └── Execution_Handler.dg           # /mode [work|meeting|afterwork|setup] commands
│   └── summary/
│       └── Execution_Handler.dg           # /summary missed command
│
├── Extension_Handler/                     # Extension Event Handlers (Deluge)
│   └── Incoming_Webhook_Handler.dg        # Webhook handler for events (meeting links, etc.)
│
├── Widgets/                               # Frontend Widgets
│   └── focusflow-dashboard.html           # Multi-tab dashboard widget (Today, Channels, Schedule, Reports)
│
└── server/                                # Node.js API Server
    ├── index.js                           # Main server entry point
    ├── package.json                       # Node.js dependencies
    ├── .env.example                       # Environment variables template
    ├── .gitignore                         # Git ignore rules
    │
    ├── database/                          # Database Initialization
    │   └── init.js                        # Creates all database tables and default data
    │
    ├── routes/                            # API Route Handlers
    │   ├── mode.js                        # Mode switching and configuration endpoints
    │   ├── focus.js                       # Focus session management endpoints
    │   ├── summary.js                     # Missed messages summary endpoints
    │   ├── channels.js                    # Channel management endpoints
    │   ├── schedule.js                    # Schedule management endpoints
    │   ├── stats.js                       # Statistics and reporting endpoints
    │   └── users.js                       # User management endpoints
    │
    ├── schedulers/                        # Background Schedulers
    │   ├── modeScheduler.js               # Auto mode switching based on schedule
    │   ├── focusTimer.js                  # Focus session timer and completion
    │   └── meetingSummary.js              # Meeting message summary generation
    │
    └── utils/                             # Utility Functions
        ├── helpers.js                     # General helper functions
        └── cliqApi.js                     # Zoho Cliq API helper functions
```

## 📋 File Descriptions

### Extension Files (Zoho Cliq)

#### `manifest.json`
Extension manifest defining bot, commands, widgets, and permissions for Zoho Cliq.

#### `Bots/FocusFlow_Bot/Welcome_Handler.dg`
Deluge script handling bot welcome messages when users subscribe/unsubscribe.

#### `Commands/focus/Execution_Handler.dg`
Deluge script handling `/focus start [minutes]` and `/focus stop` commands.

#### `Commands/mode/Execution_Handler.dg`
Deluge script handling `/mode [work|meeting|afterwork|focus|setup]` commands.

#### `Commands/summary/Execution_Handler.dg`
Deluge script handling `/summary missed` command to get missed messages summary.

#### `Extension_Handler/Incoming_Webhook_Handler.dg`
Deluge script handling incoming webhooks for events like meeting link detection.

#### `Widgets/focusflow-dashboard.html`
Complete HTML/CSS/JS widget with 4 tabs:
- **Today**: Current mode, quick actions, today's stats
- **Channels**: Channel management with priorities
- **Schedule**: Daily schedule for auto mode switching
- **Reports**: Weekly statistics and heatmap

### Server Files (Node.js)

#### `server/index.js`
Main Express.js server file that:
- Sets up middleware (CORS, body-parser)
- Initializes database connection
- Loads all routes
- Starts schedulers
- Handles errors

#### `server/database/init.js`
Database initialization script that:
- Creates all required tables (users, modes, user_mode_config, schedules, stats, missed_messages, focus_sessions)
- Inserts default modes (focus, work, meeting, afterwork)
- Creates indexes for performance

#### `server/routes/mode.js`
API endpoints for mode management:
- `GET /api/mode/current` - Get current mode
- `POST /api/mode/switch` - Switch to a mode
- `GET /api/mode/config` - Get mode configuration
- `POST /api/mode/config` - Update mode configuration

#### `server/routes/focus.js`
API endpoints for focus sessions:
- `POST /api/focus/start` - Start a focus session
- `POST /api/focus/stop` - Stop a focus session
- `GET /api/focus/active` - Get active focus session

#### `server/routes/summary.js`
API endpoints for message summaries:
- `POST /api/summary/missed` - Get missed messages summary
- `POST /api/summary/store` - Store missed message

#### `server/routes/channels.js`
API endpoints for channel management:
- `GET /api/channels` - Get all channels for user
- `POST /api/channels/toggle` - Toggle channel mute status

#### `server/routes/schedule.js`
API endpoints for schedule management:
- `GET /api/schedule` - Get user schedule
- `POST /api/schedule` - Save user schedule
- `DELETE /api/schedule/:id` - Delete schedule item

#### `server/routes/stats.js`
API endpoints for statistics:
- `GET /api/stats/today` - Get today's statistics
- `GET /api/stats/weekly` - Get weekly statistics

#### `server/routes/users.js`
API endpoints for user management:
- `POST /api/users/initialize` - Initialize new user

#### `server/schedulers/modeScheduler.js`
Cron job running every minute to:
- Check scheduled mode changes
- Auto-switch user modes based on schedule

#### `server/schedulers/focusTimer.js`
Cron job running every minute to:
- Check for expired focus sessions
- Auto-complete focus sessions
- Update statistics

#### `server/schedulers/meetingSummary.js`
Cron job running every 5 minutes to:
- Detect users who exited meeting mode
- Generate summaries of missed messages
- Send summaries to users

#### `server/utils/helpers.js`
Utility functions for:
- Time formatting
- Date formatting
- Mode validation
- Message sanitization
- Summary generation

#### `server/utils/cliqApi.js`
Zoho Cliq API helper functions for:
- Making API requests to Cliq
- Updating user status
- Muting/unmuting channels
- Sending messages
- Creating cards

## 🗄️ Database Schema

### Tables

1. **users**: User information and current mode
2. **modes**: Available work modes (focus, work, meeting, afterwork)
3. **user_mode_config**: User-specific mode configurations (muted channels, etc.)
4. **schedules**: Daily schedule for auto mode switching
5. **stats**: Daily statistics per mode (sessions, duration, interruptions)
6. **missed_messages**: Messages received during meeting/focus modes
7. **focus_sessions**: Active and completed focus sessions

See `server/database/init.js` for complete schema.

## 🔌 API Endpoints

### Mode Management
- `GET /api/mode/current?userId=xxx`
- `POST /api/mode/switch`
- `GET /api/mode/config?userId=xxx&mode=xxx`
- `POST /api/mode/config`

### Focus Sessions
- `POST /api/focus/start`
- `POST /api/focus/stop`
- `GET /api/focus/active?userId=xxx`

### Summaries
- `POST /api/summary/missed`
- `POST /api/summary/store`

### Channels
- `GET /api/channels?userId=xxx`
- `POST /api/channels/toggle`

### Schedule
- `GET /api/schedule?userId=xxx`
- `POST /api/schedule`
- `DELETE /api/schedule/:id`

### Statistics
- `GET /api/stats/today?userId=xxx`
- `GET /api/stats/weekly?userId=xxx`

### Users
- `POST /api/users/initialize`

### Health
- `GET /health`

## 🔧 Configuration

### Environment Variables

```env
PORT=3000
DATABASE_URL=postgresql://user:pass@host:5432/focusflow
CLIQ_ACCESS_TOKEN=your_token
API_BASE_URL=https://your-api-domain.com/api
NODE_ENV=production
CLIQ_API_URL=https://cliq.zoho.com/api/v2
```

### Deluge Script Configuration

Update these URLs in all `.dg` files:
- `https://your-api-domain.com/api` → Your actual API URL

### Widget Configuration

Update this in `Widgets/focusflow-dashboard.html`:
- `const API_BASE = 'https://your-api-domain.com/api';`

## 📚 Documentation Files

- **README.md**: Complete documentation with features, setup, and usage
- **QUICK_START.md**: 5-minute quick setup guide
- **DEPLOYMENT.md**: Detailed deployment instructions for all platforms
- **PROJECT_STRUCTURE.md**: This file - project structure overview

## 🚀 Getting Started

1. Read `QUICK_START.md` for fastest setup
2. Read `README.md` for complete documentation
3. Read `DEPLOYMENT.md` for deployment details
4. Follow setup instructions to deploy

## 📝 Notes

- All Deluge (`.dg`) files use `invokeurl` to call the Node.js API
- Widget uses vanilla JavaScript with fetch API
- Database automatically initializes on first server start
- Schedulers run automatically when server starts
- All API endpoints return JSON with `success` boolean

## 🔄 Updates

When updating:
1. Update server code
2. Redeploy server
3. Update Deluge scripts if API changed
4. Update widget if UI/API changed
5. Test thoroughly

