import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  XCircle, 
  AlertTriangle, 
  Calendar, 
  User, 
  MapPin, 
  DollarSign,
  Search,
  Filter,
  Eye,
  RotateCcw,
  CheckCircle,
  Clock
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { formatDate, formatCurrency } from '../lib/utils';
// import db from '../lib/database';
import toast from 'react-hot-toast';

interface Cancellation {
  id: string;
  order_id: string;
  client_name: string;
  city: string;
  assigned_pilot_id?: string;
  assigned_editor_id?: string;
  cancellation_date: string;
  reason: 'client' | 'weather' | 'gear_issue' | 'pilot_unavailable' | 'editor_unavailable' | 'other';
  status: 'canceled' | 'reassigned' | 'refund_initiated' | 'refund_completed';
  notes?: string;
  refund_amount?: number;
  admin_processed_by?: string;
  pilot_name?: string;
  editor_name?: string;
  order_amount?: number;
}

const reasonLabels = {
  client: 'Client Request',
  weather: 'Weather Conditions',
  gear_issue: 'Equipment Issue',
  pilot_unavailable: 'Pilot Unavailable',
  editor_unavailable: 'Editor Unavailable',
  other: 'Other'
};

const statusColors = {
  canceled: 'bg-red-100 text-red-800',
  reassigned: 'bg-green-100 text-green-800',
  refund_initiated: 'bg-yellow-100 text-yellow-800',
  refund_completed: 'bg-blue-100 text-blue-800'
};

const reasonColors = {
  client: 'bg-blue-100 text-blue-800',
  weather: 'bg-gray-100 text-gray-800',
  gear_issue: 'bg-orange-100 text-orange-800',
  pilot_unavailable: 'bg-purple-100 text-purple-800',
  editor_unavailable: 'bg-pink-100 text-pink-800',
  other: 'bg-gray-100 text-gray-800'
};

