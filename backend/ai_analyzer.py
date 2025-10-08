import cv2
import numpy as np
import librosa
import torch
from transformers import pipeline
from typing import List, Dict, Any
import asyncio
from concurrent.futures import ThreadPoolExecutor
import logging

logger = logging.getLogger(__name__)

class AIAnalyzer:
    def __init__(self):
        self.executor = ThreadPoolExecutor(max_workers=4)
        # Initialize AI models
        self.speech_detector = None
        self.scene_detector = None
        self.face_detector = None
        
    async def analyze_video(self, video_path: str) -> Dict[str, Any]:
        """Analyze video for scene changes, speech, and face detection"""
        try:
            # Run analysis tasks in parallel
            tasks = [
                self._detect_scene_changes(video_path),
                self._detect_speech(video_path),
                self._detect_faces(video_path),
                self._get_video_info(video_path)
            ]
            
            results = await asyncio.gather(*tasks)
            
            return {
                "scene_changes": results[0],
                "speech_segments": results[1],
                "face_detections": results[2],
                "video_info": results[3]
            }
            
        except Exception as e:
            logger.error(f"Error analyzing video: {e}")
            raise
    
    async def _detect_scene_changes(self, video_path: str) -> List[float]:
        """Detect scene changes using frame difference analysis"""
        def _analyze_frames():
            cap = cv2.VideoCapture(video_path)
            fps = cap.get(cv2.CAP_PROP_FPS)
            frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            
            scene_changes = []
            prev_frame = None
            threshold = 0.3  # Adjust based on testing
            
            frame_interval = max(1, int(fps * 0.5))  # Check every 0.5 seconds
            
            for frame_idx in range(0, frame_count, frame_interval):
                cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
                ret, frame = cap.read()
                
                if not ret:
                    break
                
                # Convert to grayscale and resize for faster processing
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                gray = cv2.resize(gray, (320, 240))
                
                if prev_frame is not None:
                    # Calculate frame difference
                    diff = cv2.absdiff(prev_frame, gray)
                    diff_score = np.mean(diff) / 255.0
                    
                    if diff_score > threshold:
                        timestamp = frame_idx / fps
                        scene_changes.append(timestamp)
                
                prev_frame = gray
            
            cap.release()
            return scene_changes
        
        return await asyncio.get_event_loop().run_in_executor(
            self.executor, _analyze_frames
        )
    
    async def _detect_speech(self, video_path: str) -> List[Dict[str, float]]:
        """Detect speech segments using audio analysis"""
        def _analyze_audio():
            try:
                # Extract audio from video
                y, sr = librosa.load(video_path, sr=16000)
                
                # Use librosa's voice activity detection
                intervals = librosa.effects.split(y, top_db=20)
                
                speech_segments = []
                for start, end in intervals:
                    start_time = start / sr
                    end_time = end / sr
                    duration = end_time - start_time
                    
                    # Only include segments longer than 0.5 seconds
                    if duration > 0.5:
                        speech_segments.append({
                            "start": start_time,
                            "end": end_time,
                            "confidence": min(1.0, duration / 2.0)  # Simple confidence based on duration
                        })
                
                return speech_segments
                
            except Exception as e:
                logger.error(f"Error detecting speech: {e}")
                return []
        
        return await asyncio.get_event_loop().run_in_executor(
            self.executor, _analyze_audio
        )
    
    async def _detect_faces(self, video_path: str) -> List[Dict[str, Any]]:
        """Detect faces in video frames"""
        def _analyze_faces():
            try:
                # Initialize face detector
                face_cascade = cv2.CascadeClassifier(
                    cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
                )
                
                cap = cv2.VideoCapture(video_path)
                fps = cap.get(cv2.CAP_PROP_FPS)
                frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
                
                face_detections = []
                frame_interval = max(1, int(fps * 1.0))  # Check every 1 second
                
                for frame_idx in range(0, frame_count, frame_interval):
                    cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
                    ret, frame = cap.read()
                    
                    if not ret:
                        break
                    
                    # Convert to grayscale for face detection
                    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                    
                    # Detect faces
                    faces = face_cascade.detectMultiScale(
                        gray, 
                        scaleFactor=1.1, 
                        minNeighbors=5, 
                        minSize=(30, 30)
                    )
                    
                    if len(faces) > 0:
                        # Use the largest face
                        largest_face = max(faces, key=lambda x: x[2] * x[3])
                        x, y, w, h = largest_face
                        
                        face_detections.append({
                            "timestamp": frame_idx / fps,
                            "bbox": [int(x), int(y), int(w), int(h)],
                            "confidence": 0.8  # Simple confidence score
                        })
                
                cap.release()
                return face_detections
                
            except Exception as e:
                logger.error(f"Error detecting faces: {e}")
                return []
        
        return await asyncio.get_event_loop().run_in_executor(
            self.executor, _analyze_faces
        )
    
    async def _get_video_info(self, video_path: str) -> Dict[str, Any]:
        """Get basic video information"""
        def _get_info():
            cap = cv2.VideoCapture(video_path)
            
            fps = cap.get(cv2.CAP_PROP_FPS)
            frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            duration = frame_count / fps if fps > 0 else 0
            
            cap.release()
            
            return {
                "duration": duration,
                "fps": fps,
                "resolution": (width, height),
                "frame_count": frame_count
            }
        
        return await asyncio.get_event_loop().run_in_executor(
            self.executor, _get_info
        )


