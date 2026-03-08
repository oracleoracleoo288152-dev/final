import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Camera, Loader2, Sparkles, AlertCircle } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

export default function Home() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const intervalRef = useRef(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsStreaming(true);
        setError(null);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Could not access camera. Please ensure permissions are granted.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
    stopDetection();
  };

  const captureFrameAndDetect = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    // Set canvas dimensions to match video
    if (video.videoWidth === 0 || video.videoHeight === 0) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to base64
    const imageData = canvas.toDataURL('image/jpeg', 0.8);

    try {
      const response = await axios.post(`${API_URL}/detect_frame`, { image: imageData });
      if (response.data.detection) {
        setResult(response.data.detection);
      }
    } catch (err) {
      console.error('Frame detection error:', err);
    }
  }, []);

  const startDetection = () => {
    setIsDetecting(true);
    // Process a frame every 500ms
    intervalRef.current = setInterval(captureFrameAndDetect, 500);
  };

  const stopDetection = () => {
    setIsDetecting(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setResult(null);
  };

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="upload-container">
      <div className="upload-header">
        <h1>Live <span className="text-gradient">Fruit Detection</span></h1>
        <p>Point your camera at a fruit and our YOLO AI model will identify it in real-time.</p>
      </div>

      <div className="preview-container glass-panel">
        <div className="preview-image-wrapper" style={{ position: 'relative', overflow: 'hidden', minHeight: '400px', backgroundColor: '#0f172a', borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            style={{ 
              width: '100%', 
              height: '100%', 
              objectFit: 'cover',
              display: isStreaming ? 'block' : 'none',
              transform: 'scaleX(-1)' // Mirroring effect for selfie cam
            }} 
          />
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          {!isStreaming && !error && (
            <div style={{ color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <Camera size={48} opacity={0.5} />
              <p>Camera is off. Click "Start Camera" to begin.</p>
            </div>
          )}

          {error && (
            <div style={{ color: 'var(--danger)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '2rem', textAlign: 'center' }}>
              <AlertCircle size={48} />
              <p>{error}</p>
            </div>
          )}

          {/* Live Overlay for Detection Result */}
          {isStreaming && result && result.fruitName !== "No Fruit Detected" && (
            <div style={{ position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(15, 23, 42, 0.8)', padding: '12px 24px', borderRadius: '30px', border: '1px solid rgba(139, 92, 246, 0.5)', display: 'flex', alignItems: 'center', gap: '12px', backdropFilter: 'blur(10px)', animation: 'slideUp 0.3s ease-out', zIndex: 10 }}>
              <Sparkles size={20} color="#8b5cf6" />
              <div>
                <div style={{ color: 'white', fontWeight: 600, fontSize: '1.2rem' }}>{result.fruitName}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Confidence: {(result.confidence * 100).toFixed(1)}%</div>
              </div>
            </div>
          )}
          
          {isStreaming && isDetecting && (!result || result.fruitName === "No Fruit Detected") && (
            <div style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(15, 23, 42, 0.6)', padding: '8px 16px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', backdropFilter: 'blur(5px)', zIndex: 10 }}>
              <Loader2 size={16} className="animate-spin" /> Scanning...
            </div>
          )}
        </div>
        
        <div style={{ display: 'flex', gap: '16px', width: '100%', justifyContent: 'center', marginTop: '20px' }}>
          {!isStreaming ? (
            <button className="btn-primary" onClick={startCamera} style={{ minWidth: 200 }}>
              <Camera size={20} /> Start Camera
            </button>
          ) : (
            <>
              <button className="btn-secondary" onClick={stopCamera}>
                Stop Camera
              </button>
              
              {!isDetecting ? (
                <button className="btn-primary" onClick={startDetection} style={{ minWidth: 200, background: 'var(--success)', borderColor: 'var(--success)' }}>
                  <Sparkles size={20} /> Start Live Detection
                </button>
              ) : (
                <button className="btn-primary" onClick={stopDetection} style={{ minWidth: 200, background: 'var(--danger)', borderColor: 'var(--danger)' }}>
                  Stop Detection
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
