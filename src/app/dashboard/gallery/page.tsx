'use client';

import { useState } from 'react';
import { VehicleGallery } from '@/components/dashboard/vehicle-gallery';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Search } from 'lucide-react';
import Link from 'next/link';

export default function GalleryPage() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="min-h-screen w-full bg-background p-4">
      <div className="mx-auto w-full max-w-7xl">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">
              Galería de Vehículos
            </CardTitle>
            <CardDescription>
              Aquí están todos tus vehículos registrados. Usa el buscador para
              filtrar por marca o modelo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative mb-8">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por marca o modelo..."
                className="w-full pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <VehicleGallery searchTerm={searchTerm} />

            <div className="mt-8 flex justify-center">
              <Button asChild variant="outline">
                <Link href="/dashboard">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Volver al Panel
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
