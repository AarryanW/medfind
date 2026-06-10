import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Package, 
  Store, 
  ClipboardList, 
  MapPin, 
  LogOut, 
  Save, 
  Activity, 
  ShieldAlert,
  User,
  Info
} from 'lucide-react';
import api from '../services/api';

const Profile: React.FC = () => {
  const [adminUser, setAdminUser] = useState<any>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState<number>(28.4595); // Gurugram default coords
  const [longitude, setLongitude] = useState<number>(77.0266);
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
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

        if (user.pharmacy_id) {
          setIsRegistered(true);
          const response = await api.get(`/pharmacy/${user.pharmacy_id}`);
          const p = response.data;
          setName(p.name);
          setAddress(p.address);
          setLatitude(p.latitude);
          setLongitude(p.longitude);
          setPhone(p.phone || '');
          setLicenseNumber(p.license_number || '');
        } else {
          setIsRegistered(false);
        }
      } catch (err: any) {
        setError('Failed to load pharmacy profile details.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      if (isRegistered) {
        // Update pharmacy
        const response = await api.put('/pharmacy/update', {
          address,
          phone,
          license_number: licenseNumber
        });
        setSuccess('Pharmacy profile updated successfully!');
      } else {
        // Register new pharmacy
        const response = await api.post('/pharmacy/register', {
          name,
          address,
          latitude,
          longitude,
          phone,
          license_number: licenseNumber
        });
        
        // Update local user info with newly linked pharmacy_id
        const updatedUser = { ...adminUser, pharmacy_id: response.data.id };
        localStorage.setItem('medfind_user', JSON.stringify(updatedUser));
        setAdminUser(updatedUser);
        setIsRegistered(true);
        setSuccess('Pharmacy registered successfully! You can now manage stock.');
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'An error occurred while saving profile.');
    } finally {
      setSaving(false);
    }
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
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/40 text-sm transition-all"
            >
              <ClipboardList className="h-5 w-5" />
              <span>Inventory</span>
            </Link>
            <Link 
              to="/profile" 
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 text-emerald-400 font-medium text-sm transition-all"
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
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-white tracking-tight">Pharmacy Profile</h1>
          <p className="text-xs text-slate-400 mt-1">
            {isRegistered ? 'Modify pharmacy address and licensing details' : 'Set up your pharmacy location'}
          </p>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64">
            <Activity className="h-8 w-8 text-emerald-500 animate-spin mb-3" />
            <p className="text-sm text-slate-400">Loading profile...</p>
          </div>
        ) : (
          <div className="max-w-3xl">
            {error && (
              <div className="mb-6 flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-lg text-rose-300 text-sm">
                <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mb-6 flex items-start gap-3 bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-lg text-emerald-300 text-sm">
                <Info className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <div className="glass-panel p-6 md:p-8 rounded-xl border border-slate-800">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Pharmacy Name */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      Pharmacy Name
                    </label>
                    <input
                      type="text"
                      required
                      disabled={isRegistered}
                      placeholder="e.g. ABC Medicos"
                      className="w-full px-4 py-3 rounded-lg glass-input text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    {!isRegistered && (
                      <p className="text-[10px] text-slate-500 mt-1">Once created, the pharmacy name is locked and cannot be changed.</p>
                    )}
                  </div>

                  {/* License Number */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      Pharmacy License Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. DL-14-123456"
                      className="w-full px-4 py-3 rounded-lg glass-input text-sm"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                    />
                  </div>

                  {/* Contact Phone */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      Contact Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. +91 9876543210"
                      className="w-full px-4 py-3 rounded-lg glass-input text-sm"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  {/* Coordinates: Latitude */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      Latitude Coordinates
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      disabled={isRegistered}
                      className="w-full px-4 py-3 rounded-lg glass-input text-sm disabled:opacity-60"
                      value={latitude}
                      onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                    />
                  </div>

                  {/* Coordinates: Longitude */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      Longitude Coordinates
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      disabled={isRegistered}
                      className="w-full px-4 py-3 rounded-lg glass-input text-sm disabled:opacity-60"
                      value={longitude}
                      onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                    />
                  </div>

                  {/* Full Address */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      Physical Address
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Enter street, market sector, and city details..."
                      className="w-full px-4 py-3 rounded-lg glass-input text-sm"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    ></textarea>
                  </div>
                </div>

                {!isRegistered && (
                  <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-lg text-slate-400 text-xs flex gap-2">
                    <Info className="h-4 w-4 text-emerald-400 shrink-0" />
                    <p>Coordinates (latitude/longitude) are critical for consumer nearby searches. Please input correct decimal degrees (e.g. 28.4735, 77.0425 for Sector 14 Gurugram).</p>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-800 flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-3 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-medium text-sm rounded-lg transition-all glow-btn hover:shadow-[0_0_15px_rgba(16,185,129,0.2)] disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>{saving ? 'Saving...' : isRegistered ? 'Save Changes' : 'Register Pharmacy'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Profile;
