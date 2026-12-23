'use client';

import React from 'react';
import { useFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import {
  collection,
  query,
  doc,
  deleteDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertCircle,
  Car,
  SearchX,
  Eye,
  EyeOff,
  Check,
  Edit,
  Trash2,
  Loader2,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '../ui/button';
import { useToast } from '@/hooks/use-toast';
import { EditVehicleForm } from './edit-vehicle-form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useMemoFirebase } from '@/firebase/provider';
import { FirebaseError } from 'firebase/app';

interface Vehicle {
  id: string;
  marca: string;
  modelo: string;
  ano: number;
  descripcion: string;
  imageUrl?: string;
  isPublic?: boolean;
}

interface VehicleGalleryProps {
  searchTerm: string;
}

export function VehicleGallery({ searchTerm }: VehicleGalleryProps) {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [vehicleToDelete, setVehicleToDelete] = React.useState<Vehicle | null>(
    null
  );
  const [vehicleToEdit, setVehicleToEdit] = React.useState<Vehicle | null>(
    null
  );
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const vehiclesQuery = useMemoFirebase(() => {
    if (user) {
      return query(
        collection(firestore, `users/${user.uid}/vehicles`)
      );
    }
    return null;
  }, [firestore, user]);
  
  const publicVehiclesQuery = useMemoFirebase(() => {
    if (user) {
        return query(collection(firestore, 'publicVehicles'));
    }
    return null;
  }, [firestore, user]);

  const {
    data: vehicles,
    isLoading: isLoadingVehicles,
    error: vehiclesError,
  } = useCollection<Vehicle>(vehiclesQuery);
  
  const {
    data: publicVehicles,
    isLoading: isLoadingPublicVehicles,
    error: publicVehiclesError,
  } = useCollection<Vehicle>(publicVehiclesQuery);
  
  const error = vehiclesError || publicVehiclesError;
  const isLoading = isLoadingVehicles || isLoadingPublicVehicles;

  const processedVehicles = React.useMemo(() => {
    if (!vehicles) return [];
    
    const publicVehicleIds = new Set(publicVehicles?.map(v => v.id) || []);
    
    return vehicles.map(vehicle => ({
      ...vehicle,
      isPublic: publicVehicleIds.has(vehicle.id),
    }));
  }, [vehicles, publicVehicles]);


  const filteredVehicles = React.useMemo(() => {
    if (!processedVehicles) {
      return [];
    }
    if (!searchTerm) {
      return processedVehicles;
    }
    return processedVehicles.filter(
      (vehicle) =>
        vehicle.marca.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vehicle.modelo.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [processedVehicles, searchTerm]);


  const handleTogglePublic = async (vehicle: Vehicle) => {
    if (!user) return;
    setTogglingId(vehicle.id);
    const isCurrentlyPublic = vehicle.isPublic;
    const publicDocRef = doc(firestore, `publicVehicles/${vehicle.id}`);
    const privateDocRef = doc(firestore, `users/${user.uid}/vehicles/${vehicle.id}`);

    try {
        if (isCurrentlyPublic) {
            // Make it private
            await deleteDoc(publicDocRef);
            await updateDoc(privateDocRef, { isPublic: false });
            toast({
                title: 'Vehículo Ocultado',
                description: `${vehicle.marca} ${vehicle.modelo} ya no es público.`,
            });
        } else {
            // Make it public
            const { id, ...vehicleData } = vehicle;
            await setDoc(publicDocRef, { 
                ...vehicleData, 
                imageUrl: vehicle.imageUrl,
                userId: user.uid, 
                isPublic: true 
            });
            await updateDoc(privateDocRef, { isPublic: true });
            toast({
                title: 'Vehículo Publicado',
                description: `${vehicle.marca} ${vehicle.modelo} ahora es público.`,
            });
        }
    } catch (error) {
        console.error("Error al cambiar la visibilidad:", error);
        let description = 'Ocurrió un error inesperado.';
        if (error instanceof FirebaseError && error.code === 'permission-denied') {
            description = 'No tienes permiso para realizar esta acción.';
        }
        toast({
            variant: "destructive",
            title: "Error de visibilidad",
            description,
        });
    } finally {
        setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!vehicleToDelete || !user) return;
    setDeletingId(vehicleToDelete.id);

    const privateDocRef = doc(firestore, `users/${user.uid}/vehicles/${vehicleToDelete.id}`);
    const publicDocRef = doc(firestore, `publicVehicles/${vehicleToDelete.id}`);

    try {
        await deleteDoc(privateDocRef);

        if (vehicleToDelete.isPublic) {
            await deleteDoc(publicDocRef);
        }

        setVehicleToDelete(null);
        toast({
            title: 'Vehículo Eliminado',
            description: `${vehicleToDelete.marca} ${vehicleToDelete.modelo} ha sido eliminado.`,
        });
    } catch (error) {
        console.error("Error al eliminar el vehículo:", error);
        toast({
            variant: "destructive",
            title: "Error al eliminar",
            description: "No se pudo eliminar el vehículo. Inténtalo de nuevo.",
        });
    } finally {
        setDeletingId(null);
    }
  };


  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-80 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          No se pudieron cargar los vehículos. Por favor, inténtalo de nuevo más
          tarde.
        </AlertDescription>
      </Alert>
    );
  }

  if (!vehicles || vehicles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-8 text-center text-muted-foreground">
        <Car className="h-12 w-12" />
        <p className="mt-4">No has registrado ningún vehículo todavía.</p>
      </div>
    );
  }

  if (filteredVehicles.length === 0 && searchTerm) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-8 text-center text-muted-foreground">
        <SearchX className="h-12 w-12" />
        <p className="mt-4">
          No se encontraron vehículos que coincidan con &quot;{searchTerm}&quot;.
        </p>
      </div>
    );
  }

  return (
    <>
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {filteredVehicles.map((vehicle) => (
        <Card key={vehicle.id} className="overflow-hidden flex flex-col border shadow-lg hover:shadow-xl transition-shadow duration-300">
          <CardHeader className="p-0">
            <div className="relative aspect-video">
              {vehicle.isPublic && (
                <div className="absolute top-2 left-2 z-10 flex items-center gap-1 rounded-full bg-primary/80 px-2 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-sm">
                  <Check className="h-3 w-3" /> Público
                </div>
              )}
              {vehicle.imageUrl ? (
                <Image
                  src={vehicle.imageUrl}
                  alt={`${vehicle.marca} ${vehicle.modelo}`}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-muted">
                  <Car className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-4 flex-grow">
            <CardTitle className="text-lg">
              {vehicle.marca} {vehicle.modelo}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {vehicle.ano > 0 ? vehicle.ano : 'Sin año'}
            </p>
            {vehicle.descripcion && (
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                {vehicle.descripcion}
              </p>
            )}
          </CardContent>
          <CardFooter className="p-4 pt-0 mt-auto flex-col items-stretch gap-2">
             <Button
              variant='default'
              size="sm"
              className="w-full"
              style={vehicle.isPublic ? { backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' } : {backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))'}}
              onClick={() => handleTogglePublic(vehicle)}
              disabled={togglingId === vehicle.id}
            >
              {togglingId === vehicle.id ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : vehicle.isPublic ? (
                <EyeOff className="mr-2 h-4 w-4" />
              ) : (
                <Eye className="mr-2 h-4 w-4" />
              )}
              {togglingId === vehicle.id ? 'Cambiando...' : (vehicle.isPublic ? 'Ocultar' : 'Publicar')}
            </Button>
            <div className='flex gap-2'>
               <Button
                variant="outline"
                size="sm"
                className='w-full bg-input hover:bg-input/80 text-card-foreground'
                onClick={() => setVehicleToEdit(vehicle)}
              >
                <Edit className="mr-2 h-4 w-4" />
                Editar
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className='w-full'
                onClick={() => setVehicleToDelete(vehicle)}
                disabled={deletingId === vehicle.id}
              >
                {deletingId === vehicle.id ? 
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 
                  <Trash2 className="mr-2 h-4 w-4" />}
                {deletingId === vehicle.id ? 'Borrando...' : 'Eliminar'}
              </Button>
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>

     {/* Edit Dialog */}
      {vehicleToEdit && (
        <EditVehicleForm
          vehicle={vehicleToEdit}
          isOpen={!!vehicleToEdit}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              setVehicleToEdit(null);
            }
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!vehicleToDelete}
        onOpenChange={(isOpen) => !isOpen && setVehicleToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Esto eliminará permanentemente
              el vehículo{' '}
              <span className="font-semibold">
                {vehicleToDelete?.marca} {vehicleToDelete?.modelo}
              </span>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className='bg-destructive hover:bg-destructive/90'>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
