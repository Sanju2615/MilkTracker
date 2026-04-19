# Human Milk Tracker - Production Deployment Guide

## Quick Start

1. Upload ALL files from the `dist` folder to your web server
2. Ensure your server is configured to serve Single Page Applications (SPA)
3. Access the application via your domain

## Files to Upload

```
dist/
├── index.html          ← Main entry point (REQUIRED)
├── kch-logo.svg        ← Favicon (REQUIRED)
├── .htaccess           ← Apache config (if using Apache)
├── nginx.conf          ← Nginx config reference
├── web.config          ← IIS config (if using IIS)
└── assets/
    ├── index-xxx.js    ← JavaScript bundle (REQUIRED)
    ├── index-xxx.css   ← CSS bundle (REQUIRED)
    └── index-xxx.js.map ← Source map (optional)
```

## Server Configuration

### Apache (.htaccess included)

The `.htaccess` file is included. Make sure:
- `mod_rewrite` is enabled
- `.htaccess` files are allowed (AllowOverride All)

```bash
# Enable mod_rewrite
sudo a2enmod rewrite
sudo service apache2 restart
```

### Nginx

Use the provided `nginx.conf` or add this to your server block:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        try_files $uri =404;
    }
}
```

### IIS (Windows Server)

1. Install URL Rewrite Module
2. Use the provided `web.config` file
3. Ensure static file handlers are configured

### Shared Hosting (cPanel, Plesk, etc.)

1. Upload all files to the `public_html` folder
2. The `.htaccess` file should work automatically
3. If you get 404 errors, contact your host to enable `mod_rewrite`

## Troubleshooting

### Blank Screen / Assets Not Loading

1. **Check browser console (F12)** for 404 errors
2. **Verify file paths** - Assets should be in `/assets/` folder
3. **Check MIME types** - Server must serve `.js` as `application/javascript`

### 404 on Refresh

Your server needs SPA fallback configuration. Ensure:
- All requests fallback to `index.html`
- Static files are served directly

### CORS Errors

Add to your server config:
```
Access-Control-Allow-Origin: *
```

## Demo Credentials

| Username | Password | Role |
|----------|----------|------|
| jmartinez | password123 | System Administrator |
| sjohnson | password123 | Nurse Manager |
| mchen | password123 | Nurse |
| dwilliams | password123 | Physician |

## Support

For issues, check:
1. Browser console for errors
2. Network tab for failed requests
3. Server logs for 404/500 errors
