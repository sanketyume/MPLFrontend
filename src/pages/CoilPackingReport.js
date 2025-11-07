import { useState, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, Download, Printer, Search } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

function CoilPackingReport() {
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
      const response = await axios.get(`${API}/reports/coil-packing/${coilId}`);
      setReport(response.data);
      toast.success('Report generated successfully');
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
    <>
      {/* Print-specific CSS for A4 mono printer */}
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }
          
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          
          .no-print {
            display: none !important;
          }
          
          /* Optimize for mono printing */
          * {
            color: #000 !important;
            background: #fff !important;
          }
          
          /* Keep borders visible */
          table, th, td {
            border-color: #000 !important;
          }
          
          /* Ensure page breaks work properly */
          .page-break-avoid {
            page-break-inside: avoid;
          }
          
          /* Image optimization for mono printing */
          img {
            filter: grayscale(100%);
          }
        }
      `}</style>

      <div style={{ minHeight: '100vh', background: '#F7FAFC' }}>
        {/* Header - Hide in print */}
        <div className="no-print" style={{ background: 'white', borderBottom: '1px solid #E2E8F0', padding: '1rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Button variant="ghost" onClick={() => navigate('/reports')}>
              <ArrowLeft size={20} />
            </Button>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Coil Packing Report</h1>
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
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>COIL PACKING REPORT</h2>
                <p style={{ fontSize: '0.875rem', color: '#4A5568' }}>Report ID: {report.report_id}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>Generated: {formatDate(report.generated_at)}</p>
                <p style={{ fontSize: '0.875rem' }}>By: {report.generated_by}</p>
              </div>
            </div>
          </div>

          {/* Coil Information */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem' }}>COIL INFORMATION</h3>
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
              <div><strong>MPL:</strong> {report.work_order.assigned_mpl}</div>
              <div><strong>Station:</strong> {report.work_order.assigned_station}</div>
              <div><strong>Status:</strong> {report.work_order.status}</div>
            </div>
          </div>

          {/* FG Label Information */}
          {report.fg_label && (
            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#F7FAFC', borderRadius: '6px' }}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem' }}>FG LABEL</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.875rem' }}>
                <div><strong>FG Code:</strong> {report.fg_label.fg_code}</div>
                <div><strong>Created At:</strong> {formatDate(report.fg_label.generated_at)}</div>
              </div>
            </div>
          )}

          {/* Packing Materials (Bill of Packing Materials - BOPM) */}
          {report.packing_materials && report.packing_materials.length > 0 && (
            <div style={{ marginBottom: '1.5rem', pageBreakInside: 'avoid' }}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem' }}>BILL OF PACKING MATERIALS (BOPM)</h3>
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

          {/* Step-wise Summary */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.75rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.5rem' }}>
              COMPLETE AUDIT TRAIL - STEP-WISE PACKING SUMMARY
            </h3>
            <div style={{ fontSize: '0.875rem', marginBottom: '0.5rem', color: '#4A5568' }}>
              Total Executions: {report.step_summary.length} | Unique Steps: {report.total_steps_completed} | Total Scans: {report.total_scans} | Total Photos: {report.total_photos}
            </div>
            <div style={{ fontSize: '0.75rem', marginBottom: '1rem', padding: '0.5rem', background: '#EEF2FF', borderRadius: '4px', color: '#4F46E5' }}>
              ℹ️ This report shows complete audit trail including all re-executions. Superseded records are marked for traceability.
            </div>
            
            {report.step_summary.map((step, index) => (
              <div key={index} style={{ marginBottom: '1.5rem', pageBreakInside: 'avoid' }}>
                <div style={{ 
                  background: step.is_superseded ? '#FEF3C7' : '#F7FAFC', 
                  padding: '0.75rem', 
                  borderRadius: '6px', 
                  marginBottom: '0.5rem',
                  border: step.is_superseded ? '1px dashed #F59E0B' : 'none'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>Step {step.step_number}:</strong> {step.step_name}
                      {step.execution_sequence > 1 && (
                        <span style={{ 
                          marginLeft: '0.5rem', 
                          fontSize: '0.75rem', 
                          padding: '0.125rem 0.5rem', 
                          background: '#EEF2FF', 
                          borderRadius: '4px',
                          color: '#4F46E5'
                        }}>
                          Attempt #{step.execution_sequence}
                        </span>
                      )}
                      {step.is_superseded && (
                        <span style={{ 
                          marginLeft: '0.5rem', 
                          fontSize: '0.75rem', 
                          padding: '0.125rem 0.5rem', 
                          background: '#FEE2E2', 
                          borderRadius: '4px',
                          color: '#DC2626'
                        }}>
                          SUPERSEDED
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem' }}>
                      <span style={{ color: step.status === 'COMPLETED' ? '#10B981' : '#F59E0B' }}>
                        {step.status}
                      </span> | {formatDate(step.completed_at)}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: '#4A5568' }}>
                    Operator: {step.operator_name} ({step.operator_id})
                    {step.is_superseded && step.superseded_at && (
                      <span style={{ marginLeft: '1rem', color: '#DC2626' }}>
                        • Superseded at: {formatDate(step.superseded_at)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Scans */}
                {step.scans && step.scans.length > 0 && (
                  <div style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem' }}>Barcodes Scanned:</div>
                    {step.scans.map((scan, sidx) => (
                      <div key={sidx} style={{ fontSize: '0.75rem', marginBottom: '0.25rem', fontFamily: 'monospace', background: '#FFFBEB', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
                        {scan.scan_type}: {scan.barcode}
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
                        background: weight.is_superseded ? '#FEF3C7' : '#F0FDF4',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        borderLeft: weight.is_superseded ? '3px solid #F59E0B' : '3px solid #10B981'
                      }}>
                        {weight.weight_type} Weight: <strong>{weight.weight_value}t</strong> | Station: <strong>{weight.weighing_station || 'N/A'}</strong>
                        {weight.is_superseded && (
                          <span style={{ marginLeft: '0.5rem', color: '#DC2626', fontSize: '0.65rem' }}>
                            [SUPERSEDED]
                          </span>
                        )}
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
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.5rem' }}>Photos Captured ({step.photos.length}):</div>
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

                {/* Validation Results */}
                {step.validation_results && step.validation_results.length > 0 && (
                  <div style={{ marginLeft: '1rem', marginBottom: '0.5rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                      Validation Results: {step.validation_passed ? '✓ PASSED' : '✗ FAILED'}
                    </div>
                    {step.validation_results.map((vr, vridx) => (
                      <div key={vridx} style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                        {vr.passed ? '✓' : '✗'} {vr.check}: {vr.message}
                      </div>
                    ))}
                  </div>
                )}

                {/* Supervisor Override */}
                {step.supervisor_override && (
                  <div style={{ marginLeft: '1rem', padding: '0.5rem', background: '#FEF3C7', borderRadius: '4px', fontSize: '0.75rem' }}>
                    <strong>⚠️ Supervisor Override Applied</strong>
                    <div>Reason: {step.supervisor_override.reason || 'N/A'}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Report Footer */}
          <div style={{ borderTop: '2px solid #000', paddingTop: '1rem', marginTop: '2rem', fontSize: '0.75rem', textAlign: 'center', color: '#4A5568' }}>
            <p>This is a system-generated report. All data is verified and logged in the database.</p>
            <p>Report Generated: {formatDate(report.generated_at)} | Work Order ID: {report.work_order.id}</p>
          </div>
        </div>
      )}
      </div>
    </>
  );
}

export default CoilPackingReport;
