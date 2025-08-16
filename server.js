const express = require('express');
const { Pool } = require('pg');
const app = express();

app.use(express.json());
app.use(express.static('.'));

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: 5432,
});

// Create all tables
async function init() {
  // Companies table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS companies (
      company_id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      ticker TEXT,
      country TEXT,
      commodity TEXT,
      stage TEXT,
      headquarters TEXT,
      website TEXT
    )
  `);

  // Projects table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS projects (
      project_id SERIAL PRIMARY KEY,
      company_id INTEGER REFERENCES companies(company_id),
      name TEXT NOT NULL,
      latitude DECIMAL(10,8),
      longitude DECIMAL(11,8),
      resource_estimate TEXT,
      stage TEXT,
      start_date DATE,
      status TEXT
    )
  `);

  // Financials table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS financials (
      financial_id SERIAL PRIMARY KEY,
      company_id INTEGER REFERENCES companies(company_id),
      date DATE NOT NULL,
      cash DECIMAL(15,2),
      debt DECIMAL(15,2),
      burn_rate DECIMAL(15,2),
      revenue DECIMAL(15,2),
      expenses DECIMAL(15,2),
      capex DECIMAL(15,2)
    )
  `);

  // Market data table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS market_data (
      market_id SERIAL PRIMARY KEY,
      company_id INTEGER REFERENCES companies(company_id),
      date DATE NOT NULL,
      open_price DECIMAL(10,4),
      close_price DECIMAL(10,4),
      volume BIGINT,
      market_cap DECIMAL(15,2),
      volatility DECIMAL(5,4)
    )
  `);

  // News & sentiment table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS news_sentiment (
      news_id SERIAL PRIMARY KEY,
      company_id INTEGER REFERENCES companies(company_id),
      date DATE NOT NULL,
      headline TEXT NOT NULL,
      source TEXT,
      sentiment_score DECIMAL(3,2),
      full_text TEXT
    )
  `);

  // Drilling results table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS drilling_results (
      drill_id SERIAL PRIMARY KEY,
      project_id INTEGER REFERENCES projects(project_id),
      date DATE NOT NULL,
      drill_length DECIMAL(10,2),
      grade DECIMAL(8,4),
      mineral_type TEXT
    )
  `);

  console.log('All tables created!');
}

