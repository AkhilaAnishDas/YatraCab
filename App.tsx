
import React, { useState, useEffect, useRef } from 'react';
import { Screen, CarType, Location, CAR_RATES, SUGGESTED_LOCATIONS, LocationData } from './types';
import Background from './components/Background';
import SaathiChat from './components/SaathiChat';
import MapPicker from './components/MapPicker';
import { Button, Input, Card } from './components/ui/UI';
import { audioService } from './services/audioService';

const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<Screen>(Screen.LOGIN);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [pickup, setPickup] = useState<Location | null>(null);
  const [dropoff, setDropoff] = useState<Location | null>(null);
  
  const [selectedCar, setSelectedCar] = useState<CarType | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  
  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Cash'>('UPI');
  const [plateNumber, setPlateNumber] = useState('');
  
  // Detailed Payment Sub-states
  const [upiMode, setUpiMode] = useState<'QR' | 'ID' | 'Bank'>('QR');
  const [cardType, setCardType] = useState<'Credit' | 'Debit'>('Credit');
  
  // Payment Form Fields
  const [upiId, setUpiId] = useState('');
  const [upiPin, setUpiPin] = useState('');
  const [selectedBank, setSelectedBank] = useState('SBI');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Trip Details
  const [tripDistance, setTripDistance] = useState<number>(0);
  const [tripDuration, setTripDuration] = useState<number>(0);

  // Autocomplete State
  const [suggestions, setSuggestions] = useState<LocationData[]>([]);
  const [activeField, setActiveField] = useState<'pickup' | 'dropoff' | null>(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  
  // Debounce Timer Ref
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- REAL DISTANCE CALCULATION (Haversine Formula) ---
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const d = R * c; // Distance in km
    return d;
  };

  useEffect(() => {
    if (pickup && dropoff) {
      // Calculate Straight Line Distance
      const dist = calculateDistance(pickup.x, pickup.y, dropoff.x, dropoff.y);
      
      // Multiply by 1.25 to estimate Road Distance (roads are rarely straight)
      const roadDist = Math.round(dist * 1.25);
      
      // Avoid 0km for same city selections
      const finalDist = roadDist === 0 ? 2 : roadDist; 

      setTripDistance(finalDist);
      
      // Time Estimation Logic
      // < 50km = City Traffic (25km/h)
      // > 50km = Highway (70km/h)
      const speed = finalDist < 50 ? 25 : 70;
      const hours = finalDist / speed;
      const mins = Math.round(hours * 60);
      
      setTripDuration(mins);
    }
  }, [pickup, dropoff]);

  const getPrice = (type: CarType) => {
    const rate = CAR_RATES[type];
    return Math.round(rate.base + (tripDistance * rate.perKm));
  };

  // Login Handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (email && password) {
      audioService.resumeContext(); 
      setCurrentScreen(Screen.BOOKING);
    }
  };

  // Live Geocoding via Nominatim API
  const searchLocation = async (query: string) => {
    if (!query) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    setLoadingSuggestions(true);
    try {
      // 1. Filter local suggestions first
      const localResults = SUGGESTED_LOCATIONS.filter(loc => 
        loc.name.toLowerCase().includes(query.toLowerCase())
      );

      // 2. Fetch from OpenStreetMap Nominatim for villages/districts
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=5`);
      const data = await response.json();
      
      const apiResults: LocationData[] = data.map((item: any) => ({
        name: item.display_name,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon)
      }));

      // Merge results: Local prioritized, then API
      // Remove duplicates by name roughly
      const merged = [...localResults, ...apiResults].filter((v, i, a) => a.findIndex(t => t.name === v.name) === i);
      
      setSuggestions(merged.slice(0, 8)); // Limit to 8 suggestions
    } catch (e) {
      console.error("Geocoding failed", e);
      // Fallback to local filtering only
      const localResults = SUGGESTED_LOCATIONS.filter(loc => 
        loc.name.toLowerCase().includes(query.toLowerCase())
      );
      setSuggestions(localResults);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // Text Change for Autocomplete
  const handleTextChange = (type: 'pickup' | 'dropoff', value: string) => {
    const currentLoc = type === 'pickup' ? pickup : dropoff;
    
    // Update local state text
    if (type === 'pickup') {
      setPickup({ x: currentLoc?.x || 0, y: currentLoc?.y || 0, name: value });
    } else {
      setDropoff({ x: currentLoc?.x || 0, y: currentLoc?.y || 0, name: value });
    }

    setActiveField(type);

    // Debounce the API call
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (value.length > 2) {
      setLoadingSuggestions(true);
      searchTimeoutRef.current = setTimeout(() => {
        searchLocation(value);
      }, 500); // Wait 500ms after typing stops
    } else {
      setSuggestions([]);
      setLoadingSuggestions(false);
    }
  };

  const handleSuggestionClick = (type: 'pickup' | 'dropoff', loc: LocationData) => {
    // Keep just the main part of the name for cleaner display if it's too long
    const shortName = loc.name.split(',')[0] + (loc.name.split(',')[1] ? ', ' + loc.name.split(',')[1] : '');

    if (type === 'pickup') {
      setPickup({ x: loc.lat, y: loc.lng, name: shortName });
    } else {
      setDropoff({ x: loc.lat, y: loc.lng, name: shortName });
    }
    
    setSuggestions([]);
    setActiveField(null);
    audioService.playClick();
  };

  // Car Booking Handler
  const handleBookRide = () => {
    if (selectedCar && pickup && dropoff) {
      setCurrentScreen(Screen.PROCESSING);
      setIsAnimating(true);
      
      setTimeout(() => {
        setIsAnimating(false);
        const rNum = Math.floor(1000 + Math.random() * 9000);
        setPlateNumber(`MH 01 YC ${rNum}`);
        setCurrentScreen(Screen.PAYMENT);
      }, 4000); 
    }
  };

  const handlePayment = () => {
    setCurrentScreen(Screen.SUCCESS);
  };

  const handleReset = () => {
    setPickup(null);
    setDropoff(null);
    setSelectedCar(null);
    setTripDistance(0);
    setTripDuration(0);
    setCurrentScreen(Screen.BOOKING);
    // Reset payment fields
    setUpiId('');
    setUpiPin('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
  };

  // --- RENDERERS ---

  const renderLogin = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <div className="text-6xl mb-8 animate-bounce text-yellow-500 drop-shadow-[0_0_15px_rgba(234,179,8,0.5)]">🚖</div>
      <Card className="w-full max-w-md">
        <h2 className="text-2xl font-display font-bold text-center mb-6 text-white">Login to YatraCab</h2>
        <form onSubmit={handleLogin} className="space-y-4">
          <Input 
            type="email" 
            placeholder="enter@email.com" 
            label="Email Address" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input 
            type="password" 
            placeholder="••••••••" 
            label="Password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" className="w-full mt-4">Login</Button>
        </form>
      </Card>
    </div>
  );

  const renderBooking = () => (
    <div className="w-full max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="space-y-6">
        <Card className="relative overflow-visible z-20">
          <h2 className="text-xl font-display font-bold mb-6 flex items-center gap-2">
            <i className="fas fa-route text-yellow-500"></i> Plan Your Journey
          </h2>
          
          <div className="flex flex-col gap-6 relative">
            <div className="absolute left-6 top-10 bottom-10 w-0.5 bg-gray-700 z-0"></div>

            {/* Pickup Input */}
            <div className="relative z-10">
               <div className="flex items-center gap-3 mb-2">
                 <div className="w-6 h-6 rounded-full bg-green-500/20 border border-green-500 flex items-center justify-center shadow-[0_0_10px_rgba(34,197,94,0.3)]">
                   <div className="w-2 h-2 rounded-full bg-green-500"></div>
                 </div>
                 <span className="text-sm font-bold text-green-400 uppercase tracking-wider">Pickup</span>
               </div>
               
               <Input 
                 value={pickup?.name || ''}
                 onChange={(e) => handleTextChange('pickup', e.target.value)}
                 onFocus={() => { audioService.playClick(); }}
                 placeholder="Enter any Village, District, or City..."
                 autoComplete="off"
                 className="border-gray-600 focus:border-green-500"
               />
               {activeField === 'pickup' && (loadingSuggestions || suggestions.length > 0) && (
                 <ul className="absolute left-0 right-0 top-full mt-1 bg-slate-800 border border-gray-600 rounded-lg shadow-xl z-50 max-h-48 overflow-y-auto">
                   {loadingSuggestions && (
                     <li className="px-4 py-2 text-sm text-gray-400 italic">
                       <i className="fas fa-spinner fa-spin mr-2"></i> Searching India...
                     </li>
                   )}
                   {!loadingSuggestions && suggestions.map((loc, idx) => (
                     <li 
                      key={idx} 
                      className="px-4 py-2 hover:bg-slate-700 cursor-pointer text-sm text-gray-200 border-b border-gray-700 last:border-0 truncate"
                      onClick={() => handleSuggestionClick('pickup', loc)}
                     >
                       <i className="fas fa-map-marker-alt mr-2 text-green-500"></i> {loc.name}
                     </li>
                   ))}
                 </ul>
               )}
            </div>
            
            {/* Dropoff Input */}
            <div className="relative z-10">
               <div className="flex items-center gap-3 mb-2">
                 <div className="w-6 h-6 rounded-full bg-red-500/20 border border-red-500 flex items-center justify-center shadow-[0_0_10px_rgba(239,68,68,0.3)]">
                   <div className="w-2 h-2 rounded-full bg-red-500"></div>
                 </div>
                 <span className="text-sm font-bold text-red-400 uppercase tracking-wider">Destination</span>
               </div>

               <Input 
                 value={dropoff?.name || ''}
                 onChange={(e) => handleTextChange('dropoff', e.target.value)}
                 onFocus={() => { audioService.playClick(); }}
                 placeholder="Enter any Village, District, or City..."
                 autoComplete="off"
                 className="border-gray-600 focus:border-red-500"
               />
               {activeField === 'dropoff' && (loadingSuggestions || suggestions.length > 0) && (
                 <ul className="absolute left-0 right-0 top-full mt-1 bg-slate-800 border border-gray-600 rounded-lg shadow-xl z-50 max-h-48 overflow-y-auto">
                   {loadingSuggestions && (
                     <li className="px-4 py-2 text-sm text-gray-400 italic">
                       <i className="fas fa-spinner fa-spin mr-2"></i> Searching India...
                     </li>
                   )}
                   {!loadingSuggestions && suggestions.map((loc, idx) => (
                     <li 
                      key={idx} 
                      className="px-4 py-2 hover:bg-slate-700 cursor-pointer text-sm text-gray-200 border-b border-gray-700 last:border-0 truncate"
                      onClick={() => handleSuggestionClick('dropoff', loc)}
                     >
                       <i className="fas fa-map-marker-alt mr-2 text-red-500"></i> {loc.name}
                     </li>
                   ))}
                 </ul>
               )}
            </div>
          </div>
        </Card>

        {/* Map View */}
        <MapPicker pickup={pickup} dropoff={dropoff} />
      </div>

      <div className="space-y-6">
        {/* Trip Summary Card */}
        {pickup && dropoff && tripDistance > 0 && (
          <div className="p-6 bg-slate-900/80 rounded-xl border border-gray-600 shadow-2xl animate-in fade-in slide-in-from-right-4">
             <div className="flex justify-between items-center mb-4 border-b border-gray-700 pb-4">
                <div>
                  <div className="text-xs text-gray-400 uppercase tracking-wide">Total Distance</div>
                  <div className="text-3xl font-bold font-mono text-white mt-1">{tripDistance} <span className="text-sm text-gray-500">km</span></div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-gray-400 uppercase tracking-wide">Est. Time</div>
                  <div className="text-3xl font-bold font-mono text-blue-400 mt-1">
                    {tripDuration > 60 
                      ? `${Math.floor(tripDuration/60)}h ${tripDuration%60}m` 
                      : `${tripDuration} min`
                    }
                  </div>
                </div>
             </div>
             <div className="flex justify-between items-center text-xs text-gray-500 uppercase">
                <span>Calculated via GPS Coords</span>
                <span>Optimized Route</span>
             </div>
          </div>
        )}

        {/* Car Selection */}
        {pickup && dropoff && (
          <Card className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h3 className="text-lg font-display font-bold mb-4">Select Ride Type</h3>
            <div className="space-y-3">
              {(Object.keys(CAR_RATES) as CarType[]).map((type) => {
                 const price = getPrice(type);
                 return (
                  <div 
                    key={type}
                    onClick={() => { setSelectedCar(type); audioService.playClick(); }}
                    className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between hover:scale-[1.02] ${selectedCar === type ? 'border-yellow-500 bg-slate-800 shadow-[0_0_15px_rgba(234,179,8,0.2)]' : 'border-gray-700 bg-slate-900/50 hover:bg-slate-800'}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-4xl bg-slate-700 p-2 rounded-lg">
                        {type === CarType.SEDAN ? '🚗' : type === CarType.PRIME ? '🚙' : '🚐'}
                      </div>
                      <div>
                        <div className="font-bold text-lg">{type}</div>
                        <div className="text-xs text-gray-400">
                           {type === CarType.SEDAN ? 'Economic' : type === CarType.PRIME ? 'Comfort' : 'Large'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl text-green-400 font-mono font-bold">₹{price}</div>
                    </div>
                    {type === CarType.SEDAN && (
                      <div className="absolute top-0 right-0 bg-green-600 text-[10px] font-bold text-white px-2 py-1 rounded-bl-lg rounded-tr-lg">BEST VALUE</div>
                    )}
                  </div>
                );
              })}
            </div>
            <Button 
              className="w-full mt-6 text-lg py-4" 
              disabled={!selectedCar} 
              variant="accent"
              onClick={handleBookRide}
            >
              Request Yatra Now
            </Button>
          </Card>
        )}
      </div>
    </div>
  );

  const renderProcessing = () => (
    <div className="flex flex-col items-center justify-center min-h-[50vh]">
      <h2 className="text-3xl font-display font-bold mb-8 animate-pulse text-yellow-400">
        Connecting to Drivers...
      </h2>
      
      <div className="w-full max-w-md bg-slate-800 h-1 rounded-full overflow-hidden relative mb-8">
        <div className="absolute top-0 left-0 h-full w-1/3 bg-gradient-to-r from-transparent via-yellow-500 to-transparent animate-drive"></div>
      </div>
      
      <div className="relative w-64 h-20 overflow-hidden">
         <div className="absolute top-0 left-0 text-6xl animate-drive" style={{ animationDuration: '2s' }}>
           🚖
         </div>
      </div>

      <div className="mt-8 text-gray-400 text-sm font-mono">
        Finding the best DRIVER for you...
      </div>
    </div>
  );

  const renderPayment = () => {
    const finalPrice = selectedCar ? getPrice(selectedCar) : 0;
    
    return (
      <div className="w-full max-w-lg mx-auto">
        <Card className="min-h-[500px]">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-500 shadow-lg">
              <i className="fas fa-check text-2xl text-green-400"></i>
            </div>
            <h2 className="text-2xl font-display font-bold">Driver Arriving Soon!</h2>
            <div className="flex justify-center items-center gap-2 text-gray-400 mt-2">
               <span className="bg-slate-800 px-2 py-1 rounded text-xs border border-gray-600">Rajesh K.</span>
               <span className="bg-black px-2 py-1 rounded text-xs font-mono text-yellow-500 border border-yellow-600/30">{plateNumber}</span>
            </div>
          </div>

          <div className="bg-slate-800 p-4 rounded mb-6 flex justify-between items-center border border-gray-700">
            <div>
              <div className="text-xs text-gray-400 uppercase">Total Fare</div>
              <div className="text-2xl font-bold font-mono text-yellow-400">₹{finalPrice}</div>
            </div>
            <div className="text-right">
               <div className="text-xs text-gray-400 uppercase">Distance</div>
               <div className="text-sm text-gray-300 font-mono">{tripDistance} km</div>
            </div>
          </div>

          <h3 className="text-sm font-bold uppercase text-gray-400 mb-3">Select Payment Method</h3>
          
          {/* Main Payment Tabs */}
          <div className="flex gap-2 mb-6 p-1 bg-slate-800 rounded-lg">
            {['UPI', 'Card', 'Cash'].map((method) => (
              <button
                key={method}
                onClick={() => { setPaymentMethod(method as any); audioService.playClick(); }}
                className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${
                  paymentMethod === method 
                  ? 'bg-slate-700 text-yellow-500 shadow-sm' 
                  : 'text-gray-400 hover:text-white'
                }`}
              >
                {method}
              </button>
            ))}
          </div>

          {/* DYNAMIC CONTENT AREA */}
          <div className="min-h-[200px]">
            {/* UPI SECTION */}
            {paymentMethod === 'UPI' && (
              <div className="animate-in fade-in slide-in-from-bottom-2">
                <div className="flex justify-center gap-2 mb-4">
                  <button 
                    onClick={() => setUpiMode('QR')} 
                    className={`px-4 py-1.5 rounded-full text-xs border transition-colors ${upiMode === 'QR' ? 'bg-green-500/10 border-green-500 text-green-400' : 'border-gray-600 text-gray-400'}`}
                  >
                    Scan QR
                  </button>
                  <button 
                    onClick={() => setUpiMode('ID')} 
                    className={`px-4 py-1.5 rounded-full text-xs border transition-colors ${upiMode === 'ID' ? 'bg-blue-500/10 border-blue-500 text-blue-400' : 'border-gray-600 text-gray-400'}`}
                  >
                    UPI ID
                  </button>
                  <button 
                    onClick={() => setUpiMode('Bank')} 
                    className={`px-4 py-1.5 rounded-full text-xs border transition-colors ${upiMode === 'Bank' ? 'bg-purple-500/10 border-purple-500 text-purple-400' : 'border-gray-600 text-gray-400'}`}
                  >
                    Bank
                  </button>
                </div>

                {upiMode === 'QR' && (
                  <div className="text-center bg-white p-4 rounded-xl mx-auto w-48 shadow-lg mb-4">
                     <div className="w-40 h-40 bg-gray-100 mx-auto relative overflow-hidden grid grid-cols-6 grid-rows-6 gap-0.5 p-1">
                        {Array.from({length: 36}).map((_, i) => (
                          <div key={i} className={`bg-black ${Math.random() > 0.4 ? 'opacity-100' : 'opacity-10'}`}></div>
                        ))}
                        {/* QR Corners */}
                        <div className="absolute top-1 left-1 w-8 h-8 border-4 border-black"></div>
                        <div className="absolute top-1 right-1 w-8 h-8 border-4 border-black"></div>
                        <div className="absolute bottom-1 left-1 w-8 h-8 border-4 border-black"></div>
                     </div>
                     <p className="text-black text-xs font-bold mt-2">Scan with any UPI App</p>
                  </div>
                )}

                {upiMode === 'ID' && (
                  <div className="space-y-4 pt-2">
                    <Input 
                      label="Enter UPI ID" 
                      placeholder="mobile@upi" 
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                    />
                    <div className="relative">
                      <Input 
                        label="UPI PIN" 
                        type="password" 
                        placeholder="••••••" 
                        maxLength={6}
                        className="tracking-[0.5em] font-mono text-center"
                        value={upiPin}
                        onChange={(e) => setUpiPin(e.target.value)}
                      />
                      <i className="fas fa-lock absolute right-3 top-9 text-gray-500"></i>
                    </div>
                  </div>
                )}

                {upiMode === 'Bank' && (
                  <div className="space-y-4 pt-2">
                    <div className="w-full">
                      <label className="block text-gray-400 text-xs uppercase tracking-wider mb-2 font-display">Select Bank</label>
                      <div className="relative">
                        <select 
                          value={selectedBank}
                          onChange={(e) => setSelectedBank(e.target.value)}
                          className="w-full bg-slate-800/50 border border-gray-600 rounded p-3 text-white appearance-none focus:outline-none focus:border-purple-500"
                        >
                          <option value="SBI">State Bank of India</option>
                          <option value="HDFC">HDFC Bank</option>
                          <option value="ICICI">ICICI Bank</option>
                          <option value="Axis">Axis Bank</option>
                        </select>
                        <i className="fas fa-chevron-down absolute right-4 top-4 text-gray-400 pointer-events-none"></i>
                      </div>
                    </div>
                    <Input 
                      label="UPI PIN" 
                      type="password" 
                      placeholder="••••••" 
                      maxLength={6}
                      className="tracking-[0.5em] font-mono text-center"
                      value={upiPin}
                      onChange={(e) => setUpiPin(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}

            {/* CARD SECTION */}
            {paymentMethod === 'Card' && (
              <div className="animate-in fade-in slide-in-from-bottom-2 space-y-4">
                 <div className="flex gap-6 mb-4 px-2">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${cardType === 'Credit' ? 'border-yellow-500' : 'border-gray-500'}`}>
                        {cardType === 'Credit' && <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>}
                      </div>
                      <input type="radio" className="hidden" checked={cardType === 'Credit'} onChange={() => setCardType('Credit')} />
                      <span className={`text-sm ${cardType === 'Credit' ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'}`}>Credit Card</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${cardType === 'Debit' ? 'border-yellow-500' : 'border-gray-500'}`}>
                         {cardType === 'Debit' && <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>}
                      </div>
                      <input type="radio" className="hidden" checked={cardType === 'Debit'} onChange={() => setCardType('Debit')} />
                      <span className={`text-sm ${cardType === 'Debit' ? 'text-white' : 'text-gray-400 group-hover:text-gray-200'}`}>Debit Card</span>
                    </label>
                 </div>

                 <div className="relative">
                   <Input 
                     label="Card Number" 
                     placeholder="0000 0000 0000 0000" 
                     maxLength={19} 
                     className="font-mono"
                     value={cardNumber}
                     onChange={(e) => setCardNumber(e.target.value)}
                   />
                   <i className="fab fa-cc-visa absolute right-3 top-9 text-2xl text-gray-500"></i>
                 </div>
                 
                 <div className="flex gap-4">
                   <Input 
                     label="Expiry Date" 
                     placeholder="MM/YY" 
                     maxLength={5} 
                     className="font-mono"
                     value={cardExpiry}
                     onChange={(e) => setCardExpiry(e.target.value)}
                   />
                   <Input 
                     label="CVV" 
                     type="password" 
                     placeholder="123" 
                     maxLength={3} 
                     className="font-mono tracking-widest"
                     value={cardCvv}
                     onChange={(e) => setCardCvv(e.target.value)}
                   />
                 </div>
              </div>
            )}

            {/* CASH SECTION */}
            {paymentMethod === 'Cash' && (
              <div className="text-center py-8 border-2 border-dashed border-gray-600 rounded-xl bg-slate-800/30 animate-in fade-in">
                <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                   <i className="fas fa-hand-holding-dollar text-3xl text-green-400"></i>
                </div>
                <h4 className="font-bold text-white mb-2">Pay Cash to Driver</h4>
                <p className="text-sm text-gray-400 max-w-xs mx-auto">Please ensure you have exact change of <b>₹{finalPrice}</b> to pay driver Rajesh.</p>
              </div>
            )}
          </div>

          <Button variant="accent" className="w-full mt-6" onClick={handlePayment}>
             {paymentMethod === 'Cash' ? 'Confirm Booking' : `Pay ₹${finalPrice}`}
          </Button>
        </Card>
      </div>
    );
  };

  const renderSuccess = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
       <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-green-700 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(34,197,94,0.5)] animate-bounce">
        <i className="fas fa-check text-4xl text-white"></i>
      </div>
      <h2 className="text-3xl font-display font-bold mb-2">Payment Successful</h2>
      <p className="text-xl text-gray-300 mb-8">Ride Confirmed! Have a safe Yatra.</p>
      
      <div className="bg-slate-800 p-6 rounded-lg max-w-sm w-full border border-gray-700 mb-8">
        <div className="flex justify-between mb-2">
          <span className="text-gray-400">Driver</span>
          <span className="font-bold">Rajesh Kumar</span>
        </div>
        <div className="flex justify-between mb-2">
          <span className="text-gray-400">Car</span>
          <span className="font-bold">White Swift Dzire</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Plate</span>
          <span className="font-mono bg-black px-2 rounded text-yellow-500 border border-yellow-600">{plateNumber}</span>
        </div>
      </div>

      <Button variant="secondary" onClick={handleReset}>Book Another Ride</Button>
    </div>
  );

  return (
    <div className="relative min-h-screen flex flex-col">
      <Background />
      
      {/* Header */}
      <header className="relative z-10 p-4 md:p-6 flex items-center justify-between border-b border-gray-800 bg-slate-900/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center text-2xl shadow-[0_0_15px_rgba(234,179,8,0.5)] silver-border">
            🚖
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold tracking-wider text-white">YatraCab</h1>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest">Book Your Cab Anywhere. Anytime</p>
          </div>
        </div>
        
        {currentScreen !== Screen.LOGIN && (
          <div className="flex items-center gap-4">
             <div className="hidden md:block text-right">
               <p className="text-sm font-bold text-gray-200">Welcome User</p>
               <p className="text-xs text-green-400"><i className="fas fa-circle text-[8px] mr-1"></i>Online</p>
             </div>
             <div className="w-10 h-10 rounded-full bg-slate-700 border border-gray-500 flex items-center justify-center">
               <i className="fas fa-user text-gray-300"></i>
             </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 container mx-auto p-4 md:p-6 flex flex-col justify-center">
        {currentScreen === Screen.LOGIN && renderLogin()}
        {currentScreen === Screen.BOOKING && renderBooking()}
        {currentScreen === Screen.PROCESSING && renderProcessing()}
        {currentScreen === Screen.PAYMENT && renderPayment()}
        {currentScreen === Screen.SUCCESS && renderSuccess()}
      </main>
      
      {/* AI Chatbot */}
      <SaathiChat />
    </div>
  );
};

export default App;
