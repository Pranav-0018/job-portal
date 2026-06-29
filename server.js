const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// Serve Static Frontend files
app.use(express.static(path.join(__dirname, 'public')));

// 1. List all available Jobs & Search a particular Job
// GET /api/jobs?search=...
app.get('/api/jobs', (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT * FROM jobs';
    let params = [];

    if (search) {
      // Use SQL LIKE for simple search on title, company, location, or description
      query += ' WHERE title LIKE ? OR company LIKE ? OR location LIKE ? OR description LIKE ?';
      const searchWildcard = `%${search}%`;
      params = [searchWildcard, searchWildcard, searchWildcard, searchWildcard];
    }

    // Order by newest first
    query += ' ORDER BY created_at DESC';

    const stmt = db.prepare(query);
    const jobs = stmt.all(...params);
    res.json({ success: true, jobs });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ success: false, message: 'Server error fetching jobs' });
  }
});

// 2. Create a Job listing (utility route)
// POST /api/jobs
app.post('/api/jobs', (req, res) => {
  const { title, company, location, description, salary } = req.body;

  if (!title || !company || !location || !description) {
    return res.status(400).json({ success: false, message: 'Missing required job fields' });
  }

  try {
    const id = crypto.randomUUID();
    const stmt = db.prepare(`
      INSERT INTO jobs (id, title, company, location, description, salary)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, title, company, location, description, salary || null);
    
    // Fetch and return the created job
    const createdJob = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
    res.status(201).json({ success: true, job: createdJob });
  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({ success: false, message: 'Server error creating job' });
  }
});

// 3. Apply for a Job
// POST /api/jobs/:id/apply
app.post('/api/jobs/:id/apply', (req, res) => {
  const jobId = req.params.id;
  const { applicant_name, applicant_email, cover_letter } = req.body;

  if (!applicant_name || !applicant_email) {
    return res.status(400).json({ success: false, message: 'Applicant name and email are required' });
  }

  try {
    // Verify job exists
    const jobExists = db.prepare('SELECT 1 FROM jobs WHERE id = ?').get(jobId);
    if (!jobExists) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    // Check if the user already applied to this specific job
    const alreadyApplied = db.prepare(`
      SELECT 1 FROM applications 
      WHERE job_id = ? AND applicant_email = ?
    `).get(jobId, applicant_email);

    if (alreadyApplied) {
      return res.status(400).json({ success: false, message: 'You have already applied for this job' });
    }

    const id = crypto.randomUUID();
    const stmt = db.prepare(`
      INSERT INTO applications (id, job_id, applicant_name, applicant_email, cover_letter)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(id, jobId, applicant_name, applicant_email, cover_letter || null);

    const createdApplication = db.prepare(`
      SELECT a.*, j.title as job_title, j.company as job_company 
      FROM applications a 
      JOIN jobs j ON a.job_id = j.id 
      WHERE a.id = ?
    `).get(id);

    res.status(201).json({ success: true, application: createdApplication });
  } catch (error) {
    console.error('Error applying for job:', error);
    res.status(500).json({ success: false, message: 'Server error processing application' });
  }
});

// 4. Delete an application for previously applied job
// DELETE /api/applications/:id
app.delete('/api/applications/:id', (req, res) => {
  const applicationId = req.params.id;

  try {
    // Check if application exists
    const application = db.prepare('SELECT 1 FROM applications WHERE id = ?').get(applicationId);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const stmt = db.prepare('DELETE FROM applications WHERE id = ?');
    stmt.run(applicationId);

    res.json({ success: true, message: 'Application canceled and deleted successfully' });
  } catch (error) {
    console.error('Error deleting application:', error);
    res.status(500).json({ success: false, message: 'Server error deleting application' });
  }
});

// 5. List all Applications (for tracking/dashboard purposes)
// GET /api/applications
app.get('/api/applications', (req, res) => {
  try {
    const stmt = db.prepare(`
      SELECT a.*, j.title as job_title, j.company as job_company, j.location as job_location
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      ORDER BY a.created_at DESC
    `);
    const applications = stmt.all();
    res.json({ success: true, applications });
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({ success: false, message: 'Server error fetching applications' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Job Portal API Server running on port ${PORT}`);
});
