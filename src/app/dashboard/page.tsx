'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { LogOut, Images, KeyRound, Loader2 } from 'lucide-react';
import { VehicleForm } from '@/components/dashboard/vehicle-form';
import { VehicleList } from '@/components/dashboard/vehicle-list';
import { Separator } from '@/components/ui/separator';
import { useFirebase } from '@/firebase';
import { signOut, updatePassword } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';


export default function DashboardPage() {
  const { auth, user } = useFirebase();
  const router = useRouter();
  const { toast } = useToast();

  const [newPassword, setNewPassword] = React.useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = React.useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const handleChangePassword = async () => {
    if (!user) {
        toast({ variant: 'destructive', title: 'Error', description: 'No hay un usuario conectado.' });
        return;
    }
    if (newPassword.length < 6) {
        toast({ variant: 'destructive', title: 'Contraseña Débil', description: 'La nueva contraseña debe tener al menos 6 caracteres.' });
        return;
    }

    setIsUpdatingPassword(true);

    try {
        await updatePassword(user, newPassword);
        toast({
            title: '¡Éxito!',
            description: 'Contraseña actualizada correctamente. Se cerrará la sesión por seguridad.',
        });
        setNewPassword('');
        setTimeout(() => {
            signOut(auth).catch((signOutError) => {
                console.error('Error al cerrar sesión después de actualizar la contraseña:', signOutError);
            });
            router.push('/');
        }, 3000);
    } catch (error) {
        console.error('Error al cambiar la contraseña:', error);
        let description = 'Ocurrió un error inesperado.';
        if (error instanceof FirebaseError) {
            if (error.code === 'auth/requires-recent-login') {
                description = 'Esta operación es sensible. Por favor, cierra sesión y vuelve a iniciarla para poder cambiar la contraseña.';
            } else {
                description = error.message;
            }
        }
        toast({
            variant: 'destructive',
            title: 'Error al actualizar',
            description,
        });
    } finally {
        setIsUpdatingPassword(false);
    }
  };


  return (
    <div className="flex min-h-screen w-full items-start justify-center bg-background p-4 sm:items-center">
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <CardTitle className="font-headline text-2xl">Panel</CardTitle>
          <CardDescription>
            Bienvenido a tu panel de ControlMate.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-8">
            <div>
              <h3 className="mb-4 text-lg font-semibold">Añadir Vehículo</h3>
              <VehicleForm />
            </div>

            <Separator />

            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Mis Vehículos Recientes</h3>
                <Button asChild style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }}>
                  <Link href="/dashboard/gallery">
                    <Images className="mr-2 h-4 w-4" />
                    Ver toda la galería
                  </Link>
                </Button>
              </div>
              <VehicleList />
            </div>

            <Separator />
            
            {/* New Password Change Section */}
            <div>
              <h3 className="mb-4 text-lg font-semibold">Cambiar Contraseña</h3>
              <div className="w-full max-w-sm space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-password">Nueva Contraseña</Label>
                    <Input
                        id="new-password"
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        disabled={isUpdatingPassword}
                    />
                  </div>
                  <Button onClick={handleChangePassword} disabled={isUpdatingPassword || !newPassword}>
                    {isUpdatingPassword ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <KeyRound className="mr-2 h-4 w-4" />
                    )}
                    {isUpdatingPassword ? 'Actualizando...' : 'Actualizar Contraseña'}
                  </Button>
              </div>
            </div>

          </div>

          <Separator className="my-8" />

          <div className="mt-6 flex justify-center">
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar Sesión
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
