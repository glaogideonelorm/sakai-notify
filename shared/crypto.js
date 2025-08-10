const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits for GCM
const TAG_LENGTH = 16; // 128 bits for GCM

/**
 * Get encryption key from environment
 */
function getKey() {
  const key = process.env.SAKAI_KMS_KEY;
  if (!key) {
    throw new Error('SAKAI_KMS_KEY environment variable is required');
  }
  return Buffer.from(key, 'base64');
}

/**
 * Encrypt plaintext using AES-256-GCM
 * @param {string} plaintext 
 * @returns {object} { enc: Buffer, iv: Buffer } - encrypted data and IV as bytes
 */
function encrypt(plaintext) {
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  
  const cipher = crypto.createCipherGCM(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(plaintext, 'utf8');
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  
  const tag = cipher.getAuthTag();
  
  // Combine encrypted data and tag
  const enc = Buffer.concat([encrypted, tag]);
  
  return { enc, iv };
}

/**
 * Decrypt ciphertext using AES-256-GCM
 * @param {Buffer} enc - encrypted data + tag
 * @param {Buffer} iv - initialization vector
 * @returns {string} decrypted plaintext
 */
function decrypt(enc, iv) {
  const key = getKey();
  
  // Split encrypted data and tag
  const encrypted = enc.slice(0, -TAG_LENGTH);
  const tag = enc.slice(-TAG_LENGTH);
  
  const decipher = crypto.createDecipherGCM(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  
  let decrypted = decipher.update(encrypted, null, 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

/**
 * Create a secure hash for fingerprinting
 * @param {string} input 
 * @returns {string} hex hash
 */
function hash(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * Create fingerprint for an item
 * @param {object} item 
 * @returns {string} fingerprint
 */
function createFingerprint(item) {
  const components = [
    item.source || '',
    item.title || '',
    item.url || '',
    item.due_at || ''
  ];
  return hash(components.join('|'));
}

module.exports = {
  encrypt,
  decrypt,
  hash,
  createFingerprint
};