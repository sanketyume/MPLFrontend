import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { LayoutDashboard, Package, BarChart3, FileText, Camera, Scale, Printer, CheckCircle, AlertCircle, ArrowRight, ArrowLeft, Shield, User, Clock, Scan } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import ImprovedBarcodeScanner from '../components/ImprovedBarcodeScanner';
import MobileCameraCapture from '../components/MobileCameraCapture';


const PACKING_STEPS = [
  { num: 1, name: 'Select MPL', type: 'mpl_select', description: 'Confirm MPL line for packing' },
  { num: 2, name: 'Scan Station Barcode', type: 'scan', scanType: 'STATION', description: 'Scan station barcode (e.g., MPL1 MPS20)' },
  { num: 3, name: 'Identify Coil (Pre-Weighing)', type: 'scan', scanType: 'COIL', description: 'Scan coil barcode to bind identity (e.g., 24AC40002 3.6X1250X1500 23.6)' },
  { num: 4, name: 'Take Bare (Net) Weight', type: 'weight', weightType: 'NET', description: 'Enter net weight (baseline must be tied to identity)' },
  { num: 5, name: 'Place Coil on Manual Station', type: 'confirm', description: 'Physical control matches digital lock' },
  { num: 6, name: 'Remove Duplicate ID Barcode', type: 'confirm', description: 'Remove ID sticker (duplicate of OD)' },
  { num: 7, name: 'Park ID Sticker on Station Board', type: 'confirm', description: 'Paste ID sticker on station board for custody' },
  { num: 8, name: 'Link Coil ↔ Station (Tri-Scan)', type: 'multi_scan', scanTypes: ['ID', 'STATION', 'OD'], scanCount: 3, description: 'Scan: ID on board + Station + OD on coil (verify identity chain)' },
  { num: 9, name: 'System Validation', type: 'validation', description: 'Validate labels, link, identity chain' },
  { num: 10, name: 'Photo Evidence (Bare Stage)', type: 'photo', description: 'Capture 2+ photos: (1) OD on coil + (2) ID on board (both readable)' },
  { num: 11, name: 'Start Packing to Metal Jacketing', type: 'confirm', description: 'Progress only after identity & evidence locked' },
  { num: 12, name: 'Acknowledge Ready for Metal Jacketing', type: 'confirm', description: 'Explicit human checkpoint' },
  { num: 13, name: 'Move ID Sticker to Metal Jacket', type: 'confirm', description: 'Keep continuous identity from bare coil to jacket' },
  { num: 14, name: 'Write Coil Details on Jacket', type: 'manual_entry', description: 'Write CoilNo, Thickness, Width (human-readable must mirror machine-readable)' },
  { num: 15, name: 'Scan Jacket + OD (Duo-Scan)', type: 'multi_scan', scanTypes: ['JACKET', 'OD'], scanCount: 2, description: 'Scan: Metal Jacket sticker + Coil OD (identity chain)' },
  { num: 16, name: 'System Validation', type: 'validation', description: 'Sequence & consistency validation' },
  { num: 17, name: 'Photo Evidence (Jacket Stage)', type: 'photo', description: 'Photo showing jacket label + OD on coil (readable)' },
  { num: 18, name: 'Mark Complete Packing (Pre-Gross)', type: 'confirm', description: 'Formal checkpoint before weight closure' },
  { num: 19, name: 'Lift Coil to Gross Weight Station', type: 'confirm', description: 'Control flow; prevent station congestion' },
  { num: 20, name: 'Scan Jacket + Gross Weight', type: 'multi_scan_weight', scanTypes: ['JACKET'], scanCount: 1, weightType: 'GROSS', description: 'Scan jacket + capture gross weight (tolerance: ±2%)' },
  { num: 21, name: 'Move to FG Label Pasting Station', type: 'confirm', description: 'Final labeling in controlled zone' },
  { num: 22, name: 'Generate Final FG Sticker', type: 'label', description: 'Create unique shipping identity after weights confirmed' },
  { num: 23, name: 'Scan FG + Jacket (Duo-Scan)', type: 'multi_scan', scanTypes: ['FG', 'JACKET'], scanCount: 2, description: 'Bind new shipping identity to coil identity' },
  { num: 24, name: 'System Validation', type: 'validation', description: 'Final FG & Jacket validation' },
  { num: 25, name: 'Paste FG Sticker on Coil', type: 'confirm', description: 'Physical label must match validated digital state' },
  { num: 26, name: 'Photo Final Evidence', type: 'photo', description: 'Photo of FG label on coil (readable, watermarked)' },
  { num: 27, name: 'Close Session & Release Station', type: 'confirm', description: 'Final audit, unlock station, proceed to next coil' }
];

// Weighing station options for Steps 4 and 20
const WEIGHING_STATIONS = ['WS-1', 'WS-2', 'WS-3', 'WS-4'];

