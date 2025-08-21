import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ClipboardList, 
  Plus, 
  Users, 
  Plane, 
  Edit,
  Activity,
  Clock,
  TrendingUp
} from 'lucide-react';

const quickAccessItems = [
  { 
    name: 'Manage Pre-List', 
    href: '/pre-list', 
    icon: ClipboardList,
    description: 'Review applications',
    color: 'text-blue-600 bg-blue-50'
  },
  { 
    name: 'Manage Orders', 
    href: '/orders', 
    icon: ClipboardList,
    description: 'Track all orders',
    color: 'text-green-600 bg-green-50'
  },
  { 
    name: 'Add New Referral', 
    href: '/referrals/new', 
    icon: Users,
    description: 'Register partner',
    color: 'text-purple-600 bg-purple-50'
  },
  { 
    name: 'Add New Pilot', 
    href: '/pilots/new', 
    icon: Plane,
    description: 'Onboard pilot',
    color: 'text-orange-600 bg-orange-50'
  },
  { 
    name: 'Add New Editor', 
    href: '/editors/new', 
    icon: Edit,
    description: 'Onboard editor',
    color: 'text-pink-600 bg-pink-50'
  },
];

const recentActivities = [
  {
    id: 1,
    type: 'order_update',
    title: 'Order #2245652789',
    description: 'Status updated to Editing',
    time: '2 hours ago',
    icon: Activity,
    color: 'text-blue-600'
  },
  {
    id: 2,
    type: 'new_inquiry',
    title: 'New Inquiry',
    description: 'Wedding shoot - Jaipur',
    time: '4 hours ago',
    icon: Clock,
    color: 'text-green-600'
  },
  {
    id: 3,
    type: 'payment',
    title: 'Payment Processed',
    description: 'Editor fee - ₹5,000',
    time: '6 hours ago',
    icon: TrendingUp,
    color: 'text-purple-600'
  },
];

export const Sidebar: React.FC = () => {
  const location = useLocation();

  return (
    <motion.aside
      initial={{ x: -300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="w-80 bg-white border-r border-gray-200 min-h-screen shadow-sm"
    >
      <div className="p-6">
        {/* Quick Access Section */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center space-x-2 mb-6">
            <div className="w-2 h-6 bg-gradient-to-b from-blue-600 to-purple-600 rounded-full"></div>
            <h3 className="text-lg font-semibold text-gray-900">Quick Access</h3>
          </div>
          
          <div className="space-y-3">
            {quickAccessItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              
              return (
                <motion.div
                  key={item.name}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 * index }}
                  whileHover={{ x: 4 }}
                >
                  <Link
                    to={item.href}
                    className={`group flex items-center space-x-4 p-4 rounded-xl transition-all duration-200 hover:shadow-sm ${
                      isActive 
                        ? 'bg-blue-50 border border-blue-200' 
                        : 'hover:bg-gray-50 border border-transparent hover:border-gray-200'
                    }`}
                  >
                    <div className={`p-2.5 rounded-lg ${item.color} group-hover:scale-110 transition-transform duration-200`}>
                      <Icon size={18} />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 text-sm group-hover:text-gray-800">
                        {item.name}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Recent Activity Section */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8"
        >
          <div className="flex items-center space-x-2 mb-6">
            <div className="w-2 h-6 bg-gradient-to-b from-green-600 to-blue-600 rounded-full"></div>
            <h4 className="text-lg font-semibold text-gray-900">Recent Activity</h4>
          </div>
          
          <div className="space-y-4">
            {recentActivities.map((activity, index) => {
              const Icon = activity.icon;
              return (
                <motion.div
                  key={activity.id}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 * index + 0.5 }}
                  className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200 cursor-pointer group"
                >
                  <div className={`p-1.5 rounded-full ${activity.color} bg-opacity-10 group-hover:scale-110 transition-transform duration-200`}>
                    <Icon size={14} className={activity.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 text-sm">
                      {activity.title}
                    </div>
                    <div className="text-gray-600 text-xs mt-0.5 truncate">
                      {activity.description}
                    </div>
                    <div className="text-gray-400 text-xs mt-1">
                      {activity.time}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Quick Stats */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8 p-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border border-blue-100"
        >
          <h5 className="font-semibold text-gray-900 text-sm mb-3">Today's Overview</h5>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">New Orders</span>
              <span className="font-bold text-blue-600 text-sm">3</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Pending Reviews</span>
              <span className="font-bold text-orange-600 text-sm">7</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600">Active Pilots</span>
              <span className="font-bold text-green-600 text-sm">12</span>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.aside>
  );
};