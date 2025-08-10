const { Client } = require('pg');
const { decrypt } = require('../../shared/crypto');
const { SakaiClient } = require('../../shared/sakaiClient');

exports.handler = async (event, context) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  const { userId, since } = event.queryStringParameters || {};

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
    
    // Get user's credentials
    const credResult = await client.query(
      'SELECT enc, iv FROM sakai_credentials WHERE user_id = $1',
      [userId]
    );
    
    if (credResult.rows.length === 0) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: 'No credentials found for user' })
      };
    }
    
    const { enc, iv } = credResult.rows[0];
    
    // Decrypt credentials
    let username, password;
    try {
      const decrypted = decrypt(enc, iv);
      [username, password] = decrypted.split(':'); // Assuming format "username:password"
      
      // If no colon found, assume the whole thing is the password and username is in email field
      if (!password) {
        password = decrypted;
        const userResult = await client.query('SELECT email FROM users WHERE id = $1', [userId]);
        username = userResult.rows[0]?.email;
      }
    } catch (error) {
      console.error('Error decrypting credentials:', error.message);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: 'Failed to decrypt credentials' })
      };
    }
    
    // Scrape fresh data from Sakai
    const sakaiClient = new SakaiClient();
    
    try {
      console.log(`Fetching fresh data for user: ${username}`);
      
      const isLoggedIn = await sakaiClient.login(username, password);
      if (!isLoggedIn) {
        return {
          statusCode: 401,
          headers,
          body: JSON.stringify({ error: 'Sakai login failed' })
        };
      }
      
      // Fetch assignments and tests
      const [assignments, tests] = await Promise.all([
        sakaiClient.fetchAssignments(),
        sakaiClient.fetchTests()
      ]);
      
      const allItems = [...assignments, ...tests];
      
      // Filter by 'since' parameter if provided
      let filteredItems = allItems;
      if (since) {
        const sinceDate = new Date(since);
        filteredItems = allItems.filter(item => {
          if (item.posted_at) {
            return new Date(item.posted_at) > sinceDate;
          }
          return true; // Include items without posted_at
        });
      }
      
      console.log(`Returning ${filteredItems.length} items (${allItems.length} total) for user: ${username}`);
      
      return {
        statusCode: 200,
        headers: {
          ...headers,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          items: filteredItems,
          serverTime: new Date().toISOString()
        })
      };
      
    } catch (error) {
      console.error('Error fetching Sakai data:', error.message);
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: 'Failed to fetch Sakai data' })
      };
    }
    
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