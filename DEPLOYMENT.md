# Deployment Guide: Shrawan Effects – AI Google Review Generator (ServerByt cPanel + Laravel)

This guide deploys the Review Generator to **`https://shrawaneffects.com/reviews/`** without modifying unrelated Laravel files, routes, or existing projects.

---

## 1. Prerequisites & Security Backup (Do This First)

1. Log in to **ServerByt cPanel** -> **File Manager** (or SSH if enabled).
2. Locate your Laravel project root (commonly `/home/<cpanel-user>/shrawaneffects.com/` or `/home/<cpanel-user>/public_html/` depending on your document root).
3. **Take a backup before editing any file**:
   - In cPanel -> **Backup** (or compress `routes/api.php`, `.env`, and `public/.htaccess` in File Manager as `backup-before-reviews.zip`).
4. Confirm your existing `.env` works and keep a copy offline.

---

## 2. Build the Static Next.js Frontend Locally

On your local machine inside `d:\shrawan\Projects\reviews-gen`:

```powershell
npm.cmd install
npm.cmd run typecheck
npm.cmd run test:api
npm.cmd run build
```

This generates the static export inside `out/` configured for `basePath: '/reviews'` and `trailingSlash: true`.

---

## 3. Upload the Static Frontend to `/reviews/`

1. Find your Laravel **`public/`** directory on the server (the document root where `index.php` and `.htaccess` for `https://shrawaneffects.com` live — e.g. `public_html/` if your Laravel `public` files are directly in `public_html/`, or `<laravel-root>/public/`).
2. Create a new folder named **`reviews`** inside that public document root:
   - e.g. `public/reviews/` (or `public_html/reviews/`).
3. Upload **all contents** of your local `out/` directory into `public/reviews/`:
   - `public/reviews/index.html`
   - `public/reviews/404.html`
   - `public/reviews/_next/...`
4. Optional (recommended): Upload `laravel-module/public_reviews/.htaccess` as `public/reviews/.htaccess` (enable **Show Hidden Files** in cPanel File Manager).
5. **Verify existing `public/.htaccess`**: Standard Laravel `.htaccess` contains:
   ```apache
   RewriteCond %{REQUEST_FILENAME} !-d
   RewriteCond %{REQUEST_FILENAME} !-f
   RewriteRule ^ index.php [L]
   ```
   Because `public/reviews/` is now a real directory with `index.html`, Apache serves `https://shrawaneffects.com/reviews/` directly without hitting Laravel's 404 handler.

---

## 4. Upload the Isolated Laravel API Module (`POST /api/reviews/generate`)

Copy the isolated files from `laravel-module/` into your Laravel project root (none of these overwrite standard Laravel files):

| Source in this repo | Destination in Laravel project |
|---|---|
| `laravel-module/config/review_generator.php` | `config/review_generator.php` |
| `laravel-module/app/Services/ReviewGenerator/ReviewServiceCatalog.php` | `app/Services/ReviewGenerator/ReviewServiceCatalog.php` |
| `laravel-module/app/Services/ReviewGenerator/ReviewGenerationException.php` | `app/Services/ReviewGenerator/ReviewGenerationException.php` |
| `laravel-module/app/Services/ReviewGenerator/OpenAiReviewService.php` | `app/Services/ReviewGenerator/OpenAiReviewService.php` |
| `laravel-module/app/Http/Requests/GenerateReviewRequest.php` | `app/Http/Requests/GenerateReviewRequest.php` |
| `laravel-module/app/Http/Controllers/Api/ReviewGeneratorController.php` | `app/Http/Controllers/Api/ReviewGeneratorController.php` |
| `laravel-module/routes/review_generator_api.php` | `routes/review_generator_api.php` |

### Register the Isolated Route

Open your existing **`routes/api.php`** and append this single line at the bottom:

```php
require __DIR__ . '/review_generator_api.php';
```

> **Laravel 11 / 12 note:** If your Laravel app does not have `routes/api.php` registered in `bootstrap/app.php` yet, check `bootstrap/app.php` inside `withRouting(...)` and ensure `api: __DIR__.'/../routes/api.php'` is present (or run `php artisan install:api`).

### Refresh Laravel Caches (if config/route caching is enabled in production)

If you use `php artisan config:cache` or `route:cache` on ServerByt (via cPanel Terminal or SSH):

```bash
php artisan config:clear
php artisan route:clear
php artisan config:cache
php artisan route:cache
```

---

## 5. Configure Environment Variables (Server-Side Only)

Open your **Laravel `.env`** file on ServerByt (above the public web root, never inside `public/` or `public/reviews/`) and add:

```env
OPENAI_API_KEY=sk-your-newly-generated-key-here
OPENAI_MODEL=gpt-4o-mini
OPENAI_API_BASE_URL=https://api.openai.com/v1
REVIEW_RATE_LIMIT_MAX=10
REVIEW_OPENAI_TIMEOUT=15
```

- **Never** put `OPENAI_API_KEY` into Next.js `NEXT_PUBLIC_*` variables, frontend JS, or GitHub.
- Confirm `.env` is blocked from web access (Laravel keeps `.env` outside `public/`, and cPanel/Apache blocks dotfiles).

---

## 6. Post-Deployment Verification Checklist

1. Visit `https://shrawaneffects.com/` and `https://shrawaneffects.com/blog` — confirm existing Laravel pages work normally.
2. Visit `https://shrawaneffects.com/reviews/` — confirm the Review Generator loads with HTTP 200 and `<title>Google Review Generator | Shrawan Effects</title>`.
3. Verify `https://shrawaneffects.com/reviews` (without trailing slash) redirects cleanly to `/reviews/`.
4. Open DevTools -> **Network** & **Sources**: confirm `OPENAI_API_KEY` does not appear anywhere in HTML/JS bundles.
5. Select a service (e.g. `Laravel Development`) -> click **Generate Review**:
   - Confirm `POST https://shrawaneffects.com/api/reviews/generate` returns HTTP `200` with `X-Robots-Tag: noindex, nofollow`.
6. Click **Edit Review** and type a personal detail -> click **Copy Review** -> confirm `"Review copied!"` appears and paste into a text editor to verify your edited text was copied.
7. Click **Google Review** -> confirm `https://g.page/r/CV43V13d9m7UEBM/review` opens in a new tab.
8. Test on a mobile viewport (375px wide) to verify layout and tap targets.

---

## 7. Rollback Instructions

If anything unexpected happens, roll back cleanly in under 2 minutes:

1. Remove `require __DIR__ . '/review_generator_api.php';` from `routes/api.php` (or restore `routes/api.php` from `backup-before-reviews.zip`).
2. Delete the `public/reviews/` folder.
3. Optionally delete the 7 uploaded isolated files listed in Section 4 and remove the `OPENAI_*` lines from `.env`.
4. Run `php artisan route:clear && php artisan config:clear` (if Laravel caching was active).
