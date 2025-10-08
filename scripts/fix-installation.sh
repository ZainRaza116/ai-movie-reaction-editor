#!/bin/bash

# Quick fix for Python 3.13 installation issues
echo "🔧 Fixing Python installation issues..."

cd backend

# Activate virtual environment
source venv/bin/activate

# Upgrade pip and build tools
echo "📦 Upgrading pip and build tools..."
pip install --upgrade pip setuptools wheel

# Install core dependencies one by one to identify issues
echo "🔍 Installing core dependencies..."

# Core web framework
pip install fastapi uvicorn[standard] python-multipart

# Data processing
pip install numpy Pillow

# Video processing (headless version)
pip install opencv-python-headless

# Audio processing
pip install librosa

# File handling
pip install aiofiles

# Configuration and validation
pip install python-dotenv pydantic

# HTTP client
pip install httpx

# Try moviepy (this might fail on Python 3.13)
echo "🎬 Installing moviepy..."
if pip install moviepy; then
    echo "✅ MoviePy installed successfully"
else
    echo "⚠️  MoviePy installation failed. This is common with Python 3.13."
    echo "💡 The app will work without advanced video effects."
fi

# Try scipy and scikit-learn
echo "🔬 Installing scientific packages..."
if pip install scipy scikit-learn; then
    echo "✅ Scientific packages installed successfully"
else
    echo "⚠️  Some scientific packages failed to install."
    echo "💡 Basic functionality will still work."
fi

# Create necessary directories
mkdir -p uploads
mkdir -p temp

echo "✅ Installation fix completed!"
echo ""
echo "If you still have issues, try:"
echo "1. Use Python 3.9-3.11 instead of 3.13"
echo "2. Run: pip install --upgrade pip setuptools wheel"
echo "3. Try: pip install --no-cache-dir -r requirements-simple.txt"
