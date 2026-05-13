# La La Shop - Deployment Guide

## Overview
La La Shop is a production‑ready e‑commerce order management system with Tinder‑style swipe interactions. This guide covers deployment for both backend and frontend.

## Prerequisites
- Node.js 18+ and npm
- MongoDB 6+
- Git
- Cloudinary account (for image upload) - optional

## 1. Backend Deployment

### 1.1 Environment Setup
```bash
cd backend
cp .env.example .env
```
Edit `.env` with your configuration:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/lalashop
JWT_SECRET=your_secure_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 1.2 Install Dependencies
```bash
npm install
```

### 1.3 Start MongoDB
Ensure MongoDB is running locally or use a cloud service (MongoDB Atlas).

### 1.4 Run in Development
```bash
npm run dev
```
Or create a start script in package.json:
```json
"scripts": {
  "start": "node server.js",
  "dev": "nodemon server.js"
}
```

### 1.5 Production Deployment with PM2
```bash
npm install -g pm2
pm2 start server.js --name "lalashop-backend"
pm2 save
pm2 startup
```

### 1.6 Using Docker (Optional)
Create `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```
Build and run:
```bash
docker build -t lalashop-backend .
docker run -p 5000:5000 --env-file .env lalashop-backend
```

## 2. Frontend Deployment

### 2.1 Environment Setup
```bash
cd frontend
```
Create `.env` file:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 2.2 Install Dependencies
```bash
npm install
```

### 2.3 Build for Production
```bash
npm run build
```
The build output will be in `build/` directory.

### 2.4 Serve with Nginx
Install Nginx and configure:
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/lalashop/frontend/build;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 2.5 Deploy to Vercel / Netlify
- Connect your Git repository
- Set build command: `npm run build`
- Set output directory: `build`
- Add environment variable `REACT_APP_API_URL`

## 3. Database Setup

### 3.1 Seed Initial Data (Optional)
Create a script `backend/seed.js` to create admin user:
```javascript
const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

mongoose.connect('mongodb://localhost:27017/lalashop');

async function seed() {
  const admin = new User({
    name: 'Admin',
    email: 'admin@lalashop.com',
    password: 'admin123',
    role: 'admin',
    approvalStatus: 'approved'
  });
  await admin.save();
  console.log('Admin user created');
  process.exit();
}
seed();
```

### 3.2 MongoDB Atlas Cloud
1. Create a cluster on MongoDB Atlas
2. Get connection string
3. Update `MONGODB_URI` in `.env`

## 4. Cloudinary Setup (for Image Upload)

1. Sign up at [cloudinary.com](https://cloudinary.com)
2. Get your Cloud Name, API Key, and API Secret
3. Add to backend `.env` file

## 5. SSL / HTTPS

### 5.1 Using Let's Encrypt with Certbot
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

### 5.2 Update API URL
Change frontend `.env` to use HTTPS:
```env
REACT_APP_API_URL=https://yourdomain.com/api
```

## 6. Monitoring & Logging

### 6.1 PM2 Monitoring
```bash
pm2 monit
pm2 logs
```

### 6.2 Health Check Endpoint
Backend provides `/` endpoint returning API status.

## 7. Scaling Considerations

### 7.1 Database Indexing
Ensure indexes on frequently queried fields:
- User: email, role
- Product: category, approvalStatus, createdAt
- Order: customer, orderStatus

### 7.2 Caching with Redis
Implement Redis for session storage and product caching.

### 7.3 Load Balancing
Use Nginx as load balancer for multiple backend instances.

## 8. Security Checklist

- [ ] Use strong JWT secret
- [ ] Enable CORS only for your frontend domain
- [ ] Validate all API inputs
- [ ] Use HTTPS in production
- [ ] Implement rate limiting
- [ ] Sanitize user‑uploaded images
- [ ] Regular dependency updates

## 9. Troubleshooting

### 9.1 Backend won't start
- Check MongoDB connection
- Verify environment variables
- Check port 5000 is not in use

### 9.2 Frontend can't connect to API
- Verify CORS configuration in backend
- Check API URL in frontend `.env`
- Ensure backend is running

### 9.3 Image upload fails
- Verify Cloudinary credentials
- Check file size limits
- Ensure `multer` and `cloudinary` packages installed

## 10. Quick Start (Development)

```bash
# Clone repository
git clone <repo-url>
cd ECommerce

# Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your values
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm start
```

Access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api
- API Documentation: See `backend/routes/` for endpoints

## Support
For issues, check the GitHub repository or contact the development team.