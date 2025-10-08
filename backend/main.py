from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
import uvicorn
import os
import uuid
import asyncio
from typing import List, Optional
import aiofiles
from pathlib import Path
import json
from datetime import datetime

from models import VideoProcessingJob, ProcessingStatus, VideoSegment
from video_processor import VideoProcessor
from ai_analyzer import AIAnalyzer

app = FastAPI(title="AI Movie Reaction Editor API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global instances
video_processor = VideoProcessor()
ai_analyzer = AIAnalyzer()

# In-memory storage for jobs (in production, use Redis or database)
processing_jobs: dict[str, VideoProcessingJob] = {}

@app.get("/")
async def root():
    return {"message": "AI Movie Reaction Editor API"}

@app.post("/upload")
async def upload_video(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """Upload video file with chunked support"""
    if not file.filename.endswith('.mp4'):
        raise HTTPException(status_code=400, detail="Only MP4 files are supported")
    
    job_id = str(uuid.uuid4())
    upload_dir = Path(f"uploads/{job_id}")
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    # Save uploaded file
    file_path = upload_dir / file.filename
    async with aiofiles.open(file_path, 'wb') as f:
        content = await file.read()
        await f.write(content)
    
    # Create processing job
    job = VideoProcessingJob(
        id=job_id,
        filename=file.filename,
        file_path=str(file_path),
        status=ProcessingStatus.UPLOADED,
        created_at=datetime.now()
    )
    processing_jobs[job_id] = job
    
    # Start processing in background
    background_tasks.add_task(process_video, job_id)
    
    return {
        "job_id": job_id,
        "status": job.status.value,
        "message": "Video uploaded successfully, processing started"
    }

@app.get("/job/{job_id}/status")
async def get_job_status(job_id: str):
    """Get processing status of a job"""
    if job_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = processing_jobs[job_id]
    return {
        "job_id": job_id,
        "status": job.status.value,
        "progress": job.progress,
        "eta_minutes": job.eta_minutes,
        "segments": [segment.dict() for segment in job.segments] if job.segments else [],
        "error": job.error_message
    }

@app.get("/job/{job_id}/preview")
async def get_preview(job_id: str):
    """Get preview of processed segments"""
    if job_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = processing_jobs[job_id]
    if job.status != ProcessingStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Job not completed yet")
    
    preview_path = Path(f"uploads/{job_id}/preview.mp4")
    if not preview_path.exists():
        raise HTTPException(status_code=404, detail="Preview not found")
    
    return FileResponse(preview_path, media_type="video/mp4")

@app.post("/job/{job_id}/export")
async def export_video(
    job_id: str,
    background_tasks: BackgroundTasks,
    settings: dict = None
):
    """Export final video with custom settings"""
    if job_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = processing_jobs[job_id]
    if job.status != ProcessingStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Job not completed yet")
    
    # Start export in background
    background_tasks.add_task(export_final_video, job_id, settings or {})
    
    return {
        "job_id": job_id,
        "status": "exporting",
        "message": "Export started"
    }

@app.get("/job/{job_id}/download")
async def download_video(job_id: str):
    """Download final exported video"""
    if job_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = processing_jobs[job_id]
    export_path = Path(f"uploads/{job_id}/final_export.mp4")
    
    if not export_path.exists():
        raise HTTPException(status_code=404, detail="Export not ready")
    
    return FileResponse(
        export_path,
        media_type="video/mp4",
        filename=f"reaction_edit_{job.filename}"
    )

async def process_video(job_id: str):
    """Background task to process video"""
    job = processing_jobs[job_id]
    
    try:
        job.status = ProcessingStatus.PROCESSING
        job.progress = 0
        
        # Step 1: Analyze video with AI
        job.progress = 10
        analysis = await ai_analyzer.analyze_video(job.file_path)
        
        # Step 2: Generate ABAB segments
        job.progress = 30
        segments = await video_processor.generate_abab_segments(
            job.file_path, 
            analysis
        )
        job.segments = segments
        
        # Step 3: Create preview
        job.progress = 70
        preview_path = await video_processor.create_preview(
            job.file_path, 
            segments,
            f"uploads/{job_id}/preview.mp4"
        )
        
        job.progress = 100
        job.status = ProcessingStatus.COMPLETED
        
    except Exception as e:
        job.status = ProcessingStatus.ERROR
        job.error_message = str(e)

async def export_final_video(job_id: str, settings: dict):
    """Background task to export final video"""
    job = processing_jobs[job_id]
    
    try:
        job.status = ProcessingStatus.EXPORTING
        job.progress = 0
        
        export_path = await video_processor.export_final_video(
            job.file_path,
            job.segments,
            f"uploads/{job_id}/final_export.mp4",
            settings
        )
        
        job.progress = 100
        job.status = ProcessingStatus.EXPORTED
        
    except Exception as e:
        job.status = ProcessingStatus.ERROR
        job.error_message = str(e)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)


