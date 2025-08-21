import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Edit, 
  Search, 
  MapPin, 
  Phone, 
  User, 
  Plus,
  CheckCircle,
  XCircle,
  Eye,
  Star,
  Clock,
  Award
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

interface Editor {
  id: string;
  name: string;
  editor_code: string;
  phone_number: string;
  email: string;
  city: string;
  state?: string;
  total_orders: number;
  is_verified: boolean;
  registered_date: string;
  experience_description?: string;
  verification_status: string;
  bank_details_uploaded: boolean;
  id_proof_uploaded: boolean;
}

interface PreEditorApplication {
  id: string;
  name: string;
  phone_number: string;
  email: string;
  city: string;
  experience_description?: string;
  applied_date: string;
  contacted: boolean;
  contacted_date?: string;
  status: 'pending' | 'contacted' | 'approved' | 'rejected';
  admin_notes?: string;
  portfolio_link?: string;
  software_skills?: string;
}

export const EditorsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('editors');
  const [editors, setEditors] = useState<Editor[]>([]);
  const [preApplications, setPreApplications] = useState<PreEditorApplication[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCity, setFilterCity] = useState('all');
  const [selectedEditor, setSelectedEditor] = useState<Editor | null>(null);
  const [selectedApplication, setSelectedApplication] = useState<PreEditorApplication | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalEditors: 0,
    verifiedEditors: 0,
    pendingApplications: 0,
    totalOrders: 0
  });

  // New editor form state
  const [newEditor, setNewEditor] = useState({
    name: '',
    phone_number: '',
    email: '',
    city: '',
    state: '',
    experience_description: '',
    admin_comments: ''
  });

  const cities = ['Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Chennai', 'Hyderabad', 'Kolkata', 'Ahmedabad'];

  useEffect(() => {
    loadData();
    loadStats();
  }, [activeTab]);

  const loadStats = () => {
    try {
      const totalEditors = db.prepare('SELECT COUNT(*) as count FROM editors').get() as { count: number };
      const verifiedEditors = db.prepare('SELECT COUNT(*) as count FROM editors WHERE is_verified = 1').get() as { count: number };
      const pendingApplications = db.prepare('SELECT COUNT(*) as count FROM pre_editor_applications WHERE status = ?').get('pending') as { count: number };
      const totalOrders = db.prepare('SELECT SUM(total_orders) as total FROM editors').get() as { total: number };

      setStats({
        totalEditors: totalEditors.count,
        verifiedEditors: verifiedEditors.count,
        pendingApplications: pendingApplications.count,
        totalOrders: totalOrders.total || 0
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadData = () => {
    try {
      if (activeTab === 'editors') {
        const query = 'SELECT * FROM editors ORDER BY registered_date DESC';
        const allEditors = db.prepare(query).all() as Editor[];
        setEditors(allEditors);
      } else {
        const query = 'SELECT * FROM pre_editor_applications ORDER BY applied_date DESC';
        const allApplications = db.prepare(query).all() as PreEditorApplication[];
        setPreApplications(allApplications);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const filteredEditors = editors.filter(editor => {
    const matchesSearch = !searchQuery || 
      editor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      editor.editor_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      editor.city.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCity = filterCity === 'all' || editor.city === filterCity;
    
    return matchesSearch && matchesCity;
  });

  const filteredApplications = preApplications.filter(app => {
    const matchesSearch = !searchQuery || 
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.phone_number.includes(searchQuery);
    
    const matchesCity = filterCity === 'all' || app.city === filterCity;
    
    return matchesSearch && matchesCity;
  });

  const createNewEditor = () => {
    if (!newEditor.name || !newEditor.phone_number || !newEditor.email || !newEditor.city) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const editorId = `editor_${Date.now()}`;
      const editorCode = `ED${String(Date.now()).slice(-3)}`;
      
      const insertQuery = `
        INSERT INTO editors (
          id, name, editor_code, phone_number, email, city, state,
          total_orders, is_verified, registered_date, experience_description,
          verification_status, bank_details_uploaded, id_proof_uploaded,
          admin_comments
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, CURRENT_TIMESTAMP, ?, 'verified', 0, 0, ?)
      `;
      
      db.prepare(insertQuery).run(
        editorId,
        newEditor.name,
        editorCode,
        newEditor.phone_number,
        newEditor.email,
        newEditor.city,
        newEditor.state,
        newEditor.experience_description,
        newEditor.admin_comments
      );

      // Reset form
      setNewEditor({
        name: '',
        phone_number: '',
        email: '',
        city: '',
        state: '',
        experience_description: '',
        admin_comments: ''
      });

      setIsCreateModalOpen(false);
      loadData();
      loadStats();
      toast.success('Editor created successfully');
    } catch (error) {
      console.error('Error creating editor:', error);
      toast.error('Failed to create editor');
    }
  };

  const updateApplicationStatus = (appId: string, newStatus: string) => {
    try {
      let query = 'UPDATE pre_editor_applications SET status = ?';
      const params = [newStatus];
      
      if (newStatus === 'contacted') {
        query += ', contacted = 1, contacted_date = CURRENT_TIMESTAMP';
      }
      
      query += ' WHERE id = ?';
      params.push(appId);
      
      db.prepare(query).run(...params);
      
      loadData();
      loadStats();
      setIsModalOpen(false);
      
      toast.success(`Application ${newStatus}`);
    } catch (error) {
      console.error('Error updating application:', error);
      toast.error('Failed to update application');
    }
  };

  const approveApplication = (application: PreEditorApplication) => {
    try {
      // Create new editor from application
      const editorId = `editor_${Date.now()}`;
      const editorCode = `ED${String(Date.now()).slice(-3)}`;
      
      const insertQuery = `
        INSERT INTO editors (
          id, name, editor_code, phone_number, email, city,
          total_orders, is_verified, registered_date, experience_description,
          verification_status, bank_details_uploaded, id_proof_uploaded
        ) VALUES (?, ?, ?, ?, ?, ?, 0, 1, CURRENT_TIMESTAMP, ?, 'verified', 0, 0)
      `;
      
      db.prepare(insertQuery).run(
        editorId,
        application.name,
        editorCode,
        application.phone_number,
        application.email,
        application.city,
        application.experience_description || ''
      );

      // Update application status
      updateApplicationStatus(application.id, 'approved');
      
      toast.success('Application approved and editor created');
    } catch (error) {
      console.error('Error approving application:', error);
      toast.error('Failed to approve application');
    }
  };

  const deleteApplication = (appId: string) => {
    try {
      db.prepare('DELETE FROM pre_editor_applications WHERE id = ?').run(appId);
      loadData();
      loadStats();
      setIsModalOpen(false);
      toast.success('Application deleted');
    } catch (error) {
      console.error('Error deleting application:', error);
      toast.error('Failed to delete application');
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
          <h1 className="text-3xl font-bold text-gray-900">Editor Management</h1>
          <p className="text-gray-600 mt-1">Manage editor database and applications</p>
        </motion.div>

        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-4 lg:mt-0"
        >
          <Button onClick={() => setIsCreateModalOpen(true)} className="shadow-lg hover:shadow-xl">
            <Plus className="w-5 h-5 mr-2" />
            Add New Editor
          </Button>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { 
            title: 'Total Editors', 
            value: stats.totalEditors, 
            color: 'from-purple-600 to-purple-700', 
            bgColor: 'bg-purple-50', 
            textColor: 'text-purple-600',
            icon: Edit
          },
          { 
            title: 'Verified Editors', 
            value: stats.verifiedEditors, 
            color: 'from-green-600 to-green-700', 
            bgColor: 'bg-green-50', 
            textColor: 'text-green-600',
            icon: CheckCircle
          },
          { 
            title: 'Pending Applications', 
            value: stats.pendingApplications, 
            color: 'from-yellow-600 to-yellow-700', 
            bgColor: 'bg-yellow-50', 
            textColor: 'text-yellow-600',
            icon: Clock
          },
          { 
            title: 'Total Orders', 
            value: stats.totalOrders, 
            color: 'from-blue-600 to-blue-700', 
            bgColor: 'bg-blue-50', 
            textColor: 'text-blue-600',
            icon: Award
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
          {/* Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            {[
              { key: 'editors', label: 'Editor Database', count: stats.totalEditors },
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
                    ? 'bg-purple-100 text-purple-700 shadow-md'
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
                placeholder="Search editors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-3 w-full text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200"
              />
            </div>
            
            <select
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
              className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200"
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
                  {activeTab === 'editors' ? (
                    <>
                      <TableHead>Name</TableHead>
                      <TableHead>Editor Code</TableHead>
                      <TableHead>Phone Number</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Total Orders</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Profile</TableHead>
                    </>
                  ) : (
                    <>
                      <TableHead>Name</TableHead>
                      <TableHead>Applied Date</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Experience</TableHead>
                      <TableHead>Contacted</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {activeTab === 'editors' ? (
                    filteredEditors.map((editor, index) => (
                      <motion.tr
                        key={editor.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-gray-50 transition-colors duration-200"
                      >
                        <TableCell className="font-medium">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                              <Edit className="w-5 h-5 text-purple-600" />
                            </div>
                            <span>{editor.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-purple-600 font-medium">
                          {editor.editor_code}
                        </TableCell>
                        <TableCell className="font-mono">
                          <div className="flex items-center space-x-2">
                            <Phone className="w-3 h-3 text-gray-400" />
                            <span>{editor.phone_number}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span>{editor.city}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-bold text-blue-600">
                          {editor.total_orders}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Badge variant={editor.is_verified ? 'success' : 'warning'}>
                              {editor.is_verified ? (
                                <>
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  VERIFIED
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3 h-3 mr-1" />
                                  PENDING
                                </>
                              )}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline" className="hover:bg-purple-50 hover:text-purple-600 hover:border-purple-300">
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
                        <TableCell className="text-sm text-gray-600">
                          {formatDate(application.applied_date)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-gray-400" />
                            <span>{application.city}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate" title={application.experience_description}>
                            {application.experience_description || 'No description'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={application.contacted ? 'success' : 'secondary'}>
                            {application.contacted ? 'YES' : 'NO'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              application.status === 'approved' ? 'success' :
                              application.status === 'rejected' ? 'error' :
                              application.status === 'contacted' ? 'warning' : 'secondary'
                            }
                          >
                            {application.status.toUpperCase()}
                          </Badge>
                        </TableCell>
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

          {((activeTab === 'editors' && filteredEditors.length === 0) || 
            (activeTab === 'applications' && filteredApplications.length === 0)) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <Edit className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {activeTab === 'editors' ? 'No editors found' : 'No applications found'}
              </h3>
              <p className="text-gray-600">
                {activeTab === 'editors' 
                  ? 'No editors match your current filters.' 
                  : 'No applications match your current filters.'
                }
              </p>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Create Editor Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Editor"
        size="lg"
      >
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={newEditor.name}
              onChange={(e) => setNewEditor(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter editor name"
              required
            />
            
            <Input
              label="Phone Number"
              value={newEditor.phone_number}
              onChange={(e) => setNewEditor(prev => ({ ...prev, phone_number: e.target.value }))}
              placeholder="Enter phone number"
              required
            />
            
            <Input
              label="Email"
              type="email"
              value={newEditor.email}
              onChange={(e) => setNewEditor(prev => ({ ...prev, email: e.target.value }))}
              placeholder="Enter email address"
              required
            />
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <select
                value={newEditor.city}
                onChange={(e) => setNewEditor(prev => ({ ...prev, city: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                required
              >
                <option value="">Select City</option>
                {cities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="State (Optional)"
            value={newEditor.state}
            onChange={(e) => setNewEditor(prev => ({ ...prev, state: e.target.value }))}
            placeholder="Enter state"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Experience Description</label>
            <textarea
              value={newEditor.experience_description}
              onChange={(e) => setNewEditor(prev => ({ ...prev, experience_description: e.target.value }))}
              placeholder="Describe editor's experience and qualifications..."
              rows={3}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Admin Comments</label>
            <textarea
              value={newEditor.admin_comments}
              onChange={(e) => setNewEditor(prev => ({ ...prev, admin_comments: e.target.value }))}
              placeholder="Internal admin notes..."
              rows={2}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <Button
              onClick={createNewEditor}
              className="flex-1 bg-purple-600 hover:bg-purple-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Editor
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

      {/* Application Details Modal */}
      <Modal
        isOpen={isModalOpen}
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
                <label className="text-sm font-medium text-gray-600">Phone</label>
                <p className="font-mono">{selectedApplication.phone_number}</p>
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
                <label className="text-sm font-medium text-gray-600">Status</label>
                <Badge 
                  variant={
                    selectedApplication.status === 'approved' ? 'success' :
                    selectedApplication.status === 'rejected' ? 'error' :
                    selectedApplication.status === 'contacted' ? 'warning' : 'secondary'
                  }
                >
                  {selectedApplication.status.toUpperCase()}
                </Badge>
              </div>
            </div>

            {selectedApplication.experience_description && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Experience Description</label>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p>{selectedApplication.experience_description}</p>
                </div>
              </div>
            )}

            {selectedApplication.software_skills && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Software Skills</label>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p>{selectedApplication.software_skills}</p>
                </div>
              </div>
            )}

            {selectedApplication.portfolio_link && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Portfolio Link</label>
                <Button
                  variant="outline"
                  onClick={() => window.open(selectedApplication.portfolio_link, '_blank')}
                  className="w-full justify-center hover:bg-purple-50 hover:text-purple-600 hover:border-purple-300"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Portfolio
                </Button>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-4 border-t">
              {selectedApplication.status === 'pending' && (
                <>
                  <Button
                    onClick={() => approveApplication(selectedApplication)}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve & Create Editor
                  </Button>
                  
                  <Button
                    onClick={() => updateApplicationStatus(selectedApplication.id, 'contacted')}
                    variant="primary"
                  >
                    Mark as Contacted
                  </Button>
                </>
              )}
              
              <Button
                onClick={() => updateApplicationStatus(selectedApplication.id, 'rejected')}
                variant="danger"
              >
                <XCircle className="w-4 h-4 mr-2" />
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