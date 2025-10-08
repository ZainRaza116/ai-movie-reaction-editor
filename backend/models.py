from pydantic import BaseModel
from enum import Enum
from typing import List, Optional
from datetime import datetime

class ProcessingStatus(str, Enum):
    UPLOADED = "uploaded"
    PROCESSING = "processing"
    COMPLETED = "completed"
    EXPORTING = "exporting"
    EXPORTED = "exported"
    ERROR = "error"

class SegmentType(str, Enum):
    MOVIE = "movie"  # A segment - movie with webcam overlay
    REACTION = "reaction"  # B segment - webcam focused with blurred background

class VideoSegment(BaseModel):
    id: str
    type: SegmentType
    start_time: float  # in seconds
    end_time: float    # in seconds
    duration: float    # in seconds
    webcam_overlay: bool = False
    blur_strength: float = 0.0  # 0.0 to 1.0
    zoom_factor: float = 1.0    # 1.0 = no zoom, >1.0 = zoom in

class VideoAnalysis(BaseModel):
    scene_changes: List[float]  # timestamps of scene changes
    speech_segments: List[dict]  # {"start": float, "end": float, "confidence": float}
    face_detections: List[dict]  # {"timestamp": float, "bbox": [x, y, w, h], "confidence": float}
    video_duration: float
    fps: float
    resolution: tuple[int, int]

class VideoProcessingJob(BaseModel):
    id: str
    filename: str
    file_path: str
    status: ProcessingStatus
    progress: float = 0.0  # 0.0 to 100.0
    eta_minutes: Optional[float] = None
    segments: Optional[List[VideoSegment]] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

class ExportSettings(BaseModel):
    resolution: str = "1080p"  # 720p, 1080p, 4k
    bitrate: str = "medium"    # low, medium, high
    webcam_overlay_size: float = 0.2  # 0.1 to 0.5 (fraction of screen)
    blur_strength: float = 0.7  # 0.0 to 1.0
    zoom_factor: float = 1.5   # 1.0 to 3.0
    movie_segment_duration: tuple[float, float] = (5.0, 8.0)  # min, max seconds
    reaction_segment_duration: tuple[float, float] = (3.0, 6.0)  # min, max seconds


