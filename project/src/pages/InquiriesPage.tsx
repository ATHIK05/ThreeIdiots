import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Phone, 
  MapPin, 
  Calendar,
  Search,
  Filter,
  Plus,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  User,
  AlertTriangle
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { formatDate } from '../lib/utils';
// import db from '../lib/database';
import toast from 'react-hot-toast';

interface Inquiry {
  id: string;
  client_name: string;
  phone_number: string;
  city: string;
  requirement_summary: string;
  source: 'instagram' | 'website' | 'whatsapp' | 'referral';
  status: 'new' | 'contacted' | 'converted' | 'rejected';
  date_received: string;
  follow_up_notes?: string;
  contacted_date?: string;
}

const sourceColors = {
  instagram: 'bg-pink-100 text-pink-800',
  website: 'bg-blue-100 text-blue-800',
  whatsapp: 'bg-green-100 text-green-800',
  referral: 'bg-purple-100 text-purple-800'
};

const statusColors = {
  new: 'bg-blue-100 text-blue-800',
  contacted: 'bg-yellow-100 text-yellow-800',
  converted: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800'
};

export const InquiriesPage: React.FC = () => {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSource, setFilterSource] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    new: 0,
    contacted: 0,
    converted: 0,
    rejected: 0
  });

  useEffect(() => {
    loadInquiries();
    loadStats();
  }, []);

  const loadStats = () => {
    try {
      const total = db.prepare('SELECT COUNT(*) as count FROM inquiries').get() as { count: number };
      const newCount = db.prepare('SELECT COUNT(*) as count FROM inquiries WHERE status = ?').get('new') as { count: number };
      const contactedCount = db.prepare('SELECT COUNT(*) as count FROM inquiries WHERE status = ?').get('contacted') as { count: number };
      const convertedCount = db.prepare('SELECT COUNT(*) as count FROM inquiries WHERE status = ?').get('converted') as { count: number };
      const rejectedCount = db.prepare('SELECT COUNT(*) as count FROM inquiries WHERE status = ?').get('rejected') as { count: number };

      setStats({
        total: total.count,
        new: newCount.count,
        contacted: contactedCount.count,
        converted: convertedCount.count,
        rejected: rejectedCount.count
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadInquiries = () => {
    try {
      const query = `
        SELECT * FROM inquiries 
        ORDER BY date_received DESC
      `;
      
      const allInquiries = db.prepare(query).all() as Inquiry[];
      setInquiries(allInquiries);
    } catch (error) {
      console.error('Error loading inquiries:', error);
      toast.error('Failed to load inquiries');
    } finally {
      setLoading(false);
    }
  };

  const filteredInquiries = inquiries.filter(inquiry => {
    const matchesSearch = !searchQuery || 
      inquiry.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inquiry.phone_number.includes(searchQuery) ||
      inquiry.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSource = filterSource === 'all' || inquiry.source === filterSource;
    const matchesStatus = filterStatus === 'all' || inquiry.status === filterStatus;
    
    return matchesSearch && matchesSource && matchesStatus;
  });

  const handleStatusUpdate = (inquiryId: string, newStatus: string, notes?: string) => {
    try {
      const updateFields = ['status = ?'];
      const params = [newStatus];

      if (newStatus === 'contacted') {
        updateFields.push('contacted_date = CURRENT_TIMESTAMP');
      }

      if (notes) {
        updateFields.push('follow_up_notes = ?');
        params.push(notes);
      }

      params.push(inquiryId);

      const query = `UPDATE inquiries SET ${updateFields.join(', ')} WHERE id = ?`;
      db.prepare(query).run(...params);

      loadInquiries();
      loadStats();
      setIsModalOpen(false);
      
      toast.success(`Inquiry marked as ${newStatus}`);
    } catch (error) {
      console.error('Error updating inquiry:', error);
      toast.error('Failed to update inquiry');
    }
  };

  const convertToOrder = (inquiry: Inquiry) => {
    // Here you would typically navigate to order creation page with pre-filled data
    toast.success('Converting to order...');
    handleStatusUpdate(inquiry.id, 'converted');
  };

  const openModal = (inquiry: Inquiry) => {
    setSelectedInquiry(inquiry);
    setFollowUpNotes(inquiry.follow_up_notes || '');
    setIsModalOpen(true);
  };

  const isOverdue = (dateReceived: string, status: string) => {
    if (status !== 'new') return false;
    const received = new Date(dateReceived);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - received.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 2;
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
          <h1 className="text-3xl font-bold text-gray-900">New Inquiries Management</h1>
          <p className="text-gray-600 mt-1">Manage incoming leads and convert them to orders</p>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { title: 'Total Inquiries', value: stats.total, color: 'from-blue-600 to-blue-700', bgColor: 'bg-blue-50', textColor: 'text-blue-600' },
          { title: 'New Inquiries', value: stats.new, color: 'from-green-600 to-green-700', bgColor: 'bg-green-50', textColor: 'text-green-600' },
          { title: 'Contacted', value: stats.contacted, color: 'from-yellow-600 to-yellow-700', bgColor: 'bg-yellow-50', textColor: 'text-yellow-600' },
          { title: 'Converted', value: stats.converted, color: 'from-purple-600 to-purple-700', bgColor: 'bg-purple-50', textColor: 'text-purple-600' }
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
                    <MessageSquare className={`w-6 h-6 ${stat.textColor}`} />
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
            <h3 className="text-lg font-semibold text-gray-900">All Inquiries</h3>
            
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search inquiries..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full sm:w-64 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Sources</option>
                <option value="instagram">Instagram</option>
                <option value="website">Website</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="referral">Referral</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Status</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="converted">Converted</option>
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
                  <TableHead>Inquiry ID</TableHead>
                  <TableHead>Client Name</TableHead>
                  <TableHead>Requirement</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filteredInquiries.map((inquiry, index) => (
                    <motion.tr
                      key={inquiry.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                      className={`hover:bg-gray-50 transition-colors duration-200 ${
                        isOverdue(inquiry.date_received, inquiry.status) ? 'bg-red-50 border-l-4 border-red-500' : ''
                      }`}
                    >
                      <TableCell className="font-mono text-blue-600 font-medium">
                        {inquiry.id}
                        {isOverdue(inquiry.date_received, inquiry.status) && (
                          <AlertTriangle className="inline-block w-4 h-4 text-red-500 ml-2" />
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        {inquiry.client_name}
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <div className="truncate" title={inquiry.requirement_summary}>
                          {inquiry.requirement_summary}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={sourceColors[inquiry.source]}>
                          {inquiry.source.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <MapPin className="w-3 h-3 text-gray-400" />
                          <span>{inquiry.city}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">
                        <div className="flex items-center space-x-1">
                          <Phone className="w-3 h-3 text-gray-400" />
                          <span>{inquiry.phone_number}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {formatDate(inquiry.date_received)}
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[inquiry.status]}>
                          {inquiry.status.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {inquiry.status === 'new' && (
                            <Button
                              size="sm"
                              onClick={() => convertToOrder(inquiry)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Convert
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openModal(inquiry)}
                            className="hover:bg-gray-50"
                          >
                            Manage
                          </Button>
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>

          {filteredInquiries.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No inquiries found</h3>
              <p className="text-gray-600">No inquiries match your current filters.</p>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Inquiry Details Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Inquiry Details"
        size="lg"
      >
        {selectedInquiry && (
          <div className="p-6 space-y-6">
            {/* Inquiry Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="text-sm font-medium text-gray-600">Inquiry ID</label>
                <p className="font-mono text-blue-600 font-medium">{selectedInquiry.id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Client Name</label>
                <p className="font-medium">{selectedInquiry.client_name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Phone Number</label>
                <p className="font-mono">{selectedInquiry.phone_number}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">City</label>
                <p>{selectedInquiry.city}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Source</label>
                <Badge className={sourceColors[selectedInquiry.source]}>
                  {selectedInquiry.source.toUpperCase()}
                </Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Status</label>
                <Badge className={statusColors[selectedInquiry.status]}>
                  {selectedInquiry.status.toUpperCase()}
                </Badge>
              </div>
            </div>

            {/* Requirement Summary */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Requirement Summary</label>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p>{selectedInquiry.requirement_summary}</p>
              </div>
            </div>

            {/* Follow-up Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Follow-up Notes</label>
              <textarea
                value={followUpNotes}
                onChange={(e) => setFollowUpNotes(e.target.value)}
                placeholder="Add follow-up notes..."
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-4 border-t">
              {selectedInquiry.status === 'new' && (
                <>
                  <Button
                    onClick={() => convertToOrder(selectedInquiry)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Convert to Order
                  </Button>
                  <Button
                    onClick={() => handleStatusUpdate(selectedInquiry.id, 'contacted', followUpNotes)}
                    variant="primary"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark as Contacted
                  </Button>
                </>
              )}
              
              {selectedInquiry.status !== 'rejected' && (
                <Button
                  onClick={() => handleStatusUpdate(selectedInquiry.id, 'rejected', followUpNotes)}
                  variant="danger"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
              )}

              <Button
                onClick={() => handleStatusUpdate(selectedInquiry.id, selectedInquiry.status, followUpNotes)}
                variant="outline"
              >
                Update Notes
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};