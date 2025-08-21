import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  Search, 
  MapPin, 
  ExternalLink, 
  Plus,
  Eye,
  DollarSign,
  TrendingUp,
  Star,
  Award,
  Instagram,
  Youtube,
  Twitter
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { formatDate, formatCurrency } from '../lib/utils';
// import db from '../lib/database';
import toast from 'react-hot-toast';

interface Referral {
  id: string;
  name: string;
  rin: string;
  email: string;
  phone_number?: string;
  social_profile_1?: string;
  social_profile_2?: string;
  social_profile_3?: string;
  followers_count: number;
  referred_clients: number;
  total_order_cost: number;
  referral_fee: number;
  central_profit: number;
  city: string;
  state?: string;
  category: string;
  description?: string;
  admin_comments?: string;
  form_number?: string;
  created_at: string;
}

interface PreReferralApplication {
  id: string;
  name: string;
  email: string;
  city: string;
  state?: string;
  social_profile_1?: string;
  social_profile_2?: string;
  social_profile_3?: string;
  followers_count: number;
  category: string;
  description?: string;
  form_number?: string;
  applied_date: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_comments?: string;
}

const categories = ['Tech Influencer', 'Wedding Planner', 'Event Management', 'Content Creator', 'Business', 'Other'];
const cities = ['Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Chennai', 'Hyderabad', 'Kolkata', 'Ahmedabad'];

