const { Client } = require('pg');

exports.handler = async (event, context) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch (error) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Invalid JSON' })
    };
  }

  const { userId, subscription } = body;

  if (!userId || !subscription) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'userId and subscription are required' })
    };
  }

  // Validate subscription format
  if (!subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Invalid subscription format' })
    };
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  
  try {
    await client.connect();
    
    // Ensure user exists
    await client.query(
      `INSERT INTO users (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`,
      [userId]
    );
    
    // Store subscription (replace existing)
    await client.query(
      `INSERT INTO subscriptions (user_id, endpoint, p256dh, auth) 
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE SET 
         user_id = $1, p256dh = $3, auth = $4, created_at = NOW()`,
      [userId, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth]
    );
    
    console.log(`Push subscription saved for user: ${userId}`);
    
    return {
      statusCode: 200,
      headers: {
        ...headers,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ok: true })
    };
    
  } catch (error) {
    console.error('Database error:', error.message);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Database error' })
    };
  } finally {
    await client.end();
  }
};