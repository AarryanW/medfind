import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  TrendingDown, 
  Package, 
  RefreshCw, 
  MapPin, 
  Store, 
  LogOut, 
  ClipboardList, 
  AlertTriangle,
  User
} from 'lucide-react';
import api from '../services/api';

interface Medicine {
  name: string;
  generic_name: string;
}

interface InventoryItem {
  id: string;
  quantity: number;
  updated_at: string;
  medicine: Medicine;
}

const Dashboard: React.FC = () => {
  const [totalMedicines, setTotalMedicines] = useState<number>(0);
  const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>('Never');
  const [pharmacyName, setPharmacyName] = useState<string>('Loading...');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<any>(null);
  
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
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
        setPharmacyName('No Pharmacy Registered');
        setTotalMedicines(0);
        setLowStockItems([]);
        setLoading(false);
        return;
      }

      // Fetch Pharmacy Details
      try {
        const pharResponse = await api.get(`/pharmacy/${user.pharmacy_id}`);
        setPharmacyName(pharResponse.data.name);
      } catch (err) {
        setPharmacyName('Generic Pharmacy Admin');
      }

      // Fetch Inventory items list
      const invResponse = await api.get('/inventory/list');
      const items: InventoryItem[] = invResponse.data;
      setTotalMedicines(items.length);

      // Fetch Low Stock items
      const lowStockResponse = await api.get('/inventory/low-stock');
      setLowStockItems(lowStockResponse.data);

      if (items.length > 0) {
        // Find latest updated_at
        const dates = items.map(i => new Date(i.updated_at).getTime());
        const latestTime = Math.max(...dates);
        setLastUpdated(new Date(latestTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', ' + new Date(latestTime).toLocaleDateString());
      } else {
        setLastUpdated('No items');
      }

    } catch (err: any) {
      setError('Failed to fetch dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [navigate]);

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
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 text-emerald-400 font-medium text-sm transition-all"
            >
              <Store className="h-5 w-5" />
              <span>Dashboard</span>
            </Link>
            <Link 
              to="/inventory" 
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/40 text-sm transition-all"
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
            <h1 className="text-2xl font-bold text-white tracking-tight">{pharmacyName}</h1>
            <p className="text-xs text-slate-400 mt-1">Status Overview & Alert center</p>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={fetchDashboardData}
              className="p-2.5 rounded-lg border border-slate-800 hover:bg-slate-900 text-slate-400 hover:text-white transition-all"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            
            {/* Mobile Header Menu Button */}
            <div className="md:hidden flex gap-2">
              <Link to="/inventory" className="px-3 py-2 bg-slate-900 border border-slate-800 text-xs rounded-lg">Inventory</Link>
              <Link to="/profile" className="px-3 py-2 bg-slate-900 border border-slate-800 text-xs rounded-lg">Profile</Link>
              <button onClick={handleLogout} className="p-2 bg-rose-950/20 border border-rose-900/30 text-rose-400 rounded-lg"><LogOut className="h-4 w-4" /></button>
            </div>
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64">
            <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin mb-3" />
            <p className="text-sm text-slate-400">Loading your dashboard data...</p>
          </div>
        ) : error ? (
          <div className="bg-rose-500/10 border border-rose-500/20 p-6 rounded-xl text-center">
            <AlertTriangle className="h-8 w-8 text-rose-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-rose-300">{error}</p>
            <button 
              onClick={fetchDashboardData}
              className="mt-4 px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        ) : adminUser && !adminUser.pharmacy_id ? (
          <div className="glass-panel p-8 rounded-xl border border-slate-800 text-center max-w-xl mx-auto my-12">
            <Store className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Register Your Pharmacy</h2>
            <p className="text-sm text-slate-400 mb-6">
              You must register your pharmacy details (address, license number, and coordinates) before you can start managing inventory.
            </p>
            <Link 
              to="/profile" 
              className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-lg text-sm transition-all"
            >
              <MapPin className="h-4 w-4" />
              <span>Go to Register Profile</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Total Medicines Card */}
              <div className="glass-card p-6 rounded-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 text-slate-800/30">
                  <Package className="h-16 w-16" />
                </div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Medicines</p>
                <h3 className="text-4xl font-extrabold text-white mt-3">{totalMedicines}</h3>
                <p className="text-[10px] text-slate-500 mt-2">Active catalog entries in inventory</p>
              </div>

              {/* Low Stock count Card */}
              <div className="glass-card p-6 rounded-xl relative overflow-hidden border-rose-500/10">
                <div className="absolute top-0 right-0 p-6 text-rose-500/10">
                  <TrendingDown className="h-16 w-16" />
                </div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Low Stock Warnings</p>
                <h3 className={`text-4xl font-extrabold mt-3 ${lowStockItems.length > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                  {lowStockItems.length}
                </h3>
                <p className="text-[10px] text-slate-500 mt-2">Medicines with less than 10 units left</p>
              </div>

              {/* Last Sync Card */}
              <div className="glass-card p-6 rounded-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 text-slate-800/30">
                  <RefreshCw className="h-16 w-16" />
                </div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Last Stock Change</p>
                <h3 className="text-lg font-bold text-white mt-5 truncate">{lastUpdated}</h3>
                <p className="text-[10px] text-slate-500 mt-2">Timestamp of last quantity update</p>
              </div>
            </div>

            {/* Low Stock Alert Table Section */}
            <div className="glass-panel rounded-xl overflow-hidden border border-slate-800">
              <div className="px-6 py-5 border-b border-slate-800/60 flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-400">
                  <AlertTriangle className="h-5 w-5" />
                  <h2 className="font-bold text-white tracking-tight text-sm uppercase">Critical Low-Stock Alerts (&lt; 10 Units)</h2>
                </div>
                <span className="bg-rose-500/15 text-rose-400 text-xs font-semibold px-2 py-0.5 rounded-full border border-rose-500/20">
                  Needs Attention
                </span>
              </div>
              
              {lowStockItems.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">
                  🟢 All medicine stocks are healthy (10+ units). No warnings to display!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800/60 text-slate-400 text-xs font-medium uppercase tracking-wider">
                        <th className="px-6 py-4">Medicine Name</th>
                        <th className="px-6 py-4">Generic Name</th>
                        <th className="px-6 py-4 text-center">Remaining Quantity</th>
                        <th className="px-6 py-4 text-right">Last Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40 text-sm">
                      {lowStockItems.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-900/30 transition-colors">
                          <td className="px-6 py-4 font-semibold text-white">{item.medicine.name}</td>
                          <td className="px-6 py-4 text-slate-400 italic">{item.medicine.generic_name || 'N/A'}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-xs font-extrabold px-3 py-1 rounded-lg">
                              {item.quantity} units
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right text-slate-500 text-xs">
                            {new Date(item.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
