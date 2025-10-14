# Troubleshooting Guide

## Python 3.13 Installation Issues

If you're encountering installation errors with Python 3.13, here are several solutions:

### Quick Fix (Recommended)

Run the fix script:
```bash
./scripts/fix-installation.sh
```

### Alternative Solutions

#### Option 1: Use Python 3.9-3.11 (Best Compatibility)
```bash
# Install Python 3.11 using pyenv
brew install pyenv
pyenv install 3.11.7
pyenv local 3.11.7

# Recreate virtual environment
cd backend
rm -rf venv
python3.11 -m venv venv
source venv/bin/activate
pip install --upgrade pip setuptools wheel
pip install -r requirements-simple.txt
```

#### Option 2: Use Minimal Version
```bash
# Start with minimal functionality
./scripts/start-minimal.sh
```

#### Option 3: Manual Installation
```bash
cd backend
source venv/bin/activate

# Install core packages one by one
pip install --upgrade pip setuptools wheel
pip install fastapi uvicorn[standard] python-multipart
pip install numpy Pillow
pip install opencv-python-headless
pip install aiofiles python-dotenv pydantic httpx

# Skip problematic packages for now
# pip install moviepy librosa scipy scikit-learn
```

## Common Issues and Solutions

### 1. "Cannot import 'setuptools.build_meta'"
**Cause**: Python 3.13 compatibility issues with some packages
**Solution**: 
```bash
pip install --upgrade pip setuptools wheel
# Or use Python 3.9-3.11
```

### 2. "No module named 'cv2'"
**Cause**: OpenCV installation failed
**Solution**:
```bash
pip install opencv-python-headless
# Or try: pip install opencv-python
```

### 3. "MoviePy installation failed"
**Cause**: MoviePy has compatibility issues with Python 3.13
**Solution**: Use minimal version or Python 3.9-3.11

### 4. "FFmpeg not found"
**Cause**: FFmpeg not installed
**Solution**:
```bash
# macOS
brew install ffmpeg

# Ubuntu/Debian
sudo apt update && sudo apt install ffmpeg

# Windows: Download from https://ffmpeg.org/download.html
```

### 5. "Port already in use"
**Cause**: Another service using port 3000 or 8001
**Solution**:
```bash
# Kill processes on ports
lsof -ti:3000 | xargs kill -9
lsof -ti:8001 | xargs kill -9

# Or use different ports
npm run dev -- -p 3001
uvicorn main:app --port 8001
```

### 6. "ModuleNotFoundError"
**Cause**: Virtual environment not activated
**Solution**:
```bash
cd backend
source venv/bin/activate
# Make sure you see (venv) in your prompt
```

## Feature Limitations by Version

### Full Version (All Dependencies)
- ✅ Complete AI analysis (scene detection, speech detection, face detection)
- ✅ Advanced video processing with effects
- ✅ Professional timeline editing
- ✅ High-quality export with custom settings

### Minimal Version (Basic Dependencies)
- ✅ File upload and basic processing
- ✅ Simple ABAB segment generation
- ✅ Basic timeline interface
- ✅ File download
- ❌ AI-powered analysis
- ❌ Advanced video effects
- ❌ Custom export settings

## Performance Optimization

### For Large Files (2-3 hours)
1. **Use SSD storage** for faster processing
2. **Close other applications** during processing
3. **Ensure stable internet** for uploads
4. **Monitor system resources** (RAM, CPU)

### Memory Management
```bash
# Monitor memory usage
htop
# Or on macOS
top -o MEM
```

### Processing Time Estimates
- 1-hour video: ~10-15 minutes
- 2-hour video: ~20-30 minutes
- 3-hour video: ~30-45 minutes

## Getting Help

### Check System Requirements
- **Python**: 3.9-3.11 (recommended), 3.13 (limited support)
- **Node.js**: 18+
- **RAM**: 8GB+ for large files
- **Storage**: SSD recommended
- **FFmpeg**: Required for video processing

### Debug Information
```bash
# Check Python version
python3 --version

# Check Node.js version
node --version

# Check FFmpeg
ffmpeg -version

# Check available ports
lsof -i :3000
lsof -i :8001
```

### Log Files
- Backend logs: Check terminal output
- Frontend logs: Check browser console (F12)
- System logs: Check system activity monitor

## Still Having Issues?

1. **Try the minimal version first**: `./scripts/start-minimal.sh`
2. **Use Python 3.9-3.11**: Most compatible with all packages
3. **Check system resources**: Ensure sufficient RAM and storage
4. **Update dependencies**: `pip install --upgrade pip setuptools wheel`
5. **Clean installation**: Remove `venv` and reinstall

### Contact Information
- Check the main README.md for detailed setup instructions
- Review the TESTING.md for performance benchmarks
- Open an issue if problems persist

---

**Remember**: The minimal version provides basic functionality and can be upgraded to full features once dependencies are resolved.
