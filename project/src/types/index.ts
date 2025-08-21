export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'level1' | 'level2';
  avatar?: string;
}

export interface Order {
  id: string;
  clientName: string;
  phoneNumber: string;
  city: string;
  orderDate: string;
  status: 'new' | 'assigned' | 'editing' | 'final_review' | 'completed' | 'canceled';
  editorId?: string;
  pilotId?: string;
  amount: number;
  packageType?: string;
  paymentStatus: 'pending' | 'partial' | 'completed';
  driveLink?: string;
  referralId?: string;
}

export interface VideoReview {
  id: string;
  orderId: string;
  clientName: string;
  driveLink?: string;
  editorId?: string;
  pilotId?: string;
  reviewStatus: 'not_reviewed' | 'under_review' | 'approved' | 'rejected' | 'needs_change';
  type: 'before_edit' | 'after_edit';
  comments?: string;
  createdAt: string;
}

export interface Inquiry {
  id: string;
  clientName: string;
  phoneNumber: string;
  city: string;
  requirementSummary: string;
  source: 'instagram' | 'website' | 'whatsapp' | 'referral';
  status: 'new' | 'contacted' | 'converted' | 'rejected';
  dateReceived: string;
  followUpNotes?: string;
}

export interface Pilot {
  id: string;
  name: string;
  pilotCode: string;
  phoneNumber: string;
  email: string;
  city: string;
  totalOrders: number;
  isVerified: boolean;
  registeredDate: string;
  referralCode?: string;
}

export interface Editor {
  id: string;
  name: string;
  editorCode: string;
  phoneNumber: string;
  email: string;
  city: string;
  totalOrders: number;
  isVerified: boolean;
  registeredDate: string;
}

export interface Referral {
  id: string;
  name: string;
  rin: string;
  socialProfile: string;
  referredClients: number;
  totalOrderCost: number;
  referralFee: number;
  centralProfit: number;
  city: string;
  category: string;
}

export interface FPVRequest {
  id: string;
  clientName: string;
  city: string;
  requirementSummary: string;
  submittedDate: string;
  preferredDates: string[];
  pilotAccepted: boolean;
  assignedPilotId?: string;
  status: 'pilot_assigned' | 'no_pilot_yet' | 'rejected';
}

export interface Cancellation {
  id: string;
  orderId: string;
  clientName: string;
  city: string;
  assignedPilotId?: string;
  assignedEditorId?: string;
  cancellationDate: string;
  reason: 'client' | 'weather' | 'gear_issue' | 'pilot_unavailable' | 'editor_unavailable' | 'other';
  status: 'canceled' | 'reassigned' | 'refund_initiated';
  notes?: string;
}