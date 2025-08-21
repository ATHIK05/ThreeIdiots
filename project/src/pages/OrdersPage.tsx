import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  ClipboardList, 
  Search, 
  MapPin, 
  Phone, 
  User, 
  Plus,
  Eye,
  Calendar,
  DollarSign,
  Filter,
  Download,
  TrendingUp
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { formatDate, formatCurrency, getStatusColor } from '../lib/utils';
// import db from '../lib/database';
import toast from 'react-hot-toast';

interface Order {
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
  editor_name?: string;
  pilot_name?: string;
  referral_name?: string;
}

const statusColors = {
  new: 'bg-blue-100 text-blue-800',
  assigned: 'bg-yellow-100 text-yellow-800',
  editing: 'bg-purple-100 text-purple-800',
  final_review: 'bg-orange-100 text-orange-800',
  completed: 'bg-green-100 text-green-800',
  canceled: 'bg-red-100 text-red-800'
};

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCity, setFilterCity] = useState('all');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalOrders: 0,
    newOrders: 0,
    ongoingOrders: 0,
    completedOrders: 0,
    totalRevenue: 0
  });

  const itemsPerPage = 15;
  const cities = ['Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Chennai', 'Hyderabad', 'Kolkata', 'Ahmedabad'];

  useEffect(() => {
    loadOrders();
    loadStats();
  }, []);

  const loadStats = () => {
    try {
      const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get() as { count: number };
      const newOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE status = ?').get('new') as { count: number };
      const ongoingOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE status IN (?, ?, ?)').get('assigned', 'editing', 'final_review') as { count: number };
      const completedOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE status = ?').get('completed') as { count: number };
      const totalRevenue = db.prepare('SELECT SUM(amount) as total FROM orders WHERE status = ?').get('completed') as { total: number };

      setStats({
        totalOrders: totalOrders.count,
        newOrders: newOrders.count,
        ongoingOrders: ongoingOrders.count,
        completedOrders: completedOrders.count,
        totalRevenue: totalRevenue.total || 0
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadOrders = () => {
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
        ORDER BY o.order_date DESC
      `;
      
      const allOrders = db.prepare(query).all() as Order[];
      setOrders(allOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = !searchQuery || 
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.phone_number.includes(searchQuery);
    
    const matchesStatus = filterStatus === 'all' || order.status === filterStatus;
    const matchesCity = filterCity === 'all' || order.city === filterCity;

    let matchesDateRange = true;
    if (dateRange.from && dateRange.to) {
      const orderDate = new Date(order.order_date);
      const fromDate = new Date(dateRange.from);
      const toDate = new Date(dateRange.to);
      matchesDateRange = orderDate >= fromDate && orderDate <= toDate;
    }
    
    return matchesSearch && matchesStatus && matchesCity && matchesDateRange;
  });

  const paginatedOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);

  const resetFilters = () => {
    setSearchQuery('');
    setFilterStatus('all');
    setFilterCity('all');
    setDateRange({ from: '', to: '' });
    setCurrentPage(1);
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
          <h1 className="text-3xl font-bold text-gray-900">Order Management</h1>
          <p className="text-gray-600 mt-1">Complete order database and management system</p>
        </motion.div>

        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-4 lg:mt-0 flex space-x-3"
        >
          <Button variant="outline" onClick={resetFilters}>
            <Filter className="w-4 h-4 mr-2" />
            Reset Filters
          </Button>
          <Button className="shadow-lg hover:shadow-xl">
            <Plus className="w-5 h-5 mr-2" />
            Create New Order
          </Button>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {[
          { 
            title: 'Total Orders', 
            value: stats.totalOrders, 
            color: 'from-blue-600 to-blue-700', 
            bgColor: 'bg-blue-50', 
            textColor: 'text-blue-600',
            icon: ClipboardList
          },
          { 
            title: 'New Orders', 
            value: stats.newOrders, 
            color: 'from-green-600 to-green-700', 
            bgColor: 'bg-green-50', 
            textColor: 'text-green-600',
            icon: Plus
          },
          { 
            title: 'Ongoing Orders', 
            value: stats.ongoingOrders, 
            color: 'from-yellow-600 to-yellow-700', 
            bgColor: 'bg-yellow-50', 
            textColor: 'text-yellow-600',
            icon: TrendingUp
          },
          { 
            title: 'Completed Orders', 
            value: stats.completedOrders, 
            color: 'from-purple-600 to-purple-700', 
            bgColor: 'bg-purple-50', 
            textColor: 'text-purple-600',
            icon: Eye
          },
          { 
            title: 'Total Revenue', 
            value: formatCurrency(stats.totalRevenue), 
            color: 'from-emerald-600 to-emerald-700', 
            bgColor: 'bg-emerald-50', 
            textColor: 'text-emerald-600',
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
          <div className="flex flex-col space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <h3 className="text-lg font-semibold text-gray-900">All Orders Database</h3>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">
                  Showing {filteredOrders.length} of {orders.length} orders
                </span>
              </div>
            </div>
            
            {/* Advanced Filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search orders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Status Filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              >
                <option value="all">All Status</option>
                <option value="new">New</option>
                <option value="assigned">Assigned</option>
                <option value="editing">Editing</option>
                <option value="final_review">Final Review</option>
                <option value="completed">Completed</option>
                <option value="canceled">Canceled</option>
              </select>

              {/* City Filter */}
              <select
                value={filterCity}
                onChange={(e) => setFilterCity(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              >
                <option value="all">All Cities</option>
                {cities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>

              {/* Date Range */}
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="From Date"
              />

              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="To Date"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Client Name</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Editor</TableHead>
                  <TableHead>Pilot</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Amount</TableHead>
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
                      className={`hover:bg-gray-50 transition-colors duration-200 ${
                        order.status === 'completed' ? 'bg-green-50' :
                        order.status === 'canceled' ? 'bg-red-50 line-through' :
                        ['assigned', 'editing', 'final_review'].includes(order.status) ? 'bg-yellow-50' : ''
                      }`}
                    >
                      <TableCell className="font-mono text-sm">
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span>{formatDate(order.order_date)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-blue-600 font-medium">
                        {order.id}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <User className="w-4 h-4 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium">{order.client_name}</div>
                            <div className="text-xs text-gray-500 flex items-center">
                              <Phone className="w-3 h-3 mr-1" />
                              {order.phone_number}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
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
                      <TableCell>
                        <Badge className={statusColors[order.status as keyof typeof statusColors]}>
                          {order.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-bold">
                        {formatCurrency(order.amount)}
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

          {filteredOrders.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <ClipboardList className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
              <p className="text-gray-600">No orders match your current filters.</p>
            </motion.div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <p className="text-sm text-gray-600">
                Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredOrders.length)} of {filteredOrders.length} results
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
  );
};