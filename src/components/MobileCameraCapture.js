import React, { useRef, useState, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import { Camera, X, RotateCcw, Check, Upload, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';

const MobileCameraCapture = ({ onCapture, onClose, stepNumber }) => {
  const webcamRef = useRef(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // 'user' for front, 'environment' for back
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  useEffect(() => {
    // Request camera permission when component mounts
    requestCameraPermission();
  }, []);

  const requestCameraPermission = async () => {
    try {
      // Check if we're in a secure context
      if (!window.isSecureContext && window.location.hostname !== 'localhost') {
        setError('Camera requires HTTPS. Please use a secure connection.');
        setPermissionDenied(true);
        return;
      }

      // Request camera permission
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: facingMode } 
      });
      
      // Permission granted
      stream.getTracks().forEach(track => track.stop());
      setCameraReady(true);
      setError(null);
      
    } catch (err) {
      console.error('Camera permission error:', err);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Camera permission denied. Please allow camera access in your browser settings.');
        setPermissionDenied(true);
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setError('No camera found. Please connect a camera or use file upload.');
        setPermissionDenied(true);
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setError('Camera is in use by another application. Please close other apps and try again.');
        setPermissionDenied(true);
      } else {
        setError(`Camera error: ${err.message}. Please use file upload.`);
        setPermissionDenied(true);
      }
    }
  };

  const videoConstraints = {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    facingMode: facingMode,
    aspectRatio: 4 / 3
  };

  const capture = useCallback(() => {
    try {
      const imageSrc = webcamRef.current?.getScreenshot();
      if (imageSrc) {
        setCapturedImage(imageSrc);
      }
    } catch (err) {
      console.error('Capture error:', err);
      setError('Failed to capture image');
    }
  }, [webcamRef]);

  const retake = () => {
    setCapturedImage(null);
    setError(null);
  };

  const toggleCamera = () => {
    setFacingMode(prevMode => prevMode === 'user' ? 'environment' : 'user');
    setCapturedImage(null);
  };

  const confirmCapture = () => {
    if (capturedImage) {
      // Convert base64 to File object
      fetch(capturedImage)
        .then(res => res.blob())
        .then(blob => {
          const file = new File(
            [blob],
            `step${stepNumber}_${Date.now()}.jpg`,
            { type: 'image/jpeg' }
          );
          onCapture(file);
        })
        .catch(err => {
          console.error('Error converting image:', err);
          setError('Failed to process image');
        });
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onCapture(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-slate-900">
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-blue-500" />
          <h3 className="text-lg font-semibold text-white">
            Capture Photo - Step {stepNumber}
          </h3>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </Button>
      </div>

      {/* Camera/Preview Area */}
      <div className="flex-1 relative overflow-hidden bg-black">
        {error && permissionDenied ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black z-10">
            <div className="text-center space-y-4 p-6 max-w-md">
              <AlertCircle className="w-16 h-16 text-red-500 mx-auto" />
              <p className="text-red-500 font-medium">{error}</p>
              
              <div className="bg-blue-900 bg-opacity-50 border border-blue-500 rounded-lg p-4 text-left">
                <div className="font-semibold text-blue-200 mb-2">How to enable camera:</div>
                <ol className="text-sm text-blue-300 space-y-1 list-decimal list-inside">
                  <li>Click the camera icon in your browser's address bar</li>
                  <li>Select "Allow" for camera access</li>
                  <li>Click "Try Again" below</li>
                </ol>
              </div>
              
              <div className="space-y-2">
                <Button
                  onClick={() => {
                    setError(null);
                    setPermissionDenied(false);
                    requestCameraPermission();
                  }}
                  className="bg-blue-600 hover:bg-blue-700 w-full"
                >
                  Try Again
                </Button>
                <label className="block">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg cursor-pointer w-full transition-colors">
                    <Upload className="w-4 h-4" />
                    <span className="text-sm">Upload from Files Instead</span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        ) : !capturedImage && cameraReady ? (
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            videoConstraints={videoConstraints}
            className="w-full h-full object-cover"
            onUserMediaError={(err) => {
              console.error('Camera error:', err);
              setError('Cannot access camera. Please check permissions.');
            }}
          />
        ) : capturedImage ? (
          <img
            src={capturedImage}
            alt="Captured"
            className="w-full h-full object-contain"
          />
        ) : null}

        {/* Camera Guidelines Overlay */}
        {!capturedImage && !error && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="border-2 border-white/50 rounded-lg w-4/5 h-3/5 relative">
              {/* Corner markers */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-500"></div>
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-500"></div>
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-500"></div>
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-500"></div>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-slate-900 p-6 space-y-4">
        {!capturedImage ? (
          <>
            {/* Capture Button */}
            <div className="flex items-center justify-center gap-4">
              <Button
                onClick={toggleCamera}
                variant="outline"
                size="icon"
                className="h-12 w-12 rounded-full border-white/20 hover:bg-slate-800"
              >
                <RotateCcw className="w-5 h-5 text-white" />
              </Button>

              <Button
                onClick={capture}
                size="icon"
                className="h-16 w-16 rounded-full bg-white hover:bg-white/90"
                disabled={!!error}
              >
                <div className="w-14 h-14 rounded-full border-4 border-slate-900"></div>
              </Button>

              <div className="h-12 w-12"></div>
            </div>

            {/* File Upload Alternative */}
            <div className="text-center">
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg cursor-pointer transition-colors">
                <Upload className="w-4 h-4" />
                <span className="text-sm">Upload from Gallery</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Instructions */}
            <div className="text-center text-sm text-slate-400">
              <p>Position barcode/label within the frame</p>
              <p className="text-xs mt-1">Ensure good lighting for clear photo</p>
            </div>
            
            {/* Cancel Button */}
            <Button
              onClick={onClose}
              variant="outline"
              className="w-full border-red-700 hover:bg-red-900 text-red-400 hover:text-red-300"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel / Go Back
            </Button>
          </>
        ) : (
          <>
            {/* Confirm/Retake Buttons */}
            <div className="flex items-center justify-center gap-4">
              <Button
                onClick={retake}
                variant="outline"
                className="flex-1 border-slate-700 hover:bg-slate-800"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Retake
              </Button>

              <Button
                onClick={confirmCapture}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <Check className="w-4 h-4 mr-2" />
                Use Photo
              </Button>
            </div>
            
            {/* Cancel Button */}
            <Button
              onClick={onClose}
              variant="outline"
              className="w-full border-red-700 hover:bg-red-900 text-red-400 hover:text-red-300"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel / Discard
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default MobileCameraCapture;
