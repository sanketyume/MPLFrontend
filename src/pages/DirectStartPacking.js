import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { Package, ChevronRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';

function DirectStartPacking() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1);
  const [selectedMPL, setSelectedMPL] = useState('MPL1');
  const [stationBarcode, setStationBarcode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleStep1Next = () => {
    if (!selectedMPL) {
      toast.error('Please select an MPL line');
      return;
    }
    setStep(2);
  };

  const handleStep2Submit = async () => {
    if (!stationBarcode) {
      toast.error('Please scan station barcode');
      return;
    }

    // Validate station barcode format: "MPL1 MPS20"
    const barcodePattern = /^(MPL[1-3])\s+(MPS\d+)$/;
    const match = stationBarcode.match(barcodePattern);
    
    if (!match) {
      toast.error('Invalid station barcode format. Expected: "MPL1 MPS20"');
      return;
    }

    const scannedMPL = match[1];
    const scannedStation = match[2];

    // Validate MPL matches selected
    if (scannedMPL !== selectedMPL) {
      toast.error(`Station barcode shows ${scannedMPL} but you selected ${selectedMPL}`);
      return;
    }

    setLoading(true);
    try {
      // Create placeholder work order for direct packing
      const response = await axios.post(`${API}/packing/direct-start`, {
        mpl: selectedMPL,
        station: scannedStation,
        operator_id: user.id
      });

      toast.success('Station confirmed! Proceeding to workflow...');
      // Navigate to station workflow with the created work order
      navigate(`/station/${response.data.work_order_id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to start packing');
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div style={{ background: 'white', borderRadius: '16px', padding: '3rem', maxWidth: '600px', width: '100%', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
        {/* Progress Indicator */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              borderRadius: '50%', 
              background: step >= 1 ? '#4A90E2' : '#E2E8F0',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600
            }}>
              1
            </div>
            <ChevronRight size={20} color="#94A3B8" />
            <div style={{ 
              width: '40px', 
              height: '40px', 
              borderRadius: '50%', 
              background: step >= 2 ? '#4A90E2' : '#E2E8F0',
              color: step >= 2 ? 'white' : '#94A3B8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600
            }}>
              2
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '2rem', padding: '1rem', background: '#FEF3C7', borderRadius: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Package size={24} color="#F59E0B" />
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#92400E' }}>
              Direct Packing
            </h2>
          </div>
          <p style={{ fontSize: '0.875rem', color: '#92400E' }}>
            Coil will be identified from barcode scan in Step 8
          </p>
        </div>

        {/* Step 1: Select MPL */}
        {step === 1 && (
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem', color: '#1E293B' }}>
              Step 1: Select Manual Packing Line
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '1.5rem' }}>
              Choose the MPL line where you will pack
            </p>

            <div style={{ marginBottom: '2rem' }}>
              <Label htmlFor="mpl-select" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: 500 }}>
                Manual Packing Line
              </Label>
              <select
                id="mpl-select"
                value={selectedMPL}
                onChange={(e) => setSelectedMPL(e.target.value)}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  borderRadius: '8px', 
                  border: '2px solid #E2E8F0', 
                  fontSize: '1rem',
                  background: 'white',
                  cursor: 'pointer'
                }}
                data-testid="direct-step1-mpl-select"
              >
                <option value="MPL1">MPL1 - Manual Packing Line 1</option>
                <option value="MPL2">MPL2 - Manual Packing Line 2</option>
                <option value="MPL3">MPL3 - Manual Packing Line 3</option>
              </select>
            </div>

            <Button 
              onClick={handleStep1Next} 
              style={{ width: '100%', padding: '0.875rem' }}
              data-testid="direct-step1-next-btn"
            >
              Next: Scan Station Barcode
            </Button>
          </div>
        )}

        {/* Step 2: Scan Station */}
        {step === 2 && (
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem', color: '#1E293B' }}>
              Step 2: Scan Station Barcode
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '1.5rem' }}>
              Scan the barcode on the Manual Packing Station board
            </p>

            <div style={{ marginBottom: '1rem', padding: '1rem', background: '#EBF5FF', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ color: '#1E40AF' }}>Selected MPL:</strong> {selectedMPL}
              </div>
              <button 
                onClick={() => setStep(1)} 
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', background: 'white', border: '1px solid #4A90E2', borderRadius: '4px', color: '#4A90E2', cursor: 'pointer' }}
                data-testid="direct-change-mpl-btn"
              >
                Change MPL
              </button>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <Label htmlFor="station-barcode" style={{ marginBottom: '0.5rem', display: 'block', fontWeight: 500 }}>
                Station Barcode
              </Label>
              <Input
                id="station-barcode"
                placeholder="Scan or enter: MPL1 MPS20"
                value={stationBarcode}
                onChange={(e) => setStationBarcode(e.target.value.toUpperCase())}
                onKeyPress={(e) => e.key === 'Enter' && handleStep2Submit()}
                autoFocus
                style={{ fontSize: '1rem', padding: '0.75rem', textTransform: 'uppercase' }}
                data-testid="direct-step2-station-scan"
              />
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#64748B' }}>
                Format: {selectedMPL} MPS## (e.g., {selectedMPL} MPS01, {selectedMPL} MPS20)
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Button 
                variant="outline" 
                onClick={() => setStep(1)} 
                style={{ flex: 1 }}
                data-testid="direct-step2-back-btn"
              >
                Back
              </Button>
              <Button 
                onClick={handleStep2Submit} 
                disabled={loading}
                style={{ flex: 2 }}
                data-testid="direct-step2-continue-btn"
              >
                Continue to Workflow
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DirectStartPacking;
