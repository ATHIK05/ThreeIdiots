import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  User, 
  Phone, 
  MapPin, 
  Calendar, 
  DollarSign, 
  Edit, 
  Save,
  ExternalLink,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Upload,
  FileText,
  MessageSquare
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { formatDate, formatCurrency } from '../lib/utils';
// import db from '../lib/database';
import toast from 'react-hot-toast';

interface OrderDetails {
  id: string;
  client_name: string;
  phone_number: string;
  city: string;
  order_date: string;
  status: string;
  editor_id?: string;
  pilot_id?: string;
  amount: number;
  package_type?: string;
  payment_status: string;
  drive_link?: string;
  referral_id?: string;
  admin_notes?: string;
  editor_name?: string;
  pilot_name?: string;
  referral_name?: string;
}

interface WorkflowStep {
  id: string;
  title: string;
  description: string;
  status: 'completed' | 'current' | 'pending';
  timestamp?: string;
  assignedTo?: string;
  fileLink?: string;
  comments?: string;
}

const statusColors = {
  new: 'bg-blue-100 text-blue-800',
  assigned: 'bg-yellow-100 text-yellow-800',
  editing: 'bg-purple-100 text-purple-800',
  final_review: 'bg-orange-100 text-orange-800',
  completed: 'bg-green-100 text-green-800',
  canceled: 'bg-red-100 text-red-800'
};

