# USPTO Scraper Service For AlphaTech AI

A production-ready Node.js + Express.js microservice that uses Playwright to scrape trademark search results from the USPTO website. Optimized for Vercel deployment.

## Features

- Health check endpoint with cache status and environment info
- Advanced trademark search scraping with pagination and limits
- In-memory caching for performance (TTL configurable)
- Rate limiting to prevent abuse
- Comprehensive data extraction (8+ fields per record)
- Robust error handling with mock data fallback
- Headless browser mode for production
- CORS support for web applications
- Timestamped logging for monitoring
- Graceful shutdown support
- Docker support
- **Vercel Serverless Ready**

## Installation

1. Clone the repository
2. Run `npm install`
3. Install Playwright browsers: `npx playwright install chromium`

## Configuration

Configure via `.env` file or Vercel environment variables:
- `PORT`: Server port (default: 3000, auto-set by Vercel)
- `CACHE_TTL`: Cache time-to-live in ms (default: 1800000 for Vercel)
- `RATE_LIMIT_WINDOW`: Rate limit window in minutes (default: 10)
- `RATE_LIMIT_MAX`: Max requests per window (default: 5)
- `HEADLESS`: Run browser in headless mode (default: true)
- `ALLOWED_ORIGINS`: Comma-separated allowed CORS origins (default: *)

## Usage

### Start the server locally

```bash
npm start
```

### Endpoints

- **GET /health**
  - Returns: `{ "status": "ok", "service": "USPTO Scraper", "cacheSize": 0, "timestamp": "...", "environment": "production" }`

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
curl -X POST https://your-vercel-app.vercel.app/scrape-uspto \
  -H "Content-Type: application/json" \
  -d '{"searchQuery": "Nike"}'
```

Advanced search with pagination:
```bash
curl -X POST https://your-vercel-app.vercel.app/scrape-uspto \
  -H "Content-Type: application/json" \
  -d '{"searchQuery": "Apple", "maxPages": 3, "limit": 50}'
```

## Deployment to Vercel

1. **Connect Repository**: Link your GitHub repository to Vercel
2. **Environment Variables**: Set the following in Vercel dashboard:
   - `CACHE_TTL`: 1800000
   - `RATE_LIMIT_WINDOW`: 10
   - `RATE_LIMIT_MAX`: 5
   - `HEADLESS`: true
   - `ALLOWED_ORIGINS`: https://your-frontend-domain.vercel.app (optional)
3. **Build Settings**: Vercel will auto-detect Node.js and use `vercel.json`
4. **Deploy**: Push to main branch or deploy manually

### Vercel-specific Notes

- **Serverless Functions**: Each request runs in isolation (cache is per-function)
- **Timeout**: 30 seconds max per request (configured in vercel.json)
- **Cold Starts**: First request may be slower due to Playwright initialization
- **Memory**: Monitor usage; scraping can be memory-intensive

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

## Performance & Security

- **Caching**: Results cached for 30 minutes in production to reduce USPTO load
- **Rate Limiting**: 5 requests per 10 minutes per IP to prevent abuse
- **Headless Mode**: Optimized for production deployment
- **CORS**: Configurable origin restrictions
- **Logging**: Structured logs with timestamps for monitoring
- **Error Handling**: Graceful fallbacks with comprehensive error reporting
