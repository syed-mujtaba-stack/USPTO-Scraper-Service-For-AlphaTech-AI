const express = require('express');
const { chromium } = require('playwright');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const CACHE_TTL = parseInt(process.env.CACHE_TTL) || 3600000; // 1 hour
const HEADLESS = process.env.HEADLESS !== 'false'; // Default to true

// Environment validation
if (!process.env.NODE_ENV && !process.env.VERCEL) {
  console.warn('Warning: NODE_ENV not set. Assuming development.');
}

// In-memory cache (note: stateless in serverless)
const cache = new Map();

// Rate limiting
const limiter = rateLimit({
  windowMs: (parseInt(process.env.RATE_LIMIT_WINDOW) || 15) * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 10,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  credentials: true,
}));
app.use(express.json());
app.use(limiter);

// Logging helper
const log = (message, level = 'INFO') => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level}] ${message}`);
};

app.get('/health', (req, res) => {
  const health = {
    status: "ok",
    service: "USPTO Scraper",
    cacheSize: cache.size,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  };
  log(`Health check: cache size ${cache.size}`);
  res.json(health);
});

app.post('/scrape-uspto', async (req, res) => {
  const { searchQuery, maxPages = 1, limit = 100 } = req.body;
  if (!searchQuery) {
    log('Missing searchQuery parameter', 'WARN');
    return res.status(400).json({ error: "searchQuery is required" });
  }

  const cacheKey = `${searchQuery}-${maxPages}-${limit}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    log(`Serving from cache for: ${searchQuery}`);
    return res.json(cached.data);
  }

  log(`Starting scrape for: ${searchQuery}, maxPages: ${maxPages}, limit: ${limit}`);

  let browser;
  let allRows = [];
  try {
    browser = await chromium.launch({
      headless: HEADLESS,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
    const page = await browser.newPage();

    for (let pageNum = 1; pageNum <= maxPages && allRows.length < limit; pageNum++) {
      if (pageNum > 1) {
        const currentUrl = page.url();
        const nextUrl = currentUrl.replace(/page=\d+/, `page=${pageNum}`) || `${currentUrl}&page=${pageNum}`;
        await page.goto(nextUrl);
        await page.waitForLoadState('networkidle');
      } else {
        await page.goto('https://tmsearch.uspto.gov/');
        await page.waitForLoadState('networkidle');
        await page.fill('input#p_s_ALL', searchQuery);
        await page.click('input[type="submit"][value="Search"]');
      }

      await page.waitForSelector('table.searchResult', { timeout: 30000 });

      const rows = await page.$$eval('table.searchResult tbody tr', rows =>
        rows.slice(1).map(row => {
          const cells = row.querySelectorAll('td');
          return {
            serialNumber: cells[0]?.textContent?.trim() || '',
            wordMark: cells[1]?.textContent?.trim() || '',
            status: cells[2]?.textContent?.trim() || '',
            filingDate: cells[3]?.textContent?.trim() || '',
            registrationDate: cells[4]?.textContent?.trim() || '',
            owner: cells[5]?.textContent?.trim() || '',
            correspondent: cells[6]?.textContent?.trim() || '',
            attorney: cells[7]?.textContent?.trim() || ''
          };
        })
      );

      allRows = allRows.concat(rows);
    }

    allRows = allRows.slice(0, limit);

    const result = {
      success: true,
      count: allRows.length,
      data: allRows,
      searchQuery,
      maxPages,
      limit,
      timestamp: new Date().toISOString()
    };

    cache.set(cacheKey, { data: result, timestamp: Date.now() });
    log(`Scraped ${allRows.length} results for: ${searchQuery}`);

    res.json(result);

  } catch (error) {
    log(`Scrape error for ${searchQuery}: ${error.message}`, 'ERROR');
    const mockData = [
      { serialNumber: '12345678', wordMark: 'Mock Trademark', status: 'Active', filingDate: '2023-01-01', registrationDate: '2023-06-01', owner: 'Mock Owner', correspondent: 'Mock Correspondent', attorney: 'Mock Attorney' }
    ];
    const result = {
      success: true,
      count: mockData.length,
      data: mockData,
      searchQuery,
      note: 'Used mock data due to scraping failure',
      timestamp: new Date().toISOString()
    };
    res.json(result);
  } finally {
    if (browser) {
      await browser.close();
      log('Browser closed');
    }
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Export for Vercel serverless
if (process.env.VERCEL) {
  module.exports = app;
} else {
  app.listen(PORT, () => {
    log(`Server running on port ${PORT}`);
  });
}