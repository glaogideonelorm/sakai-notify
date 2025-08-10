const { schedule } = require('@netlify/functions');
const { Client } = require('pg');
const { decrypt, createFingerprint } = require('../../shared/crypto');
const { SakaiClient } = require('../../shared/sakaiClient');
const { sendPush, createNotificationPayload } = require('../../shared/push');

/**
 * Check if a time is within a window (for due-soon alerts)
 * @param {number} minutes - minutes until due
 * @returns {number|null} - window type (60 or 1440) or null
 */
function getAlertWindow(minutes) {
  const windows = [60, 1440]; // 1h, 24h
  return windows.find(window => Math.abs(minutes - window) <= 2) || null;
}

/**
 * Process a single user's data
 * @param {object} client - Database client
 * @param {string} userId - User ID
 */
async function processUser(client, userId) {
  try {
    console.log(`Processing user: ${userId}`);
    
    // Get user's credentials
    const credResult = await client.query(
      'SELECT enc, iv FROM sakai_credentials WHERE user_id = $1',
      [userId]
    );
    
    if (credResult.rows.length === 0) {
      console.log(`No credentials found for user: ${userId}`);
      return;
    }
    
    const { enc, iv } = credResult.rows[0];
    
    // Decrypt credentials
    let username, password;
    try {
      const decrypted = decrypt(enc, iv);
      // Handle different storage formats
      if (decrypted.includes(':')) {
        [username, password] = decrypted.split(':');
      } else {
        password = decrypted;
        const userResult = await client.query('SELECT email FROM users WHERE id = $1', [userId]);
        username = userResult.rows[0]?.email;
      }
    } catch (error) {
      console.error(`Error decrypting credentials for ${userId}:`, error.message);
      return;
    }
    
    if (!username || !password) {
      console.error(`Invalid credentials format for user: ${userId}`);
      return;
    }
    
    // Check for adaptive polling cooldown
    if (process.env.ADAPTIVE_POLLING === '1') {
      // Simple cooldown: skip if no items due in next 7 days
      const seenResult = await client.query(
        `SELECT COUNT(*) as count FROM seen 
         WHERE user_id = $1 AND due_at > NOW() AND due_at < NOW() + INTERVAL '7 days'`,
        [userId]
      );
      
      if (parseInt(seenResult.rows[0].count) === 0) {
        console.log(`Adaptive polling: skipping user ${userId} (no items due soon)`);
        return;
      }
    }
    
    // Login to Sakai and fetch data
    const sakaiClient = new SakaiClient();
    
    const isLoggedIn = await sakaiClient.login(username, password);
    if (!isLoggedIn) {
      console.error(`Sakai login failed for user: ${userId}`);
      return;
    }
    
    // Fetch assignments and tests
    const [assignments, tests] = await Promise.all([
      sakaiClient.fetchAssignments(),
      sakaiClient.fetchTests()
    ]);
    
    const allItems = [...assignments, ...tests];
    console.log(`Fetched ${allItems.length} items for user: ${userId}`);
    
    // Process each item
    for (const item of allItems) {
      await processItem(client, userId, item);
    }
    
  } catch (error) {
    console.error(`Error processing user ${userId}:`, error.message);
  }
}

/**
 * Process a single item and handle alerts
 * @param {object} client - Database client
 * @param {string} userId - User ID
 * @param {object} item - Assignment/test item
 */
async function processItem(client, userId, item) {
  try {
    const fingerprint = item.fingerprint;
    
    // Check if we've seen this item before
    const seenResult = await client.query(
      'SELECT due_at FROM seen WHERE user_id = $1 AND fingerprint = $2',
      [userId, fingerprint]
    );
    
    const isNew = seenResult.rows.length === 0;
    const previousDueAt = seenResult.rows[0]?.due_at;
    
    // Update or insert seen record
    await client.query(
      `INSERT INTO seen (user_id, fingerprint, due_at) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, fingerprint) DO UPDATE SET 
         due_at = $3, updated_at = NOW()`,
      [userId, fingerprint, item.due_at ? new Date(item.due_at) : null]
    );
    
    // Determine alert type
    let alertType = null;
    
    if (isNew) {
      alertType = 'new';
    } else if (previousDueAt && item.due_at) {
      const prevTime = new Date(previousDueAt).getTime();
      const newTime = new Date(item.due_at).getTime();
      if (Math.abs(prevTime - newTime) > 60000) { // Changed by more than 1 minute
        alertType = 'date-changed';
      }
    }
    
    // Check for due-soon alerts
    if (item.due_at && !isNew) {
      const now = new Date();
      const dueDate = new Date(item.due_at);
      const minutesUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60);
      
      const window = getAlertWindow(minutesUntilDue);
      if (window) {
        // Check if we've already sent this alert
        const alertLogResult = await client.query(
          `SELECT id FROM alerts_log 
           WHERE user_id = $1 AND fingerprint = $2 AND kind = $3 AND sent_at > NOW() - INTERVAL '2 hours'`,
          [userId, fingerprint, `due-${window === 60 ? '1h' : '24h'}`]
        );
        
        if (alertLogResult.rows.length === 0) {
          alertType = window === 60 ? 'due-1h' : 'due-24h';
        }
      }
    }
    
    // Send push notification if needed
    if (alertType) {
      await sendAlert(client, userId, item, alertType);
    }
    
  } catch (error) {
    console.error(`Error processing item ${item.fingerprint}:`, error.message);
  }
}

