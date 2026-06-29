// CareerHub App Logic

const API_BASE = ''; // Same host

// State variables
let activeTab = 'jobs-tab';
let searchTimeout = null;

// On Load
document.addEventListener('DOMContentLoaded', () => {
  fetchJobs();
  fetchApplications();
});

// Tab Switcher
function switchTab(tabId) {
  // Hide all contents
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });

  // Deactivate all buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });

  // Activate chosen content
  document.getElementById(tabId).classList.add('active');

  // Activate matching button
  const matchingBtn = Array.from(document.querySelectorAll('.tab-btn')).find(btn => {
    return btn.getAttribute('onclick').includes(tabId);
  });
  if (matchingBtn) matchingBtn.classList.add('active');

  // Refresh lists if entering tabs
  if (tabId === 'jobs-tab') {
    fetchJobs();
  } else if (tabId === 'applications-tab') {
    fetchApplications();
  }
}

// Fetch Job Listings
async function fetchJobs(searchQuery = '') {
  const grid = document.getElementById('job-listings-grid');
  grid.innerHTML = '<div class="loading">Loading available job listings...</div>';

  try {
    const url = searchQuery ? `${API_BASE}/api/jobs?search=${encodeURIComponent(searchQuery)}` : `${API_BASE}/api/jobs`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.success) {
      renderJobs(data.jobs);
    } else {
      grid.innerHTML = `<div class="no-data">Failed to load jobs: ${data.message}</div>`;
    }
  } catch (error) {
    console.error('Error fetching jobs:', error);
    grid.innerHTML = '<div class="no-data">Error connecting to the server. Make sure the backend is running.</div>';
  }
}

// Render Jobs to Grid
function renderJobs(jobs) {
  const grid = document.getElementById('job-listings-grid');
  if (!jobs || jobs.length === 0) {
    grid.innerHTML = '<div class="no-data">No jobs found matching your search.</div>';
    return;
  }

  grid.innerHTML = jobs.map(job => `
    <div class="job-card glass">
      <div class="job-header">
        <div class="job-company">${escapeHTML(job.company)}</div>
        <h3 class="job-title">${escapeHTML(job.title)}</h3>
      </div>
      <div class="job-meta">
        <span>📍 ${escapeHTML(job.location)}</span>
        ${job.salary ? `<span>💵 ${escapeHTML(job.salary)}</span>` : ''}
      </div>
      <p class="job-desc">${escapeHTML(job.description)}</p>
      <button class="apply-btn" onclick="openApplyModal('${job.id}', '${escapeJS(job.title)}', '${escapeJS(job.company)}')">Apply Now</button>
    </div>
  `).join('');
}

// Search debounce handler
function handleSearch() {
  clearTimeout(searchTimeout);
  const query = document.getElementById('search-input').value;
  searchTimeout = setTimeout(() => {
    fetchJobs(query);
  }, 350); // 350ms debounce
}

// Fetch Applications list
async function fetchApplications() {
  const list = document.getElementById('applications-list');

  try {
    const response = await fetch(`${API_BASE}/api/applications`);
    const data = await response.json();

    if (data.success) {
      renderApplications(data.applications);
    } else {
      list.innerHTML = `<p class="no-data">Error: ${data.message}</p>`;
    }
  } catch (error) {
    console.error('Error fetching applications:', error);
    list.innerHTML = '<p class="no-data">Could not retrieve application submissions.</p>';
  }
}

// Render Applications
function renderApplications(apps) {
  const list = document.getElementById('applications-list');
  if (!apps || apps.length === 0) {
    list.innerHTML = '<p class="no-data">No active job applications found.</p>';
    return;
  }

  list.innerHTML = apps.map(app => `
    <div class="app-card">
      <div class="app-info">
        <div class="app-job">${escapeHTML(app.job_title)}</div>
        <div class="app-company-loc">${escapeHTML(app.job_company)} &bull; ${escapeHTML(app.job_location)}</div>
        <div class="app-applicant">Applicant: ${escapeHTML(app.applicant_name)} (${escapeHTML(app.applicant_email)})</div>
      </div>
      <button class="cancel-btn" onclick="cancelApplication('${app.id}')">Cancel Application</button>
    </div>
  `).join('');
}

// Open Apply Modal
function openApplyModal(jobId, jobTitle, jobCompany) {
  document.getElementById('apply-job-id').value = jobId;
  document.getElementById('modal-job-title').textContent = jobTitle;
  document.getElementById('modal-job-company').textContent = jobCompany;
  document.getElementById('apply-modal').classList.add('active');
}

// Close Apply Modal
function closeApplyModal() {
  document.getElementById('apply-modal').classList.remove('active');
  document.getElementById('apply-form').reset();
}

// Apply for Job Submit Handler
async function handleApply(event) {
  event.preventDefault();
  const jobId = document.getElementById('apply-job-id').value;
  const applicant_name = document.getElementById('applicant-name').value;
  const applicant_email = document.getElementById('applicant-email').value;
  const cover_letter = document.getElementById('cover-letter').value;

  try {
    const response = await fetch(`${API_BASE}/api/jobs/${jobId}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ applicant_name, applicant_email, cover_letter })
    });
    const data = await response.json();

    if (data.success) {
      showToast('Application submitted successfully!');
      closeApplyModal();
      fetchApplications();
    } else {
      showToast(data.message || 'Failed to submit application.', true);
    }
  } catch (error) {
    console.error('Error applying:', error);
    showToast('Failed to connect to the server.', true);
  }
}

// Cancel / Delete Application
async function cancelApplication(id) {
  if (!confirm('Are you sure you want to cancel this job application?')) return;

  try {
    const response = await fetch(`${API_BASE}/api/applications/${id}`, {
      method: 'DELETE'
    });
    const data = await response.json();

    if (data.success) {
      showToast('Application cancelled and deleted.');
      fetchApplications();
    } else {
      showToast(data.message || 'Failed to cancel application.', true);
    }
  } catch (error) {
    console.error('Error cancelling application:', error);
    showToast('Failed to connect to the server.', true);
  }
}

// Post a new Job Listing Submit Handler
async function handlePostJob(event) {
  event.preventDefault();
  const title = document.getElementById('job-title').value;
  const company = document.getElementById('job-company').value;
  const location = document.getElementById('job-location').value;
  const salary = document.getElementById('job-salary').value;
  const description = document.getElementById('job-desc').value;

  try {
    const response = await fetch(`${API_BASE}/api/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, company, location, salary, description })
    });
    const data = await response.json();

    if (data.success) {
      showToast('Job listing published successfully!');
      document.getElementById('post-job-form').reset();
      switchTab('jobs-tab');
    } else {
      showToast(data.message || 'Failed to publish job listing.', true);
    }
  } catch (error) {
    console.error('Error posting job:', error);
    showToast('Failed to connect to the server.', true);
  }
}

// Show Toast Alert
function showToast(message, isDanger = false) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  
  if (isDanger) {
    toast.classList.add('danger');
  } else {
    toast.classList.remove('danger');
  }

  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3500);
}

// Helper: Escape HTML strings to prevent XSS
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Helper: Escape JS strings inside onclick attributes
function escapeJS(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'").replace(/"/g, '\\"');
}