function StationWorkflow() {
  const { workOrderId } = useParams();
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [workOrder, setWorkOrder] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [scanValue, setScanValue] = useState('');
  const [weightValue, setWeightValue] = useState('');
  const [weightUnit, setWeightUnit] = useState('MT'); // NEW: Weight unit (MT or KG)
  const [weighingStation, setWeighingStation] = useState(''); // NEW: Track weighing station for Steps 4 & 20
  const [photoFiles, setPhotoFiles] = useState([]);
  const [uploadedPhotos, setUploadedPhotos] = useState([]);
  const [selectedPhotoPreview, setSelectedPhotoPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [validationStatus, setValidationStatus] = useState(null);
  const [validationRunning, setValidationRunning] = useState(false);
  const [validationRequired, setValidationRequired] = useState(false); // NEW: Track if validation must be run
  const [canSkipValidation, setCanSkipValidation] = useState(false); // NEW: Can use previous validation results
  const [materials, setMaterials] = useState(null);
  const [stepData, setStepData] = useState({ scans: [], photos: [], weights: [], step_executions: [] }); // Added step_executions
  const [parsedBarcode, setParsedBarcode] = useState(null);
  const [multiScans, setMultiScans] = useState([]); // Array of {type, barcode}
  const [currentScanIndex, setCurrentScanIndex] = useState(0);
  const [showSupervisorModal, setShowSupervisorModal] = useState(false);
  const [supervisorPin, setSupervisorPin] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [manualData, setManualData] = useState({ coilNo: '', thickness: '', width: '' });
  const [generatedFgCode, setGeneratedFgCode] = useState(null);
  const [fgLabelData, setFgLabelData] = useState(null);
  const [fgLabelExists, setFgLabelExists] = useState(false);
  const [showFgPreview, setShowFgPreview] = useState(false);
  const [selectedMpl, setSelectedMpl] = useState(''); // NEW: Track selected MPL for Step 1
  const [fgGenerating, setFgGenerating] = useState(false);
  const [fgPrinting, setFgPrinting] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [showCameraCapture, setShowCameraCapture] = useState(false);
  const [isMobile, setIsMobile] = useState(false);


  useEffect(() => {
    fetchWorkOrder();
    fetchStepData();
    
    // Detect mobile device
    const checkMobile = () => {
      const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
                     window.innerWidth <= 768;
      setIsMobile(mobile);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, [workOrderId]);

  useEffect(() => {
    if (workOrder) {
      loadStepData();
    }
  }, [currentStep, workOrder]);

  const loadStepData = async () => {
    try {
      // ✅ CRITICAL: Clear all local state FIRST before loading from database
      // This ensures what you see is ALWAYS what's in the database
      setScanValue('');
      setWeightValue('');
      setWeighingStation('');
      setMultiScans([]);
      setCurrentScanIndex(0);
      setManualData({ coilNo: '', thickness: '', width: '' });
      // NOTE: Do NOT clear uploadedPhotos here - it's managed by fetchPhotosForStep()
      // setUploadedPhotos([]); 
      setParsedBarcode(null);
      
      const response = await axios.get(`${API}/packing/step-data/${workOrderId}/${currentStep}`);
      const data = response.data;
      
      // Set step data
      setStepData(data);
      
      const step = PACKING_STEPS.find(s => s.num === currentStep);
      
      // For single scan steps (Steps 2, 3), populate scanValue
      if (step && step.type === 'scan') {
        if (data.scans && data.scans.length > 0) {
          const scan = data.scans.find(s => s.step_number === currentStep);
          if (scan) {
            setScanValue(scan.barcode);
            // Parse barcode if it's Step 3 or 8
            if (currentStep === 3 || currentStep === 8) {
              parseCoilBarcode(scan.barcode);
            }
            toast.info(`Previously saved data loaded: ${scan.barcode}`, { autoClose: 2000 });
          } else {
            // No scan found for this step - already cleared above
            setScanValue('');
          }
        } else {
          // No scans at all - already cleared above
          setScanValue('');
        }
      }
      
      // For multi-scan steps (Steps 8, 15, 20, 23), populate multiScans array
      if (step && (step.type === 'multi_scan' || step.type === 'multi_scan_weight') && data.scans && data.scans.length > 0) {
        const scanObjects = data.scans.map(s => ({ type: s.scan_type, barcode: s.barcode }));
        setMultiScans(scanObjects);
        setCurrentScanIndex(scanObjects.length);
        toast.info(`Previously saved scans loaded (${scanObjects.length}/${step.scanCount})`, { autoClose: 2000 });
      }
      
      // For weight steps (Steps 4, 20), populate weight value and weighing station
      if (step && (step.type === 'weight' || step.type === 'multi_scan_weight')) {
        const weightRecord = data.weights && data.weights.find(w => w.weight_type === step.weightType);
        if (weightRecord) {
          // Use input_value and input_unit if available (for correct display)
          const displayValue = weightRecord.input_value || weightRecord.weight_value;
          const displayUnit = weightRecord.input_unit || 'MT';
          
          setWeightValue(displayValue.toString());
          setWeightUnit(displayUnit);  // Set the unit selector to original input unit
          
          if (weightRecord.weighing_station) {
            setWeighingStation(weightRecord.weighing_station);
          }
          
          toast.info(`Previously saved weight loaded: ${displayValue}${displayUnit} at ${weightRecord.weighing_station || 'unknown station'}`, { autoClose: 2000 });
        }
      }
      
      // For photo steps (Steps 10, 17, 26), photos are loaded by fetchPhotosForStep()
      // which is called in a separate useEffect (line 272-276)
      // No action needed here to prevent race conditions
      
      // For manual entry step (Step 14), populate manual data
      if (step && step.type === 'manual_entry') {
        console.log('[DEBUG] Step 14 - data.manual_data:', data.manual_data);
        if (data.manual_data) {
          setManualData({
            coilNo: data.manual_data.coilNo || '',
            thickness: data.manual_data.thickness || '',
            width: data.manual_data.width || ''
          });
          toast.info('Previously saved manual data loaded', { autoClose: 2000 });
        } else {
          console.log('[WARNING] Step 14 - No manual_data found in response');
          // Keep empty state (already cleared at the beginning)
        }
      }
      
      // For validation steps (Steps 9, 16, 24), no data to load but can re-validate
      if (step && step.type === 'validation') {
        toast.info('Click "Run Validation" to re-check', { autoClose: 2000 });
      }
      
      // For label generation step (Step 22), check if FG label already generated
      if (step && step.type === 'label' && data.fg_label) {
        toast.info(`FG Label already generated: ${data.fg_label}`, { autoClose: 3000 });
      }
      
      // For confirm steps (Steps 5-7, 11-13, 18-19, 21, 25, 27), show confirmation status
      if (step && step.type === 'confirm') {
        if (data.confirmed || workOrder.current_step > currentStep) {
          toast.info('Step previously confirmed - you can re-confirm or proceed', { autoClose: 2000 });
        }
      }
      
      // For MPL select step (Step 1), populate and show current MPL
      if (step && step.type === 'mpl_select' && workOrder.assigned_mpl) {
        setSelectedMpl(workOrder.assigned_mpl); // Auto-populate with saved MPL
        toast.info(`Current MPL: ${workOrder.assigned_mpl}`, { autoClose: 2000 });
      }
      
    } catch (error) {
      console.error('Failed to load step data:', error);
    }
  };

  // Load FG Label data for Step 22
  const loadFgLabel = async () => {
    try {
      const response = await axios.get(`${API}/packing/fg-label/${workOrderId}`);
      if (response.data.exists) {
        setFgLabelData(response.data.label);
        setFgLabelExists(true);
        setGeneratedFgCode(response.data.label.fg_code);
      } else {
        const labelData = response.data.label_data;
        setFgLabelData(labelData);
        setFgLabelExists(false);
        
        // Check if customer and order_number are missing
        if (!labelData.customer || !labelData.order_number) {
          const missingFields = [];
          if (!labelData.customer) missingFields.push('Customer Name');
          if (!labelData.order_number) missingFields.push('Order Number');
          
          // Show warning toast
          toast.warning(
            `⚠️ Missing required information: ${missingFields.join(', ')}. Please update coil details before generating FG label.`,
            { duration: 5000 }
          );
          
          // Show detailed alert
          setTimeout(() => {
            alert(
              `⚠️ INCOMPLETE COIL INFORMATION\n\n` +
              `Missing Required Fields:\n` +
              `${missingFields.map(f => `• ${f}`).join('\n')}\n\n` +
              `You can preview the label, but generation will be BLOCKED until these fields are filled.\n\n` +
              `Action Required:\n` +
              `1. Go to Work Orders page\n` +
              `2. Find coil ${labelData.coil_id} in the list\n` +
              `3. Click 3-dot menu (⋮) → Edit Coil\n` +
              `4. Enter ${missingFields.join(' and ')}\n` +
              `5. Save and return to this step\n\n` +
              `Note: Customer and Order information is mandatory for FG labels.`
            );
          }, 100);
        }
      }
    } catch (error) {
      console.error('Failed to load FG label:', error);
      toast.error(error.response?.data?.detail || "Failed to load FG label data");
    }
  };

  const generateFgLabel = async (regenerate = false) => {
    // Check if customer and order_number are present before generating
    if (!fgLabelData?.customer || !fgLabelData?.order_number) {
      const missingFields = [];
      if (!fgLabelData?.customer) missingFields.push('Customer Name');
      if (!fgLabelData?.order_number) missingFields.push('Order Number');
      
      toast.error(
        `⚠️ Cannot generate FG Label!\n\nMissing required fields: ${missingFields.join(', ')}\n\nPlease update coil details in Work Orders page (3-dot menu → Edit Coil) and retry.`,
        { duration: 6000 }
      );
      
      // Show detailed alert
      alert(
        `⚠️ FG LABEL GENERATION BLOCKED\n\n` +
        `Missing Required Information:\n` +
        `${missingFields.map(f => `• ${f}`).join('\n')}\n\n` +
        `Action Required:\n` +
        `1. Go to Work Orders page\n` +
        `2. Find coil ${fgLabelData?.coil_id || 'in the list'}\n` +
        `3. Click 3-dot menu (⋮) → Edit Coil\n` +
        `4. Enter Customer Name and Order Number\n` +
        `5. Save and return to this step\n` +
        `6. Retry FG Label generation\n\n` +
        `Note: Customer and Order information is mandatory for FG labels.`
      );
      return;
    }

    // Show confirmation dialog for regeneration
    if (regenerate && generatedFgCode) {
      const confirmed = window.confirm(
        `⚠️ REGENERATE FG LABEL\n\n` +
        `Current FG Code: ${generatedFgCode}\n\n` +
        `This will:\n` +
        `• Generate a NEW FG code\n` +
        `• Mark old FG as superseded in audit log\n` +
        `• Require REPRINTING the label\n` +
        `• Old printed label must be removed from coil\n\n` +
        `Reason for regeneration:\n` +
        `✓ Weight correction\n` +
        `✓ Data correction\n` +
        `✓ Quality control requirement\n\n` +
        `Continue with regeneration?`
      );
      
      if (!confirmed) {
        return; // User cancelled
      }
    }

    setFgGenerating(true);
    try {
      const response = await axios.post(
        `${API}/packing/fg-label/generate/${workOrderId}?regenerate=${regenerate}`
      );
      
      const oldFgCode = response.data.old_fg_code;
      const newFgCode = response.data.fg_label.fg_code;
      
      // After generation, reload the FG label to get fresh data from database
      // This ensures we get the latest weights and all updated information
      await loadFgLabel();
      
      // Show success message with print reminder
      if (regenerate && oldFgCode) {
        toast.success(
          `🎉 FG Label Regenerated Successfully!\n\n` +
          `Old FG Code: ${oldFgCode} (superseded)\n` +
          `New FG Code: ${newFgCode}\n\n` +
          `⚠️ IMPORTANT NEXT STEPS:\n` +
          `1. ✓ Print new label immediately\n` +
          `2. ✓ Remove old label from coil\n` +
          `3. ✓ Cross out or destroy old label\n` +
          `4. ✓ Paste new label on coil`,
          { 
            duration: 15000,
            position: 'top-center'
          }
        );
        
        // Also show browser alert for critical action
        setTimeout(() => {
          alert(
            `✅ NEW FG LABEL GENERATED\n\n` +
            `New FG Code: ${newFgCode}\n` +
            `Old FG Code: ${oldFgCode} (superseded)\n\n` +
            `🚨 CRITICAL ACTION REQUIRED:\n\n` +
            `1. Print new label RIGHT NOW\n` +
            `2. Locate old label on coil\n` +
            `3. Remove and destroy old label\n` +
            `4. Paste new label on coil\n\n` +
            `⚠️ Using old label will cause quality issues!\n\n` +
            `Click OK to acknowledge.`
          );
        }, 500);
      } else {
        toast.success(
          `✅ FG Label Generated: ${newFgCode}\n\nPlease print and paste the label on the coil.`,
          { duration: 8000 }
        );
      }
    } catch (error) {
      console.error('Failed to generate FG label:', error);
      toast.error(error.response?.data?.detail || "Failed to generate FG label");
    } finally {
      setFgGenerating(false);
    }
  };

  const printFgLabel = async () => {
    setFgPrinting(true);
    try {
      const response = await axios.post(`${API}/packing/fg-label/print/${workOrderId}`);
      toast.success(`FG Label sent to printer. Job ID: ${response.data.printer_response.job_id}`);
      // Reload to update print count
      await loadFgLabel();
    } catch (error) {
      console.error('Failed to print FG label:', error);
      toast.error(error.response?.data?.detail || "Failed to print FG label");
    } finally {
      setFgPrinting(false);
    }
  };

  useEffect(() => {
    if (workOrderId && currentStep === 22) {
      loadFgLabel();
    }
  }, [workOrderId, currentStep]);

  useEffect(() => {
    // Fetch photos when on a photo step
    const step = PACKING_STEPS.find(s => s.num === currentStep);
    if (step?.type === 'photo') {
      fetchPhotosForStep(currentStep);
    }
    // Reset validation status when step changes
    if (step?.type === 'auto') {
      setValidationStatus(null);
    }
    
    // NEW: Check validation status for validation steps (9, 16, 24)
    if (step?.type === 'validation') {
      checkValidationStatus();
    }
    
    // NOTE: Data loading is handled by loadStepData() in the useEffect above (line 100-104)
    // We removed duplicate loadPreviousStepData call to prevent race conditions
  }, [currentStep]);

  // ✅ NOTE: loadPreviousStepData has been removed as it's now redundant
  // All data loading is handled by loadStepData() which loads directly from database
  // This ensures what you see is always what's saved in the database

  const fetchPhotosForStep = async (stepNumber) => {
    try {
      const response = await axios.get(`${API}/packing/photos/${workOrderId}/${stepNumber}`);
      setUploadedPhotos(response.data || []);
    } catch (error) {
      console.error('Failed to fetch photos', error);
      setUploadedPhotos([]);
    }
  };

  const checkValidationStatus = async () => {
    try {
      const response = await axios.get(`${API}/packing/validation-status/${workOrderId}/${currentStep}`);
      const status = response.data;
      
      console.log(`[DEBUG] Validation status for Step ${currentStep}:`, status);
      
      setValidationRequired(status.validation_required);
      setCanSkipValidation(status.can_skip_validation);
      
      if (status.validation_required) {
        // Clear previous validation results
        setValidationStatus(null);
        
        // Show warning about changed steps
        if (status.changed_steps && status.changed_steps.length > 0) {
          toast.warning(
            `⚠️ Changes detected in steps ${status.changed_steps.join(', ')}. Please run validation again!`,
            { autoClose: 5000 }
          );
        } else {
          toast.info(`Validation required for Step ${currentStep}`, { autoClose: 3000 });
        }
      } else {
        // Can use previous validation results
        if (status.last_validation && status.last_validation.validation_results) {
          setValidationStatus({
            validation_passed: true,
            validation_results: JSON.parse(status.last_validation.validation_results)
          });
          toast.success('✅ Previous validation still valid - you can proceed or re-validate', { autoClose: 4000 });
        }
      }
    } catch (error) {
      console.error('Failed to check validation status:', error);
      // Default to requiring validation if check fails
      setValidationRequired(true);
      setCanSkipValidation(false);
    }
  };

  const parseCoilBarcode = (barcode) => {
    // Format: "24AC40002 3.6X1250X1500 23.6"
    const pattern = /^(\S+)\s+([\d.]+)X([\d.]+)X([\d.]+)\s+([\d.]+)$/;
    const match = barcode.match(pattern);
    
    if (match) {
      setParsedBarcode({
        coilId: match[1],
        thickness: parseFloat(match[2]),
        width: parseFloat(match[3]),
        diameter: parseFloat(match[4]),
        weight: parseFloat(match[5])
      });
    } else {
      setParsedBarcode(null);
    }
  };

  const fetchStepData = async () => {
    try {
      const response = await axios.get(`${API}/packing/step-data/${workOrderId}`);
      setStepData(response.data);
    } catch (error) {
      console.error('Failed to fetch step data', error);
    }
  };

  const fetchWorkOrder = async () => {
    try {
      const response = await axios.get(`${API}/work-orders`);
      const wo = response.data.find(w => w.id === workOrderId);
      if (wo) {
        setWorkOrder(wo);
        // If packing just started (step 3), it means Steps 1 & 2 were done in wizard
        // If resuming (step > 3), load from current step
        setCurrentStep(wo.current_step);
        
        // Fetch materials after step 8 (or if already past it)
        if (wo.current_step >= 9 && wo.coil?.packing_style) {
          fetchMaterials(wo.coil.packing_style);
        }
      }
    } catch (error) {
      console.error('Failed to fetch work order', error);
    }
  };

  const fetchMaterials = async (packingStyle) => {
    try {
      const response = await axios.get(`${API}/packing-styles/${packingStyle}/materials`);
      setMaterials(response.data);
    } catch (error) {
      console.error('Failed to fetch materials', error);
    }
  };

  const executeStep = async (withOverride = false) => {
    const step = PACKING_STEPS.find(s => s.num === currentStep);
    if (!step) return;

    const stepDataPayload = {
      work_order_id: workOrderId,
      step_number: currentStep,
      data: {}
    };

    // Add supervisor override if present
    if (withOverride && supervisorPin && overrideReason) {
      stepDataPayload.supervisor_override = {
        pin: supervisorPin,
        reason: overrideReason
      };
    }

    // Validate based on step type
    if (step.type === 'mpl_select') {
      if (!selectedMpl) {
        toast.error('Please select an MPL');
        return;
      }
      stepDataPayload.data.mpl = selectedMpl;
    }

    if (step.type === 'scan') {
      if (!scanValue) {
        toast.error('Please enter scan value');
        return;
      }
      stepDataPayload.data.scan = scanValue;
      stepDataPayload.data.scan_type = step.scanType;
    }

    if (step.type === 'multi_scan' || step.type === 'multi_scan_weight') {
      // Multi-scan step - collect all scans
      if (multiScans.length < step.scanCount) {
        toast.error(`Please complete all ${step.scanCount} scans`);
        return;
      }
      // multiScans already contains {type, barcode} objects
      stepDataPayload.data.scans = multiScans;
    }

    if (step.type === 'weight' || step.type === 'multi_scan_weight') {
      if (!weightValue) {
        toast.error('Please enter weight value');
        return;
      }
      if (!weighingStation) {
        toast.error('Please select a weighing station');
        return;
      }
      stepDataPayload.data.weight = parseFloat(weightValue);
      stepDataPayload.data.weight_unit = weightUnit; // NEW: Include weight unit (MT or KG)
      stepDataPayload.data.weight_type = step.weightType;
      stepDataPayload.data.weighing_station = weighingStation; // NEW: Include weighing station
    }

    if (step.type === 'photo') {
      if (uploadedPhotos.length === 0) {
        toast.error('Please upload at least one photo before proceeding');
        return;
      }
      
      // Step 10 requires minimum 2 photos (OD on coil + ID on board)
      if (currentStep === 10 && uploadedPhotos.length < 2) {
        toast.error('Step 10 requires minimum 2 photos: (1) OD on coil + (2) ID on board');
        return;
      }
      
      // Step 17 requires minimum 2 photos (jacket label + OD on coil)
      if (currentStep === 17 && uploadedPhotos.length < 2) {
        toast.error('Step 17 requires minimum 2 photos: (1) Jacket label + (2) OD on coil');
        return;
      }
      
      // Step 26 requires minimum 1 photo (FG label on coil)
      if (currentStep === 26 && uploadedPhotos.length < 1) {
        toast.error('Step 26 requires minimum 1 photo of complete packaged coil with FG label visible');
        return;
      }
    }

    if (step.type === 'manual_entry') {
      if (!manualData.coilNo || !manualData.thickness || !manualData.width) {
        toast.error('Please fill in all manual entry fields');
        return;
      }
      stepDataPayload.data.manual_data = manualData;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/packing/execute-step`, stepDataPayload);
      
      // Handle warnings
      if (response.data.warnings && response.data.warnings.length > 0) {
        response.data.warnings.forEach(w => toast.warning(w, { duration: 8000 }));
      }

      // Handle weight warning from Step 3
      if (currentStep === 3 && response.data.weight_warning) {
        setTimeout(() => {
          alert(response.data.weight_warning);
          toast.warning('Weight difference detected - verify in Step 4', { duration: 10000 });
        }, 500);
      }

      // Handle FG code generation in Step 22
      if (currentStep === 22 && response.data.fg_code) {
        setGeneratedFgCode(response.data.fg_code);
        toast.success(`FG Code Generated: ${response.data.fg_code}`);
      }

      // Handle validation results
      if (response.data.validation_results) {
        const validationData = {
          ...response.data,
          validation_passed: response.data.validation_passed ?? response.data.validation_results.every(v => v.passed)
        };
        setValidationStatus(validationData);
        
        // Show toast based on validation result
        if (validationData.validation_passed) {
          toast.success(`✅ All ${response.data.validation_results.length} validations passed!`, { duration: 5000 });
        } else {
          const failedCount = response.data.validation_results.filter(v => !v.passed).length;
          toast.error(`❌ ${failedCount} validation(s) failed. Please review.`, { duration: 5000 });
        }
      } else if (response.data.audit_results) {
        const auditData = {
          ...response.data,
          validation_passed: response.data.validation_passed ?? response.data.audit_results.every(v => v.passed)
        };
        setValidationStatus(auditData);
        
        // Show toast based on audit result
        if (auditData.validation_passed) {
          toast.success(`✅ All ${response.data.audit_results.length} audit checks passed!`, { duration: 5000 });
        } else {
          const failedCount = response.data.audit_results.filter(v => !v.passed).length;
          toast.error(`❌ ${failedCount} audit check(s) failed. Please review.`, { duration: 5000 });
        }
      } else if (!response.data.validation_results && !response.data.audit_results) {
        // Only show generic success if not a validation step
        toast.success(response.data.message);
      }
      
      // Clear inputs
      setScanValue('');
      setWeightValue('');
      setWeighingStation(''); // NEW: Clear weighing station
      setPhotoFiles([]);
      setMultiScans([]);
      setCurrentScanIndex(0);
      setSupervisorPin('');
      setOverrideReason('');
      setShowSupervisorModal(false);
      setManualData({ coilNo: '', thickness: '', width: '' });

      if (response.data.completed) {
        toast.success('Packing completed! Station released.');
        setTimeout(() => navigate(`/mpl/${workOrder.assigned_mpl}`), 1500);
      } else {
        setCurrentStep(response.data.next_step);
        fetchWorkOrder();
      }
    } catch (error) {
      const errorDetail = error.response?.data?.detail || 'Failed to execute step';
      
      console.error('Execute step error:', {
        step: currentStep,
        errorDetail,
        fullError: error.response?.data
      });
      
      // Check if override is possible
      const isOverridable = errorDetail.includes('Supervisor override required') || 
                           errorDetail.includes('TOLERANCE VIOLATION') ||
                           errorDetail.includes('BARCODE DUPLICATE');
      
      if (isOverridable && !withOverride) {
        // Show supervisor modal
        toast.error('Validation failed. Supervisor override available.');
        setShowSupervisorModal(true);
      } else {
        // Show detailed error in alert for critical validation failures
        if ((currentStep === 3 || currentStep === 8 || currentStep === 15 || currentStep === 20 || currentStep === 23) && 
            (errorDetail.includes('MISMATCH') || errorDetail.includes('IDENTITY CHAIN') || errorDetail.includes('not in work order list'))) {
          alert(errorDetail);
        }
        
        toast.error(errorDetail.split('\n')[0], { duration: 6000 }); // Show first line in toast
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoFilesChange = (e) => {
    const files = Array.from(e.target.files);
    setPhotoFiles([...photoFiles, ...files]);
  };

  const uploadPhotos = async () => {
    if (photoFiles.length === 0) {
      toast.error('Please select photos to upload');
      return;
    }

    setUploading(true);
    let successCount = 0;
    
    for (const file of photoFiles) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        await axios.post(`${API}/packing/upload-photo/${workOrderId}?step_number=${currentStep}`, formData);
        successCount++;
      } catch (error) {
        toast.error(`Failed to upload ${file.name}`);
      }
    }

    if (successCount > 0) {
      toast.success(`${successCount} photo(s) uploaded successfully`);
      setPhotoFiles([]);
      await fetchPhotosForStep(currentStep);
    }
    
    setUploading(false);
  };

  const deletePhoto = async (photoId) => {
    if (!window.confirm('Delete this photo?')) return;
    
    try {
      await axios.delete(`${API}/packing/photo/${photoId}`);
      toast.success('Photo deleted');
      await fetchPhotosForStep(currentStep);
    } catch (error) {
      toast.error('Failed to delete photo');
    }
  };

  const removePhotoFromQueue = (index) => {
    setPhotoFiles(photoFiles.filter((_, i) => i !== index));
  };

  const pausePacking = async () => {
    try {
      await axios.post(`${API}/packing/pause/${workOrderId}`);
      toast.success('Packing paused - You can resume later');
      await fetchWorkOrder(); // Refresh to show paused status
    } catch (error) {
      toast.error('Failed to pause packing');
    }
  };

  const resumePacking = async () => {
    try {
      await axios.post(`${API}/packing/resume/${workOrderId}`);
      toast.success('Packing resumed');
      await fetchWorkOrder(); // Refresh to show in progress status
    } catch (error) {
      toast.error('Failed to resume packing');
    }
  };

  const abortPacking = async () => {
    const reason = prompt('Enter reason for aborting:');
    if (!reason) return;

    try {
      await axios.post(`${API}/packing/abort/${workOrderId}?reason=${encodeURIComponent(reason)}`);
      toast.success('Packing aborted');
      navigate(`/mpl/${workOrder.assigned_mpl}`);
    } catch (error) {
      toast.error('Failed to abort packing');
    }
  };

  const addMultiScan = () => {
    const step = PACKING_STEPS.find(s => s.num === currentStep);
    if (!step || (!step.type.includes('multi_scan'))) return;

    if (!scanValue.trim()) {
      toast.error('Please enter scan value');
      return;
    }

    if (multiScans.length >= step.scanCount) {
      toast.error(`Maximum ${step.scanCount} scans allowed`);
      return;
    }

    // Determine which scan type is needed next based on what's already scanned
    const scannedTypes = multiScans.map(s => s.type);
    const nextType = step.scanTypes.find(t => !scannedTypes.includes(t));
    
    if (!nextType) {
      toast.error('All required scan types already completed');
      return;
    }

    const newScan = { type: nextType, barcode: scanValue.trim() };
    setMultiScans([...multiScans, newScan]);
    setScanValue('');
    setCurrentScanIndex(multiScans.length + 1);
    toast.success(`Scan ${multiScans.length + 1}/${step.scanCount} added: ${nextType}`);
  };

  const removeMultiScan = async (index) => {
    const step = PACKING_STEPS.find(s => s.num === currentStep);
    if (!step) return;
    
    const scanToRemove = multiScans[index];
    if (!scanToRemove) return;
    
    const scanType = scanToRemove.type;
    
    // Confirm deletion
    if (!window.confirm(`Delete ${scanType} scan? You will need to rescan it.`)) {
      return;
    }
    
    try {
      // Try to delete from database (might not exist if not yet saved)
      await axios.delete(`${API}/packing/delete-scan/${workOrderId}/${currentStep}/${scanType}`);
      toast.success(`${scanType} scan removed. You can rescan ${scanType} now.`);
    } catch (error) {
      console.error('Error deleting scan:', error);
      // Even if deletion fails (scan not in DB yet), still show success since we're removing from UI
      toast.success(`${scanType} scan removed from current session. You can rescan ${scanType} now.`);
    }
    
    // Remove from UI state by filtering out the specific scan
    setMultiScans(multiScans.filter((_, i) => i !== index));
    setCurrentScanIndex(Math.max(0, multiScans.length - 2));
  };

  const handleSupervisorOverride = () => {
    if (!supervisorPin || !overrideReason) {
      toast.error('Please provide PIN and reason');
      return;
    }
    executeStep(true);
  };

  // Barcode scanner handlers
  const handleOpenBarcodeScanner = () => {
    setShowBarcodeScanner(true);
  };

  const handleBarcodeScanSuccess = (barcode) => {
    const step = PACKING_STEPS.find(s => s.num === currentStep);
    
    if (step && (step.type === 'multi_scan' || step.type === 'multi_scan_weight')) {
      // For multi-scan steps, add to array with proper type
      if (multiScans.length < step.scanCount) {
        // Determine which scan type is needed next
        const scannedTypes = multiScans.map(s => s.type);
        const nextType = step.scanTypes.find(t => !scannedTypes.includes(t));
        
        if (nextType) {
          const newScan = { type: nextType, barcode: barcode };
          setMultiScans([...multiScans, newScan]);
          setCurrentScanIndex(multiScans.length + 1);
          toast.success(`Scan ${multiScans.length + 1}/${step.scanCount} added: ${nextType}`);
        }
      }
    } else {
      // For single scan steps
      setScanValue(barcode);
      toast.success('Barcode scanned successfully');
    }
    
    setShowBarcodeScanner(false);
  };

  const handleCloseBarcodeScanner = () => {
    setShowBarcodeScanner(false);
  };

  // Camera capture handlers
  const handleOpenCamera = () => {
    setShowCameraCapture(true);
  };

  const handlePhotoCapture = async (file) => {
    setShowCameraCapture(false);
    
    // Upload photo immediately
    try {
      const formData = new FormData();
      formData.append('file', file);
      await axios.post(`${API}/packing/upload-photo/${workOrderId}?step_number=${currentStep}`, formData);
      toast.success('Photo uploaded successfully');
      await fetchPhotosForStep(currentStep);
    } catch (error) {
      toast.error('Failed to upload photo');
      console.error('Photo upload error:', error);
    }
  };

  const handleCloseCamera = () => {
    setShowCameraCapture(false);
  };

  const runValidation = async () => {
    // For validation steps, call validation-only endpoint (doesn't progress)
    setValidationRunning(true);
    try {
      const response = await axios.post(`${API}/packing/validate-step/${workOrderId}/${currentStep}`);
      
      const validationData = {
        ...response.data,
        validation_passed: response.data.validation_passed
      };
      setValidationStatus(validationData);
      
      // NEW: Reset validation required flags after successful validation
      if (validationData.validation_passed) {
        setValidationRequired(false);
        setCanSkipValidation(true);
      }
      
      // Show toast based on validation result
      if (validationData.validation_passed) {
        toast.success(`✅ ${response.data.message}`, { duration: 5000 });
      } else {
        toast.error(`❌ ${response.data.message}`, { duration: 5000 });
      }
    } catch (error) {
      const errorDetail = error.response?.data?.detail || 'Validation failed';
      toast.error(errorDetail);
      setValidationStatus({
        validation_passed: false,
        validation_results: [{
          check: "System Error",
          passed: false,
          message: errorDetail
        }]
      });
    } finally {
      setValidationRunning(false);
    }
  };

  const goBack = async () => {
    // Allow navigation back through all steps
    if (currentStep === 1) {
      // From Step 1, go back to start-packing wizard
      toast.info('Going back to packing initialization');
      navigate('/start-packing', { state: { workOrder } });
      return;
    }

    try {
      const response = await axios.post(`${API}/packing/go-back/${workOrderId}?target_step=${currentStep - 1}`);
      setCurrentStep(response.data.current_step);
      toast.success(`Moved back to step ${response.data.current_step}`);
      fetchWorkOrder();
      fetchStepData();
    } catch (error) {
      toast.error('Failed to go back');
    }
  };

  const goToStep = async (targetStep) => {
    if (targetStep >= currentStep) {
      toast.error('Can only go back to previous steps');
      return;
    }

    if (!window.confirm(`Go back to step ${targetStep}? This will allow you to re-do this step.`)) {
      return;
    }

    try {
      const response = await axios.post(`${API}/packing/go-back/${workOrderId}?target_step=${targetStep}`);
      setCurrentStep(response.data.current_step);
      toast.success(`Moved to step ${response.data.current_step}`);
      fetchWorkOrder();
      fetchStepData();
    } catch (error) {
      toast.error('Failed to go to step');
    }
  };

  if (!workOrder) {
    return <div className="loading-screen">Loading work order...</div>;
  }

  const step = PACKING_STEPS.find(s => s.num === currentStep);
  const progress = (currentStep / 27) * 100;

  return (
    <div className="page-container" data-testid="station-workflow-page">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">MPL System</div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className="nav-item" data-testid="nav-dashboard">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          {(user?.role === 'PLANNER' || user?.role === 'ADMIN' || user?.role === 'SUPERVISOR') && (
            <Link to="/work-orders" className="nav-item" data-testid="nav-work-orders">
              <Package size={20} />
              Work Orders
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/user-administration" className="nav-item" data-testid="nav-user-admin">
              <Shield size={20} />
              User Administration
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link to="/shift-settings" className="nav-item" data-testid="nav-shift-settings">
              <Clock size={20} />
              Shift Settings
            </Link>
          )}
          <Link to="/profile" className="nav-item" data-testid="nav-profile">
            <User size={20} />
            Profile
          </Link>
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{user?.full_name?.charAt(0) || 'U'}</div>
            <div className="user-details">
              <h4>{user?.full_name}</h4>
              <p>{user?.role}</p>
            </div>
          </div>
          <button onClick={logout} className="logout-btn" data-testid="logout-btn">Logout</button>
        </div>
      </div>
      <div className="main-content">
        <div className="content-header">
          <div>
            <h1>Station Workflow</h1>
            <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '0.25rem' }}>
              {workOrder.assigned_mpl} - {workOrder.assigned_station} | Coil: {workOrder.coil_id}
              {workOrder.packing_status === 'PAUSED' && (
                <span style={{ 
                  marginLeft: '1rem', 
                  padding: '0.25rem 0.75rem', 
                  background: '#fef3c7', 
                  color: '#92400e', 
                  borderRadius: '9999px', 
                  fontSize: '0.75rem', 
                  fontWeight: 600 
                }}>
                  ⏸ PAUSED
                </span>
              )}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {workOrder.packing_status === 'PAUSED' ? (
              <Button onClick={resumePacking} data-testid="resume-btn" className="bg-green-600 hover:bg-green-700">
                Resume Packing
              </Button>
            ) : (
              <Button variant="outline" onClick={pausePacking} data-testid="pause-btn">Pause</Button>
            )}
            <Button variant="destructive" onClick={abortPacking} data-testid="abort-btn">Abort</Button>
          </div>
        </div>
        <div className="content-body">
          {/* Progress Bar */}
          <div className="card" style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Step {currentStep} of 27</span>
              <span style={{ fontSize: '0.875rem', color: '#64748B' }}>{progress.toFixed(0)}% Complete</span>
            </div>
            <div style={{ width: '100%', height: '12px', background: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #4A90E2 0%, #357ABD 100%)', transition: 'width 0.5s' }}></div>
            </div>
            
            {/* HIDDEN: Quick navigation to previous steps - Users should use Back/Next buttons only */}
            {/* Kept commented for future reference - uncomment below to restore jump functionality */}
            {/* 
            {currentStep >= 3 && (
              <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748B', alignSelf: 'center' }}>Jump to step:</span>
                {Array.from({ length: currentStep - 1 }, (_, i) => i + 3).filter(s => s >= 3).map(stepNum => (
                  <button
                    key={stepNum}
                    onClick={() => goToStep(stepNum)}
                    style={{
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.75rem',
                      background: '#EBF5FF',
                      color: '#4A90E2',
                      border: '1px solid #4A90E2',
                      borderRadius: '4px',
                      cursor: 'pointer'
                    }}
                    data-testid={`jump-to-step-${stepNum}`}
                  >
                    {stepNum}
                  </button>
                ))}
              </div>
            )}
            */}
          </div>

          {/* Materials Display */}
          {materials && currentStep >= 9 && (
            <div className="card" style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, #FEF3C7 0%, #FFFFFF 100%)', border: '2px solid #F59E0B' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', color: '#92400E' }}>
                Required Materials - {materials.name || workOrder.coil?.packing_style}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                {materials.materials?.map((material, index) => (
                  <div key={index} style={{ padding: '0.75rem', background: 'white', borderRadius: '8px', border: '1px solid #FDE68A' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem' }}>{material.item}</div>
                    <div style={{ fontSize: '0.75rem', color: '#92400E' }}>
                      {material.quantity} {material.uom}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step Card */}
          <div className="step-card" data-testid="step-card">
            <div className="step-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div className="step-number-badge">{currentStep}</div>
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>{step?.name}</h2>
                  <p style={{ color: '#64748B', fontSize: '0.875rem' }}>{step?.description}</p>
                </div>
              </div>
            </div>

            <div className="step-body">
              {/* Paused Status Banner */}
              {workOrder.packing_status === 'PAUSED' && (
                <div style={{ 
                  padding: '1.25rem', 
                  background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', 
                  border: '2px solid #f59e0b', 
                  borderRadius: '12px', 
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem'
                }}>
                  <div style={{ fontSize: '2rem' }}>⏸️</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: '#92400e', fontSize: '1.125rem', marginBottom: '0.25rem' }}>
                      Packing is Paused
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#92400e' }}>
                      This packing process has been paused. Click the "Resume Packing" button above to continue from where you left off.
                    </div>
                  </div>
                  <Button 
                    onClick={resumePacking} 
                    className="bg-green-600 hover:bg-green-700 shrink-0"
                  >
                    Resume Now
                  </Button>
                </div>
              )}
              
              {/* Show notification when viewing previously completed step */}
              {((step?.type === 'scan' && stepData.scans.find(s => s.step_number === currentStep)) ||
                (step?.type === 'weight' && stepData.weights.find(w => w.weight_type === step.weightType)) ||
                (step?.type === 'photo' && uploadedPhotos.length > 0)) && (
                <div style={{ 
                  padding: '1rem', 
                  background: '#EBF5FF', 
                  border: '2px solid #3B82F6', 
                  borderRadius: '8px', 
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}>
                  <div style={{ fontSize: '1.5rem' }}>ℹ️</div>
                  <div>
                    <div style={{ fontWeight: 600, color: '#1E40AF', marginBottom: '0.25rem' }}>
                      Previously Saved Data Loaded
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#1E40AF' }}>
                      You're viewing a previously completed step. The data below has been auto-loaded from the database for verification.
                      {step?.type === 'scan' && ' You can scan again to update.'}
                      {step?.type === 'weight' && ' You can enter a new weight to update.'}
                      {step?.type === 'photo' && ' You can upload additional photos or delete existing ones.'}
                    </div>
                  </div>
                </div>
              )}

              {step?.type === 'mpl_select' && (
                <div>
                  <Label htmlFor="mpl-select">Select Manual Packing Line</Label>
                  <select
                    id="mpl-select"
                    value={selectedMpl}
                    onChange={(e) => setSelectedMpl(e.target.value)}
                    style={{ 
                      width: '100%', 
                      padding: '0.75rem', 
                      borderRadius: '8px', 
                      border: selectedMpl === workOrder.assigned_mpl ? '2px solid #E2E8F0' : '2px solid #3B82F6', 
                      fontSize: '1rem', 
                      background: 'white',
                      cursor: 'pointer'
                    }}
                    data-testid="mpl-select-input"
                  >
                    <option value="">-- Select MPL --</option>
                    <option value="MPL1">MPL1 - Manual Packing Line 1</option>
                    <option value="MPL2">MPL2 - Manual Packing Line 2</option>
                    <option value="MPL3">MPL3 - Manual Packing Line 3</option>
                  </select>
                  
                  <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: '#EBF5FF', borderRadius: '8px', fontSize: '0.875rem', color: '#1E40AF' }}>
                    <strong>Currently Assigned MPL:</strong> {workOrder.assigned_mpl}<br/>
                    <strong>Station:</strong> {workOrder.assigned_station}
                    {selectedMpl && selectedMpl !== workOrder.assigned_mpl && (
                      <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: '#FEF3C7', color: '#92400E', borderRadius: '6px' }}>
                        ⚠️ You are changing MPL from <strong>{workOrder.assigned_mpl}</strong> to <strong>{selectedMpl}</strong>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step?.type === 'scan' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <Label htmlFor="scan-input">Scan Barcode</Label>
                    {scanValue && stepData.scans.find(s => s.step_number === step.num) && (
                      <span style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 600 }}>
                        ✓ Previously saved
                      </span>
                    )}
                  </div>
                  
                  {/* Mobile: Camera Scanner Button + Input */}
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <Input
                      id="scan-input"
                      placeholder="Scan or enter barcode"
                      value={scanValue}
                      onChange={(e) => {
                        setScanValue(e.target.value);
                        // Auto-parse barcode for Step 3 and Step 8 (Coil barcode)
                        if ((step.num === 3 || step.num === 8) && e.target.value) {
                          parseCoilBarcode(e.target.value);
                        }
                      }}
                      onKeyPress={(e) => e.key === 'Enter' && executeStep()}
                      autoFocus={!isMobile}
                      data-testid="scan-input"
                      style={scanValue && stepData.scans.find(s => s.step_number === step.num) ? { borderColor: '#10B981', borderWidth: '2px' } : {}}
                      className="flex-1"
                    />
                    {/* Camera Scan Button - Available on ALL devices (desktop with webcam + mobile) */}
                    <Button
                      onClick={handleOpenBarcodeScanner}
                      className="bg-blue-600 hover:bg-blue-700 shrink-0"
                      type="button"
                      title="Scan barcode with camera"
                    >
                      <Scan className="w-5 h-5" />
                    </Button>
                  </div>
                  <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#64748B' }}>
                    Expected format: {step.scanType === 'STATION' ? 'MPL1 MPS20' : (step.num === 3 || step.num === 8) ? '24AC40002 3.6X1250X1500 23.6' : 'Barcode string'}
                  </div>
                  
                  {/* Display parsed barcode data for Step 3 and Step 8 */}
                  {(step.num === 3 || step.num === 8) && parsedBarcode && (
                    <div style={{ marginTop: '1rem', padding: '1rem', background: '#F0FDF4', border: '2px solid #10B981', borderRadius: '8px' }}>
                      <h4 style={{ fontWeight: 600, marginBottom: '0.75rem', color: '#065F46' }}>📊 Scanned Coil Data vs Database</h4>
                      <div style={{ fontSize: '0.875rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem', fontWeight: 600, borderBottom: '1px solid #D1FAE5', paddingBottom: '0.5rem' }}>
                          <div>Parameter</div>
                          <div>Scanned</div>
                          <div>Database</div>
                          <div>Difference</div>
                        </div>
                        
                        {/* Coil ID */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.25rem', padding: '0.25rem', background: parsedBarcode.coilId !== workOrder.coil_id ? '#FEE2E2' : 'transparent', borderRadius: '4px' }}>
                          <div><strong>Coil ID:</strong></div>
                          <div style={{ color: parsedBarcode.coilId !== workOrder.coil_id ? '#DC2626' : 'inherit', fontWeight: parsedBarcode.coilId !== workOrder.coil_id ? 600 : 'normal' }}>
                            {parsedBarcode.coilId}
                          </div>
                          <div style={{ color: parsedBarcode.coilId !== workOrder.coil_id ? '#DC2626' : 'inherit', fontWeight: parsedBarcode.coilId !== workOrder.coil_id ? 600 : 'normal' }}>
                            {workOrder.coil_id || '-'}
                          </div>
                          <div style={{ color: parsedBarcode.coilId !== workOrder.coil_id ? '#DC2626' : '#10B981', fontWeight: 600 }}>
                            {parsedBarcode.coilId === workOrder.coil_id ? '✓ Match' : '⚠️ Mismatch'}
                          </div>
                        </div>
                        
                        {/* Thickness */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.25rem', background: Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.01 ? (Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.1 ? '#FEE2E2' : '#FEF3C7') : 'transparent', padding: '0.25rem', borderRadius: '4px' }}>
                          <div><strong>Thickness:</strong></div>
                          <div style={{ color: Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.01 ? (Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.1 ? '#DC2626' : '#D97706') : 'inherit', fontWeight: Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.01 ? 600 : 'normal' }}>
                            {parsedBarcode.thickness}mm
                          </div>
                          <div style={{ color: Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.01 ? (Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.1 ? '#DC2626' : '#D97706') : 'inherit', fontWeight: Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.01 ? 600 : 'normal' }}>
                            {workOrder.coil?.thickness}mm
                          </div>
                          <div style={{ color: Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.01 ? (Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.1 ? '#DC2626' : '#D97706') : '#10B981', fontWeight: 600 }}>
                            {Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) < 0.01 ? '✓ Match' : `${Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)).toFixed(2)}mm ${Math.abs(parsedBarcode.thickness - (workOrder.coil?.thickness || 0)) > 0.1 ? '⚠️' : '⚡'}`}
                          </div>
                        </div>
                        
                        {/* Width */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.25rem', background: Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 0.1 ? (Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 2 ? '#FEE2E2' : '#FEF3C7') : 'transparent', padding: '0.25rem', borderRadius: '4px' }}>
                          <div><strong>Width:</strong></div>
                          <div style={{ color: Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 0.1 ? (Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 2 ? '#DC2626' : '#D97706') : 'inherit', fontWeight: Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 0.1 ? 600 : 'normal' }}>
                            {parsedBarcode.width}mm
                          </div>
                          <div style={{ color: Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 0.1 ? (Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 2 ? '#DC2626' : '#D97706') : 'inherit', fontWeight: Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 0.1 ? 600 : 'normal' }}>
                            {workOrder.coil?.width}mm
                          </div>
                          <div style={{ color: Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 0.1 ? (Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 2 ? '#DC2626' : '#D97706') : '#10B981', fontWeight: 600 }}>
                            {Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) < 0.1 ? '✓ Match' : `${Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)).toFixed(0)}mm ${Math.abs(parsedBarcode.width - (workOrder.coil?.width || 0)) > 2 ? '⚠️' : '⚡'}`}
                          </div>
                        </div>
                        
                        {/* Diameter */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.25rem', background: Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 0.1 ? (Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 15 ? '#FEE2E2' : '#FEF3C7') : 'transparent', padding: '0.25rem', borderRadius: '4px' }}>
                          <div><strong>Diameter:</strong></div>
                          <div style={{ color: Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 0.1 ? (Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 15 ? '#DC2626' : '#D97706') : 'inherit', fontWeight: Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 0.1 ? 600 : 'normal' }}>
                            {parsedBarcode.diameter}mm
                          </div>
                          <div style={{ color: Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 0.1 ? (Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 15 ? '#DC2626' : '#D97706') : 'inherit', fontWeight: Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 0.1 ? 600 : 'normal' }}>
                            {workOrder.coil?.diameter}mm
                          </div>
                          <div style={{ color: Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 0.1 ? (Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 15 ? '#DC2626' : '#D97706') : '#10B981', fontWeight: 600 }}>
                            {Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) < 0.1 ? '✓ Match' : `${Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)).toFixed(0)}mm ${Math.abs(parsedBarcode.diameter - (workOrder.coil?.diameter || 0)) > 15 ? '⚠️' : '⚡'}`}
                          </div>
                        </div>
                        
                        {/* Weight */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem', background: Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)) > 0.1 ? (Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)) > 0.5 ? '#FEF3C7' : '#FEF3C7') : 'transparent', padding: '0.25rem', borderRadius: '4px' }}>
                          <div><strong>Weight:</strong></div>
                          <div style={{ color: Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)) > 0.1 ? '#D97706' : 'inherit', fontWeight: Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)) > 0.1 ? 600 : 'normal' }}>
                            {parsedBarcode.weight}MT
                          </div>
                          <div style={{ color: Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)) > 0.1 ? '#D97706' : 'inherit', fontWeight: Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)) > 0.1 ? 600 : 'normal' }}>
                            {workOrder.coil?.net_weight}MT
                          </div>
                          <div style={{ color: Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)) > 0.1 ? '#D97706' : '#10B981', fontWeight: 600 }}>
                            {Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)) < 0.1 ? '✓ Match' : `${Math.abs(parsedBarcode.weight - (workOrder.coil?.net_weight || 0)).toFixed(2)}MT ⚠️`}
                          </div>
                        </div>
                      </div>
                      
                      {/* Summary message */}
                      <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: '#EBF5FF', borderRadius: '6px', fontSize: '0.75rem' }}>
                        <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Legend:</div>
                        <div>✓ = Exact match | ⚡ = Within tolerance | ⚠️ = Exceeds tolerance</div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Multi-Scan Steps (8, 15, 20, 23) */}
              {(step?.type === 'multi_scan' || step?.type === 'multi_scan_weight') && (
                <div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <Label>Multi-Scan Required: {step.scanCount} scan{step.scanCount > 1 ? 's' : ''}</Label>
                    <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: '#EBF5FF', borderRadius: '8px', fontSize: '0.875rem', color: '#1E40AF' }}>
                      <strong>Scan Types:</strong> {step.scanTypes.join(' + ')}
                    </div>
                  </div>

                  {/* Scan Input */}
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
                      <div style={{ flex: 1 }}>
                        <Label htmlFor="multi-scan-input">
                          Scan #{multiScans.length + 1}/{step.scanCount} - {(() => {
                            const scannedTypes = multiScans.map(s => s.type);
                            const nextType = step.scanTypes.find(t => !scannedTypes.includes(t));
                            return nextType || 'Complete';
                          })()}
                        </Label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <Input
                            id="multi-scan-input"
                            placeholder={`Scan ${(() => {
                              const scannedTypes = multiScans.map(s => s.type);
                              const nextType = step.scanTypes.find(t => !scannedTypes.includes(t));
                              return nextType || 'barcode';
                            })()}`}
                            value={scanValue}
                            onChange={(e) => setScanValue(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && addMultiScan()}
                            disabled={multiScans.length >= step.scanCount}
                            autoFocus={!isMobile}
                            data-testid="multi-scan-input"
                            className="flex-1"
                          />
                          {/* Camera Scan Button - Available on ALL devices */}
                          <Button
                            onClick={handleOpenBarcodeScanner}
                            className="bg-blue-600 hover:bg-blue-700 shrink-0"
                            type="button"
                            title="Scan barcode with camera"
                            disabled={multiScans.length >= step.scanCount}
                          >
                            <Scan className="w-5 h-5" />
                          </Button>
                        </div>
                      </div>
                      <Button 
                        onClick={addMultiScan} 
                        disabled={multiScans.length >= step.scanCount || !scanValue}
                        data-testid="add-scan-btn"
                        className="shrink-0"
                      >
                        Add Scan
                      </Button>
                    </div>
                  </div>

                  {/* Scanned Items Display */}
                  {multiScans.length > 0 && (
                    <div style={{ marginBottom: '1rem' }}>
                      <Label>Scanned ({multiScans.length}/{step.scanCount})</Label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
                        {multiScans.map((scan, index) => (
                          <div 
                            key={index}
                            style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '0.5rem',
                              padding: '0.5rem 0.75rem',
                              background: '#10B981',
                              color: 'white',
                              borderRadius: '6px',
                              fontSize: '0.875rem',
                              fontWeight: 500
                            }}
                          >
                            <span>{scan.type}: {scan.barcode}</span>
                            <button
                              onClick={() => removeMultiScan(index)}
                              style={{ 
                                background: 'rgba(255,255,255,0.2)', 
                                border: 'none', 
                                color: 'white', 
                                borderRadius: '50%', 
                                width: '20px', 
                                height: '20px', 
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Weight Input for Step 20 */}
                  {step?.type === 'multi_scan_weight' && (
                    <div style={{ marginTop: '1.5rem' }}>
                      {/* NEW: Weighing Station Selector */}
                      <div style={{ marginBottom: '1.5rem' }}>
                        <Label htmlFor="weighing-station-select-step20">Weighing Station *</Label>
                        <select
                          id="weighing-station-select-step20"
                          value={weighingStation}
                          onChange={(e) => setWeighingStation(e.target.value)}
                          data-testid="weighing-station-select-step20"
                          style={{
                            width: '100%',
                            padding: '0.625rem',
                            borderRadius: '6px',
                            border: '1px solid #D1D5DB',
                            fontSize: '0.875rem',
                            marginTop: '0.5rem',
                            background: 'white',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="">Select Weighing Station</option>
                          {WEIGHING_STATIONS.map(ws => (
                            <option key={ws} value={ws}>{ws}</option>
                          ))}
                        </select>
                        {weighingStation && (
                          <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#10B981', fontWeight: 600 }}>
                            ✓ Station selected: {weighingStation}
                          </div>
                        )}
                      </div>
                      
                      {/* NEW: Weight Unit Selector for Step 20 */}
                      <div style={{ marginBottom: '1.5rem' }}>
                        <Label htmlFor="weight-unit-select-step20">Weight Unit *</Label>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => setWeightUnit('MT')}
                            style={{
                              flex: 1,
                              padding: '0.75rem',
                              borderRadius: '6px',
                              border: weightUnit === 'MT' ? '2px solid #3B82F6' : '1px solid #D1D5DB',
                              background: weightUnit === 'MT' ? '#EBF5FF' : 'white',
                              color: weightUnit === 'MT' ? '#3B82F6' : '#64748B',
                              fontWeight: weightUnit === 'MT' ? 600 : 'normal',
                              cursor: 'pointer',
                              fontSize: '0.875rem'
                            }}
                          >
                            MT (Metric Tons)
                          </button>
                          <button
                            type="button"
                            onClick={() => setWeightUnit('KG')}
                            style={{
                              flex: 1,
                              padding: '0.75rem',
                              borderRadius: '6px',
                              border: weightUnit === 'KG' ? '2px solid #3B82F6' : '1px solid #D1D5DB',
                              background: weightUnit === 'KG' ? '#EBF5FF' : 'white',
                              color: weightUnit === 'KG' ? '#3B82F6' : '#64748B',
                              fontWeight: weightUnit === 'KG' ? 600 : 'normal',
                              cursor: 'pointer',
                              fontSize: '0.875rem'
                            }}
                          >
                            KG (Kilograms)
                          </button>
                        </div>
                        <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#64748B' }}>
                          {weightUnit === 'KG' && '💡 Weight will be automatically converted to MT for database storage'}
                          {weightUnit === 'MT' && '📊 Weight will be stored directly in Metric Tons'}
                        </div>
                      </div>
                      
                      <Label htmlFor="gross-weight-input">Gross Weight ({weightUnit})</Label>
                      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end', marginTop: '0.5rem' }}>
                        <div style={{ flex: 1 }}>
                          <Input
                            id="gross-weight-input"
                            type="number"
                            step={weightUnit === 'KG' ? '1' : '0.001'}
                            placeholder={`Enter gross weight in ${weightUnit}`}
                            value={weightValue}
                            onChange={(e) => setWeightValue(e.target.value)}
                            data-testid="gross-weight-input"
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', padding: '0.625rem', background: '#F8FAFC', borderRadius: '6px', minWidth: '80px' }}>
                          <Scale size={20} color="#4A90E2" />
                          <span style={{ marginLeft: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>{weightUnit}</span>
                        </div>
                      </div>
                      <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#64748B' }}>
                        Tolerance: ±2% of net weight
                      </div>
                      {weightValue && weightUnit === 'KG' && (
                        <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#3B82F6', fontWeight: 600 }}>
                          → Will be saved as {(parseFloat(weightValue) / 1000).toFixed(3)} MT in database
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Manual Data Entry (Step 14) */}
              {step?.type === 'manual_entry' && (
                <div>
                  <Label>Write Coil Details on Metal Jacket</Label>
                  <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: '#FEF3C7', borderRadius: '8px', fontSize: '0.875rem', color: '#92400E', marginBottom: '1rem' }}>
                    Enter the details you wrote on the metal jacket for verification
                  </div>
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div>
                      <Label htmlFor="manual-coil-no">Coil Number</Label>
                      <Input
                        id="manual-coil-no"
                        placeholder="Enter coil number"
                        value={manualData.coilNo}
                        onChange={(e) => setManualData({...manualData, coilNo: e.target.value})}
                        data-testid="manual-coil-no"
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <Label htmlFor="manual-thickness">Thickness (mm)</Label>
                        <Input
                          id="manual-thickness"
                          type="number"
                          step="0.1"
                          placeholder="Thickness"
                          value={manualData.thickness}
                          onChange={(e) => setManualData({...manualData, thickness: e.target.value})}
                          data-testid="manual-thickness"
                        />
                      </div>
                      <div>
                        <Label htmlFor="manual-width">Width (mm)</Label>
                        <Input
                          id="manual-width"
                          type="number"
                          placeholder="Width"
                          value={manualData.width}
                          onChange={(e) => setManualData({...manualData, width: e.target.value})}
                          data-testid="manual-width"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Validation Steps (9, 16, 24, 27) */}
              {step?.type === 'validation' && (
                <div>
                  {/* NEW: Validation Status Banner */}
                  {validationRequired && !validationStatus && (
                    <div style={{
                      padding: '1rem',
                      marginBottom: '1rem',
                      background: '#FEF3C7',
                      border: '2px solid #F59E0B',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem'
                    }}>
                      <span style={{ fontSize: '1.5rem' }}>⚠️</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: '#92400E', marginBottom: '0.25rem' }}>
                          Validation Required
                        </div>
                        <div style={{ fontSize: '0.875rem', color: '#78350F' }}>
                          You must run validation before proceeding to the next step.
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {canSkipValidation && validationStatus && (
                    <div style={{
                      padding: '1rem',
                      marginBottom: '1rem',
                      background: '#ECFDF5',
                      border: '2px solid #10B981',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem'
                    }}>
                      <span style={{ fontSize: '1.5rem' }}>✅</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: '#065F46', marginBottom: '0.25rem' }}>
                          Previous Validation Still Valid
                        </div>
                        <div style={{ fontSize: '0.875rem', color: '#047857' }}>
                          No changes detected. You can proceed or re-validate if needed.
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <Button onClick={runValidation} disabled={validationRunning} data-testid="run-validation-btn" style={{ width: '100%', marginBottom: '1rem' }}>
                    {validationRunning ? 'Validating...' : validationRequired ? '▶ Run Validation (Required)' : '🔄 Re-run Validation'}
                  </Button>
                  
                  {validationStatus && (
                    <div style={{ 
                      padding: '1.5rem', 
                      background: validationStatus.validation_passed ? '#F0FDF4' : '#FEE2E2', 
                      border: `2px solid ${validationStatus.validation_passed ? '#10B981' : '#DC2626'}`,
                      borderRadius: '8px'
                    }}>
                      <h4 style={{ fontWeight: 600, marginBottom: '1rem', color: validationStatus.validation_passed ? '#065F46' : '#991B1B', fontSize: '1.125rem' }}>
                        {validationStatus.validation_passed ? '✅ All Validations Passed' : '❌ Some Validations Failed'}
                      </h4>
                      
                      {/* Always show detailed validation list */}
                      <div style={{ 
                        background: 'white', 
                        borderRadius: '8px', 
                        padding: '1rem',
                        border: '1px solid #E2E8F0'
                      }}>
                        <h5 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem', color: '#475569' }}>
                          Validation Details:
                        </h5>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {validationStatus.validation_results?.map((check, index) => (
                            <div key={index} style={{ 
                              display: 'flex', 
                              alignItems: 'flex-start', 
                              gap: '0.75rem',
                              padding: '0.75rem',
                              background: check.passed ? 'rgba(16, 185, 129, 0.05)' : 'rgba(220, 38, 38, 0.05)',
                              borderRadius: '6px',
                              borderLeft: `4px solid ${check.passed ? '#10B981' : '#DC2626'}`
                            }}>
                              <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{check.passed ? '✅' : '❌'}</span>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem', color: '#1E293B' }}>
                                  {check.check}
                                </div>
                                <div style={{ fontSize: '0.8125rem', color: '#64748B' }}>
                                  {check.message || (check.passed ? 'Verified' : 'Failed')}
                                </div>
                              </div>
                            </div>
                          ))}
                          {validationStatus.audit_results?.map((check, index) => (
                            <div key={index} style={{ 
                              display: 'flex', 
                              alignItems: 'flex-start', 
                              gap: '0.75rem',
                              padding: '0.75rem',
                              background: check.passed ? 'rgba(16, 185, 129, 0.05)' : 'rgba(220, 38, 38, 0.05)',
                              borderRadius: '6px',
                              borderLeft: `4px solid ${check.passed ? '#10B981' : '#DC2626'}`
                            }}>
                              <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{check.passed ? '✅' : '❌'}</span>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem', color: '#1E293B' }}>
                                  {check.check}
                                </div>
                                <div style={{ fontSize: '0.8125rem', color: '#64748B' }}>
                                  {check.message || (check.passed ? 'Verified' : 'Failed')}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* Summary */}
                      <div style={{ 
                        marginTop: '1rem', 
                        padding: '0.75rem', 
                        background: validationStatus.validation_passed ? 'rgba(16, 185, 129, 0.1)' : 'rgba(220, 38, 38, 0.1)',
                        borderRadius: '6px',
                        fontSize: '0.875rem',
                        fontWeight: 500,
                        color: validationStatus.validation_passed ? '#065F46' : '#991B1B',
                        textAlign: 'center'
                      }}>
                        {validationStatus.validation_passed 
                          ? `✅ All ${validationStatus.validation_results?.length || 0} checks passed - Ready to proceed` 
                          : `❌ ${validationStatus.validation_results?.filter(v => !v.passed).length || 0} check(s) failed - Please review`}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Label Generation (Step 22) - FG Label with Preview and Print */}
              {step?.type === 'label' && (
                <div>
                  {fgLabelExists ? (
                    /* Existing Label - Show Reprint/Regenerate Options */
                    <div style={{ padding: '1.5rem', background: '#F0FDF4', border: '2px solid #10B981', borderRadius: '8px' }}>
                      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                        <h4 style={{ fontWeight: 600, color: '#065F46', marginBottom: '0.5rem' }}>✅ FG Label Already Generated</h4>
                        <div style={{ fontSize: '1.5rem', fontWeight: 700, fontFamily: 'monospace', color: '#10B981', marginTop: '0.5rem' }}>
                          {fgLabelData?.fg_code}
                        </div>
                        {fgLabelData?.print_count > 0 && (
                          <div style={{ fontSize: '0.875rem', color: '#065F46', marginTop: '0.25rem' }}>
                            Printed {fgLabelData.print_count} time(s)
                          </div>
                        )}
                      </div>
                      
                      {/* Label Data Preview */}
                      <div style={{ background: 'white', padding: '1rem', borderRadius: '6px', marginBottom: '1rem', border: '1px solid #D1FAE5' }}>
                        <div style={{ fontWeight: 600, marginBottom: '0.75rem', color: '#065F46' }}>Label Information:</div>
                        <div style={{ marginBottom: '0.75rem', padding: '0.5rem', background: fgLabelData?.customer ? '#ECFDF5' : '#FEE2E2', borderRadius: '4px', border: fgLabelData?.customer ? 'none' : '1px solid #EF4444' }}>
                          <div>
                            <strong>Customer:</strong> {fgLabelData?.customer || <span style={{ color: '#DC2626', fontStyle: 'italic' }}>⚠️ NOT SET - REQUIRED</span>}
                          </div>
                          <div style={{ marginTop: '0.25rem' }}>
                            <strong>Order Number:</strong> {fgLabelData?.order_number || <span style={{ color: '#DC2626', fontStyle: 'italic' }}>⚠️ NOT SET - REQUIRED</span>}
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.875rem' }}>
                          <div><strong>Coil ID:</strong> {fgLabelData?.coil_id}</div>
                          <div><strong>Thickness:</strong> {fgLabelData?.thickness}mm</div>
                          <div><strong>Width:</strong> {fgLabelData?.width}mm</div>
                          <div><strong>Diameter:</strong> {fgLabelData?.diameter}mm</div>
                          <div>
                            <strong>Net Weight:</strong> {fgLabelData?.net_weight?.toFixed(0)}{fgLabelData?.weight_unit || 'KG'}
                            {fgLabelData?.net_weighing_station && <span style={{ color: '#059669', marginLeft: '0.25rem' }}>({fgLabelData.net_weighing_station})</span>}
                          </div>
                          <div>
                            <strong>Gross Weight:</strong> {fgLabelData?.gross_weight?.toFixed(0)}{fgLabelData?.weight_unit || 'KG'}
                            {fgLabelData?.gross_weighing_station && <span style={{ color: '#059669', marginLeft: '0.25rem' }}>({fgLabelData.gross_weighing_station})</span>}
                          </div>
                        </div>
                      </div>
                      
                      {/* Action Buttons */}
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Button 
                          onClick={printFgLabel} 
                          disabled={fgPrinting}
                          style={{ flex: 1, background: '#10B981', color: 'white' }}
                        >
                          {fgPrinting ? 'Printing...' : '🖨️ Print Label'}
                        </Button>
                        <Button 
                          onClick={() => generateFgLabel(true)} 
                          disabled={fgGenerating}
                          variant="outline"
                          style={{ flex: 1 }}
                        >
                          {fgGenerating ? 'Regenerating...' : '🔄 Regenerate New FG'}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* No Label - Show Generate Button */
                    <div style={{ padding: '1.5rem', background: '#FEF3C7', border: '2px solid #F59E0B', borderRadius: '8px' }}>
                      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                        <h4 style={{ fontWeight: 600, color: '#92400E', marginBottom: '0.5rem' }}>Generate FG Label</h4>
                        <div style={{ fontSize: '0.875rem', color: '#92400E' }}>
                          Click below to preview and generate the FG label
                        </div>
                      </div>
                      
                      {showFgPreview && fgLabelData ? (
                        /* Preview Mode */
                        <div>
                          <div style={{ background: 'white', padding: '1rem', borderRadius: '6px', marginBottom: '1rem', border: '1px solid #FDE68A' }}>
                            <div style={{ fontWeight: 600, marginBottom: '0.75rem', color: '#92400E' }}>Preview Label Data:</div>
                            <div style={{ marginBottom: '0.75rem', padding: '0.5rem', background: fgLabelData.customer ? '#FEF3C7' : '#FEE2E2', borderRadius: '4px', border: fgLabelData.customer ? 'none' : '2px solid #EF4444' }}>
                              <div>
                                <strong>Customer:</strong> {fgLabelData.customer || <span style={{ color: '#DC2626', fontWeight: 'bold' }}>⚠️ NOT SET - REQUIRED!</span>}
                              </div>
                              <div style={{ marginTop: '0.25rem' }}>
                                <strong>Order Number:</strong> {fgLabelData.order_number || <span style={{ color: '#DC2626', fontWeight: 'bold' }}>⚠️ NOT SET - REQUIRED!</span>}
                              </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.875rem' }}>
                              <div><strong>Coil ID:</strong> {fgLabelData.coil_id}</div>
                              <div><strong>Thickness:</strong> {fgLabelData.thickness}mm</div>
                              <div><strong>Width:</strong> {fgLabelData.width}mm</div>
                              <div><strong>Diameter:</strong> {fgLabelData.diameter}mm</div>
                              <div>
                                <strong>Net Weight:</strong> {fgLabelData.net_weight?.toFixed(0)}{fgLabelData.weight_unit || 'KG'}
                                {fgLabelData.net_weighing_station && <span style={{ color: '#059669', marginLeft: '0.25rem' }}>({fgLabelData.net_weighing_station})</span>}
                              </div>
                              <div>
                                <strong>Gross Weight:</strong> {fgLabelData.gross_weight?.toFixed(0)}{fgLabelData.weight_unit || 'KG'}
                                {fgLabelData.gross_weighing_station && <span style={{ color: '#059669', marginLeft: '0.25rem' }}>({fgLabelData.gross_weighing_station})</span>}
                              </div>
                            </div>
                            <div style={{ marginTop: '0.75rem', padding: '0.5rem', background: '#FEF3C7', borderRadius: '4px', fontSize: '0.75rem', color: '#92400E' }}>
                              <strong>Coil Barcode:</strong> {fgLabelData.coil_barcode}
                            </div>
                            {fgLabelData.jacket_barcode && (
                              <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: '#FEF3C7', borderRadius: '4px', fontSize: '0.75rem', color: '#92400E' }}>
                                <strong>Jacket Barcode:</strong> {fgLabelData.jacket_barcode}
                              </div>
                            )}
                          </div>
                          
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <Button 
                              onClick={() => generateFgLabel(false)} 
                              disabled={fgGenerating}
                              style={{ flex: 1, background: '#10B981', color: 'white' }}
                            >
                              {fgGenerating ? 'Generating...' : '✅ Confirm & Generate'}
                            </Button>
                            <Button 
                              onClick={() => setShowFgPreview(false)} 
                              variant="outline"
                              style={{ flex: 1 }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        /* Initial State */
                        <Button 
                          onClick={() => {
                            setShowFgPreview(true);
                            loadFgLabel();
                          }} 
                          style={{ width: '100%', background: '#F59E0B', color: 'white' }}
                        >
                          📋 Preview Label Data
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step?.type === 'weight' && (
                <div>
                  {/* NEW: Weighing Station Selector */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <Label htmlFor="weighing-station-select">Weighing Station *</Label>
                    <select
                      id="weighing-station-select"
                      value={weighingStation}
                      onChange={(e) => setWeighingStation(e.target.value)}
                      data-testid="weighing-station-select"
                      style={{
                        width: '100%',
                        padding: '0.625rem',
                        borderRadius: '6px',
                        border: '1px solid #D1D5DB',
                        fontSize: '0.875rem',
                        marginTop: '0.5rem',
                        background: 'white',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="">Select Weighing Station</option>
                      {WEIGHING_STATIONS.map(ws => (
                        <option key={ws} value={ws}>{ws}</option>
                      ))}
                    </select>
                    {weighingStation && (
                      <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#10B981', fontWeight: 600 }}>
                        ✓ Station selected: {weighingStation}
                      </div>
                    )}
                  </div>
                  
                  {/* NEW: Weight Unit Selector */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <Label htmlFor="weight-unit-select">Weight Unit *</Label>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setWeightUnit('MT')}
                        style={{
                          flex: 1,
                          padding: '0.75rem',
                          borderRadius: '6px',
                          border: weightUnit === 'MT' ? '2px solid #3B82F6' : '1px solid #D1D5DB',
                          background: weightUnit === 'MT' ? '#EBF5FF' : 'white',
                          color: weightUnit === 'MT' ? '#3B82F6' : '#64748B',
                          fontWeight: weightUnit === 'MT' ? 600 : 'normal',
                          cursor: 'pointer',
                          fontSize: '0.875rem'
                        }}
                      >
                        MT (Metric Tons)
                      </button>
                      <button
                        type="button"
                        onClick={() => setWeightUnit('KG')}
                        style={{
                          flex: 1,
                          padding: '0.75rem',
                          borderRadius: '6px',
                          border: weightUnit === 'KG' ? '2px solid #3B82F6' : '1px solid #D1D5DB',
                          background: weightUnit === 'KG' ? '#EBF5FF' : 'white',
                          color: weightUnit === 'KG' ? '#3B82F6' : '#64748B',
                          fontWeight: weightUnit === 'KG' ? 600 : 'normal',
                          cursor: 'pointer',
                          fontSize: '0.875rem'
                        }}
                      >
                        KG (Kilograms)
                      </button>
                    </div>
                    <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#64748B' }}>
                      {weightUnit === 'KG' && '💡 Weight will be automatically converted to MT for database storage'}
                      {weightUnit === 'MT' && '📊 Weight will be stored directly in Metric Tons'}
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <Label htmlFor="weight-input">Enter Weight ({weightUnit})</Label>
                    {weightValue && stepData.weights.find(w => w.weight_type === step.weightType) && (
                      <span style={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 600 }}>
                        ✓ Previously saved: {stepData.weights.find(w => w.weight_type === step.weightType)?.weight_value}MT
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
                    <div style={{ flex: 1 }}>
                      <Input
                        id="weight-input"
                        type="number"
                        step={weightUnit === 'KG' ? '1' : '0.001'}
                        placeholder={`Enter weight in ${weightUnit}`}
                        value={weightValue}
                        onChange={(e) => setWeightValue(e.target.value)}
                        autoFocus
                        data-testid="weight-input"
                        style={weightValue && stepData.weights.find(w => w.weight_type === step.weightType) ? { borderColor: '#10B981', borderWidth: '2px' } : {}}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', padding: '0.625rem', background: '#F8FAFC', borderRadius: '6px', minWidth: '80px' }}>
                      <Scale size={20} color="#4A90E2" />
                      <span style={{ marginLeft: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>{weightUnit}</span>
                    </div>
                  </div>
                  {weightValue && weightUnit === 'KG' && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#3B82F6', fontWeight: 600 }}>
                      → Will be saved as {(parseFloat(weightValue) / 1000).toFixed(3)} MT in database
                    </div>
                  )}
                </div>
              )}

              {step?.type === 'photo' && (
                <div>
                  <Label htmlFor="photo-input">Upload Photos</Label>
                  
                  {/* Upload Area - Camera button available on ALL devices */}
                  <div className="photo-upload-area" style={{ marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', gap: '0.75rem', flexDirection: 'column' }}>
                      <Button
                        onClick={handleOpenCamera}
                        className="w-full bg-blue-600 hover:bg-blue-700 py-6"
                        type="button"
                      >
                        <Camera className="w-6 h-6 mr-2" />
                        <span>Capture Photo with Camera</span>
                      </Button>
                      <div style={{ position: 'relative' }}>
                        <input
                          id="photo-input"
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handlePhotoFilesChange}
                          style={{ display: 'none' }}
                          data-testid="photo-input"
                        />
                        <label htmlFor="photo-input" style={{ 
                          display: 'block',
                          width: '100%',
                          padding: '1.5rem',
                          border: '2px dashed #CBD5E1',
                          borderRadius: '0.5rem',
                          textAlign: 'center',
                          cursor: 'pointer',
                          background: '#F8FAFC'
                        }}>
                          <span style={{ fontSize: '0.875rem', color: '#64748B' }}>
                            or select from gallery/files
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Selected Photos (Not Uploaded Yet) */}
                  {photoFiles.length > 0 && (
                    <div style={{ marginBottom: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h4 style={{ fontSize: '0.875rem', fontWeight: 600 }}>Selected Photos ({photoFiles.length})</h4>
                        <Button onClick={uploadPhotos} disabled={uploading} size="sm" data-testid="upload-photos-btn">
                          {uploading ? 'Uploading...' : `Upload ${photoFiles.length} Photo(s)`}
                        </Button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '0.75rem' }}>
                        {photoFiles.map((file, index) => (
                          <div key={index} style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '2px solid #E2E8F0' }}>
                            <img 
                              src={URL.createObjectURL(file)} 
                              alt={`Selected ${index + 1}`}
                              style={{ width: '100%', height: '100px', objectFit: 'cover', cursor: 'pointer' }}
                              onClick={() => setSelectedPhotoPreview(URL.createObjectURL(file))}
                            />
                            <button
                              onClick={() => removePhotoFromQueue(index)}
                              style={{ position: 'absolute', top: '4px', right: '4px', background: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Uploaded Photos */}
                  {uploadedPhotos.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem', color: uploadedPhotos.length >= (currentStep === 26 ? 1 : 2) ? '#10B981' : '#F59E0B' }}>
                        {uploadedPhotos.length >= (currentStep === 26 ? 1 : 2) ? '✓' : '⚠️'} Uploaded Photos ({uploadedPhotos.length}{currentStep === 10 || currentStep === 17 ? '/2 minimum' : currentStep === 26 ? '/1 minimum' : ''})
                      </h4>
                      {(currentStep === 10 || currentStep === 17) && uploadedPhotos.length < 2 && (
                        <div style={{ padding: '0.5rem', background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: '6px', marginBottom: '0.75rem', fontSize: '0.75rem', color: '#92400E' }}>
                          📸 Step {currentStep} requires minimum 2 photos
                        </div>
                      )}
                      {currentStep === 26 && uploadedPhotos.length < 1 && (
                        <div style={{ padding: '0.5rem', background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: '6px', marginBottom: '0.75rem', fontSize: '0.75rem', color: '#92400E' }}>
                          📸 Step 26 requires minimum 1 photo of complete packaged coil with FG label visible
                        </div>
                      )}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '0.75rem' }}>
                        {uploadedPhotos.map((photo, index) => (
                          <div key={photo.id} style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '2px solid #10B981' }}>
                            <img 
                              src={`${API}/packing/photo-file/${photo.id}`}
                              alt={`Uploaded ${index + 1}`}
                              style={{ width: '100%', height: '100px', objectFit: 'cover', cursor: 'pointer' }}
                              onClick={() => setSelectedPhotoPreview(`${API}/packing/photo-file/${photo.id}`)}
                              data-testid={`photo-thumbnail-${photo.id}`}
                            />
                            <button
                              onClick={() => deletePhoto(photo.id)}
                              style={{ position: 'absolute', top: '4px', right: '4px', background: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}
                              data-testid={`delete-photo-${photo.id}`}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {uploadedPhotos.length === 0 && photoFiles.length === 0 && (
                    <div style={{ padding: '1rem', background: '#FEF3C7', borderRadius: '8px', fontSize: '0.875rem', color: '#92400E', textAlign: 'center' }}>
                      ⚠️ Please upload at least one photo before proceeding
                    </div>
                  )}
                </div>
              )}

              {step?.type === 'confirm' && (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <CheckCircle size={64} color="#10B981" style={{ margin: '0 auto' }} />
                  <p style={{ marginTop: '1rem', color: '#64748B' }}>Click Next to confirm this step</p>
                  
                  {/* Show previous confirmation timestamp if available */}
                  {stepData.step_executions && stepData.step_executions.length > 0 && (
                    <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#EBF5FF', borderRadius: '8px', fontSize: '0.875rem' }}>
                      <div style={{ fontWeight: 600, color: '#1E40AF', marginBottom: '0.5rem' }}>
                        ✓ Previously Confirmed
                      </div>
                      <div style={{ color: '#64748B' }}>
                        {new Date(stepData.step_executions[0].completed_at || stepData.step_executions[0].timestamp).toLocaleString()}
                      </div>
                      {stepData.step_executions[0].operator_id && (
                        <div style={{ color: '#64748B', marginTop: '0.25rem', fontSize: '0.75rem' }}>
                          By: {stepData.step_executions[0].operator_id}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step?.type === 'auto' && (
                <div style={{ padding: '2rem' }}>
                  {!validationStatus ? (
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', marginBottom: '1.5rem' }}>
                        <AlertCircle size={40} color="white" />
                      </div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.75rem', color: '#1E293B' }}>
                        System Validation Required
                      </h3>
                      <p style={{ color: '#64748B', marginBottom: '2rem', maxWidth: '500px', margin: '0 auto' }}>
                        {step.num === 9 
                          ? 'This step validates coil-station mapping, barcode scans, and data integrity before proceeding with packing.'
                          : 'Final validation checks all scans, weights, and photos before completing the packing process.'
                        }
                      </p>
                      <Button 
                        onClick={runValidation} 
                        disabled={validationRunning}
                        size="lg"
                        style={{ minWidth: '200px' }}
                        data-testid="run-validation-btn"
                      >
                        {validationRunning ? 'Running Validation...' : '🔍 Run Validation'}
                      </Button>
                    </div>
                  ) : (
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ 
                        padding: '1.5rem', 
                        background: validationStatus.passed ? '#F0FDF4' : '#FEF2F2', 
                        border: `2px solid ${validationStatus.passed ? '#10B981' : '#EF4444'}`, 
                        borderRadius: '12px',
                        marginBottom: '1.5rem'
                      }}>
                        <h3 style={{ 
                          fontSize: '1.125rem', 
                          fontWeight: 600, 
                          color: validationStatus.passed ? '#065F46' : '#991B1B', 
                          marginBottom: '1rem', 
                          textAlign: 'center',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem'
                        }}>
                          {validationStatus.passed ? '✓ Validation Passed' : '✗ Validation Failed'}
                        </h3>
                        
                        <div style={{ display: 'grid', gap: '0.75rem' }}>
                          {validationStatus.checks.map((check, index) => (
                            <div 
                              key={index}
                              style={{ 
                                padding: '0.75rem', 
                                background: 'white', 
                                borderRadius: '8px',
                                border: `1px solid ${check.passed ? '#D1FAE5' : '#FEE2E2'}`
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                <span style={{ fontSize: '1rem' }}>{check.passed ? '✓' : '✗'}</span>
                                <div style={{ 
                                  fontWeight: 600, 
                                  color: check.passed ? '#065F46' : '#991B1B',
                                  fontSize: '0.875rem'
                                }}>
                                  {check.name}
                                </div>
                              </div>
                              <div style={{ 
                                fontSize: '0.75rem', 
                                color: '#64748B',
                                marginLeft: '1.5rem'
                              }}>
                                {check.message}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {!validationStatus.passed && (
                        <div style={{ padding: '1rem', background: '#FEF3C7', borderRadius: '8px', fontSize: '0.875rem', color: '#92400E', marginBottom: '1rem' }}>
                          ⚠️ Please fix the failed validations before proceeding to the next step.
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                        <Button 
                          variant="outline"
                          onClick={() => setValidationStatus(null)} 
                          data-testid="rerun-validation-btn"
                        >
                          Run Again
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step?.type === 'label' && (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                  <Printer size={64} color="#4A90E2" style={{ margin: '0 auto' }} />
                  <p style={{ marginTop: '1rem', color: '#64748B' }}>FG label will be generated and sent to printer</p>
                  <div style={{ marginTop: '1rem', padding: '1rem', background: '#F8FAFC', borderRadius: '8px', textAlign: 'left' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '0.5rem' }}>Label Preview:</div>
                    <div style={{ fontWeight: 600, fontSize: '1.125rem', marginBottom: '0.5rem' }}>
                      {workOrder.coil_id} {workOrder.coil?.thickness}×{workOrder.coil?.width}×{workOrder.coil?.diameter} {workOrder.coil?.gross_weight || workOrder.coil?.net_weight}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#64748B' }}>
                      Style: {workOrder.coil?.packing_style} | 
                      Thickness: {workOrder.coil?.thickness}mm | 
                      Width: {workOrder.coil?.width}mm | 
                      Diameter: {workOrder.coil?.diameter}mm
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#64748B' }}>
                      Gross Weight: {workOrder.coil?.gross_weight ? `${workOrder.coil.gross_weight}MT` : 'Not recorded'} | 
                      Net Weight: {workOrder.coil?.net_weight}MT
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="step-footer">
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {currentStep >= 2 && (
                  <Button 
                    variant="outline" 
                    onClick={goBack} 
                    style={{ flex: '0 0 auto' }}
                    data-testid="step-back-btn"
                  >
                    <ArrowLeft size={16} /> Back
                  </Button>
                )}
                <Button 
                  onClick={executeStep} 
                  disabled={
                    loading || 
                    (step?.type === 'auto' && (!validationStatus || !validationStatus.passed)) || 
                    (step?.type === 'validation' && validationRequired && (!validationStatus || !validationStatus.validation_passed)) || 
                    workOrder.packing_status === 'PAUSED'
                  } 
                  size="lg" 
                  style={{ flex: 1 }}
                  data-testid="next-step-btn"
                >
                  {loading ? 'Processing...' : workOrder.packing_status === 'PAUSED' ? 'Resume to Continue' : currentStep === 27 ? 'Complete Packing' : 'Next Step'}
                  {!loading && workOrder.packing_status !== 'PAUSED' && <ArrowRight size={20} style={{ marginLeft: '0.5rem' }} />}
                </Button>
              </div>
            </div>
          </div>

          {/* Step List */}
          <div className="card" style={{ marginTop: '2rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem', fontWeight: 600 }}>All Steps</h3>
            <div className="steps-list">
              {PACKING_STEPS.map((s) => (
                <div
                  key={s.num}
                  className={`step-item ${s.num < currentStep ? 'completed' : s.num === currentStep ? 'current' : 'pending'}`}
                  data-testid={`step-item-${s.num}`}
                >
                  <div className="step-item-number">{s.num}</div>
                  <div className="step-item-content">
                    <div className="step-item-name">{s.name}</div>
                    <div className="step-item-type">{s.type}</div>
                  </div>
                  {s.num < currentStep && <CheckCircle size={20} color="#10B981" />}
                  {s.num === currentStep && <AlertCircle size={20} color="#4A90E2" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Photo Preview Modal */}
      {selectedPhotoPreview && (
        <div 
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            background: 'rgba(0, 0, 0, 0.9)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            zIndex: 10000,
            padding: '2rem'
          }}
          onClick={() => setSelectedPhotoPreview(null)}
        >
          <div style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <img 
              src={selectedPhotoPreview} 
              alt="Preview" 
              style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain' }}
            />
            <button
              onClick={() => setSelectedPhotoPreview(null)}
              style={{ 
                position: 'absolute', 
                top: '-40px', 
                right: '0', 
                background: 'white', 
                color: '#1E293B', 
                border: 'none', 
                borderRadius: '50%', 
                width: '40px', 
                height: '40px', 
                cursor: 'pointer', 
                fontSize: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Supervisor Override Modal */}
      {showSupervisorModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}
        onClick={() => setShowSupervisorModal(false)}
        >
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
          }}
          onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', color: '#DC2626' }}>
              ⚠️ Supervisor Override Required
            </h2>
            <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '1.5rem' }}>
              This validation requires supervisor authorization to proceed. Enter PIN and reason for override.
            </p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <Label htmlFor="supervisor-pin">Supervisor PIN</Label>
                <Input
                  id="supervisor-pin"
                  type="password"
                  placeholder="Enter 4-digit PIN"
                  value={supervisorPin}
                  onChange={(e) => setSupervisorPin(e.target.value)}
                  autoFocus
                  data-testid="supervisor-pin-input"
                />
              </div>
              
              <div>
                <Label htmlFor="override-reason">Reason for Override</Label>
                <textarea
                  id="override-reason"
                  placeholder="Enter detailed reason for override..."
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '2px solid #E2E8F0',
                    fontSize: '0.875rem',
                    minHeight: '80px',
                    fontFamily: 'inherit'
                  }}
                  data-testid="override-reason-input"
                />
              </div>
              
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowSupervisorModal(false);
                    setSupervisorPin('');
                    setOverrideReason('');
                  }}
                  style={{ flex: 1 }}
                  data-testid="cancel-override-btn"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleSupervisorOverride}
                  disabled={!supervisorPin || !overrideReason}
                  style={{ flex: 1, background: '#DC2626' }}
                  data-testid="confirm-override-btn"
                >
                  Confirm Override
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .step-card {
          background: white;
          border-radius: 16px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07);
          overflow: hidden;
        }
        .step-header {
          padding: 2rem;
          background: linear-gradient(135deg, #EBF5FF 0%, #FFFFFF 100%);
          border-bottom: 1px solid #E2E8F0;
        }
        .step-number-badge {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: linear-gradient(135deg, #4A90E2 0%, #357ABD 100%);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          font-weight: 700;
          box-shadow: 0 4px 6px rgba(74, 144, 226, 0.3);
        }
        .step-body {
          padding: 2rem;
          min-height: 200px;
        }
        .step-footer {
          padding: 1.5rem 2rem;
          background: #F8FAFC;
          border-top: 1px solid #E2E8F0;
        }
        .photo-upload-area {
          margin-top: 0.5rem;
          border: 2px dashed #CBD5E1;
          border-radius: 12px;
          padding: 2rem;
          text-align: center;
          transition: border-color 0.2s;
        }
        .photo-upload-area:hover {
          border-color: #4A90E2;
        }
        .photo-upload-label {
          display: flex;
          flex-direction: column;
          align-items: center;
          cursor: pointer;
        }
        .steps-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .step-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.75rem;
          border-radius: 8px;
          transition: background 0.2s;
        }
        .step-item.completed {
          background: #F0FDF4;
        }
        .step-item.current {
          background: #EBF5FF;
          border: 2px solid #4A90E2;
        }
        .step-item.pending {
          background: #F8FAFC;
        }
        .step-item-number {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 0.875rem;
        }
        .step-item.completed .step-item-number {
          background: #D1FAE5;
          color: #065F46;
        }
        .step-item.current .step-item-number {
          background: #DBEAFE;
          color: #1E40AF;
        }
        .step-item.pending .step-item-number {
          background: #E2E8F0;
          color: #64748B;
        }
        .step-item-content {
          flex: 1;
        }
        .step-item-name {
          font-weight: 500;
          font-size: 0.875rem;
          color: #1E293B;
        }
        .step-item-type {
          font-size: 0.75rem;
          color: #64748B;
        }
        .spinner {
          width: 48px;
          height: 48px;
          border: 4px solid #E2E8F0;
          border-top-color: #4A90E2;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* Barcode Scanner Modal */}
      {showBarcodeScanner && (
        <ImprovedBarcodeScanner
          onScanSuccess={handleBarcodeScanSuccess}
          onClose={handleCloseBarcodeScanner}
          scanType={step?.scanType || 'barcode'}
        />
      )}

      {/* Camera Capture Modal */}
      {showCameraCapture && (
        <MobileCameraCapture
          onCapture={handlePhotoCapture}
          onClose={handleCloseCamera}
          stepNumber={currentStep}
        />
      )}
    </div>
  );
}

export default StationWorkflow;
