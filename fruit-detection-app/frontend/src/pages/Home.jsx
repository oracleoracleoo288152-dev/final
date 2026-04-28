import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Camera, Loader2, Sparkles, AlertCircle, ChefHat, Clock, Upload, X, Image as ImageIcon } from 'lucide-react';
import { getRecipeSuggestion } from '../utils/recipes';

const API_URL = 'http://localhost:5000/api';

export default function Home() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // General state
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [mode, setMode] = useState('camera'); // 'camera' or 'upload'

  // Camera state
  const [isStreaming, setIsStreaming] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const intervalRef = useRef(null);

  // Upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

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
        setResult(null);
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
    if (!videoRef.current || !canvasRef.current || mode !== 'camera') return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (video.videoWidth === 0 || video.videoHeight === 0) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = canvas.toDataURL('image/jpeg', 0.8);

    try {
      const response = await axios.post(`${API_URL}/detect_frame`, { image: imageData });
      if (response.data.detection && mode === 'camera') {
        setResult(response.data.detection);
      }
    } catch (err) {
      console.error('Frame detection error:', err);
    }
  }, [mode]);

  const startDetection = () => {
    setIsDetecting(true);
    intervalRef.current = setInterval(captureFrameAndDetect, 500);
  };

  const stopDetection = () => {
    setIsDetecting(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handleModeSwitch = (newMode) => {
    if (newMode === 'upload') {
      stopCamera();
    }
    setMode(newMode);
    setResult(null);
    setError(null);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError("Please select an image file.");
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setError(null);
    }
  };

  const clearFileSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    if (document.getElementById('file-upload')) {
      document.getElementById('file-upload').value = '';
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('image', selectedFile);

    try {
      const response = await axios.post(`${API_URL}/detect`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data.detection) {
        setResult(response.data.detection);
      }
    } catch (err) {
      console.error('Upload detection error:', err);
      setError(err.response?.data?.error || "Failed to analyze image. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="upload-container">
      <div className="upload-header">
        <h1>Smart <span className="text-gradient">Fruit & vegetable Detection</span></h1>
        <p>Use your camera or upload an image to identify fruits and vegetable.</p>
      </div>

      {/* Mode Toggle */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem', gap: '1rem' }}>
        <button
          className={mode === 'camera' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => handleModeSwitch('camera')}
          style={{ width: '160px' }}
        >
          <Camera size={18} /> Live Camera
        </button>
        <button
          className={mode === 'upload' ? 'btn-primary' : 'btn-secondary'}
          onClick={() => handleModeSwitch('upload')}
          style={{ width: '160px' }}
        >
          <Upload size={18} /> Upload Image
        </button>
      </div>

      <div className="preview-container glass-panel">
        <div className="preview-image-wrapper" style={{ position: 'relative', overflow: 'hidden', minHeight: '400px', backgroundColor: '#0f172a', borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

          {/* Camera Video Element */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: mode === 'camera' && isStreaming ? 'block' : 'none',
              transform: 'scaleX(-1)'
            }}
          />
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          {/* Upload Preview Element */}
          {mode === 'upload' && previewUrl && (
            <img
              src={previewUrl}
              alt="Upload preview"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block'
              }}
            />
          )}

          {/* Empty States & Prompts */}
          {mode === 'camera' && !isStreaming && !error && (
            <div style={{ color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', textAlign: 'center', padding: '2rem' }}>
              <Camera size={48} opacity={0.5} />
              <p>Camera is off.<br />Click "Start Camera" to begin live detection.</p>
            </div>
          )}

          {mode === 'upload' && !previewUrl && !error && (
            <label htmlFor="file-upload" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-secondary)', padding: '3rem', border: '2px dashed rgba(255,255,255,0.2)', borderRadius: '1rem', transition: 'all 0.3s ease' }} onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--primary)'} onMouseOut={(e) => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'}>
              <ImageIcon size={48} opacity={0.5} />
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'white', marginBottom: '0.5rem' }}>Click to upload an image</p>
                <p style={{ fontSize: '0.85rem' }}>JPEG, PNG up to 10MB</p>
              </div>
              <input
                id="file-upload"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
            </label>
          )}

          {/* Error Message */}
          {error && (
            <div style={{ color: 'var(--danger)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '2rem', textAlign: 'center' }}>
              <AlertCircle size={48} />
              <p>{error}</p>
            </div>
          )}

          {/* Loading Overlays */}
          {mode === 'camera' && isStreaming && isDetecting && (!result || result.fruitName === "No Fruit Detected") && (
            <div style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(15, 23, 42, 0.6)', padding: '8px 16px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', backdropFilter: 'blur(5px)', zIndex: 10 }}>
              <Loader2 size={16} className="animate-spin" /> Scanning...
            </div>
          )}

          {mode === 'upload' && isUploading && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.7)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', color: 'white', backdropFilter: 'blur(3px)', zIndex: 20 }}>
              <Loader2 size={40} className="animate-spin" color="var(--primary)" />
              <p style={{ fontSize: '1.1rem', fontWeight: 500 }}>Analyzing Image...</p>
            </div>
          )}

          {/* Live Overlay for Detection Result - Shared for Camera & Upload */}
          {result && result.fruitName !== "No Fruit Detected" && (
            <div style={{ position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', gap: '10px', width: '90%', maxWidth: '400px', zIndex: 30, animation: 'slideUp 0.3s ease-out' }}>

              {/* Detection Result Badge */}
              <div style={{ background: 'rgba(15, 23, 42, 0.85)', padding: '12px 24px', borderRadius: '30px', border: '1px solid rgba(139, 92, 246, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', backdropFilter: 'blur(10px)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
                <Sparkles size={20} color="#8b5cf6" />
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ color: 'white', fontWeight: 600, fontSize: '1.2rem', textTransform: 'capitalize' }}>{result.fruitName}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', paddingLeft: '12px', borderLeft: '1px solid rgba(255,255,255,0.1)' }}>{(result.confidence * 100).toFixed(1)}%</div>
                </div>
              </div>

              {/* Recipe Suggestion Card */}
              {(() => {
                const recipe = getRecipeSuggestion(result.fruitName);
                if (!recipe) return null;

                return (
                  <div style={{ background: 'rgba(24, 24, 27, 0.85)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.1)', padding: '16px', backdropFilter: 'blur(12px)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', borderLeft: `4px solid ${recipe.color || 'var(--accent-1)'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <ChefHat size={18} color={recipe.color || "var(--accent-1)"} />
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: recipe.color || 'var(--accent-1)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                          Suggested {recipe.type}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        <Clock size={14} /> {recipe.prepTime}
                      </div>
                    </div>

                    <h3 style={{ color: 'white', fontSize: '1.1rem', fontWeight: 700, margin: '4px 0 8px 0', lineHeight: 1.3 }}>{recipe.title}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.4, marginBottom: '12px' }}>{recipe.description}</p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {recipe.ingredients.slice(0, 3).map((ing, idx) => (
                        <span key={idx} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {ing}
                        </span>
                      ))}
                      {recipe.ingredients.length > 3 && (
                        <span style={{ background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          +{recipe.ingredients.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}

            </div>
          )}

        </div>

        {/* Controls Section */}
        <div style={{ display: 'flex', gap: '16px', width: '100%', justifyContent: 'center', marginTop: '20px' }}>
          {mode === 'camera' && (
            !isStreaming ? (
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
            )
          )}

          {mode === 'upload' && previewUrl && (
            <>
              <button className="btn-secondary" onClick={clearFileSelection} disabled={isUploading}>
                <X size={20} /> Clear
              </button>
              <button className="btn-primary" onClick={handleUpload} disabled={isUploading} style={{ minWidth: 200, background: 'var(--success)', borderColor: 'var(--success)' }}>
                {isUploading ? <><Loader2 size={20} className="animate-spin" /> Analyzing...</> : <><Sparkles size={20} /> Analyze Image</>}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
