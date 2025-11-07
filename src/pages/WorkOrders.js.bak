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
  const [selectedMPL, setSelectedMPL] = useState('MPL1');
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    coilId: '',
    mpl: 'ALL',
    status: 'ALL'
  });
  const [selectedWorkOrder, setSelectedWorkOrder] = useState(null);
  const [netWeight, setNetWeight] = useState('');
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

  const fetchWorkOrders = async () => {
    try {
      const response = await axios.get(`${API}/work-orders`);
      setWorkOrders(response.data);
      
      // Fetch FG labels for all work orders
      const fgLabelPromises = response.data.map(async (wo) => {
        try {
          const fgResponse = await axios.get(`${API}/fg-labels/work-order/${wo.id}`);
          return { workOrderId: wo.id, label: fgResponse.data };
        } catch (error) {
          // No FG label for this work order (hasn't reached Step 22 yet)
          return { workOrderId: wo.id, label: null };
        }
      });
      
      const fgLabelResults = await Promise.all(fgLabelPromises);
      const fgLabelMap = {};
      fgLabelResults.forEach(result => {
        fgLabelMap[result.workOrderId] = result.label;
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

  const createManualCoil = async () => {
    // Validation
    if (!newCoil.coil_id || !newCoil.thickness || !newCoil.width || !newCoil.diameter || !newCoil.net_weight) {
      toast.error('Please fill all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/coils/create-manual`, {
        coil_id: newCoil.coil_id,
        thickness: parseFloat(newCoil.thickness),
        width: parseFloat(newCoil.width),
        diameter: parseFloat(newCoil.diameter),
        net_weight: parseFloat(newCoil.net_weight),
        packing_style: newCoil.packing_style
      });
      toast.success(response.data.message);
      setShowCreateCoilModal(false);
      setNewCoil({
        coil_id: '',
        thickness: '',
        width: '',
        diameter: '',
        net_weight: '',
        packing_style: 'DOM1'
      });
      fetchCoils();
      fetchWorkOrders();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create coil');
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
      fetchWorkOrders();
      fetchCoils();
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
      fetchWorkOrders();
      fetchCoils();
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
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">MPL System</div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className="nav-item" data-testid="nav-dashboard">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link to="/work-orders" className="nav-item active" data-testid="nav-work-orders">
            <Package size={20} />
            Work Orders
          </Link>
          {(user?.role === 'MANAGER' || user?.role === 'ADMIN') && (
            <Link to="/manager-dashboard" className="nav-item" data-testid="nav-manager-dashboard">
              <BarChart3 size={20} />
              Manager Dashboard
            </Link>
          )}
          <Link to="/reports" className="nav-item" data-testid="nav-reports">
            <FileText size={20} />
            Reports
          </Link>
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
                  <th>Net Weight</th>
                  <th>FG Barcode</th>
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
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {wo.coil?.net_weight}t
                        {(wo.packing_status === 'NOT_STARTED' || wo.packing_status === 'UNASSIGNED' || wo.packing_status === 'PAUSED') && (
                          <button 
                            onClick={() => openWeightModal(wo)}
                            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', cursor: 'pointer', background: '#4A90E2', color: 'white', border: 'none', borderRadius: '4px' }}
                            data-testid={`update-weight-${wo.coil_id}`}
                          >
                            Update
                          </button>
                        )}
                      </div>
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
              <Label htmlFor="net-weight">Net Weight (tons)</Label>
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

      {/* Create Manual Coil Modal */}
      {showCreateCoilModal && (
        <div className="modal-overlay" onClick={() => setShowCreateCoilModal(false)} data-testid="create-coil-modal">
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginBottom: '1.5rem' }}>Create Manual Coil</h2>
            
            <div style={{ marginBottom: '1rem' }}>
              <Label htmlFor="coil-id">Coil ID *</Label>
              <Input
                id="coil-id"
                placeholder="e.g., 24AC40001"
                value={newCoil.coil_id}
                onChange={(e) => setNewCoil({...newCoil, coil_id: e.target.value})}
                data-testid="new-coil-id"
              />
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
                  placeholder="e.g., 1500"
                  value={newCoil.diameter}
                  onChange={(e) => setNewCoil({...newCoil, diameter: e.target.value})}
                  data-testid="new-coil-diameter"
                />
              </div>
              <div>
                <Label htmlFor="net-weight">Net Weight (tons) *</Label>
                <Input
                  id="net-weight"
                  type="number"
                  step="0.1"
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
              <Button variant="outline" onClick={() => setShowCreateCoilModal(false)} data-testid="cancel-create-coil-btn">Cancel</Button>
              <Button onClick={createManualCoil} disabled={loading} data-testid="confirm-create-coil-btn">Create Coil</Button>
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