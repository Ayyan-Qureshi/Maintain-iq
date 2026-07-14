import { useApp } from './store';
import Navbar from './components/Navbar';
import AdminDashboard from './views/AdminDashboard';
import TechnicianWorkspace from './views/TechnicianWorkspace';
import PublicAssetPage from './views/PublicAssetPage';
import LoginPage from './views/LoginPage';

function App() {
  const { role, auth } = useApp();

  if (!auth.loggedIn && role !== 'public') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <LoginPage />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <Navbar />
      <main className={`${role === 'public' ? 'pt-14' : 'pt-16'} ${role === 'technician' ? '' : 'px-4 md:px-6 lg:px-8'}`}>
        <div className={role === 'technician' ? '' : 'max-w-7xl mx-auto py-6'}>
          {role === 'admin' && <AdminDashboard />}
          {role === 'technician' && <TechnicianWorkspace />}
          {role === 'public' && <PublicAssetPage />}
        </div>
      </main>
    </div>
  );
}

export default App;
