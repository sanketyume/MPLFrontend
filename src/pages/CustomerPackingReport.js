import { useState, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, Download, Printer, Search } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

function CustomerPackingReport() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [coilId, setCoilId] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const reportRef = useRef();

  const fetchReport = async () => {
    if (!coilId) {
      toast.error('Please enter a Coil ID');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/coil-packing-customer/${coilId}`);
      setReport(response.data);
      toast.success('Customer report generated successfully');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate report');
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  const printReport = () => {
    window.print();
  };

  const downloadPDF = () => {
    window.print();
    toast.success('Use Print dialog to save as PDF');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F7FAFC' }}>
      {/* Header - Hide in print */}
      <div className="no-print" style={{ background: 'white', borderBottom: '1px solid #E2E8F0', padding: '1rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Button variant="ghost" onClick={() => navigate('/reports')}>
              <ArrowLeft size={20} />
            </Button>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Customer Packing Report</h1>
          </div>
          {report && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Button onClick={downloadPDF} variant="outline">
                <Download size={18} style={{ marginRight: '0.5rem' }} />
                Download PDF
              </Button>
              <Button onClick={printReport}>
                <Printer size={18} style={{ marginRight: '0.5rem' }} />
                Print
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Search Section - Hide in print */}
      <div className="no-print" style={{ padding: '2rem', background: 'white', margin: '1rem 2rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'end' }}>
          <div style={{ flex: 1 }}>
            <Label htmlFor="coil-id">Coil ID</Label>
            <Input
              id="coil-id"
              placeholder="e.g., 24AC40001"
              value={coilId}
              onChange={(e) => setCoilId(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && fetchReport()}
            />
          </div>
          <Button onClick={fetchReport} disabled={loading}>
            <Search size={18} style={{ marginRight: '0.5rem' }} />
            {loading ? 'Loading...' : 'Generate Report'}
          </Button>
          {report && (
            <Button onClick={() => window.print()} variant="secondary">
              <Printer size={18} style={{ marginRight: '0.5rem' }} />
              Export as PDF
            </Button>
          )}
        </div>
      </div>

      {/* Report Content */}
      {report && (
        <div ref={reportRef} style={{ padding: '2rem', background: 'white', margin: '0 2rem 2rem 2rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          
          {/* Report Header */}
          <div style={{ borderBottom: '2px solid #000', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>CUSTOMER PACKING CERTIFICATE</h2>
                <p style={{ fontSize: '0.875rem', color: '#4A5568' }}>Report ID: {report.report_id}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>Generated: {formatDate(report.generated_at)}</p>
                <p style={{ fontSize: '0.875rem' }}>Report Type: {report.report_type}</p>
              </div>
            </div>
          </div>

          {/* Coil Information */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem' }}>PRODUCT INFORMATION</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.875rem' }}>
              <div><strong>Coil ID:</strong> {report.coil.coil_id}</div>
              <div><strong>Customer:</strong> {report.coil.customer || 'N/A'}</div>
              <div><strong>Order Number:</strong> {report.coil.order_number || 'N/A'}</div>
              <div><strong>Packing Style:</strong> {report.coil.packing_style}</div>
              <div><strong>Thickness:</strong> {report.coil.thickness}mm</div>
              <div><strong>Width:</strong> {report.coil.width}mm</div>
              <div><strong>Diameter:</strong> {report.coil.diameter}mm</div>
              <div><strong>Net Weight:</strong> {report.coil.net_weight}t</div>
              <div><strong>Gross Weight:</strong> {report.coil.gross_weight}t</div>
              <div><strong>MPL:</strong> {report.packing_summary.assigned_mpl}</div>
            </div>
          </div>

          {/* FG Label Information */}
          {report.fg_label && report.fg_label.fg_code && (
            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#F7FAFC', borderRadius: '6px' }}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem' }}>FINAL GOODS LABEL</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.875rem' }}>
                <div><strong>FG Code:</strong> {report.fg_label.fg_code}</div>
                <div><strong>Print Count:</strong> {report.fg_label.print_count}</div>
                <div><strong>Label Created:</strong> {formatDate(report.fg_label.created_at)}</div>
              </div>
            </div>
          )}

          {/* Packing Materials (Bill of Packing Materials - BOPM) */}
          {report.packing_materials && report.packing_materials.length > 0 && (
            <div style={{ marginBottom: '1.5rem', pageBreakInside: 'avoid' }}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem' }}>PACKING MATERIALS USED</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', border: '1px solid #E2E8F0' }}>
                <thead>
                  <tr style={{ background: '#F7FAFC', borderBottom: '2px solid #E2E8F0' }}>
                    <th style={{ padding: '0.5rem', textAlign: 'left', border: '1px solid #E2E8F0' }}>S.No</th>
                    <th style={{ padding: '0.5rem', textAlign: 'left', border: '1px solid #E2E8F0' }}>Material Item</th>
                    <th style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #E2E8F0' }}>Quantity</th>
                    <th style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #E2E8F0' }}>Unit (UoM)</th>
                  </tr>
                </thead>
                <tbody>
                  {report.packing_materials.map((material, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.5rem', border: '1px solid #E2E8F0' }}>{index + 1}</td>
                      <td style={{ padding: '0.5rem', border: '1px solid #E2E8F0' }}>{material.item}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #E2E8F0' }}>{material.quantity}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'center', border: '1px solid #E2E8F0' }}>{material.uom}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: '#4A5568', fontStyle: 'italic' }}>
                * Materials as per Packing Style: {report.coil.packing_style}
              </div>
            </div>
          )}

          {/* Packing Summary */}
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#EFF6FF', borderRadius: '6px', border: '1px solid #BFDBFE' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem' }}>PACKING SUMMARY</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.875rem' }}>
              <div><strong>Total Steps Completed:</strong> {report.packing_summary.total_steps_completed}</div>
              <div><strong>Total Barcodes Scanned:</strong> {report.packing_summary.total_barcodes_scanned}</div>
              <div><strong>Total Photos Captured:</strong> {report.packing_summary.total_photos_captured}</div>
              <div><strong>Packing Started:</strong> {formatDate(report.packing_summary.packing_started_at)}</div>
              <div><strong>Packing Completed:</strong> {formatDate(report.packing_summary.packing_completed_at)}</div>
            </div>
          </div>

          {/* Step-wise Details */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem' }}>STEP-WISE PACKING DETAILS</h3>
            <div style={{ fontSize: '0.75rem', marginBottom: '1rem', padding: '0.5rem', background: '#EEF2FF', borderRadius: '4px', color: '#4F46E5' }}>
              ℹ️ Sequential step-by-step record of packing process (Step 1 through Step 27)
            </div>
            
            {report.steps.sort((a, b) => a.step_number - b.step_number).map((step, index) => (
              <div key={index} style={{ marginBottom: '1.5rem', pageBreakInside: 'avoid' }}>
                <div style={{ background: '#F7FAFC', padding: '0.75rem', borderRadius: '6px', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ fontSize: '0.875rem' }}>Step {step.step_number}:</strong> {step.step_name}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#4A5568' }}>
                      {formatDate(step.last_action_timestamp)}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: '#4A5568' }}>
                    Operator: {step.operator_name}
                  </div>
                </div>

                {/* Actions Performed */}
                {step.actions_performed && step.actions_performed.length > 0 && (
                  <div style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem' }}>Actions Performed:</div>
                    {step.actions_performed.map((action, aidx) => (
                      <div key={aidx} style={{ fontSize: '0.75rem', marginBottom: '0.25rem', paddingLeft: '0.5rem' }}>
                        • {action}
                      </div>
                    ))}
                  </div>
                )}

                {/* Barcodes Scanned */}
                {step.barcodes_scanned && step.barcodes_scanned.length > 0 && (
                  <div style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem' }}>Barcodes Scanned:</div>
                    {step.barcodes_scanned.map((scan, sidx) => (
                      <div key={sidx} style={{ fontSize: '0.75rem', marginBottom: '0.25rem', fontFamily: 'monospace', background: '#FFFBEB', padding: '0.25rem 0.5rem', borderRadius: '4px', display: 'inline-block', marginRight: '0.5rem' }}>
                        <strong>{scan.type}:</strong> {scan.barcode}
                      </div>
                    ))}
                  </div>
                )}

                {/* Weights */}
                {step.weights && step.weights.length > 0 && (
                  <div style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem' }}>Weights Recorded:</div>
                    {step.weights.map((weight, widx) => (
                      <div key={widx} style={{ 
                        fontSize: '0.75rem', 
                        marginBottom: '0.25rem',
                        background: '#F0FDF4',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        borderLeft: '3px solid #10B981'
                      }}>
                        {weight.weight_type} Weight: <strong>{weight.weight_value}t</strong> | Station: <strong>{weight.weighing_station || 'N/A'}</strong>
                        <div style={{ fontSize: '0.65rem', color: '#6B7280', marginTop: '0.125rem' }}>
                          Captured: {formatDate(weight.captured_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Photos */}
                {step.photos && step.photos.length > 0 && (
                  <div style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.5rem' }}>Photos Captured ({step.photos_captured}):</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                      {step.photos.map((photo, pidx) => (
                        <div key={pidx} style={{ border: '1px solid #E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                          <img 
                            src={`${API}/packing/photo-file/${photo.id}`}
                            alt={`Step ${step.step_number} Photo ${pidx + 1}`}
                            style={{ width: '100%', height: '150px', objectFit: 'cover', display: 'block' }}
                          />
                          <div style={{ padding: '0.25rem', fontSize: '0.625rem', textAlign: 'center', background: '#F7FAFC' }}>
                            {formatDate(photo.timestamp)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Report Footer */}
          <div style={{ borderTop: '2px solid #000', paddingTop: '1rem', marginTop: '2rem', fontSize: '0.75rem', textAlign: 'center', color: '#4A5568' }}>
            <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>✓ Quality Verified | ✓ Identity Verified | ✓ Weight Verified</p>
            <p>This is a system-generated customer report. All packing steps have been completed and verified.</p>
            <p>Report Generated: {formatDate(report.generated_at)} | Coil ID: {report.coil.coil_id}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerPackingReport;
