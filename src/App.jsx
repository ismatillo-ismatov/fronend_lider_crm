import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import Header from './components/common/Header';
import VitrinaView from './components/vitrina/VitrinaView';
import CrmDashboard from './components/crm/CrmDashboard';
import LoginModal from './components/auth/LoginModal';
import { ExternalLink, CheckCircle } from 'lucide-react';

function AppContent() {
  const [activeTab, setActiveTab] = useState('vitrina');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Navigation Header */}
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeTab === 'vitrina' ? (
          <VitrinaView onOrderPlaced={() => setActiveTab('crm')} />
        ) : (
          <CrmDashboard />
        )}
      </main>

      {/* Global Login Modal */}
      <LoginModal />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Lider CRM API integratsiyasi tayyor</span>
            <span>•</span>
            <span className="text-slate-400">Frontend Jamoasi</span>
          </div>

          <div className="flex items-center space-x-4">
            <a
              href="http://localhost:8000/swagger"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-800 font-medium"
            >
              <span>Swagger API Docs</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
