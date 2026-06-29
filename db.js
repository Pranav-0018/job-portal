const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new DatabaseSync(dbPath);

// Initialize Tables
function initDb() {
  // Create jobs table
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

  // Create applications table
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

  // Check if jobs table is empty to seed mock data
  const checkJobs = db.prepare('SELECT COUNT(*) as count FROM jobs').get();
  if (checkJobs.count === 0) {
    console.log('Seeding mock jobs into database...');
    const insertJob = db.prepare(`
      INSERT INTO jobs (id, title, company, location, description, salary)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const mockJobs = [
      {
        id: 'job-1',
        title: 'Frontend Developer',
        company: 'InnovateTech Solutions',
        location: 'Remote',
        description: 'We are looking for a skilled Frontend Developer proficient in React, HTML/CSS, and modern JavaScript. You will build highly responsive UI components and collaborate with designers.',
        salary: '$80,000 - $100,000'
      },
      {
        id: 'job-2',
        title: 'Backend Engineer (Node.js)',
        company: 'CloudStream Systems',
        location: 'New York, NY',
        description: 'Join our scaling backend team to design and implement robust APIs. Requirements: Deep understanding of Node.js, Express, databases (SQL/NoSQL), and security best practices.',
        salary: '$100,000 - $120,000'
      },
      {
        id: 'job-3',
        title: 'Full Stack Developer',
        company: 'Apex Digital',
        location: 'San Francisco, CA',
        description: 'Full-stack position working on high-performance customer-facing products. Stack includes React, Node.js, and Postgres. Experience with containerization (Docker) is a plus.',
        salary: '$110,000 - $140,000'
      },
      {
        id: 'job-4',
        title: 'Data Analyst',
        company: 'MetricsFlow Group',
        location: 'Chicago, IL',
        description: 'Analyze complex datasets to provide business insights. Proficiency in SQL, Python/R, and visualization tools like Tableau/PowerBI is required.',
        salary: '$75,000 - $90,000'
      }
    ];

    for (const job of mockJobs) {
      insertJob.run(job.id, job.title, job.company, job.location, job.description, job.salary);
    }
    console.log('Seeding completed successfully!');
  }
}

// Initialize on require
initDb();

module.exports = db;
