'use client';

import React, { useState, useEffect } from 'react';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
  Auth,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  getDocs,
  query,
  Firestore,
} from 'firebase/firestore';

import firebaseConfig from '../../../firebase-applet-config.json';

// --- ESTE ES EL COMPONENTE DE EJEMPLO ---
// Puedes copiar todo este componente a tu otra aplicación de React.

interface Vehicle {
  id: string;
  marca: string;
  modelo: string;
  ano?: number;
  descripcion?: string;
  imageUrl?: string;
}

export function FirebaseConnect() {
  // Estado para los servicios de Firebase
  const [auth, setAuth] = useState<Auth | null>(null);
  const [db, setDb] = useState<Firestore | null>(null);

  // Estado para la autenticación y los datos
  const [user, setUser] = useState<User | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- PASO 1: INICIALIZAR FIREBASE ---
  useEffect(() => {
    // Asegurarnos de que Firebase se inicializa solo una vez
    const app =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp(firebaseConfig);
        
    setAuth(getAuth(app));
    setDb(getFirestore(app, firebaseConfig.firestoreDatabaseId));
  }, []);

  // --- PASO 2: ESCUCHAR CAMBIOS DE AUTENTICACIÓN ---
  useEffect(() => {
    if (!auth) return;

    // onAuthStateChanged es la forma correcta de saber si un usuario
    // ha iniciado o cerrado sesión.
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setIsLoading(false);
      },
      (authError) => {
        console.error('Error en onAuthStateChanged:', authError);
        setError('Error al verificar el estado de autenticación.');
        setIsLoading(false);
      }
    );

    // Limpiamos el listener cuando el componente se desmonta
    return () => unsubscribe();
  }, [auth]);

  // --- PASO 3: CARGAR DATOS CUANDO EL USUARIO INICIA SESIÓN ---
  useEffect(() => {
    if (user && db) {
      const fetchVehicles = async () => {
        try {
          console.log(`Buscando vehículos para el usuario: ${user.uid}`);
          // Esta es la ruta correcta y segura a los datos del usuario
          const vehiclesRef = collection(db, `users/${user.uid}/vehicles`);
          const q = query(vehiclesRef);
          const querySnapshot = await getDocs(q);

          const userVehicles = querySnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })) as Vehicle[];
          
          setVehicles(userVehicles);
          console.log('Vehículos encontrados:', userVehicles);

        } catch (e) {
          console.error("Error al obtener los vehículos: ", e);
          setError("No se pudieron cargar los vehículos. Revisa las reglas de seguridad y la ruta de la colección.");
        }
      };

      fetchVehicles();
    } else {
      // Si no hay usuario, limpiamos la lista de vehículos
      setVehicles([]);
    }
  }, [user, db]); // Se ejecuta cada vez que 'user' o 'db' cambian

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!auth) return;

    const email = event.currentTarget.email.value;
    const password = event.currentTarget.password.value;
    setError(null);

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (e: any) {
      console.error(e);
      setError('Email o contraseña incorrectos.');
    }
  };

  const handleLogout = async () => {
    if (auth) {
      try {
        await signOut(auth);
      } catch (e) {
        console.error('Error al cerrar sesión:', e);
        setError('No se pudo cerrar la sesión.');
      }
    }
  };
  
  if (isLoading) {
      return <div className="text-center p-8 bg-white rounded-lg shadow-md"><p>Cargando...</p></div>
  }

  // --- RENDERIZADO DEL COMPONENTE ---
  return (
    <div className="p-8 bg-white rounded-lg shadow-md">
      {!user ? (
        // FORMULARIO DE LOGIN SI NO HAY USUARIO
        <form onSubmit={handleLogin} className="space-y-4">
          <h2 className="text-xl font-semibold text-center">Iniciar Sesión</h2>
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="tu@email.com"
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700"
            >
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="••••••••"
            />
          </div>
           {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Entrar
          </button>
        </form>
      ) : (
        // LISTA DE VEHÍCULOS SI HAY USUARIO
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">
              Mis Vehículos
            </h2>
            <button
              onClick={handleLogout}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
            >
              Cerrar Sesión
            </button>
          </div>
           <p className="text-sm text-gray-500 mb-4">Bienvenido, {user.email}</p>
          {vehicles.length > 0 ? (
            <ul className="space-y-3">
              {vehicles.map((vehicle) => (
                <li key={vehicle.id} className="p-4 bg-gray-50 rounded-md border border-gray-200">
                  {vehicle.imageUrl && (
                    <img src={vehicle.imageUrl} alt={`${vehicle.marca} ${vehicle.modelo}`} className="w-full h-auto rounded-md mb-4 object-cover" style={{maxHeight: '300px'}} />
                  )}
                  <p className="font-semibold text-gray-800">
                    {vehicle.marca} {vehicle.modelo}
                  </p>
                  {vehicle.ano && vehicle.ano > 0 && <p className="text-sm text-gray-600">Año: {vehicle.ano}</p>}
                  {vehicle.descripcion && <p className="text-sm text-gray-600 mt-1">{vehicle.descripcion}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-gray-500 py-4">No tienes vehículos registrados.</p>
          )}
           {error && <p className="text-sm text-red-600 mt-4">{error}</p>}
        </div>
      )}
    </div>
  );
}
