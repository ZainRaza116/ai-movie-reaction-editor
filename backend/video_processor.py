import cv2
import numpy as np
from moviepy.editor import VideoFileClip, CompositeVideoClip, ImageClip
from moviepy.video.fx.resize import resize
from moviepy.video.fx.crop import crop
from moviepy.audio.fx import volumex
import asyncio
from concurrent.futures import ThreadPoolExecutor
from typing import List, Dict, Any
import logging
from pathlib import Path
import uuid

from models import VideoSegment, SegmentType, VideoAnalysis

logger = logging.getLogger(__name__)

class VideoProcessor:
    def __init__(self):
        self.executor = ThreadPoolExecutor(max_workers=2)
        
    async def generate_abab_segments(
        self, 
        video_path: str, 
        analysis: Dict[str, Any]
    ) -> List[VideoSegment]:
        """Generate ABAB pattern segments based on AI analysis"""
        
        def _generate_segments():
            video_info = analysis["video_info"]
            scene_changes = analysis["scene_changes"]
            speech_segments = analysis["speech_segments"]
            face_detections = analysis["face_detections"]
            
            segments = []
            current_time = 0.0
            video_duration = video_info["duration"]
            segment_id = 0
            
            # Parameters for segment generation
            movie_min_duration = 5.0
            movie_max_duration = 8.0
            reaction_min_duration = 3.0
            reaction_max_duration = 6.0
            
            is_movie_segment = True  # Start with movie segment
            
            while current_time < video_duration:
                if is_movie_segment:
                    # Movie segment (A) - find good scene change point
                    segment_duration = np.random.uniform(movie_min_duration, movie_max_duration)
                    end_time = min(current_time + segment_duration, video_duration)
                    
                    # Try to align with scene changes
                    for scene_time in scene_changes:
                        if current_time < scene_time < end_time:
                            end_time = scene_time
                            break
                    
                    segment = VideoSegment(
                        id=f"segment_{segment_id}",
                        type=SegmentType.MOVIE,
                        start_time=current_time,
                        end_time=end_time,
                        duration=end_time - current_time,
                        webcam_overlay=True,
                        blur_strength=0.0,
                        zoom_factor=1.0
                    )
                    segments.append(segment)
                    is_movie_segment = False
                    
                else:
                    # Reaction segment (B) - find speech/face activity
                    segment_duration = np.random.uniform(reaction_min_duration, reaction_max_duration)
                    end_time = min(current_time + segment_duration, video_duration)
                    
                    # Try to align with speech segments
                    best_speech_overlap = 0
                    best_end_time = end_time
                    
                    for speech in speech_segments:
                        speech_start = speech["start"]
                        speech_end = speech["end"]
                        
                        # Calculate overlap with potential segment
                        overlap_start = max(current_time, speech_start)
                        overlap_end = min(end_time, speech_end)
                        overlap_duration = max(0, overlap_end - overlap_start)
                        
                        if overlap_duration > best_speech_overlap:
                            best_speech_overlap = overlap_duration
                            # Extend segment to cover more speech if possible
                            if speech_end > end_time and speech_end - current_time <= reaction_max_duration:
                                best_end_time = speech_end
                    
                    end_time = best_end_time
                    
                    segment = VideoSegment(
                        id=f"segment_{segment_id}",
                        type=SegmentType.REACTION,
                        start_time=current_time,
                        end_time=end_time,
                        duration=end_time - current_time,
                        webcam_overlay=False,
                        blur_strength=0.7,
                        zoom_factor=1.5
                    )
                    segments.append(segment)
                    is_movie_segment = True
                
                current_time = end_time
                segment_id += 1
            
            return segments
        
        return await asyncio.get_event_loop().run_in_executor(
            self.executor, _generate_segments
        )
    
    async def create_preview(
        self, 
        video_path: str, 
        segments: List[VideoSegment],
        output_path: str
    ) -> str:
        """Create a preview video with ABAB segments"""
        
        def _create_preview():
            try:
                # Load original video
                video = VideoFileClip(video_path)
                
                # Create preview clips (limit to first 60 seconds for preview)
                preview_clips = []
                max_preview_duration = 60.0
                current_duration = 0.0
                
                for segment in segments:
                    if current_duration >= max_preview_duration:
                        break
                    
                    # Calculate actual duration for this segment
                    segment_duration = min(
                        segment.duration,
                        max_preview_duration - current_duration
                    )
                    
                    # Extract segment clip
                    clip = video.subclip(
                        segment.start_time,
                        segment.start_time + segment_duration
                    )
                    
                    if segment.type == SegmentType.REACTION:
                        # Apply reaction effects: zoom and blur
                        clip = self._apply_reaction_effects(clip, segment)
                    else:
                        # Apply movie effects: webcam overlay
                        clip = self._apply_movie_effects(clip, segment)
                    
                    preview_clips.append(clip)
                    current_duration += segment_duration
                
                # Concatenate all clips
                if preview_clips:
                    final_clip = CompositeVideoClip(preview_clips)
                    
                    # Write preview
                    final_clip.write_videofile(
                        output_path,
                        codec='libx264',
                        audio_codec='aac',
                        temp_audiofile='temp-audio.m4a',
                        remove_temp=True,
                        verbose=False,
                        logger=None
                    )
                    
                    # Clean up
                    final_clip.close()
                    for clip in preview_clips:
                        clip.close()
                
                video.close()
                return output_path
                
            except Exception as e:
                logger.error(f"Error creating preview: {e}")
                raise
        
        return await asyncio.get_event_loop().run_in_executor(
            self.executor, _create_preview
        )
    
    async def export_final_video(
        self,
        video_path: str,
        segments: List[VideoSegment],
        output_path: str,
        settings: Dict[str, Any]
    ) -> str:
        """Export final video with all segments and settings"""
        
        def _export_final():
            try:
                # Load original video with better error handling
                try:
                    video = VideoFileClip(video_path, verbose=False, logger=None)
                except Exception as e:
                    logger.error(f"Error loading video: {e}")
                    # Try with different codec options
                    video = VideoFileClip(video_path, verbose=False, logger=None, 
                                        audio_fps=44100, audio_nbytes=2)
                
                # Create final clips
                final_clips = []
                
                for segment in segments:
                    # Extract segment clip
                    clip = video.subclip(segment.start_time, segment.end_time)
                    
                    if segment.type == SegmentType.REACTION:
                        # Apply reaction effects with custom settings
                        clip = self._apply_reaction_effects(clip, segment, settings)
                    else:
                        # Apply movie effects with custom settings
                        clip = self._apply_movie_effects(clip, segment, settings)
                    
                    final_clips.append(clip)
                
                # Concatenate all clips
                if final_clips:
                    final_video = CompositeVideoClip(final_clips)
                    
                    # Export settings
                    resolution = settings.get("resolution", "1080p")
                    bitrate = settings.get("bitrate", "medium")
                    
                    # Set bitrate based on setting
                    bitrate_map = {
                        "low": "1000k",
                        "medium": "2500k", 
                        "high": "5000k"
                    }
                    
                    # Write final video with better codec settings
                    final_video.write_videofile(
                        output_path,
                        codec='libx264',
                        audio_codec='aac',
                        bitrate=bitrate_map.get(bitrate, "2500k"),
                        temp_audiofile='temp-audio.m4a',
                        remove_temp=True,
                        verbose=False,
                        logger=None,
                        ffmpeg_params=['-preset', 'fast', '-crf', '23', '-pix_fmt', 'yuv420p']
                    )
                    
                    # Clean up
                    final_video.close()
                    for clip in final_clips:
                        clip.close()
                
                video.close()
                return output_path
                
            except Exception as e:
                logger.error(f"Error exporting final video: {e}")
                raise
        
        return await asyncio.get_event_loop().run_in_executor(
            self.executor, _export_final
        )
    
    def _apply_reaction_effects(
        self, 
        clip, 
        segment: VideoSegment, 
        settings: Dict[str, Any] = None
    ):
        """Apply zoom and blur effects for reaction segments"""
        try:
            # Get settings
            blur_strength = settings.get("blur_strength", segment.blur_strength) if settings else segment.blur_strength
            zoom_factor = settings.get("zoom_factor", segment.zoom_factor) if settings else segment.zoom_factor
            
            # For reaction segments, focus on the webcam area (bottom-left corner)
            # Extract webcam region and zoom into it
            webcam_width = int(clip.w * 0.3)  # Assume webcam takes ~30% of width
            webcam_height = int(clip.h * 0.3)  # Assume webcam takes ~30% of height
            
            # Crop to webcam area (bottom-left corner)
            webcam_clip = crop(clip, 
                             x1=0, 
                             y1=clip.h - webcam_height, 
                             x2=webcam_width, 
                             y2=clip.h)
            
            # Apply zoom to the webcam area
            if zoom_factor > 1.0:
                # Zoom into the webcam area
                zoomed_clip = crop(webcam_clip, 
                                 x_center=webcam_clip.w/2, 
                                 y_center=webcam_clip.h/2,
                                 width=webcam_clip.w/zoom_factor, 
                                 height=webcam_clip.h/zoom_factor)
                webcam_clip = resize(zoomed_clip, (webcam_clip.w, webcam_clip.h))
            
            # Resize webcam to fill the entire frame
            final_clip = resize(webcam_clip, (clip.w, clip.h))
            
            # Apply blur to background (simplified - in production, use more sophisticated blur)
            if blur_strength > 0:
                # This is a simplified blur - in production, you'd want more sophisticated effects
                pass
            
            return final_clip
            
        except Exception as e:
            logger.error(f"Error applying reaction effects: {e}")
            return clip
    
    def _apply_movie_effects(
        self, 
        clip, 
        segment: VideoSegment, 
        settings: Dict[str, Any] = None
    ):
        """Apply webcam overlay for movie segments"""
        try:
            # Get settings
            overlay_size = settings.get("webcam_overlay_size", 0.2) if settings else 0.2
            show_webcam = settings.get("show_webcam_overlay", True) if settings else True
            
            if not show_webcam:
                return clip
            
            # Extract webcam region from the original video
            # In OBS recordings, webcam is typically in bottom-left corner
            overlay_width = int(clip.w * overlay_size)
            overlay_height = int(clip.h * overlay_size)
            
            # Create webcam overlay by cropping the webcam region from the original clip
            # This assumes webcam is in bottom-left corner of the OBS recording
            webcam_region = crop(clip, 
                               x1=0, 
                               y1=clip.h - overlay_height, 
                               x2=overlay_width, 
                               y2=clip.h)
            
            # Resize webcam to desired overlay size
            webcam_overlay = resize(webcam_region, (overlay_width, overlay_height))
            webcam_overlay = webcam_overlay.set_position(('left', 'bottom'))
            
            # Composite with webcam overlay
            final_clip = CompositeVideoClip([clip, webcam_overlay])
            
            return final_clip
            
        except Exception as e:
            logger.error(f"Error applying movie effects: {e}")
            return clip