/**
 * Send alert notification
 * @param {object} client - Database client
 * @param {string} userId - User ID
 * @param {object} item - Item data
 * @param {string} alertType - Alert type
 */
async function sendAlert(client, userId, item, alertType) {
  try {
    // Get user's push subscriptions
    const subResult = await client.query(
      'SELECT endpoint, p256dh, auth FROM subscriptions WHERE user_id = $1',
      [userId]
    );
    
    if (subResult.rows.length === 0) {
      console.log(`No push subscriptions for user: ${userId}`);
      return;
    }
    
    // Create notification payload
    const payload = createNotificationPayload(alertType, item);
    
    // Send to all user's subscriptions
    for (const sub of subResult.rows) {
      try {
        const subscription = {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth
          }
        };
        
        const result = await sendPush(subscription, payload);
        
        if (result.success) {
          // Log successful alert
          await client.query(
            'INSERT INTO alerts_log (user_id, fingerprint, kind) VALUES ($1, $2, $3)',
            [userId, item.fingerprint, alertType]
          );
          
          console.log(`Alert sent: ${alertType} for ${item.title} to user ${userId}`);
        } else if (result.expired) {
          // Remove expired subscription
          await client.query(
            'DELETE FROM subscriptions WHERE endpoint = $1',
            [sub.endpoint]
          );
          console.log(`Removed expired subscription for user: ${userId}`);
        }
        
      } catch (pushError) {
        console.error(`Push error for user ${userId}:`, pushError.message);
      }
    }
    
  } catch (error) {
    console.error(`Error sending alert for user ${userId}:`, error.message);
  }
}

/**
 * Main cron handler with sharding
 */
const cronHandler = async (event, context) => {
  console.log('Starting cron-poll with sharding...');
  
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  
  try {
    await client.connect();
    
    // Calculate current slot (0-59 based on minute)
    const now = new Date();
    const currentSlot = now.getMinutes();
    
    console.log(`Processing slot ${currentSlot} at ${now.toISOString()}`);
    
    // Get users for this slot using hash-based sharding
    const userResult = await client.query(`
      SELECT id FROM users 
      WHERE abs(hashtext(id::text)) % 60 = $1
      AND EXISTS (SELECT 1 FROM sakai_credentials WHERE user_id = users.id)
    `, [currentSlot]);
    
    const users = userResult.rows;
    console.log(`Found ${users.length} users for slot ${currentSlot}`);
    
    if (users.length === 0) {
      console.log('No users to process in this slot');
      return {
        statusCode: 200,
        body: JSON.stringify({ 
          slot: currentSlot, 
          usersProcessed: 0,
          message: 'No users in slot'
        })
      };
    }
    
    // Process users with concurrency limit
    const CONCURRENCY_LIMIT = 5;
    const chunks = [];
    for (let i = 0; i < users.length; i += CONCURRENCY_LIMIT) {
      chunks.push(users.slice(i, i + CONCURRENCY_LIMIT));
    }
    
    let totalProcessed = 0;
    
    for (const chunk of chunks) {
      await Promise.all(
        chunk.map(user => processUser(client, user.id))
      );
      totalProcessed += chunk.length;
      
      // Small delay between chunks to avoid overwhelming the system
      if (chunks.length > 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    console.log(`Cron-poll completed: slot ${currentSlot}, processed ${totalProcessed} users`);
    
    return {
      statusCode: 200,
      body: JSON.stringify({ 
        slot: currentSlot, 
        usersProcessed: totalProcessed,
        timestamp: now.toISOString()
      })
    };
    
  } catch (error) {
    console.error('Cron-poll error:', error.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Cron execution failed' })
    };
  } finally {
    await client.end();
  }
};

// Export scheduled function (runs hourly)
exports.handler = schedule('@hourly', cronHandler);