export const OrderTrackingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editedOrder, setEditedOrder] = useState<OrderDetails | null>(null);
  const [pilots, setPilots] = useState<{ id: string; name: string; pilot_code: string }[]>([]);
  const [editors, setEditors] = useState<{ id: string; name: string; editor_code: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminNotes, setAdminNotes] = useState('');

  useEffect(() => {
    if (id) {
      loadOrderDetails();
      loadPilots();
      loadEditors();
    }
  }, [id]);

  const loadOrderDetails = () => {
    try {
      const query = `
        SELECT 
          o.*,
          p.name as pilot_name,
          e.name as editor_name,
          r.name as referral_name
        FROM orders o
        LEFT JOIN pilots p ON o.pilot_id = p.id
        LEFT JOIN editors e ON o.editor_id = e.id
        LEFT JOIN referrals r ON o.referral_id = r.id
        WHERE o.id = ?
      `;
      
      const order = db.prepare(query).get(id) as OrderDetails;
      
      if (!order) {
        toast.error('Order not found');
        navigate('/orders');
        return;
      }

      setOrderDetails(order);
      setEditedOrder(order);
      setAdminNotes(order.admin_notes || '');
      generateWorkflowSteps(order);
    } catch (error) {
      console.error('Error loading order details:', error);
      toast.error('Failed to load order details');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  const loadPilots = () => {
    try {
      const query = 'SELECT id, name, pilot_code FROM pilots WHERE is_verified = 1';
      const allPilots = db.prepare(query).all() as { id: string; name: string; pilot_code: string }[];
      setPilots(allPilots);
    } catch (error) {
      console.error('Error loading pilots:', error);
    }
  };

  const loadEditors = () => {
    try {
      const query = 'SELECT id, name, editor_code FROM editors WHERE is_verified = 1';
      const allEditors = db.prepare(query).all() as { id: string; name: string; editor_code: string }[];
      setEditors(allEditors);
    } catch (error) {
      console.error('Error loading editors:', error);
    }
  };

  const generateWorkflowSteps = (order: OrderDetails): void => {
    const steps: WorkflowStep[] = [
      {
        id: 'order_creation',
        title: 'Order Created',
        description: 'Order placed by client',
        status: 'completed',
        timestamp: order.order_date
      },
      {
        id: 'assignment',
        title: 'Team Assignment',
        description: 'Pilot and Editor assigned',
        status: order.status === 'new' ? 'current' : 'completed',
        assignedTo: order.pilot_name && order.editor_name ? 
          `${order.pilot_name} & ${order.editor_name}` : 'Pending assignment'
      },
      {
        id: 'footage_capture',
        title: 'Footage Capture',
        description: 'Pilot captures raw footage',
        status: order.status === 'assigned' ? 'current' : 
               order.status === 'new' ? 'pending' : 'completed',
        assignedTo: order.pilot_name,
        fileLink: order.drive_link
      },
      {
        id: 'editing',
        title: 'Video Editing',
        description: 'Editor processes and edits footage',
        status: order.status === 'editing' ? 'current' : 
               ['new', 'assigned'].includes(order.status) ? 'pending' : 'completed',
        assignedTo: order.editor_name
      },
      {
        id: 'final_review',
        title: 'Final Review',
        description: 'Quality check and final approval',
        status: order.status === 'final_review' ? 'current' : 
               order.status === 'completed' ? 'completed' : 'pending'
      },
      {
        id: 'delivery',
        title: 'Project Completed',
        description: 'Final files delivered to client',
        status: order.status === 'completed' ? 'completed' : 'pending'
      }
    ];

    setWorkflowSteps(steps);
  };

  const saveOrderChanges = () => {
    if (!editedOrder) return;

    try {
      const updateQuery = `
        UPDATE orders 
        SET pilot_id = ?, editor_id = ?, status = ?, admin_notes = ?
        WHERE id = ?
      `;
      
      db.prepare(updateQuery).run(
        editedOrder.pilot_id || null,
        editedOrder.editor_id || null,
        editedOrder.status,
        adminNotes,
        editedOrder.id
      );

      setOrderDetails(editedOrder);
      setIsEditing(false);
      toast.success('Order updated successfully');
      loadOrderDetails(); // Reload to get updated data with names
    } catch (error) {
      console.error('Error updating order:', error);
      toast.error('Failed to update order');
    }
  };

  const cancelOrder = () => {
    if (!orderDetails) return;
    
    // Here you would typically open a cancellation modal
    // For now, we'll just update the status
    try {
      const updateQuery = 'UPDATE orders SET status = ? WHERE id = ?';
      db.prepare(updateQuery).run('canceled', orderDetails.id);
      
      // Create cancellation entry
      const cancellationQuery = `
        INSERT INTO cancellations (id, order_id, client_name, city, assigned_pilot_id, assigned_editor_id, 
                                  cancellation_date, reason, status, notes)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?)
      `;
      
      const cancellationId = `canc_${Date.now()}`;
      db.prepare(cancellationQuery).run(
        cancellationId,
        orderDetails.id,
        orderDetails.client_name,
        orderDetails.city,
        orderDetails.pilot_id || null,
        orderDetails.editor_id || null,
        'other',
        'canceled',
        'Order canceled from tracking page'
      );

      toast.success('Order canceled successfully');
      loadOrderDetails();
    } catch (error) {
      console.error('Error canceling order:', error);
      toast.error('Failed to cancel order');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-64 bg-gray-200 rounded mb-6"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!orderDetails) {
    return (
      <div className="text-center py-12">
        <XCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Order not found</h3>
        <p className="text-gray-600">The order you're looking for doesn't exist.</p>
        <Link to="/orders" className="mt-4 inline-block">
          <Button>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Orders
          </Button>
        </Link>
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
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={() => navigate('/orders')}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Orders
          </Button>
          
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Order #{orderDetails.id}</h1>
            <p className="text-gray-600 mt-1">Track and manage order details</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {!isEditing ? (
            <>
              <Button
                variant="outline"
                onClick={() => setIsEditing(true)}
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Order
              </Button>
              
              {orderDetails.status !== 'completed' && orderDetails.status !== 'canceled' && (
                <Button
                  variant="danger"
                  onClick={cancelOrder}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Cancel Order
                </Button>
              )}
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setEditedOrder(orderDetails);
                }}
              >
                Cancel
              </Button>
              <Button onClick={saveOrderChanges}>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Order Information */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Order Information</h2>
            <Badge className={statusColors[orderDetails.status as keyof typeof statusColors]}>
              {orderDetails.status.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Client Information */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 flex items-center">
                <User className="w-4 h-4 mr-2 text-blue-600" />
                Client Details
              </h3>
              
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">Name:</span>
                  <span className="ml-2 font-medium">{orderDetails.client_name}</span>
                </div>
                <div>
                  <span className="text-gray-600">Phone:</span>
                  <span className="ml-2 font-mono">{orderDetails.phone_number}</span>
                </div>
                <div>
                  <span className="text-gray-600">City:</span>
                  <span className="ml-2">{orderDetails.city}</span>
                </div>
              </div>
            </div>

            {/* Order Details */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 flex items-center">
                <FileText className="w-4 h-4 mr-2 text-green-600" />
                Order Details
              </h3>
              
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-600">Order Date:</span>
                  <span className="ml-2">{formatDate(orderDetails.order_date)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Package:</span>
                  <span className="ml-2">{orderDetails.package_type || 'Standard'}</span>
                </div>
                <div>
                  <span className="text-gray-600">Amount:</span>
                  <span className="ml-2 font-bold text-green-600">{formatCurrency(orderDetails.amount)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Payment:</span>
                  <Badge variant={orderDetails.payment_status === 'completed' ? 'success' : 'warning'}>
                    {orderDetails.payment_status.toUpperCase()}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Team Assignment */}
            <div className="space-y-4">
              <h3 className="font-medium text-gray-900 flex items-center">
                <User className="w-4 h-4 mr-2 text-purple-600" />
                Team Assignment
              </h3>
              
              {isEditing ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-sm text-gray-600">Pilot</label>
                    <select
                      value={editedOrder?.pilot_id || ''}
                      onChange={(e) => setEditedOrder(prev => prev ? {...prev, pilot_id: e.target.value || undefined} : null)}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="">Select Pilot</option>
                      {pilots.map(pilot => (
                        <option key={pilot.id} value={pilot.id}>
                          {pilot.name} ({pilot.pilot_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-sm text-gray-600">Editor</label>
                    <select
                      value={editedOrder?.editor_id || ''}
                      onChange={(e) => setEditedOrder(prev => prev ? {...prev, editor_id: e.target.value || undefined} : null)}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="">Select Editor</option>
                      {editors.map(editor => (
                        <option key={editor.id} value={editor.id}>
                          {editor.name} ({editor.editor_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-sm text-gray-600">Status</label>
                    <select
                      value={editedOrder?.status || ''}
                      onChange={(e) => setEditedOrder(prev => prev ? {...prev, status: e.target.value} : null)}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="new">New</option>
                      <option value="assigned">Assigned</option>
                      <option value="editing">Editing</option>
                      <option value="final_review">Final Review</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-gray-600">Pilot:</span>
                    <span className="ml-2 font-medium text-blue-600">
                      {orderDetails.pilot_name || 'Not Assigned'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Editor:</span>
                    <span className="ml-2 font-medium text-purple-600">
                      {orderDetails.editor_name || 'Not Assigned'}
                    </span>
                  </div>
                  {orderDetails.referral_name && (
                    <div>
                      <span className="text-gray-600">Referral:</span>
                      <span className="ml-2 font-medium text-green-600">{orderDetails.referral_name}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Drive Link */}
          {orderDetails.drive_link && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-blue-900">Project Files</h4>
                  <p className="text-sm text-blue-600">Access shared drive folder</p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => window.open(orderDetails.drive_link, '_blank')}
                  className="hover:bg-blue-100 hover:text-blue-700"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open Drive
                </Button>
              </div>
            </div>
          )}

          {/* Admin Notes */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <MessageSquare className="w-4 h-4 inline mr-1" />
              Admin Notes
            </label>
            {isEditing ? (
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Add internal notes about this order..."
                rows={3}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
            ) : (
              <div className="p-4 bg-gray-50 rounded-lg min-h-[80px]">
                {orderDetails.admin_notes || (
                  <span className="text-gray-500 italic">No notes added yet</span>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Workflow Timeline */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <h2 className="text-xl font-semibold text-gray-900">Project Workflow</h2>
          <p className="text-gray-600">Track the progress of your order through each stage</p>
        </CardHeader>
        
        <CardContent>
          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-6 top-0 h-full w-0.5 bg-gray-200"></div>
            
            {/* Timeline Steps */}
            <div className="space-y-8">
              {workflowSteps.map((step, index) => (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="relative flex items-start space-x-4"
                >
                  {/* Step Icon */}
                  <div className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-2 ${
                    step.status === 'completed' ? 'bg-green-100 border-green-500' :
                    step.status === 'current' ? 'bg-blue-100 border-blue-500' :
                    'bg-gray-100 border-gray-300'
                  }`}>
                    {step.status === 'completed' ? (
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    ) : step.status === 'current' ? (
                      <Clock className="w-6 h-6 text-blue-600" />
                    ) : (
                      <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                    )}
                  </div>
                  
                  {/* Step Content */}
                  <div className="flex-1 min-w-0 pb-8">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className={`text-lg font-medium ${
                          step.status === 'completed' ? 'text-green-900' :
                          step.status === 'current' ? 'text-blue-900' :
                          'text-gray-500'
                        }`}>
                          {step.title}
                        </h3>
                        <p className="text-gray-600 text-sm">{step.description}</p>
                        
                        {step.assignedTo && (
                          <div className="mt-2 flex items-center space-x-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <span className="text-sm font-medium text-gray-700">{step.assignedTo}</span>
                          </div>
                        )}
                        
                        {step.fileLink && (
                          <div className="mt-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(step.fileLink, '_blank')}
                              className="text-xs hover:bg-blue-50"
                            >
                              <ExternalLink className="w-3 h-3 mr-1" />
                              View Files
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      {step.timestamp && (
                        <div className="text-sm text-gray-500">
                          {formatDate(step.timestamp)}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};