export const CancellationsPage: React.FC = () => {
  const [cancellations, setCancellations] = useState<Cancellation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterReason, setFilterReason] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedCancellation, setSelectedCancellation] = useState<Cancellation | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    canceled: 0,
    reassigned: 0,
    refundInitiated: 0,
    refundCompleted: 0,
    totalRefundAmount: 0
  });

  useEffect(() => {
    loadCancellations();
    loadStats();
  }, []);

  const loadStats = () => {
    try {
      const total = db.prepare('SELECT COUNT(*) as count FROM cancellations').get() as { count: number };
      const canceled = db.prepare('SELECT COUNT(*) as count FROM cancellations WHERE status = ?').get('canceled') as { count: number };
      const reassigned = db.prepare('SELECT COUNT(*) as count FROM cancellations WHERE status = ?').get('reassigned') as { count: number };
      const refundInitiated = db.prepare('SELECT COUNT(*) as count FROM cancellations WHERE status = ?').get('refund_initiated') as { count: number };
      const refundCompleted = db.prepare('SELECT COUNT(*) as count FROM cancellations WHERE status = ?').get('refund_completed') as { count: number };
      const totalRefund = db.prepare('SELECT SUM(refund_amount) as total FROM cancellations WHERE refund_amount IS NOT NULL').get() as { total: number };

      setStats({
        total: total.count,
        canceled: canceled.count,
        reassigned: reassigned.count,
        refundInitiated: refundInitiated.count,
        refundCompleted: refundCompleted.count,
        totalRefundAmount: totalRefund.total || 0
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadCancellations = () => {
    try {
      const query = `
        SELECT 
          c.*,
          p.name as pilot_name,
          e.name as editor_name,
          o.amount as order_amount
        FROM cancellations c
        LEFT JOIN pilots p ON c.assigned_pilot_id = p.id
        LEFT JOIN editors e ON c.assigned_editor_id = e.id
        LEFT JOIN orders o ON c.order_id = o.id
        ORDER BY c.cancellation_date DESC
      `;
      
      const allCancellations = db.prepare(query).all() as Cancellation[];
      setCancellations(allCancellations);
    } catch (error) {
      console.error('Error loading cancellations:', error);
      toast.error('Failed to load cancellations');
    } finally {
      setLoading(false);
    }
  };

  const filteredCancellations = cancellations.filter(cancellation => {
    const matchesSearch = !searchQuery || 
      cancellation.order_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cancellation.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cancellation.city.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesReason = filterReason === 'all' || cancellation.reason === filterReason;
    const matchesStatus = filterStatus === 'all' || cancellation.status === filterStatus;
    
    return matchesSearch && matchesReason && matchesStatus;
  });

  const updateCancellationStatus = (cancellationId: string, newStatus: string, refundAmount?: number) => {
    try {
      let query = 'UPDATE cancellations SET status = ?';
      let params = [newStatus];

      if (refundAmount !== undefined) {
        query += ', refund_amount = ?';
        params.push(refundAmount);
      }

      query += ' WHERE id = ?';
      params.push(cancellationId);

      db.prepare(query).run(...params);
      
      loadCancellations();
      loadStats();
      setIsModalOpen(false);
      
      toast.success(`Cancellation status updated to ${newStatus.replace('_', ' ')}`);
    } catch (error) {
      console.error('Error updating cancellation status:', error);
      toast.error('Failed to update cancellation status');
    }
  };

  const markAsReassigned = (cancellationId: string) => {
    try {
      // Update cancellation status
      db.prepare('UPDATE cancellations SET status = ? WHERE id = ?').run('reassigned', cancellationId);
      
      // Here you could also update the original order status back to 'assigned' or create a new order
      
      loadCancellations();
      loadStats();
      setIsModalOpen(false);
      
      toast.success('Order marked as successfully reassigned');
    } catch (error) {
      console.error('Error marking as reassigned:', error);
      toast.error('Failed to mark as reassigned');
    }
  };

  const openModal = (cancellation: Cancellation) => {
    setSelectedCancellation(cancellation);
    setIsModalOpen(true);
  };

  const isUrgent = (cancellationDate: string) => {
    const cancelled = new Date(cancellationDate);
    const now = new Date();
    const diffTime = now.getTime() - cancelled.getTime();
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
    return diffHours <= 48; // Urgent if canceled within last 48 hours
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-6">
            {[...Array(5)].map((_, i) => (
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
          <h1 className="text-3xl font-bold text-gray-900">Last-Minute Cancellations</h1>
          <p className="text-gray-600 mt-1">Emergency management for canceled orders</p>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {[
          { 
            title: 'Total Cancellations', 
            value: stats.total, 
            color: 'from-red-600 to-red-700', 
            bgColor: 'bg-red-50', 
            textColor: 'text-red-600',
            icon: XCircle
          },
          { 
            title: 'Canceled', 
            value: stats.canceled, 
            color: 'from-gray-600 to-gray-700', 
            bgColor: 'bg-gray-50', 
            textColor: 'text-gray-600',
            icon: AlertTriangle
          },
          { 
            title: 'Reassigned', 
            value: stats.reassigned, 
            color: 'from-green-600 to-green-700', 
            bgColor: 'bg-green-50', 
            textColor: 'text-green-600',
            icon: RotateCcw
          },
          { 
            title: 'Refund Initiated', 
            value: stats.refundInitiated, 
            color: 'from-yellow-600 to-yellow-700', 
            bgColor: 'bg-yellow-50', 
            textColor: 'text-yellow-600',
            icon: Clock
          },
          { 
            title: 'Total Refunds', 
            value: formatCurrency(stats.totalRefundAmount), 
            color: 'from-blue-600 to-blue-700', 
            bgColor: 'bg-blue-50', 
            textColor: 'text-blue-600',
            icon: DollarSign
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
                    <p className="text-xl font-bold text-gray-900 mt-2">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                    <stat.icon className={`w-5 h-5 ${stat.textColor}`} />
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
            <h3 className="text-lg font-semibold text-gray-900">All Cancellations</h3>
            
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search cancellations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full sm:w-64 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <select
                value={filterReason}
                onChange={(e) => setFilterReason(e.target.value)}
                className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Reasons</option>
                {Object.entries(reasonLabels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Status</option>
                <option value="canceled">Canceled</option>
                <option value="reassigned">Reassigned</option>
                <option value="refund_initiated">Refund Initiated</option>
                <option value="refund_completed">Refund Completed</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Client Name</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Assigned Pilot</TableHead>
                  <TableHead>Assigned Editor</TableHead>
                  <TableHead>Cancellation Date</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Refund Amount</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filteredCancellations.map((cancellation, index) => {
                    const isUrgentCase = isUrgent(cancellation.cancellation_date);
                    
                    return (
                      <motion.tr
                        key={cancellation.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className={`hover:bg-gray-50 transition-colors duration-200 ${
                          isUrgentCase && cancellation.status === 'canceled' ? 'bg-red-50 border-l-4 border-red-500' : ''
                        }`}
                      >
                        <TableCell className="font-mono text-blue-600 font-medium">
                          {cancellation.order_id}
                          {isUrgentCase && cancellation.status === 'canceled' && (
                            <AlertTriangle className="inline-block w-4 h-4 text-red-500 ml-2" />
                          )}
                        </TableCell>
                        <TableCell className="font-medium">
                          {cancellation.client_name}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span>{cancellation.city}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {cancellation.pilot_name ? (
                            <div className="flex items-center space-x-2">
                              <User className="w-4 h-4 text-blue-600" />
                              <span className="text-blue-600 font-medium">{cancellation.pilot_name}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400">Not Assigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {cancellation.editor_name ? (
                            <div className="flex items-center space-x-2">
                              <User className="w-4 h-4 text-purple-600" />
                              <span className="text-purple-600 font-medium">{cancellation.editor_name}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400">Not Assigned</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {formatDate(cancellation.cancellation_date)}
                        </TableCell>
                        <TableCell>
                          <Badge className={reasonColors[cancellation.reason]}>
                            {reasonLabels[cancellation.reason]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[cancellation.status]}>
                            {cancellation.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {cancellation.refund_amount ? (
                            <span className="font-bold text-red-600">
                              {formatCurrency(cancellation.refund_amount)}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openModal(cancellation)}
                              className="hover:bg-gray-50"
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              Manage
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

          {filteredCancellations.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <XCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No cancellations found</h3>
              <p className="text-gray-600">No cancellations match your current filters.</p>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Cancellation Details Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Cancellation Management"
        size="lg"
      >
        {selectedCancellation && (
          <div className="p-6 space-y-6">
            {/* Cancellation Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="text-sm font-medium text-gray-600">Order ID</label>
                <p className="font-mono text-blue-600 font-medium">{selectedCancellation.order_id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Client Name</label>
                <p className="font-medium">{selectedCancellation.client_name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">City</label>
                <p>{selectedCancellation.city}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Cancellation Date</label>
                <p>{formatDate(selectedCancellation.cancellation_date)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Reason</label>
                <Badge className={reasonColors[selectedCancellation.reason]}>
                  {reasonLabels[selectedCancellation.reason]}
                </Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Current Status</label>
                <Badge className={statusColors[selectedCancellation.status]}>
                  {selectedCancellation.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>
            </div>

            {/* Order Amount & Refund Info */}
            {selectedCancellation.order_amount && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-blue-700">Original Order Amount</label>
                    <p className="font-bold text-blue-900">
                      {formatCurrency(selectedCancellation.order_amount)}
                    </p>
                  </div>
                  {selectedCancellation.refund_amount && (
                    <div>
                      <label className="text-sm font-medium text-blue-700">Refund Amount</label>
                      <p className="font-bold text-blue-900">
                        {formatCurrency(selectedCancellation.refund_amount)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Team Assignment Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Assigned Pilot</label>
                <p className="font-medium text-blue-600">
                  {selectedCancellation.pilot_name || 'Not Assigned'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Assigned Editor</label>
                <p className="font-medium text-purple-600">
                  {selectedCancellation.editor_name || 'Not Assigned'}
                </p>
              </div>
            </div>

            {/* Notes */}
            {selectedCancellation.notes && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p>{selectedCancellation.notes}</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-4 border-t">
              {selectedCancellation.status === 'canceled' && (
                <>
                  <Button
                    onClick={() => markAsReassigned(selectedCancellation.id)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Mark as Reassigned
                  </Button>
                  
                  <Button
                    onClick={() => updateCancellationStatus(selectedCancellation.id, 'refund_initiated')}
                    className="bg-yellow-600 hover:bg-yellow-700"
                  >
                    <DollarSign className="w-4 h-4 mr-2" />
                    Initiate Refund
                  </Button>
                </>
              )}

              {selectedCancellation.status === 'refund_initiated' && (
                <Button
                  onClick={() => updateCancellationStatus(
                    selectedCancellation.id, 
                    'refund_completed', 
                    selectedCancellation.order_amount
                  )}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Complete Refund
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};