export interface User {
  id: string;
  email: string;
}

export interface KilometerRecord {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  morningKm: number;
  nightKm: number;
  totalKm: number;
  createdAt: string;
}

export interface ReceivedMoney {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  amount: number;
  paymentMethod: 'Google Pay' | 'PhonePe' | 'Cash' | 'Other';
  notes?: string;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  category: 'Petrol' | 'CNG' | 'Toll' | 'Parking' | 'Other';
  amount: number;
  notes?: string;
  createdAt: string;
}

export interface TollParkingRecord {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  type: 'Toll' | 'Parking';
  amount: number;
  location: string;
  notes?: string;
  createdAt: string;
}

export interface DashboardStats {
  walletBalance: number;
  todayKm: number;
  todayExpenses: number;
  todayReceived: number;
  todayPetrolCng: number;
  todayToll: number;
  todayParking: number;
  todayAttendance?: 'Present' | 'Absent';
  todayAttendanceDetails?: {
    category?: 'TATA' | 'REGO';
    trips?: number;
    notes?: string;
  };
}

export interface LedgerTransaction {
  id: string;
  userId: string;
  type: 'received' | 'expense' | 'toll_parking';
  date: string;
  time: string;
  category: string; // Payment Method or Expense Category
  amount: number; // positive for received, negative for others
  description: string;
  referenceId: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  status: 'Present' | 'Absent';
  category?: 'TATA' | 'REGO';
  trips?: number;
  notes?: string;
  createdAt: string;
}export interface LocationRecord {
  id: string;
  userId: string;
  latitude: number;
  longitude: number;
  areaName: string;
  timestamp: number;
  createdAt: string;
}
