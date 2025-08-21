import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  TrendingUp, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Users,
  Plane,
  Edit,
  Video,
  DollarSign,
  Calendar,
  MapPin,
  Phone,
  ExternalLink,
  Eye,
  Filter,
  Search
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { getStatusColor, formatCurrency, formatDate } from '../lib/utils';
// import db from '../lib/database';

// Types
interface DashboardStats {
  totalOrders: number;
  newOrders: number;
  ongoingOrders: number;
  completedOrders: number;
  totalRevenue: number;
  pendingReviews: number;
  activePilots: number;
  activeEditors: number;
}

interface OrderData {
  id: string;
  client_name: string;
  phone_number: string;
  city: string;
  order_date: string;
  status: string;
  editor_id?: string;
  pilot_id?: string;
  amount: number;
  editor_name?: string;
  pilot_name?: string;
}

const orderTabs = [
  { key: 'new', label: 'New Orders', color: 'blue' },
  { key: 'ongoing', label: 'Ongoing Orders', color: 'yellow' },
  { key: 'completed', label: 'Completed Orders', color: 'green' },
  { key: 'all', label: 'All Orders', color: 'gray' },
];

export const HomePage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    newOrders: 0,
    ongoingOrders: 0,
    completedOrders: 0,
    totalRevenue: 0,
    pendingReviews: 0,
    activePilots: 0,
    activeEditors: 0,
  });
  
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [activeTab, setActiveTab] = useState('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const itemsPerPage = 10;

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Get dashboard statistics
      const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get() as { count: number };
      const newOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE status = ?').get('new') as { count: number };
      const ongoingOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE status IN (?, ?, ?)').get('assigned', 'editing', 'final_review') as { count: number };
      const completedOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE status = ?').get('completed') as { count: number };
      const totalRevenue = db.prepare('SELECT SUM(amount) as total FROM orders WHERE status = ?').get('completed') as { total: number };
      const pendingReviews = db.prepare('SELECT COUNT(*) as count FROM video_reviews WHERE review_status IN (?, ?)').get('not_reviewed', 'under_review') as { count: number };
      const activePilots = db.prepare('SELECT COUNT(*) as count FROM pilots WHERE is_verified = ?').get(true) as { count: number };
      const activeEditors = db.prepare('SELECT COUNT(*) as count FROM editors WHERE is_verified = ?').get(true) as { count: number };

      setStats({
        totalOrders: totalOrders.count,
        newOrders: newOrders.count,
        ongoingOrders: ongoingOrders.count,
        completedOrders: completedOrders.count,
        totalRevenue: totalRevenue.total || 0,
        pendingReviews: pendingReviews.count,
        activePilots: activePilots.count,
        activeEditors: activeEditors.count,
      });

      loadOrders();
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = () => {
    let query = `
      SELECT 
        o.*,
        p.name as pilot_name,
        e.name as editor_name
      FROM orders o
      LEFT JOIN pilots p ON o.pilot_id = p.id
      LEFT JOIN editors e ON o.editor_id = e.id
    `;

    let params: any[] = [];

    if (activeTab !== 'all') {
      if (activeTab === 'new') {
        query += ' WHERE o.status = ?';
        params.push('new');
      } else if (activeTab === 'ongoing') {
        query += ' WHERE o.status IN (?, ?, ?)';
        params.push('assigned', 'editing', 'final_review');
      } else if (activeTab === 'completed') {
        query += ' WHERE o.status = ?';
        params.push('completed');
      }
    }

    if (searchQuery) {
      const searchCondition = activeTab === 'all' ? ' WHERE' : ' AND';
      query += `${searchCondition} (o.id LIKE ? OR o.client_name LIKE ? OR o.phone_number LIKE ?)`;
      const searchPattern = `%${searchQuery}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    query += ' ORDER BY o.order_date DESC';

    const allOrders = db.prepare(query).all(...params) as OrderData[];
    setOrders(allOrders);
    setCurrentPage(1);
  };

  useEffect(() => {
    if (!loading) {
      loadOrders();
    }
  }, [activeTab, searchQuery]);

  const paginatedOrders = orders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(orders.length / itemsPerPage);

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Loading skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-6 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back! Here's what's happening with your drone services.</p>
        </motion.div>
        
        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-4 lg:mt-0"
        >
          <Link to="/orders/new">
            <Button size="lg" className="shadow-lg hover:shadow-xl">
              <Plus className="w-5 h-5 mr-2" />
              Create New Order
            </Button>
          </Link>
        </motion.div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            title: 'Total Orders',
            value: stats.totalOrders,
            icon: TrendingUp,
            color: 'from-blue-600 to-blue-700',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
            change: '+12%',
            changeColor: 'text-green-600'
          },
          {
            title: 'Total Revenue',
            value: formatCurrency(stats.totalRevenue),
            icon: DollarSign,
            color: 'from-green-600 to-green-700',
            bgColor: 'bg-green-50',
            textColor: 'text-green-600',
            change: '+8%',
            changeColor: 'text-green-600'
          },
          {
            title: 'Pending Reviews',
            value: stats.pendingReviews,
            icon: Clock,
            color: 'from-orange-600 to-orange-700',
            bgColor: 'bg-orange-50',
            textColor: 'text-orange-600',
            change: '-3%',
            changeColor: 'text-red-600'
          },
          {
            title: 'Active Pilots',
            value: stats.activePilots,
            icon: Plane,
            color: 'from-purple-600 to-purple-700',
            bgColor: 'bg-purple-50',
            textColor: 'text-purple-600',
            change: '+2',
            changeColor: 'text-green-600'
          },
        ].map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 * index + 0.4 }}
          >
            <Card className="hover:shadow-lg transition-shadow duration-300 border-0 bg-gradient-to-br from-white to-gray-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                    <p className={`text-xs mt-2 ${stat.changeColor}`}>
                      {stat.change} from last month
                    </p>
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

      {/* Video Stats */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        <Card className="border-0 bg-gradient-to-r from-blue-50 to-purple-50">
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Video className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900">Video Review Status</h3>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm">
                <div>
                  <p className="text-sm text-gray-600">Videos for Review (Before Edit)</p>
                  <p className="text-2xl font-bold text-blue-600">60</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Video className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm">
                <div>
                  <p className="text-sm text-gray-600">Videos for Review (After Edit)</p>
                  <p className="text-2xl font-bold text-purple-600">65</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Orders Section */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 1.0 }}
      >
        <Card className="border-0 shadow-xl">
          <CardHeader>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <h3 className="text-lg font-semibold text-gray-900">Order Overview</h3>
              
              {/* Search and Filter */}
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search orders..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 w-full sm:w-64 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 mt-4">
              {orderTabs.map((tab, index) => (
                <motion.button
                  key={tab.key}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    activeTab === tab.key
                      ? 'bg-blue-100 text-blue-700 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {tab.label}
                  <span className="ml-2 px-2 py-0.5 text-xs bg-gray-200 rounded-full">
                    {tab.key === 'new' && stats.newOrders}
                    {tab.key === 'ongoing' && stats.ongoingOrders}
                    {tab.key === 'completed' && stats.completedOrders}
                    {tab.key === 'all' && stats.totalOrders}
                  </span>
                </motion.button>
              ))}
            </div>
          </CardHeader>

          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Phone No.</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Editor</TableHead>
                    <TableHead>Pilot</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Manage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {paginatedOrders.map((order, index) => (
                      <motion.tr
                        key={order.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-gray-50 transition-colors duration-200"
                      >
                        <TableCell className="font-mono text-sm">
                          {formatDate(order.order_date)}
                        </TableCell>
                        <TableCell className="font-mono text-blue-600">
                          {order.id}
                        </TableCell>
                        <TableCell className="font-medium">
                          {order.client_name}
                        </TableCell>
                        <TableCell className="font-mono">
                          <div className="flex items-center space-x-2">
                            <Phone className="w-3 h-3 text-gray-400" />
                            <span>{order.phone_number}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span>{order.city}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {order.editor_name ? (
                            <span className="text-purple-600 font-medium">{order.editor_name}</span>
                          ) : (
                            <span className="text-gray-400 text-sm">Not Assigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {order.pilot_name ? (
                            <span className="text-blue-600 font-medium">{order.pilot_name}</span>
                          ) : (
                            <span className="text-gray-400 text-sm">Not Assigned</span>
                          )}
                        </TableCell>
                        <TableCell className="font-bold">
                          {formatCurrency(order.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={
                            order.status === 'completed' ? 'success' :
                            order.status === 'new' ? 'primary' :
                            order.status === 'canceled' ? 'error' : 'warning'
                          }>
                            {order.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Link to={`/orders/${order.id}`}>
                            <Button size="sm" variant="outline" className="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300">
                              <Eye className="w-4 h-4 mr-1" />
                              Manage
                            </Button>
                          </Link>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-6">
                <p className="text-sm text-gray-600">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, orders.length)} of {orders.length} results
                </p>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  {[...Array(Math.min(5, totalPages))].map((_, i) => {
                    const pageNum = i + 1;
                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
};