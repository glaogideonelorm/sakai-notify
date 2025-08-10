const { Client } = require('pg');
const { encrypt } = require('../../shared/crypto');
const { SakaiClient } = require('../../shared/sakaiClient');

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

  const { userId, username, password } = body;

  if (!userId || !username || !password) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'userId, username, and password are required' })
    };
  }

  // Validate credentials by attempting login
  try {
    console.log(`Validating credentials for user: ${username}`);
    
    const sakaiClient = new SakaiClient();
    const isValid = await sakaiClient.login(username, password);
    
    if (!isValid) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Invalid Sakai credentials' })
      };
    }
    
    console.log(`Credentials validated successfully for: ${username}`);
    
  } catch (error) {
    console.error('Error validating credentials:', error.message);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to validate credentials' })
    };
  }

  // Encrypt and store credentials
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  
  try {
    await client.connect();
    
    // Encrypt the credentials (store as username:password)
    const credentials = `${username}:${password}`;
    const { enc, iv } = encrypt(credentials);
    
    // Upsert user
    await client.query(
      `INSERT INTO users (id, email) VALUES ($1, $2) 
       ON CONFLICT (id) DO UPDATE SET email = $2`,
      [userId, username]
    );
    
    // Upsert credentials
    await client.query(
      `INSERT INTO sakai_credentials (user_id, enc, iv) VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE SET enc = $2, iv = $3, updated_at = NOW()`,
      [userId, enc, iv]
    );
    
    console.log(`Credentials saved for user: ${userId}`);
    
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