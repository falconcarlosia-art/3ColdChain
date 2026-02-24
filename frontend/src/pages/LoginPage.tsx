import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Snowflake, Thermometer, Lock, Mail } from 'lucide-react';
import { useStore } from '../store';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@coldchain.com');
  const [password, setPassword] = useState('coldchain2024');
  const [loading, setLoading] = useState(false);
  const { setToken, setUser } = useStore();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.login(email, password);
      setToken(data.token);
      setUser(data.user);
      navigate('/mapa');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Error de autenticacion');
    } finally {
      setLoading(false);
    }
  };

  const demoUsers = [
    { label: 'Admin', email: 'admin@coldchain.com' },
    { label: 'Calidad', email: 'calidad@coldchain.com' },
    { label: 'Conductor', email: 'conductor1@coldchain.com' },
    { label: 'Almacen', email: 'almacen1@coldchain.com' },
  ];

  return (
    <div
      className="min-h-screen flex"
      style={{
        background: 'linear-gradient(135deg, #1e3a5f 0%, #0c4a6e 50%, #0369a1 100%)',
      }}
    >
      {/* Form side */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-4"
              style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
              <Snowflake className="w-10 h-10 text-blue-200" />
            </div>
            <h1 className="text-3xl font-bold text-white">ColdChain Monitor</h1>
            <p className="text-blue-200 mt-2">Plataforma IIoT para Cadena de Frio</p>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-2xl">
            <h2 className="text-xl font-semibold text-gray-800 mb-6">Iniciar Sesion</h2>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                    placeholder="usuario@empresa.com"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contrasena
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition-colors text-sm"
              >
                {loading ? 'Verificando...' : 'Ingresar'}
              </button>
            </form>

            <div className="mt-5 p-4 bg-blue-50 rounded-xl">
              <p className="text-xs font-semibold text-blue-700 mb-2">
                Usuarios de demo (contrasena: coldchain2024):
              </p>
              <div className="grid grid-cols-2 gap-1">
                {demoUsers.map((u) => (
                  <button
                    key={u.email}
                    onClick={() => setEmail(u.email)}
                    className="text-left px-2 py-1.5 text-xs text-blue-600 hover:bg-blue-100 rounded transition-colors"
                  >
                    <span className="font-medium">{u.label}:</span>{' '}
                    <span className="text-blue-500 text-xs">{u.email.split('@')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Visual side */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-16">
        <div className="text-center text-white max-w-md">
          <div className="flex justify-center gap-6 mb-8">
            {[
              { temp: '-20C', label: 'Congelados', color: '#60a5fa' },
              { temp: '5C', label: 'Refrigerados', color: '#34d399' },
              { temp: '12C', label: 'Frescos', color: '#fbbf24' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl p-6 text-center"
                style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
              >
                <Thermometer className="w-8 h-8 mx-auto mb-2 text-blue-200" />
                <div className="text-2xl font-bold font-mono" style={{ color: item.color }}>
                  {item.temp}
                </div>
                <div className="text-xs text-blue-200 mt-1">{item.label}</div>
              </div>
            ))}
          </div>
          <h2 className="text-2xl font-bold mb-4">Monitoreo en Tiempo Real</h2>
          <p className="text-blue-200 leading-relaxed">
            Control completo de temperatura, humedad y trazabilidad para toda tu cadena de frio.
            5 vehiculos, 6 camaras frigorificas, cumplimiento HACCP.
          </p>
        </div>
      </div>
    </div>
  );
}
