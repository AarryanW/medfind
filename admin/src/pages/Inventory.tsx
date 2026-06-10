import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Package, 
  Store, 
  ClipboardList, 
  MapPin, 
  LogOut, 
  Plus, 
  Edit2, 
  Trash2, 
  Check, 
  X, 
  Search, 
  AlertTriangle,
  RefreshCw,
  User
} from 'lucide-react';
import api from '../services/api';

interface Medicine {
  id: string;
  name: string;
  generic_name: string;
  manufacturer: string;
  strength: string;
}

interface InventoryItem {
  id: string;
  pharmacy_id: string;
  medicine_id: string;
  quantity: number;
  updated_at: string;
  medicine: Medicine;
}

const Inventory: React.FC = () => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<any>(null);
  
  // Edit quantity states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState<number>(0);

  // Delete confirmation states
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Add Medicine modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Medicine[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [addQuantity, setAddQuantity] = useState<number>(10);
  const [addError, setAddError] = useState<string | null>(null);
  
  const navigate = useNavigate();

  const fetchInventory = async () => {
    setLoading(true);
    setError(null);
    try {
      const userStr = localStorage.getItem('medfind_user');
      if (!userStr) {
        navigate('/login');
        return;
      }
      const user = JSON.parse(userStr);
      setAdminUser(user);

      if (!user.pharmacy_id) {
        setError('No pharmacy registered. Please set up your pharmacy profile first.');
        setLoading(false);
        return;
      }

      const response = await api.get('/inventory/list');
      setInventory(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to retrieve inventory items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [navigate]);

  // Inline edit functions
  const startEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setEditQuantity(item.quantity);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async (itemId: string) => {
    try {
      const response = await api.put('/inventory/update', {
        inventory_id: itemId,
        quantity: editQuantity
      });
      
      // Update state
      setInventory(prev => prev.map(item => item.id === itemId ? { ...item, quantity: response.data.quantity, updated_at: response.data.updated_at } : item));
      setEditingId(null);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update stock quantity.');
    }
  };

  // Delete function
  const handleDelete = async (itemId: string) => {
    try {
      await api.delete('/inventory/delete', {
        data: { inventory_id: itemId }
      });
      setInventory(prev => prev.filter(item => item.id !== itemId));
      setDeleteConfirmId(null);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete inventory item.');
    }
  };

  // Search medicines for addition
  const handleSearchMedicines = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setSearching(true);
    setAddError(null);
    try {
      const response = await api.get(`/medicine/search?q=${searchQuery}`);
      setSearchResults(response.data);
      if (response.data.length === 0) {
        setAddError('No matching medicines found in catalog.');
      }
    } catch (err: any) {
      setAddError('Error searching medicines.');
    } finally {
      setSearching(false);
    }
  };

  const handleAddMedicineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMedicine || !adminUser?.pharmacy_id) return;

    try {
      const response = await api.post('/inventory/add', {
        pharmacy_id: adminUser.pharmacy_id,
        medicine_id: selectedMedicine.id,
        quantity: addQuantity
      });

      // Refresh inventory list
      await fetchInventory();
      closeAddModal();
    } catch (err: any) {
      setAddError(err.response?.data?.detail || 'Failed to add medicine to inventory.');
    }
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    setSearchQuery('');
    setSearchResults([]);
    setSelectedMedicine(null);
    setAddQuantity(10);
    setAddError(null);
  };

  const handleLogout = () => {
    localStorage.removeItem('medfind_token');
    localStorage.removeItem('medfind_user');
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 glass-panel border-r border-slate-800 flex flex-col justify-between hidden md:flex">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-emerald-500/10 p-2 rounded-lg text-emerald-400">
              <Package className="h-6 w-6" />
            </div>
            <span className="font-bold text-lg tracking-wide text-white">MedFind Admin</span>
          </div>
          
          <nav className="space-y-1">
            <Link 
              to="/dashboard" 
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/40 text-sm transition-all"
            >
              <Store className="h-5 w-5" />
              <span>Dashboard</span>
            </Link>
            <Link 
              to="/inventory" 
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 text-emerald-400 font-medium text-sm transition-all"
            >
              <ClipboardList className="h-5 w-5" />
              <span>Inventory</span>
            </Link>
            <Link 
              to="/profile" 
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/40 text-sm transition-all"
            >
              <MapPin className="h-5 w-5" />
              <span>Pharmacy Profile</span>
            </Link>
          </nav>
        </div>

        <div className="p-6 border-t border-slate-800/60">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-slate-800 h-9 w-9 rounded-full flex items-center justify-center text-slate-300">
              <User className="h-5 w-5" />
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-white truncate">{adminUser?.name || 'Admin'}</p>
              <p className="text-[10px] text-slate-500 truncate">{adminUser?.email || 'admin@medfind.com'}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg border border-slate-800 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 text-xs transition-all"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Stock Inventory</h1>
            <p className="text-xs text-slate-400 mt-1">Add, update, or remove medicines from availability</p>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={fetchInventory}
              className="p-2.5 rounded-lg border border-slate-800 hover:bg-slate-900 text-slate-400 hover:text-white transition-all"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            {adminUser?.pharmacy_id && (
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-semibold transition-all hover:shadow-[0_0_15px_rgba(16,185,129,0.25)]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Medicine</span>
              </button>
            )}
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64">
            <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin mb-3" />
            <p className="text-sm text-slate-400">Loading catalog inventory...</p>
          </div>
        ) : error ? (
          <div className="bg-rose-500/10 border border-rose-500/20 p-6 rounded-xl text-center max-w-xl mx-auto my-12">
            <AlertTriangle className="h-8 w-8 text-rose-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-rose-300 mb-4">{error}</p>
            {error.includes('profile') ? (
              <Link to="/profile" className="inline-block px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg">Register Profile</Link>
            ) : (
              <button onClick={fetchInventory} className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-xs font-semibold">Retry</button>
            )}
          </div>
        ) : inventory.length === 0 ? (
          <div className="glass-panel p-10 rounded-xl text-center max-w-lg mx-auto my-12">
            <ClipboardList className="h-12 w-12 text-slate-500 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white mb-2">Inventory is Empty</h3>
            <p className="text-sm text-slate-400 mb-6">You haven't listed any medicines for your pharmacy yet.</p>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-lg text-sm transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Medicine</span>
            </button>
          </div>
        ) : (
          <div className="glass-panel rounded-xl overflow-hidden border border-slate-800">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/60 text-slate-400 text-xs font-medium uppercase tracking-wider">
                    <th className="px-6 py-4">Medicine Name</th>
                    <th className="px-6 py-4">Generic Name</th>
                    <th className="px-6 py-4">Strength / Manufacturer</th>
                    <th className="px-6 py-4 text-center">In-Stock Quantity</th>
                    <th className="px-6 py-4">Last Updated</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40 text-sm">
                  {inventory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-900/10 transition-colors">
                      <td className="px-6 py-4 font-semibold text-white">
                        {item.medicine.name}
                      </td>
                      <td className="px-6 py-4 text-slate-400 italic">
                        {item.medicine.generic_name || 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-slate-300 block">{item.medicine.strength || 'N/A'}</span>
                        <span className="text-[10px] text-slate-500 block">{item.medicine.manufacturer || 'N/A'}</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {editingId === item.id ? (
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="number"
                              min="0"
                              className="w-20 px-2 py-1 bg-slate-900 border border-slate-700 rounded text-center text-white font-bold"
                              value={editQuantity}
                              onChange={(e) => setEditQuantity(parseInt(e.target.value) || 0)}
                            />
                          </div>
                        ) : (
                          <span className={`inline-block px-3 py-1 rounded-lg text-xs font-extrabold border ${
                            item.quantity < 10 
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          }`}>
                            {item.quantity} units
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs">
                        {new Date(item.updated_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {editingId === item.id ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => saveEdit(item.id)}
                              className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white rounded border border-emerald-500/20 transition-all"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded border border-slate-700 transition-all"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => startEdit(item)}
                              className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded transition-all"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(item.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-all"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirmId && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="w-full max-w-sm glass-panel p-6 rounded-xl border border-slate-800 shadow-2xl">
              <div className="flex items-center gap-3 text-rose-400 mb-4">
                <AlertTriangle className="h-6 w-6" />
                <h3 className="font-bold text-white text-lg">Remove stock listing?</h3>
              </div>
              <p className="text-sm text-slate-400 mb-6">
                Are you sure you want to delete this medicine listing? This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => setDeleteConfirmId(null)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 rounded-lg text-sm font-semibold border border-slate-800 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-sm font-semibold transition-all"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Medicine Modal */}
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="w-full max-w-lg glass-panel rounded-xl border border-slate-850 shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
                <h3 className="font-bold text-white text-lg">Add Medicine to Inventory</h3>
                <button onClick={closeAddModal} className="text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* 1. Search Form */}
                {!selectedMedicine ? (
                  <form onSubmit={handleSearchMedicines} className="space-y-4">
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Search Medicine Catalog
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search by name or generic name (e.g. Paracetamol)..."
                        className="w-full pl-10 pr-24 py-3 rounded-lg glass-input text-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <button
                        type="submit"
                        disabled={searching || !searchQuery.trim()}
                        className="absolute right-2 top-1.5 bottom-1.5 px-4 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-md transition-all disabled:opacity-50"
                      >
                        {searching ? 'Searching...' : 'Search'}
                      </button>
                    </div>

                    {addError && <p className="text-xs text-rose-400">{addError}</p>}

                    {/* Results list */}
                    {searchResults.length > 0 && (
                      <div className="max-h-48 overflow-y-auto border border-slate-800 rounded-lg divide-y divide-slate-800/60 bg-slate-950/40">
                        {searchResults.map((med) => (
                          <div 
                            key={med.id}
                            onClick={() => setSelectedMedicine(med)}
                            className="p-3 text-sm cursor-pointer hover:bg-slate-800/50 flex justify-between items-center transition-all"
                          >
                            <div>
                              <p className="font-semibold text-white">{med.name}</p>
                              <p className="text-xs text-slate-400">{med.generic_name} · {med.strength}</p>
                            </div>
                            <span className="text-[10px] text-slate-500 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                              {med.manufacturer || 'Unknown'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </form>
                ) : (
                  // 2. Quantity Input Form after medicine selected
                  <form onSubmit={handleAddMedicineSubmit} className="space-y-5">
                    <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-lg flex justify-between items-start">
                      <div>
                        <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded uppercase font-bold">Selected</span>
                        <h4 className="text-md font-bold text-white mt-1.5">{selectedMedicine.name}</h4>
                        <p className="text-xs text-slate-400">{selectedMedicine.generic_name} ({selectedMedicine.strength})</p>
                        <p className="text-[10px] text-slate-500 mt-1">{selectedMedicine.manufacturer}</p>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setSelectedMedicine(null)}
                        className="text-xs text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-900/30 px-2 py-1 rounded"
                      >
                        Change
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        Initial Stock Quantity
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        className="w-full py-3 rounded-lg glass-input text-center text-lg font-bold"
                        value={addQuantity}
                        onChange={(e) => setAddQuantity(parseInt(e.target.value) || 0)}
                      />
                      <p className="text-[10px] text-slate-500 mt-1">If the item is already listed, this amount will be added to the current stock.</p>
                    </div>

                    {addError && <p className="text-xs text-rose-400">{addError}</p>}

                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800/40">
                      <button
                        type="button"
                        onClick={closeAddModal}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 rounded-lg text-sm font-semibold border border-slate-800 transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-semibold transition-all"
                      >
                        Add to Inventory
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Inventory;
