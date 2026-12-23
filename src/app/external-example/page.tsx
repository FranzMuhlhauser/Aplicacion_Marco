'use client';

import { FirebaseConnect } from '@/components/external-example/FirebaseConnect';

export default function ExternalExamplePage() {
  return (
    <div className="bg-gray-50 min-h-screen p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-2 text-gray-800">
          Ejemplo de Conexión Externa
        </h1>
        <p className="text-center text-gray-500 mb-8">
          Este es un componente de React que se conecta a la base de datos de
          ControlMate.
        </p>
        <FirebaseConnect />
        <p className="text-center text-xs text-gray-400 mt-8">
          Puedes copiar el código de{' '}
          <code className="bg-gray-200 p-1 rounded">
            src/components/external-example/FirebaseConnect.tsx
          </code>{' '}
          a tu otra aplicación de React.
        </p>
      </div>
    </div>
  );
}
