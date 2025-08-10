const axios = require('axios');
const cheerio = require('cheerio');
const { createFingerprint } = require('./crypto');

class SakaiClient {
  constructor() {
    this.baseURL = 'https://sakai.ug.edu.gh';
    this.session = axios.create({
      timeout: 30000,
      headers: {
        'User-Agent': process.env.SCRAPER_USER_AGENT || 'SakaiNotifyBot/0.1',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      }
    });
    
    this.isLoggedIn = false;
    this.userId = null;
  }

  /**
   * Login to Sakai
   * @param {string} username 
   * @param {string} password 
   * @returns {boolean} success
   */
  async login(username, password) {
    try {
      console.log(`Attempting Sakai login for user: ${username}`);
      
      // Get login page to extract any hidden fields/tokens
      const loginPageResponse = await this.session.get(`${this.baseURL}/portal/login`);
      const $ = cheerio.load(loginPageResponse.data);
      
      // Extract form action and any hidden fields
      const loginForm = $('form[action*="login"]').first();
      const formAction = loginForm.attr('action');
      const actionUrl = formAction?.startsWith('http') 
        ? formAction 
        : `${this.baseURL}${formAction || '/portal/xlogin'}`;
      
      // Collect form data
      const formData = new URLSearchParams();
      formData.append('eid', username);
      formData.append('pw', password);
      
      // Add any hidden fields
      loginForm.find('input[type="hidden"]').each((i, el) => {
        const name = $(el).attr('name');
        const value = $(el).attr('value');
        if (name && value) {
          formData.append(name, value);
        }
      });
      
      // Submit login
      const loginResponse = await this.session.post(actionUrl, formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Referer': `${this.baseURL}/portal/login`
        },
        maxRedirects: 5
      });
      
      // Check if login was successful
      // Sakai typically redirects to /portal/site after successful login
      const finalUrl = loginResponse.request.res.responseUrl || loginResponse.config.url;
      const isSuccess = finalUrl.includes('/portal/site') || 
                       loginResponse.data.includes('My Workspace') ||
                       !loginResponse.data.includes('login failed');
      
