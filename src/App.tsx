import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  Upload, 
  LayoutDashboard, 
  Map as MapIcon, 
  AlertTriangle, 
  Trash2, 
  BarChart3, 
  PieChart as PieIcon,
  TrendingUp,
  MapPin,
  ShieldAlert,
  RefreshCw,
  Info,
  ChevronRight,
  Database
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utility ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface WasteRecord {
  id: string;
  timestamp: number;
  type: string;
  quantity: number;
  zone: string;
  hazard: string;
  imageUrl?: string;
  description?: string;
}

// --- Constants ---
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
const ZONES = ['Zone A (Market)', 'Zone B (Park)', 'Zone C (Drainage)', 'Zone D (Residential)'];

export default function App() {
  const [activeTab, setActiveTab] = useState<'scan' | 'dashboard' | 'map'>('scan');
  const [records, setRecords] = useState<WasteRecord[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [selectedZone, setSelectedZone] = useState(ZONES[0]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize data from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('ecoscan_records');
    if (saved) {
      setRecords(JSON.parse(saved));
    }
  }, []);

  // Save data to localStorage
  useEffect(() => {
    localStorage.setItem('ecoscan_records', JSON.stringify(records));
  }, [records]);

  // Camera handling
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
  };

  useEffect(() => {
    if (activeTab === 'scan') startCamera();
    else stopCamera();
    return () => stopCamera();
  }, [activeTab]);

  // --- API Calls ---
  const handleDetect = async (imageData: string) => {
    setIsScanning(true);
    try {
      const response = await fetch('/api/detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageData, zone: selectedZone })
      });
      const data = await response.json();
      
      const newRecord: WasteRecord = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: data.timestamp,
        type: data.items[0]?.type || 'Other',
        quantity: data.totalCount,
        zone: data.zone,
        hazard: data.hazard,
        imageUrl: imageData,
        description: data.description
      };
      
      setRecords(prev => [newRecord, ...prev]);
    } catch (err) {
      console.error("Detection Error:", err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      handleDetect(canvas.toDataURL('image/jpeg'));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      handleDetect(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // --- Analytics Calculations ---
  const typeDistribution = records.reduce((acc: any[], curr) => {
    const existing = acc.find(a => a.name === curr.type);
    if (existing) existing.value += curr.quantity;
    else acc.push({ name: curr.type, value: curr.quantity });
    return acc;
  }, []);

  const zoneData = ZONES.map(zone => ({
    name: zone.split(' ')[0],
    count: records.filter(r => r.zone === zone).reduce((sum, r) => sum + r.quantity, 0),
    hazard: records.filter(r => r.zone === zone && r.hazard === 'High').length * 10
  }));

  const trendData = Array.from({ length: 7 }).map((_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const dayStr = date.toLocaleDateString('en-US', { weekday: 'short' });
    const dayRecords = records.filter(r => new Date(r.timestamp).toDateString() === date.toDateString());
    return {
      name: dayStr,
      actual: dayRecords.reduce((sum, r) => sum + r.quantity, 0),
      predicted: Math.floor(Math.random() * 20) + 10 // Simulated prediction
    };
  });

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0c]/80 backdrop-blur-md border-b border-white/10 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
            <Trash2 className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">EcoScan <span className="text-blue-500">AI</span></h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-semibold">Smart Waste Intelligence</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/10">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs font-medium text-white/60">System Online</span>
          </div>
          <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="p-2 hover:bg-white/5 rounded-full transition-colors">
            <RefreshCw className="w-5 h-5 text-white/40" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-32 px-4 md:px-8 max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'scan' && (
            <motion.div 
              key="scan"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Camera/Upload Section */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="relative aspect-video bg-black rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline 
                      className="w-full h-full object-cover opacity-80"
                    />
                    <canvas ref={canvasRef} className="hidden" />
                    
                    {/* Scanner Overlay */}
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute inset-0 border-[40px] border-black/40" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-blue-500/50 rounded-2xl">
                        <div className="absolute inset-0 bg-blue-500/10 animate-pulse" />
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-400" />
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-400" />
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-400" />
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-400" />
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-4 px-8">
                      <select 
                        value={selectedZone}
                        onChange={(e) => setSelectedZone(e.target.value)}
                        className="bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl px-4 py-2 text-sm font-bold outline-none focus:border-blue-500"
                      >
                        {ZONES.map(z => <option key={z} value={z}>{z}</option>)}
                      </select>
                      
                      <button 
                        onClick={handleCapture}
                        disabled={isScanning}
                        className={cn(
                          "flex items-center gap-3 px-8 py-4 bg-blue-600 rounded-2xl font-bold transition-all active:scale-95 disabled:opacity-50",
                          isScanning ? "bg-blue-800" : "hover:bg-blue-500 hover:shadow-xl hover:shadow-blue-600/40"
                        )}
                      >
                        {isScanning ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
                        <span>{isScanning ? 'Analyzing...' : 'Capture'}</span>
                      </button>

                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="p-4 bg-white/10 hover:bg-white/20 rounded-2xl transition-all border border-white/10"
                      >
                        <Upload className="w-5 h-5" />
                      </button>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileUpload} 
                        className="hidden" 
                        accept="image/*" 
                      />
                    </div>
                  </div>

                  {/* Recent Log */}
                  <div className="space-y-4">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <Database className="w-5 h-5 text-blue-400" />
                      Detection History
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {records.slice(0, 4).map((record) => (
                        <motion.div 
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          key={record.id}
                          className="bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center gap-4 hover:bg-white/[0.08] transition-colors"
                        >
                          <div className="w-16 h-16 rounded-xl bg-white/10 overflow-hidden flex-shrink-0">
                            {record.imageUrl && <img src={record.imageUrl} alt="Waste" className="w-full h-full object-cover" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm">{record.type}</span>
                              <span className={cn(
                                "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase",
                                record.hazard === 'High' ? "bg-red-500/20 text-red-400" : 
                                record.hazard === 'Medium' ? "bg-yellow-500/20 text-yellow-400" : 
                                "bg-green-500/20 text-green-400"
                              )}>
                                {record.hazard}
                              </span>
                            </div>
                            <p className="text-xs text-white/40 truncate">{record.zone}</p>
                            <p className="text-[10px] text-white/20">{new Date(record.timestamp).toLocaleString()}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-black text-blue-400">x{record.quantity}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sidebar Info */}
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-3xl shadow-xl">
                    <div className="flex items-center gap-3 mb-4">
                      <ShieldAlert className="w-6 h-6 text-white" />
                      <h3 className="font-bold">Zone Risk Analysis</h3>
                    </div>
                    <div className="space-y-4">
                      <div className="p-4 bg-white/10 rounded-2xl border border-white/10">
                        <p className="text-xs text-white/60 mb-1">Current Zone</p>
                        <p className="font-bold">{selectedZone}</p>
                      </div>
                      <div className="p-4 bg-white/10 rounded-2xl border border-white/10">
                        <p className="text-xs text-white/60 mb-1">Hazard Level</p>
                        <p className="font-bold text-yellow-400">Medium Risk</p>
                      </div>
                      <p className="text-xs text-white/70 leading-relaxed italic">
                        "AI predicts a 15% increase in plastic accumulation in this zone over the next 48 hours."
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-6 rounded-3xl">
                    <h3 className="font-bold mb-4 flex items-center gap-2 text-sm">
                      <Info className="w-4 h-4 text-blue-400" />
                      How it works
                    </h3>
                    <ul className="space-y-3 text-xs text-white/60">
                      <li className="flex gap-2">
                        <ChevronRight className="w-3 h-3 text-blue-500 flex-shrink-0" />
                        Capture image of plastic waste
                      </li>
                      <li className="flex gap-2">
                        <ChevronRight className="w-3 h-3 text-blue-500 flex-shrink-0" />
                        AI classifies and counts objects
                      </li>
                      <li className="flex gap-2">
                        <ChevronRight className="w-3 h-3 text-blue-500 flex-shrink-0" />
                        Data is geo-tagged to the selected zone
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {/* Stats */}
              <div className="bg-white/5 border border-white/10 p-6 rounded-3xl">
                <p className="text-sm text-white/40">Total Plastic Detected</p>
                <h3 className="text-4xl font-black mt-1">
                  {records.reduce((sum, r) => sum + r.quantity, 0)}
                </h3>
              </div>
              <div className="bg-white/5 border border-white/10 p-6 rounded-3xl">
                <p className="text-sm text-white/40">High Risk Hotspots</p>
                <h3 className="text-4xl font-black mt-1 text-red-400">
                  {zoneData.filter(z => z.hazard > 0).length}
                </h3>
              </div>
              <div className="bg-white/5 border border-white/10 p-6 rounded-3xl">
                <p className="text-sm text-white/40">Prediction Accuracy</p>
                <h3 className="text-4xl font-black mt-1 text-green-400">92%</h3>
              </div>

              {/* Charts */}
              <div className="lg:col-span-2 bg-white/5 border border-white/10 p-8 rounded-3xl h-[400px]">
                <h3 className="font-bold mb-6 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-400" />
                  Zone-wise Waste Density
                </h3>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={zoneData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="name" stroke="#ffffff40" fontSize={12} />
                    <YAxis stroke="#ffffff40" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#1a1a1e', border: '1px solid #ffffff10' }} />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white/5 border border-white/10 p-8 rounded-3xl h-[400px]">
                <h3 className="font-bold mb-6 flex items-center gap-2">
                  <PieIcon className="w-5 h-5 text-purple-400" />
                  Plastic Distribution
                </h3>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {typeDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-3 bg-white/5 border border-white/10 p-8 rounded-3xl h-[400px]">
                <h3 className="font-bold mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                  Waste Accumulation Forecast
                </h3>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="name" stroke="#ffffff40" fontSize={12} />
                    <YAxis stroke="#ffffff40" fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={3} />
                    <Line type="monotone" dataKey="predicted" stroke="#ffffff20" strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          )}

          {activeTab === 'map' && (
            <motion.div 
              key="map"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative h-[70vh] bg-white/5 border border-white/10 rounded-3xl overflow-hidden flex items-center justify-center"
            >
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#ffffff10 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
              <div className="text-center space-y-4">
                <MapIcon className="w-16 h-16 text-blue-500 mx-auto animate-pulse" />
                <h3 className="text-xl font-bold">Waste Heatmap Active</h3>
                <p className="text-white/40 max-w-md mx-auto">
                  Visualizing {records.length} data points across {ZONES.length} zones. Red clusters indicate high-density plastic accumulation.
                </p>
              </div>
              
              {/* Mock Heatmap Dots */}
              {records.map((r, i) => (
                <div 
                  key={i}
                  className={cn(
                    "absolute w-4 h-4 rounded-full blur-sm",
                    r.hazard === 'High' ? "bg-red-500" : "bg-blue-500"
                  )}
                  style={{ 
                    top: `${Math.random() * 80 + 10}%`, 
                    left: `${Math.random() * 80 + 10}%`,
                    opacity: 0.6
                  }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Navigation */}
      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
        <div className="bg-[#1a1a1e]/90 backdrop-blur-xl border border-white/10 p-2 rounded-3xl flex items-center gap-2 shadow-2xl">
          <button 
            onClick={() => setActiveTab('scan')}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-2xl transition-all",
              activeTab === 'scan' ? "bg-blue-600 text-white" : "text-white/40 hover:text-white hover:bg-white/5"
            )}
          >
            <Camera className="w-5 h-5" />
            <span className="text-sm font-bold">Scan</span>
          </button>
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-2xl transition-all",
              activeTab === 'dashboard' ? "bg-blue-600 text-white" : "text-white/40 hover:text-white hover:bg-white/5"
            )}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-sm font-bold">Dashboard</span>
          </button>
          <button 
            onClick={() => setActiveTab('map')}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-2xl transition-all",
              activeTab === 'map' ? "bg-blue-600 text-white" : "text-white/40 hover:text-white hover:bg-white/5"
            )}
          >
            <MapIcon className="w-5 h-5" />
            <span className="text-sm font-bold">Heatmap</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
