from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import uvicorn
import os
import uuid
import asyncio
from typing import List, Optional
import aiofiles
from pathlib import Path
import json
from datetime import datetime

# Minimal models without complex dependencies
from pydantic import BaseModel
from enum import Enum

class ProcessingStatus(str, Enum):
    UPLOADED = "uploaded"
    PROCESSING = "processing"
    COMPLETED = "completed"
    EXPORTING = "exporting"
    EXPORTED = "exported"
    ERROR = "error"

class SegmentType(str, Enum):
    MOVIE = "movie"
    REACTION = "reaction"

class VideoSegment(BaseModel):
    id: str
    type: SegmentType
    start_time: float
    end_time: float
    duration: float
    webcam_overlay: bool = False
    blur_strength: float = 0.0
    zoom_factor: float = 1.0

class VideoProcessingJob(BaseModel):
    id: str
    filename: str
    file_path: str
    status: ProcessingStatus
    progress: float = 0.0
    eta_minutes: Optional[float] = None
    segments: Optional[List[VideoSegment]] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

app = FastAPI(title="AI Movie Reaction Editor API (Minimal)", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for jobs
processing_jobs: dict[str, VideoProcessingJob] = {}

@app.get("/")
async def root():
    return {"message": "AI Movie Reaction Editor API (Minimal Version)", "status": "running"}

@app.post("/upload")
async def upload_video(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """Upload video file with basic processing"""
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
    
    # Start basic processing in background
    background_tasks.add_task(process_video_basic, job_id)
    
    return {
        "job_id": job_id,
        "status": job.status.value,
        "message": "Video uploaded successfully, basic processing started"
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
        "segments": [segment.model_dump() for segment in job.segments] if job.segments else [],
        "error": job.error_message
    }

@app.get("/job/{job_id}/preview")
async def get_preview(job_id: str):
    """Get preview of processed segments (placeholder)"""
    if job_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = processing_jobs[job_id]
    if job.status != ProcessingStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Job not completed yet")
    
    # Return the original file as preview for now
    return FileResponse(job.file_path, media_type="video/mp4")

@app.post("/job/{job_id}/export")
async def export_video(
    job_id: str,
    background_tasks: BackgroundTasks,
    settings: dict = None
):
    """Export final video (placeholder)"""
    if job_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = processing_jobs[job_id]
    if job.status != ProcessingStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Job not completed yet")
    
    # Start export in background
    background_tasks.add_task(export_final_video_basic, job_id, settings or {})
    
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
        # For now, return the original file
        return FileResponse(
            job.file_path,
            media_type="video/mp4",
            filename=f"reaction_edit_{job.filename}"
        )
    
    return FileResponse(
        export_path,
        media_type="video/mp4",
        filename=f"reaction_edit_{job.filename}"
    )

async def process_video_basic(job_id: str):
    """Basic video processing without AI dependencies"""
    job = processing_jobs[job_id]
    
    try:
        job.status = ProcessingStatus.PROCESSING
        job.progress = 0
        
        # Simulate processing steps
        await asyncio.sleep(1)
        job.progress = 25
        
        # Create basic ABAB segments (placeholder)
        segments = [
            VideoSegment(
                id="segment_0",
                type=SegmentType.MOVIE,
                start_time=0.0,
                end_time=6.0,
                duration=6.0,
                webcam_overlay=True,
                blur_strength=0.0,
                zoom_factor=1.0
            ),
            VideoSegment(
                id="segment_1",
                type=SegmentType.REACTION,
                start_time=6.0,
                end_time=10.0,
                duration=4.0,
                webcam_overlay=False,
                blur_strength=0.7,
                zoom_factor=1.5
            ),
            VideoSegment(
                id="segment_2",
                type=SegmentType.MOVIE,
                start_time=10.0,
                end_time=16.0,
                duration=6.0,
                webcam_overlay=True,
                blur_strength=0.0,
                zoom_factor=1.0
            ),
            VideoSegment(
                id="segment_3",
                type=SegmentType.REACTION,
                start_time=16.0,
                end_time=20.0,
                duration=4.0,
                webcam_overlay=False,
                blur_strength=0.7,
                zoom_factor=1.5
            )
        ]
        
        await asyncio.sleep(1)
        job.progress = 75
        
        job.segments = segments
        job.progress = 100
        job.status = ProcessingStatus.COMPLETED
        
    except Exception as e:
        job.status = ProcessingStatus.ERROR
        job.error_message = str(e)

async def export_final_video_basic(job_id: str, settings: dict):
    """Basic export without video processing dependencies"""
    job = processing_jobs[job_id]
    
    try:
        job.status = ProcessingStatus.EXPORTING
        job.progress = 0
        
        # For now, just copy the original file
        import shutil
        export_path = Path(f"uploads/{job_id}/final_export.mp4")
        shutil.copy2(job.file_path, export_path)
        
        job.progress = 100
        job.status = ProcessingStatus.EXPORTED
        
    except Exception as e:
        job.status = ProcessingStatus.ERROR
        job.error_message = str(e)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)
