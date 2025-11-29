
export enum Screen {
  LOGIN = 'LOGIN',
  BOOKING = 'BOOKING',
  PROCESSING = 'PROCESSING',
  PAYMENT = 'PAYMENT',
  SUCCESS = 'SUCCESS',
}

export enum CarType {
  SEDAN = 'Sedan',
  PRIME = 'Prime',
  SUV = 'SUV',
}

export interface Location {
  x: number; // Latitude
  y: number; // Longitude
  name: string;
}

export interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
}

// Replaced fixed prices with MOST AFFORDABLE rates starting at ₹7/km
export const CAR_RATES: Record<CarType, { base: number; perKm: number }> = {
  [CarType.SEDAN]: { base: 25, perKm: 7 }, // Starts at ₹7/km
  [CarType.PRIME]: { base: 35, perKm: 9 },
  [CarType.SUV]: { base: 50, perKm: 12 },
};

export interface LocationData {
  name: string;
  lat: number;
  lng: number;
}

// Initial suggestions (Real coordinates for major Indian Cities)
export const SUGGESTED_LOCATIONS: LocationData[] = [
  { name: "Agra, Uttar Pradesh", lat: 27.1767, lng: 78.0081 },
  { name: "Ahmedabad, Gujarat", lat: 23.0225, lng: 72.5714 },
  { name: "Ajmer, Rajasthan", lat: 26.4499, lng: 74.6399 },
  { name: "Allahabad, Uttar Pradesh", lat: 25.4358, lng: 81.8463 },
  { name: "Amritsar, Punjab", lat: 31.6340, lng: 74.8723 },
  { name: "Aurangabad, Maharashtra", lat: 19.8762, lng: 75.3433 },
  { name: "Bangalore, Karnataka", lat: 12.9716, lng: 77.5946 },
  { name: "Bhopal, Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
  { name: "Bhubaneswar, Odisha", lat: 20.2961, lng: 85.8245 },
  { name: "Chandigarh", lat: 30.7333, lng: 76.7794 },
  { name: "Chennai, Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  { name: "Coimbatore, Tamil Nadu", lat: 11.0168, lng: 76.9558 },
  { name: "Dehradun, Uttarakhand", lat: 30.3165, lng: 78.0322 },
  { name: "Delhi", lat: 28.6139, lng: 77.2090 },
  { name: "Faridabad, Haryana", lat: 28.4089, lng: 77.3178 },
  { name: "Gandhinagar, Gujarat", lat: 23.2156, lng: 72.6369 },
  { name: "Ghaziabad, Uttar Pradesh", lat: 28.6692, lng: 77.4538 },
  { name: "Goa", lat: 15.2993, lng: 74.1240 },
  { name: "Gurgaon, Haryana", lat: 28.4595, lng: 77.0266 },
  { name: "Guwahati, Assam", lat: 26.1445, lng: 91.7362 },
  { name: "Hyderabad, Telangana", lat: 17.3850, lng: 78.4867 },
  { name: "Indore, Madhya Pradesh", lat: 22.7196, lng: 75.8577 },
  { name: "Jaipur, Rajasthan", lat: 26.9124, lng: 75.7873 },
  { name: "Jalandhar, Punjab", lat: 31.3260, lng: 75.5762 },
  { name: "Jammu, J&K", lat: 32.7266, lng: 74.8570 },
  { name: "Jodhpur, Rajasthan", lat: 26.2389, lng: 73.0243 },
  { name: "Kanpur, Uttar Pradesh", lat: 26.4499, lng: 80.3319 },
  { name: "Kochi, Kerala", lat: 9.9312, lng: 76.2673 },
  { name: "Kolkata, West Bengal", lat: 22.5726, lng: 88.3639 },
  { name: "Kota, Rajasthan", lat: 25.2138, lng: 75.8648 },
  { name: "Lucknow, Uttar Pradesh", lat: 26.8467, lng: 80.9462 },
  { name: "Ludhiana, Punjab", lat: 30.9010, lng: 75.8573 },
  { name: "Madurai, Tamil Nadu", lat: 9.9252, lng: 78.1198 },
  { name: "Mumbai, Maharashtra", lat: 19.0760, lng: 72.8777 },
  { name: "Mysore, Karnataka", lat: 12.2958, lng: 76.6394 },
  { name: "Nagpur, Maharashtra", lat: 21.1458, lng: 79.0882 },
  { name: "Nashik, Maharashtra", lat: 19.9975, lng: 73.7898 },
  { name: "Navi Mumbai, Maharashtra", lat: 19.0330, lng: 73.0297 },
  { name: "Noida, Uttar Pradesh", lat: 28.5355, lng: 77.3910 },
  { name: "Patna, Bihar", lat: 25.5941, lng: 85.1376 },
  { name: "Pune, Maharashtra", lat: 18.5204, lng: 73.8567 },
  { name: "Raipur, Chhattisgarh", lat: 21.2514, lng: 81.6296 },
  { name: "Rajkot, Gujarat", lat: 22.3039, lng: 70.8022 },
  { name: "Ranchi, Jharkhand", lat: 23.3441, lng: 85.3096 },
  { name: "Shimla, Himachal Pradesh", lat: 31.1048, lng: 77.1734 },
  { name: "Srinagar, J&K", lat: 34.0837, lng: 74.7973 },
  { name: "Surat, Gujarat", lat: 21.1702, lng: 72.8311 },
  { name: "Thiruvananthapuram, Kerala", lat: 8.5241, lng: 76.9366 },
  { name: "Udaipur, Rajasthan", lat: 24.5854, lng: 73.7125 },
  { name: "Vadodara, Gujarat", lat: 22.3072, lng: 73.1812 },
  { name: "Varanasi, Uttar Pradesh", lat: 25.3176, lng: 82.9739 },
  { name: "Vijayawada, Andhra Pradesh", lat: 16.5062, lng: 80.6480 },
  { name: "Visakhapatnam, Andhra Pradesh", lat: 17.6868, lng: 83.2185 }
];
