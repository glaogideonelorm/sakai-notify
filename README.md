# DueSoon - Assignment Tracker PWA

A beautiful React PWA that automatically monitors your university assignments and tests, providing push notifications for new items and upcoming deadlines. Built with offline-first architecture using IndexedDB, Netlify Functions, and VAPID push notifications.

## 🚀 Features

- **📱 Progressive Web App** - Installable on any device with offline support
- **🔔 Push Notifications** - Real-time alerts for new assignments and due dates
- **📊 Smart Dashboard** - Prioritized view of urgent and upcoming items
- **🔒 Secure Credentials** - AES-256-GCM encrypted Sakai login storage
- **⚡ Serverless Backend** - Automated polling every 15 minutes via Netlify Functions
- **🌐 Offline First** - Works without internet using IndexedDB caching
- **📱 iOS Compatible** - Full Home Screen PWA support including push notifications

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React PWA     │    │ Netlify Funcs   │    │    Postgres    │
│                 │    │                 │    │                 │
│ • IndexedDB     │◄──►│ • Cron Polling  │◄──►│ • Users         │
│ • Service Worker│    │ • Push Delivery │    │ • Credentials   │
│ • Push Subscribe│    │ • API Endpoints │    │ • Items         │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         ▲                        │
         │                        ▼
         │              ┌─────────────────┐
         └──────────────│  Sakai LMS API  │
                        │                 │
                        │ • Assignments   │
                        │ • Tests/Quizzes │
                        └─────────────────┘
```

## 📦 Project Structure

```
sakai-notify/
├── 📄 netlify.toml              # Netlify deployment config
├── 📄 package.json              # Root workspace config
├── 📁 db/
│   └── 001_init.sql            # Postgres schema
├── 📁 shared/                   # Shared utilities
│   ├── crypto.js               # AES encryption for credentials
│   ├── push.js                 # VAPID push notification helper
│   └── sakaiClient.js          # Sakai API integration
├── 📁 netlify/functions/        # Serverless backend
│   ├── save-credentials.js     # Store encrypted Sakai credentials
│   ├── subscribe.js            # Register push subscriptions
│   ├── items.js                # Fetch user's assignments/tests
│   └── cron-poll.js            # Scheduled polling (every 15min)
└── 📁 web/                      # React PWA frontend
    ├── vite.config.ts          # Vite + PWA configuration
    ├── public/manifest.webmanifest
    └── src/
        ├── lib/
        │   ├── db.ts           # IndexedDB wrapper
        │   └── api.ts          # API client functions
        ├── components/
        │   ├── Onboarding.tsx  # Push notification setup
        │   └── Settings.tsx    # Credentials management
        ├── sw.ts               # Service Worker (Workbox)
        └── App.tsx             # Main application
```

## 🛠️ Setup Guide

### Prerequisites

- Node.js 18+
- Netlify account
- Supabase account (or any Postgres database)

### 1. Environment Variables

Create these in your Netlify dashboard (Site Settings → Environment Variables):

```bash
# Database
DATABASE_URL=postgresql://user:pass@host:port/dbname

# Encryption (generate 32 random bytes, base64 encoded)
SAKAI_KMS_KEY=your-base64-encoded-32-byte-key

# VAPID Keys for push notifications
VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
VAPID_SUBJECT=mailto:your-email@example.com

# Frontend environment (set in Netlify UI)
VITE_VAPID_PUBLIC_KEY=your-vapid-public-key
```

### 2. Generate VAPID Keys

```bash
npm install
npm run gen:vapid
```

Copy the output keys to your environment variables.

### 3. Database Setup

Using Supabase:

1. Create a new project at [supabase.com](https://supabase.com)
2. Copy the `DATABASE_URL` from Project Settings → Database
3. Initialize the schema:

```bash
npm run db:init
```

### 4. Install Dependencies

```bash
npm install
npm --workspace web install
```

### 5. Local Development

```bash
npm run dev
```

This starts Netlify Dev which serves both the Vite frontend and serverless functions.

### 6. Deploy to Netlify

1. Connect your GitHub repo to Netlify
2. Set all environment variables in the Netlify UI
3. Deploy - the build command and settings are in `netlify.toml`

## 📱 Usage

### Initial Setup

1. **Visit the app** - Open the deployed URL or `localhost:8888` during development
2. **Enable notifications** - Grant permission when prompted
3. **Add credentials** - Enter your Sakai username/password in Settings
4. **Install as PWA** - Use "Add to Home Screen" (especially important on iOS for push)

### Features

- **Dashboard** - View urgent (due < 24h) and upcoming assignments
- **Auto-sync** - Backend polls Sakai every 15 minutes automatically
- **Manual sync** - Tap "Sync now" for immediate updates
- **Push alerts** - Get notified for:
  - New assignments/tests detected
  - Items due in 24 hours
  - Items due in 1 hour

### iOS Setup

For push notifications on iPhone/iPad:

1. Open the web app in Safari
2. Tap the Share button
3. Select "Add to Home Screen"
4. Open the app from your home screen (not Safari)
5. Grant notification permission

## 🔧 Configuration

### Polling Frequency

The cron job runs every 15 minutes. To change this, edit the schedule in `netlify/functions/cron-poll.js`:

```javascript
exports.handler = schedule("*/30 * * * *", handler); // Every 30 minutes
```

### Notification Timing

Alert timing is configured in the cron job:

- `due-24h`: 24 hours before due date
- `due-1h`: 1 hour before due date

### Database Schema

The app uses these main tables:

- `users` - User accounts
- `sakai_credentials` - Encrypted login credentials
- `subscriptions` - Push notification endpoints
- `items` - Assignments and tests
- `alerts_log` - Notification delivery tracking

## 🔐 Security

- **Credential Encryption**: Sakai passwords are encrypted with AES-256-GCM
- **Environment Variables**: All secrets stored as Netlify environment variables
- **HTTPS Only**: Push notifications require HTTPS in production
- **No Credential Logging**: Passwords never appear in logs

## 🐛 Troubleshooting

### Push Notifications Not Working

1. **Check VAPID keys** - Ensure they're correctly set in environment variables
2. **iOS requirements** - App must be installed to Home Screen
3. **Permission** - Verify notification permission is granted
4. **HTTPS** - Push only works over HTTPS (Netlify provides this)

### Database Connection Issues

1. **DATABASE_URL** - Verify the connection string format
2. **Supabase settings** - Check if your database is paused (free tier auto-pauses)
3. **Schema** - Run `npm run db:init` to create tables

### Build Failures

1. **Dependencies** - Ensure all packages are installed in both root and web workspace
2. **TypeScript** - Check for type errors in the web app
3. **Environment variables** - Verify `VITE_VAPID_PUBLIC_KEY` is set

## 📝 API Integration

The app integrates with Sakai's Direct API:

- `/direct/session` - Authentication
- `/direct/assignment/my.json` - User assignments
- `/direct/sam_pub.json` - Published assessments

To adapt for other Sakai instances, update the base URL in `shared/sakaiClient.js`.

## 🚀 Deployment Checklist

- [ ] Environment variables set in Netlify
- [ ] VAPID keys generated and configured
- [ ] Database schema initialized
- [ ] Repository connected to Netlify
- [ ] Test deployment successful
- [ ] PWA installable and working
- [ ] Push notifications functioning
- [ ] Cron job running (check Netlify Functions logs)

## 📄 License

MIT License - feel free to use this for your own Sakai monitoring needs!
