'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import * as React from 'react';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { Camera, Send, Library, Loader2 } from 'lucide-react';
import { FirebaseError } from 'firebase/app';
import imageCompression from 'browser-image-compression';

const formSchema = z.object({
  marca: z.string().min(1, { message: 'La marca es obligatoria.' }),
  modelo: z.string().min(1, { message: 'El modelo es obligatorio.' }),
  ano: z.coerce.number().optional(),
  descripcion: z.string().optional(),
  imageUrl: z.any().refine((val) => val, {
    message: 'La imagen es requerida.',
  }),
});


export function VehicleForm() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [preview, setPreview] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      marca: '',
      modelo: '',
      ano: undefined,
      descripcion: '',
      imageUrl: undefined,
    },
  });

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsProcessing(true);
      setPreview(null);
      
      const options = {
        maxSizeMB: 0.7,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
        fileType: 'image/jpeg',
      };

      try {
        const compressedFile = await imageCompression(file, options);
        
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result as string;
          form.setValue('imageUrl', base64String, { shouldValidate: true });
          setPreview(base64String);
          setIsProcessing(false);
        };
        reader.onerror = () => {
          console.error('Error reading compressed image file:', reader.error);
          toast({
            variant: 'destructive',
            title: 'Error de Lectura',
            description: 'No se pudo leer la imagen procesada. Intenta con otra.',
          });
          setIsProcessing(false);
        };
        reader.readAsDataURL(compressedFile);

      } catch (error) {
        console.error('Error compressing image:', error);
        toast({
          variant: 'destructive',
          title: 'Error de Compresión',
          description: 'No se pudo procesar la imagen. Intenta con otra.',
        });
        setIsProcessing(false);
      }
    }
  };


  const handleButtonClick = (mode: 'camera' | 'gallery') => {
    if (fileInputRef.current) {
      if (mode === 'camera') {
        fileInputRef.current.setAttribute('capture', 'environment');
      } else {
        fileInputRef.current.removeAttribute('capture');
      }
      fileInputRef.current.click();
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Debes iniciar sesión para registrar un vehículo.',
      });
      return;
    }

    setIsProcessing(true);

    try {
      const vehiclesCollection = collection(firestore, `users/${user.uid}/vehicles`);

      const dataToSave: any = {
        marca: values.marca,
        modelo: values.modelo,
        imageUrl: values.imageUrl,
        userId: user.uid,
        createdAt: serverTimestamp(),
        isPublic: false,
        ano: values.ano || null,
        descripcion: values.descripcion || null,
      };

      await addDoc(vehiclesCollection, dataToSave);

      toast({
        title: '¡Vehículo guardado!',
        description: `${values.marca} ${values.modelo} ha sido añadido a tu colección.`,
      });

      form.reset();
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error) {
      console.error('Error al guardar el vehículo:', error);
      let description =
        'Ocurrió un error inesperado al guardar el vehículo.';
      if (error instanceof FirebaseError) {
        if (error.code === 'permission-denied') {
          description =
            'No tienes permiso para guardar vehículos. Revisa las reglas de seguridad de Firestore.';
        } else if (error.code === 'invalid-argument') {
            description = 'Datos inválidos. Asegúrate de que todos los campos obligatorios estén completos y correctos.';
        }
        else {
            description = error.message;
        }
      }
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: description,
      });
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {/* Columna de campos de texto */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="marca"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Marca <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Toyota"
                        {...field}
                        disabled={isProcessing}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="modelo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Modelo <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Corolla"
                        {...field}
                        disabled={isProcessing}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="ano"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Año</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="Ej: 2023"
                      {...field}
                      disabled={isProcessing}
                      onChange={(e) => field.onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="descripcion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Añade una breve descripción del vehículo..."
                      className="min-h-[100px]"
                      {...field}
                      value={field.value || ''}
                      disabled={isProcessing}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Columna de imagen */}
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="imageUrl"
              render={() => (
                <FormItem>
                  <FormLabel>
                    Fotografía <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      <div className="relative aspect-video w-full rounded-lg border-2 border-dashed border-input bg-muted/50 flex items-center justify-center">
                        {isProcessing && !preview && <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />}
                        {preview && (
                          <Image
                            src={preview}
                            alt="Vista previa de la imagen"
                            fill
                            className="object-contain rounded-lg p-1"
                          />
                        )}
                        {!preview && !isProcessing && (
                          <span className="text-xs text-muted-foreground p-2 text-center">
                            Vista Previa
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={() => handleButtonClick('camera')}
                          disabled={isProcessing}
                          style={{
                            backgroundColor: 'hsl(var(--chart-4))',
                            color: 'hsl(var(--primary-foreground))',
                          }}
                        >
                          <Camera className="mr-2 h-4 w-4" />
                          Tomar Foto
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={() => handleButtonClick('gallery')}
                          disabled={isProcessing}
                          style={{
                            backgroundColor: 'hsl(var(--chart-2))',
                            color: 'hsl(var(--primary-foreground))',
                          }}
                        >
                          <Library className="mr-2 h-4 w-4" />
                          Galería
                        </Button>
                      </div>
                    </div>
                  </FormControl>
                  <Input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleImageChange}
                    className="hidden"
                    disabled={isProcessing}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={isProcessing}>
            {isProcessing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            {isProcessing ? 'Procesando...' : 'Enviar Vehículo'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
