import { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { LayoutDashboard, Package, BarChart3, FileText, Plus, RefreshCw, Filter, Shield, User, Clock } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

function WorkOrders() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [workOrders, setWorkOrders] = useState([]);
  const [fgLabels, setFgLabels] = useState({});  // Map work_order_id -> fg_label
  const [coils, setCoils] = useState([]);
  const [selectedCoils, setSelectedCoils] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showCreateCoilModal, setShowCreateCoilModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [selectedMPL, setSelectedMPL] = useState('MPL1');
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    coilId: '',
    mpl: 'ALL',
    status: 'ALL'
  });
  const [selectedWorkOrder, setSelectedWorkOrder] = useState(null);
  const [netWeight, setNetWeight] = useState('');
  const [customerData, setCustomerData] = useState({
    customer: '',
    order_number: ''
  });
  const [newCoil, setNewCoil] = useState({
    coil_id: '',
    customer: '',
    order_number: '',
    thickness: '',
    width: '',
    diameter: '',
    net_weight: '',
    packing_style: 'DOM1'
  });
  const [ws, setWs] = useState(null);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchWorkOrders();
    fetchCoils();
    
    // WebSocket disabled - backend doesn't support real-time updates yet
    
    return () => {
      // Cleanup
    };
  }, []);

  // Refetch work orders when coilId search filter changes
  useEffect(() => {
    fetchWorkOrders();
  }, [filters.coilId]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openDropdownId && !event.target.closest('[data-testid^="actions-"]')) {
        setOpenDropdownId(null);
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openDropdownId]);

  const fetchWorkOrders = async () => {
    try {
      // Pass coil_id filter to backend if search is active
      const params = filters.coilId ? { coil_id: filters.coilId } : {};
      const response = await axios.get(`${API}/work-orders`, { params });
      setWorkOrders(response.data);
      
      // FG labels are now included in the work orders response
      // No need for separate API calls - just extract them
      const fgLabelMap = {};
      response.data.forEach(wo => {
        if (wo.fg_label) {
          fgLabelMap[wo.id] = wo.fg_label;
        }
      });
      setFgLabels(fgLabelMap);
    } catch (error) {
      console.error('Failed to fetch work orders', error);
    }
  };

  const fetchCoils = async () => {
    try {
      const response = await axios.get(`${API}/coils`);
      setCoils(response.data);
    } catch (error) {
      console.error('Failed to fetch coils', error);
    }
  };

  const importMES = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/coils/import-mes`);
      toast.success(response.data.message);
      fetchCoils();
      fetchWorkOrders();
    } catch (error) {
      toast.error('Failed to import MES coils');
    } finally {
      setLoading(false);
    }
  };

  const saveCoil = async () => {
    // Validation
    if (!newCoil.coil_id || !newCoil.thickness || !newCoil.width || !newCoil.diameter || !newCoil.net_weight) {
      toast.error('Please fill all required fields');
      return;
    }

    // Validate positive values
    const thickness = parseFloat(newCoil.thickness);
    const width = parseFloat(newCoil.width);
    const diameter = parseFloat(newCoil.diameter);
    const net_weight = parseFloat(newCoil.net_weight);

    if (thickness <= 0 || width <= 0 || diameter <= 0 || net_weight <= 0) {
      toast.error('Thickness, width, diameter, and weight must be greater than zero');
      return;
    }

    // If editing, ask for password confirmation again before saving
    if (isEditMode) {
      const password = window.prompt('⚠️ Confirm coil update.\n\nPlease re-enter your password to save changes:');
      
      if (!password) {
        toast.error('Password required to save changes');
        return;
      }

      try {
        await axios.post(`${API}/auth/verify-password`, { password });
      } catch (error) {
        toast.error('Invalid password. Changes not saved.');
        return;
      }
    }

    setLoading(true);
    try {
      const coilData = {
        coil_id: newCoil.coil_id,
        thickness,
        width,
        diameter,
        net_weight,
        packing_style: newCoil.packing_style,
        customer: newCoil.customer || null,
        order_number: newCoil.order_number || null
      };

      if (isEditMode) {
        // Update existing coil - password verified above
        const response = await axios.put(`${API}/coils/${newCoil.coil_id}`, coilData);
        toast.success(response.data.message || 'Coil updated successfully');
      } else {
        // Create new coil - no password needed
        const response = await axios.post(`${API}/coils/create-manual`, coilData);
        toast.success(response.data.message);
      }

      setShowCreateCoilModal(false);
      setIsEditMode(false);
      setNewCoil({
        coil_id: '',
        customer: '',
        order_number: '',
        thickness: '',
        width: '',
        diameter: '',
        net_weight: '',
        packing_style: 'DOM1'
      });
      // Fetch both in parallel for faster updates
      await Promise.all([fetchCoils(), fetchWorkOrders()]);
    } catch (error) {
      toast.error(error.response?.data?.detail || `Failed to ${isEditMode ? 'update' : 'create'} coil`);
    } finally {
      setLoading(false);
    }
  };

  const assignCoils = async () => {
    if (selectedCoils.length === 0) {
      toast.error('Please select at least one coil');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/work-orders/assign`, {
        coil_ids: selectedCoils,
        mpl: selectedMPL
      });
      toast.success(response.data.message);
      setSelectedCoils([]);
      setShowAssignModal(false);
      // Fetch both in parallel for faster updates
      await Promise.all([fetchWorkOrders(), fetchCoils()]);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to assign coils');
    } finally {
      setLoading(false);
    }
  };

  const assignSingleCoil = async (coilId, mpl) => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/work-orders/assign`, {
        coil_ids: [coilId],
        mpl: mpl
      });
      toast.success(`Coil ${coilId} assigned to ${mpl}`);
      // Fetch both in parallel for faster updates
      await Promise.all([fetchWorkOrders(), fetchCoils()]);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to assign coil');
    } finally {
      setLoading(false);
    }
  };

  const unassignWorkOrder = async (workOrderId) => {
    try {
      await axios.post(`${API}/work-orders/unassign/${workOrderId}`);
      toast.success('Work order unassigned');
      fetchWorkOrders();
      fetchCoils();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to unassign');
    }
  };

  const openWeightModal = (workOrder) => {
    setSelectedWorkOrder(workOrder);
    setNetWeight(workOrder.coil?.net_weight || '');
    setShowWeightModal(true);
  };

  const updateNetWeight = async () => {
    if (!netWeight) {
      toast.error('Please enter net weight');
      return;
    }

    // Show confirmation for assigned or paused coils
    if (selectedWorkOrder.packing_status === 'NOT_STARTED' || selectedWorkOrder.packing_status === 'PAUSED') {
      const statusMsg = selectedWorkOrder.packing_status === 'PAUSED' 
        ? `This coil packing is currently PAUSED at step ${selectedWorkOrder.current_step}/27.`
        : `This coil has been assigned to ${selectedWorkOrder.assigned_mpl}.`;
      
      const confirmed = window.confirm(
        `⚠️ Warning: You are updating the net weight.\n\n` +
        `${statusMsg}\n\n` +
        `Current Weight: ${selectedWorkOrder.coil?.net_weight}t\n` +
        `New Weight: ${netWeight}t\n\n` +
        `This may affect packing calculations and validation. Are you sure you want to proceed?`
      );
      
      if (!confirmed) {
        return;
      }
    }

    try {
      await axios.put(`${API}/work-orders/${selectedWorkOrder.id}/net-weight`, {
        net_weight: parseFloat(netWeight)
      });
      toast.success('Net weight updated successfully');
      setShowWeightModal(false);
      setNetWeight('');
      fetchWorkOrders();
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Failed to update net weight';
      toast.error(errorMsg);
      console.error('Update weight error:', error.response?.data);
    }
  };

  const openCustomerModal = (workOrder) => {
    setSelectedWorkOrder(workOrder);
    setCustomerData({
      customer: workOrder.coil?.customer || '',
      order_number: workOrder.coil?.order_number || ''
    });
    setShowCustomerModal(true);
  };

  const updateCustomerData = async () => {
    try {
      await axios.put(`${API}/coils/${selectedWorkOrder.coil_id}/customer`, customerData);
      toast.success('Customer & Order details updated');
      setShowCustomerModal(false);
      fetchWorkOrders();
      fetchCoils();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update customer data');
    }
  };

  const openEditCoilModal = async (workOrder) => {
    setOpenDropdownId(null); // Close dropdown
    
    // Ask for password confirmation
    const password = window.prompt('⚠️ You are about to edit coil data.\n\nPlease enter your password to confirm:');
    
    if (!password) {
      toast.error('Password required to edit coil');
      return;
    }

    // Verify password
    try {
      await axios.post(`${API}/auth/verify-password`, { password });
      
      // Password verified, open modal
      setIsEditMode(true);
      setNewCoil({
        coil_id: workOrder.coil_id,
        thickness: workOrder.coil?.thickness || '',
        width: workOrder.coil?.width || '',
        diameter: workOrder.coil?.diameter || '',
        net_weight: workOrder.coil?.net_weight || '',
        packing_style: workOrder.coil?.packing_style || '',
        customer: workOrder.coil?.customer || '',
        order_number: workOrder.coil?.order_number || ''
      });
      setShowCreateCoilModal(true);
    } catch (error) {
      toast.error('Invalid password. Access denied.');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      UNASSIGNED: 'badge badge-secondary',
      NOT_STARTED: 'badge badge-info',
      IN_PROGRESS: 'badge badge-warning',
      PAUSED: 'badge badge-warning',
      COMPLETED: 'badge badge-success',
      ABORTED: 'badge badge-danger'
    };
    return badges[status] || 'badge';
    return badges[status] || 'badge';
  };

  const availableCoils = coils.filter(coil => 
    !workOrders.some(wo => wo.coil_id === coil.coil_id && wo.packing_status !== 'COMPLETED' && wo.packing_status !== 'ABORTED')
  );

  // Apply filters
  const filteredWorkOrders = workOrders.filter(wo => {
    // Exclude PENDING coils (from direct start packing - not yet assigned)
    if (wo.coil_id === 'PENDING') return false;
    
    if (filters.coilId && !wo.coil_id.toLowerCase().includes(filters.coilId.toLowerCase())) return false;
    
    // MPL filter
    if (filters.mpl !== 'ALL') {
      if (filters.mpl === 'UNASSIGNED') {
        // Show only unassigned coils (no MPL assigned yet)
        if (wo.assigned_mpl !== null) return false;
      } else {
        // Show only coils assigned to specific MPL
        if (wo.assigned_mpl !== filters.mpl) return false;
      }
    }
    
    if (filters.status !== 'ALL' && wo.packing_status !== filters.status) return false;
    return true;
  });

  // Pagination
  const totalPages = Math.ceil(filteredWorkOrders.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedWorkOrders = filteredWorkOrders.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="page-container" data-testid="work-orders-page">
      <div className="main-content">
        <div className="content-header">
          <h1>Work Orders</h1>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button onClick={() => setShowCreateCoilModal(true)} disabled={loading} data-testid="create-coil-btn">
              <Plus size={16} />
              Create Manual Coil
            </Button>
            <Button onClick={importMES} disabled={loading} data-testid="import-mes-btn">
              <RefreshCw size={16} />
              Import MES
            </Button>
            <Button onClick={() => setShowAssignModal(true)} data-testid="assign-coils-btn">
              <Plus size={16} />
              Assign Coils
            </Button>
          </div>
        </div>
        <div className="content-body">
          {/* Filters */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <Label htmlFor="filter-coil">Coil ID</Label>
                <Input
                  id="filter-coil"
                  placeholder="Search coil ID..."
                  value={filters.coilId}
                  onChange={(e) => { setFilters({...filters, coilId: e.target.value}); setCurrentPage(1); }}
                  data-testid="filter-coil-input"
                />
              </div>
              <div style={{ minWidth: '150px' }}>
                <Label htmlFor="filter-mpl">MPL Line</Label>
                <select
                  id="filter-mpl"
                  value={filters.mpl}
                  onChange={(e) => { setFilters({...filters, mpl: e.target.value}); setCurrentPage(1); }}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #E2E8F0' }}
                  data-testid="filter-mpl-select"
                >
                  <option value="ALL">All Lines</option>
                  <option value="UNASSIGNED">Unassigned</option>
                  <option value="MPL1">MPL1</option>
                  <option value="MPL2">MPL2</option>
                  <option value="MPL3">MPL3</option>
                </select>
              </div>
              <div style={{ minWidth: '180px' }}>
                <Label htmlFor="filter-status">Status</Label>
                <select
                  id="filter-status"
                  value={filters.status}
                  onChange={(e) => { setFilters({...filters, status: e.target.value}); setCurrentPage(1); }}
                  style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #E2E8F0' }}
                  data-testid="filter-status-select"
                >
                  <option value="ALL">All Status</option>
                  <option value="UNASSIGNED">Unassigned</option>
                  <option value="NOT_STARTED">Not Started</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="PAUSED">Paused</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="ABORTED">Aborted</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: '0.875rem', color: '#64748B' }}>
                Showing {paginatedWorkOrders.length} of {filteredWorkOrders.length} work orders
              </div>
              {(filters.coilId || filters.mpl !== 'ALL' || filters.status !== 'ALL') && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    setFilters({ coilId: '', mpl: 'ALL', status: 'ALL' });
                    setCurrentPage(1);
                  }}
                  data-testid="clear-filters-btn"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Coil ID</th>
                  <th>Customer</th>
                  <th>MPL</th>
                  <th>Station</th>
                  <th>Status</th>
                  <th>Step</th>
                  <th>Packing Style</th>
                  <th>Thickness</th>
                  <th>Width</th>
                  <th>Diameter</th>
                  <th>Net Weight (MT)</th>
                  <th>Gross Weight (MT)</th>
                  <th>FG Barcode</th>
                  <th>Assignments</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedWorkOrders.map((wo) => (
                  <tr key={wo.id} data-testid={`work-order-row-${wo.coil_id}`}>
                    <td><strong>{wo.coil_id}</strong></td>
                    <td>{wo.coil?.customer || '-'}</td>
                    <td>
                      {wo.packing_status === 'UNASSIGNED' ? (
                        <span className="badge badge-secondary">-</span>
                      ) : (
                        <span className="badge badge-primary">{wo.assigned_mpl}</span>
                      )}
                    </td>
                    <td>{wo.assigned_station || '-'}</td>
                    <td><span className={getStatusBadge(wo.packing_status)}>{wo.packing_status.replace('_', ' ')}</span></td>
                    <td>{wo.current_step}/27</td>
                    <td>{wo.coil?.packing_style || '-'}</td>
                    <td>{wo.coil?.thickness}mm</td>
                    <td>{wo.coil?.width}mm</td>
                    <td>{wo.coil?.diameter}mm</td>
                    <td>{wo.coil?.net_weight}</td>
                    <td>
                      {wo.coil?.gross_weight ? (
                        <span>{wo.coil.gross_weight}</span>
                      ) : (
                        <span style={{ color: '#9CA3AF' }}>-</span>
                      )}
                    </td>
                    <td>
                      {fgLabels[wo.id] ? (
                        <span style={{ 
                          fontFamily: 'monospace', 
                          fontSize: '0.875rem',
                          padding: '0.25rem 0.5rem',
                          background: '#DCFCE7',
                          color: '#16A34A',
                          borderRadius: '4px',
                          fontWeight: 600
                        }}>
                          {fgLabels[wo.id].fg_code}
                        </span>
                      ) : (
                        <span style={{ color: '#9CA3AF', fontSize: '0.875rem' }}>Pending Step 22</span>
                      )}
                    </td>
                    {/* Assignments Column */}
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {wo.packing_status === 'UNASSIGNED' && (
                          <div style={{ display: 'flex', gap: '0.25rem' }}>
                            <button 
                              className="btn btn-primary" 
                              style={{ padding: '0.375rem 0.5rem', fontSize: '0.75rem' }} 
                              onClick={() => assignSingleCoil(wo.coil_id, 'MPL1')}
                              data-testid={`assign-mpl1-${wo.coil_id}`}
                            >
                              MPL1
                            </button>
                            <button 
                              className="btn btn-primary" 
                              style={{ padding: '0.375rem 0.5rem', fontSize: '0.75rem' }} 
                              onClick={() => assignSingleCoil(wo.coil_id, 'MPL2')}
                              data-testid={`assign-mpl2-${wo.coil_id}`}
                            >
                              MPL2
                            </button>
                            <button 
                              className="btn btn-primary" 
                              style={{ padding: '0.375rem 0.5rem', fontSize: '0.75rem' }} 
                              onClick={() => assignSingleCoil(wo.coil_id, 'MPL3')}
                              data-testid={`assign-mpl3-${wo.coil_id}`}
                            >
                              MPL3
                            </button>
                          </div>
                        )}
                        {wo.packing_status === 'NOT_STARTED' && (
                          <>
                            <button 
                              className="btn btn-success" 
                              style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }} 
                              onClick={() => navigate('/start-packing', { state: { workOrder: wo } })}
                              data-testid={`start-packing-${wo.coil_id}`}
                            >
                              Start Packing
                            </button>
                            <button 
                              className="btn btn-danger" 
                              style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }} 
                              onClick={() => unassignWorkOrder(wo.id)} 
                              data-testid={`unassign-btn-${wo.coil_id}`}
                            >
                              Unassign
                            </button>
                          </>
                        )}
                        {wo.packing_status === 'IN_PROGRESS' && (
                          <button 
                            className="btn btn-primary" 
                            style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }} 
                            onClick={() => navigate(`/station/${wo.id}`)}
                            data-testid={`continue-packing-${wo.coil_id}`}
                          >
                            Continue
                          </button>
                        )}
                        {wo.packing_status === 'PAUSED' && (
                          <button 
                            className="btn btn-warning" 
                            style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }} 
                            onClick={() => navigate(`/station/${wo.id}`)}
                            data-testid={`resume-packing-${wo.coil_id}`}
                          >
                            Resume
                          </button>
                        )}
                      </div>
                    </td>
                    {/* Actions Column with 3-dot menu */}
                    <td>
                      <div style={{ position: 'relative' }}>
                        <button
                          onClick={() => setOpenDropdownId(openDropdownId === wo.id ? null : wo.id)}
                          style={{
                            background: 'none',
                            border: '1px solid #D1D5DB',
                            borderRadius: '4px',
                            padding: '0.25rem 0.5rem',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            color: '#6B7280'
                          }}
                          title="Actions"
                          data-testid={`actions-menu-${wo.coil_id}`}
                        >
                          ⋮
                        </button>
                        
                        {/* Dropdown Menu */}
                        {openDropdownId === wo.id && (
                          <div
                            style={{
                              position: 'absolute',
                              right: '0',
                              top: '100%',
                              marginTop: '0.25rem',
                              background: 'white',
                              border: '1px solid #D1D5DB',
                              borderRadius: '6px',
                              boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                              zIndex: 1000,
                              minWidth: '180px'
                            }}
                            data-testid={`actions-dropdown-${wo.coil_id}`}
                          >
                            <button
                              onClick={() => openEditCoilModal(wo)}
                              style={{
                                width: '100%',
                                padding: '0.75rem 1rem',
                                border: 'none',
                                background: 'none',
                                textAlign: 'left',
                                cursor: 'pointer',
                                fontSize: '0.875rem',
                                color: '#374151',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                              }}
                              onMouseEnter={(e) => e.target.style.background = '#F3F4F6'}
                              onMouseLeave={(e) => e.target.style.background = 'none'}
                              data-testid={`edit-coil-menu-${wo.coil_id}`}
                            >
                              <span>✏️</span>
                              <span>Edit Coil</span>
                              <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: '#EF4444' }}>🔒</span>
                            </button>
                            <div style={{ borderTop: '1px solid #E5E7EB' }} />
                            <button
                              onClick={() => {
                                setOpenDropdownId(null);
                                openWeightModal(wo);
                              }}
                              style={{
                                width: '100%',
                                padding: '0.75rem 1rem',
                                border: 'none',
                                background: 'none',
                                textAlign: 'left',
                                cursor: 'pointer',
                                fontSize: '0.875rem',
                                color: '#374151',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                              }}
                              onMouseEnter={(e) => e.target.style.background = '#F3F4F6'}
                              onMouseLeave={(e) => e.target.style.background = 'none'}
                              data-testid={`update-weight-menu-${wo.coil_id}`}
                            >
                              <span>⚖️</span>
                              <span>Update Net Weight</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
              <Button 
                variant="outline" 
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))} 
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div style={{ display: 'flex', gap: '0.25rem' }}>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    style={{
                      padding: '0.5rem 0.75rem',
                      border: '1px solid #E2E8F0',
                      borderRadius: '6px',
                      background: page === currentPage ? '#4A90E2' : 'white',
                      color: page === currentPage ? 'white' : '#1E293B',
                      cursor: 'pointer'
                    }}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <Button 
                variant="outline" 
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))} 
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Weight Update Modal */}
      {showWeightModal && (
        <div className="modal-overlay" onClick={() => setShowWeightModal(false)} data-testid="weight-modal">
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Update Net Weight</h2>
            <div style={{ marginBottom: '0.5rem', fontSize: '0.875rem', color: '#64748B' }}>
              Coil: <strong>{selectedWorkOrder?.coil_id}</strong>
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <Label htmlFor="net-weight">Net Weight (MT)</Label>
              <Input
                id="net-weight"
                type="number"
                step="0.1"
                value={netWeight}
                onChange={(e) => setNetWeight(e.target.value)}
                placeholder="Enter net weight"
                data-testid="net-weight-input"
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <Button variant="outline" onClick={() => setShowWeightModal(false)}>Cancel</Button>
              <Button onClick={updateNetWeight}>Update</Button>
            </div>
          </div>
        </div>
      )}

      {/* Customer & Order Update Modal */}
      {showCustomerModal && (
        <div className="modal-overlay" onClick={() => setShowCustomerModal(false)} data-testid="customer-modal">
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Update Customer & Order Details</h2>
            <div style={{ marginBottom: '0.5rem', fontSize: '0.875rem', color: '#64748B' }}>
              Coil: <strong>{selectedWorkOrder?.coil_id}</strong>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <Label htmlFor="customer-name">Customer Name</Label>
              <Input
                id="customer-name"
                type="text"
                value={customerData.customer}
                onChange={(e) => setCustomerData({ ...customerData, customer: e.target.value })}
                placeholder="Enter customer name"
                data-testid="customer-name-input"
              />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <Label htmlFor="order-number">Order Number</Label>
              <Input
                id="order-number"
                type="text"
                value={customerData.order_number}
                onChange={(e) => setCustomerData({ ...customerData, order_number: e.target.value })}
                placeholder="Enter order number"
                data-testid="order-number-input"
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <Button variant="outline" onClick={() => setShowCustomerModal(false)}>Cancel</Button>
              <Button onClick={updateCustomerData}>Update</Button>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Manual Coil Modal */}
      {showCreateCoilModal && (
        <div className="modal-overlay" onClick={() => { setShowCreateCoilModal(false); setIsEditMode(false); }} data-testid="create-coil-modal">
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '1.5rem' }}>{isEditMode ? 'Edit Coil' : 'Create Manual Coil'}</h2>
            
            <div style={{ marginBottom: '1rem' }}>
              <Label htmlFor="coil-id">Coil ID *</Label>
              <Input
                id="coil-id"
                placeholder="e.g., 24AC40001"
                value={newCoil.coil_id}
                onChange={(e) => setNewCoil({...newCoil, coil_id: e.target.value})}
                disabled={isEditMode}
                style={isEditMode ? { background: '#F3F4F6', cursor: 'not-allowed' } : {}}
                data-testid="new-coil-id"
              />
              {isEditMode && <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem' }}>Coil ID cannot be changed</div>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <Label htmlFor="customer">Customer Name</Label>
                <Input
                  id="customer"
                  placeholder="e.g., ACME Corp"
                  value={newCoil.customer}
                  onChange={(e) => setNewCoil({...newCoil, customer: e.target.value})}
                  data-testid="new-coil-customer"
                />
              </div>
              <div>
                <Label htmlFor="order-number">Order Number</Label>
                <Input
                  id="order-number"
                  placeholder="e.g., ORD-2024-1001"
                  value={newCoil.order_number}
                  onChange={(e) => setNewCoil({...newCoil, order_number: e.target.value})}
                  data-testid="new-coil-order-number"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <Label htmlFor="thickness">Thickness (mm) *</Label>
                <Input
                  id="thickness"
                  type="number"
                  step="0.1"
                  min="0.01"
                  placeholder="e.g., 3.6"
                  value={newCoil.thickness}
                  onChange={(e) => setNewCoil({...newCoil, thickness: e.target.value})}
                  data-testid="new-coil-thickness"
                />
              </div>
              <div>
                <Label htmlFor="width">Width (mm) *</Label>
                <Input
                  id="width"
                  type="number"
                  min="1"
                  placeholder="e.g., 1250"
                  value={newCoil.width}
                  onChange={(e) => setNewCoil({...newCoil, width: e.target.value})}
                  data-testid="new-coil-width"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <Label htmlFor="diameter">Diameter (mm) *</Label>
                <Input
                  id="diameter"
                  type="number"
                  min="1"
                  placeholder="e.g., 1500"
                  value={newCoil.diameter}
                  onChange={(e) => setNewCoil({...newCoil, diameter: e.target.value})}
                  data-testid="new-coil-diameter"
                />
              </div>
              <div>
                <Label htmlFor="net-weight">Net Weight (MT) *</Label>
                <Input
                  id="net-weight"
                  type="number"
                  step="0.1"
                  min="0.01"
                  placeholder="e.g., 23.6"
                  value={newCoil.net_weight}
                  onChange={(e) => setNewCoil({...newCoil, net_weight: e.target.value})}
                  data-testid="new-coil-weight"
                />
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <Label htmlFor="packing-style">Packing Style *</Label>
              <select
                id="packing-style"
                value={newCoil.packing_style}
                onChange={(e) => setNewCoil({...newCoil, packing_style: e.target.value})}
                style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #E2E8F0' }}
                data-testid="new-coil-packing-style"
              >
                <option value="DOM1">DOM1 - Domestic 1</option>
                <option value="DOM2">DOM2 - Domestic 2</option>
                <option value="EXP1">EXP1 - Export 1</option>
                <option value="EXP2">EXP2 - Export 2</option>
              </select>
            </div>

            <div style={{ padding: '1rem', background: '#EBF5FF', borderRadius: '8px', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              <strong>Barcode Format:</strong><br/>
              {newCoil.coil_id || 'CoilID'} {newCoil.thickness || '0.0'}X{newCoil.width || '0'}X{newCoil.diameter || '0'} {newCoil.net_weight || '0.0'}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <Button variant="outline" onClick={() => { setShowCreateCoilModal(false); setIsEditMode(false); }} data-testid="cancel-create-coil-btn">Cancel</Button>
              <Button onClick={saveCoil} disabled={loading} data-testid="confirm-create-coil-btn">{isEditMode ? 'Update Coil' : 'Create Coil'}</Button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)} data-testid="assign-modal">
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '1.5rem' }}>Assign Coils to MPL</h2>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Select MPL</label>
              <select 
                value={selectedMPL} 
                onChange={(e) => setSelectedMPL(e.target.value)}
                style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #E2E8F0' }}
                data-testid="mpl-select"
              >
                <option value="MPL1">MPL1</option>
                <option value="MPL2">MPL2</option>
                <option value="MPL3">MPL3</option>
              </select>
            </div>
            <div style={{ marginBottom: '1.5rem', maxHeight: '400px', overflowY: 'auto' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Available Coils ({availableCoils.length})</h3>
              {availableCoils.map((coil) => (
                <div key={coil.coil_id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: '#F8FAFC', borderRadius: '6px', marginBottom: '0.5rem' }}>
                  <Checkbox 
                    checked={selectedCoils.includes(coil.coil_id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedCoils([...selectedCoils, coil.coil_id]);
                      } else {
                        setSelectedCoils(selectedCoils.filter(id => id !== coil.coil_id));
                      }
                    }}
                    data-testid={`coil-checkbox-${coil.coil_id}`}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{coil.coil_id}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      {coil.thickness}mm × {coil.width}mm | {coil.net_weight}t | {coil.packing_style}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <Button variant="outline" onClick={() => setShowAssignModal(false)} data-testid="cancel-assign-btn">Cancel</Button>
              <Button onClick={assignCoils} disabled={loading || selectedCoils.length === 0} data-testid="confirm-assign-btn">Assign ({selectedCoils.length})</Button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
        }
        .modal-content {
          background: white;
          border-radius: 12px;
          padding: 2rem;
          max-width: 600px;
          width: 90%;
          max-height: 80vh;
          overflow-y: auto;
          z-index: 10000;
        }
      `}</style>
    </div>
  );
}

export default WorkOrders;
