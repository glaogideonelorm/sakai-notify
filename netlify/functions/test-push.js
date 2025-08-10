const { Client } = require('pg');
const { sendTestPush } = require('../../shared/push');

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

  const { userId } = event.queryStringParameters || {};

  if (!userId) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'userId parameter is required' })
    };
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  
  try {
    await client.connect();
    
    // Get user's push subscriptions
    const subResult = await client.query(
      'SELECT endpoint, p256dh, auth FROM subscriptions WHERE user_id = $1',
      [userId]
    );
    
    if (subResult.rows.length === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'No push subscriptions found for user' })
      };
    }
    
    const results = [];
    
    // Send test push to all subscriptions
    for (const sub of subResult.rows) {
      const subscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth
        }
      };
      
      const result = await sendTestPush(subscription);
      results.push({
        endpoint: sub.endpoint.substring(0, 50) + '...',
        success: result.success,
        error: result.error?.message
      });
      
      if (result.expired) {
        // Remove expired subscription
        await client.query(
          'DELETE FROM subscriptions WHERE endpoint = $1',
          [sub.endpoint]
        );
      }
    }
    
    return {
      statusCode: 200,
      headers: {
        ...headers,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userId,
        results,
        timestamp: new Date().toISOString()
      })
    };
    
  } catch (error) {
    console.error('Test push error:', error.message);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to send test push' })
    };
  } finally {
    await client.end();
  }
};