// Routes
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Mining Companies Database</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        form { margin: 20px 0; padding: 15px; border: 1px solid #ccc; }
        input, select { margin: 5px; padding: 5px; }
        table { border-collapse: collapse; width: 100%; margin: 20px 0; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .section { margin: 30px 0; }
        button { padding: 8px 15px; margin: 5px; }
      </style>
    </head>
    <body>
      <h1>Mining Companies Database</h1>

      <!-- Companies Form -->
      <div class="section">
        <h2>Add Company</h2>
        <form action="/companies" method="post">
          <input name="name" placeholder="Company Name" required>
          <input name="ticker" placeholder="Ticker">
          <input name="country" placeholder="Country">
          <input name="commodity" placeholder="Commodity">
          <input name="stage" placeholder="Stage">
          <input name="headquarters" placeholder="Headquarters">
          <input name="website" placeholder="Website">
          <button type="submit">Add Company</button>
        </form>
        
        <h3>Companies</h3>
        <table id="companiesTable">
          <thead>
            <tr><th>ID</th><th>Name</th><th>Ticker</th><th>Country</th><th>Commodity</th></tr>
          </thead>
          <tbody id="companiesBody"></tbody>
        </table>
      </div>

      <!-- Projects Form -->
      <div class="section">
        <h2>Add Project</h2>
        <form action="/projects" method="post">
          <select name="company_id" id="projectCompany" required>
            <option value="">Select Company</option>
          </select>
          <input name="name" placeholder="Project Name" required>
          <input name="latitude" placeholder="Latitude" type="number" step="0.000001">
          <input name="longitude" placeholder="Longitude" type="number" step="0.000001">
          <input name="resource_estimate" placeholder="Resource Estimate">
          <input name="stage" placeholder="Stage">
          <input name="start_date" type="date">
          <input name="status" placeholder="Status">
          <button type="submit">Add Project</button>
        </form>

        <h3>Projects</h3>
        <table id="projectsTable">
          <thead>
            <tr><th>ID</th><th>Company</th><th>Name</th><th>Location</th><th>Resource</th></tr>
          </thead>
          <tbody id="projectsBody"></tbody>
        </table>
      </div>

      <!-- Market Data Form -->
      <div class="section">
        <h2>Add Market Data</h2>
        <form action="/market-data" method="post">
          <select name="company_id" id="marketCompany" required>
            <option value="">Select Company</option>
          </select>
          <input name="date" type="date" required>
          <input name="open_price" placeholder="Open Price" type="number" step="0.01">
          <input name="close_price" placeholder="Close Price" type="number" step="0.01">
          <input name="volume" placeholder="Volume" type="number">
          <input name="market_cap" placeholder="Market Cap" type="number" step="0.01">
          <input name="volatility" placeholder="Volatility" type="number" step="0.0001">
          <button type="submit">Add Market Data</button>
        </form>

        <h3>Latest Market Data</h3>
        <table id="marketTable">
          <thead>
            <tr><th>Company</th><th>Date</th><th>Close Price</th><th>Volume</th><th>Market Cap</th></tr>
          </thead>
          <tbody id="marketBody"></tbody>
        </table>
      </div>

      <!-- Financial Data Form -->
      <div class="section">
        <h2>Add Financial Data</h2>
        <form action="/financials" method="post">
          <select name="company_id" id="financialCompany" required>
            <option value="">Select Company</option>
          </select>
          <input name="date" type="date" required>
          <input name="cash" placeholder="Cash" type="number" step="0.01">
          <input name="debt" placeholder="Debt" type="number" step="0.01">
          <input name="burn_rate" placeholder="Burn Rate" type="number" step="0.01">
          <input name="revenue" placeholder="Revenue" type="number" step="0.01">
          <input name="expenses" placeholder="Expenses" type="number" step="0.01">
          <input name="capex" placeholder="CapEx" type="number" step="0.01">
          <button type="submit">Add Financial Data</button>
        </form>
      </div>

      <script>
        // Load data when page loads
        loadCompanies();
        loadProjects();
        loadMarketData();

        async function loadCompanies() {
          const response = await fetch('/api/companies');
          const companies = await response.json();
          
          // Update table
          document.getElementById('companiesBody').innerHTML = companies.map(c => 
            \`<tr><td>\${c.company_id}</td><td>\${c.name}</td><td>\${c.ticker||''}</td><td>\${c.country||''}</td><td>\${c.commodity||''}</td></tr>\`
          ).join('');
          
          // Update dropdowns
          const options = companies.map(c => \`<option value="\${c.company_id}">\${c.name}</option>\`).join('');
          document.getElementById('projectCompany').innerHTML = '<option value="">Select Company</option>' + options;
          document.getElementById('marketCompany').innerHTML = '<option value="">Select Company</option>' + options;
          document.getElementById('financialCompany').innerHTML = '<option value="">Select Company</option>' + options;
        }

        async function loadProjects() {
          const response = await fetch('/api/projects');
          const projects = await response.json();
          
          document.getElementById('projectsBody').innerHTML = projects.map(p => 
            \`<tr><td>\${p.project_id}</td><td>\${p.company_name||'N/A'}</td><td>\${p.name}</td><td>\${p.latitude && p.longitude ? p.latitude + ', ' + p.longitude : 'N/A'}</td><td>\${p.resource_estimate||'N/A'}</td></tr>\`
          ).join('');
        }

        async function loadMarketData() {
          const response = await fetch('/api/market-data');
          const data = await response.json();
          
          document.getElementById('marketBody').innerHTML = data.map(m => 
            \`<tr><td>\${m.company_name||'N/A'}</td><td>\${m.date||'N/A'}</td><td>\${m.close_price||'N/A'}</td><td>\${m.volume||'N/A'}</td><td>\${m.market_cap||'N/A'}</td></tr>\`
          ).join('');
        }
      </script>
    </body>
    </html>
  `);
});

// API Routes
app.get('/api/companies', async (req, res) => {
  const result = await pool.query('SELECT * FROM companies ORDER BY name');
  res.json(result.rows);
});

app.get('/api/projects', async (req, res) => {
  const result = await pool.query(`
    SELECT p.*, c.name as company_name 
    FROM projects p 
    LEFT JOIN companies c ON p.company_id = c.company_id 
    ORDER BY p.name
  `);
  res.json(result.rows);
});

app.get('/api/market-data', async (req, res) => {
  const result = await pool.query(`
    SELECT m.*, c.name as company_name 
    FROM market_data m 
    LEFT JOIN companies c ON m.company_id = c.company_id 
    ORDER BY m.date DESC
  `);
  res.json(result.rows);
});

// Form submission routes
app.post('/companies', express.urlencoded({extended: true}), async (req, res) => {
  const {name, ticker, country, commodity, stage, headquarters, website} = req.body;
  await pool.query(
    'INSERT INTO companies (name, ticker, country, commodity, stage, headquarters, website) VALUES ($1, $2, $3, $4, $5, $6, $7)', 
    [name, ticker, country, commodity, stage, headquarters, website]
  );
  res.redirect('/');
});

app.post('/projects', express.urlencoded({extended: true}), async (req, res) => {
  const {company_id, name, latitude, longitude, resource_estimate, stage, start_date, status} = req.body;
  await pool.query(
    'INSERT INTO projects (company_id, name, latitude, longitude, resource_estimate, stage, start_date, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', 
    [company_id, name, latitude || null, longitude || null, resource_estimate, stage, start_date || null, status]
  );
  res.redirect('/');
});

app.post('/market-data', express.urlencoded({extended: true}), async (req, res) => {
  const {company_id, date, open_price, close_price, volume, market_cap, volatility} = req.body;
  await pool.query(
    'INSERT INTO market_data (company_id, date, open_price, close_price, volume, market_cap, volatility) VALUES ($1, $2, $3, $4, $5, $6, $7)', 
    [company_id, date, open_price || null, close_price || null, volume || null, market_cap || null, volatility || null]
  );
  res.redirect('/');
});

app.post('/financials', express.urlencoded({extended: true}), async (req, res) => {
  const {company_id, date, cash, debt, burn_rate, revenue, expenses, capex} = req.body;
  await pool.query(
    'INSERT INTO financials (company_id, date, cash, debt, burn_rate, revenue, expenses, capex) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', 
    [company_id, date, cash || null, debt || null, burn_rate || null, revenue || null, expenses || null, capex || null]
  );
  res.redirect('/');
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
  init();
});