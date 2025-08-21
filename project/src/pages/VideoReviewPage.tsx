import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Video, 
  Play, 
  ExternalLink, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  MessageSquare,
  Filter,
  Search,
  Eye,
  User
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { formatDate } from '../lib/utils';
// import db from '../lib/database';
import toast from 'react-hot-toast';

interface VideoReview {
  id: string;
  order_id: string;
  client_name: string;
  drive_link?: string;
  editor_id?: string;
  pilot_id?: string;
  review_status: 'not_reviewed' | 'under_review' | 'approved' | 'rejected' | 'needs_change';
  type: 'before_edit' | 'after_edit';
  comments?: string;
  created_at: string;
  editor_name?: string;
  pilot_name?: string;
}

const tabs = [
  { key: 'before_edit', label: 'Videos Before Edit Review', count: 0 },
  { key: 'after_edit', label: 'Videos After Edit Review', count: 0 }
];

const statusConfig = {
  not_reviewed: { color: 'bg-gray-100 text-gray-800', icon: Clock },
  under_review: { color: 'bg-yellow-100 text-yellow-800', icon: AlertTriangle },
  approved: { color: 'bg-green-100 text-green-800', icon: CheckCircle },
  rejected: { color: 'bg-red-100 text-red-800', icon: XCircle },
  needs_change: { color: 'bg-orange-100 text-orange-800', icon: AlertTriangle }
};

