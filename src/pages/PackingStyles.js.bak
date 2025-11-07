import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext, API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { LayoutDashboard, Package, BarChart3, FileText, Plus, Edit, Trash2, Settings } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

function PackingStyles() {
  const { user, logout } = useContext(AuthContext);
  const [styles, setStyles] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingStyle, setEditingStyle] = useState(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    materials: []
  });
  const [newMaterial, setNewMaterial] = useState({ item: '', uom: '', quantity: '' });

  useEffect(() => {
    fetchStyles();
  }, []);

  const fetchStyles = async () => {
    try {
      const response = await axios.get(`${API}/packing-styles`);
      setStyles(response.data);
    } catch (error) {
      console.error('Failed to fetch packing styles', error);
    }
  };

  const openCreateModal = () => {
    setEditingStyle(null);
    setFormData({ code: '', name: '', description: '', materials: [] });
    setShowModal(true);
  };

  const openEditModal = (style) => {
    setEditingStyle(style);
    setFormData({
      code: style.code,
      name: style.name,
      description: style.description || '',
      materials: style.materials || []
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editingStyle) {
        await axios.put(`${API}/packing-styles/${editingStyle.id}`, formData);
        toast.success('Packing style updated');
      } else {
        await axios.post(`${API}/packing-styles`, formData);
        toast.success('Packing style created');
      }
      setShowModal(false);
      fetchStyles();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save packing style');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this packing style?')) return;
    
    try {
      await axios.delete(`${API}/packing-styles/${id}`);
      toast.success('Packing style deleted');
      fetchStyles();
    } catch (error) {
      toast.error('Failed to delete packing style');
    }
  };

  const addMaterial = () => {
    if (!newMaterial.item || !newMaterial.uom || !newMaterial.quantity) {
      toast.error('Please fill all material fields');
      return;
    }
    setFormData({
      ...formData,
      materials: [...formData.materials, { ...newMaterial, quantity: parseFloat(newMaterial.quantity) }]
    });
    setNewMaterial({ item: '', uom: '', quantity: '' });
  };

  const removeMaterial = (index) => {
    setFormData({
      ...formData,
      materials: formData.materials.filter((_, i) => i !== index)
    });
  };

  return (
    <div className="page-container" data-testid="packing-styles-page">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">MPL System</div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className="nav-item" data-testid="nav-dashboard">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link to="/work-orders" className="nav-item" data-testid="nav-work-orders">
            <Package size={20} />
            Work Orders
          </Link>
          <Link to="/packing-styles" className="nav-item active" data-testid="nav-packing-styles">
            <Settings size={20} />
            Packing Styles
          </Link>
          <Link to="/reports" className="nav-item" data-testid="nav-reports">
            <FileText size={20} />
            Reports
          </Link>
          {user?.role === 'ADMIN' && (
            <Link to="/user-administration" className="nav-item" data-testid="nav-user-admin">
              <FileText size={20} />
              User Administration
            </Link>
          )}
          <Link to="/profile" className="nav-item" data-testid="nav-profile">
            <FileText size={20} />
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
          <h1>Packing Styles Configuration</h1>
          <Button onClick={openCreateModal} data-testid="create-style-btn">
            <Plus size={16} />
            Create Style
          </Button>
        </div>
        <div className="content-body">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Materials</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {styles.map((style) => (
                  <tr key={style.id} data-testid={`style-row-${style.code}`}>
                    <td><strong>{style.code}</strong></td>
                    <td>{style.name}</td>
                    <td>{style.description || '-'}</td>
                    <td>{style.materials?.length || 0} items</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          className="btn btn-secondary" 
                          style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }} 
                          onClick={() => openEditModal(style)}
                          data-testid={`edit-style-${style.code}`}
                        >
                          <Edit size={14} /> Edit
                        </button>
                        <button 
                          className="btn btn-danger" 
                          style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }} 
                          onClick={() => handleDelete(style.id)}
                          data-testid={`delete-style-${style.code}`}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)} data-testid="style-modal">
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>{editingStyle ? 'Edit' : 'Create'} Packing Style</h2>
            
            <div style={{ marginBottom: '1rem' }}>
              <Label htmlFor="code">Code *</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g., DOM1, EXP1"
                disabled={!!editingStyle}
                data-testid="style-code-input"
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Domestic Standard"
                data-testid="style-name-input"
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
                data-testid="style-desc-input"
              />
            </div>

            <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Bill of Packing Materials (BOPM)</h3>
            
            <div style={{ marginBottom: '1rem', padding: '1rem', background: '#F8FAFC', borderRadius: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '0.5rem', alignItems: 'end' }}>
                <div>
                  <Label>Material Item</Label>
                  <Input
                    value={newMaterial.item}
                    onChange={(e) => setNewMaterial({ ...newMaterial, item: e.target.value })}
                    placeholder="e.g., Wrapping Paper"
                    data-testid="material-item-input"
                  />
                </div>
                <div>
                  <Label>UoM</Label>
                  <Input
                    value={newMaterial.uom}
                    onChange={(e) => setNewMaterial({ ...newMaterial, uom: e.target.value })}
                    placeholder="e.g., sheets"
                    data-testid="material-uom-input"
                  />
                </div>
                <div>
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={newMaterial.quantity}
                    onChange={(e) => setNewMaterial({ ...newMaterial, quantity: e.target.value })}
                    placeholder="0"
                    data-testid="material-qty-input"
                  />
                </div>
                <Button onClick={addMaterial} size="sm" data-testid="add-material-btn">
                  <Plus size={14} /> Add
                </Button>
              </div>
            </div>

            {formData.materials.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <table style={{ width: '100%', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ background: '#F1F5F9' }}>
                      <th style={{ padding: '0.5rem', textAlign: 'left' }}>Item</th>
                      <th style={{ padding: '0.5rem', textAlign: 'left' }}>UoM</th>
                      <th style={{ padding: '0.5rem', textAlign: 'right' }}>Qty</th>
                      <th style={{ padding: '0.5rem' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.materials.map((material, index) => (
                      <tr key={index}>
                        <td style={{ padding: '0.5rem' }}>{material.item}</td>
                        <td style={{ padding: '0.5rem' }}>{material.uom}</td>
                        <td style={{ padding: '0.5rem', textAlign: 'right' }}>{material.quantity}</td>
                        <td style={{ padding: '0.5rem', textAlign: 'center' }}>
                          <button 
                            onClick={() => removeMaterial(index)} 
                            style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <Button variant="outline" onClick={() => setShowModal(false)} data-testid="cancel-style-btn">Cancel</Button>
              <Button onClick={handleSubmit} disabled={!formData.code || !formData.name} data-testid="save-style-btn">
                {editingStyle ? 'Update' : 'Create'}
              </Button>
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
          max-height: 85vh;
          overflow-y: auto;
          z-index: 10000;
        }
      `}</style>
    </div>
  );
}

export default PackingStyles;
