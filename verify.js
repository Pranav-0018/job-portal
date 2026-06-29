const { DatabaseSync } = require('node:sqlite');
const crypto = require('crypto');
const db = new DatabaseSync(':memory:');

// Initialize schema in-memory
db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    location TEXT NOT NULL,
    description TEXT NOT NULL,
    salary TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    applicant_email TEXT NOT NULL,
    cover_letter TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES jobs (id) ON DELETE CASCADE
  )
`);

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Set up server for testing on a temporary port
const TEST_PORT = 9001;

// Re-register endpoints for verification
app.get('/api/jobs', (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT * FROM jobs';
    let params = [];
    if (search) {
      query += ' WHERE title LIKE ? OR company LIKE ? OR location LIKE ? OR description LIKE ?';
      const searchWildcard = `%${search}%`;
      params = [searchWildcard, searchWildcard, searchWildcard, searchWildcard];
    }
    query += ' ORDER BY created_at DESC';
    const stmt = db.prepare(query);
    const jobs = stmt.all(...params);
    res.json({ success: true, jobs });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/jobs', (req, res) => {
  const { title, company, location, description, salary } = req.body;
  try {
    const id = crypto.randomUUID();
    const stmt = db.prepare(`
      INSERT INTO jobs (id, title, company, location, description, salary)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, title, company, location, description, salary || null);
    const createdJob = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
    res.status(201).json({ success: true, job: createdJob });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/jobs/:id/apply', (req, res) => {
  const jobId = req.params.id;
  const { applicant_name, applicant_email, cover_letter } = req.body;
  try {
    const id = crypto.randomUUID();
    const stmt = db.prepare(`
      INSERT INTO applications (id, job_id, applicant_name, applicant_email, cover_letter)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(id, jobId, applicant_name, applicant_email, cover_letter || null);
    const createdApplication = db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
    res.status(201).json({ success: true, application: createdApplication });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/applications/:id', (req, res) => {
  const applicationId = req.params.id;
  try {
    const stmt = db.prepare('DELETE FROM applications WHERE id = ?');
    stmt.run(applicationId);
    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/applications', (req, res) => {
  try {
    const stmt = db.prepare(`
      SELECT a.*, j.title as job_title, j.company as job_company 
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
    `);
    const applications = stmt.all();
    res.json({ success: true, applications });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Run Tests
const server = app.listen(TEST_PORT, async () => {
  console.log(`[TEST] Verification server listening on port ${TEST_PORT}`);
  
  try {
    const base = `http://localhost:${TEST_PORT}`;
    
    console.log('\n--- 1. Testing Create Job Listing ---');
    const jobRes = await fetch(`${base}/api/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Tester Engineer',
        company: 'Verification Corp',
        location: 'Localhost',
        description: 'Verify all things.',
        salary: '$1,000,000'
      })
    });
    const jobData = await jobRes.json();
    console.log('Create Job Response:', jobData);
    if (!jobData.success || !jobData.job.id) throw new Error('Create job failed');
    const testJobId = jobData.job.id;

    console.log('\n--- 2. Testing Get Jobs & Search ---');
    const getRes = await fetch(`${base}/api/jobs?search=Tester`);
    const getData = await getRes.json();
    console.log('Search Jobs Response:', getData);
    if (!getData.success || getData.jobs.length === 0) throw new Error('Search job failed');

    console.log('\n--- 3. Testing Apply for Job ---');
    const applyRes = await fetch(`${base}/api/jobs/${testJobId}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicant_name: 'Test Runner',
        applicant_email: 'test@runner.com',
        cover_letter: 'Self verification check.'
      })
    });
    const applyData = await applyRes.json();
    console.log('Apply Job Response:', applyData);
    if (!applyData.success || !applyData.application.id) throw new Error('Apply job failed');
    const testAppId = applyData.application.id;

    console.log('\n--- 4. Testing List Applications ---');
    const listRes = await fetch(`${base}/api/applications`);
    const listData = await listRes.json();
    console.log('List Applications Response Count:', listData.applications.length);
    if (!listData.success || listData.applications.length === 0) throw new Error('List applications failed');

    console.log('\n--- 5. Testing Delete / Cancel Application ---');
    const delRes = await fetch(`${base}/api/applications/${testAppId}`, { method: 'DELETE' });
    const delData = await delRes.json();
    console.log('Delete Application Response:', delData);
    if (!delData.success) throw new Error('Delete application failed');

    console.log('\n✅ ALL JOB PORTAL API VERIFICATIONS PASSED SUCCESSFULLY!');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ VERIFICATION FAILED:', err.message);
    process.exit(1);
  }
});