export const VideoReviewPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('before_edit');
  const [reviews, setReviews] = useState<VideoReview[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedReview, setSelectedReview] = useState<VideoReview | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [tabCounts, setTabCounts] = useState({ before_edit: 0, after_edit: 0 });

  useEffect(() => {
    loadVideoReviews();
    loadTabCounts();
  }, [activeTab]);

  const loadTabCounts = () => {
    try {
      const beforeCount = db.prepare('SELECT COUNT(*) as count FROM video_reviews WHERE type = ?').get('before_edit') as { count: number };
      const afterCount = db.prepare('SELECT COUNT(*) as count FROM video_reviews WHERE type = ?').get('after_edit') as { count: number };
      
      setTabCounts({
        before_edit: beforeCount.count,
        after_edit: afterCount.count
      });
    } catch (error) {
      console.error('Error loading tab counts:', error);
    }
  };

  const loadVideoReviews = () => {
    try {
      const query = `
        SELECT 
          vr.*,
          p.name as pilot_name,
          e.name as editor_name
        FROM video_reviews vr
        LEFT JOIN pilots p ON vr.pilot_id = p.id
        LEFT JOIN editors e ON vr.editor_id = e.id
        WHERE vr.type = ?
        ORDER BY vr.created_at DESC
      `;
      
      const allReviews = db.prepare(query).all(activeTab) as VideoReview[];
      setReviews(allReviews);
    } catch (error) {
      console.error('Error loading video reviews:', error);
      toast.error('Failed to load video reviews');
    } finally {
      setLoading(false);
    }
  };

  const filteredReviews = reviews.filter(review => {
    const matchesSearch = !searchQuery || 
      review.order_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      review.client_name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || review.review_status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const handleStatusUpdate = (reviewId: string, newStatus: string, comments?: string) => {
    try {
      const updateQuery = `
        UPDATE video_reviews 
        SET review_status = ?, comments = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      db.prepare(updateQuery).run(newStatus, comments || '', reviewId);
      
      loadVideoReviews();
      setIsModalOpen(false);
      setComment('');
      
      toast.success(`Review status updated to ${newStatus.replace('_', ' ')}`);
    } catch (error) {
      console.error('Error updating review status:', error);
      toast.error('Failed to update review status');
    }
  };

  const openModal = (review: VideoReview) => {
    setSelectedReview(review);
    setComment(review.comments || '');
    setIsModalOpen(true);
  };

  const StatusIcon = ({ status }: { status: string }) => {
    const config = statusConfig[status as keyof typeof statusConfig];
    const Icon = config?.icon || Clock;
    return <Icon className="w-4 h-4" />;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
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
          <h1 className="text-3xl font-bold text-gray-900">Video Review Management</h1>
          <p className="text-gray-600 mt-1">Review and approve video content before and after editing</p>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="border-0 bg-gradient-to-br from-blue-50 to-blue-100">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600">Videos for Review (Before Edit)</p>
                  <p className="text-3xl font-bold text-blue-700 mt-2">{tabCounts.before_edit}</p>
                </div>
                <div className="p-3 bg-blue-200 rounded-xl">
                  <Video className="w-8 h-8 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="border-0 bg-gradient-to-br from-purple-50 to-purple-100">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600">Videos for Review (After Edit)</p>
                  <p className="text-3xl font-bold text-purple-700 mt-2">{tabCounts.after_edit}</p>
                </div>
                <div className="p-3 bg-purple-200 rounded-xl">
                  <CheckCircle className="w-8 h-8 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Main Content */}
      <Card className="border-0 shadow-xl">
        <CardHeader>
          {/* Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            {tabs.map((tab, index) => (
              <motion.button
                key={tab.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-3 rounded-lg text-sm font-medium transition-all duration-300 ${
                  activeTab === tab.key
                    ? 'bg-blue-100 text-blue-700 shadow-md'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {tab.label}
                <span className="ml-2 px-2 py-1 text-xs bg-gray-200 rounded-full">
                  {tab.key === 'before_edit' ? tabCounts.before_edit : tabCounts.after_edit}
                </span>
              </motion.button>
            ))}
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search by Order ID or Client Name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-3 w-full text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>
            
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
            >
              <option value="all">All Status</option>
              <option value="not_reviewed">Not Reviewed</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="needs_change">Needs Change</option>
            </select>
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Client Name</TableHead>
                  <TableHead>Video Link</TableHead>
                  <TableHead>Editor</TableHead>
                  <TableHead>Pilot</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filteredReviews.map((review, index) => (
                    <motion.tr
                      key={review.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-gray-50 transition-colors duration-200"
                    >
                      <TableCell className="font-mono text-blue-600 font-medium">
                        {review.order_id}
                      </TableCell>
                      <TableCell className="font-medium">
                        {review.client_name}
                      </TableCell>
                      <TableCell>
                        {review.drive_link ? (
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(review.drive_link, '_blank')}
                              className="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300"
                            >
                              <Play className="w-4 h-4 mr-1" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => window.open(review.drive_link, '_blank')}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <Badge variant="secondary">Pending Upload</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {review.editor_name ? (
                          <div className="flex items-center space-x-2">
                            <User className="w-4 h-4 text-purple-600" />
                            <span className="text-purple-600 font-medium">{review.editor_name}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">Not Assigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {review.pilot_name ? (
                          <div className="flex items-center space-x-2">
                            <User className="w-4 h-4 text-blue-600" />
                            <span className="text-blue-600 font-medium">{review.pilot_name}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">Not Assigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <StatusIcon status={review.review_status} />
                          <Badge 
                            variant={
                              review.review_status === 'approved' ? 'success' :
                              review.review_status === 'rejected' ? 'error' :
                              review.review_status === 'under_review' ? 'warning' : 'secondary'
                            }
                          >
                            {review.review_status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {formatDate(review.created_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openModal(review)}
                            className="hover:bg-gray-50"
                          >
                            <Eye className="w-4 h-4 mr-1" />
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

          {filteredReviews.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <Video className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No videos found</h3>
              <p className="text-gray-600">No videos match your current filters.</p>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Review Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Video Review Management"
        size="lg"
      >
        {selectedReview && (
          <div className="p-6 space-y-6">
            {/* Review Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="text-sm font-medium text-gray-600">Order ID</label>
                <p className="font-mono text-blue-600 font-medium">{selectedReview.order_id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Client Name</label>
                <p className="font-medium">{selectedReview.client_name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Current Status</label>
                <Badge 
                  variant={
                    selectedReview.review_status === 'approved' ? 'success' :
                    selectedReview.review_status === 'rejected' ? 'error' :
                    selectedReview.review_status === 'under_review' ? 'warning' : 'secondary'
                  }
                >
                  {selectedReview.review_status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Review Type</label>
                <p className="capitalize font-medium">{selectedReview.type.replace('_', ' ')}</p>
              </div>
            </div>

            {/* Video Link */}
            {selectedReview.drive_link && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Video Link</label>
                <Button
                  variant="outline"
                  onClick={() => window.open(selectedReview.drive_link, '_blank')}
                  className="w-full justify-center hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open Video in New Tab
                </Button>
              </div>
            )}

            {/* Comments */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Admin Comments
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add your review comments here..."
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-4 border-t">
              <Button
                onClick={() => handleStatusUpdate(selectedReview.id, 'approved', comment)}
                variant="primary"
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve
              </Button>
              
              <Button
                onClick={() => handleStatusUpdate(selectedReview.id, 'needs_change', comment)}
                className="bg-orange-600 hover:bg-orange-700"
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                Request Changes
              </Button>
              
              <Button
                onClick={() => handleStatusUpdate(selectedReview.id, 'rejected', comment)}
                variant="danger"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Reject
              </Button>
              
              <Button
                onClick={() => handleStatusUpdate(selectedReview.id, 'under_review', comment)}
                variant="outline"
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Add Comment
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};