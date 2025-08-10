#!/bin/bash

# DueSoon Production Deployment Script

echo "🚀 DueSoon Production Deployment"
echo "================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js 18+ and try again."
    exit 1
fi

print_status "Node.js $(node --version) found"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    print_error "npm is not installed. Please install npm and try again."
    exit 1
fi

print_status "npm $(npm --version) found"

# Check if Netlify CLI is installed
if ! command -v netlify &> /dev/null; then
    print_warning "Netlify CLI not found. Installing..."
    npm install -g netlify-cli
fi

print_status "Netlify CLI found"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."

# Root dependencies
print_status "Installing root dependencies..."
npm install

# Web dependencies
print_status "Installing web dependencies..."
cd web && npm install && cd ..

# Check for environment file
echo ""
echo "🔧 Checking configuration..."

if [ ! -f ".env.example" ]; then
    print_error ".env.example not found. Please ensure you're in the correct directory."
    exit 1
fi

print_status "Environment template found"

# Build the project
echo ""
echo "🏗️  Building project..."

cd web
npm run build
cd ..

print_status "Build completed"

# Check for Netlify configuration
if [ ! -f "netlify.toml" ]; then
    print_warning "netlify.toml not found. Creating basic configuration..."
    cat > netlify.toml << EOF
[build]
  publish = "web/dist"
  functions = "netlify/functions"

[build.environment]
  NODE_VERSION = "18"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
EOF
    print_status "netlify.toml created"
fi

# Environment variables reminder
echo ""
echo "🔑 Environment Variables Reminder"
echo "==================================="
print_warning "Make sure to set these in Netlify site settings:"
echo ""
echo "DATABASE_URL=postgresql://..."
echo "SAKAI_KMS_KEY=<base64-key>"
echo "VAPID_PUBLIC_KEY=<vapid-public>"
echo "VAPID_PRIVATE_KEY=<vapid-private>"
echo "VAPID_SUBJECT=mailto:your-email@example.com"
echo "SCRAPER_USER_AGENT=SakaiNotifyBot/0.1"
echo ""

# Generate secrets if requested
read -p "🔐 Generate new VAPID keys and encryption key? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "🔑 Generated Secrets"
    echo "==================="
    
    echo "VAPID Keys:"
    npx web-push generate-vapid-keys
    
    echo ""
    echo "AES Encryption Key:"
    node -e "console.log('SAKAI_KMS_KEY=' + require('crypto').randomBytes(32).toString('base64'))"
    echo ""
fi

# Deploy option
read -p "🚀 Deploy to Netlify now? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "🌐 Deploying to Netlify..."
    
    # Login check
    if ! netlify status > /dev/null 2>&1; then
        print_warning "Not logged into Netlify. Please login..."
        netlify login
    fi
    
    # Deploy
    netlify deploy --prod
    
    if [ $? -eq 0 ]; then
        print_status "Deployment successful!"
        echo ""
        echo "🎉 DueSoon has been deployed!"
        echo "👉 Don't forget to:"
        echo "   1. Set environment variables in Netlify dashboard"
        echo "   2. Run the SQL schema in your Supabase database"
        echo "   3. Test the onboarding flow"
        echo "   4. Update Sakai scraper selectors if needed"
    else
        print_error "Deployment failed. Check the logs above."
        exit 1
    fi
else
    echo ""
    print_status "Project built and ready for deployment"
    echo "👉 To deploy manually:"
    echo "   netlify deploy --prod"
fi

echo ""
print_status "Deployment script completed!"
echo "📚 Check PRODUCTION_README.md for next steps"

