# CareerHub - Job Portal Management System

CareerHub is a lightweight, zero-configuration Job Portal Management System. It allows users to browse and search for job opportunities, submit applications, and cancel/delete active applications.

Built using Node.js/Express and backed by Node's native SQLite module (`node:sqlite`). It also provides a premium, responsive glassmorphic frontend UI.

---

## 🚀 Features

- **Listings Directory**: Browse all available jobs instantly.
- **Dynamic Search**: Filter jobs by keyword matching Title, Company, Location, or Description.
- **Application Flow**: Apply to jobs by entering details. Validated to prevent duplicate applications from the same email for the same job listing.
- **Manage Applications**: View submitted applications in a dedicated tab and cancel (DELETE) active submissions.
- **Post Opportunities**: Publish new jobs to be instantly added to the directory.

---

## 🛠️ Technology Stack

- **Backend**: Node.js & Express.js
- **Database**: Native SQLite (`node:sqlite` DatabaseSync)
- **Frontend**: HTML5, Vanilla CSS3 (custom layouts & animations), Vanilla JavaScript
- **API Testing**: Isolated integration test suite (`verify.js`)

---

## 📥 Installation and Setup

### Prerequisites
- Node.js (v22.x or higher recommended for native SQLite support)
- npm

### Run Locally

1. **Navigate to the directory**:
   ```bash
   cd job-portal
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   npm start
   ```
   *This initializes the database (`database.sqlite`), creates tables, seeds mock jobs, and runs the server on port `5001`.*

4. **Open in Browser**:
   Visit [http://localhost:5001](http://localhost:5001) to interact with the dashboard.

---

## 🧪 Running Automated Tests

An integration verification script is included to test core endpoint behaviors:
```bash
npm test
```
*Tests are executed on an isolated in-memory SQLite database to keep local database development data clean.*

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| **GET** | `/api/jobs` | Retrieve job listings (supports query parameter `?search=...`) |
| **POST** | `/api/jobs` | Create/Publish a new job listing |
| **POST** | `/api/jobs/:id/apply` | Apply for a specific job |
| **GET** | `/api/applications` | List all applications submitted |
| **DELETE** | `/api/applications/:id` | Cancel/delete an application |
