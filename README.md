# AI Movie Reaction Editor

A professional AI-powered movie reaction editor that automatically creates ABAB pattern edits from OBS-recorded videos. Features intelligent scene detection, speech analysis, and automated video processing for 2-3 hour long videos.

## Features

- **Large File Support**: Handles 2-10GB MP4 files (2-3 hours) without crashing
- **ABAB Auto-Editing**: Automatically creates Movie → Webcam → Movie → Webcam pattern
- **AI-Powered Analysis**: 
  - Scene change detection for natural movie segments
  - Speech detection for optimal reaction timing
  - Face detection for webcam focus
- **Professional Timeline**: Premiere-style interface with real-time segment visualization
- **Advanced Effects**:
  - Webcam overlay on movie segments
  - Background blur and zoom on reaction segments
  - Customizable segment durations and effects
- **High-Quality Export**: 1080p MP4 (H.264/AAC) with one-click download
- **Chunked Uploads**: Resumable uploads for large files
- **Real-time Progress**: Live progress tracking with ETA estimates

## Tech Stack

### Frontend
- **Next.js 14** with TypeScript
- **Tailwind CSS** for styling
- **Zustand** for state management
- **React Dropzone** for file uploads
- **Framer Motion** for animations

### Backend
- **FastAPI** with Python
- **OpenCV** for video processing
- **MoviePy** for video editing
- **Librosa** for audio analysis
- **Transformers** for AI models

## Installation

### Prerequisites
- Node.js 18+ 
- Python 3.9+
- FFmpeg (for video processing)

### Frontend Setup
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI server
uvicorn main:app --reload --host 0.0.0.0 --port 8001
```

### FFmpeg Installation
```bash
# macOS
brew install ffmpeg

# Ubuntu/Debian
sudo apt update
sudo apt install ffmpeg

# Windows
# Download from https://ffmpeg.org/download.html
```

## Usage

1. **Upload Video**: Drag and drop your OBS-recorded MP4 file
2. **AI Processing**: Wait for automatic scene and speech analysis
3. **Edit Timeline**: Review and adjust ABAB segments in the timeline
4. **Customize Effects**: Adjust blur, zoom, and overlay settings
5. **Export**: Configure quality settings and download final video

## API Endpoints

### Upload
- `POST /upload` - Upload video file with chunked support
- `GET /job/{job_id}/status` - Get processing status
- `GET /job/{job_id}/preview` - Get preview video
- `POST /job/{job_id}/export` - Start export process
- `GET /job/{job_id}/download` - Download final video

## Configuration

### Environment Variables
Create `.env.local` in the root directory:
```
NEXT_PUBLIC_API_URL=http://localhost:8001
```

### Backend Configuration
The backend automatically creates necessary directories:
- `uploads/` - For uploaded videos
- `temp/` - For temporary processing files

## Performance Optimization

- **Chunked Processing**: Large videos are processed in chunks
- **Background Tasks**: All heavy processing runs asynchronously
- **Memory Management**: Efficient video loading and cleanup
- **Progress Tracking**: Real-time updates with ETA calculations

## File Structure

```
project/
├── app/                    # Next.js app directory
│   ├── components/         # React components
│   ├── lib/               # API utilities
│   ├── store/             # Zustand state management
│   └── types/             # TypeScript definitions
├── backend/               # FastAPI backend
│   ├── main.py           # FastAPI application
│   ├── models.py         # Pydantic models
│   ├── ai_analyzer.py    # AI analysis functions
│   └── video_processor.py # Video processing pipeline
└── public/               # Static assets
```

## Troubleshooting

### Common Issues

1. **Upload Fails**: Check file size (max 10GB) and format (MP4 only)
2. **Processing Stuck**: Restart backend server and retry upload
3. **Export Fails**: Ensure FFmpeg is installed and accessible
4. **Memory Issues**: Process shorter videos or increase system RAM

### Performance Tips

- Use SSD storage for faster video processing
- Close other applications during processing
- Ensure stable internet connection for uploads
- Monitor system resources during export

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Check the troubleshooting section
- Review the API documentation
- Open an issue on GitHub

---

Built with ❤️ for content creators who want professional-quality reaction videos.


