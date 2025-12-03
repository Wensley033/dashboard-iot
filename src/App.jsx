import { Activity, AlertCircle, Droplets, Moon, Sun, Thermometer, Wifi, WifiOff } from 'lucide-react';
import mqtt from 'mqtt';
import { useEffect, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// Hook personalizado para MQTT
const useMQTT = () => {
  const [client, setClient] = useState(null);
  const [connected, setConnected] = useState(false);
  const [temperature, setTemperature] = useState(null);
  const [humidity, setHumidity] = useState(null);
  const [history, setHistory] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);

  useEffect(() => {
    // Configuración MQTT - Construir URL completa
    const clientId = 'dashboard_' + Math.random().toString(16).substr(2, 8);
    const url = 'wss://big-data-001:1Q2W3E4R5T6Y@l46d1e5e.ala.us-east-1.emqxsl.com:8084/mqtt';
    
    const options = {
      clientId: clientId,
      clean: true,
      reconnectPeriod: 2000,
    };

    const mqttClient = mqtt.connect(url, options);

    mqttClient.on('connect', () => {
      console.log('Conectado a MQTT');
      setConnected(true);
      mqttClient.subscribe('/class/idgs12/evaluacion2/2023171038/data', { qos: 1 });
    });

    mqttClient.on('message', (topic, message) => {
      try {
        const data = JSON.parse(message.toString());
        const now = new Date();
        
        setTemperature(data.temp);
        setHumidity(data.hum);
        setLastUpdate(now);

        // Agregar al historial (últimos 20 puntos)
        setHistory(prev => {
          const newHistory = [...prev, {
            time: now.toLocaleTimeString(),
            temp: data.temp,
            hum: data.hum
          }];
          return newHistory.slice(-20);
        });
      } catch (error) {
        console.error('Error parsing MQTT message:', error);
      }
    });

    mqttClient.on('error', (error) => {
      console.error('MQTT Error:', error);
      setConnected(false);
    });

    mqttClient.on('disconnect', () => {
      setConnected(false);
    });

    setClient(mqttClient);

    return () => {
      if (mqttClient) {
        mqttClient.end();
      }
    };
  }, []);

  return { client, connected, temperature, humidity, history, lastUpdate };
};

// Componente principal
export default function Dashboard() {
  const [darkMode, setDarkMode] = useState(false);
  const { connected, temperature, humidity, history, lastUpdate } = useMQTT();

  useEffect(() => {
    // Detectar preferencia del sistema
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(!darkMode);

  const getTemperatureStatus = () => {
    if (!temperature) return 'normal';
    if (temperature >= 25) return 'high';
    if (temperature < 15) return 'low';
    return 'normal';
  };

  const tempStatus = getTemperatureStatus();

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100'
    }`}>
      {/* Header */}
      <header className={`${
        darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      } border-b shadow-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Activity className={`w-8 h-8 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`} />
              <div>
                <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  Dashboard IoT
                </h1>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  ESP32 - Matrícula 2023171038
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Estado de conexión */}
              <div className="flex items-center gap-2">
                {connected ? (
                  <>
                    <Wifi className="w-5 h-5 text-green-500" aria-label="Conectado" />
                    <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Conectado
                    </span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-5 h-5 text-red-500" aria-label="Desconectado" />
                    <span className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Desconectado
                    </span>
                  </>
                )}
              </div>

              {/* Toggle tema */}
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-lg transition-colors ${
                  darkMode 
                    ? 'bg-gray-700 hover:bg-gray-600 text-yellow-400' 
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                }`}
                aria-label={darkMode ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" role="main">
        {/* Alerta de temperatura alta */}
        {tempStatus === 'high' && (
          <div 
            className="mb-6 p-4 bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-800 rounded-lg flex items-center gap-3"
            role="alert"
            aria-live="assertive"
          >
            <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
            <div>
              <h3 className="font-semibold text-red-800 dark:text-red-200">
                Temperatura Alta Detectada
              </h3>
              <p className="text-sm text-red-700 dark:text-red-300">
                La temperatura ha superado el umbral de 25°C. LED y buzzer activados.
              </p>
            </div>
          </div>
        )}

        {/* Cards de métricas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Temperatura */}
          <div className={`rounded-xl shadow-lg p-6 transition-all hover:shadow-xl ${
            darkMode ? 'bg-gray-800' : 'bg-white'
          } ${tempStatus === 'high' ? 'ring-2 ring-red-500' : ''}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${
                  tempStatus === 'high' 
                    ? 'bg-red-100 dark:bg-red-900/30' 
                    : 'bg-blue-100 dark:bg-blue-900/30'
                }`}>
                  <Thermometer className={`w-6 h-6 ${
                    tempStatus === 'high' 
                      ? 'text-red-600 dark:text-red-400' 
                      : 'text-blue-600 dark:text-blue-400'
                  }`} />
                </div>
                <h2 className={`text-lg font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                  Temperatura
                </h2>
              </div>
              {tempStatus === 'high' && (
                <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs font-semibold rounded-full">
                  ALTA
                </span>
              )}
            </div>
            <div className={`text-5xl font-bold mb-2 ${
              tempStatus === 'high' 
                ? 'text-red-600 dark:text-red-400' 
                : darkMode ? 'text-white' : 'text-gray-900'
            }`}>
              {temperature !== null ? `${temperature.toFixed(1)}°C` : '--°C'}
            </div>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              {temperature !== null && temperature >= 25 
                ? '🔴 Actuadores activos (LED + Buzzer)' 
                : '🟢 Temperatura normal'}
            </p>
          </div>

          {/* Humedad */}
          <div className={`rounded-xl shadow-lg p-6 transition-all hover:shadow-xl ${
            darkMode ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-lg bg-cyan-100 dark:bg-cyan-900/30">
                  <Droplets className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
                </div>
                <h2 className={`text-lg font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                  Humedad
                </h2>
              </div>
            </div>
            <div className={`text-5xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {humidity !== null ? `${humidity.toFixed(1)}%` : '--%'}
            </div>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              Humedad relativa del ambiente
            </p>
          </div>
        </div>

        {/* Gráfica */}
        <div className={`rounded-xl shadow-lg p-6 ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <h2 
            className={`text-xl font-semibold mb-6 ${darkMode ? 'text-gray-200' : 'text-gray-800'}`}
            id="chart-title"
          >
            Historial en Tiempo Real
          </h2>
          {history.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={history} aria-labelledby="chart-title">
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                <XAxis 
                  dataKey="time" 
                  stroke={darkMode ? '#9ca3af' : '#6b7280'}
                  style={{ fontSize: '12px' }}
                />
                <YAxis 
                  stroke={darkMode ? '#9ca3af' : '#6b7280'}
                  style={{ fontSize: '12px' }}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                    borderRadius: '8px',
                    color: darkMode ? '#f3f4f6' : '#111827'
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="temp" 
                  stroke="#3b82f6" 
                  name="Temperatura (°C)"
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6', r: 3 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="hum" 
                  stroke="#06b6d4" 
                  name="Humedad (%)"
                  strokeWidth={2}
                  dot={{ fill: '#06b6d4', r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className={`text-center py-12 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Esperando datos del sensor...</p>
            </div>
          )}
        </div>

        {/* Footer con última actualización */}
        {lastUpdate && (
          <div className={`mt-6 text-center text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            <p>
              Última actualización: {lastUpdate.toLocaleString('es-MX')}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}