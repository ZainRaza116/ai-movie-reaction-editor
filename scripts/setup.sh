#!/bin/bash

# AI Movie Reaction Editor Setup Script
echo "🎬 Setting up AI Movie Reaction Editor..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if Python is installed and get version
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.9+ first."
    exit 1
fi

# Check Python version
PYTHON_VERSION=$(python3 -c 'import sys; print(".".join(map(str, sys.version_info[:2])))')
PYTHON_MAJOR=$(echo $PYTHON_VERSION | cut -d. -f1)
PYTHON_MINOR=$(echo $PYTHON_VERSION | cut -d. -f2)

echo "🐍 Python version: $PYTHON_VERSION"

if [ "$PYTHON_MAJOR" -lt 3 ] || ([ "$PYTHON_MAJOR" -eq 3 ] && [ "$PYTHON_MINOR" -lt 9 ]); then
    echo "❌ Python 3.9+ is required. Current version: $PYTHON_VERSION"
    exit 1
fi

if [ "$PYTHON_MAJOR" -eq 3 ] && [ "$PYTHON_MINOR" -gt 11 ]; then
    echo "⚠️  Python $PYTHON_VERSION detected. Some packages may have compatibility issues."
    echo "💡 Consider using Python 3.9-3.11 for best compatibility."
fi

# Check if FFmpeg is installed
if ! command -v ffmpeg &> /dev/null; then
    echo "⚠️  FFmpeg is not installed. Installing..."
    
    # Detect OS and install FFmpeg
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        if command -v brew &> /dev/null; then
            brew install ffmpeg
        else
            echo "❌ Homebrew not found. Please install FFmpeg manually."
            exit 1
        fi
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        sudo apt update && sudo apt install -y ffmpeg
    else
        echo "❌ Unsupported OS. Please install FFmpeg manually."
        exit 1
    fi
fi

echo "✅ Prerequisites check passed!"

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
npm install

# Setup backend
echo "🐍 Setting up backend..."
cd backend

# Create virtual environment
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Upgrade pip and install build tools first
echo "🔧 Upgrading pip and build tools..."
pip install --upgrade pip setuptools wheel

# Try installing with simplified requirements first
echo "📦 Installing Python dependencies..."
if pip install -r requirements-simple.txt; then
    echo "✅ Dependencies installed successfully with simplified requirements"
else
    echo "⚠️  Simplified requirements failed, trying original requirements..."
    if pip install -r requirements.txt; then
        echo "✅ Dependencies installed successfully with original requirements"
    else
        echo "❌ Failed to install dependencies. Please check Python version compatibility."
        echo "💡 Try using Python 3.9-3.11 for better compatibility"
        exit 1
    fi
fi

# Create necessary directories
mkdir -p uploads
mkdir -p temp

cd ..

echo "🎉 Setup complete!"
echo ""
echo "To start the application:"
echo "1. Start the backend: cd backend && source venv/bin/activate && uvicorn main:app --reload --host 0.0.0.0 --port 8001"
echo "2. Start the frontend: npm run dev"
echo ""
echo "Then open http://localhost:3000 in your browser."