      if (isSuccess) {
        this.isLoggedIn = true;
        this.userId = username;
        console.log(`Sakai login successful for: ${username}`);
        return true;
      } else {
        console.error(`Sakai login failed for: ${username}`);
        return false;
      }
      
    } catch (error) {
      console.error(`Sakai login error for ${username}:`, error.message);
      return false;
    }
  }

  /**
   * Get list of courses
   * @returns {Array} course list with site IDs
   */
  async getCourses() {
    if (!this.isLoggedIn) {
      throw new Error('Must be logged in to fetch courses');
    }
    
    try {
      const response = await this.session.get(`${this.baseURL}/portal/site`);
      const $ = cheerio.load(response.data);
      
      const courses = [];
      
      // Extract course links from the portal
      $('a[href*="/portal/site/"]').each((i, el) => {
        const href = $(el).attr('href');
        const title = $(el).text().trim();
        
        if (href && title && !href.includes('My Workspace')) {
          const siteIdMatch = href.match(/\/portal\/site\/([^\/\?]+)/);
          if (siteIdMatch) {
            courses.push({
              siteId: siteIdMatch[1],
              title: title,
              url: href.startsWith('http') ? href : `${this.baseURL}${href}`
            });
          }
        }
      });
      
      console.log(`Found ${courses.length} courses for ${this.userId}`);
      return courses;
      
    } catch (error) {
      console.error('Error fetching courses:', error.message);
      return [];
    }
  }

  /**
   * Fetch assignments for all courses
   * @returns {Array} assignments
   */
  async fetchAssignments() {
    if (process.env.MOCK_FROM_CSV === '1') {
      return await this.fetchFromCSV(process.env.CSV_ASSIGNMENTS_URL, 'assignments');
    }
    
    const courses = await this.getCourses();
    const allAssignments = [];
    
    for (const course of courses) {
      try {
        const assignments = await this.fetchCourseAssignments(course);
        allAssignments.push(...assignments);
        
        // Rate limiting: small delay between requests
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`Error fetching assignments for ${course.title}:`, error.message);
      }
    }
    
    return allAssignments;
  }

  /**
   * Fetch assignments for a specific course
   * @param {object} course 
   * @returns {Array} assignments
   */
  async fetchCourseAssignments(course) {
    try {
      // Try to access the Assignments tool
      const assignmentsUrl = `${this.baseURL}/portal/site/${course.siteId}/tool-reset/sakai.assignment.grades`;
      const response = await this.session.get(assignmentsUrl);
      const $ = cheerio.load(response.data);
      
      const assignments = [];
      
      // Parse assignments table - adapt selectors based on actual Sakai HTML
      $('table tr').each((i, row) => {
        const $row = $(row);
        const cells = $row.find('td');
        
        if (cells.length >= 3) {
          const titleCell = cells.eq(0);
          const dueDateCell = cells.eq(2); // Adjust index based on actual table structure
          
          const titleLink = titleCell.find('a').first();
          const title = titleLink.text().trim() || titleCell.text().trim();
          const url = titleLink.attr('href');
          const dueDateText = dueDateCell.text().trim();
          
          if (title && title !== 'Title') { // Skip header row
            const assignment = {
              id: `${course.siteId}-${title.replace(/\s+/g, '-')}`,
              source: 'assignments',
              course_code: course.siteId,
              title: title,
              url: url?.startsWith('http') ? url : (url ? `${this.baseURL}${url}` : null),
              due_at: this.parseDueDate(dueDateText),
              posted_at: new Date().toISOString(),
              status: 'open'
            };
            
            assignment.fingerprint = createFingerprint(assignment);
            assignments.push(assignment);
          }
        }
      });
      
      console.log(`Found ${assignments.length} assignments in ${course.title}`);
      return assignments;
      
    } catch (error) {
      console.error(`Error fetching assignments for ${course.title}:`, error.message);
      return [];
    }
  }

  /**
   * Fetch tests for all courses
   * @returns {Array} tests
   */
  async fetchTests() {
    if (process.env.MOCK_FROM_CSV === '1') {
      return await this.fetchFromCSV(process.env.CSV_TESTS_URL, 'tests');
    }
    
    const courses = await this.getCourses();
    const allTests = [];
    
    for (const course of courses) {
      try {
        const tests = await this.fetchCourseTests(course);
        allTests.push(...tests);
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`Error fetching tests for ${course.title}:`, error.message);
      }
    }
    
    return allTests;
  }

  /**
   * Fetch tests for a specific course
   * @param {object} course 
   * @returns {Array} tests
   */
  async fetchCourseTests(course) {
    try {
      // Try to access the Tests & Quizzes tool (Samigo)
      const testsUrl = `${this.baseURL}/portal/site/${course.siteId}/tool-reset/sakai.samigo`;
      const response = await this.session.get(testsUrl);
      const $ = cheerio.load(response.data);
      
      const tests = [];
      
      // Parse tests table - adapt selectors based on actual Samigo HTML
      $('table tr, .assessment-item').each((i, row) => {
        const $row = $(row);
        
        // Try different selectors for different Samigo layouts
        let title, url, dueDateText;
        
        // Method 1: Table-based layout
        const cells = $row.find('td');
        if (cells.length >= 2) {
          const titleCell = cells.eq(0);
          const titleLink = titleCell.find('a').first();
          title = titleLink.text().trim() || titleCell.text().trim();
          url = titleLink.attr('href');
          dueDateText = cells.eq(1).text().trim(); // Adjust based on actual structure
        }
        
        // Method 2: Div-based layout
        if (!title) {
          const titleElement = $row.find('.assessment-title a, .quiz-title a').first();
          title = titleElement.text().trim();
          url = titleElement.attr('href');
          dueDateText = $row.find('.due-date, .assessment-due').text().trim();
        }
        
        if (title && title !== 'Assessment' && title !== 'Title') {
          const test = {
            id: `${course.siteId}-test-${title.replace(/\s+/g, '-')}`,
            source: 'tests',
            course_code: course.siteId,
            title: title,
            url: url?.startsWith('http') ? url : (url ? `${this.baseURL}${url}` : null),
            due_at: this.parseDueDate(dueDateText),
            posted_at: new Date().toISOString(),
            status: 'open'
          };
          
          test.fingerprint = createFingerprint(test);
          tests.push(test);
        }
      });
      
      console.log(`Found ${tests.length} tests in ${course.title}`);
      return tests;
      
    } catch (error) {
      console.error(`Error fetching tests for ${course.title}:`, error.message);
      return [];
    }
  }

  /**
   * Parse due date from various text formats
   * @param {string} dateText 
   * @returns {string|null} ISO date string
   */
  parseDueDate(dateText) {
    if (!dateText || dateText.toLowerCase().includes('no due date')) {
      return null;
    }
    
    try {
      // Remove extra whitespace and common prefixes
      const cleaned = dateText
        .replace(/due:?\s*/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      
      if (!cleaned) return null;
      
      // Try to parse the date
      const date = new Date(cleaned);
      
      // Check if the date is valid
      if (isNaN(date.getTime())) {
        console.warn(`Could not parse due date: "${dateText}"`);
        return null;
      }
      
      return date.toISOString();
      
    } catch (error) {
      console.warn(`Error parsing due date "${dateText}":`, error.message);
      return null;
    }
  }

  /**
   * Fetch items from CSV (for testing)
   * @param {string} csvUrl 
   * @param {string} source 
   * @returns {Array} items
   */
  async fetchFromCSV(csvUrl, source) {
    if (!csvUrl) {
      console.log(`No CSV URL provided for ${source}, returning empty array`);
      return [];
    }
    
    try {
      console.log(`Fetching ${source} from CSV: ${csvUrl}`);
      const response = await axios.get(csvUrl);
      const csvData = response.data;
      
      // Simple CSV parsing (assumes first row is headers)
      const lines = csvData.trim().split('\n');
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      
      const items = [];
      
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
        const item = {};
        
        headers.forEach((header, index) => {
          item[header] = values[index] || '';
        });
        
        // Convert to standard format
        const standardItem = {
          id: item.id || `csv-${source}-${i}`,
          source: source,
          course_code: item.course_code || item.course || '',
          title: item.title || '',
          url: item.url || null,
          due_at: item.due_at ? new Date(item.due_at).toISOString() : null,
          posted_at: new Date().toISOString(),
          status: item.status || 'open'
        };
        
        standardItem.fingerprint = createFingerprint(standardItem);
        items.push(standardItem);
      }
      
      console.log(`Loaded ${items.length} ${source} from CSV`);
      return items;
      
    } catch (error) {
      console.error(`Error fetching CSV ${source}:`, error.message);
      return [];
    }
  }
}

module.exports = { SakaiClient };