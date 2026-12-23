'use client';

import React from 'react';
import { useFirebase } from '@/firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import {
  collection,
  query,
  orderBy,
  doc,
  limit,
  deleteDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import Image from 'next/image';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertCircle,
  Trash2,
  Edit,
  Car,
  Check,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { useMemoFirebase } from '@/firebase/provider';
import { Button } from '@/components/ui/button';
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
import { EditVehicleForm } from './edit-vehicle-form';
import { Card, CardContent, CardFooter, CardHeader } from '../ui/card';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';

interface Vehicle {
  id: string;
  marca: string;
  modelo: string;
  ano: number;
  descripcion: string;
  imageUrl?: string;
  createdAt: any;
  isPublic?: boolean;
}

export function VehicleList() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [vehicleToDelete, setVehicleToDelete] = React.useState<Vehicle | null>(null);
  const [vehicleToEdit, setVehicleToEdit] = React.useState<Vehicle | null>(null);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const vehiclesQuery = useMemoFirebase(() => {
    if (user) {
      return query(
        collection(firestore, `users/${user.uid}/vehicles`),
        orderBy('createdAt', 'desc'),
        limit(5)
      );
    }
    return null;
  }, [firestore, user]);

  const { data: vehicles, isLoading, error } = useCollection<Vehicle>(vehiclesQuery);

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
        setVehicleToDelete(null);
        setDeletingId(null);
    }
  };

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

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full md:h-12" />
        <Skeleton className="h-24 w-full md:h-12" />
        <Skeleton className="h-24 w-full md:h-12" />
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
      <div className="text-center text-muted-foreground p-4 border rounded-md">
        No has registrado ningún vehículo todavía.
      </div>
    );
  }

  return (
    <>
      {/* Mobile View - Cards */}
      <div className="grid gap-4 md:hidden">
        {vehicles.map((vehicle) => (
          <Card key={vehicle.id} className="overflow-hidden border shadow-md">
            <CardHeader className="p-0">
              <div className="relative">
                 {vehicle.isPublic && (
                  <div className="absolute top-2 left-2 z-10 flex items-center gap-1 rounded-full bg-primary/80 px-2 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-sm">
                    <Check className="h-3 w-3" /> Público
                  </div>
                )}
                <div className="aspect-video">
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
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <h4 className="font-semibold text-lg">
                {vehicle.marca} {vehicle.modelo}
              </h4>
              <p className="text-sm text-muted-foreground">
                {vehicle.ano > 0 ? vehicle.ano : 'Sin año'}
              </p>
              <p className="text-sm mt-2">{vehicle.descripcion || '-'}</p>
            </CardContent>
            <CardFooter className="flex-col items-stretch gap-2 p-4 pt-0">
               <Button
                variant='default'
                size="sm"
                className="w-full"
                style={vehicle.isPublic ? { backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' } : {backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))'}}
                onClick={() => handleTogglePublic(vehicle)}
                disabled={togglingId === vehicle.id}
              >
                {togglingId === vehicle.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (vehicle.isPublic ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />)}
                {togglingId === vehicle.id ? 'Cambiando...' : (vehicle.isPublic ? 'Ocultar' : 'Publicar')}
              </Button>
              <div className='flex gap-2'>
                <Button
                  variant="outline"
                  size="sm"
                  className='w-full bg-input hover:bg-input/80 text-card-foreground'
                  onClick={() => setVehicleToEdit(vehicle)}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Editar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  className="w-full"
                  onClick={() => setVehicleToDelete(vehicle)}
                  disabled={deletingId === vehicle.id}
                >
                  {deletingId === vehicle.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                  {deletingId === vehicle.id ? 'Borrando...' : 'Eliminar'}
                </Button>
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* Desktop View - Table */}
      <div className="border rounded-md hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Imagen</TableHead>
              <TableHead>Marca</TableHead>
              <TableHead>Modelo</TableHead>
              <TableHead>Año</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vehicles.map((vehicle) => (
              <TableRow key={vehicle.id}>
                <TableCell>
                  {vehicle.imageUrl ? (
                    <Image
                      src={vehicle.imageUrl}
                      alt={`${vehicle.marca} ${vehicle.modelo}`}
                      width={64}
                      height={64}
                      className="rounded-md object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-md bg-muted">
                      <Car className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                </TableCell>
                <TableCell className="font-medium">{vehicle.marca}</TableCell>
                <TableCell>{vehicle.modelo}</TableCell>
                <TableCell>{vehicle.ano > 0 ? vehicle.ano : '-'}</TableCell>
                <TableCell>
                  {vehicle.isPublic ? (
                    <div className="flex items-center gap-2 text-green-600">
                      <Check className="h-4 w-4" />
                      <span>Público</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <EyeOff className="h-4 w-4" />
                      <span>Privado</span>
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                     <Button
                        variant='default'
                        size="sm"
                        className="w-full"
                        style={vehicle.isPublic ? { backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' } : {backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))'}}
                        onClick={() => handleTogglePublic(vehicle)}
                        disabled={togglingId === vehicle.id}
                      >
                         {togglingId === vehicle.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                         {togglingId === vehicle.id ? 'Cambiando...' : (vehicle.isPublic ? 'Ocultar' : 'Publicar')}
                      </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="bg-input hover:bg-input/80 text-card-foreground"
                      onClick={() => setVehicleToEdit(vehicle)}
                    >
                      <Edit className="h-4 w-4" />
                      <span className="sr-only">Editar</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setVehicleToDelete(vehicle)}
                      disabled={deletingId === vehicle.id}
                    >
                       {deletingId === vehicle.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      <span className="sr-only">Eliminar</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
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
