import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plane, 
  Calendar, 
  MapPin, 
  Clock, 
  CheckCircle, 
  XCircle,
  Search,
  Filter,
  AlertTriangle,
  User,
  DollarSign,
  Eye
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { formatDate } from '../lib/utils';
// import db from '../lib/database';
import toast from 'react-hot-toast';

interface FPVRequest {
  id: string;
  client_name: string;
  city: string;
  requirement_summary: string;
  submitted_date: string;
  preferred_dates: string;
  pilot_accepted: boolean;
  assigned_pilot_id?: string;
  status: 'pilot_assigned' | 'no_pilot_yet' | 'rejected';
  payment_50_percent: boolean;
  pilot_name?: string;
  pilot_code?: string;
}

const statusColors = {
  pilot_assigned: 'bg-green-100 text-green-800',
  no_pilot_yet: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-800'
};

export const FPVRequestsPage: React.FC = () => {
  const [requests, setRequests] = useState<FPVRequest[]>([]);
  const [pilots, setPilots] = useState<{ id: string; name: string; pilot_code: string; city: string }[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedRequest, setSelectedRequest] = useState<FPVRequest | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedPilotId, setSelectedPilotId] = useState('');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    pilotAssigned: 0,
    noPilotYet: 0,
    rejected: 0,
    urgentCount: 0
  });

  useEffect(() => {
    loadRequests();
    loadPilots();
    loadStats();
  }, []);

  const loadStats = () => {
    try {
      const total = db.prepare('SELECT COUNT(*) as count FROM fpv_requests').get() as { count: number };
      const pilotAssigned = db.prepare('SELECT COUNT(*) as count FROM fpv_requests WHERE status = ?').get('pilot_assigned') as { count: number };
      const noPilotYet = db.prepare('SELECT COUNT(*) as count FROM fpv_requests WHERE status = ?').get('no_pilot_yet') as { count: number };
      const rejected = db.prepare('SELECT COUNT(*) as count FROM fpv_requests WHERE status = ?').get('rejected') as { count: number };

      setStats({
        total: total.count,
        pilotAssigned: pilotAssigned.count,
        noPilotYet: noPilotYet.count,
        rejected: rejected.count,
        urgentCount: noPilotYet.count // For now, treating all unassigned as urgent
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadRequests = () => {
    try {
      const query = `
        SELECT 
          fr.*,
          p.name as pilot_name,
          p.pilot_code
        FROM fpv_requests fr
        LEFT JOIN pilots p ON fr.assigned_pilot_id = p.id
        ORDER BY fr.submitted_date DESC
      `;
      
      const allRequests = db.prepare(query).all() as FPVRequest[];
      setRequests(allRequests);
    } catch (error) {
      console.error('Error loading FPV requests:', error);
      toast.error('Failed to load FPV requests');
    } finally {
      setLoading(false);
    }
  };

  const loadPilots = () => {
    try {
      const query = 'SELECT id, name, pilot_code, city FROM pilots WHERE is_verified = 1';
      const allPilots = db.prepare(query).all() as { id: string; name: string; pilot_code: string; city: string }[];
      setPilots(allPilots);
    } catch (error) {
      console.error('Error loading pilots:', error);
    }
  };

  const filteredRequests = requests.filter(request => {
    const matchesSearch = !searchQuery || 
      request.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (request.pilot_code && request.pilot_code.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus = filterStatus === 'all' || request.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const assignPilot = (requestId: string, pilotId: string) => {
    try {
      const updateQuery = `
        UPDATE fpv_requests 
        SET assigned_pilot_id = ?, status = 'pilot_assigned', pilot_accepted = 1
        WHERE id = ?
      `;
      
      db.prepare(updateQuery).run(pilotId, requestId);
      
      loadRequests();
      loadStats();
      setIsAssignModalOpen(false);
      setSelectedPilotId('');
      
      toast.success('Pilot assigned successfully');
    } catch (error) {
      console.error('Error assigning pilot:', error);
      toast.error('Failed to assign pilot');
    }
  };

  const updateRequestStatus = (requestId: string, newStatus: string) => {
    try {
      const updateQuery = 'UPDATE fpv_requests SET status = ? WHERE id = ?';
      db.prepare(updateQuery).run(newStatus, requestId);
      
      loadRequests();
      loadStats();
      setIsModalOpen(false);
      
      toast.success(`Request ${newStatus.replace('_', ' ')}`);
    } catch (error) {
      console.error('Error updating request status:', error);
      toast.error('Failed to update request status');
    }
  };

  const openModal = (request: FPVRequest) => {
    setSelectedRequest(request);
    setIsModalOpen(true);
  };

  const openAssignModal = (request: FPVRequest) => {
    setSelectedRequest(request);
    setIsAssignModalOpen(true);
  };

  const isUrgent = (submittedDate: string, preferredDates: string) => {
    try {
      const dates = JSON.parse(preferredDates);
      if (!dates || dates.length === 0) return false;
      
      const earliestDate = new Date(dates[0]);
      const now = new Date();
      const diffTime = earliestDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return diffDays <= 1;
    } catch {
      return false;
    }
  };

  const getDaysUntilShoot = (preferredDates: string) => {
    try {
      const dates = JSON.parse(preferredDates);
      if (!dates || dates.length === 0) return null;
      
      const earliestDate = new Date(dates[0]);
      const now = new Date();
      const diffTime = earliestDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return diffDays;
    } catch {
      return null;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h1 className="text-3xl font-bold text-gray-900">FPV Connect – Pilot Portal</h1>
          <p className="text-gray-600 mt-1">Manage FPV shoot requests from the pilot portal</p>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { 
            title: 'Total Requests', 
            value: stats.total, 
            color: 'from-blue-600 to-blue-700', 
            bgColor: 'bg-blue-50', 
            textColor: 'text-blue-600',
            icon: Plane
          },
          { 
            title: 'Pilot Assigned', 
            value: stats.pilotAssigned, 
            color: 'from-green-600 to-green-700', 
            bgColor: 'bg-green-50', 
            textColor: 'text-green-600',
            icon: CheckCircle
          },
          { 
            title: 'No Pilot Yet', 
            value: stats.noPilotYet, 
            color: 'from-yellow-600 to-yellow-700', 
            bgColor: 'bg-yellow-50', 
            textColor: 'text-yellow-600',
            icon: Clock
          },
          { 
            title: 'Urgent (< 1 day)', 
            value: stats.urgentCount, 
            color: 'from-red-600 to-red-700', 
            bgColor: 'bg-red-50', 
            textColor: 'text-red-600',
            icon: AlertTriangle
          }
        ].map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 * index + 0.3 }}
          >
            <Card className="border-0 bg-gradient-to-br from-white to-gray-50 hover:shadow-lg transition-shadow duration-300">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                    <stat.icon className={`w-6 h-6 ${stat.textColor}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Main Content */}
      <Card className="border-0 shadow-xl">
        <CardHeader>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <h3 className="text-lg font-semibold text-gray-900">FPV Requests</h3>
            
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search requests..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full sm:w-64 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Status</option>
                <option value="pilot_assigned">Pilot Assigned</option>
                <option value="no_pilot_yet">No Pilot Yet</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Request ID</TableHead>
                  <TableHead>Client Name</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Requirement</TableHead>
                  <TableHead>Submitted Date</TableHead>
                  <TableHead>Preferred Dates</TableHead>
                  <TableHead>Assigned Pilot</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filteredRequests.map((request, index) => {
                    const daysUntilShoot = getDaysUntilShoot(request.preferred_dates);
                    const isRequestUrgent = isUrgent(request.submitted_date, request.preferred_dates);
                    
                    return (
                      <motion.tr
                        key={request.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className={`hover:bg-gray-50 transition-colors duration-200 ${
                          isRequestUrgent ? 'bg-red-50 border-l-4 border-red-500' : ''
                        }`}
                      >
                        <TableCell className="font-mono text-blue-600 font-medium">
                          {request.id}
                          {isRequestUrgent && (
                            <AlertTriangle className="inline-block w-4 h-4 text-red-500 ml-2" />
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {request.client_name}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span>{request.city}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate" title={request.requirement_summary}>
                            {request.requirement_summary}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {formatDate(request.submitted_date)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3 text-gray-400" />
                            <span className="text-sm">
                              {daysUntilShoot !== null ? (
                                daysUntilShoot <= 0 ? (
                                  <span className="text-red-600 font-medium">Today/Overdue</span>
                                ) : (
                                  <span className={daysUntilShoot <= 1 ? 'text-red-600 font-medium' : ''}>
                                    {daysUntilShoot} days
                                  </span>
                                )
                              ) : (
                                'No dates'
                              )}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {request.pilot_name ? (
                            <div className="flex items-center space-x-2">
                              <User className="w-4 h-4 text-blue-600" />
                              <div>
                                <div className="font-medium text-blue-600">{request.pilot_name}</div>
                                <div className="text-xs text-gray-500">{request.pilot_code}</div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400">Not Assigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[request.status]}>
                            {request.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <DollarSign className="w-3 h-3 text-gray-400" />
                            <span className={`text-sm ${request.payment_50_percent ? 'text-green-600' : 'text-red-600'}`}>
                              {request.payment_50_percent ? '50% Paid' : 'Pending'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            {request.status === 'no_pilot_yet' && (
                              <Button
                                size="sm"
                                onClick={() => openAssignModal(request)}
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                <User className="w-4 h-4 mr-1" />
                                Assign
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openModal(request)}
                              className="hover:bg-gray-50"
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>

          {filteredRequests.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <Plane className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No FPV requests found</h3>
              <p className="text-gray-600">No requests match your current filters.</p>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Request Details Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="FPV Request Details"
        size="lg"
      >
        {selectedRequest && (
          <div className="p-6 space-y-6">
            {/* Request Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="text-sm font-medium text-gray-600">Request ID</label>
                <p className="font-mono text-blue-600 font-medium">{selectedRequest.id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Client Name</label>
                <p className="font-medium">{selectedRequest.client_name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">City</label>
                <p>{selectedRequest.city}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Status</label>
                <Badge className={statusColors[selectedRequest.status]}>
                  {selectedRequest.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Payment Status</label>
                <Badge variant={selectedRequest.payment_50_percent ? 'success' : 'error'}>
                  {selectedRequest.payment_50_percent ? '50% Paid' : 'Pending Payment'}
                </Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Submitted Date</label>
                <p>{formatDate(selectedRequest.submitted_date)}</p>
              </div>
            </div>

            {/* Preferred Dates */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Shoot Dates</label>
              <div className="p-4 bg-gray-50 rounded-lg">
                {(() => {
                  try {
                    const dates = JSON.parse(selectedRequest.preferred_dates);
                    return (
                      <div className="space-y-2">
                        {dates.map((date: string, index: number) => (
                          <div key={index} className="flex items-center space-x-2">
                            <Calendar className="w-4 h-4 text-blue-600" />
                            <span className="font-medium">Option {index + 1}:</span>
                            <span>{new Date(date).toLocaleDateString()}</span>
                          </div>
                        ))}
                      </div>
                    );
                  } catch {
                    return <p className="text-gray-500">No valid dates provided</p>;
                  }
                })()}
              </div>
            </div>

            {/* Requirement Summary */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Requirement Summary</label>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p>{selectedRequest.requirement_summary}</p>
              </div>
            </div>

            {/* Assigned Pilot Info */}
            {selectedRequest.pilot_name && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Assigned Pilot</label>
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <User className="w-8 h-8 text-blue-600" />
                    <div>
                      <p className="font-medium text-blue-900">{selectedRequest.pilot_name}</p>
                      <p className="text-sm text-blue-600">{selectedRequest.pilot_code}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-4 border-t">
              {selectedRequest.status === 'no_pilot_yet' && (
                <Button
                  onClick={() => {
                    setIsModalOpen(false);
                    openAssignModal(selectedRequest);
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <User className="w-4 h-4 mr-2" />
                  Assign Pilot
                </Button>
              )}
              
              {selectedRequest.status !== 'rejected' && (
                <Button
                  onClick={() => updateRequestStatus(selectedRequest.id, 'rejected')}
                  variant="danger"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject Request
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Pilot Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Assign Pilot"
        size="md"
      >
        {selectedRequest && (
          <div className="p-6 space-y-6">
            <div className="p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Request Details</h4>
              <p><span className="font-medium">Client:</span> {selectedRequest.client_name}</p>
              <p><span className="font-medium">City:</span> {selectedRequest.city}</p>
              <p><span className="font-medium">Request ID:</span> {selectedRequest.id}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Pilot
              </label>
              <select
                value={selectedPilotId}
                onChange={(e) => setSelectedPilotId(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Choose a pilot...</option>
                {pilots
                  .filter(pilot => pilot.city.toLowerCase() === selectedRequest.city.toLowerCase())
                  .map(pilot => (
                    <option key={pilot.id} value={pilot.id}>
                      {pilot.name} ({pilot.pilot_code}) - {pilot.city}
                    </option>
                  ))
                }
              </select>
              
              {pilots.filter(pilot => pilot.city.toLowerCase() === selectedRequest.city.toLowerCase()).length === 0 && (
                <p className="text-sm text-orange-600 mt-2">
                  No pilots available in {selectedRequest.city}. Showing all pilots:
                </p>
              )}
              
              {pilots.filter(pilot => pilot.city.toLowerCase() === selectedRequest.city.toLowerCase()).length === 0 && (
                <select
                  value={selectedPilotId}
                  onChange={(e) => setSelectedPilotId(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 mt-2"
                >
                  <option value="">Choose any pilot...</option>
                  {pilots.map(pilot => (
                    <option key={pilot.id} value={pilot.id}>
                      {pilot.name} ({pilot.pilot_code}) - {pilot.city}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <Button
                onClick={() => assignPilot(selectedRequest.id, selectedPilotId)}
                disabled={!selectedPilotId}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Assign Pilot
              </Button>
              <Button
                onClick={() => setIsAssignModalOpen(false)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};