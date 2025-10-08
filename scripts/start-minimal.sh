#!/bin/bash

# AI Movie Reaction Editor Start Script (Minimal Version)
echo "🚀 Starting AI Movie Reaction Editor (Minimal Version)..."

# Function to check if a port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        return 0
    else
        return 1
    fi
}

# Check if backend is already running
if check_port 8000; then
    echo "⚠️  Backend already running on port 8000"
else
    echo "🐍 Starting minimal backend server..."
    cd backend
    source venv/bin/activate
    
    # Try to start with minimal version first
    if python main-minimal.py &
    then
        BACKEND_PID=$!
        echo "✅ Minimal backend started (PID: $BACKEND_PID)"
    else
        echo "❌ Failed to start minimal backend"
        exit 1
    fi
    cd ..
fi

# Check if frontend is already running
if check_port 3000; then
    echo "⚠️  Frontend already running on port 3000"
else
    echo "⚛️  Starting frontend server..."
    npm run dev &
    FRONTEND_PID=$!
    echo "✅ Frontend started (PID: $FRONTEND_PID)"
fi

echo ""
echo "🎬 AI Movie Reaction Editor (Minimal) is running!"
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend API: http://localhost:8000"
echo "📚 API Docs: http://localhost:8000/docs"
echo ""
echo "⚠️  Note: This is a minimal version with basic functionality."
echo "   For full AI features, fix the Python dependencies first."
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for interrupt
trap 'echo ""; echo "🛑 Stopping services..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0' INT

# Keep script running
wait