export const ReferralsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('referrals');
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [preApplications, setPreApplications] = useState<PreReferralApplication[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCity, setFilterCity] = useState('all');
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(null);
  const [selectedApplication, setSelectedApplication] = useState<PreReferralApplication | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReferrals: 0,
    totalClients: 0,
    totalRevenue: 0,
    totalFees: 0,
    pendingApplications: 0
  });

  // New referral form state
  const [newReferral, setNewReferral] = useState({
    name: '',
    email: '',
    city: '',
    state: '',
    social_profile_1: '',
    social_profile_2: '',
    social_profile_3: '',
    followers_count: 0,
    category: '',
    description: '',
    admin_comments: ''
  });

  useEffect(() => {
    loadData();
    loadStats();
  }, [activeTab]);

  const loadStats = () => {
    try {
      const totalReferrals = db.prepare('SELECT COUNT(*) as count FROM referrals').get() as { count: number };
      const totalClients = db.prepare('SELECT SUM(referred_clients) as total FROM referrals').get() as { total: number };
      const totalRevenue = db.prepare('SELECT SUM(total_order_cost) as total FROM referrals').get() as { total: number };
      const totalFees = db.prepare('SELECT SUM(referral_fee) as total FROM referrals').get() as { total: number };
      const pendingApplications = db.prepare('SELECT COUNT(*) as count FROM pre_referral_applications WHERE status = ?').get('pending') as { count: number };

      setStats({
        totalReferrals: totalReferrals.count,
        totalClients: totalClients.total || 0,
        totalRevenue: totalRevenue.total || 0,
        totalFees: totalFees.total || 0,
        pendingApplications: pendingApplications.count
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadData = () => {
    try {
      if (activeTab === 'referrals') {
        const query = 'SELECT * FROM referrals ORDER BY created_at DESC';
        const allReferrals = db.prepare(query).all() as Referral[];
        setReferrals(allReferrals);
      } else {
        const query = 'SELECT * FROM pre_referral_applications ORDER BY applied_date DESC';
        const allApplications = db.prepare(query).all() as PreReferralApplication[];
        setPreApplications(allApplications);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const filteredReferrals = referrals.filter(referral => {
    const matchesSearch = !searchQuery || 
      referral.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      referral.rin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      referral.city.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCity = filterCity === 'all' || referral.city === filterCity;
    
    return matchesSearch && matchesCity;
  });

  const filteredApplications = preApplications.filter(app => {
    const matchesSearch = !searchQuery || 
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCity = filterCity === 'all' || app.city === filterCity;
    
    return matchesSearch && matchesCity;
  });

  const createNewReferral = () => {
    if (!newReferral.name || !newReferral.email || !newReferral.city || !newReferral.category) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const referralId = `ref_${Date.now()}`;
      const rin = `REF${String(Date.now()).slice(-3)}`;
      const formNumber = `FORM${String(Date.now()).slice(-3)}`;
      
      const insertQuery = `
        INSERT INTO referrals (
          id, name, rin, email, phone_number, social_profile_1, social_profile_2, social_profile_3,
          followers_count, referred_clients, total_order_cost, referral_fee, central_profit,
          city, state, category, description, admin_comments, form_number, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
      
      db.prepare(insertQuery).run(
        referralId,
        newReferral.name,
        rin,
        newReferral.email,
        null, // phone_number
        newReferral.social_profile_1 || null,
        newReferral.social_profile_2 || null,
        newReferral.social_profile_3 || null,
        newReferral.followers_count,
        newReferral.city,
        newReferral.state || null,
        newReferral.category,
        newReferral.description || null,
        newReferral.admin_comments || null,
        formNumber
      );

      // Reset form
      setNewReferral({
        name: '',
        email: '',
        city: '',
        state: '',
        social_profile_1: '',
        social_profile_2: '',
        social_profile_3: '',
        followers_count: 0,
        category: '',
        description: '',
        admin_comments: ''
      });

      setIsCreateModalOpen(false);
      loadData();
      loadStats();
      toast.success(`Referral created successfully with RIN: ${rin}`);
    } catch (error) {
      console.error('Error creating referral:', error);
      toast.error('Failed to create referral');
    }
  };

  const updateApplicationStatus = (appId: string, newStatus: string) => {
    try {
      db.prepare('UPDATE pre_referral_applications SET status = ? WHERE id = ?').run(newStatus, appId);
      
      loadData();
      loadStats();
      setIsModalOpen(false);
      
      toast.success(`Application ${newStatus}`);
    } catch (error) {
      console.error('Error updating application:', error);
      toast.error('Failed to update application');
    }
  };

  const approveApplication = (application: PreReferralApplication) => {
    try {
      // Create new referral from application
      const referralId = `ref_${Date.now()}`;
      const rin = `REF${String(Date.now()).slice(-3)}`;
      
      const insertQuery = `
        INSERT INTO referrals (
          id, name, rin, email, social_profile_1, social_profile_2, social_profile_3,
          followers_count, referred_clients, total_order_cost, referral_fee, central_profit,
          city, state, category, description, form_number, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `;
      
      db.prepare(insertQuery).run(
        referralId,
        application.name,
        rin,
        application.email,
        application.social_profile_1 || null,
        application.social_profile_2 || null,
        application.social_profile_3 || null,
        application.followers_count,
        application.city,
        application.state || null,
        application.category,
        application.description || null,
        application.form_number || null
      );

      // Update application status
      updateApplicationStatus(application.id, 'approved');
      
      toast.success(`Application approved and referral created with RIN: ${rin}`);
    } catch (error) {
      console.error('Error approving application:', error);
      toast.error('Failed to approve application');
    }
  };

  const deleteApplication = (appId: string) => {
    try {
      db.prepare('DELETE FROM pre_referral_applications WHERE id = ?').run(appId);
      loadData();
      loadStats();
      setIsModalOpen(false);
      toast.success('Application deleted');
    } catch (error) {
      console.error('Error deleting application:', error);
      toast.error('Failed to delete application');
    }
  };

  const getSocialIcon = (url: string) => {
    if (url.includes('instagram')) return Instagram;
    if (url.includes('youtube')) return Youtube;
    if (url.includes('twitter')) return Twitter;
    return ExternalLink;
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
          <h1 className="text-3xl font-bold text-gray-900">Referral Management</h1>
          <p className="text-gray-600 mt-1">Manage referral partners and applications</p>
        </motion.div>

        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-4 lg:mt-0"
        >
          <Button onClick={() => setIsCreateModalOpen(true)} className="shadow-lg hover:shadow-xl">
            <Plus className="w-5 h-5 mr-2" />
            Add New Referral
          </Button>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {[
          { 
            title: 'Total Referrals', 
            value: stats.totalReferrals, 
            color: 'from-green-600 to-green-700', 
            bgColor: 'bg-green-50', 
            textColor: 'text-green-600',
            icon: Users
          },
          { 
            title: 'Referred Clients', 
            value: stats.totalClients, 
            color: 'from-blue-600 to-blue-700', 
            bgColor: 'bg-blue-50', 
            textColor: 'text-blue-600',
            icon: TrendingUp
          },
          { 
            title: 'Total Revenue', 
            value: formatCurrency(stats.totalRevenue), 
            color: 'from-purple-600 to-purple-700', 
            bgColor: 'bg-purple-50', 
            textColor: 'text-purple-600',
            icon: DollarSign
          },
          { 
            title: 'Referral Fees', 
            value: formatCurrency(stats.totalFees), 
            color: 'from-orange-600 to-orange-700', 
            bgColor: 'bg-orange-50', 
            textColor: 'text-orange-600',
            icon: Award
          },
          { 
            title: 'Pending Apps', 
            value: stats.pendingApplications, 
            color: 'from-yellow-600 to-yellow-700', 
            bgColor: 'bg-yellow-50', 
            textColor: 'text-yellow-600',
            icon: Star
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
          {/* Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            {[
              { key: 'referrals', label: 'Referral Database', count: stats.totalReferrals },
              { key: 'applications', label: 'Pre-Applications', count: stats.pendingApplications }
            ].map((tab, index) => (
              <motion.button
                key={tab.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-3 rounded-lg text-sm font-medium transition-all duration-300 ${
                  activeTab === tab.key
                    ? 'bg-green-100 text-green-700 shadow-md'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {tab.label}
                <span className="ml-2 px-2 py-1 text-xs bg-gray-200 rounded-full">
                  {tab.count}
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
                placeholder="Search referrals..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-3 w-full text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
              />
            </div>
            
            <select
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
            >
              <option value="all">All Cities</option>
              {cities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {activeTab === 'referrals' ? (
                    <>
                      <TableHead>RIN</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Social Profile</TableHead>
                      <TableHead>Referred Clients</TableHead>
                      <TableHead>Total Order Cost</TableHead>
                      <TableHead>Referral Fee</TableHead>
                      <TableHead>Central Profit</TableHead>
                      <TableHead>Profile</TableHead>
                    </>
                  ) : (
                    <>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Social Profile</TableHead>
                      <TableHead>Form Number</TableHead>
                      <TableHead>Applied Date</TableHead>
                      <TableHead>Email ID</TableHead>
                      <TableHead>Actions</TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {activeTab === 'referrals' ? (
                    filteredReferrals.map((referral, index) => (
                      <motion.tr
                        key={referral.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className={`hover:bg-gray-50 transition-colors duration-200 ${
                          referral.referred_clients === 0 ? 'bg-gray-50' : ''
                        }`}
                      >
                        <TableCell className="font-mono text-green-600 font-medium">
                          {referral.rin}
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                              <Users className="w-5 h-5 text-green-600" />
                            </div>
                            <span>{referral.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {referral.social_profile_1 ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(referral.social_profile_1, '_blank')}
                              className="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300"
                            >
                              {(() => {
                                const Icon = getSocialIcon(referral.social_profile_1!);
                                return <Icon className="w-4 h-4 mr-1" />;
                              })()}
                              View
                            </Button>
                          ) : (
                            <span className="text-gray-400">No Link</span>
                          )}
                        </TableCell>
                        <TableCell className="font-bold text-blue-600">
                          {referral.referred_clients}
                        </TableCell>
                        <TableCell className="font-bold text-purple-600">
                          {formatCurrency(referral.total_order_cost)}
                        </TableCell>
                        <TableCell className="font-bold text-orange-600">
                          {formatCurrency(referral.referral_fee)}
                        </TableCell>
                        <TableCell className="font-bold text-green-600">
                          {formatCurrency(referral.central_profit)}
                        </TableCell>
                        <TableCell>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => {
                              setSelectedReferral(referral);
                              setIsModalOpen(true);
                            }}
                            className="hover:bg-green-50 hover:text-green-600 hover:border-green-300"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            Profile
                          </Button>
                        </TableCell>
                      </motion.tr>
                    ))
                  ) : (
                    filteredApplications.map((application, index) => (
                      <motion.tr
                        key={application.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-gray-50 transition-colors duration-200"
                      >
                        <TableCell className="font-medium">
                          {application.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {application.category}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {application.social_profile_1 ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(application.social_profile_1, '_blank')}
                              className="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300"
                            >
                              {(() => {
                                const Icon = getSocialIcon(application.social_profile_1!);
                                return <Icon className="w-4 h-4 mr-1" />;
                              })()}
                              View
                            </Button>
                          ) : (
                            <span className="text-gray-400">No Link</span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono">
                          {application.form_number || 'N/A'}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {formatDate(application.applied_date)}
                        </TableCell>
                        <TableCell>{application.email}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedApplication(application);
                                setIsModalOpen(true);
                              }}
                              className="hover:bg-gray-50"
                            >
                              Manage
                            </Button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))
                  )}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>

          {((activeTab === 'referrals' && filteredReferrals.length === 0) || 
            (activeTab === 'applications' && filteredApplications.length === 0)) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {activeTab === 'referrals' ? 'No referrals found' : 'No applications found'}
              </h3>
              <p className="text-gray-600">
                {activeTab === 'referrals' 
                  ? 'No referrals match your current filters.' 
                  : 'No applications match your current filters.'
                }
              </p>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Create Referral Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Referral"
        size="lg"
      >
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={newReferral.name}
              onChange={(e) => setNewReferral(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter referral name"
              required
            />
            
            <Input
              label="Email ID"
              type="email"
              value={newReferral.email}
              onChange={(e) => setNewReferral(prev => ({ ...prev, email: e.target.value }))}
              placeholder="Enter email address"
              required
            />
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <select
                value={newReferral.city}
                onChange={(e) => setNewReferral(prev => ({ ...prev, city: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              >
                <option value="">Select City</option>
                {cities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>

            <Input
              label="State (Optional)"
              value={newReferral.state}
              onChange={(e) => setNewReferral(prev => ({ ...prev, state: e.target.value }))}
              placeholder="Enter state"
            />
          </div>

          {/* Social Profile Links */}
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Social Profile Links</h4>
            <Input
              label="Link 1"
              value={newReferral.social_profile_1}
              onChange={(e) => setNewReferral(prev => ({ ...prev, social_profile_1: e.target.value }))}
              placeholder="Instagram/YouTube/Twitter URL"
            />
            <Input
              label="Link 2"
              value={newReferral.social_profile_2}
              onChange={(e) => setNewReferral(prev => ({ ...prev, social_profile_2: e.target.value }))}
              placeholder="Additional social profile URL"
            />
            <Input
              label="Link 3"
              value={newReferral.social_profile_3}
              onChange={(e) => setNewReferral(prev => ({ ...prev, social_profile_3: e.target.value }))}
              placeholder="Additional social profile URL"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Followers/Subscribers Count"
              type="number"
              value={newReferral.followers_count}
              onChange={(e) => setNewReferral(prev => ({ ...prev, followers_count: parseInt(e.target.value) || 0 }))}
              placeholder="Enter follower count"
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category & Aim</label>
              <select
                value={newReferral.category}
                onChange={(e) => setNewReferral(prev => ({ ...prev, category: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              >
                <option value="">Select Category</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea
              value={newReferral.description}
              onChange={(e) => setNewReferral(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Write description if any..."
              rows={3}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Admin Comment Section</label>
            <textarea
              value={newReferral.admin_comments}
              onChange={(e) => setNewReferral(prev => ({ ...prev, admin_comments: e.target.value }))}
              placeholder="Admin can add any additional internal comment for future review..."
              rows={2}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <Button
              onClick={createNewReferral}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Submit & Generate RIN
            </Button>
            <Button
              onClick={() => setIsCreateModalOpen(false)}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      </Modal>

      {/* Referral Profile Modal */}
      <Modal
        isOpen={isModalOpen && !!selectedReferral}
        onClose={() => setIsModalOpen(false)}
        title="Referral Profile"
        size="lg"
      >
        {selectedReferral && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="text-sm font-medium text-gray-600">RIN</label>
                <p className="font-mono text-green-600 font-medium">{selectedReferral.rin}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Name</label>
                <p className="font-medium">{selectedReferral.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Email</label>
                <p>{selectedReferral.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Category</label>
                <Badge variant="secondary">{selectedReferral.category}</Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">City</label>
                <p>{selectedReferral.city}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Followers</label>
                <p className="font-bold">{selectedReferral.followers_count.toLocaleString()}</p>
              </div>
            </div>

            {/* Performance Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <label className="text-sm font-medium text-blue-600">Referred Clients</label>
                <p className="text-2xl font-bold text-blue-700">{selectedReferral.referred_clients}</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <label className="text-sm font-medium text-purple-600">Total Order Value</label>
                <p className="text-xl font-bold text-purple-700">{formatCurrency(selectedReferral.total_order_cost)}</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <label className="text-sm font-medium text-green-600">Referral Fee Earned</label>
                <p className="text-xl font-bold text-green-700">{formatCurrency(selectedReferral.referral_fee)}</p>
              </div>
            </div>

            {/* Social Profiles */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Social Profiles</label>
              <div className="space-y-2">
                {[selectedReferral.social_profile_1, selectedReferral.social_profile_2, selectedReferral.social_profile_3]
                  .filter(Boolean)
                  .map((profile, index) => {
                    const Icon = getSocialIcon(profile!);
                    return (
                      <Button
                        key={index}
                        variant="outline"
                        onClick={() => window.open(profile, '_blank')}
                        className="w-full justify-start hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300"
                      >
                        <Icon className="w-4 h-4 mr-2" />
                        {profile}
                      </Button>
                    );
                  })
                }
                {![selectedReferral.social_profile_1, selectedReferral.social_profile_2, selectedReferral.social_profile_3]
                  .some(Boolean) && (
                  <p className="text-gray-500 italic">No social profiles added</p>
                )}
              </div>
            </div>

            {/* Description */}
            {selectedReferral.description && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p>{selectedReferral.description}</p>
                </div>
              </div>
            )}

            {/* Admin Comments */}
            {selectedReferral.admin_comments && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Admin Comments</label>
                <div className="p-4 bg-yellow-50 rounded-lg">
                  <p>{selectedReferral.admin_comments}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Application Details Modal */}
      <Modal
        isOpen={isModalOpen && !!selectedApplication}
        onClose={() => setIsModalOpen(false)}
        title="Application Details"
        size="lg"
      >
        {selectedApplication && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="text-sm font-medium text-gray-600">Name</label>
                <p className="font-medium">{selectedApplication.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Applied Date</label>
                <p>{formatDate(selectedApplication.applied_date)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Email</label>
                <p>{selectedApplication.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">City</label>
                <p>{selectedApplication.city}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Category</label>
                <Badge variant="secondary">{selectedApplication.category}</Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Form Number</label>
                <p className="font-mono">{selectedApplication.form_number || 'N/A'}</p>
              </div>
            </div>

            {selectedApplication.description && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p>{selectedApplication.description}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-4 border-t">
              {selectedApplication.status === 'pending' && (
                <Button
                  onClick={() => approveApplication(selectedApplication)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  Approve & Generate RIN
                </Button>
              )}
              
              <Button
                onClick={() => updateApplicationStatus(selectedApplication.id, 'rejected')}
                variant="danger"
              >
                Reject
              </Button>

              <Button
                onClick={() => deleteApplication(selectedApplication.id)}
                variant="outline"
                className="text-red-600 hover:text-red-700"
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
};