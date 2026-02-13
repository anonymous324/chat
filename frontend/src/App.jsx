import AuthPage from './pages/AuthPage';
import ChatLayout from './components/ChatLayout';
import { AuthProvider, useAuth } from './context/AuthContext';

const AppInner = () => {
  const { token } = useAuth();
  return token ? <ChatLayout /> : <AuthPage />;
};

const App = () => (
  <AuthProvider>
    <AppInner />
  </AuthProvider>
);

export default App;
