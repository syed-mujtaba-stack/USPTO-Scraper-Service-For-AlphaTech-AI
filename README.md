# USPTO Scraper Service For AlphaTech AI

A powerful Node.js + Express.js microservice that uses Playwright to scrape trademark search results from the USPTO website.

## Features

- Health check endpoint with cache status
- Advanced trademark search scraping with pagination and limits
- In-memory caching for performance (TTL configurable)
- Rate limiting to prevent abuse
- Comprehensive data extraction (8+ fields per record)
- Robust error handling with mock data fallback
- Headless browser mode for production
- Graceful shutdown support
- Docker support

## Installation

1. Clone the repository
2. Run `npm install`
3. Install Playwright browsers: `npx playwright install chromium`

## Usage

### Start the server

```bash
npm start
```

### Endpoints

- **GET /health**
  - Returns: `{ "status": "ok", "service": "USPTO Scraper", "cacheSize": 0 }`

- **POST /scrape-uspto**
  - Body: `{ "searchQuery": "Nike", "maxPages": 1, "limit": 100 }`
  - Returns: JSON with scraped trademark data including serial number, word mark, status, filing date, registration date, owner, correspondent, attorney

### Request Parameters

- `searchQuery` (required): The trademark search term
- `maxPages` (optional): Maximum number of result pages to scrape (default: 1)
- `limit` (optional): Maximum number of results to return (default: 100)

### Response Fields

Each trademark record includes:
- `serialNumber`
- `wordMark`
- `status`
- `filingDate`
- `registrationDate`
- `owner`
- `correspondent`
- `attorney`

### Example Requests

Basic search:
```bash
curl -X POST http://localhost:3000/scrape-uspto \
  -H "Content-Type: application/json" \
  -d '{"searchQuery": "Nike"}'
```

Advanced search with pagination:
```bash
curl -X POST http://localhost:3000/scrape-uspto \
  -H "Content-Type: application/json" \
  -d '{"searchQuery": "Apple", "maxPages": 3, "limit": 50}'
```

## Deployment to Render.com

1. Create a new Web Service on [Render.com](https://render.com)
2. Connect your GitHub repository
3. Set the following:
   - **Build Command**: `npm install && npx playwright install chromium --with-deps`
   - **Start Command**: `npm start`
4. Add environment variable `PORT` if needed (default 3000)
5. Deploy

## Docker

Build and run with Docker:

```bash
docker build -t uspto-scraper .
docker run -p 3000:3000 uspto-scraper
```

## Testing

Use the curl command above to test the scraping endpoint.

## Configuration

Configure via `.env` file:
- `PORT`: Server port (default: 3000)
- `CACHE_TTL`: Cache time-to-live in ms (default: 3600000)
- `RATE_LIMIT_WINDOW`: Rate limit window in minutes (default: 15)
- `RATE_LIMIT_MAX`: Max requests per window (default: 10)
- `HEADLESS`: Run browser in headless mode (default: true)

## Performance & Security

- **Caching**: Results are cached for 1 hour to reduce load on USPTO servers
- **Rate Limiting**: 10 requests per 15 minutes per IP to prevent abuse
- **Headless Mode**: Runs in headless for better performance in production
- **Error Handling**: Graceful fallbacks and comprehensive logging
