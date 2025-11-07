import React, { useState } from 'react';
import BarcodeScanner from 'react-qr-barcode-scanner';
import { Camera, X, Smartphone, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';

const ImprovedBarcodeScanner = ({ onScanSuccess, onClose, scanType = 'barcode' }) => {
  const [error, setError] = useState(null);
  const [manualInput, setManualInput] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const handleScan = (err, result) => {
    if (result) {
      console.log('Scan successful:', result.text);
      onScanSuccess(result.text);
    }
    
    if (err && err.name !== 'NotFoundException') {
      console.error('Scan error:', err);
      setError(err.message || 'Failed to scan. Please try again or use manual entry.');
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualInput.trim()) {
      onScanSuccess(manualInput.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-slate-900 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-blue-500" />
          <h3 className="text-lg font-semibold text-white">
            Scan {scanType}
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

      {/* Scanner Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 overflow-auto">
        <div className="w-full max-w-md space-y-4">
          {/* Camera Scanner */}
          <div className="relative w-full aspect-square bg-slate-900 rounded-lg overflow-hidden">
            <BarcodeScanner
              onUpdate={handleScan}
              onError={(err) => {
                console.error('Camera error:', err);
                if (err.name !== 'NotFoundException') {
                  setError('Camera not accessible. Please check permissions or use manual entry.');
                }
              }}
              facingMode="environment"
              delay={300}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />
            
            {/* Scanning Frame Overlay */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-3/4 h-3/4 border-2 border-blue-500 rounded-lg relative">
                  {/* Corner markers */}
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-blue-500"></div>
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-blue-500"></div>
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-blue-500"></div>
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-blue-500"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-500">{error}</p>
            </div>
          )}

          {/* Instructions */}
          <div className="p-4 bg-slate-800 rounded-lg text-center space-y-2">
            <p className="text-sm text-slate-300 font-medium">
              Position the barcode within the frame
            </p>
            <p className="text-xs text-slate-400">
              Supports: QR Code, Code 128, Code 39, EAN-13, UPC, and more
            </p>
          </div>

          {/* Manual Input Toggle */}
          <Button
            onClick={() => setShowManualInput(!showManualInput)}
            variant="outline"
            className="w-full border-slate-700 hover:bg-slate-800 text-white"
          >
            <Smartphone className="w-4 h-4 mr-2" />
            {showManualInput ? 'Hide Manual Entry' : 'Enter Manually'}
          </Button>
          
          {/* Cancel Button */}
          <Button
            onClick={onClose}
            variant="outline"
            className="w-full border-red-700 hover:bg-red-900 text-red-400 hover:text-red-300"
          >
            <X className="w-4 h-4 mr-2" />
            Cancel / Go Back
          </Button>

          {/* Manual Input Form */}
          {showManualInput && (
            <form onSubmit={handleManualSubmit} className="space-y-3 pt-2">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Enter {scanType} manually:
                </label>
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder={`Type ${scanType} here`}
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                disabled={!manualInput.trim()}
              >
                Submit {scanType}
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Footer Tips */}
      <div className="p-4 bg-slate-900 border-t border-slate-700">
        <div className="space-y-2">
          <div className="flex items-start gap-2 text-xs text-slate-400">
            <div className="flex-shrink-0 w-1 h-1 bg-blue-500 rounded-full mt-1.5"></div>
            <p>Ensure good lighting and hold steady for best results</p>
          </div>
          <div className="flex items-start gap-2 text-xs text-slate-400">
            <div className="flex-shrink-0 w-1 h-1 bg-blue-500 rounded-full mt-1.5"></div>
            <p>If camera doesn't work, use the manual entry option</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImprovedBarcodeScanner;
